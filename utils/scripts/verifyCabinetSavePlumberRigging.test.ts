import assert from 'node:assert/strict'
import {
  BIG_TOP_RIGGING,
  GEAR_COURSE_CODES,
  RIGGING_HIGH_WIRE,
  RIGGING_NODE_ID,
  RIGGING_TIERS,
  TILE,
  optionalCourseAtNode,
  parseStage,
} from '../arcade/games/savePlumberLevels'
import { HERO_TALL, PlumberRun } from '../arcade/games/savePlumberPreview'
import { emptyInput } from '../arcade/types'
import { feetRow, frame, jumpTo, walkTo } from './savePlumberCanopiesRoute'

const def = BIG_TOP_RIGGING
assert.equal(optionalCourseAtNode(RIGGING_NODE_ID), def)
const stage = parseStage(def)
assert.equal(stage.rows, 36)
assert.ok(GEAR_COURSE_CODES.includes(def.code))
const wire = RIGGING_HIGH_WIRE
assert.deepEqual(
  stage.spawns.filter((s) => s.kind === 'gear').map((s) => [s.col, s.row]),
  [[wire.gear, wire.row - 1]],
)
assert.equal(stage.spawns.filter((s) => s.kind === 'springstep').length, 4)
assert.equal(RIGGING_TIERS[0]!.floor - RIGGING_TIERS.at(-1)!.floor, 24)
const run = new PlumberRun(
  { rng: () => 0.5, sound: { play() {} }, demo: false, hiScore: 0 },
  { customLevel: def },
)
for (let i = 0; i < 70; i++) run.update(emptyInput())
assert.equal(run.mode, 'play')
const first = RIGGING_TIERS[0]!
const spring = run.springs.find((s) => s.x === (first.spring + 0.5) * TILE)!
assert.ok(spring.ballastSensitive)
walkTo(run, 5.5)
assert.equal(run.power, 'ballast')
walkTo(run, first.spring + 0.5)
assert.equal(run.ground, true, 'boots flatten the spring without bouncing')
assert.equal(spring.squash, 0)
walkTo(run, first.light + 0.5)
assert.equal(run.power, 'springstep')
let bounced = false
for (let i = 0; i < 120 && run.mode === 'play'; i++) {
  frame(run, ['left'])
  if (Number(spring.squash) === 12 && run.hero.vy < 0) {
    bounced = true
    break
  }
}
assert.ok(bounced, 'lighter power launches the trampoline')
const target = (RIGGING_TIERS[1]!.from + 2.5) * TILE
for (let i = 0; i < 140 && run.mode === 'play'; i++) {
  const error = target - run.hero.x - run.hero.vx * 5
  frame(run, error > 3 ? ['right'] : error < -3 ? ['left'] : [])
  if (
    run.ground &&
    Math.abs(run.hero.y + HERO_TALL - RIGGING_TIERS[1]!.floor * TILE) < 2
  )
    break
}
assert.ok(run.hero.x >= RIGGING_TIERS[1]!.from * TILE)
assert.ok(run.ground)
assert.equal(
  Math.round((run.hero.y + HERO_TALL) / TILE),
  RIGGING_TIERS[1]!.floor,
)
assert.equal(run.deaths, 0)
console.log(
  'Big Top Rigging: boots suppress bounce, light power reaches the next tier',
)

// Localized summit witness: start below the high wire, then use only inputs
// to jump to it. The connected climb is a separate acceptance requirement.
const summit = new PlumberRun(
  { rng: () => 0.5, sound: { play() {} }, demo: false, hiScore: 0 },
  { customLevel: def },
)
for (let i = 0; i < 70; i++) summit.update(emptyInput())
summit.hero.x = (wire.gear + 0.5) * TILE
summit.hero.y = RIGGING_TIERS.at(-1)!.floor * TILE - HERO_TALL
summit.hero.vx = 0
summit.hero.vy = 0
for (let i = 0; i < 10; i++) frame(summit)
assert.equal(feetRow(summit), RIGGING_TIERS.at(-1)!.floor)
assert.equal(summit.gear?.taken, false, 'the ground route misses the Gear')
assert.ok(jumpTo(summit, wire.gear + 0.5, wire.row))
assert.ok(summit.gear?.taken, 'the high-wire jump collects the Gear')
assert.ok(summit.gears.has(def.code))
assert.equal(summit.deaths, 0)
