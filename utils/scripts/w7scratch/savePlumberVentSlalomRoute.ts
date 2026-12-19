// Real-input route through Kelpglass Shallows' vent channel (the 2-2 Test),
// shared by the Kelpglass course check and the vent slalom check. It only
// holds buttons: wait pinned by the current until a vent will stay corked,
// pass low under its trailing stalk, climb over the next rising stalk.
import assert from 'node:assert/strict'
import {
  HERO_TALL,
  type PlumberRun,
} from '../../arcade/games/savePlumberPreview'
import {
  KELP_REEF_PASSAGES,
  KELP_VENTS,
  TILE,
} from '../../arcade/games/savePlumberLevels'
import { emptyInput, type ArcadeButton } from '../../arcade/types'

type Point = [col: number, row: number]
const V = KELP_VENTS

export const heroCol = (run: PlumberRun) => run.hero.x / TILE
export const heroMid = (run: PlumberRun) => (run.hero.y + HERO_TALL / 2) / TILE

/** Hold the d-pad toward a tile-space point until her body center is there. */
export function swimTo(
  run: PlumberRun,
  [c, r]: Point,
  label: string,
  max = 900,
) {
  const tx = c * TILE
  const ty = r * TILE
  const deaths = run.deaths
  for (let tick = 0; tick < max; tick++) {
    const cx = run.hero.x
    const cy = run.hero.y + HERO_TALL / 2
    if (Math.abs(cx - tx) <= 6 && Math.abs(cy - ty) <= 8) return tick
    const input = emptyInput()
    const held: ArcadeButton[] = []
    if (cx < tx - 3) held.push('right')
    if (cx > tx + 3) held.push('left')
    if (cy > ty + 4) held.push('up')
    if (cy < ty - 4) held.push('down')
    for (const key of held) input.held[key] = true
    if (input.held.up && run.ground) input.pressed.up = true
    run.update(input)
    assert.equal(run.mode, 'play', `${label}: still playing`)
    assert.equal(run.deaths, deaths, `${label}: no deaths`)
  }
  assert.fail(
    `${label}: never reached ${c},${r} (at ${heroCol(run).toFixed(1)},${heroMid(run).toFixed(1)})`,
  )
}

/** Hold `keys` for `ticks` ticks. */
export function holdFor(run: PlumberRun, keys: ArcadeButton[], ticks: number) {
  for (let i = 0; i < ticks; i++) {
    const input = emptyInput()
    for (const key of keys) input.held[key] = true
    run.update(input)
  }
}

export const ventAtCol = (run: PlumberRun, c: number) =>
  run.vents.find((v) => Math.floor(v.x / TILE) === c)!

/** Sink to the seabed, pinned against the wall west of vent `c` by the current. */
export function settleBefore(run: PlumberRun, c: number) {
  holdFor(run, ['down'], 120)
  assert.ok(heroCol(run) < c - 2, `waits west of vent ${c}`)
}

/** Wait (pinned) until vent `c` stays corked long enough for a pass. */
export function waitForCork(run: PlumberRun, c: number, window = 90) {
  const vent = ventAtCol(run, c)
  for (let i = 0; i < 400; i++) {
    let cool = true
    for (let k = 0; k <= window; k++)
      if (run.ventActiveAt(vent, run.tick + k) === 2) cool = false
    if (cool) return i
    holdFor(run, ['down'], 1)
  }
  assert.fail(`vent ${c} never corked long enough`)
}

/** Pass low under trailing stalk `c` and over the next rising stalk. */
export function passVent(run: PlumberRun, c: number, label: string) {
  swimTo(run, [c - 1.5, 18.5], `${label}: down to the lane`, 300)
  swimTo(run, [c + 3.5, 18.2], `${label}: under the stalk`, 300)
  const next = V.rising.find((r) => r > c)
  if (next !== undefined)
    swimTo(run, [next + 2.5, 12.4], `${label}: over the rising stalk`, 300)
}

/** From the surface by the reef shelf, climb onto it and walk its length. */
export function climbShelf(run: PlumberRun) {
  for (
    let i = 0;
    i < 200 && !(run.ground && heroCol(run) > V.shelf.from);
    i++
  ) {
    const input = emptyInput()
    input.held.right = true
    input.held.a = true
    run.update(input)
  }
  assert.ok(run.ground, 'stands on the reef shelf')
  swimTo(run, [V.shelf.oilskin + 0.5, 8.4], 'along the shelf', 300)
  const shelf = run.checkpoints.find(
    (cp) => Math.floor(cp.x / TILE) === V.shelf.checkpoint,
  )
  assert.ok(shelf?.reached, 'the shelf checkpoint is reached')
}

/** From the reef shelf, run the whole vent slalom and clear at the goal. */
export function slalomToGoal(run: PlumberRun) {
  swimTo(run, [V.from + 3, 12], 'dive into the vent channel', 300)
  for (const c of V.trailing) {
    settleBefore(run, c)
    waitForCork(run, c)
    passVent(run, c, `vent ${c}`)
  }
  // Real inputs traverse each reef gate at its open height, entering and
  // leaving the lane before changing depth for the next obstruction.
  for (const passage of KELP_REEF_PASSAGES) {
    for (const gate of passage.gates) {
      const row = gate.top === 9 ? 18.6 : 11.2
      swimTo(run, [gate.col - 3, row], 'reef approach', 900)
      swimTo(run, [gate.col + 4, row], 'reef gate', 900)
    }
  }
  swimTo(run, [V.shore - 1.5, 9.4], 'surface at the far shore', 900)
  for (let i = 0; i < 600 && run.mode === 'play'; i++) {
    const input = emptyInput()
    input.held.right = true
    input.held.a = true
    run.update(input)
  }
}

/** Drive Kelpglass from its normal spawn; reusable on the campaign save. */
export function driveKelpglassMainRoute(run: PlumberRun) {
  const mainRoute: Point[] = [
    [8.5, 8.4],
    [15, 12],
    [20.5, 10.6],
    [24.5, 18.6],
    [28.5, 11],
    [32.5, 18.6],
    [36.5, 10.6],
    [42, 17.5],
    [60, 17.5],
    [62, 20],
    [66.9, 20],
    [66.9, 16.5],
    [71.5, 17.4],
    [66.9, 17.4],
    [66.9, 20],
    [78, 20],
    [80, 11],
    [92, 11],
    [93.5, 15.5],
    [114.5, 15.5],
    [118.5, 17.6],
    [122.5, 11.6],
    [170.5, 11.2],
    [178.5, 18],
    [182.5, 9.4],
  ]
  for (const point of mainRoute) swimTo(run, point, 'clean main road', 1200)
  assert.ok(
    run.checkpoints.find((cp) => Math.floor(cp.x / TILE) === 71)?.reached,
    'clean route air-bell checkpoint',
  )
  climbShelf(run)
  slalomToGoal(run)
}
