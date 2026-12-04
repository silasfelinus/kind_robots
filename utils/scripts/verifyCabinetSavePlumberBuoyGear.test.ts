import assert from 'node:assert/strict'
import {
  CAMPAIGN,
  parseStage,
  TILE,
  wharfCol,
} from '../arcade/games/savePlumberLevels'
import { HERO_TALL, PlumberRun } from '../arcade/games/savePlumberPreview'
import { emptyInput, type ArcadeButton } from '../arcade/types'

// Floating Wharves 2-1: the Golden Gear rides a buoy chain over the far bank.
// A plain jump falls short; Gurgle, charged in the wharf pool, spout-hops to
// it. Played with real input from the fish-market Gurgle barrel mid-course.
const def = CAMPAIGN.find((stage) => stage.code === '2-1')!
assert.equal(def.buoyGear, true, '2-1 hangs its Gear on a buoy chain')
const gearSpawn = parseStage(def).spawns.find((spawn) => spawn.kind === 'gear')!
assert.deepEqual([gearSpawn.col, gearSpawn.row], [wharfCol(257), 12])
assert.equal(
  CAMPAIGN.filter((stage) => stage.buoyGear).length,
  1,
  'only the wharves hide a buoy-chain Gear',
)

const options = {
  rng: () => 0.5,
  sound: { play() {} },
  demo: false,
  hiScore: 0,
}

function frame(
  run: PlumberRun,
  held: ArcadeButton[] = [],
  pressed: ArcadeButton[] = [],
) {
  const input = emptyInput()
  for (const key of held) input.held[key] = true
  for (const key of pressed) input.pressed[key] = true
  run.update(input)
  assert.equal(run.mode, 'play')
}
function walkTo(run: PlumberRun, col: number) {
  const x = col * TILE + TILE / 2
  for (let i = 0; i < 400 && Math.abs(run.hero.x - x) > 3; i++)
    frame(run, [run.hero.x < x ? 'right' : 'left'])
  assert.ok(Math.abs(run.hero.x - x) <= 3, `reaches col ${col}`)
  for (let i = 0; i < 30; i++) frame(run)
  assert.equal(run.ground, true)
}
/** Jump with A held; `hopAt` presses A again in the air that many frames in. */
function jump(run: PlumberRun, hopAt?: number) {
  let top = run.hero.y
  frame(run, ['a'], ['a'])
  for (let i = 1; i < 80; i++) {
    frame(run, ['a'], i === hopAt ? ['a'] : [])
    top = Math.min(top, run.hero.y)
  }
  for (let i = 0; i < 30; i++) frame(run)
  return top
}
/** Mount Gurgle at the barrel, then stand on the wharf at `col`. */
function mountedAt(col: number) {
  const run = new PlumberRun(options, { customLevel: def })
  frame(run)
  run.foes.length = 0
  const barrel = def.gurgleBarrel!
  run.hero = {
    x: (barrel.col - 6) * TILE + TILE / 2,
    y: (barrel.row + 1) * TILE - HERO_TALL,
    vx: 0,
    vy: 0,
  }
  for (let i = 0; i < 20; i++) frame(run)
  walkTo(run, barrel.col)
  frame(run, ['down'], ['x'])
  assert.equal(run.gurgle?.state, 'mounted')
  run.foes.length = 0
  run.hero = {
    x: col * TILE + TILE / 2,
    y: 21 * TILE - HERO_TALL,
    vx: 0,
    vy: 0,
  }
  for (let i = 0; i < 20; i++) frame(run)
  assert.equal(run.ground, true)
  assert.equal(run.gurgle?.water, false)
  return run
}

// Plain moves fall short: no Gurgle water means no spout, and the jump peaks
// well below the buoy.
const dry = mountedAt(wharfCol(255))
walkTo(dry, wharfCol(257))
const dryTop = jump(dry, 20)
assert.equal(dry.gear?.taken, false, 'a plain jump misses the buoy Gear')
assert.ok(dryTop - 12 > dry.gear!.y, 'the plain jump peaks below the Gear')

// Swim the wharf pool to charge Gurgle, climb out, then spout-hop.
const run = mountedAt(wharfCol(241))
for (let i = 0; i < 200 && run.hero.x < wharfCol(248) * TILE; i++)
  frame(run, ['right'])
assert.equal(run.gurgle?.water, true, 'the wharf pool charges the spout hop')
// Paddle east and launch out of the pool onto the far bank, pressing A only
// on the water so the spout charge is kept for the buoy.
for (let i = 0; i < 300 && run.hero.x < wharfCol(255) * TILE; i++) {
  const afloat = run.hero.y + HERO_TALL > 21 * TILE + 4
  frame(run, ['right', 'a'], afloat && i % 12 === 0 ? ['a'] : [])
}
walkTo(run, wharfCol(257))
assert.equal(run.gurgle?.water, true, 'the charge survives the climb out')
const deaths = run.deaths
const score = run.score
jump(run, 20)
assert.equal(run.gurgle?.water, false, 'the spout hop spent the charge')
assert.equal(run.gear?.taken, true, 'the spout hop reaches the buoy Gear')
assert.ok(run.gears.has('2-1'))
assert.ok(run.score >= score + 1000)
assert.equal(run.deaths, deaths)
assert.equal(run.hearts, 3)
assert.equal(run.gurgle?.state, 'mounted', 'Gurgle rides on afterwards')

console.log('Save the Plumber Floating Wharves buoy-chain Gear: OK')
