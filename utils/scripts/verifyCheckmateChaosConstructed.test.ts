import assert from 'node:assert/strict'
import { previewCardChoices } from '../checkmateChaos/previewChoices'
import { legalVariantTurns } from '../checkmateChaos/legalTurns'
import {
  CATALOG_VERSION,
  STARTER_DECKS,
  isLegalDeck,
} from '../checkmateChaos/cards'
import {
  createDraft,
  completeCpuDraft,
  draftedMatchConfig,
  draftView,
} from '../checkmateChaos/draft'
import { initialPosition, toFen } from '../checkmateChaos/chess'
import { createPile, drawOne, refillHand } from '../checkmateChaos/cardZones'
import {
  applyConstructedTurn,
  createConstructedMatch,
  constructedTurns,
  constructedView,
  replayConstructed,
  repetitionKey,
  type ConstructedConfig,
  type ConstructedCommand,
} from '../checkmateChaos/constructedMatch'

const config: ConstructedConfig = {
  version: 1,
  catalogVersion: CATALOG_VERSION,
  initialFen: toFen(initialPosition('classic')),
  scenario: null,
  seed: 42,
  decks: { 1: STARTER_DECKS[0].cards, [-1]: STARTER_DECKS[1].cards },
}
const root = createConstructedMatch(config)
assert.deepEqual(root, createConstructedMatch(config))
assert.equal(root.zones[1].hand.length, 3)
assert.equal(root.zones[-1].deck.length, 12)
assert.equal(root.result, null)
assert.equal(
  new Set(
    [
      ...root.zones[1].hand,
      ...root.zones[1].deck,
      ...root.zones[-1].hand,
      ...root.zones[-1].deck,
    ].map((card) => card.instanceId),
  ).size,
  30,
)
const view = constructedView(root, 1)
assert.equal(view.hand.length, 3)
assert.ok(!('zones' in view))
assert.ok(!('history' in view))
assert.deepEqual(view.publicMoves, [])
assert.ok(!JSON.stringify(view).includes(root.zones[-1].deck[0]!.instanceId))

const before = JSON.stringify(root)
const first = constructedTurns(root).next().value!
const discardIds = root.zones[1].hand.map((card) => card.instanceId).reverse()
const next = applyConstructedTurn(root, { ...first, discardIds })
assert.equal(next.board.ply, 1)
assert.equal(next.zones[1].hand.length, 3)
assert.equal(next.zones[1].deck.length, 9)
assert.equal(next.zones[1].discard.length, 3)
assert.deepEqual(next.zones[-1], root.zones[-1])
assert.equal(next.publicMoves?.length, 1)
assert.deepEqual(
  constructedView(next, 1).publicMoves,
  constructedView(next, -1).publicMoves,
)
assert.ok(
  !JSON.stringify(constructedView(next, -1).publicMoves).includes('instanceId'),
)
assert.deepEqual(
  next,
  applyConstructedTurn(root, {
    ...first,
    discardIds: [...discardIds].reverse(),
  }),
)
assert.throws(() =>
  applyConstructedTurn(root, {
    ...first,
    discardIds: [discardIds[0]!, discardIds[0]!],
  }),
)
assert.throws(() =>
  applyConstructedTurn(root, {
    ...first,
    card: root.zones[-1].hand[0]!,
  }),
)
assert.throws(() =>
  applyConstructedTurn(root, {
    ...first,
    move: { from: 0, to: 0 },
    discardIds,
  }),
)
assert.equal(JSON.stringify(root), before)

const cardTurn = Array.from(constructedTurns(root)).find((turn) => turn.card)
assert.ok(cardTurn)
const afterCard = applyConstructedTurn(root, cardTurn)
assert.equal(afterCard.board.ply, 1)
assert.equal(afterCard.zones[1].hand.length, 3)
assert.ok(
  !afterCard.zones[1].hand.some(
    (card) => card.instanceId === cardTurn.card?.instanceId,
  ),
)
assert.throws(() =>
  applyConstructedTurn(root, { ...cardTurn, discardIds: [discardIds[0]!] }),
)
assert.throws(() =>
  applyConstructedTurn(root, {
    ...cardTurn,
    card: { ...cardTurn.card!, cardId: 'not-real' },
  }),
)

const pile = createPile(['pawn-parade', 'pawn-parade'], 1, 'test')
const one = drawOne(pile)
assert.ok(one.card)
const two = drawOne(one.pile)
assert.ok(two.card)
assert.notEqual(one.card.instanceId, two.card.instanceId)
assert.equal(drawOne(two.pile).card, null)
const recycled = refillHand({
  ...two.pile,
  discard: [one.card, two.card],
  hand: [],
})
assert.equal(recycled.hand.length, 2)
assert.equal(recycled.discard.length, 0)
assert.equal(new Set(recycled.hand.map((card) => card.instanceId)).size, 2)

const commands: ConstructedCommand[] = [{ ...first, discardIds }]
let state = next
for (let i = 0; i < 8 && !state.result; i++) {
  const turn = constructedTurns(state).next().value!
  commands.push(turn)
  state = applyConstructedTurn(state, turn)
}
assert.deepEqual(
  replayConstructed(config, JSON.parse(JSON.stringify(commands))),
  state,
)
assert.notEqual(repetitionKey(root), repetitionKey(next))
assert.notEqual(
  repetitionKey(root),
  repetitionKey({
    ...root,
    zones: {
      ...root.zones,
      1: { ...root.zones[1], rng: root.zones[1].rng + 1 },
    },
  }),
)
const repeated = applyConstructedTurn(
  {
    ...root,
    history: Array(4).fill(repetitionKey(next)),
  },
  { ...first, discardIds },
)
assert.deepEqual(repeated.result, { kind: 'draw', reason: 'fivefold' })
assert.throws(() => applyConstructedTurn(repeated, first))
console.log('Checkmate Chaos deterministic card-zone and match fixtures passed')

// The local preview groups only actual complete turns for a selected instance.
for (const instance of root.zones[1].hand) {
  const choices = previewCardChoices(root.board, instance)
  const expected = [...legalVariantTurns(root.board, [instance])].filter(
    (turn) => turn.card?.instanceId === instance.instanceId,
  )
  assert.deepEqual(
    choices.flatMap((choice) => choice.turns),
    expected,
  )
  for (const choice of choices) {
    assert.ok(choice.label)
    assert.ok(
      choice.turns.every(
        (turn) => JSON.stringify(turn.card) === JSON.stringify(choice.play),
      ),
    )
  }
}

const compact = completeCpuDraft(
  completeCpuDraft(createDraft(55, 'compact'), 1),
  -1,
)
const compactConfig = draftedMatchConfig(compact, config.initialFen, 42)
assert.equal(compactConfig.deckFormat, 'compact')
for (const seat of [1, -1] as const) {
  assert.equal(draftView(compact, seat).ready, true)
  assert.equal(compactConfig.decks[seat].length, 12)
  assert.equal(new Set(compactConfig.decks[seat]).size, 12)
  assert.ok(isLegalDeck(compactConfig.decks[seat], 'compact'))
  assert.equal(isLegalDeck(compactConfig.decks[seat]), false)
}
const compactMatch = createConstructedMatch(compactConfig)
assert.equal(compactMatch.zones[1].hand.length, 3)
assert.equal(compactMatch.zones[1].deck.length, 9)
assert.throws(() =>
  createConstructedMatch({ ...compactConfig, deckFormat: 'standard' }),
)
assert.deepEqual(replayConstructed(compactConfig, []), compactMatch)
