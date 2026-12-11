// Real-input regression for Save the Plumber 5-1 Ropeway Home (conductor
// save-the-plumber t-057): the Gen-1 street spine now ends at the foot of a
// cliff of hanging homes, and three cable cars carry her up it. She boards
// each car by walking onto its roof while it waits at a dock, rides it to the
// next porch, and the third car lifts her up the shaft to the summit goal.
// A plain jump cannot reach the porch, and a missed car drops her safely.
import assert from 'node:assert/strict'
import {
  ROPEWAY,
  ROPEWAY_HOME,
  ROPEWAY_NODE_ID,
  ROPEWAY_RISE,
  TILE,
  WORLD_FIVE,
  optionalCourseAtNode,
  parseStage,
} from '../arcade/games/savePlumberLevels'
import {
  HERO_TALL,
  PlumberRun,
  cableCarFraction,
} from '../arcade/games/savePlumberPreview'
import { emptyInput } from '../arcade/types'
import { feetRow, frame, jumpTo, walkTo } from './savePlumberCanopiesRoute'

const def = ROPEWAY_HOME
assert.equal(optionalCourseAtNode(ROPEWAY_NODE_ID), def)
const stage = parseStage(def)
const spine = parseStage(WORLD_FIVE.find((s) => s.code === '5-1')!)
assert.equal(stage.rows, spine.rows + ROPEWAY_RISE)
assert.ok(stage.cols > spine.cols, 'the cliff extends the Gen-1 spine')
const goals = stage.spawns.filter((s) => s.kind === 'goal')
assert.deepEqual(
  goals.map((g) => [g.col, g.row]),
  [[ROPEWAY.summit.goal, ROPEWAY.summit.row - 1]],
  'the only goal is at the summit; the street goal is gone',
)
assert.ok(
  stage.spawns.some(
    (s) =>
      s.kind === 'checkpoint' &&
      s.col === ROPEWAY.station.checkpoint &&
      s.row === ROPEWAY.station.row - 1,
  ),
  'the cable station is the mid checkpoint',
)
// The spine keeps its Gen-1 content, lifted by the cliff's rise.
const spineGear = spine.spawns.find((s) => s.kind === 'gear')!
assert.ok(
  stage.spawns.some(
    (s) =>
      s.kind === 'gear' &&
      s.col === spineGear.col &&
      s.row === spineGear.row + ROPEWAY_RISE,
  ),
)
assert.equal(def.cableCars?.length, 3)

// The schedule: wait at the lower dock, ease up, wait, ease back down.
assert.equal(cableCarFraction(0, 180, 80), 0)
assert.equal(cableCarFraction(79, 180, 80), 0)
assert.equal(cableCarFraction(80 + 180, 180, 80), 1)
assert.equal(cableCarFraction(80 + 180 + 79, 180, 80), 1)
assert.equal(cableCarFraction(2 * (80 + 180), 180, 80), 0)
let last = -1
for (let t = 80; t <= 260; t++) {
  const f = cableCarFraction(t, 180, 80)
  assert.ok(f >= last, 'a car never backs up mid-run')
  last = f
}

const run = new PlumberRun(
  { rng: () => 0.5, sound: { play() {} }, demo: false, hiScore: 0 },
  { customLevel: def },
)
for (let i = 0; i < 70; i++) run.update(emptyInput())
assert.equal(run.mode, 'play')
const cars = run.platforms.filter((p) => p.kind === 'cable')
assert.equal(cars.length, 3)

// Start her at the base station, past the street's last foes.
run.hero.x = 366.5 * TILE
run.hero.y = (ROPEWAY.floor + 1) * TILE - HERO_TALL
run.hero.vx = 0
run.hero.vy = 0
for (let i = 0; i < 10; i++) frame(run)
assert.equal(feetRow(run), ROPEWAY.floor + 1)

// The porch is far beyond a plain jump from the valley floor.
walkTo(run, 391)
assert.equal(jumpTo(run, 396, ROPEWAY.porch.row), false)
assert.equal(run.deaths, 0)
walkTo(run, 368)

/** Wait at the dock until `car` rests there, then walk onto its roof. */
function board(index: number, atTop: boolean) {
  const car = cars[index]!
  const run_ = car.cable!
  const dockX = atTop ? run_.toX : run_.fromX
  const dockY = atTop ? run_.toY : run_.fromY
  let docked = false
  for (let i = 0; i < 900 && run.mode === 'play'; i++) {
    frame(run)
    if (Math.abs(car.x - dockX) < 0.5 && Math.abs(car.y - dockY) < 0.5) {
      // Board only early in the wait, so she is aboard before it leaves.
      const before = (
        run as unknown as { platformAt: PlumberRun['platformAt'] }
      ).platformAt(car, run.tick - 6)
      if (Math.abs(before.x - dockX) < 0.5 && Math.abs(before.y - dockY) < 0.5)
        continue
      docked = true
      break
    }
  }
  assert.ok(docked, `car ${index + 1} reaches its dock`)
  const centre = (car.x + car.w / 2) / TILE
  for (let i = 0; i < 80 && Math.abs(run.hero.x - centre * TILE) > 3; i++)
    frame(run, [run.hero.x < centre * TILE ? 'right' : 'left'])
  for (let i = 0; i < 4; i++) frame(run)
  assert.equal(run.riding, car, `she stands on car ${index + 1}`)
}

/** Ride until the car rests at its upper dock. */
function ride(index: number) {
  const car = cars[index]!
  const run_ = car.cable!
  for (let i = 0; i < 600 && run.mode === 'play'; i++) {
    frame(run)
    if (Math.abs(car.x - run_.toX) < 0.5 && Math.abs(car.y - run_.toY) < 0.5)
      break
  }
  assert.equal(run.riding, car, `she stays aboard car ${index + 1}`)
  assert.equal(
    Math.round((run.hero.y + HERO_TALL) / TILE),
    Math.round(run_.toY / TILE),
  )
}

board(0, false)
ride(0)
walkTo(run, 399)
assert.equal(feetRow(run), ROPEWAY.porch.row, 'off at the first home porch')

// A missed car is never a death: stepping off the porch lands in the valley.
const probe = new PlumberRun(
  { rng: () => 0.5, sound: { play() {} }, demo: false, hiScore: 0 },
  { customLevel: def },
)
for (let i = 0; i < 70; i++) probe.update(emptyInput())
probe.hero.x = 399 * TILE
probe.hero.y = ROPEWAY.porch.row * TILE - HERO_TALL
for (let i = 0; i < 6; i++) frame(probe)
for (let i = 0; i < 200 && probe.mode === 'play'; i++)
  frame(probe, i < 60 ? ['right'] : [])
assert.equal(probe.mode, 'play')
assert.equal(probe.deaths, 0)
assert.ok(probe.ground)

board(1, false)
ride(1)
walkTo(run, ROPEWAY.station.checkpoint + 0.5)
const station = run.checkpoints.find(
  (c) => Math.abs(c.x - (ROPEWAY.station.checkpoint + 0.5) * TILE) < TILE,
)!
assert.ok(station.reached, 'the cable station checkpoint is reached')
walkTo(run, 440)
board(2, false)
ride(2)
assert.equal(feetRow(run), ROPEWAY.summit.row)
for (let i = 0; i < 400 && run.mode === 'play'; i++)
  frame(run, [
    run.hero.x > (ROPEWAY.summit.goal + 0.5) * TILE ? 'left' : 'right',
  ])
assert.equal(run.mode, 'clear', 'the summit goal clears Ropeway Home')
assert.equal(run.deaths, 0)
console.log(
  `Ropeway Home: three cable cars carry her from the street to the summit in ${run.tick} ticks`,
)
