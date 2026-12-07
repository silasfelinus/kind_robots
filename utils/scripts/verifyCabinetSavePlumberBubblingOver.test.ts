import assert from 'node:assert/strict'
import {
  CIDER_DECOY_CROSSING,
  HOLLOW_CIDER_HOUSE,
  HUSH_FLOOR_ROW,
  TILE,
  WILDWATER_COURSE_CODES,
} from '../arcade/games/savePlumberLevels'
import { PlumberRun } from '../arcade/games/savePlumberPreview'
import { emptyInput, type ArcadeButton } from '../arcade/types'

// GEN2-WORLDS.md 3-h Hollow Cider House, Wildwater "Bubbling Over": cider
// rises as a buoyant liquid she can launch out of for very high jumps.

const options = {
  rng: () => 0.5,
  sound: { play() {} },
  demo: false,
  hiScore: 0,
}

type Run = PlumberRun

function frame(
  run: Run,
  held: ArcadeButton[] = [],
  pressed: ArcadeButton[] = [],
) {
  const input = emptyInput()
  for (const key of held) input.held[key] = true
  for (const key of pressed) input.pressed[key] = true
  run.update(input)
  assert.equal(run.mode, 'play')
}

function walkTo(run: Run, col: number) {
  const x = col * TILE + TILE / 2
  for (let i = 0; i < 600 && Math.abs(run.hero.x - x) > 3; i++)
    frame(run, [run.hero.x < x ? 'right' : 'left'])
  assert.ok(Math.abs(run.hero.x - x) <= 3, 'walk reaches its destination')
  for (let i = 0; i < 20; i++) frame(run)
}

const def = HOLLOW_CIDER_HOUSE
const wild = def.wildwater!
const cider = wild.bubbling!
const vat = def.mazeRooms![2]!
const pearlY = wild.pearl.row * TILE - 10
const floorFeet = HUSH_FLOOR_ROW * TILE
const feet = (run: Run) => run.hero.y + 20

assert.equal(wild.name, 'Bubbling Over')
assert.ok(WILDWATER_COURSE_CODES.includes(def.code))
assert.equal(vat.name, 'Vat Room')
for (const col of [wild.tap.col, wild.pearl.col, cider.from, cider.to])
  assert.ok(col > vat.col && col < vat.col + 23, 'it all stays in the Vat Room')

/** Follow the live doors from the vestibule into the Vat Room. */
function vatRun() {
  const run = new PlumberRun(options, { customLevel: def })
  for (let i = 0; i < 8; i++) frame(run)
  for (let index = 0; index < 2; index++) {
    for (let i = 0; i < CIDER_DECOY_CROSSING + 2; i++) frame(run)
    const side = run.hushDripNow(index)
    walkTo(run, index * 24 + (side === 'left' ? 5 : 18))
    frame(run, [], ['down'])
  }
  assert.equal(run.hero.x, 60 * TILE + TILE / 2, 'she reaches the Vat Room')
  return run
}

/** Highest point (smallest y) her head reaches during a held jump. */
function apex(run: Run) {
  let best = run.hero.y
  for (let i = 0; i < 90; i++) {
    frame(run, ['a'], i === 0 ? ['a'] : [])
    best = Math.min(best, run.hero.y)
  }
  for (let i = 0; i < 60; i++) frame(run)
  return best
}

// Without the cider, an ordinary jump falls far short of the Pearl.
const groundApex = (() => {
  const run = vatRun()
  walkTo(run, wild.pearl.col)
  assert.equal(feet(run), floorFeet)
  const best = apex(run)
  assert.ok(
    best + 10 - pearlY > 18 + 3 * TILE,
    'an ordinary jump cannot reach the Pearl',
  )
  assert.ok(run.ciderSurface() === null)
  return best
})()

// Turning the vat tap floods the room; the cider floats her and launches her.
{
  const run = vatRun()
  walkTo(run, wild.tap.col)
  if (run.facing < 0) frame(run, ['right'])
  frame(run, [], ['x'])
  assert.ok(run.wildwaterActive, 'the vat tap starts Bubbling Over')
  const start = run.ciderSurface()!
  assert.ok(
    Math.abs(start - (cider.bottom + 1) * TILE) <= 2,
    'cider starts low',
  )
  for (let i = 0; i < cider.rise + 60; i++) frame(run)
  const surface = run.ciderSurface()!
  assert.equal(surface, cider.top * TILE, 'the cider rises to its brim')
  assert.ok(
    Math.abs(feet(run) - surface - 10) <= 6,
    'the buoyant cider floats her up to its surface',
  )
  walkTo(run, wild.pearl.col)
  assert.ok(feet(run) < floorFeet - 3 * TILE, 'she paddles along the surface')
  const launchApex = apex(run)
  assert.ok(
    groundApex - launchApex > 6 * TILE,
    'a surface launch soars far above an ordinary jump',
  )
  assert.ok(run.pearls.has(def.code), 'the launch reaches the Wild Pearl')
  assert.equal(run.wildwaterActive, false, 'the Pearl ends Bubbling Over')
  assert.equal(run.ciderSurface(), null, 'the cider drains')
  for (let i = 0; i < 90; i++) frame(run)
  assert.equal(feet(run), floorFeet, 'she lands back on the vat-room floor')
  assert.equal(run.deaths, 0)
}

console.log('Save the Plumber Hollow Cider House Bubbling Over: OK')
