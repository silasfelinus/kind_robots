// WizBattle from behind one's own mutant. Comfort comes first: the picture goes
// after the body evenly, keeps its height over an ordinary jump, never shakes,
// never widens and never turns or comes closer by itself. A maze has no room for
// that, so walls give way instead: whatever stands between the eyes and the body
// is left out of the picture (`cut` in wizShaders.ts). And because such eyes are
// higher up and further back than the body's own, whoever the body could not see
// is not shown (`Sight`). Pure numbers; wizBattle.ts does the rest.
import type { Arena, Vec3 } from '../rules/arena'
import { BODY } from '../rules/match'
import type { View } from './wizOptions'

/** The views each kind of match allows. There is no ranked play yet: when there is, it asks here, and nowhere else. */
export const VIEWS: Readonly<Record<'casual' | 'ranked', readonly View[]>> = {
  casual: ['first', 'third'],
  ranked: ['first'],
}
export const viewIn = (match: keyof typeof VIEWS, wish: View): View =>
  VIEWS[match].includes(wish) ? wish : VIEWS[match][0]!

/** Metres back for somebody of the usual size, before their own setting. */
export const BACK = 4.2
/** Seconds the picture takes to catch up along the floor and in height, metres up or down that it leaves to a jump, and how far a body can go in one frame before that was no walking. */
const EASE = {
  floor: 0.08,
  height: 0.22,
  size: 0.5,
  play: 0.7,
  gone: 4,
} as const

/** Towards a goal and to rest there, without ever passing it or starting with a jerk. */
export function ease(
  at: number,
  goal: number,
  speed: number,
  time: number,
  seconds: number,
): [at: number, speed: number] {
  const w = 2 / time,
    x = w * seconds,
    k = 1 / (1 + x + 0.48 * x * x + 0.235 * x * x * x),
    off = at - goal,
    t = (speed + w * off) * seconds
  return [goal + (off + t) * k, (speed - w * t) * k]
}

/** The point on the floor that the picture hangs from: near the body's feet, and never as restless as they are. */
export class Follower {
  at: Vec3 | null = null
  size = 1
  private speed: Vec3 = [0, 0, 0]
  private level = 0
  /** Says whether it had to be somewhere else at once: a drain, a new round. */
  step(feet: Vec3, grounded: boolean, size: number, seconds: number): boolean {
    const { at, speed } = this
    if (!at || Math.hypot(feet[0] - at[0], feet[2] - at[2]) > EASE.gone) {
      this.at = [...feet]
      this.speed = [0, 0, 0]
      this.level = feet[1]
      this.size = size
      return true
    }
    // In the air it is the body that goes up and down on the picture, and only what goes on for longer takes the picture along.
    this.level = grounded
      ? feet[1]
      : Math.max(feet[1] - EASE.play, Math.min(feet[1] + EASE.play, this.level))
    for (const i of [0, 1, 2] as const)
      [at[i], speed[i]] = ease(
        at[i],
        i === 1 ? this.level : feet[i],
        speed[i],
        i === 1 ? EASE.height : EASE.floor,
        seconds,
      )
    this.size += (size - this.size) * (1 - Math.exp(-seconds / EASE.size))
    return false
  }
  rest() {
    this.at = null
  }
}

export type Behind = {
  eyes: Vec3
  /** On the line of sight, right over the body: whatever is nearer than this is behind them. */
  over: Vec3
  way: Vec3
  back: number
  /** What has to stay in sight, and how far round it: the body and the mark over its head. */
  middle: Vec3
  round: number
}
/** Where the eyes are for a body that stands `at`. Somebody bigger is seen from further off, and nobody from under the floor. */
export function eyesBehind(
  at: Vec3,
  size: number,
  yaw: number,
  pitch: number,
  far: number,
): Behind {
  const s = Math.sin(yaw),
    c = Math.cos(yaw),
    k = Math.cos(pitch),
    h = Math.sin(pitch),
    way: Vec3 = [s * k, h, c * k],
    tall = BODY.eyes * size,
    up = 0.45 + 0.45 * size
  const over: Vec3 = [
    at[0] - s * h * up,
    at[1] + tall + k * up,
    at[2] - c * h * up,
  ]
  const back = Math.min(
    far * BACK * (0.45 + 0.55 * size),
    h > 0.01 ? (over[1] - at[1] - 0.3) / h : Infinity,
  )
  const waist: Vec3 = [at[0], at[1] + tall * 0.4, at[2]],
    span = Math.hypot(
      over[0] - waist[0],
      over[1] - waist[1],
      over[2] - waist[2],
    )
  return {
    eyes: [
      over[0] - way[0] * back,
      over[1] - way[1] * back,
      over[2] - way[2] * back,
    ],
    over,
    way,
    back,
    middle: [
      (over[0] + waist[0]) / 2,
      (over[1] + waist[1]) / 2,
      (over[2] + waist[2]) / 2,
    ],
    round: span / 2 + 0.4 + 0.5 * size,
  }
}

export type Target = { at: Vec3; size: number }
/** What the mark in the middle of the picture lies on: the first wall or body beyond one's own. `from` is the body's own eyes. */
export function aimFrom(
  arena: Arena,
  from: Vec3,
  view: Behind,
  others: readonly Target[],
  reach = 60,
): Vec3 {
  // Over the body can be inside a wall that it leans on. Then the line begins where there is still room.
  const { over, way } = view,
    dx = over[0] - from[0],
    dy = over[1] - from[1],
    dz = over[2] - from[2],
    off = Math.hypot(dx, dy, dz) || 1,
    start = arena.trace(from, [dx / off, dy / off, dz / off], off).at
  let far = arena.trace(start, way, reach).distance
  for (const { at, size } of others) {
    const ox = at[0] - start[0],
      oz = at[2] - start[2],
      flat = way[0] ** 2 + way[2] ** 2
    if (flat < 0.02) continue
    const t = (ox * way[0] + oz * way[2]) / flat,
      x = way[0] * t - ox,
      z = way[2] * t - oz,
      y = start[1] + way[1] * t - at[1]
    if (
      t > 0.6 &&
      t < far &&
      Math.hypot(x, z) < 0.55 * size &&
      y > -0.15 &&
      y < (BODY.height + 0.25) * size
    )
      far = t
  }
  return [
    start[0] + way[0] * far,
    start[1] + way[1] * far,
    start[2] + way[2] * far,
  ]
}

/** Whether any of a body could be seen from here: its head, its middle, its feet and both its sides. */
export function glimpsed(
  arena: Arena,
  from: Vec3,
  { at, size }: Target,
): boolean {
  const dx = at[0] - from[0],
    dz = at[2] - from[2],
    off = Math.hypot(dx, dz)
  if (off < 1) return true
  const rx = (dz / off) * BODY.radius * 0.85 * size,
    rz = (-dx / off) * BODY.radius * 0.85 * size,
    y = (k: number) => at[1] + BODY.height * k * size
  return (
    [
      [0, 0.92, 0],
      [rx, 0.6, rz],
      [-rx, 0.6, -rz],
      [0, 0.55, 0],
      [0, 0.12, 0],
    ] as const
  ).some(([x, h, z]) => arena.sees(from, [at[0] + x, y(h), at[2] + z]))
}
/** Who is shown: whoever the body sees, and for a moment after that. */
export class Sight {
  private readonly known = new Map<number, { since: number; last: number }>()
  /** From nought, not there, to one. Somebody who comes into sight does so within a few frames. */
  of(arena: Arena, from: Vec3, id: number, body: Target, now: number): number {
    const was = this.known.get(id),
      sees = glimpsed(arena, from, body),
      fresh = !was || now - was.last > 0.2 || now < was.last
    if (!sees) return fresh ? 0 : 1
    if (fresh) this.known.set(id, { since: now, last: now })
    else was.last = now
    return Math.min(1, 0.3 + (now - this.known.get(id)!.since) / 0.12)
  }
  rest() {
    this.known.clear()
  }
}
