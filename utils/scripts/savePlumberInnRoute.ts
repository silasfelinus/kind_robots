// Real-input driver for Save the Plumber 5-h The Becalmed Inn in the
// connected World 5 replay (conductor save-the-plumber t-064): the same
// controllers verifyCabinetSavePlumberBecalmedInn.test.ts plays its connected
// clear with. She takes the inn's Bellows Glider, pulls each room's window
// cord, reads the weathervanes and takes the door they point to, glides the
// stairwells on the draughts, and crosses the Window Relay on one breath.
// Nothing teleports, injects a clear or edits inventory.
import assert from 'node:assert/strict'
import {
  INN,
  INN_ROOMS,
  TILE,
  BECALMED_INN,
  hushDoorOffset,
  hushRoomWidth,
} from '../arcade/games/savePlumberLevels'
import {
  HERO_TALL,
  INN_DRAUGHT_SINK,
  type PlumberRun,
} from '../arcade/games/savePlumberPreview'
import { emptyInput, type ArcadeButton } from '../arcade/types'

const rooms = INN_ROOMS
const { taproom, stairHall, bootRoom, corridor, dining, pantry, relay } =
  INN.rooms
const diningRoom = rooms[dining]!
const { stairwell } = INN.dining
const windows = BECALMED_INN.innWindows!
// --- Real-input helpers ---------------------------------------------------
type Step = (held?: ArcadeButton[], pressed?: ArcadeButton[]) => void
type Driver = { run: PlumberRun; step: Step }

const feetRow = (run: PlumberRun) => Math.round((run.hero.y + HERO_TALL) / TILE)
const roomOf = (run: PlumberRun) =>
  rooms.findIndex(
    (room) =>
      run.hero.x >= room.col * TILE &&
      run.hero.x < (room.col + hushRoomWidth(room)) * TILE,
  )
const doorCol = (index: number, side: 'left' | 'right') =>
  rooms[index]!.col + hushDoorOffset(rooms[index]!, side)
const HOPS: readonly number[] = [...INN.corridor.hops, ...INN.dining.hops]

/** Walk to a column, hopping the trunks and chairs along the way. */
function walk({ run, step }: Driver, col: number) {
  const x = (col + 0.5) * TILE
  let hold = 0
  for (let i = 0; i < 6000 && run.mode === 'play'; i++) {
    const error = x - run.hero.x - run.hero.vx * 4
    if (Math.abs(error) < 2 && run.ground) break
    const dir = error > 0 ? 1 : -1
    const held: ArcadeButton[] = []
    if (Math.abs(error) > 3) held.push(dir > 0 ? 'right' : 'left')
    const hop = HOPS.some((h) => {
      const ahead = ((h + 0.5) * TILE - run.hero.x) * dir
      return ahead > 0 && ahead < 42 && Math.abs((h + 0.5) * TILE - x) > 20
    })
    const jump = hold === 0 && run.ground && hop
    if (jump) hold = 24
    if (hold > 0) {
      held.push('a')
      hold--
    }
    step(held, jump ? ['a'] : [])
  }
  for (let i = 0; i < 10 && run.mode === 'play'; i++) step()
  assert.ok(Math.abs(run.hero.x - x) < 8, `reaches column ${col}`)
}

/**
 * A full jump steered to a column, letting go of A at the top so she never
 * glides; true once she stands on `row`.
 */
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

/** X at a latch cord: the window (or the relay's four) opens. */
function pull(driver: Driver, latch: number) {
  walk(driver, latch)
  const before = driver.run.innPulls
  driver.step([], ['x'])
  assert.equal(driver.run.innPulls, before + 1, `the cord at ${latch} pulls`)
}

/** Down at a Hush House door. */
function door(driver: Driver, index: number, side: 'left' | 'right') {
  walk(driver, doorCol(index, side))
  driver.step(['down'], ['down'])
  for (let i = 0; i < 12 && driver.run.mode === 'play'; i++) driver.step()
}

/**
 * One breath of the glider: a jump held all the way down, steered `dir`,
 * until she lands (or falls out of the inn). Returns the ticks aloft and
 * whether she ever touched down before landing at the end.
 */
function glide({ run, step }: Driver, dir: 1 | -1, release?: () => boolean) {
  const key: ArcadeButton = dir > 0 ? 'right' : 'left'
  const deaths = run.deaths
  let ticks = 0
  let floating = 0
  let maxFall = 0
  for (let i = 0; i < 900 && run.mode === 'play'; i++) {
    const free = release?.() ?? false
    step(free ? [] : ['a', key], i === 0 ? ['a'] : [])
    ticks++
    if (!run.ground && run.hero.vy > 0) {
      maxFall = Math.max(maxFall, run.hero.vy)
      if (Math.abs(run.hero.vy - INN_DRAUGHT_SINK) < 1e-9) floating++
    }
    if (i > 3 && run.ground) break
    if (run.deaths > deaths) break
  }
  for (let i = 0; i < 6 && run.mode === 'play'; i++) step()
  return { ticks, floating, maxFall }
}

/** From the relay entry: the cord (unless `pullAt` says otherwise), the stair, the ledge. */
function climbToLedge(driver: Driver, pullCord: boolean) {
  if (pullCord) pull(driver, INN.relay.latch)
  const { step: stair, ledge } = INN.relay
  walk(driver, stair.from - 1)
  assert.ok(jumpTo(driver, stair.from + 1, stair.row), 'up the step')
  assert.ok(jumpTo(driver, ledge.from + 2, ledge.row), 'onto the ledge')
  walk(driver, ledge.to)
}
const relayRoom = rooms[relay]!
const landing = {
  from: INN.relay.partitions[2] + 1,
  to: relayRoom.col + hushRoomWidth(relayRoom) - 2,
}

/** 5-h The Becalmed Inn from the map: every room by its true door. */
export function driveBecalmedInn(run: PlumberRun) {
  const step: Step = (held = [], pressed = []) => {
    const input = emptyInput()
    for (const key of [...held, ...pressed]) input.held[key] = true
    for (const key of pressed) input.pressed[key] = true
    run.update(input)
  }
  const driver: Driver = { run, step }
  /** Pull a room's cord, read its vanes, take that door. */
  const readAndGo = (room: number, latch: number) => {
    pull(driver, latch)
    const side = run.innVaneNow(room)
    assert.ok(side, `the ${rooms[room]!.name} vanes point`)
    door(driver, room, side)
    return side
  }
  const roomLatch = (room: number, near: number) =>
    windows
      .filter((w) => {
        const r = rooms[room]!
        return (
          w.col >= r.col &&
          w.col < r.col + hushRoomWidth(r) &&
          w.latchRow === 21 &&
          w.draught.bottom === 17
        )
      })
      .sort((a, b) => Math.abs(a.latch - near) - Math.abs(b.latch - near))[0]!
      .latch
  walk(driver, INN.gliders[0])
  readAndGo(taproom, roomLatch(taproom, 12))
  assert.equal(roomOf(run), stairHall)
  readAndGo(stairHall, roomLatch(stairHall, 36))
  assert.equal(roomOf(run), bootRoom)
  readAndGo(bootRoom, roomLatch(bootRoom, rooms[bootRoom]!.col + 12))
  assert.equal(roomOf(run), corridor)
  const entry = rooms[corridor]!.col + 12
  pull(driver, roomLatch(corridor, entry))
  const corridorWay = run.innVaneNow(corridor)!
  assert.equal(corridorWay, 'right')
  const bayLatch = (bay: number) =>
    windows.find((w) => w.draught.from < bay && w.draught.to >= bay + INN.gap)!
      .latch
  const cross = (from: number, to: number, latch: number, dir: 1 | -1) => {
    pull(driver, latch)
    walk(driver, dir > 0 ? from - 1 : to + 1)
    glide(driver, dir)
    assert.ok(dir > 0 ? run.hero.x > (to + 1) * TILE : run.hero.x < from * TILE)
  }
  const crossBay = (bay: number, dir: 1 | -1) =>
    cross(bay, bay + INN.gap - 1, bayLatch(bay), dir)
  for (const bay of INN.corridor.bays) {
    if (
      bay > INN.loft.dresser.from &&
      run.hero.x < INN.loft.dresser.from * TILE
    ) {
      walk(driver, INN.loft.dresser.from - 3)
      assert.ok(
        jumpTo(driver, INN.loft.dresser.from + 0.5, INN.loft.dresser.top),
      )
      assert.ok(
        jumpTo(driver, INN.loft.wardrobe.from + 0.5, INN.loft.wardrobe.top),
      )
      walk(driver, INN.loft.wardrobe.to + 3)
    }
    crossBay(bay, 1)
  }
  door(driver, corridor, corridorWay)
  assert.equal(roomOf(run), dining)
  pull(driver, roomLatch(dining, diningRoom.col + (diningRoom.entry ?? 12)))
  const diningWay = run.innVaneNow(dining)!
  assert.equal(diningWay, 'left')
  walk(driver, INN.dining.checkpoint - 2)
  assert.ok(run.checkpoints[0]?.reached)
  for (const bay of INN.dining.bays) {
    if (bay < stairwell.from && run.hero.x > stairwell.to * TILE)
      cross(stairwell.from, stairwell.to, stairwell.latch, -1)
    crossBay(bay, -1)
  }
  door(driver, dining, diningWay)
  assert.equal(roomOf(run), pantry)
  readAndGo(pantry, roomLatch(pantry, rooms[pantry]!.col + 12))
  assert.equal(roomOf(run), relay)
  climbToLedge(driver, true)
  assert.equal(run.innVaneNow(relay), 'right')
  glide(driver, 1)
  assert.ok(run.hero.x >= landing.from * TILE, 'across the four rooms')
  door(driver, relay, 'right')
}
