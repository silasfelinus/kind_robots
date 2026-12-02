// Save the Plumber 2-3 Moonpool Locks secret (conductor save-the-plumber
// t-035, GEN2-WORLDS.md 2-4): the Golden Gear lies at the bottom of a sealed,
// flooded valve lock on the high road. Only turning its three wheels in moon
// order (crescent, half, full) drains it and opens the lock gate; a wrong
// wheel shuts them all. Played with real inputs from the main-route blocks.
import assert from 'node:assert/strict'
import { CAMPAIGN, SOLID_WATER, TILE } from '../arcade/games/savePlumberLevels'
import type { PlumberRun } from '../arcade/games/savePlumberPreview'
import {
  HERO_TALL,
  createSavePlumberPreview,
} from '../arcade/games/savePlumberPreview'
import { readPlumberSave } from '../arcade/games/savePlumberSave'
import { emptyInput, type ArcadeButton } from '../arcade/types'

type Game = ReturnType<typeof createSavePlumberPreview>

const options = () => ({
  rng: () => 0.37,
  sound: { play() {} },
  demo: false,
  hiScore: 0,
})

function frame(
  game: Game,
  held: ArcadeButton[] = [],
  pressed: ArcadeButton[] = [],
) {
  const input = emptyInput()
  for (const b of held) input.held[b] = true
  for (const b of pressed) input.pressed[b] = true
  game.update(input)
}

const index = CAMPAIGN.findIndex((stage) => stage.code === '2-3')
const def = CAMPAIGN[index]!
assert.equal(def.name, 'Moonpool Locks')
const lock = def.valveLock!
assert.ok(lock, '2-3 authors a flooded valve lock')
assert.equal(lock.valves.length, 3, 'three wheels: crescent, half and full')
const cols = def.rows[0]!.length
const gearRow = def.rows.findIndex((row) => row.includes('*'))
const gearCol = def.rows[gearRow]!.indexOf('*')
assert.ok(
  gearCol >= lock.basin.from &&
    gearCol <= lock.basin.to &&
    gearRow >= lock.basin.top &&
    gearRow <= lock.basin.bottom,
  'the Golden Gear lies inside the flooded lock',
)
assert.ok(
  lock.valves.some((v, i) => i && v.col < lock.valves[i - 1]!.col),
  'the turning order is not simply left to right',
)

const solidAt = (game: Game, col: number, row: number) =>
  (game as unknown as { solid: Uint8Array }).solid[row * cols + col]
const waterCells = (game: Game) => {
  let n = 0
  for (let row = lock.basin.top; row <= lock.basin.bottom; row++)
    for (let col = lock.basin.from; col <= lock.basin.to; col++)
      if (solidAt(game, col, row) === SOLID_WATER) n++
  return n
}
const gateShut = (game: Game) => {
  for (let row = lock.gate.from; row <= lock.gate.to; row++)
    if (!solidAt(game, lock.gate.col, row)) return false
  return true
}

function fresh(): Game {
  const game = createSavePlumberPreview(options())
  game.loadStage(index)
  game.mode = 'play'
  game.foes.length = 0
  assert.equal(game.stage.code, '2-3')
  return game
}

/** Stand her on the ground at `col` (feet on row `feetRow`). */
function standAt(game: Game, col: number, feetRow: number) {
  game.hero.x = col * TILE + TILE / 2
  game.hero.y = feetRow * TILE - HERO_TALL
  game.hero.vx = game.hero.vy = 0
  game.ground = true
  for (let i = 0; i < 6; i++) frame(game)
}

const feetRow = (game: Game) => Math.round((game.hero.y + HERO_TALL) / TILE)

/** One real jump toward `col`, steering while airborne; returns feet row. */
function hop(game: Game, col: number): number {
  const target = col * TILE + TILE / 2
  frame(game, ['a'], ['a'])
  for (let f = 0; f < 90; f++) {
    const dx = target - game.hero.x
    const held: ArcadeButton[] = f <= 16 ? ['a'] : []
    if (Math.abs(dx) > 3) held.push(dx > 0 ? 'right' : 'left')
    frame(game, held)
    if (f > 3 && game.ground) break
  }
  for (let i = 0; i < 8; i++) frame(game)
  return feetRow(game)
}

function walkTo(game: Game, col: number, frames = 400) {
  const centre = col * TILE + TILE / 2
  for (let i = 0; i < frames; i++) {
    if (Math.abs(game.hero.x - centre) < 3) break
    frame(game, [game.hero.x < centre ? 'right' : 'left'])
  }
  for (let i = 0; i < 10; i++) frame(game)
}

/** Walk to wheel `i` on the walkway and press X beside it. */
function turn(game: Game, i: number) {
  walkTo(game, lock.valves[i]!.col)
  assert.equal(feetRow(game), lock.valves[i]!.row + 1, 'on the lock walkway')
  frame(game, [], ['x'])
  for (let f = 0; f < 4; f++) frame(game)
}

/** Climb from the main-route blocks onto the lock walkway. */
function climbToWalkway(game: Game) {
  standAt(game, 144, 15)
  assert.equal(hop(game, 143), 11, 'onto the high-road ledge')
  assert.equal(hop(game, 140), 10, 'onto the lock walkway')
}

// Sealed at the start: full of water, gate shut, wheels open.
{
  const game = fresh()
  const run = game as PlumberRun
  assert.ok(run.valveLock && !run.valveLock.open)
  assert.equal(
    waterCells(game),
    (lock.basin.to - lock.basin.from + 1) *
      (lock.basin.bottom - lock.basin.top + 1) -
      1,
    'the lock is flooded around its Gear',
  )
  assert.ok(gateShut(game), 'the lock gate is shut')
  assert.equal(game.gear?.taken, false)
}

// The gate holds: walking into it from the walkway does not reach the Gear.
{
  const game = fresh()
  climbToWalkway(game)
  for (let i = 0; i < 160; i++) frame(game, ['left'])
  assert.ok(
    game.hero.x >= (lock.gate.col + 1) * TILE,
    'the shut gate stops her at the lock wall',
  )
  assert.equal(game.gear!.taken, false)
}

// A wrong wheel shuts every wheel; out of order the lock never drains.
{
  const game = fresh()
  const run = game as PlumberRun
  climbToWalkway(game)
  turn(game, 0)
  assert.equal(run.valveLock!.valves[0]!.turned, true, 'the crescent turns')
  turn(game, 2)
  assert.ok(
    run.valveLock!.valves.every((v) => !v.turned),
    'the full moon out of turn shuts every wheel',
  )
  for (const i of [1, 0, 2]) turn(game, i)
  for (let f = 0; f < 120; f++) frame(game)
  assert.equal(run.valveLock!.open, false, 'a wrong order never drains it')
  assert.ok(gateShut(game))
  assert.ok(waterCells(game) > 0)
}

// Crescent, half, full: the lock drains, the gate opens, the Gear is hers.
{
  const game = fresh()
  const run = game as PlumberRun
  const before = waterCells(game)
  climbToWalkway(game)
  for (const i of [0, 1, 2]) turn(game, i)
  assert.ok(run.valveLock!.drain >= 0, 'the last wheel starts the drain')
  for (let f = 0; f < 12; f++) frame(game)
  const draining = waterCells(game)
  assert.ok(draining < before && draining > 0, 'it drains from the top down')
  assert.ok(gateShut(game), 'the gate waits until the lock is dry')
  for (let f = 0; f < 120 && !run.valveLock!.open; f++) frame(game)
  assert.ok(run.valveLock!.open, 'the lock drains dry')
  assert.equal(waterCells(game), 0)
  assert.equal(gateShut(game), false, 'the lock gate swings open')

  walkTo(game, lock.gate.col + 1)
  walkTo(game, gearCol, 600)
  assert.equal(feetRow(game), lock.basin.bottom + 1, 'on the dry lock floor')
  assert.ok(game.gear!.taken, 'she walks in and takes the Gear')
  assert.ok(game.gears.has('2-3'))
  assert.deepEqual(readPlumberSave(game.save)!.gears, ['2-3'])
  assert.equal(game.deaths, 0)

  // And back out through the gate to the walkway.
  walkTo(game, lock.valves[2]!.col, 600)
  assert.equal(feetRow(game), lock.valves[2]!.row + 1, 'back on the walkway')

  // A fresh visit floods the lock again, but the Gear stays found.
  game.loadStage(index)
  assert.equal(run.valveLock!.open, false)
  assert.ok(gateShut(game))
  assert.equal(waterCells(game), before)
  assert.equal(game.gear!.taken, true)
}

console.log(
  'Save the Plumber 2-3 valve lock: gate holds, wrong order resets, moon order drains the lock and the Gear is taken and saved',
)
