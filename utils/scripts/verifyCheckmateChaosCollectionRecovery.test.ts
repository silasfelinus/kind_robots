import assert from 'node:assert/strict'
import {
  clearPendingMutation,
  persistPendingMutation,
  readPendingMutation,
  type PendingCollectionMutation,
} from '../checkmateChaos/collectionRecovery'

const records = new Map<string, string>()
const storage = {
  getItem: (key: string) => records.get(key) ?? null,
  setItem: (key: string, value: string) => {
    records.set(key, value)
  },
  removeItem: (key: string) => {
    records.delete(key)
  },
}
const opening: PendingCollectionMutation = {
  requestId: 'pack-1',
  expectedRevision: 0,
  command: { kind: 'open' },
}
const sale: PendingCollectionMutation = {
  requestId: 'sale-2',
  expectedRevision: 1,
  command: { kind: 'sell', cardId: 'pawn-parade', count: 1 },
}
assert.equal(readPendingMutation(storage, 21), null)
assert.deepEqual(persistPendingMutation(storage, 21, opening), opening)
assert.deepEqual(readPendingMutation(storage, 21), opening)
assert.deepEqual(persistPendingMutation(storage, 21, sale), opening)
assert.equal(readPendingMutation(storage, 22), null)
assert.deepEqual(persistPendingMutation(storage, 22, sale), sale)
clearPendingMutation(storage, 21, sale.requestId)
assert.deepEqual(readPendingMutation(storage, 21), opening)
clearPendingMutation(storage, 21, opening.requestId)
assert.equal(readPendingMutation(storage, 21), null)
assert.deepEqual(readPendingMutation(storage, 22), sale)
assert.throws(() => persistPendingMutation(storage, 10, opening))
assert.throws(() =>
  persistPendingMutation(storage, 21, {
    ...sale,
    command: { kind: 'sell', cardId: 'not-a-card', count: 1 },
  }),
)
assert.throws(() =>
  persistPendingMutation(storage, 21, {
    ...sale,
    expectedRevision: -1,
  }),
)
assert.throws(() =>
  persistPendingMutation(
    {
      ...storage,
      setItem: () => {
        throw new Error('Storage disabled')
      },
    },
    21,
    opening,
  ),
)
assert.equal(readPendingMutation(storage, 21), null)
console.log(
  'Checkmate Chaos account-scoped transaction recovery fixtures passed',
)
