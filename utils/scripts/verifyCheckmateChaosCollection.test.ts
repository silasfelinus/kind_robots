import { CAMPAIGNS, PUZZLES } from '../checkmateChaos/campaigns'
import { CARD_PUZZLES } from '../checkmateChaos/campaignExtras'
import assert from 'node:assert/strict'
import { CARDS, CORE_CARDS, STARTER_DECKS } from '../checkmateChaos/cards'
import {
  COLLECTION_AWARDS,
  GAMEPLAY_AWARD_BADGES,
  PUZZLE_COUNT,
  type CollectionAwardId,
  collectionAwardEligible,
  claimCollectionAward,
} from '../checkmateChaos/collectionAwards'
import { CARD_RARITIES } from '../checkmateChaos/rarities'
import {
  COLLECTION_CARDS,
  PACK_PRICE,
  PACK_SIZE,
  RARITY_WEIGHTS,
  SALE_VALUES,
  createCollection,
  openBooster,
  ownsLegalDeck,
  rarityForRoll,
  sellCopies,
  sellableCopies,
} from '../checkmateChaos/collection'

assert.equal(COLLECTION_CARDS.length, 160)
assert.equal(Object.keys(CARD_RARITIES).length, CARDS.length)
assert.equal(COLLECTION_CARDS.filter((card) => card.packEligible).length, 136)
assert.equal(CORE_CARDS.length, 24)
const start = createCollection()
assert.equal(Object.keys(start.owned).length, 24)
assert.equal(
  Object.values(start.owned).reduce((a, b) => a + b, 0),
  48,
)
assert.ok(STARTER_DECKS.every((deck) => ownsLegalDeck(start, deck.cards)))
assert.deepEqual([0, 64, 65, 89, 90, 98, 99].map(rarityForRoll), [
  'common',
  'common',
  'uncommon',
  'uncommon',
  'rare',
  'rare',
  'epic',
])
assert.throws(() => rarityForRoll(100))
assert.throws(() => rarityForRoll(-1))
assert.equal(
  Object.values(RARITY_WEIGHTS).reduce((a, b) => a + b, 0),
  100,
)
assert.ok(Math.max(...Object.values(SALE_VALUES)) * PACK_SIZE < PACK_PRICE)

for (const boundary of [0, 65, 90, 99]) {
  let calls = 0
  const opened = openBooster(start, () => (calls++ % 2 === 0 ? boundary : 0))
  const id = opened.cards[0]!
  const card = COLLECTION_CARDS.find((item) => item.id === id)!
  assert.equal(card.rarity, rarityForRoll(boundary))
  assert.ok(card.packEligible)
  assert.equal(opened.cards.length, PACK_SIZE)
  assert.ok(opened.cards.every((item) => item === id))
  assert.deepEqual(opened.newCards, [true, false, false, false, false])
  const repeat = openBooster({ ...opened.state, coins: PACK_PRICE }, () => 0)
  if (boundary === 0) {
    assert.deepEqual(repeat.newCards, [false, false, false, false, false])
  }
  assert.equal(opened.state.owned[id], PACK_SIZE)
  assert.equal(opened.state.coins, 0)
  assert.equal(opened.state.revision, 1)
  assert.equal(sellableCopies(opened.state, id, []), PACK_SIZE - 1)
  assert.equal(sellableCopies(opened.state, id, [{ cards: [id, id] }]), 3)
  assert.throws(() => sellCopies(opened.state, id, 5, []))
  assert.throws(() => sellCopies(opened.state, id, -1, []))
  assert.throws(() => sellCopies(opened.state, id, 4, [{ cards: [id, id] }]))
  const sold = sellCopies(opened.state, id, 3, [{ cards: [id, id] }])
  assert.equal(sold.state.owned[id], 2)
  assert.equal(sold.coins, 3 * card.sellValue)
  assert.equal(sold.state.revision, 2)
  assert.ok(sold.state.coins < PACK_PRICE)
  assert.throws(() => openBooster(sold.state, () => 0))
  assert.equal(opened.state.owned[id], 5)
}
assert.throws(() => openBooster(start, (upper) => upper))
assert.throws(() => sellCopies(start, 'pawn-parade', 1, []))
assert.throws(() => sellCopies(start, 'not-a-card', 1, []))
assert.equal(start.coins, 100)
assert.equal(start.revision, 0)
assert.deepEqual(start, createCollection())
assert.ok(!ownsLegalDeck(start, Array(15).fill('crown-exchange')))
console.log('Checkmate Chaos collection fixtures passed')

assert.equal(COLLECTION_AWARDS.length, 21)
assert.equal(new Set(COLLECTION_AWARDS.map((award) => award.id)).size, 21)
assert.ok(
  COLLECTION_AWARDS.every((award) => !collectionAwardEligible(start, award.id)),
)
const full = {
  ...start,
  owned: Object.fromEntries(
    COLLECTION_CARDS.map((card) => [card.id, Math.max(2, card.starterCopies)]),
  ),
}
const decks = {
  a: STARTER_DECKS[0].cards,
  b: STARTER_DECKS[0].cards,
  c: STARTER_DECKS[0].cards,
}
const milestones = [
  ...CAMPAIGNS.flatMap((world) => [
    'story:' + world.id,
    ...world.pacts.map((pact) => 'pact:' + world.id + ':' + pact.id),
    ...world.chapters.map((chapter) => 'chapter:' + chapter.id),
  ]),
  ...PUZZLES.map((puzzle) => 'puzzle:' + puzzle.id),
  ...CARD_PUZZLES.map((puzzle) => 'puzzle:' + puzzle.id),
  'run:ashen-checkmate',
  'run-route:bold',
]
assert.equal(PUZZLE_COUNT, 12)
// Gameplay awards need verified play, never collection size alone.
for (const id of Object.keys(GAMEPLAY_AWARD_BADGES) as CollectionAwardId[])
  assert.equal(collectionAwardEligible(full, id, decks), false, id)
assert.equal(
  collectionAwardEligible(
    full,
    'all-puzzles',
    decks,
    milestones
      .slice(0, -2)
      .filter((entry) => !entry.startsWith('puzzle:'))
      .concat(['puzzle:first-sprinkle']),
  ),
  false,
)
assert.equal(
  collectionAwardEligible(full, 'two-roads', decks, [
    'pact:sugarbomb-kingdom:shelter',
    'pact:ashen-checkmate:oath',
  ]),
  false,
)
assert.equal(
  collectionAwardEligible(full, 'two-roads', decks, [
    'pact:ashen-checkmate:vigil',
    'pact:ashen-checkmate:oath',
  ]),
  true,
)
assert.equal(
  collectionAwardEligible(full, 'run-victory', decks, ['run-route:safe']),
  false,
)
let ledger: ReturnType<typeof claimCollectionAward> = {
  state: full,
  claimed: [],
  coins: 0,
}
for (const award of COLLECTION_AWARDS) {
  assert.ok(
    collectionAwardEligible(full, award.id, decks, milestones),
    award.id,
  )
  ledger = claimCollectionAward(
    ledger.state,
    ledger.claimed,
    award.id,
    decks,
    milestones,
  )
  assert.throws(() =>
    claimCollectionAward(
      ledger.state,
      ledger.claimed,
      award.id,
      decks,
      milestones,
    ),
  )
}
assert.equal(ledger.claimed.length, 21)
assert.equal(
  ledger.state.coins,
  start.coins + COLLECTION_AWARDS.reduce((sum, award) => sum + award.coins, 0),
)
assert.equal(ledger.state.revision, 21)
assert.equal(
  collectionAwardEligible(full, 'three-decks', { forged: ['bad'] }),
  false,
)
