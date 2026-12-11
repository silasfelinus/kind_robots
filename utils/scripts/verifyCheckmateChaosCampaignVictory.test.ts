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
import { legalVariantTurns, variantOutcome } from '../checkmateChaos/legalTurns'
import { encodeStoryCheckpoint } from '../checkmateChaos/storySave'
import { verifyStoryJournal } from '../checkmateChaos/playVerification'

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
    assert.equal(storyEnding(run)?.outcome, 'victory', world.id + ':' + pact.id)
    // Server play credit: full strict replay, every opponent turn is the CPU's.
    const journal = encodeStoryCheckpoint({ story: run, puzzle: null })
    const verifyStart = performance.now()
    const verified = verifyStoryJournal(journal)
    const verifyMs = Math.round(performance.now() - verifyStart)
    assert.deepEqual(
      verified.milestones.filter((entry) => !entry.startsWith('chapter:')),
      ['story:' + world.id, 'pact:' + world.id + ':' + pact.id],
    )
    assert.deepEqual(
      verified.milestones.filter((entry) => entry.startsWith('chapter:')),
      run.completed.map((id) => 'chapter:' + id),
    )
    assert.equal(verified.wins.length, 4)
    const raw = JSON.parse(journal)
    const finale = raw.story.turns as typeof run.encounter.history
    const finaleStart = startEncounter(run.completed[3]!)
    const cpuAt = finale.findIndex((_, index) => index % 2 === 1)
    if (cpuAt > 0) {
      const at = finale.slice(0, cpuAt).reduce(applyChallengeTurn, finaleStart)
      const forged = legalVariantTurns(at.board, []).find(
        (turn) => JSON.stringify(turn) !== JSON.stringify(finale[cpuAt]),
      )
      if (forged) {
        raw.story.turns = [...finale.slice(0, cpuAt), forged]
        raw.story.ending = null
        assert.throws(
          () => verifyStoryJournal(JSON.stringify(raw)),
          /does not match the CPU/,
        )
      }
    }
    console.log(
      'CAMPAIGN_ROUTE ' +
        JSON.stringify({
          world: world.id,
          pact: pact.id,
          completed: run.completed,
          ending: storyEnding(run)?.outcome,
          verifyMs,
        }),
    )
  }
}
