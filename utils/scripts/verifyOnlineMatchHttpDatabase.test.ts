import assert from 'node:assert/strict'
import { randomUUID } from 'node:crypto'
import { once } from 'node:events'
import { createServer } from 'node:http'
import { createApp, createRouter, toNodeListener } from 'h3'
import { SignJWT } from 'jose'
import {
  competitiveRulesFor,
  type DelveCommand,
  type DelveState,
} from '../deepheart/deckbuilding/competitiveDelve'
import {
  replayMatch,
  applyHumanCommand,
  type MatchRecord,
} from '../multiplayer/match'
import {
  SPACE_COUCH_RULES,
  type ExpeditionView,
  type ExpeditionResult,
} from '../gameOfCaptains/multiplayer/expeditionMatch'
import type {
  ExpeditionCommand,
  ExpeditionState,
} from '../gameOfCaptains/multiplayer/expeditionRules'
import type { OnlineMatch } from '../../server/utils/onlineMatchService'

const scratch = 'mysql://root:scratch@127.0.0.1:3306/online_match_verify'
assert.equal(process.env.ONLINE_MATCH_DB_TEST, '1')
assert.equal(process.env.DATABASE_URL, scratch)
assert.equal(process.env.MIGRATION_DATABASE_URL, scratch)

type MatchView = {
  id: string
  status: string
  revision: number
  turn: string
  legalActions: Record<string, unknown>[]
  recap: { revision: number; outcome: unknown }[]
}

async function main() {
  const jwtSecret = randomUUID()
  Reflect.set(globalThis, 'useRuntimeConfig', () => ({ jwtSecret }))
  const { default: prisma } = await import('../../server/utils/prisma')
  const { default: get } =
    await import('../../server/api/online-matches/index.get')
  const { default: post } =
    await import('../../server/api/online-matches/index.post')
  const { default: friends } =
    await import('../../server/api/online-matches/friends.get')
  const { default: leaderboard } =
    await import('../../server/api/deepheart/leaderboard.get')
  const router = createRouter()
  router.get('/api/deepheart/leaderboard', leaderboard)
  router.get('/api/online-matches', get)
  router.post('/api/online-matches', post)
  router.get('/api/online-matches/friends', friends)
  const app = createApp().use(router)
  const server = createServer(toNodeListener(app))
  const users: number[] = []
  const matchIds: string[] = []
  const run = randomUUID()

  async function fixture(label: string) {
    const user = await prisma.user.create({
      data: { username: 'online-http-' + label + '-' + run },
      select: { id: true },
    })
    users.push(user.id)
    const token = await new SignJWT({ id: user.id })
      .setProtectedHeader({ alg: 'HS256' })
      .setExpirationTime('10m')
      .sign(new TextEncoder().encode(jwtSecret))
    return { id: user.id, token }
  }

  try {
    server.listen(0, '127.0.0.1')
    await once(server, 'listening')
    const address = server.address()
    assert.ok(address && typeof address !== 'string')
    const port = address.port
    const url = 'http://127.0.0.1:' + port + '/api/online-matches'

    async function request<T>(
      token: string | null,
      status: number,
      body?: Record<string, unknown>,
      suffix = '',
    ): Promise<T> {
      const response = await fetch(url + suffix, {
        method: body ? 'POST' : 'GET',
        headers: {
          ...(token ? { authorization: 'Bearer ' + token } : {}),
          ...(body ? { 'content-type': 'application/json' } : {}),
        },
        body: body ? JSON.stringify(body) : undefined,
      })
      assert.equal(response.status, status, suffix || String(body?.action))
      const payload = (await response.json()) as {
        success?: boolean
        data: T
      }
      if (status === 200) assert.equal(payload.success, true)
      return payload.data
    }

    const host = await fixture('host')
    const guest = await fixture('guest')
    const outsider = await fixture('outsider')
    await request(null, 401)
    await request(null, 401, { action: 'start', id: 'unknown' })
    await request(null, 401, undefined, '/friends')
    await request(host.token, 400, {
      action: 'create',
      game: 'game-of-captains',
      opponents: ['cpu'],
      userId: guest.id,
    })
    const create = {
      action: 'create',
      game: 'game-of-captains',
      opponents: ['cpu', guest.id],
    }
    await request(host.token, 403, create)
    await prisma.userRelation.createMany({
      data: [
        {
          userId: host.id,
          relatedUserId: guest.id,
          type: 'FRIEND',
          status: 'ACCEPTED',
        },
        {
          userId: guest.id,
          relatedUserId: host.id,
          type: 'FRIEND',
          status: 'ACCEPTED',
        },
      ],
    })
    const eligible = await request<{ id: number }[]>(
      host.token,
      200,
      undefined,
      '/friends',
    )
    assert.deepEqual(
      eligible.map((friend) => friend.id),
      [guest.id],
    )
    const lobby = await request<MatchView>(host.token, 200, create)
    matchIds.push(lobby.id)
    assert.equal(lobby.status, 'lobby')
    const query = '?id=' + lobby.id
    await request(outsider.token, 404, undefined, query)
    await request(guest.token, 400, undefined, query + '&since=-1')
    await request(host.token, 409, { action: 'start', id: lobby.id })
    await request(guest.token, 200, { action: 'accept', id: lobby.id })
    const first = await request<MatchView>(host.token, 200, {
      action: 'start',
      id: lobby.id,
    })
    assert.equal(first.turn, 'your-turn')
    assert.ok(first.legalActions.length)
    const command = {
      action: 'command',
      id: lobby.id,
      expectedRevision: first.revision,
      requestId: 'http-retry',
      command: first.legalActions[0],
    }
    await request(guest.token, 409, command)
    const [a, b] = await Promise.all([
      request<MatchView>(host.token, 200, command),
      request<MatchView>(host.token, 200, command),
    ])
    assert.equal(a.revision, b.revision)
    assert.equal(a.revision, first.revision + 2)

    const next = await request<MatchView>(
      guest.token,
      200,
      undefined,
      query + '&since=' + first.revision,
    )
    assert.equal(next.turn, 'your-turn')
    assert.equal(next.revision, a.revision)
    assert.equal(next.recap.length, 2)
    assert.ok(next.recap.every((entry) => entry.outcome))
    for (const key of ['seed', 'events', 'config', 'requestId', 'userId']) {
      assert.ok(!JSON.stringify(next).includes('"' + key + '"'), key)
    }
    const inbox = await request<Record<string, unknown>[]>(guest.token, 200)
    const summary = inbox.find((entry) => entry.id === lobby.id)
    assert.ok(summary)
    for (const key of ['board', 'legalActions', 'result']) {
      assert.ok(!Object.hasOwn(summary, key), key)
    }
    assert.deepEqual(await request(outsider.token, 200), [])
    await request(guest.token, 409, {
      ...command,
      requestId: 'stale-guest',
      command: next.legalActions[0],
    })
    const resumed = await request<MatchView>(guest.token, 200, {
      ...command,
      expectedRevision: next.revision,
      requestId: 'guest-resume',
      command: next.legalActions[0],
    })
    assert.equal(resumed.revision, next.revision + 1)
    await request(guest.token, 200, { action: 'resign', id: lobby.id })
    const rematch = await request<MatchView>(guest.token, 200, {
      action: 'rematch',
      id: lobby.id,
    })
    matchIds.push(rematch.id)
    assert.notEqual(rematch.id, lobby.id)
    assert.equal(rematch.status, 'lobby')
    type CouchView = Omit<MatchView, 'legalActions'> & {
      seatId: string
      board: ExpeditionView
      legalActions: ExpeditionCommand[]
      result: ExpeditionResult | null
    }
    const couchRules = SPACE_COUCH_RULES
    // Complete real mixed-seat matches, one stateless human request at a time.
    // Compare every server CPU action to deterministic replay.
    for (const opponents of [
      [guest.id],
      ['cpu', guest.id],
      ['cpu', guest.id, 'cpu'],
    ]) {
      const created = await request<CouchView>(host.token, 200, {
        action: 'create',
        game: couchRules.game,
        opponents,
      })
      matchIds.push(created.id)
      const id = created.id
      const suffix = '?id=' + id
      await request(guest.token, 200, { action: 'accept', id })
      let view = await request<CouchView>(host.token, 200, {
        action: 'start',
        id,
      })
      const guestSeat = 'seat-' + (opponents.indexOf(guest.id) + 1)
      const cursors = new Map<number, number>()
      const humanMoves = new Map<number, number>()
      let sawRecap = false
      let sawPrivateClue = false
      while (view.status === 'playing') {
        const actor = view.board.active === 'seat-0' ? host : guest
        assert.ok(['seat-0', guestSeat].includes(view.board.active!))
        const cursor = cursors.get(actor.id) ?? 0
        const current = await request<CouchView>(
          actor.token,
          200,
          undefined,
          suffix + '&since=' + cursor,
        )
        assert.equal(current.turn, 'your-turn')
        assert.equal(current.board.viewer, current.seatId)
        assert.ok(current.legalActions.length)
        assert.ok(current.recap.every((entry) => entry.revision > cursor))
        if (current.recap.length) sawRecap = true
        if (current.board.alienClue) sawPrivateClue = true
        for (const couch of current.board.couches) {
          assert.ok(!Object.hasOwn(couch, 'alien'))
          assert.ok(!Object.hasOwn(couch, 'alienClue'))
        }
        for (const key of [
          'seed',
          'rng',
          'events',
          'config',
          'requestId',
          'userId',
          'draw',
        ])
          assert.ok(!JSON.stringify(current).includes('"' + key + '"'), key)
        const action = {
          action: 'command',
          id,
          expectedRevision: current.revision,
          requestId: 'couch-turn-' + current.revision,
          command: couchRules.cpuChoice(current.board, current.legalActions),
        }
        view = await request<CouchView>(actor.token, 200, action)
        assert.ok(view.revision > current.revision)
        cursors.set(actor.id, view.revision)
        humanMoves.set(actor.id, (humanMoves.get(actor.id) ?? 0) + 1)
        assert.ok(view.revision <= 13 * (opponents.length + 1))
      }
      assert.equal(view.status, 'finished')
      assert.equal(view.revision, 13 * (opponents.length + 1))
      assert.equal(humanMoves.get(host.id), 13)
      assert.equal(humanMoves.get(guest.id), 13)
      assert.ok(sawRecap && sawPrivateClue && view.result?.winners.length)
      const persisted = await prisma.asyncGameMatch.findUniqueOrThrow({
        where: { id },
      })
      const match = JSON.parse(persisted.payload) as OnlineMatch
      const record = match.record as MatchRecord<
        ExpeditionState,
        ExpeditionCommand
      >
      assert.deepEqual(
        replayMatch(record.config, couchRules, record.events),
        record,
      )
      let replayed = couchRules.create(record.config)
      for (const event of record.events) {
        const seat = record.config.seats.find((s) => s.id === event.seatId)!
        if (seat.kind === 'cpu') {
          const expected = couchRules.cpuChoice(
            couchRules.playerView(replayed, seat.id),
            couchRules.legalActions(replayed, seat.id),
          )
          assert.deepEqual(event.command, expected)
        }
        replayed = couchRules.apply(replayed, event.seatId, event.command)
      }
      for (const account of [host, guest]) {
        const result = await request<CouchView>(
          account.token,
          200,
          undefined,
          suffix,
        )
        assert.deepEqual(result.result, view.result)
        assert.deepEqual(result.legalActions, [])
        const inbox = await request<Record<string, unknown>[]>(
          account.token,
          200,
        )
        const completed = inbox.find((entry) => entry.id === id)
        assert.equal(completed?.status, 'finished')
        assert.ok(!Object.hasOwn(completed!, 'board'))
      }
      const fresh = await request<CouchView>(guest.token, 200, {
        action: 'rematch',
        id,
      })
      matchIds.push(fresh.id)
      assert.notEqual(fresh.id, id)
      assert.equal(fresh.status, 'lobby')
      await request(host.token, 200, { action: 'accept', id: fresh.id })
      await request(guest.token, 200, { action: 'start', id: fresh.id })
      await request(guest.token, 200, { action: 'resign', id: fresh.id })
    }
    console.log(
      'Space Couch: authenticated 2/3/4-seat complete matches, CPU parity, private projections, reconnect, results and rematch verified.',
    )
    const rules = competitiveRulesFor()
    const expected = new Map<
      string,
      { wins: number; losses: number; ties: number; bestRenown: number }
    >()
    function tally(
      label: string,
      seat: string,
      result: NonNullable<ReturnType<typeof rules.terminalResult>>,
    ) {
      const username = 'online-http-' + label + '-' + run
      const score = result.scores.find((entry) => entry.id === seat)!
      const row = expected.get(username) ?? {
        wins: 0,
        losses: 0,
        ties: 0,
        bestRenown: 0,
      }
      if (!result.winners.includes(seat)) row.losses++
      else if (result.winners.length > 1) row.ties++
      else row.wins++
      assert.equal(typeof score.renown, 'number')
      row.bestRenown = Math.max(row.bestRenown, score.renown!)
      expected.set(username, row)
    }
    type DeepheartView = Omit<MatchView, 'legalActions'> & {
      seatId: string
      board: ReturnType<typeof rules.playerView>
      legalActions: DelveCommand[]
      result: ReturnType<typeof rules.terminalResult>
      recapOmitted: number
    }
    // Distinct authenticated clients, actual HTTP handlers and a migrated
    // disposable MariaDB, with neither human required to keep a session open.
    const { recoverOnlineMatchCpu } =
      await import('../../server/utils/sharedOnlineMatches')
    for (const opponents of [
      [guest.id],
      ['cpu', guest.id],
      ['cpu', guest.id, 'cpu'],
    ] as const) {
      const created = await request<DeepheartView>(host.token, 200, {
        action: 'create',
        game: rules.game,
        opponents,
      })
      matchIds.push(created.id)
      const id = created.id
      const suffix = '?id=' + id
      await request(outsider.token, 404, undefined, suffix)
      await request(host.token, 409, { action: 'start', id })
      await request(guest.token, 200, { action: 'accept', id })
      let view = await request<DeepheartView>(host.token, 200, {
        action: 'start',
        id,
      })
      // New matches are v6 (deepheart m8): each seat drafts from its own
      // private offer of up to four delvers per class.
      const offers = view.board.classDraft!.offers
      assert.equal(view.board.fourClassCrew, true)
      assert.deepEqual(
        [...view.board.heroes].sort(),
        Object.values(offers).flat().sort(),
      )
      for (const list of Object.values(offers))
        assert.ok(list.length >= 1 && list.length <= 4)
      assert.equal(view.turn, 'your-turn')
      const firstMove = {
        action: 'command',
        id,
        expectedRevision: view.revision,
        requestId: 'deepheart-first',
        command: view.legalActions[0],
      }
      await request(guest.token, 409, firstMove)
      // Force a persisted CPU-turn interruption in the four-seat case.
      if (opponents.length === 3) {
        const row = await prisma.asyncGameMatch.findUniqueOrThrow({
          where: { id },
        })
        const saved = JSON.parse(row.payload) as OnlineMatch
        const record = saved.record as MatchRecord<DelveState, DelveCommand>
        const moved = applyHumanCommand(record, rules, host.id, {
          matchId: id,
          game: rules.game,
          expectedRevision: record.revision,
          requestId: 'deepheart-first',
          command: view.legalActions[0]!,
        })
        assert.ok(moved.ok)
        const commit = await prisma.asyncGameMatch.updateMany({
          where: { id, revision: row.revision },
          data: {
            revision: { increment: 1 },
            payload: JSON.stringify({ ...saved, record: moved.record }),
          },
        })
        assert.equal(commit.count, 1)
        assert.equal(
          (await request<DeepheartView>(host.token, 200, undefined, suffix))
            .turn,
          'waiting',
        )
        await recoverOnlineMatchCpu(null)
        view = await request<DeepheartView>(host.token, 200, undefined, suffix)
        assert.equal(view.revision, 2)
        const retried = await request<DeepheartView>(host.token, 200, firstMove)
        assert.equal(retried.revision, 2)
      } else {
        const [a, b] = await Promise.all([
          request<DeepheartView>(host.token, 200, firstMove),
          request<DeepheartView>(host.token, 200, firstMove),
        ])
        assert.equal(a.revision, b.revision)
        view = a
      }
      const guestView = await request<DeepheartView>(
        guest.token,
        200,
        undefined,
        suffix + '&since=0',
      )
      assert.equal(guestView.turn, 'your-turn')
      assert.equal(guestView.recap.length, view.revision)
      await request(guest.token, 409, {
        ...firstMove,
        requestId: 'deepheart-stale',
        command: guestView.legalActions[0],
      })
      let moves = 0
      let sawHiddenHands = false
      // Finish each seating arrangement by alternating independent HTTP clients;
      // the real service executes CPU turns between their requests.
      while (view.status === 'playing') {
        assert.ok(++moves < 1200)
        const actor = view.board.active === 'seat-0' ? host : guest
        const current = await request<DeepheartView>(
          actor.token,
          200,
          undefined,
          suffix + '&since=' + view.revision,
        )
        assert.equal(current.turn, 'your-turn')
        assert.ok(current.legalActions.length)
        assert.equal(current.board.actor, current.seatId)
        const other = actor === host ? guest : host
        const opponent = await request<DeepheartView>(
          other.token,
          200,
          undefined,
          suffix,
        )
        assert.deepEqual(opponent.legalActions, [])
        assert.ok(
          current.board.players.every(
            (player) => !('hand' in player) && !('collection' in player),
          ),
        )
        if (current.board.own && opponent.board.own) {
          sawHiddenHands = true
          const visible = new Set(
            current.board.own.collection.map((card) => card.id),
          )
          assert.ok(
            opponent.board.own.hand.every((card) => !visible.has(card.id)),
          )
        }
        for (const key of [
          'seed',
          'rng',
          'events',
          'config',
          'requestId',
          'userId',
          'marketQueue',
          'monsterQueue',
          'roomQueue',
          'zones',
        ])
          assert.ok(!JSON.stringify(current).includes('"' + key + '"'), key)
        view = await request<DeepheartView>(actor.token, 200, {
          action: 'command',
          id,
          expectedRevision: current.revision,
          requestId: 'deepheart-turn-' + current.revision,
          command: rules.cpuChoice(current.board, current.legalActions),
        })
      }
      assert.equal(view.status, 'finished')
      assert.ok(sawHiddenHands)
      assert.ok(view.result?.winners.length)
      tally('host', 'seat-0', view.result!)
      tally('guest', 'seat-' + (opponents.indexOf(guest.id) + 1), view.result!)
      const persisted = await prisma.asyncGameMatch.findUniqueOrThrow({
        where: { id },
      })
      const match = JSON.parse(persisted.payload) as OnlineMatch
      const record = match.record as MatchRecord<DelveState, DelveCommand>
      assert.deepEqual(replayMatch(record.config, rules, record.events), record)
      assert.equal(
        record.events.filter((event) => event.requestId === 'deepheart-first')
          .length,
        1,
      )
      for (const account of [host, guest]) {
        const result = await request<DeepheartView>(
          account.token,
          200,
          undefined,
          suffix,
        )
        assert.deepEqual(result.result, view.result)
        const inbox = await request<Record<string, unknown>[]>(
          account.token,
          200,
        )
        const completed = inbox.find((entry) => entry.id === id)
        assert.equal(
          completed?.completedOutcome,
          view.result!.winners.includes(result.seatId) ? 'win' : 'completed',
        )
        assert.ok(!Object.hasOwn(completed!, 'board'))
      }
      const replayLobby = await request<DeepheartView>(guest.token, 200, {
        action: 'rematch',
        id,
      })
      matchIds.push(replayLobby.id)
      assert.equal(replayLobby.status, 'lobby')
      assert.notEqual(replayLobby.id, id)
      await request(host.token, 200, { action: 'accept', id: replayLobby.id })
      await request(guest.token, 200, { action: 'start', id: replayLobby.id })
      await request(guest.token, 200, { action: 'resign', id: replayLobby.id })
    }
    console.log(
      'Deepheart: authenticated 2/3/4-seat matches finished through HTTP and MariaDB, CPU recovery, replay, privacy, quest outcomes and rematch verified.',
    )
    // A non-friend completes an actual server-hosted CPU match. Unlike a
    // device-only CPU save, this has server-owned, persisted terminal evidence.
    const outsiderMatch = await request<DeepheartView>(outsider.token, 200, {
      action: 'create',
      game: rules.game,
      opponents: ['cpu'],
    })
    matchIds.push(outsiderMatch.id)
    let outsiderView = await request<DeepheartView>(outsider.token, 200, {
      action: 'start',
      id: outsiderMatch.id,
    })
    let outsiderMoves = 0
    while (outsiderView.status === 'playing') {
      assert.ok(++outsiderMoves < 1200)
      assert.equal(outsiderView.turn, 'your-turn')
      outsiderView = await request<DeepheartView>(outsider.token, 200, {
        action: 'command',
        id: outsiderMatch.id,
        expectedRevision: outsiderView.revision,
        requestId: 'rank-outsider-' + outsiderView.revision,
        command: rules.cpuChoice(outsiderView.board, outsiderView.legalActions),
      })
    }
    assert.equal(outsiderView.status, 'finished')
    assert.ok(outsiderView.result)
    tally('outsider', 'seat-0', outsiderView.result)

    type Rank = {
      rank: number
      username: string
      wins: number
      losses: number
      ties: number
      matches: number
      winRate: number
      bestRenown: number
    }
    async function rankings(token: string | null, status: number, query = '') {
      const response = await fetch(
        'http://127.0.0.1:' + port + '/api/deepheart/leaderboard' + query,
        {
          headers: token ? { authorization: 'Bearer ' + token } : {},
        },
      )
      assert.equal(response.status, status, query)
      return (await response.json()) as {
        success: boolean
        data: Rank[]
        meta: { total: number; skip: number; take: number }
      }
    }
    await rankings(null, 401)
    for (const query of [
      '?scope=unknown',
      '?metric=unknown',
      '?take=0',
      '?take=51',
      '?skip=-1',
    ])
      await rankings(host.token, 400, query)

    const all = await rankings(host.token, 200)
    assert.equal(all.success, true)
    assert.equal(all.meta.total, 3)
    for (const row of all.data) {
      const tally = expected.get(row.username)!
      assert.ok(tally)
      assert.deepEqual(
        {
          wins: row.wins,
          losses: row.losses,
          ties: row.ties,
          bestRenown: row.bestRenown,
        },
        tally,
      )
      assert.equal(row.matches, tally.wins + tally.losses + tally.ties)
      assert.equal(row.winRate, tally.wins / row.matches)
      assert.deepEqual(
        Object.keys(row).sort(),
        [
          'rank',
          'username',
          'wins',
          'losses',
          'ties',
          'matches',
          'winRate',
          'bestRenown',
        ].sort(),
      )
    }
    for (const metric of ['wins', 'winRate', 'bestRenown'] as const) {
      const full = await rankings(host.token, 200, '?metric=' + metric)
      assert.equal(full.data.length, 3)
      assert.ok(
        full.data.every(
          (row, i) => i === 0 || full.data[i - 1]![metric] >= row[metric],
        ),
      )
      const paged: Rank[] = []
      for (let skip = 0; skip < 3; skip++) {
        const page = await rankings(
          host.token,
          200,
          '?metric=' + metric + '&take=1&skip=' + skip,
        )
        assert.deepEqual(page.meta, { total: 3, skip, take: 1 })
        assert.equal(page.data[0]!.rank, skip + 1)
        paged.push(...page.data)
      }
      assert.deepEqual(paged, full.data)
    }
    const friendsRank = await rankings(host.token, 200, '?scope=friends')
    assert.deepEqual(
      new Set(friendsRank.data.map((row) => row.username)),
      new Set(['online-http-host-' + run, 'online-http-guest-' + run]),
    )
    const loneFriends = await rankings(outsider.token, 200, '?scope=friends')
    assert.deepEqual(
      loneFriends.data.map((row) => row.username),
      ['online-http-outsider-' + run],
    )
    await prisma.user.update({
      where: { id: outsider.id },
      data: { isRestricted: true },
    })
    assert.equal((await rankings(host.token, 200)).meta.total, 2)
    await prisma.user.update({
      where: { id: outsider.id },
      data: { isRestricted: false },
    })
    await prisma.userRelation.create({
      data: {
        userId: outsider.id,
        relatedUserId: host.id,
        type: 'BLOCK',
        status: 'ACCEPTED',
      },
    })
    assert.equal((await rankings(host.token, 200)).meta.total, 2)
    assert.equal((await rankings(outsider.token, 200)).meta.total, 2)
    console.log(
      'Deepheart leaderboard: authenticated real terminal results, all rankings, pagination, friend scope, exclusions and public field projection verified.',
    )
    console.log('Authenticated mixed-seat HTTP lifecycle verified.')
  } finally {
    server.close()
    await prisma.asyncGameMatch.deleteMany({
      where: { id: { in: matchIds } },
    })
    await prisma.user.deleteMany({ where: { id: { in: users } } })
    await prisma.$disconnect()
  }
}

main().catch((error) => {
  console.error(error)
  process.exitCode = 1
})
