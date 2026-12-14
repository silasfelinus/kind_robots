// Real-input drivers for the World 4 (Clockwork Fair) connected replay
// (conductor save-the-plumber t-056). Each driver takes a run that has just
// entered its course from the map and presses buttons frame by frame through
// run.update(): the predictive pilot supplies ordinary traversal input, and
// the same small controllers the course tests use take over where a beat
// needs a player's reading (the parade floats, the weighed coaster forks,
// the six mirror turns, the Calliope's keys, the gondola ride, the rigging
// trampolines). Nothing teleports, injects a clear or edits inventory.
import assert from 'node:assert/strict'
import {
  CALLIOPE_ARENA,
  CALLIOPE_LOFT,
  CHAPEL_COURSES,
  CLOCKTOP_WHEEL,
  COTTONGEAR_ACT_WIDTH,
  COTTONGEAR_APPROACH_START,
  COTTONGEAR_FORK_TEST,
  COTTONGEAR_SHELF,
  COTTONGEAR_SPINE,
  COTTONGEAR_STATION,
  COTTONGEAR_SUGAR_LINE,
  MIRROR_CRACK,
  MIRROR_HALL,
  PARADE_FLOATS,
  PARADE_SCROLL,
  PARADE_START,
  RIGGING_ACT_FLOOR,
  RIGGING_ACT_LAYOUT,
  RIGGING_ACT_START,
  RIGGING_HIGH_WIRE,
  RIGGING_POLE,
  RIGGING_TIERS,
  TILE,
} from '../arcade/games/savePlumberLevels'
import { HERO_TALL, type PlumberRun } from '../arcade/games/savePlumberPreview'
import { emptyInput, type ArcadeButton, type InputFrame } from '../arcade/types'
import {
  feetRow,
  frame,
  heroCol,
  jumpTo,
  pilotUntil,
  walkTo,
} from './savePlumberCanopiesRoute'

const modeOf = (run: PlumberRun): string => run.mode
const at = (col: number) => (col + 0.5) * TILE

/** Held buttons stay held; pressed buttons are pressed for this frame only. */
function tap(
  run: PlumberRun,
  held: ArcadeButton[] = [],
  pressed: ArcadeButton[] = [],
) {
  const input = emptyInput()
  for (const key of held) input.held[key] = true
  for (const key of pressed) input.pressed[key] = true
  run.update(input)
}

function pilotWhilePlaying(run: PlumberRun, limit: number) {
  const pilot = run as unknown as { pilotInput(): InputFrame }
  for (let i = 0; i < limit && modeOf(run) === 'play'; i++)
    run.update(pilot.pilotInput())
}

/**
 * Hop the Parade Street floats with real input: keep to the middle of the
 * float she is on, jump for the next float once it is ahead, stomp a parade
 * golem in reach, and walk off the lead float onto the east stand.
 */
export function rideParade(run: PlumberRun) {
  const floats = run.paradeFloats
  const landed: number[] = []
  let hold = 0
  for (let tick = 0; tick < 3000 && !run.cleared.length; tick++) {
    assert.equal(run.mode, 'play', `still on parade at tick ${tick}`)
    const on = run.riding ? floats.indexOf(run.riding) : -1
    if (on >= 0 && landed[landed.length - 1] !== on) landed.push(on)
    const held: ArcadeButton[] = []
    const pressed: ArcadeButton[] = []
    const arrived = run.paradeRolled >= PARADE_FLOATS.travel * TILE
    const next = on >= 0 ? floats[on + 1] : undefined
    if (on < 0) held.push('right')
    else if (next) {
      held.push('right')
      const deck = floats[on]!
      if (run.ground && run.hero.x > deck.x + deck.w - 10) {
        pressed.push('a')
        hold = 10
      }
    } else if (arrived) held.push('right')
    else {
      const deck = floats[on]!
      const mid = deck.x + deck.w / 2
      if (run.hero.x < mid - 4) held.push('right')
      else if (run.hero.x > mid + 4) held.push('left')
    }
    if (hold > 0) {
      held.push('a')
      hold--
    }
    if (
      run.foes.some(
        (foe) =>
          foe.paradeGolem &&
          !foe.fade &&
          foe.state === 'walk' &&
          foe.x >= run.hero.x &&
          foe.x - run.hero.x < 46 &&
          Math.abs(foe.y - run.hero.y - HERO_TALL) < 20,
      )
    )
      pressed.push('x')
    tap(run, held, pressed)
  }
  return landed
}

/** 4-1 Parade Street: the pilot walks the fairground acts, then she rides the parade. */
export function driveParadeStreet(run: PlumberRun) {
  pilotUntil(
    run,
    () => run.ground && run.hero.x >= (PARADE_START + 0.5) * TILE,
    60 * 300,
  )
  assert.equal(run.mode, 'play')
  assert.ok(run.hero.x < PARADE_SCROLL.from * TILE, 'before forced scroll')
  const landed = rideParade(run)
  assert.deepEqual(
    landed,
    PARADE_FLOATS.decks.map((_, i) => i),
    'rode every float in turn',
  )
}

/** 4-2 Strongman Alley: the predictive pilot plays it through to the valve. */
export function driveStrongmanAlley(run: PlumberRun) {
  pilotWhilePlaying(run, 60 * 300)
}

/** Board coaster line `index`'s waiting car and ride it to its end station. */
function rideCoaster(run: PlumberRun, index: number) {
  const cart = run.orchardCarts[index]!
  walkTo(run, cart.deck.x / TILE + 1.5)
  assert.equal(run.riding, cart.deck, `aboard cart ${index}`)
  for (let i = 0; i < 4000 && run.mode === 'play'; i++) {
    const held: ArcadeButton[] = []
    if (run.riding !== cart.deck && run.ground) break
    if (run.riding === cart.deck && cart.deck.x >= cart.endX) break
    if (run.riding === cart.deck) {
      const center = cart.deck.x + cart.deck.w / 2
      if (run.hero.x < center - 3) held.push('right')
      else if (run.hero.x > center + 3) held.push('left')
    }
    frame(run, held)
  }
  if (run.riding === cart.deck) walkTo(run, cart.endX / TILE + 5)
  return cart
}

/** Ride the Sugar Line's five weighed forks (jump before a light fork). */
function coasterForks(run: PlumberRun, plan: readonly boolean[]) {
  const cart = run.orchardCarts[1]!
  walkTo(run, cart.deck.x / TILE + 1.5)
  assert.equal(run.riding, cart.deck, 'aboard the Sugar Line')
  const doneCol =
    COTTONGEAR_SUGAR_LINE.forks![plan.length - 1]!.rails.at(-1)!.col
  let hold = 0
  let hits = 0
  let immune = run.immune
  for (let i = 0; i < 6000 && run.mode === 'play'; i++) {
    const center = (cart.deck.x + cart.deck.w / 2) / TILE
    if (cart.deck.x >= cart.endX || center > doneCol) break
    if (run.riding !== cart.deck && run.ground) break
    const held: ArcadeButton[] = []
    const pressed: ArcadeButton[] = []
    const mid = cart.deck.x + cart.deck.w / 2
    if (run.hero.x < mid - 3) held.push('right')
    else if (run.hero.x > mid + 3) held.push('left')
    const next = cart.forkRoutes.findIndex((route) => route === null)
    if (next >= 0 && next < plan.length && !plan[next]) {
      const fork = COTTONGEAR_FORK_TEST.forks[next]!
      if (run.riding === cart.deck && center >= fork - 0.6 && center < fork) {
        pressed.push('a')
        hold = 10
      }
    }
    if (hold > 0) {
      held.push('a')
      hold--
    }
    frame(run, held, pressed)
    if (run.immune > immune) hits++
    immune = run.immune
  }
  const routes = cart.forkRoutes
    .slice(0, plan.length)
    .map((route) => route === true)
  if (run.riding === cart.deck && run.mode === 'play') {
    for (let i = 0; i < 2000 && cart.deck.x < cart.endX; i++)
      frame(run, run.hero.x < cart.deck.x + 6 ? ['right'] : [])
    walkTo(run, cart.endX / TILE + 5)
  }
  return { routes, hits }
}

/** 4-3 Cottongear Coaster: grease-tunnel roof, prize-shelf boots, both lines. */
export function driveCottongear(run: PlumberRun) {
  const tunnel = COTTONGEAR_APPROACH_START + COTTONGEAR_ACT_WIDTH
  pilotUntil(run, () => run.ground && heroCol(run) >= tunnel + 6)
  assert.ok(jumpTo(run, tunnel + 12.5, 19), 'jump onto the grease tunnel roof')
  for (
    let i = 0;
    i < 100 && modeOf(run) === 'play' && heroCol(run) < tunnel + 22;
    i++
  )
    frame(run, ['right', 'b'])
  assert.ok(heroCol(run) >= tunnel + 22, 'cleared the grease tunnel roof')
  pilotUntil(run, () => run.ground && heroCol(run) >= COTTONGEAR_SPINE + 2)
  assert.ok(heroCol(run) < COTTONGEAR_SHELF.from, 'before the prize shelf')
  walkTo(run, COTTONGEAR_SHELF.from - 3)
  assert.ok(jumpTo(run, COTTONGEAR_SHELF.boots.col + 0.5, COTTONGEAR_SHELF.row))
  assert.equal(run.power, 'ballast')
  assert.equal(rideCoaster(run, 0).lower, true, 'weighed car takes the tunnel')
  const station = COTTONGEAR_STATION
  walkTo(run, station.checkpoint.col + 2)
  walkTo(run, station.boots.col + 0.5)
  assert.equal(run.power, 'ballast')
  const plan = COTTONGEAR_FORK_TEST.heavy
  const sugar = coasterForks(run, plan)
  assert.deepEqual(sugar.routes, [...plan])
  assert.equal(sugar.hits, 0, 'all five forks read cleanly')
  for (let i = 0; i < 1200 && modeOf(run) === 'play'; i++) frame(run, ['right'])
}

/** Walk to x, then stand still a moment (the Mirror Ticket Hall test's walk). */
function standAtMirror(run: PlumberRun, target: number, direction: string) {
  for (
    let i = 0;
    i < 600 &&
    (direction === 'left' ? run.hero.x > target + 4 : run.hero.x < target - 4);
    i++
  )
    tap(run, [direction as ArcadeButton])
  for (let i = 0; i < 12; i++) tap(run)
  assert.ok(Math.abs(run.hero.x - target) < 12, 'at a ticket mirror')
}

/** 4-h Mirror Ticket Hall: pilot the arcade, then six turns and the reflected exit. */
export function driveMirrorHall(run: PlumberRun) {
  const hall = MIRROR_HALL
  pilotUntil(run, () => run.hero.x >= (hall.from + 2) * TILE, 60 * 200)
  assert.equal(run.mode, 'play')
  assert.equal(run.mirrorTurns, 0, 'no turn spent before the hall')
  const east = at(hall.to - 4)
  const west = at(hall.from + 4)
  standAtMirror(run, east, 'right')
  for (let turn = 1; turn <= 6; turn++) {
    const direction = turn % 2 === 1 ? 'left' : 'right'
    tap(run, [direction])
    assert.equal(run.mirrorTestTurns, turn, 'connected ticket ' + turn)
    if (turn < 6)
      standAtMirror(run, direction === 'left' ? west : east, direction)
  }
  tap(run)
  tap(run, [], ['down'])
}

/**
 * 4-h secret: pilot to the cracked floor-mirror, take the nearby Ballast
 * Boots, then jump and ground-pound the glass to drop to the Bypass Valve.
 */
export function breakMirrorCrack(run: PlumberRun) {
  const crack = MIRROR_CRACK
  pilotUntil(run, () => run.ground && heroCol(run) >= crack.from - 6)
  assert.equal(run.mode, 'play')
  assert.ok(heroCol(run) < crack.boots.col, 'reached the glass on foot')
  walkTo(run, crack.boots.col + 0.5)
  assert.equal(run.power, 'ballast', 'picked up the nearby boots')
  walkTo(run, crack.exit.col + 0.5)
  assert.equal(run.mirrorCracked, false, 'walking never breaks the mirror')
  tap(run, ['a'], ['a'])
  for (let i = 0; i < 80 && !(i > 2 && run.ground); i++)
    tap(run, run.hero.vy > 0 ? ['down'] : ['a'])
  for (let i = 0; i < 60 && run.mode === 'play'; i++) tap(run)
  assert.equal(run.mirrorCracked, true, 'the boots break the floor-mirror')
  assert.equal(run.secretExitShown, true)
  assert.ok(run.ground, 'dropped to the mirror side')
  assert.equal(Math.round(run.hero.y + HERO_TALL), run.secretGoal!.y)
  tap(run, [], ['down'])
}

/** 4-c Cobalt Chapel: swim the four flooded basins east to the valve. */
export function swimCobaltChapel(run: PlumberRun) {
  const chapel = CHAPEL_COURSES.find((course) => course.code === '4-c')!
  const basins = chapel.flooded!
  const visited = new Set<number>()
  for (let ticks = 0; ticks < 7200 && run.mode === 'play'; ticks++) {
    const input = emptyInput()
    input.held.right = true
    const col = Math.floor(run.hero.x / TILE)
    const basin = basins.findIndex(
      (water) => col >= water.from && col <= water.to,
    )
    if (basin >= 0) {
      const water = basins[basin]!
      if (col < water.to - 12) input.held.down = true
      else input.held.up = true
      if (run.power === 'tidecoat') visited.add(basin)
    }
    run.update(input)
  }
  return visited.size
}

/** 4-f Calliope Keep: pilot the beat measures, stomp three volleys, pilot the Test. */
export function driveCalliopeKeep(run: PlumberRun) {
  const arena = CALLIOPE_ARENA
  const begin = run.tick
  let sawLoft = false
  const pilot = run as unknown as { pilotInput(): InputFrame }
  while (
    modeOf(run) === 'play' &&
    run.hero.x < (arena.gate - 1) * TILE &&
    run.tick - begin < 60 * 300
  ) {
    run.update(pilot.pilotInput())
    if (
      Math.abs(run.checkpoint.x - (CALLIOPE_LOFT.checkpoint + 0.5) * TILE) <= 2
    )
      sawLoft = true
  }
  assert.ok(sawLoft, 'the organ-loft checkpoint goes live on the way')
  walkTo(run, arena.keys[0]! + 0.5)
  assert.equal(run.boss?.name, 'The Calliope')
  for (let hp = 3; hp > 0; hp--) {
    if (hp < 3) walkTo(run, arena.keys[0]! - 0.5)
    for (let i = 0; i < 900 && run.boss?.state !== 'burst'; i++) frame(run)
    assert.ok(jumpTo(run, arena.keys[0]! + 0.5, arena.keyRow))
    for (let i = 0; i < 200 && run.boss?.hp === hp; i++) frame(run)
    assert.equal(run.boss?.hp, hp - 1, 'a returned volley lands')
  }
  for (let i = 0; i < 300 && !run.calliopeOpen; i++) frame(run)
  assert.ok(run.calliopeOpen, 'the organ opens the Test')
  while (modeOf(run) === 'play' && run.tick - begin < 60 * 400)
    run.update(pilot.pilotInput())
}

function bounceTo(run: PlumberRun, spring: number, col: number, row: number) {
  const trampoline = run.springs.find((s) => s.x === (spring + 0.5) * TILE)!
  let launched = false
  for (let tick = 0; tick < 300 && run.mode === 'play'; tick++) {
    frame(run, ['right'])
    if (trampoline.squash === 12 && run.hero.vy < 0) {
      launched = true
      break
    }
  }
  assert.ok(launched, 'launches from the trampoline at ' + spring)
  const destination = (col + 2.5) * TILE
  for (let tick = 0; tick < 180 && run.mode === 'play'; tick++) {
    const error = destination - run.hero.x - run.hero.vx * 5
    frame(run, error > 3 ? ['right'] : error < -3 ? ['left'] : [])
    if (run.ground && feetRow(run) === row) break
  }
  assert.ok(run.ground, 'lands at row ' + row)
  assert.equal(feetRow(run), row)
}

/** 4-4 Big Top Rigging: the five-tier climb, the tent pole, then every act. */
export function driveBigTopRigging(run: PlumberRun) {
  const first = RIGGING_TIERS[0]!
  walkTo(run, 5.5)
  assert.equal(run.power, 'ballast')
  walkTo(run, first.spring + 0.5)
  walkTo(run, first.light + 0.5)
  assert.equal(run.power, 'springstep')
  const spring = run.springs.find((s) => s.x === (first.spring + 0.5) * TILE)!
  let bounced = false
  for (let i = 0; i < 120 && run.mode === 'play' && !bounced; i++) {
    frame(run, ['left'])
    bounced = Number(spring.squash) === 12 && run.hero.vy < 0
  }
  assert.ok(bounced, 'lighter power launches the trampoline')
  const target = (RIGGING_TIERS[1]!.from + 2.5) * TILE
  for (let i = 0; i < 140 && run.mode === 'play'; i++) {
    const error = target - run.hero.x - run.hero.vx * 5
    frame(run, error > 3 ? ['right'] : error < -3 ? ['left'] : [])
    if (
      run.ground &&
      Math.abs(run.hero.y + HERO_TALL - RIGGING_TIERS[1]!.floor * TILE) < 2
    )
      break
  }
  assert.equal(feetRow(run), RIGGING_TIERS[1]!.floor)
  for (let i = 1; i < RIGGING_TIERS.length - 1; i++) {
    const tier = RIGGING_TIERS[i]!
    const next = RIGGING_TIERS[i + 1]!
    if (i === 2) {
      const pole = RIGGING_POLE
      walkTo(run, pole.entry + 0.5)
      frame(run, [], ['down'])
      walkTo(run, pole.start + 3.5)
      walkTo(run, pole.exit + 0.5)
      frame(run, [], ['down'])
      assert.equal(feetRow(run), tier.floor)
    }
    bounceTo(run, tier.spring, next.from, next.floor)
  }
  const wire = RIGGING_HIGH_WIRE
  walkTo(run, wire.gear + 0.5)
  assert.ok(jumpTo(run, wire.gear + 0.5, wire.row))
  assert.ok(jumpTo(run, RIGGING_POLE.start + 2.5, RIGGING_POLE.top))
  walkTo(run, RIGGING_ACT_START + 2.5)
  assert.equal(feetRow(run), RIGGING_ACT_FLOOR)
  for (const act of RIGGING_ACT_LAYOUT) {
    walkTo(run, act.tiers[0]!.from + 1.5)
    walkTo(run, act.boots + 0.5)
    assert.equal(run.power, 'ballast', act.name + ' boots')
    act.tiers.forEach((tier, k) => {
      const next = act.tiers[k + 1]
      bounceTo(
        run,
        tier.spring,
        next ? next.from : act.end + 1,
        next ? next.floor : RIGGING_ACT_FLOOR,
      )
    })
  }
  for (let tick = 0; tick < 600 && run.mode === 'play'; tick++)
    frame(run, ['right'])
}

/** 4-castle Clocktop Big Wheel: pilot the gallery, ride a gondola, defeat the Duchess. */
export function driveClocktop(run: PlumberRun) {
  const wheel = CLOCKTOP_WHEEL
  const pilot = run as unknown as { pilotInput(): InputFrame }
  const begin = run.tick
  while (
    modeOf(run) === 'play' &&
    run.hero.x < (wheel.col - 8) * TILE &&
    run.tick - begin < 60 * 200
  )
    run.update(pilot.pilotInput())
  const dock = (wheel.col + 0.5) * TILE
  const docked = () =>
    run.checkpoints.some((flag) => flag.x === dock && flag.reached)
  let rode = false
  for (let i = 0; i < 2400 && modeOf(run) === 'play' && !docked(); i++) {
    const held: ArcadeButton[] = []
    const pressed: ArcadeButton[] = []
    if (run.riding?.kind !== 'gondola') {
      const error = dock - run.hero.x - run.hero.vx * 4
      if (error > 3) held.push('right')
      if (error < -3) held.push('left')
      if (run.ground) pressed.push('a')
      else if (run.hero.vy < 0) held.push('a')
    } else rode = true
    frame(run, held, pressed)
  }
  assert.ok(rode, 'a gondola carries her up the wheel')
  assert.ok(docked(), 'the top-gondola dock checkpoint goes live')
  let sawArena = false
  let sawDefeat = false
  while (modeOf(run) === 'play' && run.tick - begin < 60 * 400) {
    run.update(pilot.pilotInput())
    if (run.locked && run.boss?.kind === 'chime') sawArena = true
    if (run.boss?.state === 'defeat') sawDefeat = true
  }
  assert.ok(sawArena, 'the Tick-Tock Duchess locks her arena')
  assert.ok(sawDefeat, 'ordinary input defeats the Duchess')
}
