// Aiming without a mouse: what a thumbstick, a thumb on glass and a turned
// device come to in radians, and the little help that thumbs get. The help only
// ever slows a view that is passing over somebody, or keeps part of their pace
// while the owner is moving anyway: it never turns by itself, never finds
// anybody, and never works through a wall. Pure.
import type { Vec3 } from '../rules/arena'

/** A stick with its slack taken out, 0 to 1 in any direction. */
export function stick(x: number, y: number, slack = 0.14): [number, number] {
  const push = Math.hypot(x, y)
  if (!(push > slack)) return [0, 0]
  const k = Math.min(1, (push - slack) / (0.96 - slack)) / push
  return [x * k, y * k]
}
/** Radians a second for a looking stick: fine near the middle, quick at the rim. */
export function lookRate(
  [x, y]: readonly [number, number],
  speed: number,
): [number, number] {
  const push = Math.hypot(x, y)
  if (!push) return [0, 0]
  const k = ((0.25 * push + 0.75 * push ** 2.6) / push) * speed
  return [x * k * 3.9, y * k * 2.4]
}

export type Mark = { id: number; at: Vec3; wide: number }
const REACH = 26,
  CONE = 0.12
const turned = (a: number) => Math.atan2(Math.sin(a), Math.cos(a))
export class AimHelp {
  private last: { id: number; yaw: number; pitch: number } | null = null
  /** What a look of so much (radians, right and up) comes to near one of `marks`, who are only those in plain sight. `moving` is whether its owner is doing anything at all. */
  step(
    look: readonly [number, number],
    yaw: number,
    pitch: number,
    eyes: Vec3,
    marks: readonly Mark[],
    moving: boolean,
    seconds: number,
  ): [number, number] {
    let best: { id: number; yaw: number; pitch: number; off: number } | null =
      null
    for (const m of marks) {
      const dx = m.at[0] - eyes[0],
        dy = m.at[1] - eyes[1],
        dz = m.at[2] - eyes[2],
        flat = Math.hypot(dx, dz),
        far = Math.hypot(flat, dy)
      if (far < 0.8 || far > REACH) continue
      const to = Math.atan2(dx, dz),
        up = Math.atan2(dy, flat),
        off =
          Math.hypot(turned(to - yaw) * Math.cos(up), up - pitch) -
          Math.atan(m.wide / far)
      if (off < CONE && (!best || off < best.off))
        best = { id: m.id, yaw: to, pitch: up, off }
    }
    const was = this.last
    this.last = best && { id: best.id, yaw: best.yaw, pitch: best.pitch }
    if (!best) return [look[0], look[1]]
    const near = 1 - Math.max(0, best.off) / CONE,
      slow = 1 - 0.45 * near
    let x = look[0] * slow,
      y = look[1] * slow
    if (moving && was?.id === best.id) {
      // At most this much of a turn is ever theirs and not their owner's.
      const most = 0.9 * seconds,
        k = 0.35 * near
      x += Math.max(-most, Math.min(most, turned(best.yaw - was.yaw) * k))
      y += Math.max(-most, Math.min(most, (best.pitch - was.pitch) * k))
    }
    return [x, y]
  }
  rest() {
    this.last = null
  }
}

type Three = { x: number | null; y: number | null; z: number | null }
type Rates = { alpha: number | null; beta: number | null; gamma: number | null }
/**
 * How far a device turned in the hand turns the view, right and up. `rate` is in
 * degrees a second about the device's own edges, `pull` what it weighs (some
 * makers say it upside down), `angle` how its picture is turned.
 */
export function tiltLook(
  rate: Rates | null,
  pull: Three | null,
  angle: number,
  seconds: number,
): [number, number] {
  if (!rate || rate.beta === null || rate.gamma === null) return [0, 0]
  const w = [rate.beta, rate.gamma, rate.alpha ?? 0],
    a = (angle * Math.PI) / 180,
    s = Math.sin(a),
    c = Math.cos(a),
    k = (Math.PI / 180) * seconds
  const right = [c, -s, 0],
    up = [s, c, 0],
    dot = (p: readonly number[], q: readonly number[]) =>
      p[0]! * q[0]! + p[1]! * q[1]! + p[2]! * q[2]!
  // Turning round is about what is up in the room, however far back the picture leans.
  let sky = up
  const g =
      pull && pull.x !== null && pull.y !== null && pull.z !== null
        ? [pull.x, pull.y, pull.z]
        : null,
    long = g ? Math.hypot(...g) : 0
  if (g && long > 3) {
    const sign = dot(g, up) + g[2]! >= 0 ? 1 : -1
    sky = g.map((v) => (v / long) * sign)
  }
  return [-dot(w, sky) * k, dot(w, right) * k]
}
