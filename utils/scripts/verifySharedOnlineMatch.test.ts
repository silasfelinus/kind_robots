import assert from 'node:assert/strict'
import { effectScope, ref } from 'vue'
import { createOnlineMatchClient } from '../multiplayer/onlineMatchClient'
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

async function verifyClientAccountSwitch() {
  const scope = effectScope()
  const account = ref<number | null>(null)
  const requests: string[] = []
  let releaseOld: (value: unknown) => void = () => {}
  const oldFriends = new Promise<unknown>((resolve) => {
    releaseOld = resolve
  })
  async function request<T>(url: string): Promise<T> {
    const owner = account.value
    requests.push(owner + ':' + url)
    if (url.endsWith('/friends') && owner === 1)
      return (await oldFriends) as T
    return (
      url.endsWith('/friends')
        ? [{ id: 20, username: 'Second account friend' }]
        : [{ id: 'second-account-match', game: 'deepheart' }]
    ) as T
  }
  const client = scope.run(() =>
    createOnlineMatchClient('deepheart', account, async () => {}, request),
  )!
  try {
    await client.initialize()
    assert.equal(requests.length, 0)
    account.value = 1
    assert.equal(requests[0], '1:/api/online-matches/friends')
    account.value = 2
    for (let i = 0; i < 12; i++) await Promise.resolve()
    assert.deepEqual(
      client.friends.value.map((friend) => friend.id),
      [20],
    )
    assert.deepEqual(
      client.inbox.value.map((match) => match.id),
      ['second-account-match'],
    )
    releaseOld([{ id: 10, username: 'Old account friend' }])
    for (let i = 0; i < 12; i++) await Promise.resolve()
    assert.deepEqual(
      client.friends.value.map((friend) => friend.id),
      [20],
    )
    assert.ok(!requests.includes('1:/api/online-matches'))
    account.value = null
    assert.deepEqual(client.friends.value, [])
    assert.deepEqual(client.inbox.value, [])
    assert.equal(client.current.value, null)
    assert.equal(client.busy.value, false)
  } finally {
    releaseOld([])
    scope.stop()
  }
}

async function main() {
  await verifyClientAccountSwitch()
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
