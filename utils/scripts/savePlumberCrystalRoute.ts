// World 6 acceptance drivers, extracted from the already accepted per-course
// ordinary-input witnesses. No injected progress, coordinates, power or clears.
import assert from 'node:assert/strict'
import {
  GLOW_FLOOR,
  GLOW_LAMP,
  GLOW_MINE,
  GLOW_SPUR,
  HALL_OF_HUMS,
  HUM,
  HUM_ROOMS,
  HUSH_FLOOR_ROW,
  LONG_DROP,
  ROSE_CHAPEL_CODE,
  SOLID_BLOCK,
  TILE,
  chapelCourse,
  hushDoorOffset,
  hushRoomWidth,
} from '../arcade/games/savePlumberLevels'
import { HERO_TALL, type PlumberRun } from '../arcade/games/savePlumberPreview'
import { emptyInput, type ArcadeButton, type InputFrame } from '../arcade/types'
import {
  feetRow as floorRow,
  frame,
  jumpTo as jumpToColumn,
  walkTo,
} from './savePlumberCanopiesRoute'

const modeOf = (run: PlumberRun): string => run.mode
const hall = HALL_OF_HUMS.humHall!
const rooms = HUM_ROOMS
const R = HUM.rooms
const phrase = hall.test.map((room) => hall.hums[room]!.sing)
const roomAt = (col: number) =>
  rooms.findIndex(
    (room) => col >= room.col && col < room.col + hushRoomWidth(room),
  )
type Side = 'left' | 'right'
type Step = (held?: ArcadeButton[], pressed?: ArcadeButton[]) => void
type Driver = { run: PlumberRun; step: Step }
const driverFor = (run: PlumberRun): Driver => ({
  run,
  step: (held = [], pressed = []) => frame(run, held, pressed),
})
const feetRow = (run: PlumberRun) => Math.round((run.hero.y + HERO_TALL) / TILE)
const roomOf = (run: PlumberRun) => roomAt(Math.floor(run.hero.x / TILE))
const doorCol = (index: number, side: Side) =>
  rooms[index]!.col + hushDoorOffset(rooms[index]!, side)
const HOPS: readonly number[] = [
  ...HUM.wallpaper.hops,
  ...HUM.organ.hops,
  ...HUM.portraits.hops,
]
/** Where she crouch-walks: every quiet floor and under every low portrait. */
const CROUCH = [...hall.quietFloors, ...HUM.portraits.frames]
/**
 * Walk to a column: crouch-walk (Down held) over every quiet floor and under
 * every low portrait, and hop the side tables on the plain boards. With
 * `upright` she never crouches.
 */
function walk({ run, step }: Driver, col: number, upright = false) {
  const x = (col + 0.5) * TILE
  let hold = 0
  let crouched = false
  for (let i = 0; i < 8000 && run.mode === 'play'; i++) {
    const error = x - run.hero.x - run.hero.vx * 4
    if (Math.abs(error) < 2 && run.ground) break
    const dir = error > 0 ? 1 : -1
    const held: ArcadeButton[] = []
    if (Math.abs(error) > 3) held.push(dir > 0 ? 'right' : 'left')
    const here = run.hero.x / TILE
    const crouch =
      !upright &&
      run.ground &&
      CROUCH.some(
        (span) => here + 1.5 >= span.from - 1 && here - 1.5 <= span.to + 1,
      )
    if (crouch) held.push('down')
    crouched = crouch
    const stair = HUM.wallpaper.stair
    const rises = (dir > 0 ? [0, 4, 8] : [19, 15, 11]).map(
      (k) => stair.from + k,
    )
    const hop =
      (!crouch &&
        HOPS.some((h) => {
          const ahead = ((h + 0.5) * TILE - run.hero.x) * dir
          return ahead > 0 && ahead < 42 && Math.abs((h + 0.5) * TILE - x) > 20
        })) ||
      rises.some((r) => {
        const ahead = ((r + (dir > 0 ? 0 : 1)) * TILE - run.hero.x) * dir
        return ahead > 0 && ahead < 26
      })
    const jump = hold === 0 && run.ground && hop
    if (jump) hold = 24
    if (hold > 0) {
      held.push('a')
      hold--
    }
    step(held, jump ? ['a'] : [])
  }
  for (let i = 0; i < 10 && run.mode === 'play'; i++)
    step(crouched ? ['down'] : [])
  assert.ok(
    Math.abs(run.hero.x - x) < 8,
    `reaches column ${col} (at ${(run.hero.x / TILE).toFixed(1)})`,
  )
}

/** A full jump steered to a column; true once she stands on `row`. */
function jumpTo({ run, step }: Driver, col: number, row: number): boolean {
  const x = (col + 0.5) * TILE
  for (let i = 0; i < 160 && run.mode === 'play'; i++) {
    const held: ArcadeButton[] = i === 0 || run.hero.vy < 0 ? ['a'] : []
    const error = x - run.hero.x - run.hero.vx * 5
    if (error > 3) held.push('right')
    if (error < -3) held.push('left')
    step(held, i === 0 ? ['a'] : [])
    if (i > 2 && run.ground) {
      for (let k = 0; k < 6; k++) step()
      return run.ground && feetRow(run) === row
    }
  }
  return false
}

/** Down at a hall door. */
function door(driver: Driver, index: number, side: Side) {
  walk(driver, doorCol(index, side))
  driver.step(['down'], ['down'])
  for (let i = 0; i < 12 && driver.run.mode === 'play'; i++) driver.step()
}

/** Wait for the chipped haunt's first note in this room. */
function listen({ run, step }: Driver, notes = 1): number[] {
  for (let i = 0; i < 400 && run.humHeard.length < notes; i++) step()
  assert.ok(run.humHeard.length >= notes, 'the chipped haunt sings')
  return run.humHeard.slice(0, notes)
}

/** The door of her room that hums `note`. */
function answering(run: PlumberRun, index: number, note: number): Side {
  const sides = (['left', 'right'] as const).filter(
    (side) => run.humDoorNote(index, side) === note,
  )
  assert.equal(sides.length, 1, 'exactly one door answers the note')
  return sides[0]!
}

/** Read a room: hear the chipped haunt, take the door that answers it. */
function readAndGo(driver: Driver, index: number): Side {
  assert.equal(roomOf(driver.run), index, `in the ${rooms[index]!.name}`)
  const [note] = listen(driver)
  const side = answering(driver.run, index, note!)
  door(driver, index, side)
  return side
}

// --- The route, room by room -------------------------------------------------
type RouteOptions = { sub?: boolean }

function foyerToOrgan(driver: Driver, options: RouteOptions = {}) {
  const { run, step } = driver
  readAndGo(driver, R.foyer)
  readAndGo(driver, R.parlour)
  assert.equal(roomOf(run), R.wallpaper)
  const [note] = listen(driver)
  const side = answering(run, R.wallpaper, note!)
  if (options.sub) {
    walk(driver, HUM.wallpaper.pipe)
    step(['down'], ['down'])
    for (let i = 0; i < 12; i++) step()
    walk(driver, HUM.whisper.storm)
    walk(driver, HUM.whisper.exit)
    step(['down'], ['down'])
    for (let i = 0; i < 12; i++) step()
    assert.equal(roomOf(run), R.wallpaper, 'back down the pipe')
  }
  door(driver, R.wallpaper, side)
  assert.equal(roomOf(run), R.organ)
}

function organToListening(driver: Driver) {
  const { run } = driver
  const [note] = listen(driver)
  const side = answering(run, R.organ, note!)
  walk(driver, HUM.organ.checkpoint - 2)
  assert.ok(run.checkpoints[0]?.reached, 'the Organ Alcove checkpoint')
  climbOrgan(driver)
  door(driver, R.organ, side)
}

/** Up the organ pipes, step by step, onto the organ loft. */
function climbOrganTo(driver: Driver, upright = true) {
  const rising = HUM.organ.pipes.slice(0, 4)
  walk(driver, rising[0]!.col + 4, upright)
  for (const pipe of rising)
    assert.ok(
      jumpTo(driver, pipe.col + 0.5, HUSH_FLOOR_ROW - pipe.height),
      `up the ${pipe.height}-tile pipe`,
    )
  const { loft } = HUM.organ
  assert.ok(jumpTo(driver, loft.to - 1, loft.row), 'onto the organ loft')
}

/** Over the organ: up to the loft, along it and off its far end. */
function climbOrgan(driver: Driver) {
  climbOrganTo(driver, false)
  const { loft } = HUM.organ
  walk(driver, loft.from + 1)
  walk(driver, loft.from - 3)
}

function listeningToTest(driver: Driver) {
  readAndGo(driver, R.listening)
  assert.equal(roomOf(driver.run), R.portraits)
  readAndGo(driver, R.portraits)
  readAndGo(driver, R.antechamber)
  assert.equal(roomOf(driver.run), R.score)
}

/** The Test: hear the phrase in the Score Room, then answer it door by door. */
function playTest(driver: Driver) {
  const { run } = driver
  const song = listen(driver, 3)
  assert.deepEqual(song, phrase, 'the Score Room haunt sings the phrase')
  for (const [k, room] of hall.test.entries()) {
    assert.equal(roomOf(run), room)
    door(driver, room, answering(run, room, song[k]!))
  }
}

export function driveHallOfHums(run: PlumberRun) {
  const driver = driverFor(run)
  foyerToOrgan(driver)
  organToListening(driver)
  listeningToTest(driver)
  playTest(driver)
  assert.equal(run.humNoises, 0)
}

export function driveHallSecret(run: PlumberRun) {
  const driver = driverFor(run)
  const { step } = driver
  foyerToOrgan(driver, { sub: true })
  assert.equal(run.power, 'bottled-storm')
  organToListening(driver)
  assert.equal(roomOf(run), R.listening)
  listen(driver)
  assert.deepEqual(run.humEchoes(R.listening), ['right'], 'one silent wall')
  for (const index of rooms.keys())
    if (index !== R.listening)
      assert.deepEqual(run.humEchoes(index), ['left', 'right'])
  assert.ok(!run.stormPanelOpen, 'the wall stands')
  // Down at the wall with no storm thrown does nothing.
  walk(driver, HUM.listening.wall + 1)
  step(['down'], ['down'])
  for (let i = 0; i < 6; i++) step()
  assert.equal(run.mode, 'play')
  assert.ok(run.facing < 0, 'she faces the silent wall')
  step([], ['x'])
  for (let i = 0; i < 30 && !run.stormPanelOpen; i++) step()
  assert.ok(run.stormPanelOpen, 'a Bottled Storm gust breaks the silent wall')
  assert.ok(run.secretExitShown)
  walk(driver, HUM.listening.valve)
  step(['down'], ['down'])
  assert.equal(run.mode, 'clear', 'the Bypass Valve takes her out')
  assert.equal(run.clearedExit, 'secret')
  assert.equal(run.humNoises, 0)
}

export function driveLongDrop(run: PlumberRun) {
  const drop = LONG_DROP
  const powered = run.roseRailsPowered
  let ticks = 0
  let maxY = run.hero.y
  let glidePicked = false
  let firstView = false
  const jumped = new Set<number>()
  const mimicJumps = new Set<number>()
  let upperDeck = false
  let lowerFloor = false
  let checkpointTicks = 0
  const ribJumps = new Set<number>()
  while (modeOf(run) === 'play' && ticks < 60 * 300) {
    const col = run.hero.x / TILE
    const rail = drop.rails.find(([from]) => col >= from - 2.2 && col < from)
    if (col >= drop.test.from - 3) {
      if (run.ground && col >= drop.test.deck.from) {
        if (feetRow(run) === drop.test.deck.row) upperDeck = true
        if (feetRow(run) === drop.test.floor) lowerFloor = true
      }
      const mimic = drop.test.mimics.find(
        (at) => col >= at - 4.5 && col < at + 1 && !mimicJumps.has(at),
      )
      if (powered) {
        frame(
          run,
          col < drop.test.deck.to ? ['right', 'b', 'a'] : ['right', 'b'],
        )
      } else if (mimic !== undefined && run.ground) {
        mimicJumps.add(mimic)
        frame(run, ['right', 'b', 'a'], ['a'])
      } else if (
        drop.test.mimics.some(
          (at) => mimicJumps.has(at) && col >= at - 4.5 && col < at + 3,
        )
      ) {
        frame(run, ['right', 'b', 'a'])
      } else frame(run, ['right', 'b'])
    } else if (
      run.ground &&
      drop.ribs.some(
        (rib) =>
          col >= rib.from - 3.5 && col < rib.from && !ribJumps.has(rib.from),
      )
    ) {
      const rib = drop.ribs.find(
        (rib) =>
          col >= rib.from - 3.5 && col < rib.from && !ribJumps.has(rib.from),
      )!
      ribJumps.add(rib.from)
      frame(run, ['right', 'a', 'b'], ['a'])
    } else if (
      drop.ribs.some(
        (rib) =>
          ribJumps.has(rib.from) && col >= rib.from - 3.5 && col < rib.to + 2,
      )
    ) {
      frame(run, ['right', 'a', 'b'])
    } else if (!powered && rail && run.ground && !jumped.has(rail[0])) {
      jumped.add(rail[0])
      frame(run, ['right', 'a', 'b'], ['a'])
    } else if (
      !powered &&
      drop.rails.some(
        ([from, to]) => jumped.has(from) && col >= from - 2.2 && col < to + 2,
      )
    )
      frame(run, ['right', 'a', 'b'])
    else frame(run, ['right'])
    if (!checkpointTicks && run.checkpoints.some((flag) => flag.reached))
      checkpointTicks = ticks
    if (run.power === 'bellows') glidePicked = true
    if (run.hero.y + HERO_TALL > 20 * TILE && !run.ground) {
      const screenY = run.hero.y + HERO_TALL / 2 - run.cameraY
      if (screenY < 135 && run.cameraY > 0) firstView = true
    }
    maxY = Math.max(maxY, run.hero.y)
    ticks++
  }
  assert.equal(modeOf(run), 'clear', 'connected descent')
  assert.equal(ribJumps.size, drop.ribs.length, 'every inspection rib crossed')
  assert.ok(
    ticks >= 60 * 150 && ticks <= 60 * 240,
    `expert descent fits the 150-240 s band (${ticks / 60}s)`,
  )
  assert.ok(
    checkpointTicks > ticks * 0.35 && checkpointTicks < ticks * 0.6,
    'inspection checkpoint stays mid-course',
  )
  assert.ok(glidePicked, 'Bellows Glider on the entry route')
  assert.ok(firstView, 'descent camera leaves space below')
  assert.ok(run.checkpoints.some((flag) => flag.reached))
  assert.ok(maxY >= (drop.finish.row - 2) * TILE)
  assert.equal(run.crystalFloorBreaks, drop.crystals.length)
  assert.equal(jumped.size, powered ? 0 : drop.rails.length)
  assert.equal(upperDeck, powered, 'only the glide reaches the upper deck')
  assert.ok(lowerFloor, 'both routes rejoin the lower finish')
  if (!powered) assert.ok(mimicJumps.size > 0, 'lower route jumps mimics')
}

function pilot(run: PlumberRun, done: () => boolean, limit = 60 * 400) {
  const control = run as unknown as { pilotInput(): InputFrame }
  for (let i = 0; i < limit && modeOf(run) === 'play' && !done(); i++)
    run.update(control.pilotInput())
}

export function driveGlowpipeSecret(run: PlumberRun) {
  const lampFlag = () =>
    run.checkpoints.find(
      (flag) => flag.x === (GLOW_LAMP.checkpoint + 0.5) * TILE,
    )!
  pilot(run, () => lampFlag().reached)
  assert.ok(lampFlag().reached, 'the lamp room')
  walkTo(run, GLOW_LAMP.lift.col + 0.5)
  assert.equal(run.power, 'pocket-lift')
  walkTo(run, GLOW_LAMP.pipe + 0.5)
  frame(run, [], ['down'])
  for (let i = 0; i < 8; i++) frame(run)
  assert.equal(floorRow(run), GLOW_MINE.floor, 'the lower mine')
  walkTo(run, GLOW_MINE.carts[0]! - 1.5)
  assert.ok(jumpToColumn(run, GLOW_MINE.carts.at(-1)! + 4, GLOW_MINE.floor))
  for (let i = 0; i < 600 && run.hero.x < (GLOW_MINE.heart + 0.5) * TILE; i++) {
    const foe = run.foes.find(
      (each) =>
        each.state !== 'gone' &&
        each.state !== 'idle' &&
        !each.fade &&
        Math.abs(each.x - run.hero.x) < 44 &&
        Math.abs(each.y - (run.hero.y + HERO_TALL)) < 20,
    )
    frame(run, foe ? [] : ['right'], foe && i % 8 === 0 ? ['x'] : [])
  }
  walkTo(run, GLOW_MINE.carts.at(-1)! + 1.5)
  assert.ok(jumpToColumn(run, GLOW_MINE.carts[0]! - 3, GLOW_MINE.floor))
  walkTo(run, GLOW_MINE.exit + 0.5)
  frame(run, [], ['down'])
  for (let i = 0; i < 8; i++) frame(run)
  assert.equal(floorRow(run), GLOW_FLOOR, 'back up in the lamp room')
  assert.ok(jumpToColumn(run, GLOW_LAMP.shelf.from + 0.5, GLOW_LAMP.shelf.row))
  walkTo(run, GLOW_LAMP.glowstone.col - 0.6)
  frame(run, ['right'])
  frame(run, [], ['x'])
  const stone = run.fruits.find((fruit) => fruit.lantern)!
  assert.equal(stone.state, 'held', 'Pocket Lift lifts the glowstone')
  walkTo(run, GLOW_SPUR.mouth - 3)
  assert.ok(jumpToColumn(run, GLOW_SPUR.mouth + 1.5, GLOW_SPUR.floor))
  for (let i = 0; i < 300 && !run.bypassValveSeen; i++) frame(run, ['right'])
  assert.ok(run.secretExitShown, 'the dead glowpipe shows the Bypass Valve')
  walkTo(run, GLOW_SPUR.valve.col + 0.5)
  frame(run, [], ['down'])
  assert.equal(modeOf(run), 'clear')
}

export function driveRoseChapel(run: PlumberRun) {
  let chapelTicks = 0
  const chapel = chapelCourse(ROSE_CHAPEL_CODE)!
  const spans = chapel.switchBlocks!
  for (const span of spans)
    assert.equal(run.solidAt(span.from, span.row) === SOLID_BLOCK, false)
  const crossed = new Set<number>()
  let waits = 0
  while (modeOf(run) === 'play' && chapelTicks < 60 * 120) {
    const input = emptyInput()
    const upcoming = spans.find(
      (span) =>
        run.hero.x >= (span.from - 3) * TILE &&
        run.hero.x < span.from * TILE - 22,
    )
    if (upcoming && run.tick % 270 > 100) waits++
    else input.held.right = true
    run.update(input)
    for (const span of spans)
      if (run.hero.x > (span.to + 1) * TILE) crossed.add(span.from)
    chapelTicks++
  }
  assert.equal(modeOf(run), 'clear', 'the chapel clears')
  assert.equal(crossed.size, 6, 'all six timed crystal spans crossed')
  assert.ok(waits > 0, 'she waits for the bridge light')
  assert.ok(
    chapelTicks >= 60 * 60 && chapelTicks <= 60 * 90,
    `a 60-90 s clear (${(chapelTicks / 60).toFixed(1)} s)`,
  )
  for (const span of spans)
    for (let col = span.from; col <= span.to; col++)
      assert.equal(run.solidAt(col, span.row), SOLID_BLOCK, 'valve-powered')
}
