import assert from 'node:assert/strict'
import {
  SF_LAST_CALL_DECK,
  sfLastCallCard,
  sfLastCallVisits,
  sfNewLastCall,
  sfResolveLastCall,
} from '../superfamous/lastCall'
import { sfResolveActivity } from '../superfamous/locations'

const random = () => 0.5
const seats = Array.from({ length: 4 }, () => ({
  armor: 0,
  credits: 0,
  renown: 0,
  morality: 0,
}))
const ids = SF_LAST_CALL_DECK.map((card) => card.id)
assert.equal(ids.length, 48)
assert.equal(new Set(ids).size, 48)
assert.deepEqual(sfNewLastCall(random), sfNewLastCall(random))
const state = sfNewLastCall(random)
const pool = 'last-call-pool-table'
const tab = 'last-call-tab'
state.deck = [
  pool,
  tab,
  ...state.deck.filter((id) => id !== pool && id !== tab),
]
const visit = sfResolveActivity(
  'last-call',
  { count: 0, warned: false, destroyed: false },
  4,
  [0, 1].map((seat) => ({
    seat,
    tokens: 1,
    armor: 0,
    stat: 0,
    priority: 0,
    bypass: false,
  })),
  () => {
    throw new Error('Uncontested visitors must not roll')
  },
  (eligible) => eligible[0]!,
)
assert.deepEqual(sfLastCallVisits(state, 1, visit, seats, random), [
  { seat: 0, card: pool },
  { seat: 1, card: tab },
])
assert.equal(seats[0]!.armor, 2)
assert.equal(seats[1]!.armor, 2)
assert.throws(() => sfLastCallVisits(state, 1, visit, seats, random))
assert.equal(sfResolveLastCall(state, seats, 1, pool, true), null)
assert.equal(sfResolveLastCall(state, seats, 0, pool, true), null)
assert.ok(sfResolveLastCall(state, seats, 0, pool, false))
assert.equal(seats[0]!.armor, 2)
assert.equal(sfResolveLastCall(state, seats, 1, tab, false), null)
assert.ok(sfResolveLastCall(state, seats, 1, tab, true))
assert.equal(seats[1]!.credits, 1)
assert.equal(sfResolveLastCall(state, seats, 1, tab, true), null)
assert.equal(seats[1]!.credits, 1)
assert.throws(() => sfLastCallVisits(state, 1, visit, seats, random))

// The two visits must draw distinct cards even when the pile reshuffles.
state.discard.push(...state.deck.splice(1))
const visits = sfLastCallVisits(state, 2, visit, seats, random)
assert.equal(new Set(visits.map((entry) => entry.card)).size, 2)
for (const entry of visits) {
  const card = sfLastCallCard(entry.card)
  assert.ok(
    sfResolveLastCall(state, seats, entry.seat, entry.card, !card.optional),
  )
}
assert.equal(state.pending.length, 0)
assert.equal(state.deck.length + state.discard.length, 48)
assert.deepEqual(JSON.parse(JSON.stringify(state)), state)

for (const card of SF_LAST_CALL_DECK) {
  const isolated = sfNewLastCall(random)
  isolated.pending = [{ seat: 0, card: card.id }]
  const player = { armor: 2, credits: 1, renown: 0, morality: 0 }
  assert.ok(sfResolveLastCall(isolated, [player], 0, card.id, true))
  assert.ok(player.armor >= 2)
  assert.ok(player.credits >= 0)
  assert.equal(sfResolveLastCall(isolated, [player], 0, card.id, true), null)
}
console.log('Superfamous Last Call events: OK')
