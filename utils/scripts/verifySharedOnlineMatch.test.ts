import assert from 'node:assert/strict'
import {
  onlineMatchService,
  type OnlineMatchStore,
  type StoredOnlineMatch,
  type ResolveRules,
} from '../../server/utils/onlineMatchService'
import { SPACE_COUCH_RULES } from '../gameOfCaptains/multiplayer/expeditionMatch'
import { DEEPHEART_COMPETITIVE_RULES } from '../deepheart/deckbuilding/competitiveDelve'

const rows = new Map<string, StoredOnlineMatch>()
const store: OnlineMatchStore = {
  async create(match) {
    if (rows.has(match.id)) throw new Error('duplicate')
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
    return [...rows.values()]
      .filter((row) =>
        row.match.config.seats.some(
          (seat) => seat.kind === 'human' && seat.userId === userId,
        ),
      )
      .map((row) => structuredClone(row))
  },
}
const resolve: ResolveRules = (game) =>
  (game === SPACE_COUCH_RULES.game
    ? SPACE_COUCH_RULES
    : game === DEEPHEART_COMPETITIVE_RULES.game
      ? DEEPHEART_COMPETITIVE_RULES
      : null) as ReturnType<ResolveRules>

async function main() {
  for (const game of [
    SPACE_COUCH_RULES.game,
    DEEPHEART_COMPETITIVE_RULES.game,
  ]) {
    let service = onlineMatchService(store, resolve)
    const id = 'match-' + game
    const lobby = await service.create(id, game, 1, ['cpu', 2, 'cpu'], 42)
    assert.equal(lobby.status, 'lobby')
    await assert.rejects(service.get(id, 999), /not-found/)
    await assert.rejects(service.accept(id, 999), /not-found/)
    await assert.rejects(service.start(id, 1), /not-ready/)
    await assert.rejects(service.start(id, 2), /forbidden/)
    await service.accept(id, 2)
    await service.accept(id, 2)
    const first = await service.start(id, 1)
    assert.equal(first.turn, 'your-turn')
    const command = first.legalActions[0]!
    const input = {
      expectedRevision: first.revision,
      requestId: 'first',
      command,
    }
    await assert.rejects(service.command(id, 2, input), /illegal-action/)
    const [a, b] = await Promise.all([
      service.command(id, 1, input),
      service.command(id, 1, input),
    ])
    assert.equal(a.revision, b.revision)
    assert.equal(
      rows
        .get(id)!
        .match.record!.events.filter((event) => event.requestId === 'first')
        .length,
      1,
    )
    assert.ok(
      a.revision > first.revision + 1,
      'CPU must advance without second human online',
    )
    service = onlineMatchService(store, resolve)
    const second = await service.get(id, 2)
    assert.equal(second.turn, 'your-turn')
    assert.ok(second.missedActions > 0)
    assert.equal((await service.list(999)).length, 0)
    assert.ok((await service.list(2)).some((row) => row.id === id))
    for (const key of [
      'seed',
      'rng',
      'events',
      'config',
      'marketQueue',
      'monsterQueue',
      'zones',
      'userId',
    ]) {
      assert.ok(!JSON.stringify(second).includes('"' + key + '"'), key)
    }
    await assert.rejects(
      service.command(id, 2, {
        expectedRevision: 0,
        requestId: 'stale',
        command: second.legalActions[0],
      }),
      /conflict/,
    )
    const resigned = await service.resign(id, 2)
    assert.equal(resigned.status, 'resigned')
    assert.equal(resigned.legalActions.length, 0)
    const rematch = await service.rematch(id, 2, id + '-rematch', 43)
    assert.equal(rematch.status, 'lobby')
    assert.equal(rematch.owner, true)
    await service.accept(rematch.id, 1)
    assert.equal((await service.start(rematch.id, 2)).turn, 'your-turn')
  }
  console.log(
    'Shared online service: both real adapters, invites, CAS retries, mixed CPU, privacy, reconnect and rematch.',
  )
}
main().catch((error) => {
  console.error(error)
  process.exitCode = 1
})
