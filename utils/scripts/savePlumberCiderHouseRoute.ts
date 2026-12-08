// Real-input drivers for GEN2-WORLDS.md 3-h Hollow Cider House. Every step
// is a button frame through run.update(); the drivers only read what the
// screen shows (where the chipped cup is heading and which door is lit).
import assert from 'node:assert/strict'
import {
  CIDER_ATTIC,
  CIDER_GALLERIES,
  HOLLOW_CIDER_HOUSE,
  HUSH_FLOOR_ROW,
  TILE,
  hushDoorOffset,
  hushRoomWidth,
} from '../arcade/games/savePlumberLevels'
import { HERO_TALL, type PlumberRun } from '../arcade/games/savePlumberPreview'
import { emptyInput, type ArcadeButton } from '../arcade/types'

export const CIDER_ROOM_LIST = HOLLOW_CIDER_HOUSE.mazeRooms!
export const CIDER_TEST_ROOMS = CIDER_ROOM_LIST.flatMap((room, index) =>
  room.chase ? [index] : [],
)

/** The maze room she stands in, or -1 (the attic still). */
export function ciderRoomOf(run: PlumberRun): number {
  return CIDER_ROOM_LIST.findIndex(
    (room) =>
      run.hero.x >= room.col * TILE &&
      run.hero.x < (room.col + hushRoomWidth(room)) * TILE,
  )
}

export function ciderEntryX(index: number) {
  const room = CIDER_ROOM_LIST[index]!
  return (room.col + (room.entry ?? 12)) * TILE + TILE / 2
}

export function ciderDoorCol(index: number, side: 'left' | 'right') {
  const room = CIDER_ROOM_LIST[index]!
  return room.col + hushDoorOffset(room, side)
}

const feet = (run: PlumberRun) => Math.round(run.hero.y + HERO_TALL)

export type CiderRouteStats = {
  frames: number
  jumps: number
  galleryTicks: number
  chaseDoors: number
  /** Ticks she spent at each Test door between the guide and the decoy. */
  chaseMargins: number[]
  followedCup: number
}

/** A real-input pilot for one run of the house; `observe` runs after each frame. */
export function ciderPilot(run: PlumberRun, observe: () => void = () => {}) {
  const stats: CiderRouteStats = {
    frames: 0,
    jumps: 0,
    galleryTicks: 0,
    chaseDoors: 0,
    chaseMargins: [],
    followedCup: 0,
  }
  function frame(held: ArcadeButton[] = [], pressed: ArcadeButton[] = []) {
    const input = emptyInput()
    for (const key of [...held, ...pressed]) input.held[key] = true
    for (const key of pressed) input.pressed[key] = true
    run.update(input)
    stats.frames++
    observe()
  }
  function rest(ticks = 1) {
    for (let i = 0; i < ticks && run.mode === 'play'; i++) frame()
  }

  /** Walk to a tile column, jumping every barrel stack and mash vat on the way. */
  function walk(col: number) {
    const x = (col + 0.5) * TILE
    const direction = x > run.hero.x ? 1 : -1
    const index = ciderRoomOf(run)
    const gallery = CIDER_GALLERIES.find(
      (each) => each === CIDER_ROOM_LIST[index],
    )
    const obstacles = gallery
      ? [
          ...gallery.barrels.map(([at]) => (gallery.col + at + 0.5) * TILE),
          ...(gallery.vats ?? []).map(
            ([from, width]) =>
              (gallery.col + (direction > 0 ? from : from + width - 1) + 0.5) *
              TILE,
          ),
        ]
      : []
    let hold = 0
    for (let i = 0; i < 12000 && run.mode === 'play'; i++) {
      const error = x - run.hero.x - run.hero.vx * 4
      if (Math.abs(error) < 2 && run.ground) break
      const held: ArcadeButton[] = []
      if (error > 3) held.push('right')
      if (error < -3) held.push('left')
      const approach = obstacles.some((obstacle) => {
        const distance = (obstacle - run.hero.x) * direction
        return distance >= 0 && distance < 42
      })
      const jump = hold === 0 && run.ground && approach
      if (jump) {
        hold = 24
        stats.jumps++
      }
      if (hold > 0) {
        held.push('a')
        hold--
      }
      frame(held, jump ? ['a'] : [])
    }
    rest(4)
    assert.equal(run.mode, 'play', 'walking to tile ' + col)
    assert.ok(Math.abs(run.hero.x - x) < 8, 'reaches tile ' + col)
    assert.ok(run.ground)
  }

  /** Wait (standing) until `done`, up to `limit` ticks; returns ticks waited. */
  function waitFor(done: () => boolean, limit: number) {
    let waited = 0
    while (!done() && waited < limit && run.mode === 'play') {
      frame()
      waited++
    }
    return waited
  }

  function down() {
    frame([], ['down'])
  }

  /**
   * Follow the chipped cup out of room `index`: take the lit door if it is
   * still lit when she gets there, otherwise the door the cup goes through.
   * In a sealed room she walks to the cup's door and dives in the moment it
   * passes, before the decoy can scramble it.
   */
  function leaveRoom(index: number) {
    const room = CIDER_ROOM_LIST[index]!
    const started = stats.frames
    let side: 'left' | 'right' =
      (room.sealed ? run.ciderCue(index).next : run.ciderLive(index)) ??
      run.hushDripNow(index)
    walk(ciderDoorCol(index, side))
    if (!room.sealed && run.ciderLive(index) !== side) {
      waitFor(() => run.ciderLive(index) !== null, 600)
      side = run.ciderLive(index)!
      walk(ciderDoorCol(index, side))
    }
    if (room.sealed) {
      waitFor(() => run.ciderLive(index) === side, 2000)
      stats.followedCup++
    }
    assert.equal(run.ciderLive(index), side, room.name + ': the cup lit it')
    const doorCol = ciderDoorCol(index, side)
    down()
    if (room.chase) {
      stats.chaseDoors++
      const lag = waitFor(
        () => run.ciderDoor(index, side) !== index + 1,
        CIDER_ROOM_LIST.length * 100,
      )
      stats.chaseMargins.push(lag)
    }
    if (room.sealed && !room.chase) stats.galleryTicks += stats.frames - started
    if (index + 1 < CIDER_ROOM_LIST.length) {
      assert.equal(run.mode, 'play')
      assert.equal(
        run.hero.x,
        ciderEntryX(index + 1),
        `${room.name} door (col ${doorCol}) leads to ${CIDER_ROOM_LIST[index + 1]!.name}`,
      )
    }
  }

  /** Climb the attic still for its Gear, then drop off the ledge's far end. */
  function climbForGear() {
    const ledge = CIDER_ATTIC.ledge
    hop('right', CIDER_ATTIC.vat.from - 2)
    walk(CIDER_ATTIC.ladder)
    for (let i = 0; i < 120 && feet(run) > ledge.row * TILE; i++) frame(['up'])
    rest(6)
    assert.equal(feet(run), ledge.row * TILE, 'up the still ladder')
    walk(CIDER_ATTIC.gear.col)
    walk(ledge.to + 2)
    assert.equal(feet(run), HUSH_FLOOR_ROW * TILE, 'down off the ledge')
  }

  /** Walk to `from`, then a full jump toward `side` over the mash vat. */
  function hop(side: 'left' | 'right', from: number) {
    walk(from)
    frame([side, 'a'], ['a'])
    stats.jumps++
    for (let i = 0; i < 24; i++) frame([side, 'a'])
    for (let i = 0; i < 80 && !run.ground; i++) frame([side])
    rest(8)
    assert.equal(run.mode, 'play', 'cleared the mash vat')
  }

  /** Follow the guide's one detour down the hatch, take the Gear, come back. */
  function followDetour() {
    const index = CIDER_ATTIC.room
    assert.equal(ciderRoomOf(run), index)
    const chipped = run.ciderHaunts!.chipped
    assert.equal(chipped.goal, 'hatch', 'the guide detours to the hatch')
    walk(CIDER_ATTIC.hatch)
    const waited = waitFor(() => run.ciderHatchOpen, 200)
    assert.ok(run.ciderHatchOpen, 'the guide opened the hatch')
    down()
    rest(2)
    assert.equal(run.hero.x, (CIDER_ATTIC.pipe + 0.5) * TILE, 'up in the attic')
    climbForGear()
    hop('left', CIDER_ATTIC.vat.to + 2)
    walk(CIDER_ATTIC.pipe)
    down()
    rest(2)
    assert.equal(run.hero.x, (CIDER_ATTIC.hatch + 0.5) * TILE, 'back down')
    return waited
  }

  /** From her current room, follow the cup to the normal exit. */
  function toExit(gear = false) {
    for (
      let index = ciderRoomOf(run);
      index >= 0 && index < CIDER_ROOM_LIST.length;
      index++
    ) {
      assert.equal(ciderRoomOf(run), index)
      if (gear && index === CIDER_ATTIC.room && !run.ciderDetourDone)
        followDetour()
      leaveRoom(index)
      if (run.mode !== 'play') break
    }
  }

  return {
    stats,
    frame,
    rest,
    walk,
    waitFor,
    down,
    hop,
    leaveRoom,
    climbForGear,
    followDetour,
    toExit,
  }
}
