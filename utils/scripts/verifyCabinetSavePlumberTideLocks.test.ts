// Save the Plumber 2-3 Moonpool Locks Test (conductor save-the-plumber
// t-035, GEN2-WORLDS.md 2-4): a flight of three tide locks climbs toward the
// goal. Crossing into the flight starts the tide clock; each lock's wheel
// opens only its own gate, clockwork minnows leap from the lock pools, and if
// every gate is not open in time the tide sweeps her away. Played with real
// inputs from the flight's checkpoint.
import assert from 'node:assert/strict'
import {
  CAMPAIGN,
  MOONPOOL_APPROACH_LENGTH,
  MOONPOOL_GALLERIES,
  SOLID_GATE,
  TILE,
  moonpoolCol,
} from '../arcade/games/savePlumberLevels'
import { measureClearTime } from './reportSavePlumberClearTimes'
import type { PlumberRun } from '../arcade/games/savePlumberPreview'
import {
  HERO_TALL,
  createSavePlumberPreview,
} from '../arcade/games/savePlumberPreview'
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
const flight = def.tideLocks!
assert.ok(flight, '2-3 authors a tide-lock flight')
assert.equal(flight.locks.length, 3, 'three locks')
const cols = def.rows[0]!.length
assert.equal(cols, 365 + MOONPOOL_APPROACH_LENGTH)
assert.equal(MOONPOOL_GALLERIES.length, 10)
const goalCol = def.rows[20]!.indexOf('G')
const checkpointCol = def.rows[20]!.lastIndexOf('K')
assert.ok(
  checkpointCol < flight.start,
  'a checkpoint waits just before the flight',
)
assert.ok(
  flight.locks.every((lock, i) => !i || lock.row < flight.locks[i - 1]!.row),
  'each lock sits higher than the last: the flight climbs',
)
const lastGate = flight.locks[2]!.gate.col
assert.ok(goalCol > lastGate, 'the goal lies beyond the third gate')
for (const lock of flight.locks)
  for (let row = lock.gate.from; row <= lock.gate.to; row++)
    assert.equal(
      def.rows[row]![lock.gate.col],
      '.',
      'gates are added at run time, so static checks see an open flight',
    )
const minnowCols = def.rows.flatMap((row) =>
  [...row].flatMap((ch, col) =>
    ch === 'm' && col >= flight.start && col <= lastGate ? [col] : [],
  ),
)
assert.equal(minnowCols.length, 3, 'a clockwork minnow in each lock pool')

const solidAt = (game: Game, col: number, row: number) =>
  (game as unknown as { solid: Uint8Array }).solid[row * cols + col]
const gateShut = (game: Game, i: number) => {
  const gate = flight.locks[i]!.gate
  for (let row = gate.from; row <= gate.to; row++)
    if (solidAt(game, gate.col, row) !== SOLID_GATE) return false
  return true
}

function fresh(keepFoes = false): Game {
  const game = createSavePlumberPreview(options())
  game.loadStage(index)
  game.mode = 'play'
  if (!keepFoes) game.foes.length = 0
  assert.equal(game.stage.code, '2-3')
  return game
}

function standAt(game: Game, col: number, feetRow: number) {
  game.hero.x = col * TILE + TILE / 2
  game.hero.y = feetRow * TILE - HERO_TALL
  game.hero.vx = game.hero.vy = 0
  game.ground = true
  for (let i = 0; i < 6; i++) frame(game)
}

const feetRow = (game: Game) => Math.round((game.hero.y + HERO_TALL) / TILE)
const heroCol = (game: Game) => Math.floor(game.hero.x / TILE)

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
  for (let i = 0; i < 4; i++) frame(game)
  return feetRow(game)
}

function walkTo(game: Game, col: number, frames = 400) {
  const centre = col * TILE + TILE / 2
  for (let i = 0; i < frames; i++) {
    if (Math.abs(game.hero.x - centre) < 3) break
    frame(game, [game.hero.x < centre ? 'right' : 'left'])
  }
  for (let i = 0; i < 4; i++) frame(game)
}

function turn(game: Game, i: number) {
  const lock = flight.locks[i]!
  walkTo(game, lock.col)
  assert.equal(feetRow(game), lock.row + 1, `beside wheel ${i + 1}`)
  frame(game, [], ['x'])
  frame(game)
}

/** The real-input route through the flight; returns ticks on the clock. */
function runFlight(game: Game, stageFixture = true): number {
  const run = game as PlumberRun
  if (stageFixture) standAt(game, checkpointCol, 21)
  else {
    assert.equal(feetRow(game), 21, 'continuous approach reaches the towpath')
    assert.ok(game.ground, 'continuous approach on dry ground')
    assert.equal(run.tideLocks!.clock, -1, 'clock still idle at checkpoint')
  }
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

// Sealed at the start: three gates shut, clock idle, minnows in the pools.
{
  const game = fresh(true)
  const run = game as PlumberRun
  assert.ok(run.tideLocks, 'the tide locks are live in a player run')
  assert.equal(run.tideLocks!.clock, -1)
  for (let i = 0; i < 3; i++) assert.ok(gateShut(game, i), `gate ${i + 1}`)
  const minnows = game.foes.filter(
    (foe) =>
      foe.kind === 'minnow' &&
      foe.x >= flight.start * TILE &&
      foe.x <= (lastGate + 1) * TILE,
  )
  assert.equal(minnows.length, 3, 'three minnows wait in the lock pools')
  assert.equal(run.tideLeft(), null, 'no clock shown before the flight')
}

// A shut gate holds: walking into lock I's gate never passes it.
{
  const game = fresh()
  standAt(game, moonpoolCol(321), 21)
  for (let i = 0; i < 160; i++) frame(game, ['right'])
  assert.ok(
    heroCol(game) < flight.locks[0]!.gate.col,
    'the shut gate stops her',
  )
  assert.ok((game as PlumberRun).tideLeft()! > 0, 'the clock is running')
}

// Out of time: the tide comes in and she is swept away; the flight reseals.
{
  const game = fresh()
  const run = game as PlumberRun
  standAt(game, checkpointCol, 21)
  walkTo(game, moonpoolCol(316))
  hop(game, moonpoolCol(322))
  turn(game, 0)
  for (let f = 0; f < flight.ticks && game.mode === 'play'; f++) frame(game)
  assert.equal(game.mode, 'dying', 'the tide sweeps her away')
  for (let f = 0; f < 200 && (game.mode as string) !== 'play'; f++) frame(game)
  assert.equal(game.mode as string, 'play')
  assert.equal(game.deaths, 1)
  assert.equal(run.tideLocks!.clock, -1, 'the clock resets')
  for (let i = 0; i < 3; i++) assert.ok(gateShut(game, i), 'gates reseal')
  assert.ok(
    heroCol(game) >= checkpointCol - 1 && heroCol(game) <= checkpointCol + 1,
    'she restarts at the flight checkpoint',
  )
}

// In time: three wheels, three gates, then on to the goal.
{
  const game = fresh()
  const used = runFlight(game)
  assert.ok(
    used < flight.ticks * 0.75,
    `a clean run beats the tide with room to spare (${used}/${flight.ticks})`,
  )
  assert.ok(used > flight.ticks * 0.3, 'but the clock is a real pressure')
  for (let f = 0; f < 120; f++) frame(game)
  assert.equal(game.mode, 'play', 'the tide never comes once the flight opens')
  walkTo(game, goalCol, 600)
  for (let f = 0; f < 60 && game.mode === 'play'; f++) frame(game, ['right'])
  assert.ok(game.cleared.includes('2-3'), 'she reaches the goal valve')
  assert.equal(game.deaths, 0)
  console.log(`  tide locks clean run: ${used} of ${flight.ticks} ticks`)
}

// The long towpath must be traversable from spawn. The predictive pilot
// sees open final gates; the real-input wheel and timeout checks above
// independently verify the timed flight.
{
  const time = measureClearTime(index)
  console.log(
    `Moonpool Locks expert pilot: ${time.seconds}s, ${time.deaths} deaths`,
  )
  assert.ok(time.cleared, 'the expanded expedition clears end to end')
  assert.ok(
    time.seconds >= 240,
    'the long centerpiece takes at least four minutes',
  )
}

// A continuous first visit on ordinary player physics, using the predictive
// pilot only to generate buttons on the approach. No teleports, removed foes,
// immunity, pre-opened gates or resets: then run the same live wheel sequence.
{
  const game = fresh(true)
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
  const used = runFlight(game, false)
  // Clearing returns to the map and rebuilds stage state, so snapshot the
  // flight before walking to the goal valve.
  const flightDone = run.tideLocks!.done
  const gatesOpened = run.tideLocks!.locks.filter((lock) => lock.open).length
  walkTo(game, goalCol, 600)
  for (let f = 0; f < 60 && game.mode === 'play'; f++) frame(game, ['right'])
  assert.ok(game.cleared.includes(def.code), 'continuous first-visit clear')
  assert.equal(game.deaths, 0)
  assert.ok(flightDone, 'the continuous flight finished open')
  assert.equal(gatesOpened, flight.locks.length, 'every lock gate opened')
  assert.ok(used < flight.ticks, 'all three gates opened before the tide')
  console.log(
    'Moonpool Locks continuous actual-input first visit',
    JSON.stringify({
      seconds: Number(((run.tick - startTick) / 60).toFixed(1)),
      deaths: game.deaths,
      tideTicks: used,
      gatesOpened,
    }),
  )
}

// The autopilot and attract demo see an open flight with no clock.
{
  const game = createSavePlumberPreview(options(), {
    stage: index,
    autopilot: true,
  })
  const run = game as PlumberRun
  assert.equal(run.tideLocks, null)
  for (let i = 0; i < 3; i++) assert.equal(gateShut(game, i), false)
}

console.log(
  'Save the Plumber 2-3 tide locks: gates hold, the tide sweeps her away at zero, three wheels open the climbing flight in time and she clears',
)
