import assert from 'node:assert/strict'
import { CAMPAIGNS, PUZZLES } from '../checkmateChaos/campaigns'
import { CARD_PUZZLES } from '../checkmateChaos/campaignExtras'
import {
  startEncounter,
  startCardPuzzle,
  challengeTurns,
  applyChallengeTurn,
  challengeHint,
  replayChallenge,
  challengeCpuTurn,
  startStory,
  playStoryTurn,
  advanceStory,
  retryStory,
  endStory,
  storyEnding,
} from '../checkmateChaos/challengePlay'

for (const puzzle of PUZZLES) {
  const start = startEncounter(puzzle.id)
  const before = JSON.stringify(start)
  const hint = challengeHint(start)
  assert.ok(hint, puzzle.id)
  const won = applyChallengeTurn(start, hint)
  assert.equal(won.result?.outcome, 'success', puzzle.id)
  assert.deepEqual(replayChallenge('story', puzzle.id, won.history), won)
  assert.throws(() => applyChallengeTurn(won, hint))
  assert.equal(JSON.stringify(start), before)
  const wrong = [...challengeTurns(start)].find(
    (turn) => applyChallengeTurn(start, turn).result?.outcome === 'failure',
  )
  assert.ok(wrong)
  assert.equal(
    applyChallengeTurn(start, wrong).result?.reason,
    'missed-objective',
  )
  if (puzzle.objective.kind === 'promote') {
    const promotions = [...challengeTurns(start)].filter(
      (turn) => applyChallengeTurn(start, turn).result?.outcome === 'success',
    )
    assert.equal(promotions.length, 4)
  }
}
for (const puzzle of CARD_PUZZLES) {
  const state = startCardPuzzle(puzzle.id)
  const hint = challengeHint(state)
  assert.ok(hint?.card, puzzle.id)
  const solved = applyChallengeTurn(state, hint)
  assert.equal(solved.result?.outcome, 'success', puzzle.id)
  assert.equal(solved.cards.length, 0)
  assert.deepEqual(
    replayChallenge('card-puzzle', puzzle.id, solved.history),
    solved,
  )
  assert.throws(() =>
    applyChallengeTurn(state, {
      ...hint,
      card: { ...hint.card!, instanceId: 'forged' },
    }),
  )
  const ordinary = [...challengeTurns(state)].find((turn) => !turn.card)
  assert.ok(ordinary)
  assert.equal(applyChallengeTurn(state, ordinary).result?.outcome, 'failure')
}
let tested = 0
for (const world of CAMPAIGNS) {
  for (const encounter of world.chapters) {
    tested++
    const start = startEncounter(encounter.id)
    assert.equal(start.board.scenario, encounter.scenario ?? null)
    if (encounter.objective.kind !== 'checkmate') continue
    const first = challengeTurns(start).next()
    assert.ok(!first.done, encounter.id)
    const next = applyChallengeTurn(start, first.value)
    if (!next.result) {
      const cpu = challengeCpuTurn(next)
      assert.ok(cpu, encounter.id)
      const response = applyChallengeTurn(next, cpu)
      assert.equal(response.board.ply, 2)
    }
  }
  for (const pact of world.pacts) {
    let run = startStory(world.id, pact.id)
    assert.throws(() => advanceStory(run))
    const wrong = [...challengeTurns(run.encounter)].find(
      (turn) =>
        applyChallengeTurn(run.encounter, turn).result?.outcome === 'failure',
    )
    assert.ok(wrong)
    const lost = playStoryTurn(run, wrong)
    assert.equal(storyEnding(lost)?.outcome, 'retry')
    assert.equal(storyEnding(endStory(lost))?.outcome, 'defeat')
    assert.deepEqual(retryStory(lost), run)
    for (let i = 0; i < 2; i++) {
      const hint = challengeHint(run.encounter)
      assert.ok(hint)
      run = advanceStory(playStoryTurn(run, hint))
    }
    assert.equal(run.chapter, 2)
    assert.equal(run.completed.length, 2)
    assert.equal(run.encounter.challenge.kind, 'story')
    if (run.encounter.challenge.kind === 'story') {
      assert.equal(run.encounter.challenge.encounter.id, pact.encounter)
    }
  }
}
assert.equal(tested, 15)
console.log(
  'Checkmate Chaos: 12 puzzles, 15 encounters and six story routes passed',
)
