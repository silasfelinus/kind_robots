import assert from 'node:assert/strict'
import {
  CARDS,
  COPY_LIMIT,
  CORE_CARDS,
  DECK_POINTS,
  DECK_SIZE,
  DRAFT_POOL,
  STARTER_DECKS,
  cardById,
  deckCost,
  isLegalDeck,
} from '../checkmateChaos/cards'

assert.equal(CORE_CARDS.length, 24)
assert.equal(CARDS.length, 160)
assert.equal(CARDS.filter((card) => card.timing === 'instant').length, 120)
assert.equal(CARDS.filter((card) => card.timing === 'temporary').length, 36)
assert.equal(CARDS.filter((card) => card.timing === 'continuous').length, 4)
assert.equal(new Set(CARDS.map((card) => card.rules)).size, CARDS.length)
assert.equal(
  new Set(CARDS.map((card) => JSON.stringify(card.effect))).size,
  CARDS.length,
)
assert.equal(new Set(CARDS.map((card) => card.id)).size, CARDS.length)
assert.equal(new Set(CARDS.map((card) => card.artPath)).size, CARDS.length)
for (const card of CARDS) {
  assert.ok(Number.isInteger(card.points) && card.points >= 1)
  assert.ok(card.points <= 4)
  assert.ok(card.rules.endsWith('.'))
  assert.ok(card.artPrompt.length > 20)
  assert.equal(
    card.artPath,
    '/images/checkmate-chaos/cards/' + card.id + '.webp',
  )
  if (card.timing !== 'instant') {
    assert.ok(card.ruleKey)
    assert.equal(
      card.duration,
      card.timing === 'temporary' ? 'until-owner-next-start' : 'until-retired',
    )
  }
}
for (const starter of STARTER_DECKS) {
  assert.equal(starter.cards.length, DECK_SIZE)
  assert.ok(isLegalDeck(starter.cards), starter.id)
  assert.ok(deckCost(starter.cards)! <= DECK_POINTS)
}
assert.equal(DRAFT_POOL.length, 30)
assert.ok(DRAFT_POOL.every((id) => CORE_CARDS.some((card) => card.id === id)))
const pool = [...DRAFT_POOL]
for (const id of DRAFT_POOL) {
  assert.ok(cardById(id))
  assert.ok(pool.filter((candidate) => candidate === id).length <= COPY_LIMIT)
}
const cheapest = [...DRAFT_POOL]
  .sort((a, b) => cardById(a)!.points - cardById(b)!.points)
  .slice(0, DECK_SIZE)
assert.ok(isLegalDeck(cheapest), 'draft must have a feasible completion')
assert.equal(deckCost(['unknown']), null)
assert.ok(!isLegalDeck(Array(DECK_SIZE).fill('pawn-parade')))
assert.ok(!isLegalDeck(STARTER_DECKS[0].cards.slice(1)))
console.log('Checkmate Chaos catalog fixtures passed')
