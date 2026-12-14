// Real-input driver for Save the Plumber 5-1 Ropeway Home in the connected
// World 5 replay (conductor save-the-plumber t-064). The same small
// controllers verifyCabinetSavePlumberRopeway.test.ts plays its connected
// clear with: the predictive pilot walks the Gen-1 street, then she boards
// and rides every cable car up the cliff, guarding against the umbrella-mite
// rain, to the summit goal. Nothing teleports or injects a clear.
import assert from 'node:assert/strict'
import { ROPEWAY, TILE } from '../arcade/games/savePlumberLevels'
import { HERO_TALL, type PlumberRun } from '../arcade/games/savePlumberPreview'
import type { ArcadeButton, InputFrame } from '../arcade/types'
import { feetRow, frame } from './savePlumberCanopiesRoute'

const cars = (run: PlumberRun) =>
  run.platforms.filter((p) => p.kind === 'cable')

type Step = (held?: ArcadeButton[], pressed?: ArcadeButton[]) => void
const facing = (run: PlumberRun) =>
  (run as unknown as { facing: 1 | -1 }).facing

/**
 * A player's answer to the umbrella-mite rain. Each mite floats down at a
 * steady 1.1 px a tick, drifting sideways 0.7 px a tick; she reads where it
 * will be when it reaches her height, keeps clear of that spot within
 * `left`..`right` (pixels, so she never steps off a car or a perch), faces
 * it, and swings the wrench once it is in reach in front of her. `carry` is
 * the per-tick drift of whatever she stands on.
 */
function defend(
  run: PlumberRun,
  left: number,
  right: number,
  carry = 0,
): { held: ArcadeButton[]; pressed: ArcadeButton[] } | null {
  const hero = run.hero
  let worst: {
    foe: (typeof run.foes)[number]
    ticks: number
    at: number
  } | null = null
  for (const foe of run.foes) {
    if (foe.kind !== 'umbrella-mite' || foe.state === 'gone' || foe.fade)
      continue
    const dy = foe.y - hero.y
    if (dy > 40 || dy < -140) continue
    const ticks = Math.max(0, (6 - dy) / 1.1)
    const airborne = foe.vy !== 0 || dy < 0
    const at = foe.x + (airborne ? foe.dir * 0.7 : foe.dir * 0.7) * ticks
    const rel = at - (hero.x + carry * ticks)
    if (Math.abs(rel) > 60) continue
    if (!worst || ticks < worst.ticks) worst = { foe, ticks, at: rel }
  }
  if (!worst) return null
  const { foe } = worst
  const dx = foe.x - hero.x
  const dy = foe.y - hero.y
  const side: ArcadeButton = dx > 0 ? 'right' : 'left'
  if (dy >= 4 && dy <= 40 && Math.abs(dx) >= 14 && Math.abs(dx) <= 46) {
    if (Math.sign(dx) !== facing(run)) return { held: [side], pressed: [] }
    return { held: [], pressed: ['x'] }
  }
  // Stand about 26 px from where it will come down, on the roomier side.
  const impact = hero.x + worst.at
  const west = impact - 26
  const east = impact + 26
  const fitsWest = west >= left
  const fitsEast = east <= right
  let goal: number
  if (fitsWest && fitsEast)
    goal = Math.abs(west - hero.x) < Math.abs(east - hero.x) ? west : east
  else if (fitsWest) goal = west
  else if (fitsEast) goal = east
  else goal = impact - left > right - impact ? left : right
  // Steer by where she will coast to, so she stops short of an edge.
  const coast = hero.x + (hero.vx - carry) * 6
  if (goal > coast + 2 && coast < right) return { held: ['right'], pressed: [] }
  if (goal < coast - 2 && coast > left) return { held: ['left'], pressed: [] }
  if (Math.sign(dx) !== facing(run) && Math.abs(dx) > 4)
    return { held: [], pressed: [] }
  return null
}

/** Whether she stands on `car`, allowing for a descending car's bob. */
function aboard(run: PlumberRun, car: (typeof run.platforms)[number]) {
  if (run.riding === car) return true
  return (
    Math.abs(run.hero.y + HERO_TALL - car.y) <= 3 &&
    run.hero.x >= car.x &&
    run.hero.x <= car.x + car.w
  )
}

/**
 * Wait at the dock until car `index` rests there, then walk onto its roof,
 * guarding against the rain as she waits on the porch, perch or station
 * between `left` and `right` (tiles).
 */
function board(
  run: PlumberRun,
  index: number,
  step: Step = (held, pressed) => frame(run, held, pressed),
  area?: { from: number; to: number },
) {
  const car = cars(run)[index]!
  const lane = car.cable!
  const left = ((area?.from ?? 0) + 0.4) * TILE
  const right = ((area?.to ?? 1e4) + 0.6) * TILE
  let docked = false
  for (let i = 0; i < 1400 && run.mode === 'play'; i++) {
    const guard = defend(run, left, right)
    step(guard?.held, guard?.pressed)
    if (
      Math.abs(car.x - lane.fromX) < 0.5 &&
      Math.abs(car.y - lane.fromY) < 0.5
    ) {
      const before = (
        run as unknown as { platformAt: PlumberRun['platformAt'] }
      ).platformAt(car, run.tick - 6)
      if (
        Math.abs(before.x - lane.fromX) < 0.5 &&
        Math.abs(before.y - lane.fromY) < 0.5
      )
        continue
      docked = true
      break
    }
  }
  assert.ok(docked, `car ${index + 1} reaches its dock`)
  for (let i = 0; i < 80 && Math.abs(run.hero.x - (car.x + car.w / 2)) > 3; i++)
    step([run.hero.x < car.x + car.w / 2 ? 'right' : 'left'])
  for (let i = 0; i < 4; i++) step()
  assert.ok(aboard(run, car), `she stands on car ${index + 1}`)
}

/** Ride car `index` to its far dock, guarding against the rain on the roof. */
function ride(
  run: PlumberRun,
  index: number,
  step: Step = (held, pressed) => frame(run, held, pressed),
) {
  const car = cars(run)[index]!
  const lane = car.cable!
  for (let i = 0; i < 700 && run.mode === 'play'; i++) {
    let held: ArcadeButton[] = []
    let pressed: ArcadeButton[] = []
    const guard =
      aboard(run, car) && defend(run, car.x + 4, car.x + car.w - 4, car.dx)
    if (guard) ({ held, pressed } = guard)
    else if (aboard(run, car)) {
      const centre = car.x + car.w / 2
      if (Math.abs(run.hero.x - centre) > 4)
        held = [run.hero.x < centre ? 'right' : 'left']
    }
    step(held, pressed)
    if (Math.abs(car.x - lane.toX) < 0.5 && Math.abs(car.y - lane.toY) < 0.5)
      break
  }
  for (let i = 0; i < 2; i++) step()
  assert.ok(aboard(run, car), `she stays aboard car ${index + 1}`)
  assert.equal(
    Math.round((run.hero.y + HERO_TALL) / TILE),
    Math.round(lane.toY / TILE),
  )
}

/** Play the Test gorge from the station: cars 3 to 7, then the summit. */
function crossGorge(
  run: PlumberRun,
  step?: (held?: ArcadeButton[], pressed?: ArcadeButton[]) => void,
) {
  const go = step ?? ((held, pressed) => frame(run, held, pressed))
  const walk = (col: number) => {
    const x = col * TILE
    for (let i = 0; i < 600 && Math.abs(run.hero.x - x) > 2; i++) {
      if (run.mode !== 'play') return
      const guard = defend(run, x - 2 * TILE, x + 2 * TILE)
      if (guard) go(guard.held, guard.pressed)
      else go([run.hero.x < x ? 'right' : 'left'])
    }
    for (let i = 0; i < 6 && run.mode === 'play'; i++) go()
  }
  walk(440)
  const areas = [
    { from: ROPEWAY.station.from, to: ROPEWAY.station.to },
    ...ROPEWAY.perches.map(({ from, to }) => ({ from, to })),
  ]
  for (let index = 2; index < 7; index++) {
    board(run, index, go, areas[index - 2])
    ride(run, index, go)
    if (index < 6) {
      const perch = ROPEWAY.perches[index - 2]!
      walk(perch.from + 2.5)
      assert.equal(feetRow(run), perch.row, `on perch ${index - 1}`)
    }
  }
  assert.equal(feetRow(run), ROPEWAY.summit.row)
  for (let i = 0; i < 400 && run.mode === 'play'; i++)
    go([run.hero.x > (ROPEWAY.summit.goal + 0.5) * TILE ? 'left' : 'right'])
}

/** 5-1 Ropeway Home from the map: street, both lower cars, the gorge. */
export function driveRopewayHome(run: PlumberRun) {
  const pilot = run as unknown as { pilotInput(): InputFrame }
  for (let i = 0; i < 60 * 200; i++) {
    if (run.mode !== 'play' || run.hero.x >= 366 * TILE) break
    run.update(pilot.pilotInput())
  }
  assert.equal(run.mode, 'play')
  const step: Step = (held = [], pressed = []) => frame(run, held, pressed)
  const walk = (col: number) => {
    const x = col * TILE
    for (let i = 0; i < 600 && Math.abs(run.hero.x - x) > 2; i++)
      step([run.hero.x < x ? 'right' : 'left'])
    for (let i = 0; i < 6; i++) step()
  }
  walk(368)
  board(run, 0, step)
  ride(run, 0, step)
  walk(402)
  board(run, 1, step)
  ride(run, 1, step)
  walk(ROPEWAY.station.checkpoint + 0.5)
  crossGorge(run, step)
}
