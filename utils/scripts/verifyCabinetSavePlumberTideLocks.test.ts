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
import {
  driveMoonpoolMainRoute,
  gateShut,
  heroCol,
  hop,
  runFlight,
  turn,
  walkTo,
} from './savePlumberMoonpoolRoute'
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
  standAt(game, checkpointCol, 21)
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
  const { used, gatesOpened, ticks } = driveMoonpoolMainRoute(game)
  console.log(
    'Moonpool Locks continuous actual-input first visit',
    JSON.stringify({
      seconds: Number((ticks / 60).toFixed(1)),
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
