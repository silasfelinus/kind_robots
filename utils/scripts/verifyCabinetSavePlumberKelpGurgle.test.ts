// Save the Plumber Gen-2 2-2 Kelpglass Shallows (conductor save-the-plumber
// t-032): the Tidecoat course is gated against Gurgle. Gurgle only swims the
// surface, so a rider who brought him from 2-1 could skate straight over the
// kelp slalom, the air bell, the wreck and the vent Test to the goal. Per
// GEN2-WORLDS.md he waits at the node instead: he sits on the harbour shelf,
// can't be mounted, survives a death, and rejoins her after the clear.
import assert from 'node:assert/strict'
import { HERO_TALL, PlumberRun } from '../arcade/games/savePlumberPreview'
import {
  CAMPAIGN,
  KELPGLASS_NODE_ID,
  KELPGLASS_SHALLOWS,
  SOLID_WATER,
  TILE,
} from '../arcade/games/savePlumberLevels'
import { readPlumberFile } from '../arcade/games/savePlumberSave'
import { emptyInput, type ArcadeButton } from '../arcade/types'

const options = {
  rng: () => 0.5,
  sound: { play() {} },
  demo: false,
  hiScore: 0,
}

/** The run's mode, unnarrowed: frames change it between checks. */
const modeOf = (run: PlumberRun): string => run.mode

function frame(
  run: PlumberRun,
  held: ArcadeButton[] = [],
  pressed: ArcadeButton[] = [],
) {
  const input = emptyInput()
  for (const key of held) input.held[key] = true
  for (const key of pressed) input.pressed[key] = true
  run.update(input)
}

/** Hold the d-pad toward a tile-space point until her body center is there. */
function walkTo(run: PlumberRun, col: number, row: number, label: string) {
  const tx = col * TILE
  const ty = row * TILE
  for (let tick = 0; tick < 900; tick++) {
    const cx = run.hero.x
    const cy = run.hero.y + HERO_TALL / 2
    if (Math.abs(cx - tx) <= 6 && Math.abs(cy - ty) <= 8) return
    const held: ArcadeButton[] = []
    if (cx < tx - 3) held.push('right')
    if (cx > tx + 3) held.push('left')
    if (cy > ty + 4) held.push('up')
    if (cy < ty - 4) held.push('down')
    frame(run, held, held.includes('up') && run.ground ? ['up'] : [])
    assert.equal(run.mode, 'play', `${label}: still playing`)
  }
  assert.fail(`${label}: never reached ${col},${row}`)
}

// A slot that cleared 2-1 with Gurgle along, standing on the 2-2 node.
const travelingFile = readPlumberFile({
  v: 3,
  active: 0,
  slots: [
    {
      heroine: 3,
      stage: CAMPAIGN.findIndex((stage) => stage.code === '2-2'),
      node: KELPGLASS_NODE_ID,
      score: 0,
      lives: 3,
      tokens: 0,
      gurgle: true,
    },
  ],
})
assert.equal(travelingFile.slots[0]?.gurgle, true)

/** Open the save, then press A on the 2-2 node to play Kelpglass Shallows. */
function enterKelpglass(): PlumberRun {
  const run = new PlumberRun({ ...options, resume: travelingFile })
  frame(run, [], ['start'])
  for (let i = 0; i < 6 && modeOf(run) !== 'play'; i++) {
    frame(run, [], ['a'])
    for (let t = 0; t < 240 && modeOf(run) !== 'play'; t++) frame(run)
  }
  assert.equal(run.mode, 'play')
  assert.equal(run.stage.code, KELPGLASS_SHALLOWS.code)
  return run
}

assert.equal(KELPGLASS_SHALLOWS.gurgleWaits, true)
const run = enterKelpglass()
// He does not carry her into the deep: he waits on the harbour shelf.
assert.equal(run.gurgle, null, 'no ridable Gurgle in the Tidecoat course')
const waiting = run.gurgleWaiting
assert.ok(waiting, 'Gurgle waits on the shelf')
const waitCol = Math.floor(waiting.x / TILE)
assert.ok(waitCol < 14, 'on the dry harbour shelf')
assert.notEqual(run.solidAt(waitCol, waiting.y / TILE - 1), SOLID_WATER)

// Down + X beside him is the mount input: it does nothing here.
walkTo(run, waiting.x / TILE, waiting.y / TILE - HERO_TALL / 2 / TILE, 'to him')
assert.ok(run.ground)
frame(run, ['down'], ['x'])
frame(run)
assert.equal(run.gurgle, null, 'he cannot be mounted')
assert.ok(run.gurgleWaiting, 'he keeps waiting')

// She suits up and dives: the course is swum under the surface, by Tidecoat.
walkTo(run, 8.5, 8.4, 'shelf oilskin')
assert.equal(run.power, 'tidecoat')
walkTo(run, 15, 12, 'dive in')
assert.equal(
  run.solidAt(
    Math.floor(run.hero.x / TILE),
    Math.floor((run.hero.y + HERO_TALL - 6) / TILE),
  ),
  SOLID_WATER,
  'swimming below the surface',
)

// A death reloads the course; he is still waiting, still not ridable.
// (The one written position: a forced fall out of the world.)
const lives = run.lives
run.hero.y = run.stage.rows * TILE + 60
for (let t = 0; t < 600 && run.lives === lives; t++) frame(run)
for (let t = 0; t < 400 && modeOf(run) !== 'play'; t++) frame(run)
assert.equal(run.lives, lives - 1, 'the fall costs a life')
assert.equal(run.mode, 'play')
assert.equal(run.stage.code, KELPGLASS_SHALLOWS.code)
assert.equal(run.gurgle, null, 'respawn keeps him off the course')
assert.ok(run.gurgleWaiting, 'respawn keeps him waiting')

// Clearing the course does not cost her the companion: he rejoins her.
;(run as unknown as { stageClear(): void }).stageClear()
for (let t = 0; t < 600 && modeOf(run) !== 'map'; t++) frame(run)
assert.equal(run.mode, 'map')
const clearedFile = readPlumberFile(run.save)
assert.equal(clearedFile.slots[0]?.gurgle, true, 'he travels on after 2-2')
const next = new PlumberRun({ ...options, resume: clearedFile })
next.loadStage(CAMPAIGN.findIndex((stage) => stage.code === '2-2'))
assert.equal(next.gurgle?.state, 'mounted', 'he carries her into 2-3')
assert.equal(next.gurgleWaiting, null)

// Without him along there is nobody waiting.
const alone = new PlumberRun({
  ...options,
  resume: {
    ...travelingFile,
    slots: [{ ...travelingFile.slots[0]!, gurgle: undefined }],
  },
})
frame(alone, [], ['start'])
for (let i = 0; i < 6 && modeOf(alone) !== 'play'; i++) {
  frame(alone, [], ['a'])
  for (let t = 0; t < 240 && modeOf(alone) !== 'play'; t++) frame(alone)
}
assert.equal(alone.stage.code, KELPGLASS_SHALLOWS.code)
assert.equal(alone.gurgleWaiting, null)
assert.equal(alone.gurgle, null)

console.log(
  'Save the Plumber Kelpglass Shallows Gurgle waits, Tidecoat-only course: OK',
)
