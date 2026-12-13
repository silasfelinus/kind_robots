// Real-input regression for Save the Plumber 5-1 Ropeway Home (conductor
// save-the-plumber t-057, GEN2-WORLDS.md 5-1). The Gen-1 street spine ends at
// the foot of a cliff of hanging homes. Two cable cars carry her to the first
// porch and the cable station (mid checkpoint); both hanging homes open
// through their front doors. Past the station the Test gorge: five more cars
// hop perch to perch while umbrella mites rain on her, and the last lifts her
// up the shaft to the summit goal. The Gear waits at the west end of a haul
// cable she must run along. Cables Snap Loose (Wildwater) parks the two lower
// cars and whips their cables over a stair of steps like skipping ropes, with
// the Pearl at the station. Every check below plays real input frames.
import assert from 'node:assert/strict'
import {
  CAMPAIGN,
  ROPEWAY,
  ROPEWAY_HOME,
  ROPEWAY_NODE_ID,
  ROPEWAY_RISE,
  TILE,
  WORLD_FIVE,
  enclosedPipeRooms,
  optionalCourseAtNode,
  parseStage,
} from '../arcade/games/savePlumberLevels'
import {
  HERO_TALL,
  PlumberRun,
  SKIP_ROPE_PERIOD,
  cableCarFraction,
} from '../arcade/games/savePlumberPreview'
import { readPlumberFile } from '../arcade/games/savePlumberSave'
import { emptyInput, type ArcadeButton } from '../arcade/types'
import { feetRow, frame, jumpTo, walkTo } from './savePlumberCanopiesRoute'

const def = ROPEWAY_HOME
assert.equal(optionalCourseAtNode(ROPEWAY_NODE_ID), def)
const stage = parseStage(def)
const spine = parseStage(WORLD_FIVE.find((s) => s.code === '5-1')!)
assert.equal(stage.rows, spine.rows + ROPEWAY_RISE)
assert.ok(stage.cols > spine.cols, 'the cliff extends the Gen-1 spine')
const goals = stage.spawns.filter((s) => s.kind === 'goal')
assert.deepEqual(
  goals.map((g) => [g.col, g.row]),
  [[ROPEWAY.summit.goal, ROPEWAY.summit.row - 1]],
  'the only goal is at the summit; the street goal is gone',
)
assert.ok(
  stage.spawns.some(
    (s) =>
      s.kind === 'checkpoint' &&
      s.col === ROPEWAY.station.checkpoint &&
      s.row === ROPEWAY.station.row - 1,
  ),
  'the cable station is the mid checkpoint',
)
const gears = stage.spawns.filter((s) => s.kind === 'gear')
assert.deepEqual(
  gears.map((g) => [g.col, g.row]),
  [[ROPEWAY.haul.gear, ROPEWAY.haul.row - 1]],
  'the one Gear hangs at the west end of the haul cable',
)
assert.equal(def.cableCars?.length, 7)
assert.deepEqual(
  def.cableCars!.map((car) => car.snaps === true),
  [true, true, false, false, false, false, false],
  'Cables Snap Loose frees the two lower cables',
)
// Front doors: the porch and the station each lead into a hanging home.
assert.deepEqual(
  stage.doors.map((door) => [door.col, door.row]),
  [
    [ROPEWAY.porch.door, ROPEWAY.porch.row],
    [ROPEWAY.rooms[0].exit, ROPEWAY.rooms[0].floor],
    [ROPEWAY.station.door, ROPEWAY.station.row],
    [ROPEWAY.rooms[1].exit, ROPEWAY.rooms[1].floor],
  ],
)
assert.equal(enclosedPipeRooms(stage).length, 2, 'both homes are sealed rooms')
assert.ok(
  stage.spawns.some(
    (s) =>
      s.kind === 'heart' &&
      s.col > ROPEWAY.rooms[1].left &&
      s.col < ROPEWAY.rooms[1].left + ROPEWAY.rooms[1].width,
  ),
  'the station home keeps a water heart for the mite rain',
)
// The Test gorge has no floor; the valley under the lower cliff does.
for (let col = ROPEWAY.gorge.from; col <= ROPEWAY.gorge.to; col++)
  for (let row = ROPEWAY.floor + 1; row < stage.rows; row++)
    assert.equal(stage.solid[row * stage.cols + col], 0, 'an open gorge')
assert.ok(stage.solid[(ROPEWAY.floor + 1) * stage.cols + 400]! > 0)

// The schedule: wait at the lower dock, ease up, wait, ease back down.
assert.equal(cableCarFraction(0, 180, 80), 0)
assert.equal(cableCarFraction(79, 180, 80), 0)
assert.equal(cableCarFraction(80 + 180, 180, 80), 1)
assert.equal(cableCarFraction(80 + 180 + 79, 180, 80), 1)
assert.equal(cableCarFraction(2 * (80 + 180), 180, 80), 0)
let last = -1
for (let t = 80; t <= 260; t++) {
  const f = cableCarFraction(t, 180, 80)
  assert.ok(f >= last, 'a car never backs up mid-run')
  last = f
}

type Sounds = string[]
function freshRun(sounds: Sounds = []) {
  const run = new PlumberRun(
    {
      rng: () => 0.5,
      sound: { play: (name: string) => sounds.push(name) },
      demo: false,
      hiScore: 0,
    },
    { customLevel: def },
  )
  for (let i = 0; i < 70; i++) run.update(emptyInput())
  assert.equal(run.mode, 'play')
  return run
}
function place(run: PlumberRun, col: number, row: number) {
  run.hero.x = col * TILE
  run.hero.y = row * TILE - HERO_TALL
  run.hero.vx = 0
  run.hero.vy = 0
  for (let i = 0; i < 8; i++) frame(run)
  assert.equal(feetRow(run), row, `placed on row ${row}`)
}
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
  const waitFrom = run.tick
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
  if (process.env.DEBUG_ROPEWAY)
    console.log('wait', index + 1, run.tick - waitFrom)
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
    const was = aboard(run, car)
    const hearts = run.hearts
    step(held, pressed)
    if (process.env.DEBUG_ROPEWAY && was && !aboard(run, car))
      console.log('lost car', index + 1, {
        tick: run.tick,
        hero: [run.hero.x / TILE, (run.hero.y + HERO_TALL) / TILE],
        car: [car.x / TILE, car.y / TILE],
        hearts: [hearts, run.hearts],
        mites: run.foes
          .filter((f) => f.kind === 'umbrella-mite' && f.state !== 'gone')
          .map((f) => [f.x / TILE, f.y / TILE, f.state]),
      })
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

/** Stand on a front door and press Down. */
function useDoor(run: PlumberRun, col: number) {
  walkTo(run, col + 0.5)
  frame(run, [], ['down'])
  for (let i = 0; i < 6; i++) frame(run)
}

// 1. The lower cliff: board, ride, front doors, the station.
{
  const sounds: Sounds = []
  const run = freshRun(sounds)
  place(run, 366.5, ROPEWAY.floor + 1)
  // The porch is far beyond a plain jump from the valley floor.
  walkTo(run, 391)
  assert.equal(jumpTo(run, 396, ROPEWAY.porch.row), false)
  assert.equal(run.deaths, 0)
  walkTo(run, 368)
  board(run, 0)
  ride(run, 0)
  walkTo(run, 400)
  assert.equal(feetRow(run), ROPEWAY.porch.row, 'off at the first home porch')

  // Through the front door into the porch home, its loft, and back out.
  const tokens = run.tokens
  useDoor(run, ROPEWAY.porch.door)
  const home = ROPEWAY.rooms[0]
  assert.ok(
    run.hero.x > home.left * TILE &&
      run.hero.x < (home.left + home.width) * TILE,
    'inside the porch home',
  )
  assert.equal(feetRow(run), home.floor)
  walkTo(run, home.left + 11.5)
  walkTo(run, home.left + 8.5)
  assert.ok(jumpTo(run, home.left + 6.5, 34), 'up to the low shelf')
  assert.ok(jumpTo(run, home.left + 10.5, 31), 'up to the loft')
  walkTo(run, home.left + 11.5)
  assert.ok(run.tokens >= tokens + 6, 'the home keeps a loft of tokens')
  for (let i = 0; i < 90 && feetRow(run) !== home.floor; i++)
    frame(run, ['left'])
  useDoor(run, home.exit)
  assert.equal(feetRow(run), ROPEWAY.porch.row, 'back out on the porch')
  assert.ok(Math.abs(run.hero.x - (ROPEWAY.porch.door + 0.5) * TILE) < 4)
  assert.equal(run.deaths, 0)

  board(run, 1)
  ride(run, 1)
  walkTo(run, ROPEWAY.station.checkpoint + 0.5)
  const station = run.checkpoints.find(
    (c) => Math.abs(c.x - (ROPEWAY.station.checkpoint + 0.5) * TILE) < TILE,
  )!
  assert.ok(station.reached, 'the cable station checkpoint is reached')
  assert.ok(sounds.length > 0)

  // The station home: a water heart for the rain ahead.
  run.hearts = 1
  useDoor(run, ROPEWAY.station.door)
  const shop = ROPEWAY.rooms[1]
  assert.equal(feetRow(run), shop.floor)
  walkTo(run, shop.left + 12.5)
  assert.ok(run.hearts > 1, 'the water heart restores a heart')
  walkTo(run, shop.exit + 0.5)
  useDoor(run, shop.exit)
  assert.equal(feetRow(run), ROPEWAY.station.row, 'back on the station')
  assert.equal(run.deaths, 0)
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

// 2. The Test: lift timing across the gorge while umbrella mites rain.
{
  const run = freshRun()
  place(run, ROPEWAY.station.checkpoint + 0.5, ROPEWAY.station.row)
  for (let i = 0; i < 4; i++) frame(run)
  crossGorge(run)
  assert.equal(run.mode, 'clear', 'the summit goal clears Ropeway Home')
  assert.ok(
    run.rainMites >= 4,
    `mites rained on the crossing (${run.rainMites})`,
  )
  assert.equal(run.deaths, 0)
  console.log(
    `Ropeway Home Test: gorge crossed under ${run.rainMites} umbrella mites, ${run.hearts} hearts left`,
  )
}

// 3. Respawn: a miss in the gorge is a fall; she returns to the station.
{
  const run = freshRun()
  place(run, ROPEWAY.station.checkpoint + 0.5, ROPEWAY.station.row)
  walkTo(run, ROPEWAY.station.to - 0.5)
  for (let i = 0; i < 400 && run.mode === 'play'; i++) frame(run, ['right'])
  for (let i = 0; i < 400 && run.mode !== 'play'; i++) frame(run)
  assert.equal(run.deaths, 1, 'the gorge is a real drop')
  assert.equal(feetRow(run), ROPEWAY.station.row, 'back at the cable station')
  assert.ok(
    Math.abs(run.hero.x - (ROPEWAY.station.checkpoint + 0.5) * TILE) < TILE,
  )
}

// 4. Secret: the Gear is reached only by running along the haul cable.
{
  const haul = ROPEWAY.haul
  // No plain or Springstep jump from below reaches the cable's west end.
  for (const [col, row] of [
    [ROPEWAY.station.to - 1, ROPEWAY.station.row],
    [ROPEWAY.perches[0]!.to - 1, ROPEWAY.perches[0]!.row],
  ] as const) {
    const probe = freshRun()
    place(probe, col + 0.5, row)
    probe.power = 'springstep'
    jumpTo(probe, haul.gear + 0.5, haul.row)
    assert.equal(probe.gear?.taken ?? false, false, 'no jump reaches the Gear')
  }
  const run = freshRun()
  place(run, ROPEWAY.perches[2]!.from + 0.5, ROPEWAY.perches[2]!.row)
  assert.ok(jumpTo(run, haul.to - 0.5, haul.row), 'up onto the haul cable')
  const tokens = run.tokens
  for (let i = 0; i < 900 && run.mode === 'play' && !run.gear?.taken; i++)
    frame(run, ['left'])
  assert.ok(run.gear?.taken, 'she runs the cable to the Gear')
  assert.equal(feetRow(run), haul.row, 'on the cable the whole way')
  assert.ok(run.tokens >= tokens + 4, 'tokens line the cable')
  assert.equal(run.deaths, 0)
}

/** Ticks until rope `i` next sweeps her step (0 while it is sweeping). */
function nextSweep(run: PlumberRun, i: number) {
  const rope = def.wildwater!.skipRopes![i]!
  const beat = run.skipRopeBeat(rope) * SKIP_ROPE_PERIOD
  return (SKIP_ROPE_PERIOD - beat) % SKIP_ROPE_PERIOD
}

// 5. Wildwater, Cables Snap Loose: the rhythm climb to the Pearl.
{
  const sounds: Sounds = []
  const run = freshRun(sounds)
  const wild = ROPEWAY.wildwater
  place(run, wild.tap.col + 0.5, wild.tap.row)
  frame(run, [], ['x'])
  assert.ok(run.wildwaterActive, 'the tap turns Cables Snap Loose on')
  assert.equal(cars(run).length, 5, 'the two lower cars stop')

  // Standing still on a step, the rope trips her.
  {
    const probe = freshRun()
    place(probe, wild.tap.col + 0.5, wild.tap.row)
    frame(probe, [], ['x'])
    walkTo(probe, wild.steps[0].from - 1.5)
    assert.ok(jumpTo(probe, wild.steps[0].from + 2.5, wild.steps[0].row))
    for (let i = 0; i < SKIP_ROPE_PERIOD + 4 && probe.ropeTrips === 0; i++)
      frame(probe)
    assert.equal(probe.ropeTrips, 1, 'a sweeping rope trips a standing heroine')
  }

  const targets = [
    ...wild.steps.slice(0, 2).map((s) => ({ ...s, rope: true })),
    {
      row: ROPEWAY.porch.row,
      from: ROPEWAY.porch.from,
      to: ROPEWAY.porch.to,
      rope: false,
    },
    ...wild.steps.slice(2).map((s) => ({ ...s, rope: true })),
    {
      row: ROPEWAY.station.row,
      from: ROPEWAY.station.from,
      to: ROPEWAY.station.to,
      rope: false,
    },
  ]
  const ropeIndex = (target: (typeof targets)[number]) =>
    wild.steps.findIndex((s) => s.row === target.row && s.from === target.from)
  if (process.env.DEBUG_ROPEWAY) {
    const update = run.update.bind(run)
    run.update = (input) => {
      const trips = run.ropeTrips
      const ground = run.ground
      update(input)
      if (run.ropeTrips !== trips)
        console.log('TRIP', {
          at: [run.hero.x / TILE, (run.hero.y + HERO_TALL) / TILE],
          wasGround: ground,
          input: Object.keys(input.held).filter(
            (k) => input.held[k as ArcadeButton],
          ),
          sweeps: wild.steps.map((_, i) => nextSweep(run, i)),
        })
    }
  }
  walkTo(run, targets[0]!.from - 1.5)
  let hops = 0
  for (const [k, target] of targets.entries()) {
    // Wait (hopping over the rope at her feet) until the rope on the next
    // step has just swept by, then jump for it.
    const here = k > 0 ? targets[k - 1]! : null
    const hereRope = here?.rope ? ropeIndex(here) : -1
    const nextRope = target.rope ? ropeIndex(target) : -1
    for (let i = 0; i < 400 && run.mode === 'play'; i++) {
      // Land just after the next rope sweeps by: a climbing jump takes
      // about fifty ticks.
      const justSwept =
        nextRope < 0 ||
        (nextSweep(run, nextRope) > 70 && nextSweep(run, nextRope) < 80)
      const edge = here ? here.to * TILE : run.hero.x
      if (
        run.ground &&
        run.hero.x >= edge - 8 &&
        justSwept &&
        (hereRope < 0 || nextSweep(run, hereRope) >= 8)
      )
        break
      if (hereRope >= 0 && run.ground && nextSweep(run, hereRope) === 10) {
        frame(run, ['a'], ['a'])
        hops++
        continue
      }
      // Edge up to the east end of her step, ready for the next.
      frame(run, run.ground && run.hero.x < edge - 6 ? ['right'] : [])
    }
    const landing = target.rope ? target.from + 2.5 : target.from + 1.5
    if (process.env.DEBUG_ROPEWAY)
      console.log('climb', k, {
        at: [run.hero.x / TILE, (run.hero.y + HERO_TALL) / TILE],
        ground: run.ground,
        trips: run.ropeTrips,
        hearts: run.hearts,
        sweeps: wild.steps.map((_, i) => nextSweep(run, i)),
      })
    assert.ok(
      jumpTo(run, landing, target.row),
      `onto row ${target.row} at ${target.from}`,
    )
  }
  assert.equal(run.ropeTrips, 0, 'the climb is made in rhythm, untripped')
  assert.equal(run.deaths, 0)
  walkTo(run, wild.pearl.col + 0.5)
  for (let i = 0; i < 40 && run.wildwaterActive; i++)
    frame(run, ['a'], i === 0 ? ['a'] : [])
  assert.equal(run.wildwaterActive, false, 'the Pearl ends the Wildwater')
  assert.ok(run.pearls.size > 0, 'the Pearl is kept')
  assert.equal(cars(run).length, 7, 'the lower cars run again')
  assert.ok(sounds.length > 0)
  console.log(
    `Ropeway Home Wildwater: Cables Snap Loose climbed with ${hops} hops over the ropes`,
  )
}

// 6. Connected clear from the map: the predictive pilot plays the street,
// then ordinary input rides every car up the cliff to the summit.
{
  const index = CAMPAIGN.findIndex((course) => course.code === '5-1')
  const file = readPlumberFile({
    v: 3,
    active: 0,
    slots: [
      {
        heroine: 3,
        stage: index,
        node: ROPEWAY_NODE_ID,
        score: 0,
        lives: 3,
        tokens: 0,
      },
    ],
  })
  const full = new PlumberRun({
    rng: () => 0.5,
    sound: { play() {} },
    demo: false,
    hiScore: 0,
    resume: file,
  })
  const modeOf = () => full.mode as string
  let ticks = 0
  const step = (held: ArcadeButton[] = [], pressed: ArcadeButton[] = []) => {
    const input = emptyInput()
    for (const key of [...held, ...pressed]) input.held[key] = true
    for (const key of pressed) input.pressed[key] = true
    full.update(input)
    if (modeOf() === 'play') ticks++
  }
  step([], ['start'])
  for (let i = 0; i < 6 && modeOf() !== 'play'; i++) {
    step([], ['a'])
    for (let t = 0; t < 240 && modeOf() !== 'play'; t++) step()
  }
  assert.equal(full.mode, 'play')
  assert.equal(full.stage.code, def.code, 'node 5-1 plays Ropeway Home')
  const pilot = full as unknown as {
    pilotInput(): ReturnType<typeof emptyInput>
  }
  while (modeOf() === 'play' && full.hero.x < 366 * TILE && ticks < 60 * 200) {
    full.update(pilot.pilotInput())
    ticks++
  }
  assert.equal(full.deaths, 0, 'the pilot plays the street unhurt')
  const walk = (col: number) => {
    const x = col * TILE
    for (let i = 0; i < 600 && Math.abs(full.hero.x - x) > 2; i++)
      step([full.hero.x < x ? 'right' : 'left'])
    for (let i = 0; i < 6; i++) step()
  }
  walk(368)
  board(full, 0, step)
  ride(full, 0, step)
  walk(402)
  board(full, 1, step)
  ride(full, 1, step)
  walk(ROPEWAY.station.checkpoint + 0.5)
  crossGorge(full, step)
  assert.equal(full.mode, 'clear', 'Ropeway Home cleared from the map')
  assert.equal(full.deaths, 0, 'the connected route clears without a death')
  assert.ok(
    ticks >= 60 * 115 && ticks <= 60 * 205,
    `the full course plays at medium expert pacing, 115-205 s (${ticks} ticks)`,
  )
  console.log(
    `Ropeway Home connected route: ${(ticks / 60).toFixed(2)} s, ${stage.cols} columns, ${full.rainMites} mites, ${full.hearts} hearts left`,
  )
}
console.log('Save the Plumber Ropeway Home: ok')
