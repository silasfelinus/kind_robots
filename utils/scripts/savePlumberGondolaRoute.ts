// Real-input driver for Save the Plumber 5-f Gondola Keep in the connected
// World 5 replay (conductor save-the-plumber t-064): the same controllers
// verifyCabinetSavePlumberGondolaKeep.test.ts plays its connected clear
// with. She takes the keep's glider, crosses the gate yard, rises up the
// updraft hall, takes the walkway Gear with the Ballast Boots, rides every
// gondola, beats The Weathercock with the boots and Bottled Storm, and
// crosses the windmill blades. Nothing teleports, injects a clear or edits
// inventory.
import assert from 'node:assert/strict'
import { GONDOLA, TILE } from '../arcade/games/savePlumberLevels'
import {
  HERO_TALL,
  type PlumberRun,
  WEATHERCOCK_GALE,
} from '../arcade/games/savePlumberPreview'
import type { ArcadeButton } from '../arcade/types'
import { feetRow, frame } from './savePlumberCanopiesRoute'

const modeOf = (run: PlumberRun): string => run.mode
const { yard, hall, winch, rooms, arena, test, walkway } = GONDOLA
const FLOOR = GONDOLA.floor
type Step = (held?: ArcadeButton[], pressed?: ArcadeButton[]) => void

/** Walk (no jump) to x = `col` tiles, then settle. */
function walk(run: PlumberRun, go: Step, col: number) {
  const x = col * TILE
  for (let i = 0; i < 900 && Math.abs(run.hero.x - x) > 2; i++) {
    if (modeOf(run) !== 'play') return
    go([run.hero.x < x ? 'right' : 'left'])
  }
  // Settle, leaning into any wind so she stays where she stopped.
  for (let i = 0; i < 6 && modeOf(run) === 'play'; i++) lean(run, go, x)
}

/**
 * A full jump steered to land at x = `col` tiles (running while far off
 * with `dash`); true once she stands on `row`.
 */
function jumpTo(
  run: PlumberRun,
  go: Step,
  col: number,
  row: number,
  dash = false,
) {
  const x = col * TILE
  for (let i = 0; i < 200; i++) {
    if (modeOf(run) !== 'play') return false
    const held: ArcadeButton[] = ['a']
    const drift = run.hero.vx + run.heroWindAt(run.hero.x, run.tick)
    const error = x - run.hero.x - drift * 5
    if (error > 3) held.push('right')
    if (error < -3) held.push('left')
    if (dash && Math.abs(error) > 2 * TILE) held.push('b')
    go(held, i === 0 ? ['a'] : [])
    if (i > 2 && run.ground) {
      for (let k = 0; k < 4 && modeOf(run) === 'play'; k++) go()
      return run.ground && feetRow(run) === row
    }
  }
  return false
}

/** One idle frame that leans into the wind to hold her at x = `x` pixels. */
function lean(run: PlumberRun, go: Step, x: number) {
  const drift = run.hero.x - x
  go(drift < -1 ? ['right'] : drift > 1 ? ['left'] : [])
}

/** Stand on a pipe door and press Down. */
function useDoor(run: PlumberRun, go: Step, col: number) {
  walk(run, go, col + 0.5)
  go([], ['down'])
  for (let i = 0; i < 6; i++) go()
}

/** Jump each pit of a span west to east, from just short of its lip. */
function jumpPits(run: PlumberRun, go: Step, pits: readonly number[]) {
  for (const pit of pits) {
    walk(run, go, pit - 1.5)
    assert.ok(
      jumpTo(run, go, pit + 7, FLOOR, true),
      `over the pit at column ${pit}`,
    )
  }
}

/** The gondola deck of the car whose west dock is `col`. */
const carAt = (run: PlumberRun, col: number) =>
  run.platforms.find((p) => p.cable && p.cable.fromX === col * TILE)!
const centre = (p: { x: number; w: number }) => p.x + p.w / 2

/**
 * Cross a gondola well: wait at the west dock until the car is docked
 * there with time to board, step on, ride it east, step off.
 */
function rideGondola(
  run: PlumberRun,
  go: Step,
  well: { from: number; to: number },
) {
  const car = carAt(run, well.from)
  walk(run, go, well.from - 1.2)
  const docked = () => Math.abs(car.x - well.from * TILE) < 1
  const wait = () => lean(run, go, (well.from - 1.2) * TILE)
  for (let i = 0; i < 1200 && docked(); i++) wait()
  for (let i = 0; i < 1200 && !docked(); i++) wait()
  for (let i = 0; i < 60 && run.riding !== car; i++) {
    const off = centre(car) - run.hero.x
    go(off > 3 ? ['right'] : off < -3 ? ['left'] : [])
  }
  assert.equal(run.riding, car, 'aboard the gondola')
  for (let i = 0; i < 600 && car.x < (well.to - 2) * TILE - 1; i++) {
    const off = centre(car) - run.hero.x
    go(off > 4 ? ['right'] : off < -4 ? ['left'] : [])
  }
  walk(run, go, well.to + 2.5)
  assert.equal(feetRow(run), FLOOR, `across the well at column ${well.from}`)
}

/** The gate yard: take the glider and jump its three pits. */
function crossYard(run: PlumberRun, go: Step) {
  walk(run, go, GONDOLA.glider + 0.5)
  assert.equal(run.power, 'bellows', 'the Bellows Glider at the keep door')
  jumpPits(run, go, yard.pits)
}

/**
 * The updraft hall: jump into the draught with the fins open, rise past the
 * wall top and step onto it, then drop down the far side.
 */
function glideHall(run: PlumberRun, go: Step) {
  const { cliff, updraft } = hall
  walk(run, go, updraft.from - 3)
  go(['a', 'right'], ['a'])
  let lifted = false
  for (let i = 0; i < 600 && modeOf(run) === 'play'; i++) {
    const high = run.hero.y + HERO_TALL < cliff.top * TILE - 2
    const held: ArcadeButton[] = ['a']
    if (high || run.hero.x < (updraft.from + 2) * TILE) held.push('right')
    go(held)
    if (run.hero.vy < -1 && run.updraftAt(run.hero.x, run.hero.y + 10))
      lifted = true
    if (i > 2 && run.ground) break
  }
  for (let i = 0; i < 4; i++) go()
  assert.ok(lifted, 'the updraft lifts her fins')
  assert.equal(feetRow(run), cliff.top, 'up on the hall wall')
  walk(run, go, cliff.to + 3)
  for (let i = 0; i < 120 && !run.ground; i++) go(['right'])
  for (let i = 0; i < 4; i++) go()
  assert.equal(feetRow(run), FLOOR, 'down the far side of the wall')
}

/** The winch room: checkpoint, then the winch gondola over the well. */
function winchRoom(run: PlumberRun, go: Step) {
  walk(run, go, winch.checkpoint + 0.5)
  assert.ok(
    run.checkpoints.some((c) => c.reached),
    'the winch-room checkpoint',
  )
}

/** The walkway: boots on, upwind to the Gear, back to the pipe. */
function walkwayGear(run: PlumberRun, go: Step) {
  useDoor(run, go, winch.door)
  assert.ok(run.activePipeRoom, 'out on the walkway')
  assert.equal(feetRow(run), walkway.floor)
  walk(run, go, walkway.boots + 0.5)
  assert.equal(run.power, 'ballast', 'she pulls on the Ballast Boots')
  walk(run, go, walkway.gear + 0.5)
  assert.ok(run.gear?.taken, 'the Gear at the upwind end of the walkway')
  useDoor(run, go, walkway.exit)
  assert.equal(run.activePipeRoom, undefined)
  assert.equal(feetRow(run), FLOOR, 'back in the winch room')
}

/** Every wind room past the winch: pits, then gondola wells. */
function windRoomsAhead(run: PlumberRun, go: Step) {
  rideGondola(run, go, winch.well)
  for (const room of rooms) {
    jumpPits(run, go, room.pits)
    if (room.well) rideGondola(run, go, room.well)
  }
  walk(run, go, arena.gate - 2)
}

/** Step toward the Weathercock so it sits just ahead of her, facing it. */
function faceCock(run: PlumberRun, go: Step) {
  const cock = run.boss!.x
  walk(run, go, cock / TILE - 2.4)
  for (let i = 0; i < 20 && run.hero.x < cock - 1.5 * TILE; i++) go(['right'])
}

/**
 * The vane loft: boots on at the stand and stand through the first spin,
 * then Bottled Storm from its stand; a gust into each rattle jams the pivot
 * and a stomp lands. Beaten, the Weathercock opens the east wall.
 */
function fightWeathercock(run: PlumberRun, go: Step) {
  walk(run, go, arena.boots + 0.5)
  assert.equal(run.power, 'ballast', 'boots on at the stand')
  assert.ok(run.locked, 'the loft gate shuts behind her')
  const boss = run.boss!
  assert.equal(boss.name, 'The Weathercock')
  for (let i = 0; i < 600 && boss.state !== 'burst'; i++) go()
  const hold = run.hero.x
  let gale = 0
  while (boss.state === 'burst') {
    gale = Math.max(gale, Math.abs(run.windAt(run.hero.x, run.tick)))
    go()
  }
  assert.equal(gale, WEATHERCOCK_GALE, 'the spin blows a gale over the loft')
  assert.ok(Math.abs(run.hero.x - hold) < 1, 'the boots hold her in place')
  walk(run, go, arena.storm + 0.5)
  assert.equal(run.power, 'bottled-storm', 'Bottled Storm from its stand')
  for (let hp = 3; hp > 0; hp--) {
    if (hp < 3) faceCock(run, go)
    for (let i = 0; i < 600 && boss.state !== 'tell'; i++) go()
    for (let i = 0; i < 12; i++) go()
    // Face the vane, then uncork a gust at it.
    go([run.hero.x < boss.x ? 'right' : 'left'])
    go([], ['x'])
    for (let i = 0; i < 30 && boss.state === 'tell'; i++) go()
    assert.equal(boss.state, 'recover', 'the gust jams the pivot')
    jumpTo(run, go, boss.x / TILE, FLOOR, true)
    assert.equal(boss.hp, hp - 1, 'a stomp on the jammed vane')
  }
  for (let i = 0; i < 400 && !run.weathercockOpen; i++) go()
  assert.ok(run.weathercockOpen, 'the beaten Weathercock opens the east wall')
  assert.equal(run.boss, null)
  walk(run, go, arena.island.to - 0.5)
  assert.ok(jumpTo(run, go, arena.pits[1]! + 4, FLOOR), 'off the island')
  walk(run, go, test.from + 2)
  assert.equal(feetRow(run), FLOOR, 'through the open wall onto the Test')
}

const decksOf = (run: PlumberRun, mill: { col: number; row: number }) => () =>
  run.platforms.filter(
    (p) =>
      p.kind === 'mill' &&
      p.baseX === mill.col * TILE &&
      p.baseY === mill.row * TILE,
  )

/**
 * Board a blade from below: wait until one comes round the bottom toward
 * her from the west, then jump up onto it.
 */
function boardBlade(
  run: PlumberRun,
  go: Step,
  decks: () => PlumberRun['platforms'],
  bottomRow: number,
) {
  for (let i = 0; i < 2400 && modeOf(run) === 'play'; i++) {
    const next = decks().find(
      (p) =>
        p.dx > 0 &&
        Math.abs(p.y - bottomRow * TILE) < 6 &&
        centre(p) < run.hero.x - 6 &&
        centre(p) > run.hero.x - 20,
    )
    if (next) {
      go(['a'], ['a'])
      for (let k = 0; k < 80 && modeOf(run) === 'play'; k++) {
        if (run.riding === next) break
        const off = centre(next) - run.hero.x
        const steer: ArcadeButton[] =
          off > 4 ? ['right'] : off < -4 ? ['left'] : []
        go(['a', ...steer])
      }
      for (let k = 0; k < 4; k++) go()
      if (run.riding === next) return next
    } else go()
  }
  assert.fail('she boards a turning blade')
}

/** Ride a blade up the east side of its turn, keeping to its middle. */
function rideBladeEast(
  run: PlumberRun,
  go: Step,
  deck: PlumberRun['platforms'][number],
  mill: { col: number; row: number },
) {
  for (let i = 0; i < 1200 && modeOf(run) === 'play'; i++) {
    if (deck.dy < 0 && deck.y <= (mill.row + 0.5) * TILE) break
    const off = centre(deck) - run.hero.x
    go(off > 5 ? ['right'] : off < -5 ? ['left'] : [])
  }
  assert.equal(run.riding, deck, 'still aboard the blade')
}

/** The Test: blade to post, blade to summit. */
function crossBlades(run: PlumberRun, go: Step) {
  const low = test.mills[0]!
  const high = test.mills[1]!
  const radius = test.blade.radius
  walk(run, go, low.col + 0.8)
  const first = boardBlade(run, go, decksOf(run, low), low.row + radius)
  rideBladeEast(run, go, first, low)
  // Level with the post's top, she walks off the blade's east end onto it.
  for (let i = 0; i < 120 && (run.riding === first || !run.ground); i++)
    go(run.hero.x < (test.post.from + 2.5) * TILE ? ['right'] : [])
  for (let i = 0; i < 4; i++) go()
  assert.equal(feetRow(run), test.post.top, 'off the first windmill')
  walk(run, go, high.col + 0.8)
  const second = boardBlade(run, go, decksOf(run, high), high.row + radius)
  rideBladeEast(run, go, second, high)
  assert.ok(
    jumpTo(run, go, test.summit.from + 2.5, test.summit.top, true),
    'from the second windmill onto the summit',
  )
}

function finish(run: PlumberRun, go: Step) {
  for (let i = 0; i < 600 && modeOf(run) === 'play'; i++) go(['right'])
}

/** 5-f Gondola Keep from the map: yard, hall, walkway Gear, Weathercock, Test. */
export function driveGondolaKeep(run: PlumberRun) {
  const go: Step = (held, pressed) => frame(run, held, pressed)
  crossYard(run, go)
  glideHall(run, go)
  winchRoom(run, go)
  walkwayGear(run, go)
  windRoomsAhead(run, go)
  fightWeathercock(run, go)
  crossBlades(run, go)
  finish(run, go)
}
