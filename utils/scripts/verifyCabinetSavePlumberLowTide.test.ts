// Save the Plumber Gen-2 2-2 Kelpglass Shallows Wildwater, "Low Tide"
// (conductor save-the-plumber t-032, GEN2-WORLDS.md 2-2): a Wild Tap on the air
// bell's dry floor drains the eastern basin in two seconds, every fish left on
// the bed flops as a bouncy platform, and she runs where she swam: over the
// kelp, onto the wreck's deck and up a bared barnacle ledge to the shore. The
// Wild Pearl crowns the wreck's mast stump. The sea floods back on the Pearl
// or a death. Every route is driven by real held inputs; the only written
// state is a dropped Tidecoat (to prove the swimmer guard) and one forced fall.
import assert from 'node:assert/strict'
import { PLUMBER_WILDWATER_MUSIC } from '../arcade/games/savePlumberMusic'
import {
  HERO_TALL,
  createSavePlumberPreview,
  type PlumberRun,
} from '../arcade/games/savePlumberPreview'
import {
  KELPGLASS_SHALLOWS,
  KELP_VENTS,
  KELP_WRECK,
  SOLID_EMPTY,
  SOLID_LEDGE,
  SOLID_WATER,
  TILE,
  WILDWATER_COURSE_CODES,
  parseStage,
} from '../arcade/games/savePlumberLevels'
import { readPlumberFile } from '../arcade/games/savePlumberSave'
import { emptyInput, type ArcadeButton } from '../arcade/types'

const def = KELPGLASS_SHALLOWS
const wild = def.wildwater!
const drain = wild.drain!
const stage = parseStage(def)
const at = (col: number, row: number) => stage.solid[row * stage.cols + col]

// Definition: a Low Tide Wildwater with a Pearl that persists like the rest.
assert.equal(wild.name, 'Low Tide')
assert.ok(WILDWATER_COURSE_CODES.includes(def.code))
assert.equal(at(wild.tap.col, wild.tap.row - 1), SOLID_EMPTY, 'dry bell floor')
assert.notEqual(at(wild.tap.col, wild.tap.row), SOLID_EMPTY, 'tap on the floor')
assert.equal(wild.pearl.col, KELP_WRECK.mast.col)
assert.notEqual(at(wild.pearl.col, wild.pearl.row), SOLID_EMPTY, 'on the mast')
for (const step of wild.steps)
  for (let col = step.from; col <= step.to; col++)
    assert.equal(at(col, step.row), SOLID_WATER, 'the ledge is underwater')
for (const col of drain.fish) {
  assert.notEqual(at(col, drain.bed), SOLID_EMPTY, 'fish lie on the bed')
  assert.equal(at(col, drain.bed - 1), SOLID_WATER, 'fish swim until it drains')
}

const options = {
  rng: () => 0.5,
  sound: { play() {} },
  demo: false,
  hiScore: 0,
}
type Point = [col: number, row: number]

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
    if (input.held.up && run.ground) input.pressed.up = true
    run.update(input)
    assert.equal(run.mode, 'play', `${label}: still playing`)
    assert.equal(run.deaths, deaths, `${label}: no deaths`)
  }
  assert.fail(`${label}: never reached ${col},${row}`)
}

/** Hold `keys` until `done`, counting ticks; fails past `max`. */
function hold(
  run: PlumberRun,
  keys: ArcadeButton[],
  done: () => boolean,
  label: string,
  max = 600,
) {
  const deaths = run.deaths
  for (let tick = 0; tick < max; tick++) {
    if (done()) return tick
    const input = emptyInput()
    for (const key of keys) input.held[key] = true
    run.update(input)
    assert.equal(run.deaths, deaths, `${label}: no deaths`)
  }
  assert.fail(
    `${label}: stuck at ${(run.hero.x / TILE).toFixed(1)},${((run.hero.y + HERO_TALL) / TILE).toFixed(1)}`,
  )
}

/** A fresh A press while running right: a jump from the ground. */
function jumpRight(run: PlumberRun) {
  const input = emptyInput()
  input.held.right = true
  input.held.a = true
  input.pressed.a = true
  run.update(input)
}

function press(run: PlumberRun, key: ArcadeButton) {
  const input = emptyInput()
  input.pressed[key] = true
  run.update(input)
}

const col = (run: PlumberRun) => run.hero.x / TILE
const feet = (run: PlumberRun) => (run.hero.y + HERO_TALL) / TILE
const fishCount = (run: PlumberRun) =>
  run.springs.filter((spring) => spring.fish).length

/** Swim the course to the air bell and stand on its Wild Tap. */
function toTap(): PlumberRun {
  const run = createSavePlumberPreview(options, { customLevel: def })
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
    [60, 17.5],
    [62, 20],
    [66.9, 20],
    [66.9, 16.5],
    // The air-bell checkpoint, then back to the tap beside it.
    [71.5, 17.4],
    [wild.tap.col + 0.5, wild.tap.row - HERO_TALL / 2 / TILE],
  ]
  route.forEach((point, i) => swimTo(run, point, `to the tap ${i}`, 600))
  assert.ok(run.ground)
  assert.ok(
    run.checkpoints.find((cp) => Math.floor(cp.x / TILE) === 71)?.reached,
  )
  assert.equal(run.power, 'tidecoat')
  return run
}

/** Turn the tap and wait out the two-second drain. */
function drainBasin(run: PlumberRun) {
  press(run, 'x')
  assert.equal(run.wildwaterActive, true, 'the tap turns')
  for (let i = 0; i < 121; i++) run.update(emptyInput())
  assert.ok(run.lowTideDry)
}

/** From the bell, run the dry seabed and bounce the fish onto the deck. */
function runToDeck(run: PlumberRun) {
  swimTo(run, [66.9, 17.4], 'to the hole', 300)
  hold(run, ['right', 'a'], () => run.ground && col(run) > 95, 'fish 81, 89')
  assert.equal(feet(run), drain.bed, 'past both rising stalks, on the bed')
  hold(run, ['right', 'a'], () => run.ground && col(run) > 125, 'fish 120')
  assert.equal(feet(run), drain.bed, 'over stalk 122, under the channel')
  hold(run, ['right', 'a'], () => !run.ground && col(run) > 133, 'fish 133')
  hold(run, ['right', 'a'], () => col(run) > 137.2, 'over the bow', 200)
  hold(run, [], () => run.ground, 'onto the deck', 200)
  assert.equal(feet(run), KELP_WRECK.deck, 'stands on the dry deck')
  // Hop the open hatch.
  jumpRight(run)
  hold(run, ['right', 'a'], () => run.ground, 'over the hatch', 300)
  assert.equal(feet(run), KELP_WRECK.deck)
  assert.ok(col(run) > KELP_WRECK.hatch[1] + 1)
}

// The swimmer guard: without the Tidecoat the tap only warns.
const guard = toTap()
guard.power = null
press(guard, 'x')
assert.equal(guard.wildwaterActive, false, 'a non-swimmer cannot drain the sea')

// Run 1: the drain, then the dry run all the way to the shore goal.
const run = toTap()
press(run, 'x')
assert.equal(run.wildwaterActive, true)
assert.equal(run.music, PLUMBER_WILDWATER_MUSIC)
for (let i = 0; i < 40; i++) run.update(emptyInput())
assert.equal(run.solidAt(130, drain.top), SOLID_EMPTY, 'the surface falls')
assert.equal(run.solidAt(130, drain.bottom), SOLID_WATER, 'not yet dry')
assert.equal(fishCount(run), 0, 'fish still swim mid-drain')
for (let i = 0; i < 81; i++) run.update(emptyInput())
assert.ok(run.lowTideDry, 'dry within two seconds')
for (let row = drain.top; row <= drain.bottom; row++)
  for (const c of [77, 92, 130, 150, 175])
    assert.notEqual(run.solidAt(c, row), SOLID_WATER, `dry at ${c},${row}`)
const keep = drain.keep![0]!
assert.equal(
  run.solidAt(keep.from + 4, keep.top),
  SOLID_WATER,
  'sealed channel',
)
assert.equal(run.solidAt(30, 15), SOLID_WATER, 'the western sea stays')
assert.equal(fishCount(run), drain.fish.length, 'every fish flops')
for (const step of wild.steps)
  assert.equal(run.solidAt(step.from, step.row), SOLID_LEDGE, 'bared ledge')

// The canvas draws the flopping fish and the Wildwater banner.
const styles = new Set<string>()
const words: string[] = []
const g = new Proxy(
  {},
  {
    get(_target, key) {
      if (key === 'measureText') return () => ({ width: 10 })
      if (key === 'createLinearGradient' || key === 'createRadialGradient')
        return () => ({ addColorStop() {} })
      if (key === 'fillText') return (text: string) => words.push(String(text))
      return () => {}
    },
    set(_target, key, value) {
      if (key === 'fillStyle') styles.add(String(value))
      return true
    },
  },
) as unknown as CanvasRenderingContext2D
run.render(g)
assert.ok(styles.has('#7fb8d8'), 'stranded fish are drawn')
assert.ok(words.includes('LOW TIDE'), 'the Low Tide banner shows')

const t0 = run.tick
runToDeck(run)
// Clear the mast without touching the Pearl, then roll off the stern.
hold(run, ['right'], () => col(run) > 150.2, 'to the mast')
jumpRight(run)
hold(run, ['right', 'a'], () => run.ground && col(run) > 155, 'over the mast')
assert.equal(run.wildwaterActive, true, 'the Pearl is not on the deck road')
hold(run, ['right'], () => run.ground && feet(run) > 20.5, 'off the stern')
assert.equal(feet(run), drain.bed)
let peak = Infinity
hold(
  run,
  ['right', 'a'],
  () => {
    peak = Math.min(peak, feet(run))
    return run.ground && col(run) > 180
  },
  'fish 179',
)
assert.ok(peak < wild.steps[0]!.row, 'the fish throws her above the ledge')
assert.equal(feet(run), wild.steps[0]!.row, 'lands on the barnacle ledge')
jumpRight(run)
hold(
  run,
  ['right', 'a'],
  () => run.ground && col(run) > KELP_VENTS.shelf.from + 1,
  'up to the reef shelf',
)
assert.equal(feet(run), 9, 'Low Tide runs dry all the way to the reef shelf')
// The shelf holds back the vent channel, which stays flooded at Low Tide.
assert.equal(run.solidAt(KELP_VENTS.from + 2, 18), SOLID_WATER)
assert.equal(run.mode, 'play')
assert.equal(run.deaths, 0)
const clock = run.tick - t0
console.log(
  `Low Tide dry run, bell to reef shelf: ${clock} ticks (${(clock / 60).toFixed(1)} s)`,
)

// Run 2: the Wild Pearl on the mast, and the sea flooding back.
const pearl = toTap()
drainBasin(pearl)
runToDeck(pearl)
swimTo(pearl, [wild.pearl.col + 0.5, wild.pearl.row - 0.6], 'up the mast', 600)
assert.ok(pearl.pearls.has(def.code), 'the Wild Pearl atop the mast')
assert.equal(pearl.wildwaterActive, false)
assert.equal(pearl.lowTideDry, false)
assert.equal(pearl.solidAt(100, 15), SOLID_WATER, 'the sea floods back')
assert.equal(pearl.solidAt(150, 20), SOLID_WATER, 'the hold refills')
assert.equal(fishCount(pearl), 0, 'the fish swim away')
for (const step of wild.steps)
  assert.equal(pearl.solidAt(step.from, step.row), SOLID_WATER, 'ledge drowns')
for (let i = 0; i < 60; i++) pearl.update(emptyInput())
assert.equal(pearl.mode, 'play', 'the Tidecoat swims on')
assert.equal(pearl.deaths, 0)
// A spent tap stays spent.
for (const [i, point] of (
  [
    [130, 11],
    [124, 12],
    [118.5, 17.6],
    [114.5, 15.5],
    [93.5, 15.5],
    [87, 11],
    [80, 11],
    [78, 20],
  ] as Point[]
).entries())
  swimTo(pearl, point, `swim back west ${i}`, 900)
swimTo(pearl, [66.9, 20], 'beneath the hole', 300)
swimTo(pearl, [66.9, 16.5], 'up into the bell', 300)
swimTo(pearl, [wild.tap.col + 0.5, wild.tap.row - 0.6], 'back on the tap', 300)
press(pearl, 'x')
assert.equal(pearl.wildwaterActive, false, 'a spent tap stays spent')
assert.deepEqual(
  readPlumberFile({
    v: 3,
    active: 0,
    slots: [
      {
        heroine: 3,
        stage: 0,
        node: '2-2',
        score: 0,
        lives: 3,
        tokens: 0,
        pearls: [def.code, 'invalid'],
      },
    ],
  }).slots[0]?.pearls,
  [def.code],
  'the Low Tide Pearl survives save filtering',
)

// Run 3: a death on the dry bed floods the basin back and re-arms the tap.
const fall = toTap()
drainBasin(fall)
swimTo(fall, [66.9, 17.4], 'to the hole', 300)
hold(fall, ['right'], () => fall.ground && feet(fall) === drain.bed, 'drop')
const lives = fall.lives
fall.hero.y = fall.stage.rows * TILE + 60
for (let i = 0; i < 600 && fall.lives === lives; i++) fall.update(emptyInput())
assert.equal(fall.wildwaterActive, false)
assert.equal(fall.solidAt(100, 15), SOLID_WATER, 'death refills the sea')
assert.equal(fishCount(fall), 0)
for (let i = 0; i < 400 && fall.mode !== 'play'; i++) fall.update(emptyInput())
assert.equal(fall.mode, 'play')
assert.equal(Math.floor(col(fall)), 71, 'back at the bell checkpoint')
swimTo(fall, [74.5, 17.4], 'take the spare oilskin', 200)
assert.equal(fall.power, 'tidecoat')
swimTo(fall, [wild.tap.col + 0.5, wild.tap.row - 0.6], 'tap again', 300)
press(fall, 'x')
assert.equal(fall.wildwaterActive, true, 'the tap is re-armed after a death')
assert.equal(fall.pearls.size, 0)

console.log('Save the Plumber Low Tide: real-input Wildwater checks pass')
