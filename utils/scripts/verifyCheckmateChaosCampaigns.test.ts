import assert from 'node:assert/strict'
import { cardById } from '../checkmateChaos/cards'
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
console.log('Checkmate Chaos campaign content fixtures passed')
