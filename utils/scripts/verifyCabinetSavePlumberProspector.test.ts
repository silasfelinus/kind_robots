import assert from 'node:assert/strict'
import {
  CHIME_FREQUENCIES,
  CHIME_KEYS,
  chimePattern,
  PROSPECTORS_CABIN_NODE,
} from '../arcade/games/savePlumberChimes'
import {
  mapNode,
  nodeBuilt,
  nodeReachable,
  stepFrom,
  worldCompletion,
} from '../arcade/games/savePlumberOverworld'
import { CAMPAIGN } from '../arcade/games/savePlumberLevels'
import { PlumberRun } from '../arcade/games/savePlumberPreview'
import {
  readPlumberFile,
  validPlumberCloudSave,
} from '../arcade/games/savePlumberSave'
import { emptyInput, type ArcadeButton } from '../arcade/types'

const prior = [
  '1-castle',
  '2-castle',
  '3-castle',
  '4-castle',
  '5-castle',
  '6-1',
]
const played: number[] = []
function file(extra: Record<string, unknown> = {}) {
  return {
    v: 3,
    active: 0,
    slots: [
      {
        heroine: 3,
        stage: CAMPAIGN.findIndex((course) => course.code === '6-1'),
        node: '6-1',
        done: prior,
        score: 0,
        lives: 3,
        tokens: 0,
        ...extra,
      },
      null,
      null,
    ],
  }
}
function resume(save: unknown) {
  return new PlumberRun({
    rng: () => 0.5,
    sound: {
      play() {},
      playNotes(notes) {
        played.push(...notes.map((note) => note.freq))
      },
    },
    demo: false,
    hiScore: 0,
    resume: save,
  })
}
function frame(game: PlumberRun, button?: ArcadeButton) {
  const input = emptyInput()
  if (button) input.pressed[button] = true
  game.update(input)
}
function enter(game: PlumberRun) {
  frame(game, 'start')
  frame(game, 'a')
  assert.equal(game.mode, 'map')
  if (game.mapNodeId !== PROSPECTORS_CABIN_NODE) {
    const direction = (['up', 'down', 'left', 'right'] as const).find(
      (dir) =>
        stepFrom(game.mapNodeId, dir, game.progress)?.to.id ===
        PROSPECTORS_CABIN_NODE,
    )
    assert.ok(direction)
    frame(game, direction)
    for (let i = 0; i < 240 && game.mapWalk; i++) frame(game)
  }
  assert.equal(game.mapNodeId, PROSPECTORS_CABIN_NODE)
  frame(game, 'a')
  assert.equal(game.mode, 'chimes')
}
function listen(game: PlumberRun) {
  const round = game.chimeRound!
  played.length = 0
  for (let i = 0; i < 400 && round.phase === 'listen'; i++) frame(game)
  assert.equal(round.phase, 'echo')
  assert.deepEqual(
    played,
    round.pattern.map((note) => CHIME_FREQUENCIES[note]),
  )
  return [...round.pattern]
}
function solve(game: PlumberRun) {
  for (let round = 0; round < 3; round++) {
    const pattern = listen(game)
    assert.equal(pattern.length, 3 + round)
    for (const note of pattern) frame(game, CHIME_KEYS[note])
  }
  assert.equal(game.chimeRound?.phase, 'result')
  assert.equal(game.chimeRound?.solved, 3)
}
function leave(game: PlumberRun) {
  frame(game, 'b')
  assert.equal(game.mode, 'map')
  assert.equal(game.mapNodeId, PROSPECTORS_CABIN_NODE)
  assert.ok(!game.done.has(PROSPECTORS_CABIN_NODE))
}

assert.ok(nodeBuilt(mapNode(PROSPECTORS_CABIN_NODE)))
assert.ok(!nodeReachable(PROSPECTORS_CABIN_NODE, { done: prior.slice(0, -1) }))
assert.ok(nodeReachable(PROSPECTORS_CABIN_NODE, { done: prior }))
assert.equal(
  worldCompletion(6, { done: ['6-1', PROSPECTORS_CABIN_NODE] }).stagesDone,
  1,
)
for (let stock = 1; stock <= 8; stock++)
  for (let round = 0; round < 3; round++) {
    const notes = chimePattern(stock, round)
    assert.deepEqual(notes, chimePattern(stock, round))
    assert.equal(notes.length, 3 + round)
    assert.ok(notes.every((note, i) => i === 0 || note !== notes[i - 1]))
  }

const game = resume(file())
enter(game)
assert.equal(game.chimeHost, false)
assert.equal(game.chimeBeat, 36)
const first = listen(game)
frame(game, 'a')
assert.deepEqual(listen(game), first, 'replay repeats the same sequence')
for (const note of first) frame(game, CHIME_KEYS[note])
for (let round = 1; round < 3; round++)
  for (const note of listen(game)) frame(game, CHIME_KEYS[note])
assert.equal(game.chimeRound?.result, 'paid')
assert.deepEqual(game.toolRoll, ['bottled-storm', 'spare-heart'])
leave(game)
const paid = readPlumberFile(game.save)
assert.equal(paid.slots[0]?.prospector, 1)
assert.ok(validPlumberCloudSave(paid))

const quiet = resume(paid)
enter(quiet)
solve(quiet)
assert.equal(quiet.chimeRound?.result, 'quiet')
assert.deepEqual(quiet.toolRoll, game.toolRoll)
leave(quiet)

const hosted = resume(
  file({
    done: [...prior, '6-2', '6-h', '6-3', '6-f', '6-4', '6-castle'],
    prospector: 1,
  }),
)
enter(hosted)
assert.ok(hosted.chimeHost)
assert.equal(hosted.chimeBeat, 48)
assert.ok(hosted.chimeHostLine)
solve(hosted)
leave(hosted)
assert.equal(readPlumberFile(hosted.save).slots[0]?.prospector, 7)

const full = resume(file({ toolRoll: Array(6).fill('ballast') }))
enter(full)
solve(full)
assert.equal(full.chimeRound?.result, 'full')
assert.equal(full.toolRoll.length, 6)
leave(full)
assert.equal(readPlumberFile(full.save).slots[0]?.prospector, undefined)

const missed = resume(file())
enter(missed)
const pattern = listen(missed)
frame(missed, CHIME_KEYS[(pattern[0]! + 1) % CHIME_KEYS.length])
assert.equal(missed.chimeRound?.solved, 0)
assert.equal(missed.chimeRound?.result, 'paid')
assert.deepEqual(missed.toolRoll, [])
leave(missed)

const aborted = resume(file())
enter(aborted)
frame(aborted, 'b')
assert.equal(aborted.mode, 'map')
assert.equal(readPlumberFile(aborted.save).slots[0]?.prospector, undefined)

console.log(
  'Prospector cabin: echo input, playback, rewards and reload verified',
)
