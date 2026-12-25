// Ways to get about that no legs have: a jetpack, a crouched leap that bounces, a
// tunnel, a tongue and a step through nothing. Each is a number of a build, like
// everything else somebody grows (mutations.ts), and each says here what it does
// with a body at one moment of a step; the match calls them and knows no more
// than that they are there. A page works its own body out by these same lines
// before the room service has answered, so whatever is said here about a body
// leans on nothing but that body, the maze and the buttons. What touches anybody
// else waits for the service (`m.guessing`).
import { CEILING, STEP, WALL } from './arena'
import type { Arena, Vec3 } from './arena'
import {
  DT,
  clamp,
  length,
  minus,
  partOf,
  plus,
  secs,
  times,
  unit,
} from './maths'
import { BODY, LIMITS, PACE } from './match'
import type { Fighter, Input, Match } from './match'
import type { Build } from './mutations'

/** Steps the button is held before it burns, metres a second up at the most, how hard it pushes, seconds of fuel (and how much more a rank), what is under it in metres (down, and how wide at the end), and what that does to them a second. */
export const JET = {
  after: 9,
  top: 7.2,
  lift: 40,
  fuel: 1.15,
  more: 0.5,
  reach: 3.8,
  wide: 1.5,
  hurts: 34,
  rank: 14,
  bang: 1.7,
  bangs: 16,
  bombs: 0.42,
  over: 2.2,
} as const
/** Steps that are still an ordinary jump, and until it is a full one; metres a second up and ahead that a full one adds (and a rank more); how much a floor and a wall give back, how fast somebody must be for that, and what a head gets. */
export const LEAP = {
  tap: 8,
  full: 42,
  up: 5.5,
  ups: 1.8,
  ahead: 5,
  aheads: 2,
  crouch: 0.72,
  floor: 0.62,
  wall: 0.86,
  kick: 6.5,
  from: 6,
  bounces: 1,
  rank: 2,
  head: 11.5,
  hurts: 30,
  hurtsMore: 10,
} as const
/** Steps the dash is held before somebody digs in, seconds under at the most (and a rank more), seconds until the next time, how fast that goes beside running, how high up they come, and what that does to whoever stands there. */
export const BURROW = {
  after: 14,
  lasts: 2.3,
  more: 0.9,
  every: 3.2,
  pace: 1.35,
  up: 8,
  wide: 2.3,
  rank: 0.35,
  hurts: 34,
  hurtsMore: 14,
  mound: 0.5,
} as const
/** Metres it reaches (and a rank more), seconds between two (and a rank less), after one that caught nothing, metres a second it pulls its owner and others, seconds at the most, how near is there, how far beside somebody it still sticks, and what it does. */
export const TONGUE = {
  reach: 16,
  more: 4,
  every: 3.2,
  less: 1,
  miss: 0.7,
  pace: 26,
  haul: 19,
  lasts: 1.1,
  near: 1.3,
  brings: 1.7,
  sticks: 0.3,
  hurts: 14,
  hurtsMore: 8,
  heavy: 1.6,
} as const
/** Metres somebody goes (and a rank more), seconds until what they left goes off, how wide and how hard. */
export const BLINK = {
  far: 5,
  more: 1.7,
  fuse: 0.45,
  wide: 2.5,
  rank: 0.3,
  hurts: 30,
  hurtsMore: 14,
  climbs: 1.25,
} as const
export const MOVES = { JET, LEAP, BURROW, TONGUE, BLINK } as const

/** Somebody who was somewhere a moment ago: it looks like them, and goes off. */
export type Echo = {
  id: number
  owner: number
  at: Vec3
  yaw: number
  size: number
  goesAt: number
  born: number
}

export const fuelOf = (build: Build) =>
  build.jet ? secs(JET.fuel + JET.more * build.jet) : 0
export const tongueEvery = (build: Build) =>
  TONGUE.every - TONGUE.less * (build.tongue - 1)
/** How far a crouch has got, from nought, an ordinary jump, to one. */
export const crouched = (f: Pick<Fighter, 'charge'>) =>
  clamp((f.charge - LEAP.tap) / (LEAP.full - LEAP.tap), 0, 1)
/** Whether somebody goes where no legs would take them just now: for eyes that would rather not come along. */
export const wild = (f: Fighter) =>
  !!(f.under || f.jet || f.tongue || f.hauled) ||
  f.leap >= 0 ||
  (!f.grounded && Math.abs(f.velocity[1]) > 8.5)

/** None of it, for whoever begins, or is through. */
export function rest(f: Fighter, build?: Build) {
  f.charge = f.jumpFor = f.dashFor = f.under = 0
  f.leap = -1
  f.jet = false
  f.tongue = f.hauled = null
  if (build) f.fuel = fuelOf(build)
}

// --- The leap ------------------------------------------------------------------
/** On a floor, for whoever has the legs: down while the button is, and up when it is let go. Says how much of a leap it is to be, or nothing yet. */
export function crouch(f: Fighter, input: Input, able: boolean): number | null {
  if (f.charge && (!input.jump || !f.grounded)) {
    const power = crouched(f)
    f.charge = 0
    return power
  }
  if (able && input.jump && f.grounded)
    f.charge = Math.min(LEAP.full, f.charge + 1)
  return null
}
/** Up and away, the way somebody was going. */
export function spring(f: Fighter, input: Input, build: Build, power: number) {
  if (power <= 0) return
  const push = Math.hypot(...input.move),
    ahead = power * (LEAP.ahead + LEAP.aheads * build.leap)
  f.velocity[1] += power * (LEAP.up + LEAP.ups * build.leap)
  if (push > 0.2) {
    f.velocity[0] += (input.move[0] / push) * ahead
    f.velocity[2] += (input.move[1] / push) * ahead
  }
  f.leap = LEAP.bounces + LEAP.rank * build.leap
}
/** Off a wall, back the way they came and up again. True if they had one left. */
export function kickOff(
  m: Match,
  f: Fighter,
  axis: 0 | 2,
  speed: number,
): boolean {
  if (f.leap <= 0 || Math.abs(speed) < LEAP.from * 0.7) return false
  const normal: Vec3 = [0, 0, 0]
  normal[axis] = speed > 0 ? -1 : 1
  f.leap--
  f.velocity[axis] = -speed * LEAP.wall
  f.velocity[1] = Math.max(f.velocity[1], LEAP.kick)
  bang(m, f, plus(partOf(f, 0.9), normal, -BODY.radius), normal)
  return true
}
/** Off a floor. Whoever holds the button lands instead, and crouches for the next one. */
export function rebound(
  m: Match,
  f: Fighter,
  input: Input,
  speed: number,
): boolean {
  if (f.leap <= 0 || speed < LEAP.from || input.jump) return false
  f.leap--
  f.velocity[1] = speed * LEAP.floor
  f.grounded = false
  f.jumps = 1
  bang(m, f, [...f.at], [0, 1, 0])
  return true
}
function bang(m: Match, f: Fighter, at: Vec3, normal: Vec3) {
  m.events.push({ type: 'bound', who: f.id, at, normal })
  const build = m.build(f)
  if (build.artillery)
    m.explode(
      plus(at, normal, 0.3),
      2.7 * (0.6 + 0.4 * f.size) * build.blast,
      36,
      f.id,
      'leap',
      [f.id],
      {},
      0,
    )
}
/** Down on somebody's head, and off it again; as many heads as there are in a row. */
export function headFirst(m: Match, f: Fighter, build: Build) {
  if (m.guessing || f.leap < 0 || !build.leap || f.velocity[1] > -2.5) return
  for (const o of m.state.fighters) {
    if (!o.alive || o === f || o.under || m.state.tick < o.safeUntil) continue
    const over = f.at[1] - o.at[1] - BODY.height * o.size
    if (
      over > 0.2 ||
      over < -0.75 * o.size ||
      Math.hypot(f.at[0] - o.at[0], f.at[2] - o.at[2]) >
        BODY.radius * (f.size + o.size) + 0.2
    )
      continue
    const hard = -f.velocity[1]
    f.at[1] = Math.min(
      CEILING - BODY.height * Math.max(1, f.size),
      o.at[1] + BODY.height * o.size + 0.2,
    )
    f.velocity[1] = LEAP.head
    f.leap = Math.max(1, f.leap)
    f.jumps = 1
    m.events.push({ type: 'stomp', who: o.id, by: f.id, at: partOf(o, 1.6) })
    m.hurt(
      o,
      LEAP.hurts + LEAP.hurtsMore * build.leap + hard,
      f.id,
      'leap',
      partOf(o, 1.6),
    )
    if (build.artillery)
      m.explode(
        partOf(o, 1.6),
        2.7 * build.blast,
        36,
        f.id,
        'leap',
        [f.id],
        {},
        0,
      )
    return
  }
}

// --- The jetpack -----------------------------------------------------------------
/** Burns for as long as the button is held in the air and there is anything left to burn; it fills up again on the ground. */
export function burn(
  m: Match,
  f: Fighter,
  input: Input,
  build: Build,
  able: boolean,
) {
  const most = fuelOf(build),
    on =
      able &&
      most > 0 &&
      input.jump &&
      !f.grounded &&
      f.jumpFor > JET.after &&
      f.fuel > 0
  if (on) {
    if (!f.jet) {
      m.events.push({ type: 'ignite', who: f.id, at: partOf(f, 0.6) })
      if (!m.guessing && m.due(f, 'ignite', 0.8))
        m.explode(
          partOf(f, 0.2),
          JET.bang * build.blast,
          JET.bangs + 6 * build.jet,
          f.id,
          'jet',
          [f.id],
          { fire: 1 },
          0,
        )
    }
    f.fuel--
    f.velocity[1] = Math.min(
      Math.max(f.velocity[1], JET.top),
      f.velocity[1] + JET.lift * DT,
    )
  } else if (f.grounded && f.fuel < most) f.fuel++
  f.fuel = Math.min(f.fuel, most)
  f.jet = on
}
/** What comes out of it, for whoever is under there. */
export function exhaust(m: Match, f: Fighter, build: Build) {
  if (!f.jet || m.guessing || m.state.phase !== 'live') return
  const from = partOf(f, 0.7),
    under = (at: Vec3, spare: number) => {
      const down = from[1] - at[1]
      return (
        down > -0.3 &&
        down < JET.reach &&
        Math.hypot(from[0] - at[0], from[2] - at[2]) <
          0.45 + spare + (JET.wide * Math.max(0, down)) / JET.reach &&
        m.arena.sees(from, at)
      )
    }
  for (const o of m.state.fighters) {
    if (!o.alive || o === f || o.under) continue
    const chest = partOf(o, 1)
    if (
      under(chest, BODY.radius * o.size) &&
      m.hurt(o, (JET.hurts + JET.rank * build.jet) * DT, f.id, 'jet', chest)
    )
      m.afflict(o, { fire: 1 }, f.id)
  }
  for (const list of [m.state.turrets, m.state.traps])
    for (const t of list)
      if (t.owner !== f.id && under(plus(t.at, [0, 0.4, 0]), 0.3))
        t.health -= 60 * DT
  // A bomb bay, for whoever has something to put in it.
  if (
    build.bomber &&
    f.at[1] - m.ground(f.at[0], f.at[2], 0.1, f.at[1]) > JET.over &&
    m.due(f, 'bomb', JET.bombs)
  ) {
    m.launch(f, 'bit', partOf(f, 0.3), [0, -1, 0], 5, {
      size: 0.4,
      damage: 42,
      gravity: 20,
      life: 2.5,
      bounces: 0,
      pierce: 0,
      blast: 2.5 * build.blast,
      fire: !!build.mineFire,
      quiet: true,
      gen: 1,
    })
  }
}

// --- The tunnel --------------------------------------------------------------------
/** Whether there is earth here to dig in: under any wall but the outer one, and through the drains in that. */
const earth = (a: Arena, x: number, z: number) => {
  for (const dx of [-BODY.radius, BODY.radius])
    for (const dz of [-BODY.radius, BODY.radius]) {
      const c = a.column(x + dx),
        r = a.row(z + dz)
      if (
        (c <= 0 || r <= 0 || c >= a.columns - 1 || r >= a.rows - 1) &&
        !a.isDrain(c, r)
      )
        return false
    }
  return true
}
/** The nearest place to come up in: right here, unless there is a wall on it. */
export function way(a: Arena, at: Vec3, most = Infinity): Vec3 | null {
  const c = a.column(at[0]),
    r = a.row(at[2])
  let best: Vec3 | null = null,
    least = most
  for (let i = c - 3; i <= c + 3; i++)
    for (let j = r - 3; j <= r + 3; j++) {
      if (
        i < 0 ||
        j < 0 ||
        i >= a.columns ||
        j >= a.rows ||
        a.height(i, j) >= WALL
      )
        continue
      const mid = a.middle(i, j),
        x = clamp(
          at[0],
          mid[0] - 1 + BODY.radius + 0.01,
          mid[0] + 1 - BODY.radius - 0.01,
        ),
        z = clamp(
          at[2],
          mid[2] - 1 + BODY.radius + 0.01,
          mid[2] + 1 - BODY.radius - 0.01,
        ),
        far = Math.hypot(x - at[0], z - at[2])
      if (far < least) {
        least = far
        best = [x, a.height(i, j), z]
      }
    }
  // Somebody who does fit where they are stays there.
  const here = a.floor(at[0], at[2], BODY.radius, at[1])
  if (
    best &&
    a.height(c, r) < WALL &&
    !a.blocked(at[0], at[2], BODY.radius, here)
  )
    return [at[0], here, at[2]]
  return best
}
export function dive(m: Match, f: Fighter, build: Build) {
  f.under = m.state.tick + secs(BURROW.lasts + BURROW.more * (build.burrow - 1))
  f.dashUntil = Math.min(f.dashUntil, m.state.tick)
  f.velocity[1] = 0
  f.leap = -1
  f.charge = 0
  f.jet = false
  // Nothing burns down there, and it wipes off.
  f.burnUntil =
    f.acidUntil =
    f.slimedUntil =
      Math.min(m.state.tick, f.burnUntil)
  m.events.push({ type: 'dive', who: f.id, at: [...f.at] })
}
/** One step of somebody under the floor. They go on for as long as they hold the button, and as long as there is a wall over them. */
export function dig(
  m: Match,
  f: Fighter,
  input: Input,
  build: Build,
  live: boolean,
) {
  const {
      arena,
      state: { tick },
    } = m,
    v = f.velocity,
    run = PACE.run * build.pace * BURROW.pace
  for (const [i, n] of [
    [0, 0],
    [2, 1],
  ] as const) {
    v[i] += clamp(
      input.move[n] * run - v[i],
      -PACE.ground * DT,
      PACE.ground * DT,
    )
    const to: Vec3 = [...f.at]
    to[i] += v[i] * DT
    if (earth(arena, to[0], to[2])) f.at[i] = to[i]
    else v[i] = 0
  }
  const from: Vec3 = [...f.at]
  if (arena.wrap(f.at))
    m.events.push({ type: 'drain', who: f.id, from, to: [...f.at] })
  const h = arena.height(arena.column(f.at[0]), arena.row(f.at[2]))
  if (h < WALL) f.at[1] += clamp(h - f.at[1], -12 * DT, 12 * DT)
  v[1] = 0
  f.grounded = true
  f.jumps = 0
  const over = tick >= f.under || !live
  if (!over && input.dash && !input.jump) return
  const out = way(arena, f.at, over ? Infinity : 0.45)
  if (!out) {
    if (over) f.under = tick + 1
    return
  }
  surface(m, f, build, out, live)
}
function surface(m: Match, f: Fighter, build: Build, at: Vec3, live: boolean) {
  const { state } = m
  f.at = at
  f.under = 0
  f.diveAt = state.tick + secs(BURROW.every)
  // The button is still down as often as not: that is not a new one.
  f.dashFor = 0
  f.held.dash = f.held.jump = true
  if (!live) return
  f.velocity[1] = BURROW.up
  f.grounded = false
  f.jumps = 1
  m.events.push({ type: 'surface', who: f.id, at: [...at] })
  m.explode(
    plus(at, [0, 0.3, 0]),
    (BURROW.wide + BURROW.rank * build.burrow) * build.blast,
    BURROW.hurts + BURROW.hurtsMore * build.burrow,
    f.id,
    'burrow',
    [f.id],
    {},
    0,
  )
  if (build.ambush && !m.guessing) m.plantTurret(f, at)
}
/** Somebody has hit the earth over them, and here they are, with nothing ready. */
export function unearth(m: Match, f: Fighter, by: number) {
  const { state } = m
  f.at = way(m.arena, f.at) ?? f.at
  f.under = 0
  f.diveAt = state.tick + secs(BURROW.every * 1.4)
  f.dashFor = 0
  f.velocity = [0, 4.5, 0]
  f.grounded = false
  f.jumps = 1
  f.shotAt = Math.max(f.shotAt, state.tick + secs(0.35))
  m.events.push({ type: 'unearth', who: f.id, by, at: [...f.at] })
}

// --- The tongue ----------------------------------------------------------------------
/** Out it goes, to whoever or whatever is first in its way. */
export function lick(m: Match, f: Fighter, build: Build) {
  const {
      arena,
      state: { tick },
    } = m,
    from = partOf(f, 1.35),
    reach = TONGUE.reach + TONGUE.more * (build.tongue - 1),
    hit = arena.trace(from, f.aim, reach)
  let far = hit.distance + 0.2,
    prey: Fighter | undefined
  for (const o of m.state.fighters) {
    if (!o.alive || o.id === f.id || o.under || tick < o.safeUntil) continue
    // The nearest point of them to the line, from their shins to their hat.
    const along = minus(partOf(o, 1), from),
      t = along[0] * f.aim[0] + along[1] * f.aim[1] + along[2] * f.aim[2],
      y = clamp(
        from[1] + f.aim[1] * t,
        o.at[1] + 0.2,
        o.at[1] + BODY.height * o.size,
      ),
      off = Math.hypot(
        from[0] + f.aim[0] * t - o.at[0],
        from[1] + f.aim[1] * t - y,
        from[2] + f.aim[2] * t - o.at[2],
      )
    if (t > 0.4 && t < far && off < BODY.radius * o.size + TONGUE.sticks) {
      far = t
      prey = o
    }
  }
  const to = prey ? partOf(prey, 1) : hit.at,
    got = !!prey || hit.hit
  f.tongueAt = tick + secs(got ? tongueEvery(build) : TONGUE.miss)
  m.events.push({ type: 'tongue', who: f.id, from, to: [...to], got })
  if (!prey) {
    if (hit.hit) hold(f, plus(hit.at, hit.normal, 0.1), tick)
    return
  }
  // On somebody else, only the room service knows whether they really stood there.
  if (m.guessing) return
  m.events.push({ type: 'lick', who: prey.id, by: f.id, at: [...to] })
  // Somebody much bigger stays where they are, and it is the other one who comes.
  if (prey.size > f.size * TONGUE.heavy) hold(f, to, tick)
  else {
    prey.hauled = { by: f.id, until: tick + secs(TONGUE.lasts) }
    prey.tongue = null
    prey.dashUntil = Math.min(prey.dashUntil, tick)
    prey.shotAt = Math.max(prey.shotAt, tick + secs(0.25))
  }
  m.hurt(
    prey,
    TONGUE.hurts + TONGUE.hurtsMore * build.tongue,
    f.id,
    'tongue',
    to,
  )
}
const hold = (f: Fighter, at: Vec3, tick: number) => {
  f.tongue = { at, until: tick + secs(TONGUE.lasts) }
  f.leap = -1
  f.jet = false
  f.dashUntil = Math.min(f.dashUntil, tick)
}
/** Being pulled, by one's own tongue or somebody else's: says whether that is what this step does. A jump lets go of one's own. */
export function reel(m: Match, f: Fighter, jump: boolean): boolean {
  const { tick } = m.state
  if (f.hauled) {
    const by = m.fighter(f.hauled.by),
      to = by && m.arena.apart(f.at, by.at),
      far = to ? Math.hypot(to[0], to[2]) : 0
    if (
      !by?.alive ||
      !to ||
      tick >= f.hauled.until ||
      far < TONGUE.brings * Math.max(1, by.size)
    ) {
      f.hauled = null
      f.velocity = times(f.velocity, 0.25)
      return false
    }
    const go = unit([to[0], to[1] + 0.35, to[2]])
    f.velocity = times(go, TONGUE.haul)
    f.grounded = false
    return true
  }
  if (!f.tongue) return false
  const to = minus(f.tongue.at, partOf(f, 1)),
    far = length(to)
  if (jump || tick >= f.tongue.until || far < TONGUE.near) {
    // Whatever speed there is stays, and a little hop is enough for the top of a wall.
    const up = f.tongue.at[1] - f.at[1] > 0.6 || jump ? 7 : 2
    f.tongue = null
    f.velocity = times(f.velocity, 0.72)
    f.velocity[1] = Math.max(f.velocity[1], up)
    f.leap = Math.max(0, f.leap)
    f.jumps = 1
    f.grounded = false
    return false
  }
  f.velocity = times(unit(to), TONGUE.pace)
  f.grounded = false
  return true
}

// --- The step through nothing -----------------------------------------------------------
/** As far along as there is room, up a ledge if need be, and never through a wall. */
export function blinkTo(
  a: Arena,
  at: Vec3,
  [x, z]: readonly [number, number],
  far: number,
): Vec3 {
  const to: Vec3 = [...at],
    next: Vec3 = [...at]
  for (let gone = 0.2; gone <= far + 1e-6; gone += 0.2) {
    next[0] = at[0] + x * gone
    next[2] = at[2] + z * gone
    if (a.blocked(next[0], next[2], BODY.radius, to[1] + BLINK.climbs - STEP))
      break
    to[0] = next[0]
    to[2] = next[2]
    to[1] = Math.max(
      to[1],
      a.floor(next[0], next[2], BODY.radius, to[1] + BLINK.climbs - STEP),
    )
  }
  // Whoever went over something and off it again is let down gently.
  if (to[1] > at[1])
    to[1] = Math.max(at[1], a.floor(to[0], to[2], BODY.radius, to[1]))
  return to
}
export function blink(m: Match, f: Fighter, build: Build) {
  const { state, arena } = m,
    from: Vec3 = [...f.at],
    to = blinkTo(
      arena,
      f.at,
      f.dashWay,
      BLINK.far + BLINK.more * (build.blink - 1),
    )
  f.at = to
  arena.wrap(f.at)
  f.velocity[0] = f.dashWay[0] * PACE.run
  f.velocity[2] = f.dashWay[1] * PACE.run
  f.velocity[1] = Math.max(0, f.velocity[1])
  if (build.phase) f.safeUntil = Math.max(f.safeUntil, state.tick + 14)
  m.events.push({ type: 'blink', who: f.id, from, to: [...f.at] })
  if (m.guessing || state.phase !== 'live') return
  if (state.echoes.length >= LIMITS.echoes) state.echoes.shift()
  state.echoes.push({
    id: state.nextId++,
    owner: f.id,
    at: from,
    yaw: f.yaw,
    size: f.size,
    born: state.tick,
    goesAt: state.tick + secs(BLINK.fuse),
  })
}
export function runEchoes(m: Match) {
  const { state } = m
  for (const e of [...state.echoes]) {
    if (state.tick < e.goesAt) continue
    state.echoes.splice(state.echoes.indexOf(e), 1)
    const owner = m.fighter(e.owner)
    if (!owner?.alive) continue
    const build = m.build(owner)
    m.explode(
      plus(e.at, [0, 0.9 * e.size, 0]),
      (BLINK.wide + BLINK.rank * build.blink) * build.blast,
      BLINK.hurts + BLINK.hurtsMore * build.blink,
      e.owner,
      'echo',
      [e.owner],
      build.hot ? { fire: 1 } : {},
      0,
    )
  }
}
