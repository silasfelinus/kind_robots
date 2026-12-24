// The babies: an infestation of enthusiasm. Each has a place it is at, a place it is off to,
// and an idea. They hop, crawl on whatever has a surface, copy people, pile up, dance to
// anything with a tune, and play dead worse than anybody. None can end up out of reach for good.
import { B } from './things'
import { CREVICE, LEVERS, MONITOR, REMIXER, ROOM, TRAY, ring } from './places'
import { Sheet } from './stage'
import { stock } from './stock'
import type { Shake } from './stage'
import {
  about,
  add,
  between,
  clamp,
  dist,
  ease,
  euler,
  facing,
  len,
  mix,
  mix3,
  scale,
  slerp,
  still,
  sub,
  times,
  turn,
  unit,
} from './math'
import type { Dice, Quat, Vec3 } from './math'
import type { Mood } from './shift'

export type Perch = {
  at: Vec3
  up: Vec3
  kind: 'floor' | 'wall' | 'ceiling' | 'top' | 'hide'
}
const UP: Vec3 = [0, 1, 0]
export const PERCHES: readonly Perch[] = [
  ...(
    [
      [0.55, -0.55],
      [-0.25, -1.15],
      [0.15, 0.42],
      [1.0, -1.1],
      [-0.85, 0.0],
      [0.62, 0.05],
      [-0.1, -0.6],
    ] as const
  ).map(([x, z]): Perch => ({ at: [x, 0, z], up: UP, kind: 'floor' })),
  { at: [ROOM.left, 1.35, -1.35], up: [1, 0, 0], kind: 'wall' },
  { at: [ROOM.left, 2.0, 0.7], up: [1, 0, 0], kind: 'wall' },
  { at: [0.2, 1.85, ROOM.back], up: [0, 0, 1], kind: 'wall' },
  { at: [1.75, 2.05, ROOM.front], up: [0, 0, -1], kind: 'wall' },
  { at: [ROOM.right, 2.1, 0.2], up: [-1, 0, 0], kind: 'wall' },
  { at: [-0.75, 2.0, ROOM.front], up: [0, 0, -1], kind: 'wall' },
  { at: [0.35, ROOM.high, 0.35], up: [0, -1, 0], kind: 'ceiling' },
  { at: [-0.7, ROOM.high, -0.5], up: [0, -1, 0], kind: 'ceiling' },
  { at: [0.95, ROOM.high, 0.7], up: [0, -1, 0], kind: 'ceiling' },
  { at: [0.02, 2.1, 1.42], up: UP, kind: 'top' },
  { at: [0.52, 1.6, 1.38], up: UP, kind: 'top' },
  { at: [TRAY[0], TRAY[1], TRAY[2] - 0.05], up: UP, kind: 'top' },
  { at: ring(-148, 1.22, 0.86), up: UP, kind: 'top' },
  { at: ring(-88, 1.24, 0.86), up: UP, kind: 'top' },
  { at: ring(80, 1.36, 1.76), up: UP, kind: 'top' },
  { at: ring(122, 1.36, 1.76), up: UP, kind: 'top' },
  { at: ring(101, 1.32, 0.835), up: UP, kind: 'top' },
  {
    at: [MONITOR.at[0], MONITOR.at[1] + 0.3, MONITOR.at[2]],
    up: UP,
    kind: 'top',
  },
  { at: [1.06, 1.955, 1.3], up: UP, kind: 'top' },
  { at: ring(-116, 1.14, 1.5), up: UP, kind: 'top' },
  { at: [CREVICE[0] * 0.98, 0.0, CREVICE[2]], up: UP, kind: 'hide' },
  { at: ring(120, 1.2, 0), up: UP, kind: 'hide' },
  { at: [0.34, 0.09, 0.98], up: UP, kind: 'hide' },
  { at: [0.96, 1.3, ROOM.back + 0.34], up: UP, kind: 'hide' },
  { at: ring(164, 1.35, 1.76), up: UP, kind: 'hide' },
]
export const HOME_HIDE = PERCHES.findIndex((p) => p.kind === 'hide')
export type Where =
  | 'unborn'
  | 'egg'
  | 'loose'
  | 'held'
  | 'jar'
  | 'hose'
  | 'hopping'
  | 'machine'
  | 'gone'
export type Doing =
  | 'sit'
  | 'go'
  | 'fall'
  | 'dead'
  | 'dance'
  | 'mimic'
  | 'stack'
  | 'squeak'
  | 'come'
  | 'taunt'
  | 'sleep'
export class Baby {
  readonly id: number
  where: Where = 'unborn'
  doing: Doing = 'sit'
  at: Vec3 = [0, -9, 0]
  up: Vec3 = [0, 1, 0]
  vel: Vec3 = [0, 0, 0]
  heading = 0
  perch = 0
  from: Vec3 = [0, 0, 0]
  fromUp: Vec3 = [0, 1, 0]
  to: Vec3 = [0, 0, 0]
  toUp: Vec3 = [0, 1, 0]
  t = 0
  long = 1
  hop = 0
  timer = 1
  nerve = 1
  squash = 0
  squashV = 0
  spin: Quat = [0, 0, 0, 1]
  wave = 0
  dizzy = 0
  age = 0
  size = 1
  look: Vec3 = [0, 1.5, 0]
  blink = 1
  /** Which one it stands on. */ on = -1
  by = ''
  /** Out cold, wrapped up, and changing into something: for good. */
  asleep = false
  /** What it is falling from, in metres; -1 before anybody has looked. */ high = 0
  /** On its way to pull a face at somebody. */ cheek = false
  constructor(id: number) {
    this.id = id
  }
}
export type World = {
  dice: Dice
  eyes: Vec3
  hands: readonly Vec3[]
  /** Seconds since a note was last played. */ quiet: number
  mood: Mood
  /** Which way the player faces. */ ahead: Vec3
  tilt: number
  jar: Vec3
  jarTurn: Quat
  machine: Vec3
  lid: boolean
  /** The whole brood is running wild. */ amok: boolean
  say(what: string, at: Vec3, much?: number, who?: number): void
}

export class Brood {
  readonly all = Array.from({ length: 12 }, (_, i) => new Baby(i))
  readonly sheets = [
    new Sheet('babies', stock('babies')),
    new Sheet('babies-2', stock('babies-2')),
  ]
  readonly shake: Shake = [0, 0, 0, 0]
  time = 0
  /** Everybody who can be caught. */
  get loose() {
    return this.all.filter((b) => b.where === 'loose')
  }
  count(where: Where) {
    let n = 0
    for (const b of this.all) if (b.where === where) n++
    return n
  }
  born(b: Baby, at: Vec3, vel: Vec3) {
    b.where = 'loose'
    b.doing = 'fall'
    b.at = [...at]
    b.vel = [...vel]
    b.up = [0, 1, 0]
    b.age = 0
    b.size = 0.3
    b.nerve = 1
    b.dizzy = 0
    b.asleep = false
    b.high = 0
    b.cheek = false
  }
  drop(b: Baby, vel: Vec3) {
    b.where = 'loose'
    b.doing = 'fall'
    b.vel = [...vel]
    b.by = ''
    b.on = -1
    b.high = -1
    b.cheek = false
  }
  /** Good night. */
  sleep(b: Baby, vel: Vec3) {
    b.asleep = true
    b.dizzy = 1.6
    b.wave = 0
    b.squashV = -14
    if (b.where === 'loose') this.drop(b, vel)
  }
  tickle(b: Baby, dt: number) {
    if (b.asleep) {
      b.squashV += 2 * dt
      return
    }
    b.doing = 'squeak'
    b.timer = Math.min(3.2, Math.max(b.timer, 0.6) + dt * 3)
    b.nerve = 0
    b.squashV += 3 * dt
  }
  /** Out of the crevice, or off wherever it is, in a hurry. */
  send(b: Baby, to: Vec3, up: Vec3 = UP, speed = 1.6) {
    b.from = [...b.at]
    b.fromUp = [...b.up]
    b.to = [...to]
    b.toUp = [...up]
    b.t = 0
    b.long = Math.max(0.25, dist(b.at, to) / speed)
    const flat =
      Math.abs(
        b.fromUp[0] * up[0] + b.fromUp[1] * up[1] + b.fromUp[2] * up[2] - 1,
      ) < 0.01 &&
      Math.abs(
        (to[0] - b.at[0]) * up[0] +
          (to[1] - b.at[1]) * up[1] +
          (to[2] - b.at[2]) * up[2],
      ) < 0.05
    b.hop = flat ? 0 : 0.16 + b.long * 0.12
    b.doing = 'go'
  }
  goTo(b: Baby, perch: number, speed = 0.7) {
    b.perch = perch
    const p = PERCHES[perch]!
    this.send(b, p.at, p.up, speed)
  }
  /** Everybody to Dennis, or to whoever is playing. */
  summon(at: Vec3, spread: number, w: World) {
    for (const b of this.loose)
      if (!b.asleep && b.doing !== 'fall' && b.doing !== 'squeak') {
        const a = b.id * 2.4,
          to: Vec3 = [
            at[0] + Math.cos(a) * spread,
            at[1],
            at[2] + Math.sin(a) * spread,
          ]
        this.send(b, to, UP, 1.5)
        b.doing = 'come'
        b.timer = 6 + w.dice.next() * 2
        b.nerve = 0
      }
  }
  free(perch: number) {
    return !this.all.some((b) => b.where === 'loose' && b.perch === perch)
  }

  update(dt: number, w: World) {
    this.time += dt
    let wants = 0
    for (const b of this.all) {
      b.age += dt
      b.size += (1 - b.size) * ease(5, dt)
      b.squashV += (-b.squash * 260 - b.squashV * 9) * dt
      b.squash = clamp(b.squash + b.squashV * dt, -0.45, 0.45)
      b.wave = Math.max(0, b.wave - dt)
      b.dizzy = Math.max(0, b.dizzy - dt)
      if (b.where === 'loose') {
        if (this.loosely(b, dt, w)) wants++
      } else if (b.where === 'jar' || b.where === 'machine')
        this.packed(b, dt, w)
      else if (b.where === 'hose') b.size = Math.min(b.size, 1)
      else if (b.where === 'hopping') {
        b.t += dt / b.long
        const k = clamp(b.t)
        b.at = mix3(b.from, b.to, k)
        b.at[1] += Math.sin(k * Math.PI) * 0.34
        b.up = [0, 1, 0]
        b.wave = 0.3
        if (k >= 1) {
          b.where = 'machine'
          b.squashV = -5
          w.say('baby-in-machine', b.at, 1, b.id)
        }
      }
    }
    void wants
    this.draw(w)
  }
  private loosely(b: Baby, dt: number, w: World): boolean {
    b.timer -= dt
    b.nerve = Math.min(1, b.nerve + dt * 0.06)
    b.look = mix3(b.look, w.eyes, ease(4, dt))
    if (b.doing === 'fall') {
      if (b.high < 0) {
        b.high = Math.max(0, b.at[1] - under(b.at))
        if (b.high > 0.8) w.say('baby-falls', b.at, clamp(b.high / 2.5), b.id)
      }
      b.vel[1] -= 6.5 * dt
      b.at = add(b.at, scale(b.vel, dt))
      b.up = unit(mix3(b.up, UP, ease(3, dt)))
      for (const [axis, low, high] of [
        [0, ROOM.left + 0.06, ROOM.right - 0.06],
        [2, ROOM.back + 0.06, ROOM.front - 0.06],
      ] as const) {
        if (b.at[axis] < low) {
          b.at[axis] = low
          b.vel[axis] = Math.abs(b.vel[axis]) * 0.6
        }
        if (b.at[axis] > high) {
          b.at[axis] = high
          b.vel[axis] = -Math.abs(b.vel[axis]) * 0.6
        }
      }
      const floor = under(b.at)
      if (b.at[1] <= floor && b.vel[1] < 0) {
        b.at[1] = floor
        const hard = -b.vel[1]
        if (b.high > 0.8) w.say('baby-thud', b.at, clamp(b.high / 2.5), b.id)
        b.high = 0
        b.squashV -= Math.min(6, hard * 2.2)
        if (hard > 1.1) {
          b.vel = [b.vel[0] * 0.6, hard * 0.45, b.vel[2] * 0.6]
          w.say('baby-bonk', b.at, clamp(hard / 4), b.id)
        } else {
          b.vel = [0, 0, 0]
          b.doing = b.asleep ? 'sleep' : 'sit'
          b.timer = 0.4 + w.dice.next()
          b.perch = -1
        }
      }
      return false
    }
    // In there, something wonderful is happening, slowly.
    if (b.asleep) {
      // Behind the furniture is no place for a chrysalis: it turns over in its sleep, and is where somebody can see it.
      if (
        b.timer <= 0 &&
        b.at[1] < 0.5 &&
        (Math.abs(b.at[0]) > 1.02 || b.at[2] > 0.62 || b.at[2] < -1.25)
      ) {
        const to: Vec3 = [
            clamp(b.at[0], -0.62, 0.62),
            0,
            clamp(b.at[2], -0.8, 0.3),
          ],
          t = clamp(dist(b.at, to) / 2, 0.6, 1.1)
        this.drop(b, [(to[0] - b.at[0]) / t, 3.25 * t, (to[2] - b.at[2]) / t])
        b.high = 0
        return true
      }
      for (const o of this.all)
        if (o !== b && o.asleep && o.where === 'loose' && o.doing === 'sleep') {
          const off = sub(b.at, o.at),
            far = Math.hypot(off[0], off[2])
          if (far < 0.14 && Math.abs(off[1]) < 0.12) {
            const k = ((0.14 - far) * ease(4, dt)) / (far || 1)
            b.at = add(
              b.at,
              far
                ? [off[0] * k, 0, off[2] * k]
                : [0.004 * (b.id - o.id), 0, 0.003],
            )
          }
        }
      b.doing = 'sleep'
      b.up = unit(mix3(b.up, UP, ease(5, dt)))
      return false
    }
    // Hands coming: off it goes, once. Then it is out of breath, or having too good a time.
    if (
      b.doing !== 'go' &&
      b.doing !== 'squeak' &&
      b.nerve > 0.55 &&
      PERCHES[b.perch]?.kind !== 'hide'
    )
      for (const h of w.hands)
        if (
          dist(h, add(b.at, scale(b.up, 0.06))) < 0.3 &&
          w.dice.next() < dt * (w.amok ? 1.1 : w.mood === 'rowdy' ? 7 : 3.5)
        ) {
          b.nerve = 0
          w.say('baby-eek', b.at, 1, b.id)
          this.wander(b, w, 1.7)
          return true
        }
    if (b.doing === 'go' || (b.doing === 'come' && b.t < 1)) {
      b.t += dt / b.long
      const k = clamp(b.t),
        s = b.hop ? k : k
      b.at = add(
        mix3(b.from, b.to, s),
        scale(
          unit(add(b.fromUp, add(b.toUp, [0, 0.01, 0]))),
          Math.sin(k * Math.PI) * b.hop +
            (b.hop ? 0 : Math.abs(Math.sin(this.time * 15 + b.id)) * 0.012),
        ),
      )
      b.up = unit(mix3(b.fromUp, b.toUp, k))
      const way = sub(b.to, b.from)
      if (Math.hypot(way[0], way[2]) > 0.02)
        b.heading = Math.atan2(-way[0], -way[2])
      if (k >= 1) {
        b.at = [...b.to]
        b.up = [...b.toUp]
        b.squashV -= b.hop ? 4 : 1
        this.lands(b, w)
        if (b.cheek) {
          b.cheek = false
          b.doing = 'taunt'
          b.timer = 1.7 + w.dice.next()
          b.wave = 1.2
          w.say('baby-taunts', b.at, 1, b.id)
        } else if (b.doing === 'go') {
          b.doing = 'sit'
          b.timer = w.amok
            ? 0.35 + w.dice.next() * 0.65
            : 1 + w.dice.next() * 3 * (w.mood === 'rowdy' ? 0.5 : 1)
          this.idea(b, w)
        }
      }
      return true
    }
    if (b.doing === 'squeak') {
      b.squash = 0.12 * Math.sin(this.time * 34 + b.id)
      if (b.timer <= 0) {
        b.doing = 'sit'
        b.timer = 1.2
      }
      return false
    }
    // Just out of reach is no fun: it comes and waggles whatever it has, right under somebody's nose.
    if (b.doing === 'taunt') {
      b.squash = 0.16 * Math.sin(this.time * 21 + b.id)
      b.wave = 0.3
      b.heading =
        Math.atan2(b.at[0] - w.eyes[0], b.at[2] - w.eyes[2]) +
        0.7 * Math.sin(this.time * 10 + b.id)
      if (b.timer <= 0) this.wander(b, w, 1.5)
      return false
    }
    // Anything with a tune in it.
    if (
      w.quiet < 1.6 &&
      !w.amok &&
      b.doing !== 'dance' &&
      PERCHES[b.perch]?.kind !== 'hide' &&
      w.dice.next() < dt * (w.mood === 'musical' ? 6 : 2.4)
    ) {
      const a = b.id * 0.52 + 0.3,
        r = 0.62,
        spot: Vec3 = [
          w.eyes[0] + Math.sin(a) * r,
          0,
          w.eyes[2] + Math.cos(a) * r,
        ]
      spot[1] = under(spot)
      this.send(b, spot, UP, 1.3)
      b.perch = -1
      b.doing = 'come'
      b.timer = 5
      b.nerve = 0
      return true
    }
    if (b.doing === 'come') {
      b.squash = 0.1 * Math.sin(this.time * 8.4 * 2 + b.id)
      b.heading =
        Math.atan2(b.at[0] - w.eyes[0], b.at[2] - w.eyes[2]) +
        0.4 * Math.sin(this.time * 8.4 + b.id)
      if (b.timer <= 0) {
        b.doing = 'sit'
        b.timer = 0.5
      }
      return false
    }
    b.heading +=
      angle(Math.atan2(b.at[0] - w.eyes[0], b.at[2] - w.eyes[2]) - b.heading) *
      ease(5, dt)
    if (b.doing === 'stack') {
      const under_ = this.all[b.on]
      if (
        !under_ ||
        under_.where !== 'loose' ||
        under_.doing === 'go' ||
        under_.doing === 'fall'
      ) {
        b.on = -1
        this.drop(b, [0.3 * Math.cos(b.id), 0.6, 0.3 * Math.sin(b.id)])
        return true
      }
      b.at = add(under_.at, [
        0.004 * Math.sin(this.time * 5),
        0.098 * (1 + under_.squash),
        0,
      ])
      b.heading = under_.heading
      b.up = UP
    }
    if (b.timer <= 0)
      this.wander(
        b,
        w,
        w.amok ? 1.45 + w.dice.next() * 0.5 : w.mood === 'rowdy' ? 1.0 : 0.65,
      )
    return false
  }
  /** Down it comes, on whatever that was. */
  private lands(b: Baby, w: World) {
    const p = b.doing === 'go' ? PERCHES[b.perch] : undefined
    if (w.amok && p && !b.cheek && p.kind === 'hide')
      w.say('baby-hides', b.at, 1, b.id)
    else if (w.amok && p && !b.cheek && p.kind !== 'floor')
      w.say('baby-smash', b.at, 0.35 + 0.65 * w.dice.next(), b.id)
    else if (b.hop > 0.05) w.say('baby-lands', b.at, 0.5, b.id)
  }
  /** What it does now that it is here. */
  private idea(b: Baby, w: World) {
    const p = PERCHES[b.perch],
      r = w.dice.next()
    if (!p || p.kind === 'hide') {
      b.timer = w.amok ? 1.5 + w.dice.next() * 2 : 7 + w.dice.next() * 6
      return
    }
    if (w.amok) return
    if (p.kind === 'floor' || p.kind === 'top') {
      if (r < 0.16) {
        b.doing = 'dead'
        b.timer = 4
        w.say('baby-dies', b.at, 1, b.id)
      } else if (r < 0.42) {
        b.doing = 'mimic'
        b.timer = 5
      } else if (r < 0.66) {
        const top = this.all.find(
          (o) =>
            o !== b &&
            o.where === 'loose' &&
            (o.doing === 'sit' || o.doing === 'mimic') &&
            o.up[1] > 0.9 &&
            dist(o.at, b.at) < 0.9 &&
            !this.all.some((q) => q.on === o.id && q.doing === 'stack'),
        )
        if (top) {
          b.on = top.id
          b.doing = 'stack'
          b.timer = 6
          top.timer = Math.max(top.timer, 6)
          w.say('baby-stacks', b.at, 1, b.id)
        }
      }
    }
    if (r > 0.8) {
      b.wave = 1.6
      w.say('baby-coos', b.at, 0.6, b.id)
    }
  }
  private wander(b: Baby, w: World, speed: number) {
    b.on = -1
    // Some of them, some of the time, where a mallet can get at them.
    if (
      w.amok &&
      w.dice.next() < 0.42 &&
      this.all.filter(
        (o) =>
          o.where === 'loose' && !o.asleep && (o.cheek || o.doing === 'taunt'),
      ).length < 3
    ) {
      const a = Math.atan2(w.ahead[0], w.ahead[2]) + w.dice.between(-1.0, 1.0),
        r = w.dice.between(0.5, 0.75),
        to: Vec3 = [
          clamp(w.eyes[0] + Math.sin(a) * r, -1.05, 1.05),
          0,
          clamp(w.eyes[2] + Math.cos(a) * r, -1.25, 0.62),
        ]
      to[1] = under([to[0], 1.3, to[2]])
      if (to[1] === 0 && w.dice.next() < 0.5) to[1] = under([to[0], 0.5, to[2]])
      b.perch = -1
      this.send(b, to, UP, speed)
      b.cheek = true
      return
    }
    for (let tries = 0; tries < 12; tries++) {
      const i = w.dice.below(PERCHES.length),
        p = PERCHES[i]!
      if (
        i === b.perch ||
        !this.free(i) ||
        (p.kind === 'hide' && w.dice.next() < 0.45) ||
        dist(p.at, b.at) > 2.6
      )
        continue
      this.goTo(b, i, speed)
      return
    }
    b.timer = 0.6
  }
  /** In a jar there are layers, and elbows. */
  private packed(b: Baby, dt: number, w: World) {
    const list = this.all.filter((o) => o.where === b.where),
      i = list.indexOf(b),
      layer = Math.floor(i / 4),
      a = ((i % 4) * Math.PI) / 2 + layer * 0.8,
      r = b.where === 'jar' ? 0.088 : 0.056,
      home = b.where === 'jar' ? w.jar : w.machine,
      q = b.where === 'jar' ? w.jarTurn : still
    const to = add(
      home,
      turn(q, [
        Math.cos(a) * r,
        (b.where === 'jar' ? 0.045 : 0.3) +
          layer * 0.092 +
          0.008 * Math.abs(Math.sin(this.time * 5 + b.id * 1.3)),
        Math.sin(a) * r,
      ]),
    )
    b.at = mix3(b.at, to, ease(14, dt))
    b.up = turn(q, [
      0.12 * Math.sin(this.time * 2 + b.id),
      1,
      0.12 * Math.cos(this.time * 1.7 + b.id),
    ])
    b.look = mix3(b.look, w.eyes, ease(4, dt))
    b.heading +=
      angle(Math.atan2(b.at[0] - w.eyes[0], b.at[2] - w.eyes[2]) - b.heading) *
      ease(4, dt)
    b.squash = b.asleep
      ? 0.04 * Math.sin(this.time * 1.9 + b.id)
      : 0.05 * Math.sin(this.time * 6 + b.id)
  }
  draw(w: World) {
    this.sheets.forEach((s, i) => {
      s.shown = this.all.some(
        (b) =>
          (b.id < B.per ? 0 : 1) === i &&
          b.where !== 'unborn' &&
          b.where !== 'gone' &&
          b.where !== 'egg',
      )
    })
    for (const b of this.all) {
      const s = this.sheets[b.id < B.per ? 0 : 1]!,
        p = (b.id % B.per) * B.each
      if (
        b.where === 'unborn' ||
        b.where === 'gone' ||
        b.where === 'egg' ||
        b.size < 0.015
      ) {
        for (let i = 0; i < B.each; i++) s.hide(p + i)
        continue
      }
      const stand = between([0, 1, 0], b.up)
      let q = times(stand, about([0, 1, 0], b.heading)),
        at = b.at
      const cold = b.asleep,
        dead = b.doing === 'dead' && b.where === 'loose' && !cold,
        held = b.where === 'held'
      if (dead) {
        q = times(q, about([0, 0, 1], 1.45))
        at = add(at, scale(b.up, 0.035))
      }
      // A bundle on the floor, on its back, rocking as it breathes.
      if (cold && b.where === 'loose' && b.doing === 'sleep') {
        q = times(q, euler(1.05, 0, 0.1 * Math.sin(this.time * 1.9 + b.id)))
        at = add(at, [0, 0.05, 0])
      } else if (cold && b.where === 'loose')
        q = times(q, about([1, 0, 0], this.time * 9))
      if (b.doing === 'mimic' && b.where === 'loose')
        q = times(q, about([0, 0, 1], clamp(-w.tilt * 1.4, -0.7, 0.7)))
      if (held) q = cold ? times(b.spin, about([0, 0, 1], 0.2)) : b.spin
      const size = b.size * 1.12,
        k =
          b.squash +
          (cold && b.where === 'loose'
            ? 0.05 * Math.sin(this.time * 1.9 + b.id)
            : 0),
        big: Vec3 = [
          size * (1 - k * 0.5),
          size * (1 + k),
          size * (1 - k * 0.5),
        ],
        on = (o: Vec3): Vec3 =>
          add(at, turn(q, [o[0] * big[0], o[1] * big[1], o[2] * big[2]]))
      const moving =
          b.doing === 'go' || b.doing === 'come' || b.doing === 'fall' || held,
        stride = this.time * (moving ? 17 : 0) + b.id,
        wag = moving ? 0.016 : 0.002,
        live =
          b.wave > 0 ||
          (held && !cold) ||
          (!cold &&
            b.where === 'jar' &&
            Math.sin(this.time * 0.9 + b.id * 2) > 0.3)
      s.put(p + B.body, at, q, big).put(p + B.eyes, at, q, big)
      s.put(
        p + B.feetA,
        on([0, wag * Math.max(0, Math.sin(stride)), wag * Math.cos(stride)]),
        q,
        big,
      ).put(
        p + B.feetB,
        on([0, wag * Math.max(0, -Math.sin(stride)), -wag * Math.cos(stride)]),
        q,
        big,
      )
      if (cold)
        s.put(p + B.wrap, at, q, big)
          .hide(p + B.feetA)
          .hide(p + B.feetB)
      else s.hide(p + B.wrap)
      if (cold && !live) s.hide(p + B.arms)
      else
        s.put(
          p + B.arms,
          on([0, live ? 0.012 : 0, 0]),
          times(
            q,
            euler(
              0,
              0,
              live
                ? 0.55 * Math.sin(this.time * 13 + b.id)
                : 0.12 * Math.sin(this.time * 3 + b.id),
            ),
          ),
          big,
        )
      // Lids: a blink now and then, shut tight for the dead, but for a peek.
      const shut = cold
        ? b.dizzy <= 1.3 || Math.sin(this.time * 30) > 0
        : dead
          ? Math.sin(this.time * 2.2 + b.id) < 0.72
          : Math.sin(this.time * 0.8 + b.id * 1.9) > 0.985 ||
            b.doing === 'squeak'
      if (shut) s.put(p + B.lid, on([0, 0, -0.003]), q, big)
      else s.hide(p + B.lid)
    }
  }
}
/** What is under something that falls, for as much as babies and eggs care. */
export function under(at: Readonly<Vec3>): number {
  const y = at[1] + 0.06
  if (Math.hypot(at[0] - TRAY[0], at[2] - TRAY[2]) < 0.2 && y > TRAY[1])
    return TRAY[1] - 0.015
  const far = Math.hypot(at[0], at[2]),
    a = (Math.atan2(at[0], at[2]) * 180) / Math.PI
  if (far > 1.04 && far < 1.62 && a > -168 && a < -68 && y > 0.857) return 0.857
  if (far > 1.26 && a > 60 && a < 157 && y > 0.83) return 0.83
  if (y > 0.98 && (at[0] / 0.6) ** 2 + ((at[2] - 1.36) / 0.5) ** 2 < 1)
    return (
      0.98 +
      0.52 *
        Math.sqrt(
          Math.max(0, 1 - (at[0] / 0.63) ** 2 - ((at[2] - 1.36) / 0.52) ** 2),
        )
    )
  return 0
}
const angle = (a: number) => {
  while (a > Math.PI) a -= Math.PI * 2
  while (a < -Math.PI) a += Math.PI * 2
  return a
}
void mix
void slerp
void facing
void len
void LEVERS
void REMIXER
