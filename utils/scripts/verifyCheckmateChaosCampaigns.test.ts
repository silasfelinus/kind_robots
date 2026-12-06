import assert from 'node:assert/strict'
import {
  CHAOS_ART_RECEIPTS,
  previewArtSources,
} from '../../server/utils/checkmateChaosArtReceipts'
import { CARDS, cardById } from '../checkmateChaos/cards'
import {
  createVariantBoard,
  resolveBoardEffect,
} from '../checkmateChaos/boardEffects'
import {
  CARD_PUZZLES,
  ENDING_PLATES,
  endingPlate,
} from '../checkmateChaos/campaignExtras'
import {
  applyMove,
  createGame,
  legalMoves,
  moveKey,
  parseFen,
  playMove,
} from '../checkmateChaos/chess'
import { CAMPAIGNS, PUZZLES, campaignRoute } from '../checkmateChaos/campaigns'

assert.equal(CAMPAIGNS.length, 3)
assert.equal(PUZZLES.length, 6)
const ids = new Set<string>()
for (const campaign of CAMPAIGNS) {
  assert.equal(campaign.chapters.length, 5)
  assert.equal(campaign.pacts.length, 2)
  assert.equal(Object.keys(campaign.endings).length, 4)
  assert.notEqual(campaign.pacts[0].encounter, campaign.pacts[1].encounter)
  for (const pact of campaign.pacts) {
    const route = campaignRoute(campaign, pact.id)
    assert.equal(route.length, 4)
    assert.equal(route[2]?.id, pact.encounter)
    assert.equal(route.at(-1)?.difficulty, 4)
  }
  assert.throws(() => campaignRoute(campaign, 'invalid'))
  for (const encounter of campaign.chapters) {
    assert.ok(!ids.has(encounter.id), encounter.id)
    ids.add(encounter.id)
    const position = parseFen(encounter.fen)
    const game = createGame(position)
    assert.equal(game.result, null, encounter.id)
    const moves = legalMoves(position)
    assert.ok(moves.length, encounter.id)
    assert.ok(encounter.maxPlies > 0)
    assert.ok(encounter.opening && encounter.success && encounter.failure)
    assert.ok(encounter.rewardChoices.every((id) => cardById(id)))
    const goal = encounter.objective
    if (goal.kind === 'checkmate') continue
    const witness = moves.find(
      (move) => moveKey(move) === moveKey(goal.witness),
    )
    assert.ok(witness, encounter.id)
    const next = applyMove(position, witness)
    if (goal.kind === 'mate-in-one') {
      assert.deepEqual(
        playMove(game, witness).result,
        { kind: 'checkmate', winner: position.t },
        encounter.id,
      )
    } else if (goal.kind === 'capture') {
      const captured = position.b[goal.square]!
      assert.notEqual(captured, '.')
      assert.notEqual(next.b[goal.square], captured)
    } else {
      assert.ok(witness.promotion)
      assert.notEqual(next.b[witness.to]?.toLowerCase(), 'p')
    }
  }
}
assert.equal(ids.size, 15)
assert.ok(
  CAMPAIGNS.some((world) =>
    world.chapters.some(
      (encounter) => encounter.scenario === 'pawn-after-move',
    ),
  ),
)
assert.ok(
  CAMPAIGNS.some((world) =>
    world.chapters.some(
      (encounter) => encounter.scenario === 'alternate-destination',
    ),
  ),
)
assert.equal(CARD_PUZZLES.length, 6)
assert.equal(new Set(CARD_PUZZLES.map((puzzle) => puzzle.id)).size, 6)
for (const puzzle of CARD_PUZZLES) {
  assert.ok(CAMPAIGNS.some((world) => world.id === puzzle.world))
  const position = parseFen(puzzle.fen)
  const target = position.b[puzzle.captureSquare]!
  assert.notEqual(target, '.')
  assert.equal(
    legalMoves(position).some((move) => move.to === puzzle.captureSquare),
    false,
    puzzle.id,
  )
  const card = cardById(puzzle.cardId)
  assert.ok(card && card.timing === 'instant' && card.effect.kind !== 'retire')
  const board = resolveBoardEffect(
    createVariantBoard(position),
    card.effect,
    puzzle.targets,
  )
  const move = legalMoves(board.position).find(
    (candidate) => moveKey(candidate) === moveKey(puzzle.witness),
  )
  assert.ok(move, puzzle.id)
  assert.equal(move.to, puzzle.captureSquare)
  const next = applyMove(board.position, move)
  assert.notEqual(next.b[puzzle.captureSquare], target)
  assert.equal(position.b[puzzle.captureSquare], target)
}
assert.equal(ENDING_PLATES.length, 12)
assert.equal(new Set(ENDING_PLATES.map((plate) => plate.path)).size, 12)
for (const world of CAMPAIGNS) {
  for (const outcome of ['victory', 'objective', 'retry', 'defeat'] as const) {
    const plate = endingPlate(world.id, outcome)
    assert.ok(world.endings[outcome])
    assert.ok(plate.prompt.length > 100)
    assert.ok(plate.path.endsWith(outcome + '.webp'))
  }
}
console.log('Checkmate Chaos campaign content fixtures passed')

assert.equal(CHAOS_ART_RECEIPTS.length, 215)
assert.equal(new Set(CHAOS_ART_RECEIPTS.map((item) => item.imageId)).size, 215)
assert.equal(new Set(CHAOS_ART_RECEIPTS.map((item) => item.jobId)).size, 215)
const paths = new Set(CHAOS_ART_RECEIPTS.map((item) => item.path))
assert.equal(paths.size, 215)
for (const card of CARDS) assert.ok(paths.has(card.artPath), card.id)
for (const ending of ENDING_PLATES)
  assert.ok(paths.has(ending.path), ending.path)
for (const world of CAMPAIGNS) {
  for (const encounter of world.chapters) {
    assert.ok(
      paths.has('/images/checkmate-chaos/encounters/' + encounter.id + '.webp'),
    )
  }
}
const receipt = CHAOS_ART_RECEIPTS[0]!
assert.deepEqual(
  previewArtSources([receipt.imageId, 1], (id) => '/test/' + id),
  {
    [receipt.path]: '/test/' + receipt.imageId,
  },
)
assert.deepEqual(
  previewArtSources([], () => {
    throw new Error('unexpected signing')
  }),
  {},
)
console.log(
  '215 unique rendered art receipts and bounded preview lookup passed',
)
