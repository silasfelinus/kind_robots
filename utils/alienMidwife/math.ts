// The little arithmetic Alien Midwife needs, so that its rules, bodies and babies know
// no engine. Metres; x to the right, y up and z ahead of somebody who has just come in.
export type Vec3 = [number, number, number]
/** x, y, z, w. */
export type Quat = [number, number, number, number]

export const add = (a: Readonly<Vec3>, b: Readonly<Vec3>): Vec3 => [
  a[0] + b[0],
  a[1] + b[1],
  a[2] + b[2],
]
export const sub = (a: Readonly<Vec3>, b: Readonly<Vec3>): Vec3 => [
  a[0] - b[0],
  a[1] - b[1],
  a[2] - b[2],
]
export const scale = (a: Readonly<Vec3>, k: number): Vec3 => [
  a[0] * k,
  a[1] * k,
  a[2] * k,
]
export const dot = (a: Readonly<Vec3>, b: Readonly<Vec3>) =>
  a[0] * b[0] + a[1] * b[1] + a[2] * b[2]
export const cross = (a: Readonly<Vec3>, b: Readonly<Vec3>): Vec3 => [
  a[1] * b[2] - a[2] * b[1],
  a[2] * b[0] - a[0] * b[2],
  a[0] * b[1] - a[1] * b[0],
]
export const len = (a: Readonly<Vec3>) => Math.hypot(a[0], a[1], a[2])
export const dist = (a: Readonly<Vec3>, b: Readonly<Vec3>) =>
  Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2])
export const unit = (a: Readonly<Vec3>): Vec3 => {
  const l = len(a)
  return l > 1e-9 ? [a[0] / l, a[1] / l, a[2] / l] : [0, 1, 0]
}
export const mix3 = (a: Readonly<Vec3>, b: Readonly<Vec3>, t: number): Vec3 => [
  a[0] + (b[0] - a[0]) * t,
  a[1] + (b[1] - a[1]) * t,
  a[2] + (b[2] - a[2]) * t,
]
export const mix = (a: number, b: number, t: number) => a + (b - a) * t
export const clamp = (x: number, low = 0, high = 1) =>
  x < low ? low : x > high ? high : x
export const smooth = (x: number) => {
  const t = clamp(x)
  return t * t * (3 - 2 * t)
}
/** How far to go toward something this frame, however long the frame was. */
export const ease = (rate: number, dt: number) => 1 - Math.exp(-rate * dt)

export const still: Readonly<Quat> = [0, 0, 0, 1]
/** Turned by `angle` about an axis, the way x goes to z's place... clockwise seen from the axis' tip, as Babylon does. */
export const about = (axis: Readonly<Vec3>, angle: number): Quat => {
  const s = Math.sin(angle / 2),
    a = unit(axis)
  return [a[0] * s, a[1] * s, a[2] * s, Math.cos(angle / 2)]
}
export const times = (a: Readonly<Quat>, b: Readonly<Quat>): Quat => [
  a[3] * b[0] + a[0] * b[3] + a[1] * b[2] - a[2] * b[1],
  a[3] * b[1] - a[0] * b[2] + a[1] * b[3] + a[2] * b[0],
  a[3] * b[2] + a[0] * b[1] - a[1] * b[0] + a[2] * b[3],
  a[3] * b[3] - a[0] * b[0] - a[1] * b[1] - a[2] * b[2],
]
export const inverse = (q: Readonly<Quat>): Quat => [-q[0], -q[1], -q[2], q[3]]
export const turn = (q: Readonly<Quat>, v: Readonly<Vec3>): Vec3 => {
  const [x, y, z, w] = q,
    ix = w * v[0] + y * v[2] - z * v[1],
    iy = w * v[1] + z * v[0] - x * v[2],
    iz = w * v[2] + x * v[1] - y * v[0],
    iw = -x * v[0] - y * v[1] - z * v[2]
  return [
    ix * w - iw * x - iy * z + iz * y,
    iy * w - iw * y - iz * x + ix * z,
    iz * w - iw * z - ix * y + iy * x,
  ]
}
/** About x, then y, then z would be another turn: this one is yaw, then pitch, then roll, as a head has them. */
export const euler = (pitch: number, yaw: number, roll = 0): Quat =>
  times(
    times(about([0, 1, 0], yaw), about([1, 0, 0], pitch)),
    about([0, 0, 1], roll),
  )
export const slerp = (
  a: Readonly<Quat>,
  b: Readonly<Quat>,
  t: number,
): Quat => {
  let c = a[0] * b[0] + a[1] * b[1] + a[2] * b[2] + a[3] * b[3],
    s = 1
  if (c < 0) {
    c = -c
    s = -1
  }
  let p = 1 - t,
    q = t
  if (c < 0.9995) {
    const angle = Math.acos(c),
      k = 1 / Math.sin(angle)
    p = Math.sin((1 - t) * angle) * k
    q = Math.sin(t * angle) * k
  }
  const r: Quat = [
      a[0] * p + b[0] * q * s,
      a[1] * p + b[1] * q * s,
      a[2] * p + b[2] * q * s,
      a[3] * p + b[3] * q * s,
    ],
    l = Math.hypot(...r) || 1
  return [r[0] / l, r[1] / l, r[2] / l, r[3] / l]
}
/** The turn that takes one direction to another. */
export const between = (from: Readonly<Vec3>, to: Readonly<Vec3>): Quat => {
  const a = unit(from),
    b = unit(to),
    c = dot(a, b)
  if (c < -0.9999)
    return about(Math.abs(a[1]) < 0.9 ? [0, 1, 0] : [1, 0, 0], Math.PI)
  const x = cross(a, b),
    l = Math.hypot(x[0], x[1], x[2], 1 + c)
  return [x[0] / l, x[1] / l, x[2] / l, (1 + c) / l]
}
/** Facing along `ahead` with `up` as near to up as that allows. */
export const facing = (
  ahead: Readonly<Vec3>,
  up: Readonly<Vec3> = [0, 1, 0],
): Quat => {
  const first = between([0, 0, 1], ahead),
    f = unit(ahead),
    u = turn(first, [0, 1, 0]),
    want = sub(up, scale(f, dot(up, f)))
  if (len(want) < 1e-4) return first
  const w = unit(want),
    angle = Math.atan2(dot(cross(u, w), f), dot(u, w))
  return times(about(f, angle), first)
}
export type Pose = { at: Vec3; turn: Quat }
export const within = (pose: Pose, local: Readonly<Vec3>): Vec3 =>
  add(pose.at, turn(pose.turn, local))
export const into = (pose: Pose, world: Readonly<Vec3>): Vec3 =>
  turn(inverse(pose.turn), sub(world, pose.at))

/** Along a cubic Bezier. */
export const bezier = (
  p: readonly [Vec3, Vec3, Vec3, Vec3],
  t: number,
): Vec3 => {
  const u = 1 - t,
    a = u * u * u,
    b = 3 * u * u * t,
    c = 3 * u * t * t,
    d = t * t * t
  return [0, 1, 2].map(
    (i) => a * p[0][i]! + b * p[1][i]! + c * p[2][i]! + d * p[3][i]!,
  ) as Vec3
}

/** The same numbers in the same order from the same seed. */
export class Dice {
  state: number
  constructor(seed: number) {
    this.state = seed >>> 0 || 1
  }
  next() {
    this.state = (this.state + 0x6d2b79f5) >>> 0
    let t = this.state
    t = Math.imul(t ^ (t >>> 15), t | 1)
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61)
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
  between(a: number, b: number) {
    return a + (b - a) * this.next()
  }
  below(n: number) {
    return Math.floor(this.next() * n)
  }
  pick<T>(list: readonly T[]): T {
    return list[this.below(list.length)]!
  }
}
/** Where a ray first meets a ball, in lengths of `ahead`, or Infinity. */
export function meets(
  from: Readonly<Vec3>,
  ahead: Readonly<Vec3>,
  at: Readonly<Vec3>,
  radius: number,
): number {
  const o = sub(from, at),
    b = dot(o, ahead),
    c = dot(o, o) - radius * radius,
    d = b * b - c
  if (d < 0) return Infinity
  const near = -b - Math.sqrt(d)
  return near > 0 ? near : c < 0 ? 0 : Infinity
}
