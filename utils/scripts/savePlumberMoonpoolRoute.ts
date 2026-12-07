import assert from 'node:assert/strict'
import {
  CAMPAIGN,
  SOLID_GATE,
  TILE,
  moonpoolCol,
} from '../arcade/games/savePlumberLevels'
import { HERO_TALL, type PlumberRun } from '../arcade/games/savePlumberPreview'
import { emptyInput, type ArcadeButton } from '../arcade/types'

type Game = PlumberRun
const def = CAMPAIGN.find((stage) => stage.code === '2-3')!
const flight = def.tideLocks!
const cols = def.rows[0]!.length
const goalCol = def.rows[20]!.indexOf('G')
const checkpointCol = def.rows[20]!.lastIndexOf('K')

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

const solidAt = (game: Game, col: number, row: number) =>
  (game as unknown as { solid: Uint8Array }).solid[row * cols + col]
export const gateShut = (game: Game, i: number) => {
  const gate = flight.locks[i]!.gate
  for (let row = gate.from; row <= gate.to; row++)
    if (solidAt(game, gate.col, row) !== SOLID_GATE) return false
  return true
}

export const feetRow = (game: Game) =>
  Math.round((game.hero.y + HERO_TALL) / TILE)
export const heroCol = (game: Game) => Math.floor(game.hero.x / TILE)

/** One real jump toward `col`, steering while airborne; returns feet row. */
export function hop(game: Game, col: number): number {
  const target = col * TILE + TILE / 2
  frame(game, ['a'], ['a'])
  for (let f = 0; f < 90; f++) {
    const dx = target - game.hero.x
    const held: ArcadeButton[] = f <= 16 ? ['a'] : []
    if (Math.abs(dx) > 3) held.push(dx > 0 ? 'right' : 'left')
    frame(game, held)
    if (f > 3 && game.ground) break
  }
  for (let i = 0; i < 4; i++) frame(game)
  return feetRow(game)
}

export function walkTo(game: Game, col: number, frames = 400) {
  const centre = col * TILE + TILE / 2
  // Stop as soon as play ends (goal clear or death) so a caller still sees
  // the clear screen instead of input walking on through it.
  for (let i = 0; i < frames && game.mode === 'play'; i++) {
    if (Math.abs(game.hero.x - centre) < 3) break
    frame(game, [game.hero.x < centre ? 'right' : 'left'])
  }
  for (let i = 0; i < 4 && game.mode === 'play'; i++) frame(game)
}

export function turn(game: Game, i: number) {
  const lock = flight.locks[i]!
  walkTo(game, lock.col)
  assert.equal(feetRow(game), lock.row + 1, `beside wheel ${i + 1}`)
  frame(game, [], ['x'])
  frame(game)
}

/** The real-input route through the flight; returns ticks on the clock. */
export function runFlight(game: Game): number {
  const run = game as PlumberRun
  assert.equal(feetRow(game), 21, 'continuous approach reaches the towpath')
  assert.ok(game.ground, 'continuous approach on dry ground')
  assert.equal(run.tideLocks!.clock, -1, 'clock still idle at checkpoint')
  walkTo(game, moonpoolCol(316))
  assert.ok(run.tideLocks!.clock >= 0, 'entering the flight starts the clock')
  assert.equal(hop(game, moonpoolCol(322)), 21, 'over the first lock pool')
  turn(game, 0)
  assert.equal(gateShut(game, 0), false, 'wheel I opens gate I')
  assert.ok(gateShut(game, 1) && gateShut(game, 2), 'only its own gate')
  assert.equal(hop(game, moonpoolCol(326)), 20, 'up the step into lock II')
  assert.equal(hop(game, moonpoolCol(332)), 20, 'over the second lock pool')
  turn(game, 1)
  assert.equal(gateShut(game, 1), false, 'wheel II opens gate II')
  assert.equal(hop(game, moonpoolCol(337)), 19, 'up the step into lock III')
  assert.equal(hop(game, moonpoolCol(343)), 19, 'over the third lock pool')
  turn(game, 2)
  assert.equal(gateShut(game, 2), false, 'wheel III opens gate III')
  assert.ok(run.tideLocks!.done, 'the flight is open: the clock stops')
  return run.tideLocks!.clock
}

export function driveMoonpoolMainRoute(game: Game) {
  assert.equal(game.stage.code, def.code)
  const deaths = game.deaths
  const run = game as PlumberRun
  const pilot = run as unknown as {
    pilotInput(): ReturnType<typeof emptyInput>
  }
  assert.equal(run.autopilot, false)
  assert.equal(run.demo, false)
  assert.ok(heroCol(game) < checkpointCol)
  const startTick = run.tick
  const target = checkpointCol * TILE + TILE / 2
  let frames = 0
  for (; frames < 36000 && game.hero.x < target - 10; frames++) {
    game.update(pilot.pilotInput())
    assert.equal(game.mode, 'play', 'continuous approach remains playable')
  }
  assert.ok(frames < 36000, `approach stalled at column ${heroCol(game)}`)
  // Brake and settle on the checkpoint rather than overwrite coordinates.
  walkTo(game, checkpointCol)
  assert.ok(Math.abs(game.hero.x - target) < TILE, 'reached checkpoint')
  assert.ok(run.checkpoints.at(-1)?.reached, 'final checkpoint reached')
  const used = runFlight(game)
  // Clearing returns to the map and rebuilds stage state, so snapshot the
  // flight before walking to the goal valve.
  const flightDone = run.tideLocks!.done
  const gatesOpened = run.tideLocks!.locks.filter((lock) => lock.open).length
  walkTo(game, goalCol, 600)
  for (let f = 0; f < 60 && game.mode === 'play'; f++) frame(game, ['right'])
  assert.ok(game.cleared.includes(def.code), 'continuous first-visit clear')
  assert.equal(game.deaths, deaths)
  assert.ok(flightDone, 'the continuous flight finished open')
  assert.equal(gatesOpened, flight.locks.length, 'every lock gate opened')
  assert.ok(used < flight.ticks, 'all three gates opened before the tide')
  return { used, gatesOpened, ticks: game.tick - startTick }
}
