import assert from 'node:assert/strict'
import { onlineChaosQuestCredit } from '../../server/utils/checkmateChaosQuestCredit'
import {
  ONLINE_DRAFT_RULES,
  ONLINE_COMPACT_DRAFT_RULES,
  ONLINE_CONSTRUCTED_RULES,
  type OnlineDraftView,
  type OnlineDraftCommand,
} from '../checkmateChaos/onlineDraft'
import {
  ONLINE_PUBLIC_RULES,
  type OnlineCheckmateCommand,
  type OnlinePublicBattleView,
} from '../checkmateChaos/onlinePublic'
import { replayMatch, type MatchEvent } from '../multiplayer/match'
import {
  onlineMatchService,
  type OnlineMatchStore,
  type StoredOnlineMatch,
  type ResolveRules,
} from '../../server/utils/onlineMatchService'
import { parseMatchRequest } from '../../server/utils/onlineMatchRequest'
import {
  authorizedMatchCardReceipts,
  CHAOS_ART_RECEIPTS,
  previewArtSources,
} from '../../server/utils/checkmateChaosArtReceipts'
import {
  CHAOS_REQUIRED_ART_PATHS,
  achievementPlatePath,
  encounterPlatePath,
  missingChaosArt,
} from '../checkmateChaos/artPaths'
import { CAMPAIGNS } from '../checkmateChaos/campaigns'
import {
  CHAOS_PREVIEW_ROUTE,
  CHAOS_WORKSPACE_ART,
  chaosWorkspaceSource,
} from '../checkmateChaos/workspaceArt'
import {
  campaignPortraits,
  CHAOS_PORTRAIT_PATHS,
} from '../checkmateChaos/portraitArt'
import { COLLECTION_AWARDS } from '../checkmateChaos/collectionAwards'
import { CARDS, STARTER_DECKS } from '../checkmateChaos/cards'

const rows = new Map<string, StoredOnlineMatch>()
const store: OnlineMatchStore = {
  async create(match) {
    assert.ok(!rows.has(match.id))
    rows.set(match.id, { revision: 0, match: structuredClone(match) })
  },
  async get(id) {
    return structuredClone(rows.get(id) ?? null)
  },
  async compareAndSwap(id, revision, match) {
    if (rows.get(id)?.revision !== revision) return false
    rows.set(id, { revision: revision + 1, match: structuredClone(match) })
    return true
  },
  async list(userId) {
    return [...rows.values()].filter((row) =>
      row.match.config.seats.some(
        (seat) => seat.kind === 'human' && seat.userId === userId,
      ),
    )
  },
}
const rulesList = [ONLINE_DRAFT_RULES, ONLINE_COMPACT_DRAFT_RULES]
const resolve: ResolveRules = (game) =>
  ([...rulesList, ONLINE_CONSTRUCTED_RULES, ...ONLINE_PUBLIC_RULES].find(
    (rules) => rules.game === game,
  ) ?? null) as ReturnType<ResolveRules>

async function verify() {
  const paths = CHAOS_ART_RECEIPTS.map((receipt) => receipt.path)
  assert.equal(new Set(paths).size, paths.length)
  assert.equal(
    new Set(CHAOS_REQUIRED_ART_PATHS).size,
    CHAOS_REQUIRED_ART_PATHS.length,
  )
  assert.equal(
    new Set(CHAOS_ART_RECEIPTS.map((receipt) => receipt.imageId)).size,
    paths.length,
  )
  for (const world of CAMPAIGNS)
    for (const chapter of world.chapters)
      assert.ok(paths.includes(encounterPlatePath(chapter.id)), chapter.id)
  const sources = previewArtSources(
    CHAOS_ART_RECEIPTS.map((receipt) => receipt.imageId),
    (id) => '/fixture/' + id,
  )
  assert.equal(CHAOS_PORTRAIT_PATHS.length, 6)
  assert.equal(new Set(CHAOS_PORTRAIT_PATHS).size, 6)
  for (const world of CAMPAIGNS) {
    assert.equal(campaignPortraits(world.id).length, 2)
  }
  assert.deepEqual(campaignPortraits('unknown'), [])
  for (const variant of ['icon', 'card', 'hero'] as const) {
    const url = sources[CHAOS_WORKSPACE_ART[variant]]
    assert.ok(url, variant)
    assert.equal(
      chaosWorkspaceSource(true, CHAOS_PREVIEW_ROUTE, variant, sources),
      url,
    )
    assert.equal(
      chaosWorkspaceSource(false, CHAOS_PREVIEW_ROUTE, variant, sources),
      '',
    )
    assert.equal(
      chaosWorkspaceSource(true, '/play/checkmate-chaos', variant, sources),
      '',
    )
    assert.equal(
      chaosWorkspaceSource(true, CHAOS_PREVIEW_ROUTE, variant, {}),
      '',
    )
  }
  const badgePaths = new Set(
    COLLECTION_AWARDS.map((award) => achievementPlatePath(award.id)),
  )
  assert.deepEqual(
    missingChaosArt(sources).filter((path) => !badgePaths.has(path)),
    [],
  )
  const withoutCard = Object.fromEntries(
    Object.entries(sources).filter(([path]) => path !== CARDS[0]!.artPath),
  )
  assert.ok(missingChaosArt(withoutCard).includes(CARDS[0]!.artPath))
  assert.ok(missingChaosArt({}).length >= CARDS.length)
  for (const rules of rulesList) {
    const id = rules.game
    let service = onlineMatchService(store, resolve)
    assert.ok(
      parseMatchRequest({ action: 'create', game: id, opponents: [22] }),
    )
    assert.equal(
      parseMatchRequest({ action: 'create', game: id, opponents: [22, 'cpu'] }),
      null,
    )
    assert.equal(
      parseMatchRequest({ action: 'create', game: id, opponents: [10] }),
      null,
    )
    await service.create(id, id, 21, [22], 42)
    const receipts = await authorizedMatchCardReceipts(22, id, service.get)
    assert.equal(receipts.length, CARDS.length)
    assert.deepEqual(
      new Set(receipts.map((receipt) => receipt.path)),
      new Set(CARDS.map((card) => card.artPath)),
    )
    await assert.rejects(
      authorizedMatchCardReceipts(23, id, service.get),
      /not-found/,
    )
    await assert.rejects(
      authorizedMatchCardReceipts(10, id, service.get),
      /Sign in first/,
    )
    await assert.rejects(
      authorizedMatchCardReceipts(22, id, async () => ({
        id,
        game: 'deepheart',
      })),
      /Match unavailable/,
    )
    await assert.rejects(service.start(id, 21), /not-ready/)
    await service.accept(id, 22)
    const start = await service.start(id, 21)
    const first = {
      expectedRevision: start.revision,
      requestId: 'first',
      command: start.legalActions[0],
    }
    await assert.rejects(service.command(id, 23, first), /not-found/)
    await assert.rejects(
      service.command(id, 21, {
        ...first,
        command: { ...(first.command as object), seatId: 'seat-1' },
      }),
      /illegal-action/,
    )
    await Promise.all([
      service.command(id, 21, first),
      service.command(id, 21, first),
    ])
    service = onlineMatchService(store, resolve)
    const second = await service.get(id, 22)
    const secondBoard = second.board as OnlineDraftView
    assert.equal(secondBoard.phase, 'draft')
    if (secondBoard.phase === 'draft')
      assert.equal(secondBoard.draft.picks.length, 0)
    assert.equal(second.revision, 1)
    for (const actor of [21, 22]) {
      for (let i = 0; i < 15; i++) {
        const view = await service.get(id, actor)
        const board = view.board as OnlineDraftView
        if (board.phase !== 'draft' || board.draft.ready) break
        await service.command(id, actor, {
          expectedRevision: view.revision,
          requestId: 'pick-' + actor + '-' + i,
          command: view.legalActions[0],
        })
      }
    }
    const white = await service.get(id, 21)
    const black = await service.get(id, 22)
    const whiteBoard = white.board as OnlineDraftView
    const blackBoard = black.board as OnlineDraftView
    assert.equal(whiteBoard.phase, 'battle')
    assert.equal(blackBoard.phase, 'battle')
    assert.equal(white.turn, 'your-turn')
    assert.equal(black.turn, 'waiting')
    assert.equal(black.legalActions.length, 0)
    if (whiteBoard.phase === 'battle' && blackBoard.phase === 'battle') {
      assert.equal(whiteBoard.match.hand.length, 3)
      assert.equal(blackBoard.match.hand.length, 3)
      assert.ok(
        whiteBoard.match.hand.every((card) =>
          card.instanceId.startsWith('white:'),
        ),
      )
      assert.ok(
        blackBoard.match.hand.every((card) =>
          card.instanceId.startsWith('black:'),
        ),
      )
      assert.ok(
        !JSON.stringify(black).includes(whiteBoard.match.hand[0]!.instanceId),
      )
    }
    const turn = {
      expectedRevision: white.revision,
      requestId: 'move',
      command: white.legalActions[0],
    }
    await assert.rejects(service.command(id, 22, turn), /illegal-action/)
    await service.command(id, 21, turn)
    assert.equal((await service.get(id, 22)).turn, 'your-turn')
    const record = rows.get(id)!.match.record!
    const replay = replayMatch(
      record.config,
      rules,
      record.events as MatchEvent<OnlineDraftCommand>[],
    )
    assert.deepEqual(replay.state, record.state)
    assert.ok(
      (await service.get(id, 22)).recap.every(
        (entry) => entry.outcome === null,
      ),
    )
    assert.equal((await service.resign(id, 22)).status, 'resigned')
  }
  const service = onlineMatchService(store, resolve)
  await service.create(
    'cpu-draft',
    ONLINE_COMPACT_DRAFT_RULES.game,
    21,
    ['cpu'],
    43,
  )
  const cpu = await service.start('cpu-draft', 21)
  assert.equal(cpu.revision, 12)
  const board = cpu.board as OnlineDraftView
  assert.equal(board.phase, 'draft')
  if (board.phase === 'draft') {
    assert.equal(board.draft.otherReady, true)
    assert.equal(board.draft.picks.length, 0)
  }
  let savedAvailable = true
  const selections = onlineMatchService(
    store,
    resolve,
    async (user, selection) => {
      if (
        savedAvailable &&
        selection.kind === 'saved' &&
        user === 21 &&
        selection.id === 'mine'
      )
        return [...STARTER_DECKS[0].cards]
      const starter = STARTER_DECKS.find((deck) => deck.id === selection.id)
      if (selection.kind !== 'starter' || !starter)
        throw new Error('Deck unavailable')
      return [...starter.cards]
    },
  )
  const game = ONLINE_CONSTRUCTED_RULES.game
  assert.ok(parseMatchRequest({ action: 'create', game, opponents: [22] }))
  assert.equal(
    parseMatchRequest({
      action: 'select-deck',
      id: 'saved-match',
      selection: { kind: 'saved', id: 'mine', cards: [] },
    }),
    null,
  )
  const selection = { kind: 'saved', id: 'mine' } as const
  await selections.create('saved-match', game, 21, [22], 99)
  await assert.rejects(
    selections.selectDeck('saved-match', 23, selection),
    /not-found/,
  )
  await assert.rejects(
    selections.selectDeck('saved-match', 22, selection),
    /not-ready/,
  )
  await selections.accept('saved-match', 22)
  await assert.rejects(
    selections.selectDeck('saved-match', 22, selection),
    /Deck unavailable/,
  )
  await selections.selectDeck('saved-match', 21, selection)
  const invited = await selections.get('saved-match', 22)
  assert.equal(invited.deckSelection, null)
  assert.equal(invited.decksReady, false)
  assert.ok(!JSON.stringify(invited).includes('mine'))
  await assert.rejects(selections.start('saved-match', 21), /not-ready/)
  await selections.selectDeck('saved-match', 22, {
    kind: 'starter',
    id: STARTER_DECKS[1].id,
  })
  savedAvailable = false
  await assert.rejects(selections.start('saved-match', 21), /Deck unavailable/)
  assert.equal((await selections.get('saved-match', 21)).status, 'lobby')
  savedAvailable = true
  const started = await selections.start('saved-match', 21)
  assert.equal((started.board as OnlineDraftView).phase, 'battle')
  assert.equal(started.turn, 'your-turn')
  assert.ok(!JSON.stringify(started).includes('checkmateDecks'))
  await assert.rejects(
    selections.selectDeck('saved-match', 21, selection),
    /not-ready/,
  )
  const savedRecord = rows.get('saved-match')!.match.record!
  assert.deepEqual(
    replayMatch(savedRecord.config, ONLINE_CONSTRUCTED_RULES, []).state,
    savedRecord.state,
  )
  for (const rules of ONLINE_PUBLIC_RULES) {
    const id = rules.game
    assert.ok(
      parseMatchRequest({ action: 'create', game: id, opponents: [22] }),
    )
    assert.equal(
      parseMatchRequest({ action: 'create', game: id, opponents: [10] }),
      null,
    )
    await service.create(id, id, 21, [22], 42)
    await service.accept(id, 22)
    const first = await service.start(id, 21)
    const white = first.board as OnlinePublicBattleView
    const black = (await service.get(id, 22)).board as OnlinePublicBattleView
    assert.deepEqual(white, black)
    assert.equal(white.match.hand.length, white.mode === 'shared' ? 3 : 0)
    assert.ok(!JSON.stringify(first).includes('"pile"'))
    assert.ok(!JSON.stringify(first).includes('"seed"'))
    const input = {
      expectedRevision: first.revision,
      requestId: 'first-move',
      command: first.legalActions[0],
    }
    await assert.rejects(service.command(id, 22, input), /illegal-action/)
    await service.command(id, 21, input)
    await service.command(id, 21, input)
    const waiting = await service.get(id, 22)
    assert.equal(waiting.revision, 1)
    assert.equal(waiting.turn, 'your-turn')
    const record = rows.get(id)!.match.record!
    assert.deepEqual(
      replayMatch(
        record.config,
        rules,
        record.events as MatchEvent<OnlineCheckmateCommand>[],
      ).state,
      record.state,
    )
    await assert.rejects(service.get(id, 23), /not-found/)
    await service.resign(id, 22)
    const rematch = await service.rematch(id, 22, id + '-again', 43)
    assert.equal(rematch.status, 'lobby')
    const cpuId = id + '-cpu'
    const created = await service.create(cpuId, id, 21, ['cpu'], 44)
    assert.equal(created.status, 'lobby')
    const cpuStart = await service.start(cpuId, 21)
    const after = await service.command(cpuId, 21, {
      expectedRevision: 0,
      requestId: 'cpu-move',
      command: cpuStart.legalActions[0],
    })
    assert.equal(after.revision, 2)
    assert.equal(after.turn, 'your-turn')
  }
  const notices: { userId: number; kind: string; matchId: string }[] = []
  const agreements = onlineMatchService(
    store,
    resolve,
    undefined,
    async (notice) => {
      notices.push(notice)
    },
  )
  const classic = ONLINE_PUBLIC_RULES.find(
    (rules) => rules.game === 'checkmate-chaos-classic',
  )!
  const id = 'mutual-draw'
  await agreements.create(id, classic.game, 21, [22], 77)
  await agreements.accept(id, 22)
  let snapshot = await agreements.start(id, 21)
  assert.deepEqual(
    notices.map(({ userId, kind }) => [userId, kind]),
    [
      [22, 'invite'],
      [21, 'accepted'],
    ],
  )
  snapshot = await agreements.draw(
    id,
    21,
    'offer-draw',
    snapshot.storageRevision,
  )
  await assert.rejects(
    agreements.draw(id, 23, 'accept-draw', snapshot.storageRevision),
    /not-found/,
  )
  await assert.rejects(
    agreements.draw(id, 21, 'accept-draw', snapshot.storageRevision),
    /not-ready/,
  )
  const offered = snapshot.storageRevision
  snapshot = await agreements.draw(id, 22, 'decline-draw', offered)
  await assert.rejects(
    agreements.draw(id, 22, 'accept-draw', offered),
    /conflict/,
  )
  snapshot = await agreements.draw(
    id,
    21,
    'offer-draw',
    snapshot.storageRevision,
  )
  const move = {
    expectedRevision: snapshot.revision,
    requestId: 'move-after-offer',
    command: snapshot.legalActions[0],
  }
  snapshot = await agreements.command(id, 21, move)
  assert.equal(snapshot.drawOffer, null)
  await agreements.command(id, 21, move)
  assert.equal(notices.filter((n) => n.kind === 'turn').length, 1)
  snapshot = await agreements.draw(
    id,
    22,
    'offer-draw',
    snapshot.storageRevision,
  )
  const accepted = await agreements.draw(
    id,
    21,
    'accept-draw',
    snapshot.storageRevision,
  )
  assert.equal(accepted.status, 'finished')
  assert.deepEqual(accepted.result, { kind: 'draw', reason: 'agreement' })
  assert.equal(accepted.legalActions.length, 0)
  assert.deepEqual(
    await agreements.draw(id, 21, 'accept-draw', snapshot.storageRevision),
    accepted,
  )
  assert.equal(notices.filter((n) => n.kind === 'finished').length, 1)
  await assert.rejects(
    agreements.command(id, 22, {
      expectedRevision: 1,
      requestId: 'after-draw',
      command: {},
    }),
    /not-ready/,
  )
  const record = rows.get(id)!.match
  assert.equal(onlineChaosQuestCredit(record, 21, resolve), null)
  assert.deepEqual(record.agreedDraw, {
    revision: 1,
    offeredBy: 'seat-1',
    acceptedBy: 'seat-0',
  })
  assert.deepEqual(
    replayMatch(
      record.record!.config,
      classic,
      record.record!.events as MatchEvent<OnlineCheckmateCommand>[],
    ).state,
    record.record!.state,
  )
  // The same persisted match must survive live polling, an uncertain
  // response and a server restart without duplicate moves or notices.
  for (const rules of [ONLINE_CONSTRUCTED_RULES, ...ONLINE_PUBLIC_RULES]) {
    const id = 'parity-' + rules.game
    const observed: { userId: number; kind: string }[] = []
    const makeService = () =>
      onlineMatchService(
        store,
        resolve,
        async (_user, selection) => {
          const deck = STARTER_DECKS.find((item) => item.id === selection.id)
          if (!deck) throw Error('Unknown starter')
          return [...deck.cards]
        },
        async (notice) => {
          observed.push(notice)
        },
      )
    let session = makeService()
    await session.create(id, rules.game, 21, [22], 42)
    await session.accept(id, 22)
    if (rules.game === ONLINE_CONSTRUCTED_RULES.game) {
      for (const [index, actor] of [21, 22].entries())
        await session.selectDeck(id, actor, {
          kind: 'starter',
          id: STARTER_DECKS[index]!.id,
        })
    }
    await session.start(id, 21)
    const start = await session.get(id, 21)
    const live = await session.get(id, 21, 0, true)
    assert.deepEqual(live.board, start.board)
    assert.equal(live.revision, start.revision)
    assert.equal(live.storageRevision, start.storageRevision)
    await assert.rejects(session.get(id, 23, 0, true), /not-found/)
    const input = {
      expectedRevision: start.revision,
      requestId: 'uncertain',
      command: start.legalActions[0],
    }
    await session.command(id, 21, input)
    session = makeService()
    const retry = await session.command(id, 21, input)
    assert.equal(retry.revision, 1)
    await assert.rejects(
      session.command(id, 21, { ...input, requestId: 'stale' }),
      /conflict/,
    )
    const peer = await session.get(id, 22, 0, true)
    assert.equal(peer.turn, 'your-turn')
    assert.equal(peer.revision, retry.revision)
    const next = {
      expectedRevision: peer.revision,
      requestId: 'peer-move',
      command: peer.legalActions[0],
    }
    const race = await Promise.allSettled([
      session.command(id, 22, next),
      session.command(id, 22, next),
      session.command(id, 22, { ...next, requestId: 'competing' }),
    ])
    assert.ok(race.some((entry) => entry.status === 'fulfilled'))
    assert.ok(race.some((entry) => entry.status === 'rejected'))
    const current = await session.get(id, 21)
    assert.equal(current.revision, 2)
    assert.deepEqual(
      observed
        .filter((notice) => notice.kind === 'turn')
        .map((notice) => notice.userId),
      [22, 21],
    )
    assert.equal(
      (await session.get(id, 21, 0, true)).storageRevision,
      current.storageRevision,
    )
    const offered = await session.draw(
      id,
      21,
      'offer-draw',
      current.storageRevision,
    )
    const terminal = await session.draw(
      id,
      22,
      'accept-draw',
      offered.storageRevision,
    )
    await session.draw(id, 22, 'accept-draw', offered.storageRevision)
    assert.equal(terminal.status, 'finished')
    assert.deepEqual((await session.get(id, 21)).result, terminal.result)
    assert.equal(
      observed.filter((notice) => notice.kind === 'finished').length,
      1,
    )
  }
  // Real Fool's Mate, with the standard board's 0x88 squares.
  const mateId = 'quest-fools-mate'
  await agreements.create(mateId, classic.game, 21, [22], 77)
  await agreements.accept(mateId, 22)
  await agreements.start(mateId, 21)
  for (const [index, [from, to]] of [
    [101, 85],
    [20, 52],
    [102, 70],
    [3, 71],
  ].entries()) {
    const actor = index % 2 === 0 ? 21 : 22
    const view = await agreements.get(mateId, actor)
    const action = view.legalActions.find((value) => {
      const command = value as {
        kind?: string
        turn?: { move?: { from: number; to: number } }
      }
      return (
        command.kind === 'turn' &&
        command.turn?.move?.from === from &&
        command.turn?.move?.to === to
      )
    })
    assert.ok(action)
    await agreements.command(mateId, actor, {
      expectedRevision: view.revision,
      requestId: 'mate-' + index,
      command: action,
    })
  }
  const terminalMatch = rows.get(mateId)!.match
  assert.equal(terminalMatch.status, 'finished')
  assert.deepEqual(onlineChaosQuestCredit(terminalMatch, 22, resolve), {
    receipt: 'online:' + mateId,
    metrics: ['online-match-completed', 'online-checkmate'],
  })
  assert.deepEqual(
    onlineChaosQuestCredit(terminalMatch, 21, resolve)?.metrics,
    ['online-match-completed'],
  )
  assert.equal(onlineChaosQuestCredit(terminalMatch, 23, resolve), null)
  console.log(
    'Checkmate Chaos online drafts: invite, private picks, CAS, replay, battle and CPU.',
  )
}
verify().catch((error) => {
  console.error(error)
  process.exitCode = 1
})
