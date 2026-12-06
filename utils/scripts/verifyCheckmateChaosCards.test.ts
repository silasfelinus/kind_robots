import assert from 'node:assert/strict'
import {
  createDraft,
  draftView,
  pickDraftCard,
  completeCpuDraft,
  draftedMatchConfig,
  canFinishDraft,
} from '../checkmateChaos/draft'
import { initialPosition, toFen } from '../checkmateChaos/chess'
import { createConstructedMatch } from '../checkmateChaos/constructedMatch'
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

for (const seed of [0, 1, 12345, 0xffffffff]) {
  const root = createDraft(seed)
  assert.deepEqual(root, createDraft(seed))
  assert.deepEqual(draftView(root, 1).options, draftView(root, -1).options)
  assert.ok(canFinishDraft(root.seats[1]))
  assert.throws(() =>
    draftedMatchConfig(root, toFen(initialPosition('classic')), 7),
  )
  let state = root
  for (let count = 0; count < DECK_SIZE; count++) {
    const view = draftView(state, 1)
    const pick = view.options
      .filter((card) => card.enabled)
      .sort(
        (a, b) => cardById(b.cardId)!.points - cardById(a.cardId)!.points,
      )[0]!
    const before = JSON.stringify(state)
    assert.throws(() => pickDraftCard(state, 1, pick.instanceId, count + 1))
    assert.throws(() => pickDraftCard(state, 1, 'forged', count))
    const next = pickDraftCard(state, 1, pick.instanceId, count)
    assert.equal(JSON.stringify(state), before)
    assert.ok(canFinishDraft(next.seats[1]))
    assert.throws(() => pickDraftCard(next, 1, pick.instanceId, count + 1))
    assert.deepEqual(draftView(next, -1).options, draftView(root, -1).options)
    state = next
  }
  assert.equal(draftView(state, -1).otherReady, true)
  assert.equal(draftView(state, -1).picks.length, 0)
  assert.ok(!('seats' in draftView(state, -1)))
  const complete = completeCpuDraft(state, -1)
  assert.deepEqual(complete, completeCpuDraft(state, -1))
  const config = draftedMatchConfig(
    complete,
    toFen(initialPosition('classic')),
    7,
  )
  assert.ok(isLegalDeck(config.decks[1]) && isLegalDeck(config.decks[-1]))
  const match = createConstructedMatch(config)
  assert.equal(match.zones[1].hand.length, 3)
  assert.equal(match.zones[-1].hand.length, 3)
}
console.log(
  'Seeded private drafts: feasible expensive picks, CPU, privacy, replay and match setup passed',
)
