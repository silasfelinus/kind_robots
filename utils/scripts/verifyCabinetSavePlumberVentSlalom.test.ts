// Save the Plumber Gen-2 2-2 Kelpglass Shallows Test (conductor
// save-the-plumber t-032, GEN2-WORLDS.md 2-2): "a current slalom past cork
// crabs that unplug vents in bursts". Past the reef shelf checkpoint, the vent
// channel's current runs west against her; trailing glass-kelp stalks force
// her down over a sea vent each and rising stalks send her back up. A cork
// crab beside each vent pulls the cork in bursts; a burst scalds a swimmer,
// and a stomped crab leaves its vent corked for good. Every route is driven by
// real held inputs from the start of the course.
import assert from 'node:assert/strict'
import {
  createSavePlumberPreview,
  type PlumberRun,
} from '../arcade/games/savePlumberPreview'
import {
  KELPGLASS_SHALLOWS,
  KELP_VENTS,
  SOLID_BLOCK,
  SOLID_WATER,
  TILE,
  parseStage,
} from '../arcade/games/savePlumberLevels'
import { emptyInput } from '../arcade/types'
import {
  climbShelf,
  holdFor as hold,
  settleBefore,
  slalomToGoal,
  swimTo,
  ventAtCol as ventOf,
  waitForCork,
} from './savePlumberVentSlalomRoute'

const def = KELPGLASS_SHALLOWS
const V = KELP_VENTS
const stage = parseStage(def)
const at = (col: number, row: number) => stage.solid[row * stage.cols + col]

// Layout: a dry shelf with a checkpoint and spare oilskin, then a flooded
// channel with a vent under every trailing stalk and a crab beside it.
for (let col = V.shelf.from; col <= V.shelf.to; col++)
  assert.notEqual(at(col, 9), SOLID_WATER, 'the shelf is dry rock')
const spawnAt = (kind: string, col: number, row?: number) =>
  stage.spawns.find(
    (s) =>
      s.kind === kind && s.col === col && (row === undefined || s.row === row),
  )
assert.ok(spawnAt('checkpoint', V.shelf.checkpoint, 8), 'shelf checkpoint')
assert.ok(spawnAt('power-tidecoat', V.shelf.oilskin, 8), 'shelf oilskin')
assert.ok(V.shelf.oilskin > V.shelf.checkpoint, 'oilskin past the checkpoint')
for (let col = V.from; col <= V.to; col++)
  assert.ok(
    at(col, 18) === SOLID_WATER || at(col, 18) === SOLID_BLOCK,
    `channel flooded at ${col}`,
  )
for (const col of V.trailing) {
  assert.equal(at(col, 16), SOLID_BLOCK, `trailing stalk ${col}`)
  assert.equal(at(col, 17), SOLID_WATER, `low lane under ${col}`)
  assert.ok(spawnAt('steam-vent', col, 20), `vent under ${col}`)
  assert.ok(spawnAt('cork-crab', col + V.crabOffset, 20), `crab by ${col}`)
}
for (const col of V.rising) {
  assert.equal(at(col, 14), SOLID_BLOCK, `rising stalk ${col}`)
  assert.equal(at(col, 13), SOLID_WATER, `high lane over ${col}`)
}
assert.ok(spawnAt('goal', V.goal, 8), 'goal on the far shore')
assert.ok(V.goal > V.shore)

const options = () => ({
  rng: () => 0.5,
  sound: { play() {} },
  demo: false,
  hiScore: 0,
})
type Point = [col: number, row: number]

/** Swim the main road from the harbour shelf onto the reef shelf. */
function toShelf(): PlumberRun {
  const run = createSavePlumberPreview(options(), { customLevel: def })
  run.mode = 'play'
  const route: Point[] = [
    [8.5, 8.4],
    [15, 12],
    [20.5, 10.6],
    [24.5, 18.6],
    [28.5, 11],
    [32.5, 18.6],
    [36.5, 10.6],
    [42, 17.5],
    // Through the air bell (its checkpoint) and out of its floor again.
    [62, 20],
    [66.9, 20],
    [66.9, 16.5],
    [71.5, 17.4],
    [66.9, 17.4],
    [66.9, 20],
    [80, 20],
    [92, 11],
    [93.5, 15.5],
    [114.5, 15.5],
    [118.5, 17.6],
    [122.5, 11.6],
    [170.5, 11.2],
    [178.5, 18],
    [182.5, 9.4],
  ]
  route.forEach((point, i) => swimTo(run, point, `to the shelf ${i}`, 1200))
  climbShelf(run)
  assert.equal(run.power, 'tidecoat')
  assert.equal(run.deaths, 0)
  return run
}

// Engine wiring: every channel vent is a crab-tended sea vent.
const run = toShelf()
for (const c of V.trailing) {
  const vent = ventOf(run, c)
  assert.ok(vent.crab, `vent ${c} has its crab`)
  assert.equal(vent.crab!.kind, 'cork-crab')
  assert.equal(Math.floor(vent.crab!.x / TILE), c + V.crabOffset)
}
const phases = new Set(
  V.trailing.map((c) => run.ventActiveAt(ventOf(run, c), run.tick)),
)
assert.ok(phases.size > 1, 'the vents burst on staggered beats')
// Land vents elsewhere keep their old behaviour (no crab, unchanged cycle).
assert.equal(run.vents.length, V.trailing.length)

// The channel's current runs west, against her.
assert.equal(run.seaCurrentAt((V.from + 3) * TILE, 15 * TILE), V.push)
assert.ok(V.push < 0)

// Render: the cork sits in each vent mouth or in its crab's claw.
const styles = new Set<string>()
const g = new Proxy(
  {},
  {
    get(_target, key) {
      if (key === 'measureText') return () => ({ width: 10 })
      if (key === 'createLinearGradient' || key === 'createRadialGradient')
        return () => ({ addColorStop() {} })
      return () => {}
    },
    set(_target, key, value) {
      if (key === 'fillStyle') styles.add(String(value))
      return true
    },
  },
) as unknown as CanvasRenderingContext2D

// Into the channel: the current shoves an idle swimmer back west.
swimTo(run, [V.from + 3, 12], 'dive into the channel', 300)
const before = run.hero.x
hold(run, [], 30)
assert.ok(run.hero.x < before - 15, 'the current carries her west')
run.render(g)
assert.ok(styles.has('#b5834a'), 'the corks are drawn')

// A timed run of the whole slalom: wait pinned for each cork, pass low,
// climb high, and clear at the far shore.
const t0 = run.tick
const crabsAlive = run.foes.filter((f) => f.kind === 'cork-crab').length
slalomToGoal(run)
assert.equal(run.deaths, 0, 'no burst caught her')
assert.equal(
  run.foes.filter((f) => f.kind === 'cork-crab' && f.state !== 'gone').length,
  crabsAlive,
  'the crabs are passed, not fought',
)
assert.equal(run.mode, 'clear', 'clears at the far shore goal')
const slalom = run.tick - t0
console.log(
  `Vent channel, shelf to goal: ${slalom} ticks (${(slalom / 60).toFixed(1)} s)`,
)

// A burst scalds: idling in a vent's lane while it blows costs the oilskin,
// and the sea takes her; she respawns on the shelf, where the spare waits.
const scald = toShelf()
const first = V.trailing[0]
swimTo(scald, [V.from + 2, 12], 'scald dive', 300)
settleBefore(scald, first)
const vent0 = ventOf(scald, first)
// Swim into its lane just as it is about to blow, and hover there against
// the current until the burst catches her.
for (
  let i = 0;
  i < 400 && scald.ventActiveAt(vent0, scald.tick + 30) !== 2;
  i++
)
  hold(scald, ['down'], 1)
const lives = scald.lives
let scalded = false
for (let i = 0; i < 300 && scald.lives === lives; i++) {
  const input = emptyInput()
  const tx = (first + 0.5) * TILE
  if (scald.mode === 'play' && scald.power) {
    if (scald.hero.x < tx - 3) input.held.right = true
    if (scald.hero.x > tx + 3) input.held.left = true
    input.held.down = true
  }
  if (scald.power !== 'tidecoat') scalded = true
  scald.update(input)
}
assert.ok(scalded, 'the burst strips her oilskin')
assert.equal(scald.lives, lives - 1, 'the burst scalds and the sea takes her')
for (let i = 0; i < 400 && scald.mode !== 'play'; i++) hold(scald, [], 1)
assert.equal(scald.mode, 'play')
assert.equal(
  Math.floor(scald.hero.x / TILE),
  V.shelf.checkpoint,
  'respawns at the shelf checkpoint',
)
assert.equal(scald.power, null)
swimTo(scald, [V.shelf.oilskin + 0.5, 8.4], 'take the shelf spare', 300)
assert.equal(scald.power, 'tidecoat', 'suits up again on the shelf')

// A stomped crab corks its vent for good.
const stomp = toShelf()
swimTo(stomp, [V.from + 2, 12], 'stomp dive', 300)
settleBefore(stomp, first)
waitForCork(stomp, first)
swimTo(stomp, [first - 1.5, 18.5], 'stomp lane', 300)
swimTo(stomp, [first + 3.5, 18.2], 'under the stalk, past the crab', 300)
const crab = ventOf(stomp, first).crab!
// Rise above the crab, then dive straight down onto it, holding station
// against the current.
swimTo(stomp, [first + V.crabOffset + 0.5, 15.2], 'over the crab', 300)
const score = stomp.score
for (let i = 0; i < 60 && crab.state !== 'gone' && !crab.fade; i++) {
  const input = emptyInput()
  input.held.down = true
  if (stomp.hero.x < crab.x - 2) input.held.right = true
  stomp.update(input)
}
assert.ok(crab.state === 'gone' || crab.fade > 0, 'the crab is stomped')
assert.ok(stomp.score > score)
assert.equal(stomp.deaths, 0)
const corked = ventOf(stomp, first)
for (let k = 0; k < 360; k += 5)
  assert.equal(stomp.ventActiveAt(corked, stomp.tick + k), 0, 'corked for good')

console.log('Save the Plumber vent slalom: real-input Test checks pass')
