// What getting about looks and sounds like when it is not done on legs: jets, a
// crouch, a tongue, a heap of earth on its way somewhere, and what a blink leaves
// behind. The rules are in packages/wizbattle/moves.ts; nothing here changes any.
import type { Vec3 } from '../rules/arena'
import { WALL } from '../rules/arena'
import { partOf } from '../rules/match'
import type { Fighter, Match, WizEvent } from '../rules/match'
import { LEAP, crouched } from '../rules/moves'
import type { Build } from '../rules/mutations'
import type { Rgb } from './wizArena'
import type { WizAudio } from './wizAudio'
import type { WizFx } from './wizFx'
import { CYAN, EMBER, GOLD, PINK, VIOLET, WHITE } from './wizShots'

export const EARTH: Rgb = [0.36, 0.23, 0.17]
const CRUMB: Rgb = [0.5, 0.33, 0.22],
  TONGUE: Rgb = [1, 0.36, 0.5]
/** Seconds that turned earth shows where somebody went, and seconds that a tongue takes there and back when nothing holds it. */
const TRAIL = 2.6,
  FLICK = 0.24

export type MoveEvent = Extract<
  WizEvent,
  {
    type:
      | 'bound'
      | 'stomp'
      | 'ignite'
      | 'dive'
      | 'surface'
      | 'unearth'
      | 'tongue'
      | 'lick'
      | 'blink'
  }
>
export class WizMoves {
  /** Turned earth: where, when, and how much of it. */
  private readonly trails = new Map<
    number,
    { at: Vec3; born: number; turn: number }[]
  >()
  private readonly flicks = new Map<number, { to: Vec3; born: number }>()
  private readonly beats = new Map<string, number>()
  constructor(
    private readonly fx: () => WizFx,
    private readonly audio: WizAudio,
  ) {}
  clear() {
    this.trails.clear()
    this.flicks.clear()
    this.beats.clear()
  }
  /** True once for each stretch of time, for whatever is heard and thrown up all the while. */
  private beat(key: string, now: number, every: number) {
    if ((this.beats.get(key) ?? -1) > now) return false
    this.beats.set(key, now + every)
    return true
  }

  happened(e: MoveEvent, me: number, now: number, size: number, tone: Rgb) {
    const { audio } = this,
      fx = this.fx()
    switch (e.type) {
      case 'bound':
        fx.ring(e.at, tone, 1.5 * size, 0.28, e.normal)
        fx.spray('goo', e.at, 6, tone, 6, 0.09, 0.45, e.normal)
        fx.word('BOING!', [e.at[0], e.at[1] + 0.9, e.at[2]], 0.5)
        audio.bound(e.who === me ? null : e.at)
        break
      case 'stomp':
        fx.word('STOMP!', [e.at[0], e.at[1] + 0.6, e.at[2]], 0.75)
        fx.ring(e.at, GOLD, 2 * size, 0.28)
        fx.spray('star', e.at, 5, GOLD, 6, 0.14, 0.35)
        audio.tread(e.at)
        break
      case 'ignite':
        fx.flash(e.at, [2, 1, 0.4], 6, 0.3)
        fx.ring(e.at, EMBER, 1.6 * size, 0.25)
        fx.puff(e.at, [0.6, 0.5, 0.55], 0.45, 0.5, [0, -1.5, 0])
        audio.ignite(e.who === me ? null : e.at)
        break
      case 'dive':
        this.heave(e.at, 16, 5)
        fx.ring([e.at[0], e.at[1] + 0.06, e.at[2]], CRUMB, 1.9, 0.35)
        this.flicks.delete(e.who)
        audio.dig(e.who === me ? null : e.at, true)
        break
      case 'surface':
        this.heave(e.at, 26, 8)
        fx.word('POP!', [e.at[0], e.at[1] + 2, e.at[2]], 0.7)
        break
      case 'unearth':
        this.heave(e.at, 22, 7)
        fx.word('YOINK!', [e.at[0], e.at[1] + 1.8, e.at[2]], 0.8)
        fx.ring([e.at[0], e.at[1] + 0.06, e.at[2]], GOLD, 2.4, 0.35)
        audio.dig(e.who === me ? null : e.at, true)
        break
      case 'tongue':
        this.flicks.set(e.who, { to: e.to, born: now })
        audio.tongue(e.who === me ? null : e.from, e.got)
        if (e.got) fx.spray('goo', e.to, 5, TONGUE, 4, 0.06, 0.35)
        break
      case 'lick':
        fx.word('SHLORP!', [e.at[0], e.at[1] + 0.9, e.at[2]], 0.75)
        fx.spray('goo', e.at, 9, TONGUE, 5, 0.09, 0.5)
        audio.splat(e.at)
        break
      case 'blink': {
        for (const at of [e.from, e.to]) {
          const mid: Vec3 = [at[0], at[1] + size, at[2]]
          fx.ring(mid, VIOLET, 1.7 * size, 0.25, null)
          fx.spray('star', mid, 5, CYAN, 4, 0.1, 0.3)
        }
        const way: Vec3 = [
          e.to[0] - e.from[0],
          e.to[1] - e.from[1],
          e.to[2] - e.from[2],
        ]
        // Through a drain it is a long way round, and nothing to draw a line along.
        if (Math.hypot(...way) < 14)
          for (const h of [0.4, 1, 1.5])
            fx.spray(
              'streak',
              [
                e.from[0] + way[0] / 2,
                e.from[1] + h * size,
                e.from[2] + way[2] / 2,
              ],
              3,
              tone,
              16,
              0.05,
              0.22,
              [way[0] / 6, 0, way[2] / 6],
              { long: 0.14, falls: 0 },
            )
        audio.blink(e.who === me ? null : e.to)
      }
    }
  }
  private heave(at: Vec3, n: number, speed: number) {
    const fx = this.fx()
    fx.spray(
      'ball',
      [at[0], at[1] + 0.2, at[2]],
      n,
      CRUMB,
      speed,
      0.09,
      0.8,
      [0, 0.8, 0],
      { drag: 0.5 },
    )
    fx.puff([at[0], at[1] + 0.3, at[2]], [0.5, 0.4, 0.36], 0.7, 0.55)
  }

  /** Whatever comes out of somebody while they fly, and the ring under whoever is about to leap. */
  body(
    f: Fighter,
    at: Vec3,
    size: number,
    yaw: number,
    now: number,
    own: boolean,
  ) {
    const fx = this.fx()
    if (f.jet) {
      const s = Math.sin(yaw),
        c = Math.cos(yaw),
        beat = 0.85 + 0.15 * Math.sin(now * 70 + f.id)
      for (const side of [-0.13, 0.13]) {
        const x = at[0] - s * 0.3 * size + c * side * size,
          z = at[2] - c * 0.3 * size - s * side * size,
          y = at[1] + 0.62 * size
        // From inside one's own eyes only what is well below them.
        if (own) {
          fx.draw('streak', [x, y - 0.5 * size, z], 0.16, EMBER, 0.8, [
            0,
            -1.9 * beat,
            0,
          ])
          continue
        }
        fx.draw('streak', [x, y, z], 0.2 * size, EMBER, 1, [
          0,
          -2.4 * beat * size,
          0,
        ])
        fx.draw('streak', [x, y, z], 0.09 * size, WHITE, 1, [
          0,
          -1.3 * beat * size,
          0,
        ])
        fx.draw(
          'flame',
          [x, y - 0.55 * size, z],
          0.34 * size,
          EMBER,
          1,
          null,
          false,
          0,
          0.1,
          (now * 3 + side) % 1,
        )
      }
      if (this.beat('flame' + f.id, now, 0.045)) {
        fx.spray(
          'flame',
          [at[0] - s * 0.3 * size, at[1] - 0.1, at[2] - c * 0.3 * size],
          2,
          EMBER,
          9,
          0.24 * size,
          0.32,
          [0, -1, 0],
          { falls: -2 },
        )
        if (!own)
          fx.puff(
            [at[0] - s * 0.3, at[1] - 0.9, at[2] - c * 0.3],
            [0.45, 0.4, 0.48],
            0.3,
            0.5,
            [0, -2.5, 0],
          )
      }
      if (this.beat('jet' + f.id, now, 0.1)) {
        this.audio.jet(own ? null : at)
        fx.flash([at[0], at[1] + 0.3, at[2]], [1.6, 0.8, 0.3], 5, 0.14)
      }
    }
    const power = crouched(f)
    if (power > 0 && !own) {
      fx.draw(
        'ring',
        [at[0], at[1] + 0.05, at[2]],
        (1.5 - 0.8 * power) * size,
        power < 1 ? CYAN : GOLD,
        0.4 + 0.6 * power,
        [0, 1, 0],
        true,
        0,
        0.3,
      )
      if (power >= 1)
        fx.draw(
          'glow',
          [at[0], at[1] + 0.4 * size, at[2]],
          0.9 * size,
          GOLD,
          0.3 + 0.15 * Math.sin(now * 20),
        )
    }
    if (f.charge === LEAP.full && this.beat('full' + f.id, now, 0.6))
      this.audio.wound(own ? null : at)
    // Whoever bounces about leaves a line, so that anybody can see where from.
    if (f.leap >= 0 && !own && !f.grounded && Math.hypot(...f.velocity) > 7) {
      const k = -0.09
      fx.draw(
        'streak',
        [at[0], at[1] + 0.8 * size, at[2]],
        0.28 * size,
        CYAN,
        0.35,
        [f.velocity[0] * k, f.velocity[1] * k, f.velocity[2] * k],
      )
    }
  }

  /** Somebody under the floor, a bit further on: earth on both sides of them, to be seen and to be followed. */
  tunnel(match: Match, f: Fighter, at: Vec3, now: number, own: boolean) {
    const fx = this.fx(),
      trail = this.trails.get(f.id) ?? [],
      last = trail.at(-1),
      { arena } = match
    const open = arena.height(arena.column(at[0]), arena.row(at[2])) < WALL
    if (
      open &&
      (!last || Math.hypot(at[0] - last.at[0], at[2] - last.at[2]) > 0.42)
    ) {
      trail.push({
        at: [at[0], at[1], at[2]],
        born: now,
        turn: f.id + trail.length * 1.7,
      })
      if (trail.length > 40) trail.shift()
      this.trails.set(f.id, trail)
      if (!own)
        fx.spray(
          'ball',
          [at[0], at[1] + 0.25, at[2]],
          3,
          CRUMB,
          3.2,
          0.06,
          0.5,
          [0, 0.9, 0],
        )
    }
    if (this.beat('dig' + f.id, now, 0.16)) this.audio.dig(own ? null : at)
  }
  /** `sees` is whether a place is in sight of whoever looks: earth behind a wall is nobody's business. */
  drawTrails(now: number, sees: (owner: number, at: Vec3) => boolean) {
    const fx = this.fx()
    for (const [id, trail] of this.trails) {
      while (trail[0] && now - trail[0].born > TRAIL) trail.shift()
      for (const { at, born, turn } of trail)
        if (sees(id, at)) {
          const age = (now - born) / TRAIL
          fx.draw(
            'splat',
            [at[0], at[1] + 0.025, at[2]],
            0.62,
            EARTH,
            1 - age * age,
            [0, 1, 0],
            true,
            turn,
            0,
            (turn * 0.37) % 1,
          )
          fx.draw(
            'ball',
            [
              at[0] + Math.sin(turn) * 0.24,
              at[1] + 0.04,
              at[2] + Math.cos(turn) * 0.24,
            ],
            0.11 * (1 - age),
            CRUMB,
          )
        }
    }
  }
  /** A tongue from a mouth to whatever it is on, or there and back. */
  tongue(match: Match, f: Fighter, from: Vec3, now: number, own: boolean) {
    const flick = this.flicks.get(f.id),
      prey = match.state.fighters.find((o) => o.alive && o.hauled?.by === f.id),
      held = prey ? partOf(prey, 1) : f.tongue?.at
    let to = held,
      out = 1
    if (flick) {
      const age = (now - flick.born) / FLICK
      if (age >= 1 || age < 0) this.flicks.delete(f.id)
      else if (!held || age < 0.3) {
        to = held ?? flick.to
        out = held ? age / 0.3 : Math.sin(age * Math.PI)
      }
    }
    if (!to || out <= 0.02) return
    const fx = this.fx(),
      dx = (to[0] - from[0]) * out,
      dy = (to[1] - from[1]) * out,
      dz = (to[2] - from[2]) * out,
      long = Math.hypot(dx, dy, dz) || 1,
      n = Math.min(64, Math.max(5, Math.ceil(long / 0.13))),
      slack = held && out === 1 ? 0.05 : 0.16
    // Lump by lump, thicker toward the end; nothing right in front of its owner's own eyes, or it would be all they see.
    for (let i = own ? Math.ceil((0.3 / long) * n) : 0; i <= n; i++) {
      const k = i / n,
        sway = slack * Math.sin(k * Math.PI) * Math.sin(k * 9 - now * 38),
        lift = slack * Math.sin(k * Math.PI) * Math.cos(k * 7 - now * 31)
      fx.draw(
        'ball',
        [
          from[0] + dx * k + (dz / long) * sway,
          from[1] + dy * k + lift,
          from[2] + dz * k - (dx / long) * sway,
        ],
        (0.05 + 0.035 * k) *
          (i === n ? 1.9 : 1) *
          (own ? Math.min(1, 0.45 + k * long * 0.12) : 1),
        i % 4 ? TONGUE : PINK,
      )
    }
  }
}

/** What the button that dashes does for this build just now, and how ready that is. `ready` is told when, and out of how many seconds. */
export function dashing(
  f: Fighter,
  build: Build,
  tick: number,
  ready: { dash: number; dig: number; left: number },
): { label: 'DASH' | 'BLINK' | 'DIG' | 'UP'; ready: number } {
  if (f.under > tick) return { label: 'UP', ready: ready.left }
  if (build.burrow && ready.dig >= 1) return { label: 'DIG', ready: ready.dash }
  return { label: build.blink ? 'BLINK' : 'DASH', ready: ready.dash }
}
