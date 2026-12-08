// Real-input route drivers for Save the Plumber 3-f Pressroom Keep. Every
// helper only feeds button frames to run.update(); it reads the run's public
// state (hero, presses, fruit, boss) to decide when to press them, the way a
// player watches the plates and the drips.
import {
  PRESSROOM_ARENA,
  PRESSROOM_BOTTLING,
  PRESSROOM_CORRIDOR,
  PRESSROOM_GEAR,
  PRESSROOM_GEAR_PRESS,
  PRESSROOM_HIGH_ROAD_PRESS,
  PRESSROOM_PRESSING_FLOOR,
  PRESSROOM_PULP_PIT,
  PRESSROOM_REBOUND_WALL,
  PRESSROOM_VAT_HALL,
  PRESSROOM_WALL_PRESS,
  SOLID_BELT_LEFT,
  SOLID_BELT_RIGHT,
  TILE,
  type FruitPress,
} from '../arcade/games/savePlumberLevels'
import {
  HERO_HALF,
  HERO_TALL,
  PULPJAW_HEAD,
  pressPlate,
  type PlumberRun,
  type Springfruit,
} from '../arcade/games/savePlumberPreview'
import { emptyInput, type ArcadeButton, type InputFrame } from '../arcade/types'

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

function playing(run: PlumberRun) {
  return run.mode === 'play'
}

function rest(run: PlumberRun, ticks: number) {
  for (let i = 0; i < ticks && playing(run); i++) frame(run)
}

/** The predictive pilot plays until `done` (plain stretches only). */
export function pilotUntil(run: PlumberRun, done: () => boolean, limit = 6000) {
  const pilot = run as unknown as { pilotInput(): InputFrame }
  for (let i = 0; i < limit && playing(run) && !done(); i++)
    run.update(pilot.pilotInput())
}

/** A plate is a crushing hazard at `tick` for a heroine standing on its bed. */
function crushing(press: FruitPress, tick: number, margin = 6) {
  const plate = pressPlate(press, tick)
  return (
    plate.state !== 'up' &&
    plate.state !== 'tell' &&
    plate.bottom > press.bed * TILE - HERO_TALL + 4 - margin
  )
}

function underPlate(press: FruitPress, x: number, pad = 0) {
  const left = press.col * TILE
  const right = (press.col + press.width) * TILE
  return x + HERO_HALF - 3 + pad > left && x - HERO_HALF + 3 - pad < right
}

/**
 * Walks to `x`, never stepping under a plate that would come down on her
 * before she is clear of it: she waits outside until it has lifted.
 * `speed` is her expected ground speed (slower on a backward belt).
 */
export function walkTo(
  run: PlumberRun,
  x: number,
  presses: readonly FruitPress[] = [],
  speed = 2.6,
  limit = 1500,
  tol = 1.5,
) {
  for (let i = 0; i < limit && playing(run); i++) {
    const hero = run.hero
    const dx = x - hero.x
    if (Math.abs(dx) <= tol && (tol >= 3 || Math.abs(hero.vx) < 0.4))
      return true
    const dir = dx > 0 ? 1 : -1
    let go = Math.abs(dx) > Math.max(1.5, Math.abs(hero.vx) * 2.2)
    if (go)
      for (const press of presses) {
        const ahead = hero.x + dir * (6 + Math.abs(hero.vx) * 4)
        if (!underPlate(press, ahead)) continue
        const span = press.width * TILE + 2 * HERO_HALF
        const inside = underPlate(press, hero.x)
        const remaining = inside
          ? dir > 0
            ? (press.col + press.width) * TILE - (hero.x - HERO_HALF)
            : hero.x + HERO_HALF - press.col * TILE
          : span
        const ticks = Math.ceil(remaining / speed) + 8
        let safe = true
        for (let k = 0; k <= ticks && safe; k++)
          if (crushing(press, run.tick + k)) safe = false
        if (!safe && !inside) go = false
      }
    frame(run, go ? [dir > 0 ? 'right' : 'left'] : [])
  }
  return false
}

/** Holds her place near `x` (against any belt) until `done` or `ticks`. */
function holdAt(run: PlumberRun, x: number, done: () => boolean, ticks = 600) {
  for (let i = 0; i < ticks && playing(run) && !done(); i++) {
    const dx = x - run.hero.x
    frame(run, Math.abs(dx) > 3 ? [dx > 0 ? 'right' : 'left'] : [])
  }
}

/** A full jump, steering `toward`, until she lands. */
function jump(run: PlumberRun, toward: ArcadeButton[] = [], hold = 16) {
  frame(run, toward, ['a'])
  for (let i = 0; i < hold && playing(run); i++) frame(run, [...toward, 'a'])
  for (let i = 0; i < 120 && playing(run) && !run.ground; i++)
    frame(run, toward)
}

/** Faces `dir` without moving (a one-frame tap then a stop). */
function face(run: PlumberRun, dir: 1 | -1) {
  if (run.facing === dir) return
  frame(run, [dir > 0 ? 'right' : 'left'])
  rest(run, 10)
}

/** With free hands, X lifts the fruit she stands beside (facing it). */
export function liftFruit(
  run: PlumberRun,
  fruit: Springfruit,
  presses: readonly FruitPress[] = [],
) {
  const side = fruit.x >= run.hero.x ? 1 : -1
  walkTo(run, fruit.x - side * 14, presses)
  face(run, side)
  for (let i = 0; i < 30 && run.heldFruit !== fruit && playing(run); i++)
    frame(run, [], ['x'])
  return run.heldFruit === fruit
}

/** Down+X sets the held fruit down 12 px ahead of her. */
function setFruit(run: PlumberRun, dir: 1 | -1) {
  face(run, dir)
  frame(run, ['down'], ['x'])
  rest(run, 4)
}

/** The resting or flying springfruit whose home column is `col`. */
export function fruitFrom(run: PlumberRun, col: number) {
  return run.fruits.find((fruit) => Math.floor(fruit.homeX / TILE) === col)!
}

/**
 * Load a press: carry `fruit` to the west edge of its bed, wait outside for
 * a clear window, step in, set the fruit on the plate's west half and step
 * back out.
 */
export function loadPress(
  run: PlumberRun,
  press: FruitPress,
  fruit: Springfruit,
  presses: readonly FruitPress[] = [press],
) {
  if (run.heldFruit !== fruit) liftFruit(run, fruit, presses)
  const left = press.col * TILE
  const outside = left - HERO_HALF - 12
  walkTo(run, outside, presses, 2.6, 1500, 4)
  const clear = () => {
    for (let k = 0; k < 70; k++) if (crushing(press, run.tick + k)) return false
    return true
  }
  holdAt(run, outside, clear, 400)
  walkTo(run, left - 3, [], 2.6, 200, 3)
  setFruit(run, 1)
  walkTo(run, outside, [], 2.6, 200, 4)
}

/** Waits beside the press until the fruit is pressed and squirted to rest. */
export function awaitSquirt(run: PlumberRun, fruit: Springfruit) {
  holdAt(
    run,
    run.hero.x,
    () =>
      !!fruit.pressed &&
      fruit.state === 'resting' &&
      fruit.squirt === undefined,
  )
  return (fruit.pressed ?? 0) > 0
}

/**
 * Lure a press: load it with `fruit` (unless that fruit is already pressed
 * and waiting) and wait for the pressed fruit to squirt out to rest.
 */
export function pressFruit(
  run: PlumberRun,
  press: FruitPress,
  fruit: Springfruit,
  presses: readonly FruitPress[] = [press],
) {
  if (!(fruit.pressed && fruit.state === 'resting'))
    loadPress(run, press, fruit, presses)
  return awaitSquirt(run, fruit)
}

/**
 * Hop onto a pressed fruit and ride its rebound, steering `steer` once her
 * feet clear `clear` (px), until she lands. Returns the highest feet reached.
 */
export function rideRebound(
  run: PlumberRun,
  fruit: Springfruit,
  steer: (run: PlumberRun) => ArcadeButton[] = () => [],
  presses: readonly FruitPress[] = [],
) {
  walkTo(run, fruit.x, presses)
  const before = run.pressRebounds
  frame(run, [], ['a'])
  for (let i = 0; i < 3; i++) frame(run, ['a'])
  let peak = Infinity
  for (
    let i = 0;
    i < 60 && playing(run) && run.pressRebounds === before && !run.sprung;
    i++
  )
    frame(run)
  for (let i = 0; i < 240 && playing(run); i++) {
    peak = Math.min(peak, run.hero.y + HERO_TALL)
    frame(run, steer(run))
    if (run.ground) break
  }
  return { rebounded: run.pressRebounds > before, peak }
}

/** Press gallery: lure the wall press, then rebound over the wall. */
export function climbReboundWall(run: PlumberRun) {
  const press = PRESSROOM_WALL_PRESS
  const fruit = fruitFrom(run, 130)
  pressFruit(run, press, fruit)
  const wall = PRESSROOM_REBOUND_WALL
  return rideRebound(
    run,
    fruit,
    (r) => (r.hero.x < (wall.to + 2) * TILE ? ['right'] : []),
    [press],
  )
}

/** High road: walk east and drop back to the hall floor past its end. */
export function crossHighRoad(run: PlumberRun) {
  walkTo(run, 168.5 * TILE, [PRESSROOM_HIGH_ROAD_PRESS])
  for (let i = 0; i < 120 && playing(run) && !run.ground; i++) frame(run)
  rest(run, 4)
}

/**
 * The press-bed Gear: carry the chimney fruit back into the gear press's
 * bed, step clear, and ride the pressed fruit's rebound up the chimney.
 */
export function takePressroomGear(run: PlumberRun) {
  const press = PRESSROOM_GEAR_PRESS
  const fruit = fruitFrom(run, press.col + 1)
  const chimney = PRESSROOM_GEAR.chimney
  pressFruit(run, press, fruit)
  const mid = ((chimney.from + chimney.to + 1) / 2) * TILE
  return rideRebound(
    run,
    fruit,
    (r) => (r.hero.vy > 0 && r.hero.x < mid + 10 ? ['right'] : []),
    [press],
  )
}

/** On under the gear press and the chimney passage, to the checkpoint. */
export function toCheckpoint(run: PlumberRun) {
  walkTo(run, 187 * TILE, [PRESSROOM_GEAR_PRESS])
}

/**
 * The bottling line: hop the pulp pit, walk east against the fruit belt,
 * passing under each bottling press only between slams, then lure the
 * capping press, ride the rebound onto the key gantry, take the key and drop
 * to the third bolt.
 */
export function runBottlingLine(run: PlumberRun) {
  const line = PRESSROOM_BOTTLING
  walkTo(run, (line.pit.from - 1) * TILE)
  jump(run, ['right'], 10)
  walkTo(run, (line.cap.col - 1) * TILE, line.presses, 1.5)
  const fruit = fruitFrom(run, line.cap.col + 1)
  pressFruit(run, line.cap, fruit, [...line.presses, line.cap])
  const keyX = (line.key.col + 0.5) * TILE
  const ride = rideRebound(
    run,
    fruit,
    (r) => (r.hero.vy > -2 && r.hero.x < keyX ? ['right'] : []),
    [line.cap],
  )
  walkTo(run, (line.gantry.to + 1.5) * TILE)
  for (let i = 0; i < 120 && playing(run) && !run.ground; i++) frame(run)
  walkTo(run, (line.bolt + 2) * TILE)
  return ride
}

/**
 * The pressing floor: load the floor press, lift the spare fruit while the
 * plate comes down, ride the pressed fruit's rebound up onto the loft still
 * carrying the spare, set the spare down under the shelf and bounce from it
 * up to the key shelf; take the key and drop to the fourth bolt.
 */
export function climbPressingFloor(run: PlumberRun) {
  const floor = PRESSROOM_PRESSING_FLOOR
  const fruit = fruitFrom(run, floor.fruit)
  const spare = fruitFrom(run, floor.spare)
  loadPress(run, floor.press, fruit)
  liftFruit(run, spare, [floor.press])
  awaitSquirt(run, fruit)
  const loftX = (floor.loft.from + 1.5) * TILE
  const rebound = rideRebound(
    run,
    fruit,
    (r) => (r.hero.vy > 0 && r.hero.x < loftX ? ['right'] : []),
    [floor.press],
  )
  const onLoft = Math.round((run.hero.y + HERO_TALL) / TILE) === floor.loft.row
  const carried = run.heldFruit === spare
  walkTo(run, (floor.shelf.from + 1) * TILE)
  setFruit(run, 1)
  const keyX = (floor.key.col + 0.5) * TILE
  const bounce = rideRebound(run, spare, (r) =>
    r.hero.vy > 0 && r.hero.x < keyX ? ['right'] : [],
  )
  const onShelf =
    Math.round((run.hero.y + HERO_TALL) / TILE) === floor.shelf.row
  walkTo(run, (floor.shelf.to + 1.5) * TILE)
  for (let i = 0; i < 120 && playing(run) && !run.ground; i++) frame(run)
  walkTo(run, (floor.bolt + 2) * TILE)
  return { ...rebound, onLoft, carried, bouncePeak: bounce.peak, onShelf }
}

/**
 * The pulp pit: climb to the near rim, lift a fruit, and toss it down onto
 * the press bed in a window between slams; then jump after it, land on the
 * fruit and bounce up to the far rim.
 */
export function crossPulpPit(run: PlumberRun) {
  const pulp = PRESSROOM_PULP_PIT
  for (let i = 0; i < 400 && playing(run); i++) {
    if (run.hero.x > (pulp.near.from + 1) * TILE && run.ground) break
    const blocked = run.ground && Math.abs(run.hero.vx) < 0.5 && i > 4
    if (blocked) {
      frame(run, ['right'], ['a'])
      for (let k = 0; k < 14; k++) frame(run, ['right', 'a'])
    } else
      frame(
        run,
        run.hero.x > (pulp.near.from + 0.5) * TILE && !run.ground
          ? []
          : ['right'],
      )
  }
  const fruit = run.fruits
    .filter(
      (f) =>
        f.state === 'resting' &&
        f.x < (pulp.near.to + 1) * TILE &&
        f.x > pulp.near.from * TILE,
    )
    .sort((a, b) => b.x - a.x)[0]!
  liftFruit(run, fruit)
  const edge = (pulp.near.to + 1) * TILE - 5
  walkTo(run, edge, [], 2.6, 300, 1.5)
  face(run, 1)
  const clear = () => {
    for (let k = 0; k < 110; k++)
      if (crushing(pulp.press, run.tick + k, 24)) return false
    return true
  }
  holdAt(run, edge, clear, 400)
  frame(run, [], ['x'])
  for (let i = 0; i < 80 && playing(run) && fruit.state !== 'resting'; i++)
    frame(run)
  const onBed = Math.abs(fruit.y - pulp.bed.top * TILE) < 2
  const farX = (pulp.far.from + 2) * TILE
  let bounced = false
  frame(run, ['right'], ['a'])
  for (let i = 0; i < 200 && playing(run); i++) {
    if (run.sprung) bounced = true
    const target = bounced ? farX : fruit.x
    const dx = target - run.hero.x
    const held: ArcadeButton[] =
      Math.abs(dx) > 4 ? [dx > 0 ? 'right' : 'left'] : []
    if (bounced) held.push('b')
    if (!bounced && i < 14) held.push('a')
    frame(run, held)
    if (bounced && run.ground) break
  }
  return { onBed, bounced }
}

/**
 * The vat hall: the pilot hops the low vats; at the tall middle vat she
 * bounces off the springfruit its feeder belt has delivered to the vat's
 * foot and steers onto the vat; the pilot runs on through the hall door.
 */
export function crossVatHall(run: PlumberRun) {
  const hall = PRESSROOM_VAT_HALL
  pilotUntil(run, () => run.hero.x > hall.feeder.from * TILE && run.ground)
  const fruit = fruitFrom(run, hall.feeder.from + 1)
  const vat = hall.vats[1]!
  const top = (vat.from + 1.5) * TILE
  const bounce = rideRebound(run, fruit, (r) =>
    r.hero.vy > -4 && r.hero.x < top ? ['right'] : [],
  )
  const onVat = Math.round((run.hero.y + HERO_TALL) / TILE) === vat.top
  pilotUntil(run, () => run.hero.x > (hall.wall.to + 2) * TILE && run.ground)
  return { onVat, peak: bounce.peak }
}

/**
 * The crusher corridor: lift a fruit at the door and carry it overhead the
 * whole way, hopping the two pulp pits, so every plate that slams lands on
 * the fruit. Returns the slams the fruit propped.
 */
export function runCrusherCorridor(run: PlumberRun) {
  const corridor = PRESSROOM_CORRIDOR
  const props = run.pressProps
  const fruit = fruitFrom(run, corridor.fruit[0]!)
  liftFruit(run, fruit)
  for (let i = 0; i < 2400 && playing(run); i++) {
    const hero = run.hero
    if (hero.x > (corridor.to + 3) * TILE) break
    const col = hero.x / TILE
    const pit = corridor.pits.find(
      (p) => col >= p.from - 0.2 && col < p.from + 0.4,
    )
    if (pit && run.ground) {
      frame(run, ['right'], ['a'])
      for (let k = 0; k < 6; k++) frame(run, ['right', 'a'])
      continue
    }
    frame(run, ['right'])
  }
  return { propped: run.pressProps - props, carried: run.heldFruit === fruit }
}

/** Into the arena: walk east past the boss gate until it locks behind her. */
export function enterArena(run: PlumberRun) {
  for (let i = 0; i < 600 && playing(run) && !run.locked; i++)
    frame(run, ['right'])
  rest(run, 10)
}

/**
 * Old Pulpjaw, by real input: she stands on an unpressed springfruit so he
 * drifts over it; when the drips gather (his tell) with the fruit under his
 * plate she steps clear, he slams and presses the fruit, it squirts out
 * toward her as he lifts, and she rides its rebound, steering onto the
 * release valve on his crown once she is above it. Repeats until he falls.
 */
export function fightPulpjaw(run: PlumberRun, limit = 9000) {
  const stats = { lures: 0, slamsOnFruit: 0, valveHits: 0, misses: 0 }
  const half = (PRESSROOM_ARENA.width * TILE) / 2
  let phase: 'lure' | 'clear' | 'wait' | 'ride' = 'lure'
  let bait: Springfruit | null = null
  let pressedBefore = run.fruitsPressed
  let hpBefore = run.boss?.hp ?? 0
  let clearX = 0
  let bounced = false
  for (let i = 0; i < limit && playing(run); i++) {
    const boss = run.boss
    if (!boss || boss.hp <= 0) {
      frame(run)
      continue
    }
    const hero = run.hero
    const go = (x: number): ArcadeButton[] =>
      Math.abs(x - hero.x) > 3 ? [x > hero.x ? 'right' : 'left'] : []
    if (phase === 'lure') {
      const arenaMid =
        ((PRESSROOM_ARENA.gate + PRESSROOM_ARENA.wall) / 2) * TILE
      const fruit = run.fruits
        .filter((f) => f.state === 'resting' && !f.pressed)
        .sort((a, b) => Math.abs(a.x - arenaMid) - Math.abs(b.x - arenaMid))[0]
      if (!fruit) {
        frame(run)
        continue
      }
      bait = fruit
      if (
        boss.state === 'tell' &&
        Math.abs(boss.x - fruit.x) < half - 6 &&
        Math.abs(hero.x - fruit.x) < 6
      ) {
        stats.lures++
        pressedBefore = run.fruitsPressed
        const room = (PRESSROOM_ARENA.wall - 2) * TILE - boss.x
        const dir = room > half + 40 ? 1 : -1
        clearX = boss.x + dir * (half + HERO_HALF + 16)
        phase = 'clear'
      }
      const under =
        Math.abs(hero.x - boss.x) < half + HERO_HALF &&
        (boss.state === 'tell' || boss.state === 'burst')
      if (phase === 'lure' && under) {
        const dir = hero.x < boss.x ? -1 : 1
        frame(run, go(boss.x + dir * (half + HERO_HALF + 16)))
        continue
      }
      frame(run, phase === 'lure' ? go(fruit.x) : [])
      continue
    }
    if (phase === 'clear') {
      frame(run, go(clearX))
      if (boss.state === 'walk' && run.fruitsPressed > pressedBefore) {
        stats.slamsOnFruit++
        phase = 'wait'
      } else if (boss.state === 'walk') phase = 'lure'
      continue
    }
    if (phase === 'wait') {
      const fruit = bait!
      if (!fruit.pressed) {
        phase = 'lure'
        stats.misses++
        frame(run)
        continue
      }
      if (fruit.state !== 'resting') {
        frame(run, go(clearX))
        continue
      }
      if (
        Math.abs(hero.x - fruit.x) > 3 ||
        !run.ground ||
        Math.abs(hero.vx) > 0.3
      ) {
        frame(run, go(fruit.x))
        continue
      }
      hpBefore = boss.hp
      bounced = false
      frame(run, [], ['a'])
      phase = 'ride'
      continue
    }
    // Hop onto the pressed fruit, then steer onto the crown once above it.
    const crown = boss.y - PULPJAW_HEAD
    const above = hero.y + HERO_TALL < crown - 2
    if (run.rebounding) bounced = true
    if (!bounced) frame(run, bait ? go(bait.x) : [])
    else if (run.rebounding) frame(run, above ? go(boss.x) : [])
    else {
      // Off the valve (or a plain bounce): land clear of him and the fruit.
      const away =
        boss.x < ((PRESSROOM_ARENA.gate + PRESSROOM_ARENA.wall) / 2) * TILE
          ? 1
          : -1
      frame(run, go(boss.x + away * (half + 60)))
    }
    if (boss.hp < hpBefore) {
      stats.valveHits++
      hpBefore = boss.hp
    }
    if (run.ground) phase = 'lure'
  }
  return stats
}

/**
 * Plain-reach proof at the rebound wall: carry the gallery fruit past the
 * wall press, set it down unpressed at the wall's foot and bounce on it.
 * Returns the bounce's peak and whether she ended up past the wall.
 */
export function plainBounceAtWall(run: PlumberRun) {
  const press = PRESSROOM_WALL_PRESS
  const wall = PRESSROOM_REBOUND_WALL
  const fruit = fruitFrom(run, 130)
  liftFruit(run, fruit, [press])
  walkTo(run, (wall.from - 2) * TILE, [press])
  setFruit(run, 1)
  // Up against the wall face; on the way down, off the fruit to land.
  const bounce = rideRebound(run, fruit, (r) =>
    r.hero.vy < 0
      ? ['right']
      : r.hero.x > fruit.x - 2 * TILE && r.hero.x < wall.from * TILE
        ? ['left']
        : [],
  )
  return { ...bounce, over: run.hero.x > wall.from * TILE }
}

/**
 * Plain-reach proof in the gear chimney: carry the gear press's fruit into
 * the chimney, set it down unpressed and bounce on it, steering at the Gear.
 */
export function plainBounceInChimney(run: PlumberRun) {
  const press = PRESSROOM_GEAR_PRESS
  const chimney = PRESSROOM_GEAR.chimney
  const fruit = fruitFrom(run, press.col + 1)
  liftFruit(run, fruit, [press])
  walkTo(run, (chimney.from + 0.6) * TILE, [press])
  setFruit(run, 1)
  // Up under the Gear; on the way down, off the fruit to land.
  const gearX = (PRESSROOM_GEAR.gear.col + 0.5) * TILE
  const land = (chimney.to + 0.5) * TILE
  return rideRebound(run, fruit, (r) => {
    const x = r.hero.vy < 0 ? gearX : land
    return Math.abs(r.hero.x - x) > 3 ? [r.hero.x < x ? 'right' : 'left'] : []
  })
}

/**
 * From the far rim of the pulp pit, walk east into the crusher corridor
 * with empty hands. Returns where she was when she died.
 */
export function enterCorridorEmptyHanded(run: PlumberRun) {
  const deaths = run.deaths
  let at = { x: run.hero.x, feet: run.hero.y + HERO_TALL }
  for (let i = 0; i < 900 && run.deaths === deaths; i++) {
    if (playing(run)) at = { x: run.hero.x, feet: run.hero.y + HERO_TALL }
    frame(run, playing(run) ? ['right'] : [])
  }
  return at
}

/** After a death, waits until she is back in play. */
export function awaitRespawn(run: PlumberRun) {
  for (let i = 0; i < 600 && !playing(run); i++) frame(run)
  rest(run, 4)
}

/**
 * Old Pulpjaw, a plain stomp: draw his slam away from the fruit, step clear
 * of the drips and, while his plate rests on the floor, jump onto his crown
 * without a rebound. Returns his health before and after and whether she
 * bounced off his crown.
 */
export function stompPulpjaw(run: PlumberRun) {
  const boss = run.boss!
  const half = (PRESSROOM_ARENA.width * TILE) / 2
  const hp = boss.hp
  const lure = (PRESSROOM_ARENA.wall - 6) * TILE
  const go = (x: number): ArcadeButton[] =>
    Math.abs(x - run.hero.x) > 3 ? [x > run.hero.x ? 'right' : 'left'] : []
  for (let i = 0; i < 900 && playing(run) && boss.state !== 'tell'; i++)
    frame(run, go(lure))
  const told = boss.state === 'tell'
  const clearX = boss.x - (half + HERO_HALF + 16)
  for (let i = 0; i < 300 && playing(run) && boss.state !== 'recover'; i++)
    frame(run, go(clearX))
  let crown = false
  frame(run, go(boss.x), ['a'])
  for (let i = 0; i < 90 && playing(run); i++) {
    const vy = run.hero.vy
    const top = boss.y - PULPJAW_HEAD
    const held = go(boss.x)
    if (i < 16) held.push('a')
    frame(run, held)
    if (
      vy > 0 &&
      run.hero.vy < -4 &&
      Math.abs(run.hero.y + HERO_TALL - top) < 14
    )
      crown = true
    if (crown && run.ground) break
  }
  for (let i = 0; i < 200 && playing(run) && boss.state !== 'walk'; i++)
    frame(run, go(clearX))
  return { hpBefore: hp, hpAfter: boss.hp, crown, told }
}

/**
 * Juice Flood: X at the tap floods the vat hall with sticky juice. She
 * wades east at the juice's slow walk and climbs the vats and the hall
 * wall by clinging to their faces, jumping again each time she slides,
 * to the Pearl on the wall's crown. Returns the fastest ground step taken
 * while wading off the belts, the fastest dry step, the frames spent
 * clinging and the Pearl.
 */
export function takeJuicePearl(run: PlumberRun) {
  const hall = PRESSROOM_VAT_HALL
  const tapX = (hall.tap.col + 0.5) * TILE
  walkTo(run, tapX, [], 2.6, 600, 1.5)
  for (let i = 0; i < 20 && playing(run) && !run.wildwaterActive; i++)
    frame(run, [], ['x'])
  const flooded = run.wildwaterActive
  let wade = 0
  let dry = 0
  let clung = 0
  let hold = 0
  let stuck = 0
  const pearlX = (hall.pearl.col + 0.5) * TILE
  // The hall wall's door runs under it: climb its face from just west.
  const foot = hall.wall.from * TILE - HERO_HALF - 10
  const crown = hall.wall.top * TILE
  let climbing = false
  const code = run.stage.code
  for (let i = 0; i < 4000 && playing(run) && !run.pearls.has(code); i++) {
    const hero = run.hero
    const x = hero.x
    const wading = run.inJuice() && run.ground
    const below = hero.y + HERO_TALL > crown + 2
    if (run.ground) climbing = false
    const target = below && !climbing ? foot : pearlX
    const dx = target - x
    const held: ArcadeButton[] = climbing
      ? ['right']
      : Math.abs(dx) > 3
        ? [dx > 0 ? 'right' : 'left']
        : []
    let pressed: ArcadeButton[] = []
    if (run.clinging && hero.vy >= 0) pressed = ['a']
    else if (run.ground && target === foot && Math.abs(dx) <= 3) {
      pressed = ['a']
      held.push('right')
      climbing = true
    } else if (run.ground && stuck > 3) pressed = ['a']
    if (pressed.length) {
      hold = 16
      stuck = 0
    }
    if (hold > 0) {
      held.push('a')
      hold--
    }
    frame(run, held, pressed)
    if (run.clinging) clung++
    const step = Math.abs(run.hero.x - x)
    if (run.ground && !onBelt(run)) {
      if (wading && run.inJuice()) wade = Math.max(wade, step)
      else if (!run.inJuice()) dry = Math.max(dry, step)
    }
    stuck = run.ground && held.length && step < 0.2 ? stuck + 1 : 0
  }
  rest(run, 4)
  return { flooded, wade, dry, clung, pearl: run.pearls.has(code) }
}

function onBelt(run: PlumberRun) {
  const col = Math.floor(run.hero.x / TILE)
  const row = Math.floor((run.hero.y + HERO_TALL + 1) / TILE)
  const solid = run.solidAt(col, row)
  return solid === SOLID_BELT_LEFT || solid === SOLID_BELT_RIGHT
}

/** From the Pearl on the hall wall's crown, on east to the pressing floor. */
export function leaveVatHallWall(run: PlumberRun) {
  const hall = PRESSROOM_VAT_HALL
  walkTo(run, (hall.wall.to + 2) * TILE, [], 2.6, 600, 3)
  for (let i = 0; i < 120 && playing(run) && !run.ground; i++) frame(run)
  rest(run, 4)
}
