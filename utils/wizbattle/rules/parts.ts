// What a shot is made of. Every power over shots is a number of one or more of
// these parts, any number of parts go together, and no part knows of another:
// each says only what it does at a moment of a shot's life, and the match calls
// them all, in the order they stand in here. So a mutation that mixes parts that
// exist is a row of numbers in mutations.ts, and a new kind of part is one entry
// here; the match itself changes for neither.
//
// The moments: `leave` (out of the hand), `drift` and `fly` (every step), `hit`
// (somebody was hurt by it), `stay` (it would be over, unless a part has other
// plans) and `end` (it is over, and this is what is left behind).
import type { Vec3 } from './arena'
import type { Cause, Fighter, Match, Shot } from './match'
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
import { between, roll } from './random'

export type Group =
  | 'trajectory'
  | 'multiplication'
  | 'payload'
  | 'impact'
  | 'persistence'
  | 'transformation'
  | 'physics'
/** Whose shots have it: only those out of a hand, those of turrets and buddies too, or also the little ones that come out of others. */
export type By = 'hand' | 'gun' | 'any'
/** How a shot came to be over: against the maze, against somebody, or out of time in the air. */
export type How = 'wall' | 'body' | 'time'
export type Rule = {
  group: Group
  by: By
  /** The most of it anybody can have. */
  most: number
  leave?(m: Match, s: Shot, owner: Fighter, k: number, nth: number): void
  /** Metres a second beside its own way. */
  drift?(m: Match, s: Shot, k: number): Vec3
  fly?(m: Match, s: Shot, owner: Fighter, k: number): void
  hit?(m: Match, s: Shot, owner: Fighter, k: number, o: Fighter): void
  /** True when it is not over after all. */
  stay?(
    m: Match,
    s: Shot,
    owner: Fighter,
    k: number,
    how: How,
    normal: Vec3,
  ): boolean
  end?(
    m: Match,
    s: Shot,
    owner: Fighter,
    k: number,
    how: How,
    normal: Vec3,
  ): void
}

const age = (m: Match, s: Shot) => m.state.tick - s.born
/** Now and then, for each owner: whether it is time again, and if so not for another so many seconds. */
const due = (m: Match, owner: Fighter, what: string, every: number) => {
  if (m.state.tick < (owner.ready[what] ?? 0)) return false
  owner.ready[what] = m.state.tick + secs(every)
  return true
}
/** Going off where it is, with everything in it. */
const goOff = (
  m: Match,
  s: Shot,
  size: number,
  damage: number,
  cause: Cause = 'blast',
) =>
  m.explode(
    s.at,
    size,
    damage,
    s.owner,
    cause,
    [],
    s.parts,
    s.parts.puddle ?? 0,
  )

export const HANG = { out: 4.5, sees: 9, slow: 0.8 } as const
export const STICKY = { lasts: 9, near: 1.7, size: 1.9, damage: 16 } as const
export const FLIES = {
  every: 0.45,
  lasts: 4.5,
  pace: 9.5,
  sees: 15,
  damage: 6,
} as const
export const ORBIT = { wide: 1.75, lasts: 1.7 } as const
export const PULL = { reach: 2.5, more: 0.8, speed: 26 } as const

export const PARTS = {
  // --- Trajectory: the way it goes ---------------------------------------------------
  /** How often it bounces is counted down on the shot itself; these are what a bounce does to it. */
  bounceDamage: { group: 'trajectory', by: 'gun', most: 2 },
  bounceSpeed: { group: 'trajectory', by: 'gun', most: 1 },
  /** After a bounce it turns toward somebody. */
  bank: { group: 'trajectory', by: 'gun', most: 2 },
  homing: {
    group: 'trajectory',
    by: 'gun',
    most: 3,
    fly(m, s, _, k) {
      if (s.mode !== 'fly' || (m.state.tick + s.id) % 3) return
      const prey = m.nearest(s.at, s.owner, 13, s.struck)
      if (prey) m.lean(s, prey, k * 0.082)
    },
  },
  /** Round and round its own way, wide enough to be hard to step out of. */
  spiral: {
    group: 'trajectory',
    by: 'gun',
    most: 3,
    drift(m, s, k) {
      const [x, y, z] = s.velocity,
        f = Math.hypot(x, z) || 1,
        l = length(s.velocity) || 1,
        turn = age(m, s) * DT * 13 + s.id * 2.4,
        wide = (0.32 + 0.24 * k) * 13 * Math.min(1, age(m, s) / 10)
      const c = Math.cos(turn) * wide,
        q = Math.sin(turn) * wide
      return [
        (z / f) * c + ((x * y) / (f * l)) * q,
        (-f / l) * q,
        (-x / f) * c + ((z * y) / (f * l)) * q,
      ]
    },
  },
  /** It comes back, through everybody, and if there is more of it goes out again. */
  home: {
    group: 'trajectory',
    by: 'hand',
    most: 3,
    leave(_, s, __, k) {
      s.trips = k
    },
    fly(m, s) {
      if (s.mode === 'fly' && s.trips > 0 && age(m, s) >= secs(0.55))
        turnBack(m, s)
    },
    stay(m, s, _, __, how, normal) {
      // Nobody stops it, not on its way out and not on its way back.
      if (how === 'body') return s.mode === 'back' || s.trips > 0
      if (s.mode === 'back' || s.trips <= 0) return false
      if (how === 'wall' && s.blast > 0) goOff(m, s, s.blast, s.damage)
      if (how === 'wall')
        m.events.push({
          type: 'bounce',
          at: [...s.at],
          normal,
          kind: s.kind,
          by: s.owner,
          fire: false,
          bounced: 1,
          size: s.size,
        })
      m.leaves(s, how, normal)
      turnBack(m, s)
      return true
    },
  },
  /** Every so many shots there is one more, which goes round its owner first and leaves for wherever they point by then. */
  orbit: {
    group: 'trajectory',
    by: 'hand',
    most: 3,
    leave(m, s, owner, k, nth) {
      // One more than there would have been: nobody shoots less for having friends.
      if (nth || owner.shots % (5 - k)) return
      const lasts = secs(ORBIT.lasts + 0.5 * k)
      m.another(s, {
        mode: 'orbit',
        modeUntil: m.state.tick + lasts,
        until: s.until + lasts,
        pierce: s.pierce + 1,
      })
    },
    fly(m, s, owner) {
      if (s.mode !== 'orbit') return
      if (m.state.tick >= s.modeUntil || !owner.alive) {
        s.mode = 'fly'
        s.velocity = times(owner.aim, s.pace)
        s.struck = []
        if (m.arena.solid(...s.at)) s.at = partOf(owner, 1.2)
        return
      }
      const turn = m.state.tick * 0.17 + s.id * 1.9,
        wide = ORBIT.wide * Math.max(1, owner.size) + s.size * 0.4
      s.at = plus(partOf(owner, 1), [
        Math.sin(turn) * wide,
        0.25 * Math.sin(turn * 2),
        Math.cos(turn) * wide,
      ])
      m.arena.wrap(s.at)
      s.velocity = [Math.cos(turn) * s.pace, 0, -Math.sin(turn) * s.pace]
      if (m.state.tick % 30 === s.id % 30) s.struck = []
    },
  },

  // --- Multiplication: how many it becomes -------------------------------------------
  /** Two of them after a bounce. How often is counted down on the shot. */
  split: {
    group: 'multiplication',
    by: 'gun',
    most: 3,
    leave(_, s, __, k) {
      s.split = k
    },
  },
  /** They split in three, and what they split into is as strong as the first. */
  pit: { group: 'multiplication', by: 'gun', most: 1 },
  /** What splits off is on fire too. */
  cluster: { group: 'multiplication', by: 'gun', most: 1 },
  /** Two of them in the middle of the air, and again. */
  branch: {
    group: 'multiplication',
    by: 'hand',
    most: 3,
    leave(_, s, __, k) {
      s.branch = k
    },
    fly(m, s) {
      if (
        s.branch <= 0 ||
        s.mode !== 'fly' ||
        age(m, s) < secs(Math.min(0.14, 2.6 / s.pace)) * (s.gen + 1) ||
        m.guessing
      )
        return
      s.branch--
      const turn = 0.11 + 0.03 * s.gen,
        [x, y, z] = s.velocity,
        c = Math.cos(turn),
        q = Math.sin(turn)
      if (m.twin(s, [x * c + z * q, y, z * c - x * q], 0.72)) {
        s.velocity = [x * c - z * q, y, z * c + x * q]
        s.damage *= 0.72
      }
    },
  },
  /** A handful of little ones where it ends. */
  burst: {
    group: 'multiplication',
    by: 'gun',
    most: 8,
    end(m, s, owner, k, how, normal) {
      if (how === 'time' || m.state.phase !== 'live') return
      const hot = !!s.parts.fire && !!s.parts.fireworks,
        from = plus(s.at, normal, 0.15),
        size = clamp(s.size * 0.6, 0.16, 0.5),
        damage = 5 + s.damage * 0.12
      m.events.push({ type: 'burst', at: from, by: s.owner, fire: hot })
      m.brood(owner, k, s.gen + 1, (i, share) => {
        const turn = ((i + roll(m.state.dice)) / k) * Math.PI * 2,
          way = unit(
            plus(
              [Math.sin(turn), between(m.state.dice, 0.1, 0.9), Math.cos(turn)],
              normal,
              1.2,
            ),
          )
        m.launch(owner, 'bit', from, way, 15, {
          size: size * Math.cbrt(share),
          damage: damage * share,
          gravity: 9,
          life: 1.3,
          bounces: 2,
          pierce: 0,
          blast: hot ? 1.4 : 0,
          fire: hot,
          quiet: true,
          gen: s.gen + 1,
        })
      })
    },
  },
  fireworks: { group: 'multiplication', by: 'gun', most: 1 },

  // --- Payload: what is in it --------------------------------------------------------
  /** Only in a shot that is on fire: how fiercely whoever it hits burns. */
  fire: { group: 'payload', by: 'any', most: 6 },
  /** Seconds that the floor burns where something of this goes off. */
  puddle: { group: 'payload', by: 'any', most: 9 },
  chill: { group: 'payload', by: 'any', most: 6 },
  acid: {
    group: 'payload',
    by: 'any',
    most: 3,
    end(m, s, owner, k, how) {
      if (how !== 'time' && due(m, owner, 'acid', 0.7))
        m.soak(owner, s.at, 0.8 + 0.15 * k, 2 + 0.6 * k, { acid: k })
    },
  },
  slime: {
    group: 'payload',
    by: 'any',
    most: 3,
    end(m, s, owner, k, how) {
      if (how !== 'time' && due(m, owner, 'slime', 0.5))
        m.soak(owner, s.at, 1 + 0.2 * k + 0.4 * s.size, 3.5 + 1.2 * k, {
          slime: k,
        })
    },
  },
  /** Lightning, from whoever is hit to so many more. */
  chain: {
    group: 'payload',
    by: 'any',
    most: 6,
    hit(m, s, _, k, o) {
      m.jumpOn(s, k, o)
    },
  },
  far: { group: 'payload', by: 'gun', most: 1 },
  freeze: { group: 'payload', by: 'any', most: 1 },
  /** Everything that is not nailed down comes along: people, mines, cubes and other people's shots. */
  pull: {
    group: 'payload',
    by: 'hand',
    most: 4,
    fly(m, s, owner, k) {
      // Not every little one of a crowd drags the maze along with it.
      if (m.guessing || s.gen > 1 || (m.state.tick + s.id) % 2) return
      const reach = PULL.reach + PULL.more * k,
        on = s.mode === 'back' || s.mode === 'orbit' ? 1.4 : 1
      for (const o of m.state.fighters) {
        if (!o.alive || o === owner || m.state.tick < o.safeUntil) continue
        const way = minus(s.at, partOf(o, 1)),
          far = length(way)
        if (far > reach || far < 0.2 || !m.arena.sees(s.at, partOf(o, 1)))
          continue
        // Toward it, and the way it is going.
        const to = unit(plus(unit(way), unit(s.velocity), 0.8)),
          go = PULL.speed * on * (1 - (0.5 * far) / reach) * DT * 2 * 3
        if (Math.hypot(o.velocity[0], o.velocity[2]) < 19) {
          o.velocity[0] += to[0] * go
          o.velocity[2] += to[2] * go
        }
        if (way[1] > 0.6 && o.velocity[1] < 5) {
          o.velocity[1] += 1.6
          o.grounded = false
        }
      }
      const step = times(s.velocity, DT * 2 * 0.8)
      for (const list of [m.state.mines, m.state.cubes] as { at: Vec3 }[][])
        for (const thing of list)
          if (length(minus(s.at, thing.at)) < reach) m.shove(thing, step)
      for (const o of m.state.shots)
        if (
          o.owner !== s.owner &&
          o.mode !== 'stuck' &&
          length(minus(s.at, o.at)) < reach
        ) {
          const pace = length(o.velocity)
          o.velocity = times(
            unit(plus(unit(o.velocity), unit(minus(s.at, o.at)), 0.16)),
            pace,
          )
        }
    },
  },

  // --- Impact: what it does to whoever it hits ---------------------------------------
  knock: {
    group: 'impact',
    by: 'any',
    most: 3,
    hit(m, s, _, k, o) {
      const push = unit(s.velocity),
        hard = 7 + 6 * k
      o.velocity[0] += push[0] * hard
      o.velocity[2] += push[2] * hard
      o.velocity[1] = Math.max(o.velocity[1], 2.5 + 1.2 * k)
      o.grounded = false
      // Any wall they meet on the way counts too.
      o.ready.thrown = m.state.tick + secs(0.6)
      o.thrownBy = s.owner
      if (due(m, o, 'knocked', 0.4))
        m.events.push({
          type: 'knock',
          who: o.id,
          by: s.owner,
          at: [...s.at],
          way: push,
        })
    },
  },
  /** Somewhere else, all of a sudden. */
  warp: {
    group: 'impact',
    by: 'gun',
    most: 2,
    hit(m, s, _, k, o) {
      if (o.alive && due(m, o, 'warped', 3.2 - 0.6 * k))
        m.elsewhere(o, 4 + 2 * k, s.owner)
    },
  },
  blind: {
    group: 'impact',
    by: 'any',
    most: 3,
    hit(m, s, _, k, o) {
      if (!o.alive || !due(m, o, 'blinded', 4.5)) return
      o.blindUntil = m.state.tick + secs(0.9 + 0.5 * k)
      m.events.push({
        type: 'blind',
        who: o.id,
        by: s.owner,
        at: partOf(o, 1.55),
      })
    },
  },
  shrink: {
    group: 'impact',
    by: 'any',
    most: 6,
    hit(m, s, _, k, o) {
      if (!o.alive || s.kind === 'meteor') return
      if (m.state.tick >= o.shrunkUntil)
        m.events.push({
          type: 'shrunk',
          who: o.id,
          by: s.owner,
          at: partOf(o, 1),
        })
      o.shrunkUntil = Math.max(o.shrunkUntil, m.state.tick + secs(k))
    },
  },
  pop: {
    group: 'impact',
    by: 'any',
    most: 3,
    hit(m, s, owner, k) {
      if (!s.blast && s.kind !== 'meteor' && due(m, owner, 'pop', 0.15))
        m.explode(
          s.at,
          1 + 0.3 * k,
          4 + 4 * k,
          owner.id,
          'pop',
          [owner.id],
          {},
          0,
        )
    },
  },
  /** The ceiling has something to say about it too. */
  weather: {
    group: 'impact',
    by: 'gun',
    most: 3,
    hit(m, _, owner, k, o) {
      if (
        m.state.phase !== 'live' ||
        !due(m, owner, 'weather', [2.4, 1.5, 0.9][k - 1] ?? 0.9)
      )
        return
      const x = o.at[0] + o.velocity[0] * 0.3,
        z = o.at[2] + o.velocity[2] * 0.3,
        clear = !m.arena.solid(x, 1.2, z)
      m.launch(
        owner,
        'meteor',
        [clear ? x : o.at[0], m.sky, clear ? z : o.at[2]],
        [0, -1, 0],
        17,
        {
          size: 0.95 + 0.15 * k,
          damage: 24,
          gravity: 6,
          life: 1.4,
          bounces: 0,
          pierce: 0,
          blast: 2.3 * m.build(owner).blast,
          fire: true,
        },
      )
    },
  },
  thunder: { group: 'impact', by: 'any', most: 1 },
  /** It goes off wherever it ends. */
  fuse: {
    group: 'impact',
    by: 'hand',
    most: 4,
    leave(m, s, owner, k) {
      s.blast = Math.max(s.blast, (1.25 + 0.4 * k) * m.build(owner).blast)
    },
  },
  /** A fireball that goes off at every wall. */
  molten: { group: 'impact', by: 'gun', most: 1 },

  // --- Persistence: what stays about -------------------------------------------------
  /** One that misses sticks, and waits. */
  sticky: {
    group: 'persistence',
    by: 'hand',
    most: 3,
    stay(m, s, _, k, how, normal) {
      if (how !== 'wall' || s.mode === 'stuck' || m.guessing) return false
      const mine = m.state.shots.filter(
        (o) => o.owner === s.owner && o.mode === 'stuck',
      )
      if (mine.length >= 3 + 3 * k) mine[0]!.modeUntil = 0
      s.mode = 'stuck'
      s.modeUntil = m.state.tick + secs(STICKY.lasts)
      s.until = s.modeUntil + 2
      s.born = m.state.tick
      s.velocity = times(normal, 0.001)
      s.gravity = 0
      m.events.push({
        type: 'splat',
        at: [...s.at],
        normal: [...normal],
        kind: s.kind,
        by: s.owner,
        size: s.size * 0.6,
      })
      return true
    },
    fly(m, s, _, k) {
      if (s.mode !== 'stuck' || age(m, s) < secs(0.3)) return
      const { tick } = m.state
      if (
        tick < s.modeUntil &&
        ((tick + s.id) % 4 ||
          !m.state.fighters.some(
            (o) =>
              o.alive &&
              o.id !== s.owner &&
              tick >= o.safeUntil &&
              length(minus(partOf(o, 0.8), s.at)) <
                STICKY.near + 0.2 * k + 0.3 * o.size &&
              m.arena.sees(plus(s.at, unit(s.velocity), 0.2), partOf(o, 0.9)),
          ))
      )
        return
      goOff(
        m,
        s,
        Math.max(STICKY.size + 0.25 * k, s.blast),
        STICKY.damage + s.damage * 1.1,
      )
      m.finishOff(s, 'wall', unit(s.velocity))
    },
  },
  /** A cloud of whatever is in it, and if there is nothing in it of something worse. */
  gas: {
    group: 'persistence',
    by: 'hand',
    most: 3,
    end(m, s, owner, k) {
      if (!due(m, owner, 'gas', 0.55)) return
      const { fire, chill, acid, slime } = s.parts,
        load = {
          ...(fire ? { fire } : {}),
          ...(chill ? { chill } : {}),
          ...(acid ? { acid } : {}),
          ...(slime ? { slime } : {}),
        }
      m.soak(
        owner,
        s.at,
        1.35 + 0.3 * k + 0.3 * s.size,
        2.4 + 0.9 * k,
        Object.keys(load).length ? { ...load, gas: 1 } : { gas: 1 + 0.6 * k },
        2.3,
      )
    },
  },
  /** It goes after people by itself, and hovers while there is nobody about. */
  hunt: {
    group: 'persistence',
    by: 'any',
    most: 1,
    fly(m, s) {
      const { tick, dice } = m.state,
        t = tick + s.id * 5
      if (t % 45 === 0) s.struck = []
      if (t % 7) return
      const prey = m.guessing
          ? null
          : m.nearest(s.at, s.owner, FLIES.sees, s.struck),
        [x, y, z] = s.velocity
      if (prey) {
        const to = unit(minus(partOf(prey, 1.2), s.at))
        s.velocity = [
          x * 0.55 + to[0] * s.pace * 0.6 + between(dice, -1, 1),
          y * 0.55 + to[1] * s.pace * 0.6 + between(dice, -0.8, 0.8),
          z * 0.55 + to[2] * s.pace * 0.6 + between(dice, -1, 1),
        ]
      } else {
        const floor = m.arena.floor(s.at[0], s.at[2], 0.1, s.at[1])
        s.velocity = [
          x * 0.8 + between(dice, -1.4, 1.4),
          y * 0.6 + clamp(floor + 1.7 - s.at[1], -1, 1),
          z * 0.8 + between(dice, -1.4, 1.4),
        ]
      }
    },
  },

  // --- Transformation: what one that misses turns into -------------------------------
  flies: {
    group: 'transformation',
    by: 'hand',
    most: 3,
    end(m, s, owner, k, how, normal) {
      if (
        how === 'body' ||
        m.state.phase !== 'live' ||
        s.gen > 3 ||
        !due(m, owner, 'flies', FLIES.every)
      )
        return
      const mine = m.state.shots.filter(
          (o) => o.owner === s.owner && o.kind === 'fly',
        ),
        from = plus(s.at, normal, 0.3)
      if (mine.length >= 2 + 2 * k) mine[0]!.until = 0
      m.launch(owner, 'fly', from, unit(plus(normal, [0, 1, 0], 0.5)), 4, {
        size: 0.24,
        damage: FLIES.damage + 1.5 * k + 0.08 * s.damage,
        gravity: 0,
        life: (FLIES.lasts + 1.2 * k) * (1 + (s.parts.flyLife ?? 0)),
        bounces: 99,
        pierce: 99,
        blast: 0,
        fire: !!s.parts.fire,
        quiet: true,
        gen: s.gen + 1,
        more: { hunt: 1 },
        pace: FLIES.pace,
      })
      m.events.push({ type: 'hatch', by: s.owner, at: from })
    },
  },
  flyLife: { group: 'transformation', by: 'hand', most: 2 },
  teeth: {
    group: 'transformation',
    by: 'hand',
    most: 3,
    end(m, s, owner, k, how, normal) {
      if (
        how !== 'wall' ||
        normal[1] < 0 ||
        m.state.phase !== 'live' ||
        !due(m, owner, 'teeth', 1.1)
      )
        return
      m.bitingAt(owner, s.at, normal, 2 + 2 * k, 14 + 5 * k)
    },
  },
  slabs: {
    group: 'transformation',
    by: 'hand',
    most: 3,
    end(m, s, owner, k, how, normal) {
      if (
        how === 'body' ||
        normal[1] < 0 ||
        m.state.phase !== 'live' ||
        !due(m, owner, 'slabs', 0.4)
      )
        return
      m.lay(
        owner,
        s.at,
        normal,
        (1 + 0.25 * k + 0.45 * s.size) * (1 + (s.parts.slabWide ?? 0)),
        7 + 3 * k,
        3 + 2 * k,
        s.parts.slime ?? 0,
        s.parts.slabSpring ?? 0,
      )
    },
  },
  slabWide: { group: 'transformation', by: 'hand', most: 2 },
  slabSpring: { group: 'transformation', by: 'hand', most: 1 },

  // --- Physics: how it behaves on the way --------------------------------------------
  swell: {
    group: 'physics',
    by: 'gun',
    most: 6,
    fly(m, s, _, k) {
      if (s.mode === 'fly' || s.mode === 'back')
        m.swell(s, 1 + k * DT, 1 + 0.35 * k * DT)
    },
  },
  /** By how much every bounce makes it bigger. */
  snowball: { group: 'physics', by: 'gun', most: 1 },
  /** Leaves a drain hanging where it ends. */
  hole: {
    group: 'physics',
    by: 'hand',
    most: 3,
    end(m, s, owner, k, how, normal) {
      if (how !== 'time' && due(m, owner, 'hole', [6, 4.5, 3][k - 1] ?? 3))
        m.drain(owner, s.at, normal)
    },
  },
  /** Slow, fat and in no hurry to be over. */
  bubble: {
    group: 'physics',
    by: 'hand',
    most: 2,
    leave(_, s, __, k) {
      const pace = Math.min(s.pace * 0.5, 17 - 2 * k)
      s.velocity = times(s.velocity, pace / (s.pace || 1))
      s.pace = pace
      s.size *= 1.5 + 0.35 * k
      s.damage *= 1.5 + 0.35 * k
      s.blast = Math.max(s.blast, 0.9 + 0.35 * k)
      s.until += secs(1.6 + 0.8 * k)
      s.gravity *= 0.1
    },
    // It drifts after people, as bubbles do.
    fly(m, s, _, k) {
      if (s.mode !== 'fly' || (m.state.tick + s.id) % 4) return
      const prey = m.nearest(s.at, s.owner, 12, s.struck)
      if (prey) m.lean(s, prey, 0.1 + 0.05 * k)
    },
    drift(m, s) {
      const t = age(m, s) * DT
      return [0, 0.5 * Math.sin(t * 3 + s.id), 0]
    },
  },
  /** Stops dead in the air, and leaves again once somebody shows up. */
  hang: {
    group: 'physics',
    by: 'hand',
    most: 2,
    fly(m, s, _, k) {
      if (
        s.mode === 'fly' &&
        !s.modeUntil &&
        age(m, s) >= Math.max(3, secs(HANG.out / s.pace))
      ) {
        s.mode = 'hang'
        s.modeUntil = m.state.tick + secs(2 + 1.5 * k)
        s.until = s.modeUntil + secs(1.6)
        s.gravity = 0
      }
      if (s.mode !== 'hang') return
      s.velocity = times(s.velocity, HANG.slow)
      if (length(s.velocity) < 0.05) s.velocity = times(unit(s.velocity), 0.05)
      if (
        m.guessing ||
        (m.state.tick < s.modeUntil && (m.state.tick + s.id) % 5)
      )
        return
      const prey = m.nearest(s.at, s.owner, HANG.sees + 2 * k, s.struck)
      if (!prey && m.state.tick < s.modeUntil) return
      s.mode = 'fly'
      s.velocity = prey
        ? times(unit(minus(partOf(prey, 1.1), s.at)), s.pace)
        : [0, -s.pace * 0.4, 0]
    },
  },
} satisfies Record<string, Rule>

function turnBack(m: Match, s: Shot) {
  s.mode = 'back'
  s.trips--
  s.struck = []
  s.until = Math.max(s.until, m.state.tick + secs(2.4))
}

export type Part = keyof typeof PARTS
export type Parts = Partial<Record<Part, number>>
export const PART_IDS = Object.keys(PARTS) as Part[]
const having = (moment: keyof Rule) =>
  PART_IDS.filter((id) => moment in PARTS[id]).map(
    (id) => [id, PARTS[id] as Rule] as const,
  )
/** Every part that has something to say at a moment, in order. */
export const AT = {
  leave: having('leave'),
  drift: having('drift'),
  fly: having('fly'),
  hit: having('hit'),
  stay: having('stay'),
  end: having('end'),
} as const
const WHO: Readonly<Record<By, number>> = { any: 0, gun: 1, hand: 2 }
/** What of a build goes into a shot: all of it out of a hand, less from a turret, and only what is in it for the little ones. */
export function partsFor(
  build: Readonly<Record<Part, number>>,
  by: By,
  hot: boolean,
  more?: Parts,
): Parts {
  const parts: Parts = {}
  for (const id of PART_IDS)
    if (
      build[id] &&
      WHO[PARTS[id].by] <= WHO[by] &&
      (hot || (id !== 'fire' && id !== 'molten'))
    )
      parts[id] = build[id]
  return more ? { ...parts, ...more } : parts
}
