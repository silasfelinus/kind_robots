import assert from 'node:assert/strict'
import { test } from 'node:test'
import { parseMatchRequest } from '../server/utils/onlineMatchRequest'
import {
  onlineMatchService,
  type OnlineMatchStore,
  type ResolveRules,
  type StoredOnlineMatch,
} from '../server/utils/onlineMatchService'
import { BOG_WITCH_ONLINE_RULES as rules } from '../utils/bogWitch/online'
import {
  applyHumanCommand,
  applyNextCpuCommand,
  createMatch,
  matchPlayerView,
  replayMatch,
  type MatchConfig,
} from '../utils/multiplayer/match'

function config(seed = 11): MatchConfig {
  return {
    id: 'bog-test',
    game: rules.game,
    seed,
    rulesVersion: rules.rulesVersion,
    contentVersion: rules.contentVersion,
    seats: [
      { id: 'seat-0', kind: 'human', userId: 51 },
      { id: 'seat-1', kind: 'human', userId: 52 },
      { id: 'seat-2', kind: 'cpu' },
      { id: 'seat-3', kind: 'cpu' },
    ],
  }
}

test('trusted Bog Witch turns reject forged commands, outsiders and stale revisions', () => {
  let record = createMatch(config(), rules)
  assert.equal(matchPlayerView(record, rules, 99), null)
  for (const user of [51, 52]) {
    const view = matchPlayerView(record, rules, user)!
    for (const field of ['bog', 'grimoire', 'seed', 'random'])
      assert.equal(Object.hasOwn(view.board, field), false)
  }
  record.state.peek = { seat: 0, card: 'wisp' }
  assert.equal(matchPlayerView(record, rules, 51)!.board.peek?.card, 'wisp')
  assert.equal(matchPlayerView(record, rules, 52)!.board.peek, null)
  record.state.peek = null
  while (record.state.turn >= 2) {
    const next = applyNextCpuCommand(record, rules)!
    assert.ok(next.ok)
    record = next.record
  }
  const actor = record.state.turn === 0 ? 51 : 52
  const other = actor === 51 ? 52 : 51
  const canonical = rules.legalActions(
    record.state,
    `seat-${record.state.turn}`,
  )[0]!
  const request = {
    matchId: record.config.id,
    game: rules.game,
    expectedRevision: record.revision,
    requestId: 'first',
    command: canonical,
  }
  assert.deepEqual(applyHumanCommand(record, rules, 99, request), {
    ok: false,
    error: 'not-a-player',
  })
  assert.deepEqual(applyHumanCommand(record, rules, other, request), {
    ok: false,
    error: 'out-of-turn',
  })
  assert.deepEqual(
    applyHumanCommand(record, rules, actor, {
      ...request,
      command: { ...canonical, seed: 99 },
    }),
    { ok: false, error: 'invalid-command' },
  )
  const next = applyHumanCommand(record, rules, actor, request)
  assert.ok(next.ok)
  assert.equal(next.record.revision, record.revision + 1)
  const retry = applyHumanCommand(next.record, rules, actor, request)
  assert.ok(retry.ok && retry.duplicate)
  assert.deepEqual(
    applyHumanCommand(next.record, rules, actor, {
      ...request,
      requestId: 'second',
    }),
    { ok: false, error: 'stale-revision' },
  )
})

test('mixed human and CPU matches finish and replay the same trusted record', () => {
  for (let seed = 1; seed <= 12; seed++) {
    let record = createMatch(config(seed), rules)
    while (!rules.terminalResult(record.state)) {
      assert.ok(record.revision < 3000)
      const seat = record.state.turn
      const next =
        seat >= 2
          ? applyNextCpuCommand(record, rules)
          : applyHumanCommand(record, rules, seat === 0 ? 51 : 52, {
              matchId: record.config.id,
              game: record.config.game,
              expectedRevision: record.revision,
              requestId: 'human-' + record.revision,
              command: rules.cpuChoice(
                rules.playerView(record.state, `seat-${seat}`),
                rules.legalActions(record.state, `seat-${seat}`),
              ),
            })
      assert.ok(next?.ok)
      record = next.record
    }
    assert.equal(record.state.night, 6)
    assert.ok(rules.terminalResult(record.state)!.winners.length)
    const replayed = replayMatch(record.config, rules, record.events)
    assert.deepEqual(replayed, record)
  }
})

test('shared lobby service only starts after invited humans accept', async () => {
  const rows = new Map<string, StoredOnlineMatch>()
  const db: OnlineMatchStore = {
    async create(match) {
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
    async list() {
      return [...rows.values()].map((row) => structuredClone(row))
    },
  }
  const service = onlineMatchService(db, (game) =>
    game === rules.game ? (rules as ReturnType<ResolveRules>) : null,
  )
  assert.deepEqual(
    parseMatchRequest({
      action: 'create',
      game: 'bog-witch',
      opponents: [52, 'cpu'],
    }),
    { action: 'create', game: 'bog-witch', opponents: [52, 'cpu'] },
  )
  assert.equal(
    parseMatchRequest({ action: 'create', game: 'bog-witch', opponents: [10] }),
    null,
  )
  await assert.rejects(service.create('guest', rules.game, 10, ['cpu'], 1))
  await assert.rejects(service.create('guest-invite', rules.game, 51, [10], 1))
  const created = await service.create('lobby', rules.game, 51, [52, 'cpu'], 9)
  assert.equal(created.status, 'lobby')
  await assert.rejects(service.get('lobby', 99))
  await assert.rejects(service.accept('lobby', 99))
  await assert.rejects(service.start('lobby', 51))
  await service.accept('lobby', 52)
  const begun = await service.start('lobby', 51)
  assert.equal(begun.status, 'playing')
  const resumed = await service.get('lobby', 52)
  assert.equal(resumed.seatId, 'seat-1')
  assert.equal(resumed.revision, begun.revision)
  const serialized = JSON.stringify(resumed)
  for (const hidden of ['"bog":', '"seed":', '"grimoire":', '"random":'])
    assert.equal(serialized.includes(hidden), false)
})
