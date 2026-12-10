import assert from 'node:assert/strict'
import { STARTER_DECKS } from '../checkmateChaos/cards'
import { createCollection } from '../checkmateChaos/collection'
import {
  addDeckCard,
  canAddDeckCard,
  removeDeckCard,
  savedDeckCards,
} from '../checkmateChaos/deckBuilder'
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

const deck = [...STARTER_DECKS[0].cards]
const account = createCollection()
let draft: string[] = []
for (const id of deck) draft = addDeckCard(account, draft, id)
assert.deepEqual(draft, deck)
assert.equal(canAddDeckCard(account, draft, deck[0]!), false)
assert.deepEqual(removeDeckCard(draft, 0), draft.slice(1))
assert.equal(canAddDeckCard(account, [deck[0]!, deck[0]!], deck[0]!), false)
assert.equal(canAddDeckCard(account, [], 'not-a-card'), false)
assert.deepEqual(savedDeckCards(account, { starter: deck }, 'starter'), deck)
assert.equal(
  savedDeckCards(account, { starter: deck.slice(1) }, 'starter'),
  null,
)
assert.equal(savedDeckCards(account, {}, '__proto__'), null)
const save: PendingCollectionMutation = {
  requestId: 'deck-save',
  expectedRevision: 2,
  command: { kind: 'save-deck', deckId: 'my-deck', cards: deck },
}
assert.deepEqual(persistPendingMutation(storage, 21, save), save)
assert.deepEqual(readPendingMutation(storage, 21), save)
clearPendingMutation(storage, 21, save.requestId)
const remove: PendingCollectionMutation = {
  requestId: 'deck-remove',
  expectedRevision: 3,
  command: { kind: 'remove-deck', deckId: 'my-deck' },
}
assert.deepEqual(persistPendingMutation(storage, 21, remove), remove)
clearPendingMutation(storage, 21, remove.requestId)
assert.throws(() =>
  persistPendingMutation(storage, 21, {
    ...save,
    command: { kind: 'save-deck', deckId: 'bad', cards: deck.slice(1) },
  }),
)
console.log('Owned deck composition and durable preset recovery passed')

const quest: PendingCollectionMutation = {
  requestId: 'quest-claim',
  expectedRevision: 4,
  command: {
    kind: 'claim-quest',
    questId: 'daily-booster',
    period: '2026-12-09',
  },
}
assert.deepEqual(persistPendingMutation(storage, 21, quest), quest)
clearPendingMutation(storage, 21, quest.requestId)
assert.throws(() =>
  persistPendingMutation(storage, 21, {
    ...quest,
    command: { kind: 'claim-quest', questId: 'invented', period: 'evergreen' },
  }),
)
