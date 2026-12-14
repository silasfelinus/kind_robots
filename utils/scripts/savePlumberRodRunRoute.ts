// Real-input driver for Save the Plumber 5-4 Lightning Rod Run in the
// connected World 5 replay (conductor save-the-plumber t-064): the same
// controllers verifyCabinetSavePlumberLightningRod.test.ts plays its
// connected clear with. She climbs both storm towers storey by storey,
// passing each humming rod between strikes, visits the coil room, crosses the
// gallery in the Ballast Boots, runs the four-rod Test and takes the Gear on
// the top rod. Nothing teleports, injects a clear or edits inventory.
import assert from 'node:assert/strict'
import {
  LIGHTNING_ROD_RUN,
  ROD_RUN,
  ROD_STOREY,
  ROD_STOREYS,
  TILE,
  rodClimbSpan,
} from '../arcade/games/savePlumberLevels'
import {
  type PlumberRun,
  ROD_BOLT,
  ROD_PULL,
  ROD_REACH,
  lightningRodPhase,
  type LightningRod,
} from '../arcade/games/savePlumberPreview'
import type { ArcadeButton } from '../arcade/types'
import { feetRow, frame } from './savePlumberCanopiesRoute'

const modeOf = (run: PlumberRun): string => run.mode
const [LOWER, UPPER] = ROD_RUN.towers
const rods = LIGHTNING_ROD_RUN.lightningRods!
const { summit, gearPerch, landing, coil, perches } = ROD_RUN
const rodAt = (col: number, row: number) =>
  rods.find((rod) => rod.col === col && rod.row === row)!
const testRods = perches.map((perch) => rodAt(perch.col, perch.row))
const gearRod = rodAt(gearPerch.col, gearPerch.row)
const coilRods = coil.rods.map((col) => rodAt(col, coil.floor))
type Step = (held?: ArcadeButton[], pressed?: ArcadeButton[]) => void

/** Walk (no jump) to x = `col` tiles, then settle. */
function walk(run: PlumberRun, go: Step, col: number) {
  const x = col * TILE
  for (let i = 0; i < 900 && Math.abs(run.hero.x - x) > 2; i++) {
    if (modeOf(run) !== 'play') return
    go([run.hero.x < x ? 'right' : 'left'])
  }
  for (let i = 0; i < 6 && modeOf(run) === 'play'; i++) go()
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
  for (let i = 0; i < 160; i++) {
    if (modeOf(run) !== 'play') return false
    const held: ArcadeButton[] = ['a']
    const error = x - run.hero.x - run.hero.vx * 5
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

/** Pixels from the rod at which a strike reaches her, as she is dressed now. */
const reachOf = (run: PlumberRun) =>
  run.power === 'ballast' ? ROD_PULL : ROD_REACH
/** Ticks until `rod` next strikes (0 while it is striking). */
const toStrike = (run: PlumberRun, rod: LightningRod) => {
  const at = lightningRodPhase(rod, run.tick)
  return Math.max(0, rod.period - ROD_BOLT - at)
}

/**
 * Pass a rod on her storey the way a player reads it: stop short of its
 * reach, and go only when the hum is not about to break into a strike
 * before she is clear; otherwise wait for the strike to pass.
 */
function passRod(run: PlumberRun, go: Step, rod: LightningRod, dir: 1 | -1) {
  const x = (rod.col + 0.5) * TILE
  const reach = reachOf(run)
  const stop = x - dir * (reach + 2 * TILE)
  if ((run.hero.x - stop) * dir < 0) walk(run, go, stop / TILE)
  assert.ok(Math.abs(run.hero.x - x) >= reach, 'she waits out of reach')
  const need = (2 * reach + 3 * TILE) / 2.85 + 12
  for (let i = 0; i < 400 && toStrike(run, rod) < need; i++) go()
  walk(run, go, (x + dir * (reach + 8)) / TILE)
}

/** Climb one storey: pass its rod, then hop up through the next floor's girder. */
function climbStorey(
  run: PlumberRun,
  go: Step,
  tower: (typeof ROD_RUN.towers)[number],
  k: number,
) {
  const floor = tower.ground - ROD_STOREY * k
  assert.equal(feetRow(run), floor, `on storey ${k}`)
  const dir = k % 2 === 0 ? 1 : -1
  const storeyRods = rods
    .filter((r) => r.row === floor && r.col > tower.west && r.col < tower.east)
    .sort((a, b) => (a.col - b.col) * dir)
  for (const rod of storeyRods) passRod(run, go, rod, dir)
  const span = rodClimbSpan(tower, k + 1)
  const centre = (span.from + span.to + 1) / 2
  walk(run, go, centre)
  assert.ok(
    jumpTo(run, go, centre, floor - ROD_STOREY),
    `up through the girder to storey ${k + 1}`,
  )
}

/** The whole of one tower, from its ground storey to its top floor. */
function climbTower(
  run: PlumberRun,
  go: Step,
  tower: (typeof ROD_RUN.towers)[number],
) {
  for (let k = 0; k < ROD_STOREYS; k++) climbStorey(run, go, tower, k)
}

/**
 * A running leap from x = `launch` tiles to land at x = `col` on `row`;
 * true once she stands there.
 */
function leap(
  run: PlumberRun,
  go: Step,
  launch: number,
  col: number,
  row: number,
) {
  for (let i = 0; i < 200 && run.hero.x < launch * TILE - 2; i++)
    go(['right', 'b'])
  const x = col * TILE
  for (let i = 0; i < 160; i++) {
    if (modeOf(run) !== 'play') return false
    const held: ArcadeButton[] = ['a']
    const error = x - run.hero.x - run.hero.vx * 6
    if (error > 3) held.push('right', 'b')
    if (error < -3) held.push('left')
    go(held, i === 0 ? ['a'] : [])
    if (i > 2 && run.ground) {
      for (let k = 0; k < 4 && modeOf(run) === 'play'; k++) go()
      return run.ground && feetRow(run) === row
    }
  }
  return false
}

/** Stand on a pipe door and press Down. */
function useDoor(run: PlumberRun, go: Step, col: number) {
  walk(run, go, col + 0.5)
  go([], ['down'])
  for (let i = 0; i < 6; i++) go()
}

/**
 * The coil room off the transformer landing: down the pipe door, past both
 * coils between strikes to the water heart, and back out the same way.
 */
function coilRoom(run: PlumberRun, go: Step) {
  useDoor(run, go, landing.door)
  assert.equal(feetRow(run), coil.floor, 'down in the coil room')
  assert.ok(run.activePipeRoom, 'the camera keeps to the coil room')
  const [near, far] = coilRods
  assert.ok(near && far, 'two humming rods in the coil room')
  passRod(run, go, near, 1)
  passRod(run, go, far, 1)
  walk(run, go, coil.heart + 0.5)
  const heart = run.pickups.find(
    (p) => p.kind === 'heart' && Math.abs(p.x - (coil.heart + 0.5) * TILE) < 4,
  )
  assert.ok(heart?.taken, 'the water heart at the far end of the coil room')
  passRod(run, go, far, -1)
  passRod(run, go, near, -1)
  useDoor(run, go, coil.exit)
  assert.equal(feetRow(run), landing.row, 'back up on the transformer landing')
  assert.equal(run.activePipeRoom, undefined)
}

/** Ballast Boots, then girder to girder over the drop to the upper tower. */
function crossGallery(run: PlumberRun, go: Step) {
  walk(run, go, landing.boots + 0.5)
  assert.equal(run.power, 'ballast', 'she pulls on the Ballast Boots')
  walk(run, go, landing.boots - 1.5)
  let launch = landing.to + 0.6
  for (const girder of ROD_RUN.girders) {
    const rod = rods.find(
      (r) =>
        r.row === landing.row && r.col >= girder.from && r.col <= girder.to,
    )
    if (rod) for (let i = 0; i < 400 && toStrike(run, rod) < 110; i++) go()
    assert.ok(
      leap(run, go, launch, girder.from + 1.5, landing.row),
      `onto the girder at column ${girder.from}`,
    )
    launch = girder.to + 0.6
    if (girder.to - girder.from > 4) break
    walk(run, go, girder.to - 1.5)
  }
  walk(run, go, UPPER.west + 2.5)
  assert.equal(feetRow(run), UPPER.ground, 'inside the upper tower')
}

/** The Test: hop perch to perch up the four rods as each strike passes. */
function runTest(run: PlumberRun, go: Step) {
  assert.equal(feetRow(run), ROD_RUN.roof, 'up on the roof')
  passRod(run, go, rodAt(142, ROD_RUN.roof), 1)
  walk(run, go, perches[0]!.col - 3.5)
  for (const [i, perch] of perches.entries()) {
    const rod = testRods[i]!
    for (let t = 0; t < 400 && toStrike(run, rod) < 100; t++) go()
    assert.ok(
      jumpTo(run, go, perch.col + 0.5, perch.row, true),
      `up onto Test perch ${i + 1}`,
    )
  }
  assert.ok(
    jumpTo(run, go, summit.from + 1.5, summit.row, true),
    'up onto the summit',
  )
}

/** The Gear: one jump up the top rod in the gap between two strikes. */
function grabGear(run: PlumberRun, go: Step) {
  walk(run, go, gearPerch.col + 0.5)
  for (let t = 0; t < 400 && toStrike(run, gearRod) < 80; t++) go()
  jumpTo(run, go, gearPerch.col + 0.5, gearPerch.row)
  assert.ok(run.gear?.taken, 'the Gear at the tip of the top rod')
  walk(run, go, gearPerch.col + 2.6)
  for (let t = 0; t < 60 && !run.ground; t++) go()
  assert.equal(feetRow(run), summit.row, 'back down on the summit')
}

function finish(run: PlumberRun, go: Step) {
  for (let i = 0; i < 600 && modeOf(run) === 'play'; i++) go(['right'])
}

/** 5-4 Lightning Rod Run from the map: both towers, coil room, Test, Gear. */
export function driveLightningRodRun(run: PlumberRun) {
  const go: Step = (held, pressed) => frame(run, held, pressed)
  climbTower(run, go, LOWER)
  walk(run, go, landing.checkpoint + 0.5)
  assert.ok(
    run.checkpoints.some((c) => c.reached),
    'the mid checkpoint',
  )
  coilRoom(run, go)
  crossGallery(run, go)
  climbTower(run, go, UPPER)
  runTest(run, go)
  grabGear(run, go)
  finish(run, go)
}
