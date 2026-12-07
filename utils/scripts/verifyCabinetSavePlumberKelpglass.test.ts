// Save the Plumber Gen-2 2-2 Kelpglass Shallows (conductor save-the-plumber
// t-032): the new underwater course at map node 2-2 introduces the Tidecoat,
// slaloms a glass-kelp forest, rides a seabed river into an air-bell
// checkpoint, and hides the Golden Gear up a channel whose current only a
// swimmer stroking against it can beat. Every crossing here is driven by real
// held inputs; the only written position is one forced fall that tests the
// air-bell respawn.
import assert from 'node:assert/strict'
import {
  HERO_TALL,
  createSavePlumberPreview,
  type PlumberRun,
} from '../arcade/games/savePlumberPreview'
import {
  KELPGLASS_NODE_ID,
  KELPGLASS_SHALLOWS,
  KELP_REEF_PASSAGES,
  KELP_WRECK,
  SOLID_BLOCK,
  SOLID_EMPTY,
  SOLID_WATER,
  TILE,
  GEAR_COURSE_CODES,
  optionalCourse,
  optionalCourseAtNode,
  parseStage,
} from '../arcade/games/savePlumberLevels'
import { nodeBuilt, stageNode } from '../arcade/games/savePlumberOverworld'
import { emptyInput, type ArcadeButton } from '../arcade/types'
import { climbShelf, slalomToGoal } from './savePlumberVentSlalomRoute'

const def = KELPGLASS_SHALLOWS
const options = (extra = {}) => ({
  rng: () => 0.5,
  sound: { play() {} },
  demo: false,
  hiScore: 0,
  ...extra,
})

// Wiring: node 2-2 plays the new course; the Gen-1 code 2-2 stays Glassboat.
assert.equal(optionalCourseAtNode(KELPGLASS_NODE_ID), def)
assert.equal(optionalCourse('2-2'), undefined)
assert.equal(optionalCourse(def.code), def)
assert.equal(stageNode(def.code)?.id, KELPGLASS_NODE_ID)
assert.equal(stageNode('2-2')?.id, '2-3')
assert.ok(nodeBuilt(stageNode(def.code)))
assert.ok(GEAR_COURSE_CODES.includes(def.code))

// Layout: a flooded basin, a dry air bell, kelp stalks and a sealed channel.
const stage = parseStage(def)
const at = (col: number, row: number) => stage.solid[row * stage.cols + col]
assert.equal(stage.cols, 790)
for (const passage of KELP_REEF_PASSAGES) {
  for (const gate of passage.gates) {
    const open = gate.top === 9 ? 18 : 11
    assert.equal(at(gate.col, open), SOLID_WATER, 'open reef lane')
    assert.equal(at(gate.col, gate.top), SOLID_BLOCK, 'solid reef gate')
  }
}
assert.equal(stage.spawns.filter((s) => s.kind === 'gear').length, 1)
assert.equal(stage.spawns.filter((s) => s.kind === 'goal').length, 1)
// Checkpoints in the air bell and on the reef shelf, each with a spare oilskin.
assert.equal(stage.spawns.filter((s) => s.kind === 'checkpoint').length, 2)
assert.equal(stage.spawns.filter((s) => s.kind === 'power-tidecoat').length, 3)
assert.equal(at(30, 15), SOLID_WATER, 'open sea')
assert.equal(at(70, 15), SOLID_EMPTY, 'the air bell stays dry')
assert.equal(at(66, 18), SOLID_WATER, 'the bell is entered from below')
assert.equal(at(20, 15), SOLID_BLOCK, 'glass kelp is solid')
// The wreck's hold: a hatch in the deck, a sealed hull, a stern porthole.
for (const col of KELP_WRECK.hatch)
  assert.equal(at(col, KELP_WRECK.deck), SOLID_WATER, 'open deck hatch')
assert.equal(at(150, KELP_WRECK.deck), SOLID_BLOCK, 'solid deck')
for (let row = KELP_WRECK.deck; row <= 20; row++)
  assert.equal(at(KELP_WRECK.left, row), SOLID_BLOCK, 'sealed bow')
for (const row of KELP_WRECK.stern)
  assert.equal(at(KELP_WRECK.right, row), SOLID_WATER, 'stern porthole')
assert.equal(at(KELP_WRECK.right, 16), SOLID_BLOCK, 'stern wall')
assert.equal(at(150, 17), SOLID_WATER, 'the hold is flooded')
const holdLoot = stage.spawns.filter(
  (s) =>
    s.col > KELP_WRECK.left &&
    s.col < KELP_WRECK.right &&
    s.row > KELP_WRECK.deck,
)
assert.ok(holdLoot.filter((s) => s.kind === 'token').length >= 6)
assert.ok(
  holdLoot.some((s) => s.kind === 'heart'),
  'a water heart in the hold',
)
const gearSpawn = stage.spawns.find((s) => s.kind === 'gear')!
assert.equal(at(gearSpawn.col, gearSpawn.row), SOLID_WATER, 'gear underwater')

type Point = [col: number, row: number]

function inWater(run: PlumberRun) {
  return (
    run.solidAt(
      Math.floor(run.hero.x / TILE),
      Math.floor((run.hero.y + HERO_TALL - 6) / TILE),
    ) === SOLID_WATER
  )
}

/** Hold the d-pad toward a tile-space point until her body center is there. */
function swimTo(run: PlumberRun, [col, row]: Point, label: string, max = 900) {
  const tx = col * TILE
  const ty = row * TILE
  const deaths = run.deaths
  for (let tick = 0; tick < max; tick++) {
    const cx = run.hero.x
    const cy = run.hero.y + HERO_TALL / 2
    if (Math.abs(cx - tx) <= 6 && Math.abs(cy - ty) <= 8) return tick
    const input = emptyInput()
    const held: ArcadeButton[] = []
    if (cx < tx - 3) held.push('right')
    if (cx > tx + 3) held.push('left')
    if (cy > ty + 4) held.push('up')
    if (cy < ty - 4) held.push('down')
    for (const key of held) input.held[key] = true
    // On dry footing, Up is a jump: press it fresh from the ground.
    if (input.held.up && run.ground) input.pressed.up = true
    run.update(input)
    assert.equal(run.mode, 'play', `${label}: still playing`)
    assert.equal(run.deaths, deaths, `${label}: no deaths`)
  }
  assert.fail(
    `${label}: never reached ${col},${row} (at ${(run.hero.x / TILE).toFixed(1)},${((run.hero.y + HERO_TALL / 2) / TILE).toFixed(1)})`,
  )
}

function idle(run: PlumberRun, ticks: number) {
  for (let i = 0; i < ticks; i++) run.update(emptyInput())
}

const bellCheckpoint = (run: PlumberRun) =>
  run.checkpoints.find((cp) => Math.floor(cp.x / TILE) === 71)

function startCourse(): PlumberRun {
  const run = createSavePlumberPreview(options(), { customLevel: def })
  run.mode = 'play'
  return run
}

// The sea is fatal without the oilskin, so it waits on the dry shelf first.
const coat = stage.spawns.find((s) => s.kind === 'power-tidecoat')!
assert.ok(coat.col > stage.start.col && coat.col < 14)
for (let col = stage.start.col; col < 14; col++)
  assert.notEqual(at(col, stage.start.row + 1), SOLID_WATER)

const run = startCourse()
const tokens0 = run.tokens
swimTo(run, [8.5, 8.4], 'shelf')
assert.equal(run.power, 'tidecoat', 'suits up at the shelf')
let clock = 0
const leg = (point: Point, label: string, max?: number) => {
  clock += swimTo(run, point, label, max)
}
leg([15, 12], 'dive in')
assert.ok(inWater(run))
// The kelp slalom: over rising stalks, under trailing ones.
leg([20.5, 10.6], 'over stalk 20')
leg([24.5, 18.6], 'under stalk 24')
leg([28.5, 11], 'over stalk 28')
leg([32.5, 18.6], 'under stalk 32')
leg([36.5, 10.6], 'over stalk 36')
// The seabed river carries her: idle drift moves her east.
leg([42, 17.5], 'into the river')
const riverX = run.hero.x
idle(run, 30)
assert.ok(run.hero.x > riverX + 24, 'the river carries an idle swimmer east')
assert.ok(run.seaCurrentAt(run.hero.x, run.hero.y + HERO_TALL / 2) > 0)
leg([60, 17.5], 'ride the river')
// Up through the hole into the air bell, onto its floor.
leg([62, 20], 'under the bell')
leg([66.9, 20], 'beneath the hole')
leg([66.9, 16.5], 'up into the bell', 200)
leg([71.5, 17.4], 'checkpoint walk', 300)
assert.equal(inWater(run), false, 'the bell is dry')
assert.ok(bellCheckpoint(run)?.reached, 'air-bell checkpoint')
const bellTokens = run.tokens
leg([70.5, 14.6], 'bell tokens', 200)
idle(run, 40)
assert.ok(run.tokens > bellTokens, 'bell tokens collected')
// Back down the hole and under the bell floor.
leg([66.9, 17.4], 'to the hole', 300)
leg([66.9, 20], 'drop through the hole', 200)
assert.ok(inWater(run))
leg([78, 20], 'under the bell floor')
leg([80, 11], 'rise past the bell')
// The secret channel: its current pours east, so she strokes west into it.
leg([92, 11], 'over stalks 84 and 90')
leg([93.5, 15.5], 'between kelp and channel')
leg([114.5, 15.5], 'under the channel')
leg([114, 10.9], 'channel mouth')
const mouthX = run.hero.x
idle(run, 20)
assert.ok(run.hero.x >= mouthX - 6, 'the current never draws her in')
leg([112, 10.9], 'enter the channel')
const inside = run.hero.x
assert.equal(run.seaCurrentAt(run.hero.x, run.hero.y + HERO_TALL / 2), 2)
idle(run, 30)
assert.ok(run.hero.x > inside + 8, 'an idle swimmer is pushed back')
assert.ok(run.hero.x >= 113 * TILE, '...right out of the channel mouth')
leg([98.5, 10.9], 'stroke west against the current', 1200)
idle(run, 2)
assert.ok(run.gears.has(def.code), 'Golden Gear behind the current')
leg([114, 10.9], 'ride the current out')
leg([118.5, 17.6], 'under trailing stalk 118')
leg([122.5, 11.6], 'over stalk 122')
// The wreck's hold: down the deck hatch, weave the bulkheads low, high, low,
// collect the cargo and leave by the stern porthole.
leg([140.9, 11.5], 'above the hatch')
const holdTokens = run.tokens
leg([140.9, 16.5], 'down the hatch', 300)
leg([144, 17], 'bow cargo')
leg([146, 19.5], 'down to the first bulkhead gap')
leg([152, 19.5], 'under bulkhead 148')
leg([152, 16.2], 'rise in the hold')
leg([161, 16.2], 'over bulkhead 156')
leg([162, 19.5], 'down to the last gap')
leg([170, 19.5], 'under bulkhead 164')
leg([175, 19.5], 'out the stern porthole', 300)
idle(run, 2)
assert.ok(run.tokens >= holdTokens + 6, 'hold cargo collected')
const heart = run.pickups.find(
  (p) => p.kind === 'heart' && Math.floor(p.x / TILE) === 169,
)
assert.ok(heart?.taken, 'the hold water heart taken')
leg([178.5, 18], 'under trailing stalk 178')
leg([182.5, 9.4], 'surface by the reef shelf')
// Onto the reef shelf checkpoint, then the vent slalom to the far shore.
const mark = run.tick
climbShelf(run)
slalomToGoal(run)
clock += run.tick - mark
assert.equal(run.mode, 'clear', 'clears at the far shore goal')
assert.equal(run.deaths, 0)
assert.ok(run.tokens > tokens0 + 10, 'collected the slalom and bell tokens')
const seconds = clock / 60
assert.ok(seconds >= 90, 'the expanded course is no longer a short swim')
console.log(
  `Kelpglass Shallows real-input clear with Gear: ${clock} ticks (${seconds.toFixed(1)} s)`,
)

// Respawn: a death in the sea returns her to the bell with a spare oilskin.
const again = startCourse()
swimTo(again, [8.5, 8.4], 'respawn shelf')
const walk = (p: Point, l: string, m?: number) => swimTo(again, p, l, m)
walk([15, 12], 'respawn dive')
walk([20.5, 10.6], 'respawn 20')
walk([24.5, 18.6], 'respawn 24')
walk([28.5, 11], 'respawn 28')
walk([32.5, 18.6], 'respawn 32')
walk([36.5, 10.6], 'respawn 36')
walk([42, 17.5], 'respawn river')
walk([62, 20], 'respawn under bell')
walk([66.9, 20], 'respawn hole')
walk([66.9, 16.5], 'respawn up', 200)
walk([71.5, 17.4], 'respawn checkpoint', 300)
assert.ok(bellCheckpoint(again)?.reached)
const lives = again.lives
again.hero.y = again.stage.rows * TILE + 60
for (let i = 0; i < 600 && again.lives === lives; i++)
  again.update(emptyInput())
for (let i = 0; i < 400 && again.mode !== 'play'; i++)
  again.update(emptyInput())
assert.equal(again.mode, 'play')
assert.equal(again.stage.code, def.code, 'respawns in the same course')
assert.equal(Math.floor(again.hero.x / TILE), 71, 'at the bell checkpoint')
assert.equal(again.power, null, 'a death costs the oilskin')
const spare = again.pickups.find(
  (p) => p.kind === 'tidecoat' && Math.floor(p.x / TILE) === 74,
)!
assert.ok(spare && !spare.taken, 'the spare oilskin is waiting')
swimTo(again, [74.5, 17.4], 'take the spare', 200)
assert.equal(again.power, 'tidecoat', 'suits up again in the bell')
swimTo(again, [66.9, 17.4], 'respawn back to hole', 300)
swimTo(again, [66.9, 20], 'respawn drop', 200)
swimTo(again, [80, 20], 'respawn swims on')
assert.equal(again.mode, 'play')

// The hold is optional: the main road swims straight over the wreck's deck.
swimTo(again, [92, 11], 'main road over the kelp')
swimTo(again, [93.5, 15.5], 'main road below the channel')
swimTo(again, [114.5, 15.5], 'main road under the channel')
swimTo(again, [118.5, 17.6], 'main road under 118')
swimTo(again, [122.5, 11.6], 'main road over 122')
const deckTokens = again.tokens
swimTo(again, [170.5, 11.2], 'main road over the deck', 1200)
assert.ok(again.tokens >= deckTokens + 4, 'deck-road tokens')
assert.ok(
  again.hero.y + HERO_TALL <= KELP_WRECK.deck * TILE,
  'stays above the deck',
)
swimTo(again, [178.5, 18], 'main road under 178')
swimTo(again, [182.5, 9.4], 'main road shore')
assert.equal(again.mode, 'play')

// Independent main-road pacing proof from a fresh spawn, without Gear,
// wreck-hold detours, death, or repositioning. The route deliberately retains
// the air-bell checkpoint and the complete timed vent and reef-gate slalom.
const clean = startCourse()
const cleanStartTick = clean.tick
const mainRoute: Point[] = [
  [8.5, 8.4],
  [15, 12],
  [20.5, 10.6],
  [24.5, 18.6],
  [28.5, 11],
  [32.5, 18.6],
  [36.5, 10.6],
  [42, 17.5],
  [60, 17.5],
  [62, 20],
  [66.9, 20],
  [66.9, 16.5],
  [71.5, 17.4],
  [66.9, 17.4],
  [66.9, 20],
  [78, 20],
  [80, 11],
  [92, 11],
  [93.5, 15.5],
  [114.5, 15.5],
  [118.5, 17.6],
  [122.5, 11.6],
  [170.5, 11.2],
  [178.5, 18],
  [182.5, 9.4],
]
for (const point of mainRoute)
  swimTo(clean, point, 'clean main road', 1200)
assert.ok(bellCheckpoint(clean)?.reached, 'clean route air-bell checkpoint')
climbShelf(clean)
slalomToGoal(clean)
assert.equal(clean.mode, 'clear')
assert.equal(clean.deaths, 0)
assert.equal(clean.gears.has(def.code), false, 'Gear is optional')
assert.equal(clean.pearls.has(def.code), false, 'Pearl is optional')
console.log(
  'Kelpglass Shallows clean actual-input main route',
  JSON.stringify({
    ticks: clean.tick - cleanStartTick,
    seconds: Number(((clean.tick - cleanStartTick) / 60).toFixed(1)),
    deaths: clean.deaths,
    gear: clean.gears.has(def.code),
    pearl: clean.pearls.has(def.code),
  }),
)

console.log(
  'Save the Plumber Kelpglass Shallows: real-input course checks pass',
)
