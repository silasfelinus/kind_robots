// World 1 route timing against the GEN2-WORLDS.md beat-sheet targets, for the
// t-021 "record first-clear times" acceptance line.
//
// Gen-1 spine courses (1-1, 1-2, 1-3 and the Pump Tower) and the Verdigris
// Chapel are timed by the predictive autopilot, as in
// reportSavePlumberClearTimes.ts. The autopilot cannot read Hush House doors,
// climb the dam ladder or fight Foreman Flange, so the three Gen-2 nodes (1-h,
// 1-sluice, 1-f) are timed with scripted real input: held directions, door
// presses, a ladder climb and the roller-counter boss loop from the overworld
// regression. No teleports or direct state writes.
//
// Every number is an expert main-route floor: no optional rooms, Gears,
// Wildwater, hesitation or deaths. A human first clear is longer, but a floor
// that is a small fraction of the target shows the main route is too short.
//
//   npx tsx utils/scripts/reportSavePlumberWorldOneTiming.ts
//   npx tsx utils/scripts/reportSavePlumberWorldOneTiming.ts --json
import { walkRustboltApproach } from './walkSavePlumberRustboltApproach'
import { TICK_MS } from '../arcade/loop'
import {
  CAMPAIGN,
  DRIP_PARLOUR,
  HUSH_DOOR_OFFSETS,
  RUSTBOLT_KEEP,
  SLUICEGATE_STEPS,
  SLUICE_ESCAPE_STEPS,
  TILE,
  VERDIGRIS_CHAPEL,
  type StageDef,
} from '../arcade/games/savePlumberLevels'
import { PlumberRun } from '../arcade/games/savePlumberPreview'
import { emptyInput, type InputFrame } from '../arcade/types'
import { measureClearTime } from './reportSavePlumberClearTimes'
import { walkDripGalleries } from './walkSavePlumberDripGalleries'
import { walkSluiceApproach } from './walkSavePlumberSluiceApproach'

export interface WorldOneTiming {
  node: string
  code: string
  name: string
  method: 'autopilot' | 'scripted-input'
  targetSeconds: number
  seconds: number
  /** Expert floor as a share of the beat-sheet target. */
  share: number
  deaths: number
  cleared: boolean
}

/** First-clear targets from GEN2-WORLDS.md §4, World 1. */
export const WORLD_ONE_TARGETS: Readonly<Record<string, number>> = {
  '1-1': 210,
  '1-2': 240,
  '1-h': 240,
  '1-3': 270,
  '1-c': 75,
  '1-f': 300,
  '1-4': 240,
  '1-castle': 360,
}

const LIMIT_TICKS = 60 * 600
const OPTIONS = {
  rng: () => 0.5,
  sound: { play() {} },
  demo: false,
  hiScore: 0,
}

type Route = (game: PlumberRun, step: (frame?: InputFrame) => void) => void

function walkTo(
  game: PlumberRun,
  step: (frame?: InputFrame) => void,
  col: number,
) {
  const target = col * TILE + TILE / 2
  for (
    let i = 0;
    i < 600 && game.mode === 'play' && Math.abs(game.hero.x - target) > 3;
    i++
  ) {
    const frame = emptyInput()
    if (game.hero.x < target) frame.held.right = true
    else frame.held.left = true
    step(frame)
  }
  // Let her stop sliding and land before the next action.
  for (let i = 0; i < 20 && game.mode === 'play'; i++) step()
}

/** Entrance Hall → Music Room → Attic Passage → Final Hallway → out. */
const dripParlourRoute: Route = (game, step) => {
  const rooms = DRIP_PARLOUR.mazeRooms!
  const doors: [number, 'left' | 'right'][] = [
    [0, 'right'],
    [1, 'left'],
    [2, 'right'],
  ]
  for (const [room, side] of doors) {
    walkTo(game, step, rooms[room]!.col + HUSH_DOOR_OFFSETS[side])
    const frame = emptyInput()
    frame.pressed.down = true
    step(frame)
  }
  walkDripGalleries(game, step)
  // Walking left crosses the hallway's first flip line.
  walkTo(game, step, rooms[rooms.length - 1]!.col + HUSH_DOOR_OFFSETS.left)
  const exit = emptyInput()
  exit.pressed.down = true
  step(exit)
}

/** Climb the dam and escape the three-gate reservoir before it floods. */
const sluicegateRoute: Route = (game, step) => {
  walkTo(game, step, 29)
  const up = emptyInput()
  up.held.up = true
  step(up)
  for (let i = 0; i < 200 && game.climbing; i++) step(up)
  walkSluiceApproach(game, step)
  let hold = 0
  for (let i = 0; i < LIMIT_TICKS && game.mode === 'play'; i++) {
    const frame = emptyInput()
    frame.held.right = true
    // Spawn order is row-major; the highest (last) valve is first in the array.
    const valve = game.valves
      .filter((v) => !v.open)
      .sort((a, b) => a.x - b.x)[0]
    if (valve && valve.x - game.hero.x <= 48) frame.pressed.x = true
    const next = SLUICE_ESCAPE_STEPS.find(
      (col) => game.hero.x < col * TILE && col * TILE - game.hero.x < 32,
    )
    if (hold > 0) {
      frame.held.a = true
      hold--
    } else if (next !== undefined && game.ground) {
      frame.held.a = true
      frame.pressed.a = true
      hold = 16
    }
    step(frame)
  }
}

/** Both key chambers, then stun rollers and kick them into Flange's axle. */
const rustboltRoute: Route = (game, step) => {
  walkRustboltApproach(game, step)
  for (let i = 0; i < LIMIT_TICKS && game.mode === 'play'; i++) {
    const frame = emptyInput()
    const boss = game.boss
    const roller = game.foes.find(
      (foe) =>
        foe.kind === 'rivet-roller' &&
        !foe.fade &&
        (foe.state === 'walk' || foe.state === 'stunned'),
    )
    if (boss && boss.hp > 0 && boss.state !== 'hurt') {
      const target = boss.x - 120
      if (game.hero.x < target - 6) frame.held.right = true
      else if (game.hero.x > target + 6) frame.held.left = true
      if (roller && Math.abs(roller.x - game.hero.x) <= 42) {
        frame.held.right = roller.x > game.hero.x
        frame.held.left = roller.x < game.hero.x
        if (!game.cooldown) frame.pressed.x = true
      }
    }
    step(frame)
  }
}

/** Replay a known route using real inputs on a normal, saved adventure.
 * Never call stageClear or set hero positions; the caller owns map navigation.
 */
export function driveWorldOneCourse(
  game: PlumberRun,
  step: (frame?: InputFrame) => void,
) {
  const routes: Record<string, Route> = {
    '1-h': dripParlourRoute,
    '1-f': rustboltRoute,
    '1-sluice': sluicegateRoute,
  }
  const route = routes[game.stage.code]
  if (route) return route(game, step)
  const pilot = game as unknown as { pilotInput(): InputFrame }
  for (let ticks = 0; ticks < LIMIT_TICKS; ticks++) {
    if (game.mode === 'dying') {
      // A normal adventure has real lives and checkpoint recovery; unlike
      // the expert benchmark it does not reset the clock for each course.
      step()
      continue
    }
    if (game.mode !== 'play') break
    step(pilot.pilotInput())
  }
}

function timeRoute(
  node: string,
  course: StageDef,
  route: Route,
  autopilot = false,
): WorldOneTiming {
  const game = new PlumberRun(OPTIONS, { customLevel: course, autopilot })
  for (let i = 0; i < 600 && game.mode !== 'play'; i++)
    game.update(emptyInput())
  let ticks = 0
  let deaths = 0
  const step = (frame: InputFrame = emptyInput()) => {
    const before = game.mode
    game.update(frame)
    if (game.mode === 'dying' && before !== 'dying') deaths++
    ticks++
  }
  if (autopilot) while (game.mode === 'play' && ticks < LIMIT_TICKS) step()
  else route(game, step)
  const seconds = Math.round((ticks * TICK_MS) / 100) / 10
  const method = autopilot ? 'autopilot' : 'scripted-input'
  return row(
    node,
    course.code,
    course.name,
    method,
    seconds,
    deaths,
    game.mode === 'clear',
  )
}

function row(
  node: string,
  code: string,
  name: string,
  method: WorldOneTiming['method'],
  seconds: number,
  deaths: number,
  cleared: boolean,
): WorldOneTiming {
  const targetSeconds = WORLD_ONE_TARGETS[node]!
  return {
    node,
    code,
    name,
    method,
    targetSeconds,
    seconds,
    share: Math.round((seconds / targetSeconds) * 100) / 100,
    deaths,
    cleared,
  }
}

function spine(node: string, code: string): WorldOneTiming {
  const index = CAMPAIGN.findIndex((course) => course.code === code)
  const time = measureClearTime(index)
  return row(
    node,
    time.code,
    time.name,
    'autopilot',
    time.seconds,
    time.deaths,
    time.cleared,
  )
}

export function measureWorldOne(): WorldOneTiming[] {
  return [
    spine('1-1', '1-1'),
    spine('1-2', '1-2'),
    timeRoute('1-h', DRIP_PARLOUR, dripParlourRoute),
    spine('1-3', '1-3'),
    timeRoute('1-c', VERDIGRIS_CHAPEL, () => {}, true),
    timeRoute('1-f', RUSTBOLT_KEEP, rustboltRoute),
    timeRoute('1-4', SLUICEGATE_STEPS, sluicegateRoute),
    // The Gen-1 1-4 Pump Tower plays at the 1-castle node.
    spine('1-castle', '1-4'),
  ]
}

const isMain = process.argv[1]?.endsWith('reportSavePlumberWorldOneTiming.ts')
if (isMain) {
  const rows = measureWorldOne()
  if (process.argv.includes('--json'))
    console.log(JSON.stringify(rows, null, 2))
  else {
    console.log(
      'node      course                 floor   target  share  method',
    )
    for (const r of rows)
      console.log(
        `${r.node.padEnd(9)} ${r.name.padEnd(22)} ${String(r.seconds).padStart(5)}s ` +
          `${String(r.targetSeconds).padStart(6)}s ${String(Math.round(r.share * 100)).padStart(4)}%  ` +
          `${r.method}${r.deaths ? `  deaths ${r.deaths}` : ''}${r.cleared ? '' : '  NOT CLEARED'}`,
      )
  }
  if (rows.some((r) => !r.cleared)) process.exit(1)
}
