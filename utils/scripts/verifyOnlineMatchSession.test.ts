import assert from 'node:assert/strict'
import { effectScope, ref } from 'vue'
import {
  createOnlineMatchSession,
  type OnlineMatchTransport,
} from '../../stores/helpers/onlineMatchSession'
import type { OnlineMatchView } from '../multiplayer/onlineClient'

const view: OnlineMatchView = {
  id: 'match-a',
  game: 'game-of-captains',
  storageRevision: 2,
  revision: 2,
  status: 'playing',
  seatId: 'couch-1',
  owner: true,
  accepted: true,
  seats: [],
  missedActions: 0,
  recap: [],
  recapOmitted: 0,
  turn: 'your-turn',
  board: { viewer: 'couch-1' },
  legalActions: [{ type: 'pass' }],
  result: null,
  resignedSeat: null,
}

type Reply = { success: boolean; data?: unknown; status?: number }
const calls: { url: string; options?: RequestInit }[] = []
const replies: (() => Promise<Reply>)[] = []
const transport: OnlineMatchTransport = async <T>(
  url: string,
  options?: RequestInit,
) => {
  calls.push({ url, options })
  const next = replies.shift()
  assert.ok(next, 'Unexpected request: ' + url)
  return (await next()) as { success: boolean; data?: T; status?: number }
}
const reply = (value: Reply) => replies.push(async () => value)

async function main() {
  const owner = ref<number | null>(1)
  const scope = effectScope()
  const client = scope.run(() =>
    createOnlineMatchSession(() => owner.value, transport),
  )!
  try {
    reply({ success: true, data: view })
    await client.open(view.id)
    assert.equal(client.selected.value?.revision, 2)
    assert.ok(!Object.hasOwn(client.matches.value[0]!, 'board'))
    assert.ok(calls.at(-1)?.url.endsWith('?id=match-a&since=0'))

    reply({ success: false, status: 503 })
    await client.play(0, 2)
    const pending = client.pending.value
    assert.ok(pending)
    const count = calls.length
    await client.open('match-b')
    assert.equal(calls.length, count)
    assert.equal(client.selected.value?.id, 'match-a')
    reply({ success: true, data: { ...view, revision: 3 } })
    await client.retryCommand()
    assert.equal(client.pending.value, null)
    assert.deepEqual(
      JSON.parse(String(calls.at(-1)?.options?.body)),
      pending,
    )

    let resolve!: (value: Reply) => void
    replies.push(() => new Promise<Reply>((done) => (resolve = done)))
    const stale = client.open(view.id)
    assert.ok(calls.at(-1)?.url.endsWith('?id=match-a&since=3'))
    owner.value = 2
    assert.equal(client.selected.value, null)
    assert.deepEqual(client.matches.value, [])
    assert.equal(client.busy.value, false)
    reply({ success: true, data: { ...view, id: 'match-b' } })
    await client.open('match-b')
    resolve({ success: true, data: view })
    await stale
    assert.equal(client.selected.value?.id, 'match-b')

    reply({ success: false, status: 404 })
    await client.open('match-b')
    assert.equal(client.selected.value, null)
    assert.deepEqual(client.matches.value, [])

    owner.value = null
    const before = calls.length
    await client.refreshInbox()
    assert.equal(calls.length, before)
    assert.equal(client.signedIn.value, false)
    assert.equal(replies.length, 0)
  } finally {
    scope.stop()
  }
  console.log('Online match session reconnect and account isolation verified.')
}

void main().catch((error) => {
  console.error(error)
  process.exitCode = 1
})
