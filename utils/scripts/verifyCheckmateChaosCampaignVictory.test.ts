import assert from 'node:assert/strict'
import { CAMPAIGNS } from '../checkmateChaos/campaigns'
import {
  startEncounter,
  challengeAdvice,
  challengeCpuTurn,
  applyChallengeTurn,
  replayChallenge,
  startStory,
  playStoryTurn,
  advanceStory,
  storyEnding,
  challengeHint,
  type ChallengeState,
} from '../checkmateChaos/challengePlay'
import { parseFen } from '../checkmateChaos/chess'
import {
  createVariantState,
  resolveVariantTurn,
} from '../checkmateChaos/variantTurns'
import { chooseChallengeAdviceTurn } from '../checkmateChaos/cpu'
import { variantOutcome } from '../checkmateChaos/legalTurns'

// A legal move can stalemate the opponent. Prefer a live move or checkmate.
const board = createVariantState(parseFen('k7/8/2KQ4/8/8/8/8/8 w - - 0 1'))
const advice = chooseChallengeAdviceTurn(board, [])
assert.ok(advice)
assert.notEqual(
  variantOutcome(resolveVariantTurn(board, advice).state, [])?.kind,
  'draw',
)

const requested = process.argv[2]
const worlds = CAMPAIGNS.filter((world) => !requested || world.id === requested)
assert.ok(worlds.length, 'Unknown campaign')
for (const world of worlds) {
  const battles = new Map<string, ChallengeState>()
  for (const encounter of world.chapters.filter(
    (item) => item.objective.kind === 'checkmate',
  )) {
    let state = startEncounter(encounter.id)
    const start = performance.now()
    while (!state.result) {
      const turn =
        state.board.position.t === state.player
          ? challengeAdvice(state)
          : challengeCpuTurn(state)
      assert.ok(turn, encounter.id + ': live position must have a legal turn')
      state = applyChallengeTurn(state, turn)
      assert.ok(state.history.length <= encounter.maxPlies)
    }
    assert.deepEqual(
      replayChallenge('story', encounter.id, state.history),
      state,
    )
    if (
      [
        'royal-shelter',
        'ember-vigil',
        'iron-judgment',
        'house-insurance',
        'final-spin',
      ].includes(encounter.id)
    )
      assert.equal(
        state.result.outcome,
        'success',
        encounter.id + ': existing victory witness must remain reachable',
      )
    battles.set(encounter.id, state)
    console.log(
      'CAMPAIGN_VICTORY ' +
        JSON.stringify({
          world: world.id,
          encounter: encounter.id,
          plies: state.history.length,
          ...state.result,
          ms: Math.round(performance.now() - start),
        }),
    )
  }
  for (const pact of world.pacts) {
    let run = startStory(world.id, pact.id)
    for (let i = 0; i < 2; i++) {
      const hint = challengeHint(run.encounter)
      assert.ok(hint)
      run = advanceStory(playStoryTurn(run, hint))
    }
    for (let i = 2; i < 4; i++) {
      assert.equal(run.encounter.challenge.kind, 'story')
      if (run.encounter.challenge.kind !== 'story')
        throw Error('Expected story battle')
      const receipt = battles.get(run.encounter.challenge.encounter.id)
      assert.ok(receipt)
      for (const turn of receipt.history) run = playStoryTurn(run, turn)
      if (run.encounter.result?.outcome !== 'success') break
      run = advanceStory(run)
    }
    console.log(
      'CAMPAIGN_ROUTE ' +
        JSON.stringify({
          world: world.id,
          pact: pact.id,
          completed: run.completed,
          ending: storyEnding(run)?.outcome,
        }),
    )
  }
}
