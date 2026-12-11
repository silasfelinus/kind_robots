import assert from 'node:assert/strict'
import {
  atlasPosition,
  paintedPieceOverride,
  paintedSkinArt,
  CHAOS_REUSED_ART_PATHS,
} from '../checkmateChaos/skinArt'
import { parseChaosSettings } from '../checkmateChaos/settings'
import { readFileSync } from 'node:fs'
import { createHash } from 'node:crypto'
import { campaignMusicScene, chaosMusicLoop } from '../checkmateChaos/sound'
import {
  SCRAPBOOK_KEY,
  scrapbookDeviceKey,
  readScrapbook,
  collectScrapbook,
} from '../checkmateChaos/scrapbook'
import {
  TUTORIAL_LESSONS,
  tutorialPractice,
  tutorialTurnLabel,
} from '../checkmateChaos/tutorial'
import {
  decodeStoryCheckpoint,
  encodeStoryCheckpoint,
  STORY_SAVE_KEY,
  storyDeviceKey,
} from '../checkmateChaos/storySave'
import {
  accountProgress,
  deviceProgress,
  restoreProgress,
} from '../checkmateChaos/accountProgress'
import { CAMPAIGNS, PUZZLES } from '../checkmateChaos/campaigns'
import { CARD_PUZZLES } from '../checkmateChaos/campaignExtras'
import {
  chooseChallengeAdviceTurn,
  chooseChallengeCpuTurn,
  chooseVariantCpuTurn,
} from '../checkmateChaos/cpu'
import { variantOutcome } from '../checkmateChaos/legalTurns'
import {
  startEncounter,
  startCardPuzzle,
  challengeTurns,
  applyChallengeTurn,
  challengeHint,
  challengeAdvice,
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
  assert.deepEqual(challengeAdvice(start), hint)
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
let battles = 0
for (const world of CAMPAIGNS) {
  for (const encounter of world.chapters) {
    tested++
    const start = startEncounter(encounter.id)
    assert.equal(start.board.scenario, encounter.scenario ?? null)
    if (encounter.objective.kind !== 'checkmate') continue
    const advice = challengeAdvice(start)
    assert.ok(advice, encounter.id + ': battle advice available')
    assert.doesNotThrow(() => applyChallengeTurn(start, advice))
    let state = start
    for (let ply = 0; ply < encounter.maxPlies && !state.result; ply++) {
      const actor = state.board.position.t
      // Exercise the authored CPU difficulty on its opening reply. Use
      // the bounded easy policy thereafter to keep the CI smoke test fast.
      const turn =
        ply === 1
          ? challengeCpuTurn(state)
          : chooseVariantCpuTurn(
              { board: state.board, cards: [], mode: 'constructed' },
              'easy',
            )
      assert.ok(turn, encounter.id + ': live encounter needs a legal turn')
      const previous = state
      state = applyChallengeTurn(state, turn)
      assert.equal(state.board.ply, ply + 1, encounter.id)
      assert.equal(state.board.position.t, -actor, encounter.id)
      assert.equal(previous.history.length, ply, encounter.id)
      assert.equal(state.history.length, ply + 1, encounter.id)
    }
    assert.ok(state.result, encounter.id + ': must reach a terminal result')
    const terminal = variantOutcome(state.board, [], encounter.maxPlies)
    assert.ok(terminal, encounter.id)
    if (terminal.kind === 'checkmate') {
      assert.equal(
        state.result.outcome,
        terminal.winner === state.player ? 'success' : 'failure',
        encounter.id,
      )
    } else {
      assert.equal(state.result.outcome, 'failure', encounter.id)
      assert.equal(
        state.result.reason,
        terminal.reason === 'ply-limit' ? 'limit' : 'draw',
        encounter.id,
      )
    }
    assert.deepEqual(
      replayChallenge('story', encounter.id, state.history),
      state,
    )
    assert.equal(challengeTurns(state).next().done, true)
    assert.equal(challengeCpuTurn(state), null)
    assert.equal(challengeHint(state), null)
    assert.equal(challengeAdvice(state), null)
    assert.throws(() => applyChallengeTurn(state, state.history[0]!))
    console.log(encounter.id, state.board.ply, state.result)
    battles++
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
assert.equal(battles, 9)
console.log(
  'Checkmate Chaos: 12 puzzles, nine complete battle simulations and six story routes passed',
)

const matingPosition = startEncounter('first-sprinkle')
for (const difficulty of ['easy', 'normal', 'hard'] as const) {
  const move = chooseChallengeCpuTurn(matingPosition.board, difficulty)
  assert.ok(move)
  assert.equal(
    applyChallengeTurn(matingPosition, move).result?.outcome,
    'success',
  )
}

// Exercise the new public-information advice against the real authored CPU
// on every opposing turn, rather than substituting easy self-play after turn 2.
let advised = startEncounter('royal-shelter')
while (!advised.result) {
  const turn =
    advised.board.position.t === advised.player
      ? challengeAdvice(advised)
      : challengeCpuTurn(advised)
  assert.ok(turn)
  advised = applyChallengeTurn(advised, turn)
}
assert.deepEqual(
  replayChallenge('story', 'royal-shelter', advised.history),
  advised,
)
console.log(
  'Authored CPU vs campaign advice:',
  advised.board.ply,
  advised.result,
)
const exactAdvice = chooseChallengeAdviceTurn(matingPosition.board, [])
assert.ok(exactAdvice)
assert.equal(
  applyChallengeTurn(matingPosition, exactAdvice).result?.outcome,
  'success',
)

const campaign = CAMPAIGNS[0]!
let checkpointRun = startStory(campaign.id, campaign.pacts[0]!.id)
for (let chapter = 0; chapter < 2; chapter++) {
  const hint = challengeHint(checkpointRun.encounter)
  assert.ok(hint)
  checkpointRun = advanceStory(playStoryTurn(checkpointRun, hint))
}
const battleMove = challengeAdvice(checkpointRun.encounter)
assert.ok(battleMove)
checkpointRun = playStoryTurn(checkpointRun, battleMove)
const puzzleStart = startCardPuzzle(CARD_PUZZLES[0]!.id)
const puzzleHint = challengeHint(puzzleStart)
assert.ok(puzzleHint)
const puzzleSolved = applyChallengeTurn(puzzleStart, puzzleHint)
const checkpoint = { story: checkpointRun, puzzle: puzzleSolved }
const encoded = encodeStoryCheckpoint(checkpoint)
assert.deepEqual(decodeStoryCheckpoint(encoded), checkpoint)
const tampered = JSON.parse(encoded)
tampered.story.completed[0] = []
assert.throws(() => decodeStoryCheckpoint(JSON.stringify(tampered)))
tampered.story.ending = 'victory'
assert.throws(() => decodeStoryCheckpoint(JSON.stringify(tampered)))
const memory = new Map<string, string>()
const storage = {
  get length() {
    return memory.size
  },
  key: (index: number) => [...memory.keys()][index] ?? null,
  getItem: (key: string) => memory.get(key) ?? null,
  setItem: (key: string, value: string) => {
    memory.set(key, value)
  },
  removeItem: (key: string) => {
    memory.delete(key)
  },
}
const data = accountProgress({ [STORY_SAVE_KEY]: encoded })
restoreProgress(storage, 21, data)
assert.deepEqual(deviceProgress(storage, 21), data)
assert.deepEqual(deviceProgress(storage, 22), {})
assert.equal(memory.get(storyDeviceKey(21)), encoded)
assert.notEqual(storyDeviceKey(21), storyDeviceKey(null))
assert.equal(storyDeviceKey(10), storyDeviceKey(null))

assert.equal(new Set(TUTORIAL_LESSONS.map((lesson) => lesson.id)).size, 7)
assert.ok(TUTORIAL_LESSONS.every((lesson) => lesson.choices[lesson.answer]))
const training = tutorialPractice()
assert.equal(training.choices.length, 3)
assert.equal(new Set(training.choices.map(tutorialTurnLabel)).size, 3)
assert.deepEqual(
  training.choices.map(
    (turn) => applyChallengeTurn(training.state, turn).result?.outcome,
  ),
  ['failure', 'success', 'failure'],
)
assert.equal(training.state.result, null)

const memento = collectScrapbook(
  readScrapbook(null),
  checkpointRun,
  puzzleSolved,
  null,
)
assert.equal(memento.chapters.length, 2)
assert.deepEqual(memento.puzzles, [CARD_PUZZLES[0]!.id])
assert.deepEqual(
  collectScrapbook(memento, checkpointRun, puzzleSolved, null),
  memento,
)
assert.deepEqual(collectScrapbook(memento, null, null, null), memento)
const invalidMemento = readScrapbook({
  ...memento,
  chapters: [...memento.chapters, 'forged'],
  endings: ['bogus'],
  runs: [{ world: 'bogus' }],
})
assert.deepEqual(invalidMemento, memento)
const album = accountProgress({ [SCRAPBOOK_KEY]: JSON.stringify(memento) })
restoreProgress(storage, 21, album)
assert.deepEqual(deviceProgress(storage, 21), album)
assert.deepEqual(deviceProgress(storage, 22), {})
assert.equal(memory.get(scrapbookDeviceKey(21)), JSON.stringify(memento))
assert.notEqual(scrapbookDeviceKey(21), scrapbookDeviceKey(22))

const scoreManifest = JSON.parse(
  readFileSync('public/chessweeper/music/manifest.json', 'utf8'),
) as { tracks: { path: string; gitBlob: string; bpm: number }[] }
const scorePaths = new Set<string>()
for (const world of CAMPAIGNS) {
  for (const finale of [false, true]) {
    const loop = chaosMusicLoop(campaignMusicScene(world.id, finale))
    assert.ok(loop.recorded)
    const path = loop.recorded.src
    const expected = scoreManifest.tracks.find((track) => track.path === path)
    assert.ok(expected, path)
    const bytes = readFileSync('public' + path)
    const hash = createHash('sha1')
      .update('blob ' + bytes.length + '\0')
      .update(bytes)
      .digest('hex')
    assert.equal(hash, expected.gitBlob, path)
    assert.equal(bytes.toString('ascii', 0, 4), 'RIFF')
    assert.equal(bytes.toString('ascii', 8, 12), 'WAVE')
    assert.equal(loop.bpm, expected.bpm)
    scorePaths.add(path)
  }
}
assert.equal(scorePaths.size, 6)
assert.equal(campaignMusicScene('unknown', false), 'battle')
assert.equal(chaosMusicLoop('menu').recorded, undefined)
assert.equal(chaosMusicLoop('battle').recorded, undefined)

assert.equal(
  parseChaosSettings({ version: 1, pieces: 'painted' }).pieces,
  'painted',
)
assert.equal(paintedSkinArt('contrast'), null)
assert.equal(
  paintedSkinArt('sugarbomb')?.atlas,
  '/images/chessweeper/sugarbomb-piece-atlas.webp',
)
assert.equal(new Set(CHAOS_REUSED_ART_PATHS).size, 9)
assert.equal(atlasPosition('K'), '0% 0%')
assert.equal(atlasPosition('p'), '100% 100%')
assert.equal(atlasPosition('N'), '80% 0%')
assert.equal(atlasPosition('q'), '20% 100%')
assert.equal(atlasPosition('.'), undefined)
assert.match(paintedPieceOverride('ashen', 'r')!, /^data:image\/webp;base64,/)
for (const piece of 'KQRBNPkqbnp') {
  assert.equal(paintedPieceOverride('ashen', piece), undefined)
}
for (const skin of ['sugarbomb', 'jackpot', 'contrast'] as const) {
  assert.equal(paintedPieceOverride(skin, 'r'), undefined)
}
