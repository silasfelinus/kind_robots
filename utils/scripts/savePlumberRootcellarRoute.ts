import {
  ROOTCELLAR,
  SOLID_WATER,
  TILE,
} from '../arcade/games/savePlumberLevels'
import {
  HERO_TALL,
  type PlumberRun,
  type Springfruit,
} from '../arcade/games/savePlumberPreview'
import { emptyInput, type ArcadeButton, type InputFrame } from '../arcade/types'

// Real-input drivers for 3-2 Rootcellar's cellars (GEN2-WORLDS.md 3-2). Every
// helper presses buttons only: the predictive pilot supplies traversal input
// (with X held back while she carries a lantern, so it never tosses it), and
// scripted button frames lift, set and toss, climb barrels and turn the tap.

const centre = (col: number) => col * TILE + TILE / 2
/** Down+X sets a carried item this far ahead of her, where the way is clear. */
const SET_AHEAD = 12

export function frame(
  run: PlumberRun,
  held: ArcadeButton[] = [],
  pressed: ArcadeButton[] = [],
) {
  const input = emptyInput()
  for (const key of [...held, ...pressed]) input.held[key] = true
  for (const key of pressed) input.pressed[key] = true
  run.update(input)
}

export function settle(run: PlumberRun, ticks = 6) {
  for (let i = 0; i < ticks && run.mode === 'play'; i++) frame(run)
}

/** Walk (never run) until she stands still at x, easing off to stop on it. */
export function standAt(run: PlumberRun, x: number, limit = 900) {
  for (let i = 0; i < limit && run.mode === 'play'; i++) {
    const dx = x - run.hero.x
    const vx = run.hero.vx
    if (Math.abs(dx) <= 1.5 && Math.abs(vx) < 0.3 && run.ground) break
    if (Math.abs(dx) > Math.max(1.5, Math.abs(vx) * 3.4) || vx * dx < 0)
      frame(run, [dx > 0 ? 'right' : 'left'])
    else frame(run)
  }
}

/** Walk until she stands on the column's centre. */
export function walkTo(run: PlumberRun, col: number, limit = 900) {
  standAt(run, centre(col), limit)
}

/** Face a direction on the spot (a single tap). */
export function face(run: PlumberRun, dir: 1 | -1) {
  if (run.facing !== dir) frame(run, [dir > 0 ? 'right' : 'left'])
  settle(run, 4)
}

/** A full-height jump, steering toward `toward`; returns her landing row. */
export function jump(run: PlumberRun, toward: ArcadeButton[] = []) {
  frame(run, toward, ['a'])
  for (let i = 0; i < 16; i++) frame(run, [...toward, 'a'])
  for (let i = 0; i < 90 && !run.ground && run.mode === 'play'; i++)
    frame(run, toward)
  settle(run, 2)
  return Math.round((run.hero.y + HERO_TALL) / TILE)
}

/** Feet row she stands on. */
export const feetRow = (run: PlumberRun) =>
  Math.round((run.hero.y + HERO_TALL) / TILE)

/** X with free hands lifts the fruit or lantern beside her. */
export function lift(run: PlumberRun) {
  for (let i = 0; i < 30 && run.cooldown; i++) frame(run)
  frame(run, [], ['x'])
  settle(run, 2)
  return run.heldFruit
}

/** Down+X sets what she carries at her feet. */
export function setDown(run: PlumberRun) {
  for (let i = 0; i < 30 && run.cooldown; i++) frame(run)
  frame(run, ['down'], ['x'])
  settle(run, 12)
}

/** Set what she carries on the centre of a column (she faces `dir`). */
export function setOn(run: PlumberRun, col: number, dir: 1 | -1 = 1) {
  standAt(run, centre(col) - dir * SET_AHEAD)
  face(run, dir)
  setDown(run)
}

/** The pilot's buttons, without X while she carries a lantern or fruit. */
export function carryInput(run: PlumberRun): InputFrame {
  const input = (run as unknown as { pilotInput(): InputFrame }).pilotInput()
  if (run.heldFruit) {
    input.pressed.x = false
    input.held.x = false
    input.held.down = false
    input.pressed.down = false
  }
  return input
}

/** Pilot (carrying what she holds) until `done` or the stage ends. */
export function pilotUntil(
  run: PlumberRun,
  done: () => boolean,
  limit = 20000,
) {
  for (let i = 0; i < limit && run.mode === 'play' && !done(); i++)
    run.update(carryInput(run))
}

const past = (run: PlumberRun, col: number) => () =>
  run.hero.x >= centre(col) && run.ground

/** The moss lantern that started at a home tile. */
export function lanternAt(run: PlumberRun, col: number): Springfruit {
  return run.fruits.find(
    (fruit) => fruit.lantern && fruit.homeX === centre(col),
  )!
}

/** The springfruit that started at a home tile. */
export function fruitAt(run: PlumberRun, col: number): Springfruit {
  return run.fruits.find(
    (fruit) => !fruit.lantern && fruit.homeX === centre(col),
  )!
}

/** Stand a tile short of a resting item, facing it, and lift it. */
export function liftFrom(run: PlumberRun, col: number, dir: 1 | -1 = 1) {
  walkTo(run, col - dir)
  face(run, dir)
  return lift(run)
}

/** Root Gate Walk: lift the walk's lantern and carry it to the run. */
export function carryWalkLantern(run: PlumberRun) {
  const { lantern } = ROOTCELLAR.walk
  pilotUntil(run, past(run, lantern.col - 4))
  return liftFrom(run, lantern.col)
}

/**
 * The shelf ferry (plate lock A): up the ledge to the shelf, where the carried
 * lantern parts the curtain; set it down so the curtain stays parted, fetch
 * the springfruit from the niche, carry it down to the plate, then climb back
 * for the lantern and carry it through the lifted sluice.
 */
export function ferryShelf(run: PlumberRun) {
  const { ledge, plateau, fruit, plate, curtain, sluice } = ROOTCELLAR.shelf
  const climb = () => {
    walkTo(run, ledge.from + 1)
    jump(run)
    walkTo(run, ledge.to)
    jump(run, ['right'])
  }
  pilotUntil(run, past(run, ledge.from - 3))
  climb()
  const onShelf = feetRow(run) === plateau.row
  const parted = !run.solidAt(curtain.col, curtain.bottom)
  setOn(run, curtain.col - 3)
  liftFrom(run, fruit.col)
  const carriedFruit = run.heldFruit
  walkTo(run, plateau.from)
  for (let i = 0; i < 60 && feetRow(run) !== 21; i++) frame(run, ['left'])
  settle(run, 4)
  setOn(run, plate.col)
  const lockOpen = run.plateLockOpen[0] === true
  climb()
  liftFrom(run, curtain.col - 3)
  const relit = run.heldFruit?.lantern === true
  walkTo(run, plateau.from)
  for (let i = 0; i < 60 && feetRow(run) !== 21; i++) frame(run, ['left'])
  settle(run, 4)
  pilotUntil(run, past(run, sluice.col + 2))
  return { onShelf, parted, carriedFruit, lockOpen, relit }
}

/**
 * Walk the barrel room to a column, hopping barrel stacks and walls on the
 * way and jumping the cider vat (unless the column is the vat's own lip).
 */
export function travelCellar(run: PlumberRun, col: number) {
  const { vat } = ROOTCELLAR.barrelRoom
  const x = centre(col)
  for (let i = 0; i < 2400 && run.mode === 'play'; i++) {
    if (Math.abs(run.hero.x - x) <= 2 && run.ground) break
    const dir: ArcadeButton = run.hero.x < x ? 'right' : 'left'
    const step = run.hero.x < x ? 1 : -1
    const aheadCol = Math.floor((run.hero.x + step * 13) / TILE)
    const feet = run.hero.y + HERO_TALL
    const bodyRow = Math.floor((feet - 4) / TILE)
    const wall =
      run.solidAt(aheadCol, bodyRow) !== 0 &&
      run.solidAt(aheadCol, bodyRow) !== SOLID_WATER
    const vatAhead =
      aheadCol >= vat.from - 1 && aheadCol <= vat.to + 1 && feetRow(run) >= 21
    if (run.ground && (wall || vatAhead) && Math.abs(run.hero.x - x) > 6) {
      jump(run, [dir])
      continue
    }
    if (Math.abs(run.hero.x - x) <= 2) frame(run)
    else frame(run, [dir])
  }
  settle(run, 4)
}

/**
 * The cider-barrel room (plate lock B): set the lantern by the full-height
 * curtain so it stays parted, then ferry each of the three springfruit to
 * its plate (two up on barrel stacks), and carry the lantern out through the
 * lifted sluice.
 */
export function ferryBarrels(run: PlumberRun) {
  const { curtain, fruits, plates, sluice } = ROOTCELLAR.barrelRoom
  const parked = curtain.col - 2
  const travel = (col: number) => travelCellar(run, col)
  pilotUntil(run, past(run, ROOTCELLAR.barrelRoom.from - 2))
  travel(parked - 1)
  setOn(run, parked)
  const parted = !run.solidAt(curtain.col, 20)
  const ferried: boolean[] = []
  fruits.forEach((fruit, i) => {
    const plate = plates[i]!
    travel(fruit.col)
    face(run, -1)
    lift(run)
    const carried = run.heldFruit !== null
    travel(plate.col - 1)
    setOn(run, plate.col)
    ferried.push(carried && run.heldFruit === null)
  })
  const lockOpen = run.plateLockOpen[1] === true
  travel(parked - 1)
  face(run, 1)
  lift(run)
  const relit = run.heldFruit?.lantern === true
  travel(sluice.col + 3)
  // Carried off east, its light leaves the curtain, which creeps shut.
  const closedBehind = run.solidAt(curtain.col, 20) !== 0
  return { parted, ferried, lockOpen, relit, closedBehind }
}

/** Pilot with the lantern from the barrel room to the Test's checkpoint. */
export function climbRootStair(run: PlumberRun) {
  pilotUntil(run, past(run, ROOTCELLAR.test.checkpoint.col))
}

/**
 * The Test: cross the crumbling roots with a lantern before the damp air
 * dims it. Returns the burn left on arrival at the far ledge.
 */
export function crossTest(run: PlumberRun) {
  const { ledge, curtain, flicker } = ROOTCELLAR.test
  let cracked = 0
  let lowest = 1
  pilotUntil(run, () => {
    cracked = Math.max(cracked, run.fragileIce.size)
    if (run.heldFruit)
      lowest = Math.min(lowest, run.lanternBurnLeft(run.heldFruit))
    return run.hero.x >= centre(ledge) && run.ground
  })
  const lantern = run.heldFruit
  const left = lantern ? run.lanternBurnLeft(lantern) : 0
  const parted = !run.solidAt(curtain.col, curtain.bottom)
  pilotUntil(run, past(run, flicker.to + 1))
  const relit = run.heldFruit ? run.lanternBurnLeft(run.heldFruit) === 1 : false
  return { left, lowest, parted, cracked, relit }
}

/**
 * The hare's Gear: with the walk's lantern parting the first curtain, she
 * walks the low root tunnel listening. Each thump she hears is logged with
 * her column and its loudness. Under the loudest spot, the dark roof's gap,
 * she jumps straight up into the pitch-black alcove, walks to the Gear and
 * drops back down through the gap.
 */
export function findHareGear(run: PlumberRun) {
  const { gear, walk } = ROOTCELLAR
  carryWalkLantern(run)
  const heard: { col: number; volume: number }[] = []
  let thumps = run.hareThumpsHeard
  const listen = () => {
    if (run.hareThumpsHeard === thumps) return
    thumps = run.hareThumpsHeard
    heard.push({ col: run.hero.x / TILE, volume: run.hareThumpVolume })
  }
  const gap = (walk.roofGap.from + walk.roofGap.to + 1) / 2
  for (let i = 0; i < 1200 && run.hero.x < gap * TILE; i++) {
    // Listening: a step, then a pause, along the tunnel.
    frame(run, i % 50 < 22 ? ['right'] : [])
    listen()
  }
  standAt(run, gap * TILE)
  for (let i = 0; i < 80; i++) {
    frame(run)
    listen()
  }
  const passed = run.hero.x > centre(walk.curtains[0]!.col)
  // Straight up through the gap, then sideways onto the alcove floor.
  const floor = walk.roofGap.row * TILE
  frame(run, [], ['a'])
  for (let i = 0; i < 70 && !run.ground; i++)
    frame(run, run.hero.y + HERO_TALL < floor - 2 ? ['a', 'right'] : ['a'])
  settle(run, 4)
  const climbed = feetRow(run)
  walkTo(run, gear.col)
  const taken = run.gear?.taken === true
  walkTo(run, walk.roofGap.to)
  for (let i = 0; i < 60 && feetRow(run) !== 21; i++) frame(run, ['left'])
  settle(run, 10)
  const back = feetRow(run)
  return { heard, passed, climbed, taken, back }
}

/** Real input from the stage start to the Test's checkpoint, lantern in hand. */
export function reachTestCheckpoint(run: PlumberRun) {
  carryWalkLantern(run)
  ferryShelf(run)
  ferryBarrels(run)
  climbRootStair(run)
}

/** Pilot (with the lantern) from the Roots Wake cavern to the goal valve. */
export function finishCourse(run: PlumberRun, limit = 6000) {
  for (let i = 0; i < limit && run.mode === 'play'; i++)
    run.update(carryInput(run))
}

/**
 * Roots Wake: from the cavern floor, turn the tap with the lantern held, then
 * climb the roots that grow in its light (right, right, left, right) to the
 * Pearl. Returns the rows she stood on and the root cells grown on the way.
 */
export function climbRootsWake(run: PlumberRun) {
  const { tap, roots, pearl } = ROOTCELLAR.wake
  walkTo(run, tap.col)
  frame(run, [], ['x'])
  const active = run.wildwaterActive
  const stood: number[] = []
  const grownAt: number[] = []
  const grown = () =>
    roots.reduce(
      (sum, root) =>
        sum +
        Array.from(
          { length: root.to - root.from + 1 },
          (_, i) => root.from + i,
        ).filter((col) => run.solidAt(col, root.row) !== 0).length,
      0,
    )
  const hop = (
    standCol: number,
    dir: 1 | -1,
    toward: ArcadeButton,
    land: number,
  ) => {
    walkTo(run, standCol)
    grownAt.push(grown())
    face(run, dir)
    frame(run, [toward], ['a'])
    for (let i = 0; i < 16; i++) frame(run, [toward, 'a'])
    const x = centre(land)
    for (let i = 0; i < 90 && !run.ground && run.mode === 'play'; i++) {
      const held: ArcadeButton[] = []
      if (Math.abs(run.hero.x - x) > 3)
        held.push(run.hero.x < x ? 'right' : 'left')
      frame(run, held)
    }
    settle(run, 4)
    stood.push(feetRow(run))
  }
  const [r1, r2, r3, r4] = roots
  hop(r1.from - 1, 1, 'right', r1.from + 1)
  hop(r1.to, 1, 'right', r2.from + 1)
  hop(r2.from, -1, 'left', r3.to - 1)
  hop(r3.to, 1, 'right', r4.from + 1)
  walkTo(run, pearl.col)
  settle(run, 4)
  return { active, stood, grownAt, pearl: run.pearls.has('3-2') }
}

/**
 * The whole expert main route from the stage's start: the spine on the pilot,
 * the Root Gate Walk and Crumbleroot Run with the walk's lantern, the shelf
 * ferry, the cider-barrel room, the root stair, the Test and the cavern to the
 * goal. Returns what each beat did.
 */
export function driveRootcellarMainRoute(run: PlumberRun) {
  const start = run.tick
  const walk = carryWalkLantern(run)
  const shelf = ferryShelf(run)
  const barrels = ferryBarrels(run)
  climbRootStair(run)
  const test = crossTest(run)
  finishCourse(run)
  return {
    walk: walk?.lantern === true,
    shelf,
    barrels,
    test,
    seconds: (run.tick - start) / 60,
  }
}
