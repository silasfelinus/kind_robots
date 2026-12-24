// Time and space for the rules: steps of a sixtieth of a second, and points as
// three numbers. Nothing here knows what a match is.
import type { Vec3 } from './arena'

export const HZ = 60
export const DT = 1 / HZ
export const secs = (seconds: number) => Math.round(seconds * HZ)
export const length = (v: Vec3) => Math.hypot(v[0], v[1], v[2])
export const plus = (a: Vec3, b: Vec3, k = 1): Vec3 => [
  a[0] + b[0] * k,
  a[1] + b[1] * k,
  a[2] + b[2] * k,
]
export const minus = (a: Vec3, b: Vec3): Vec3 => [
  a[0] - b[0],
  a[1] - b[1],
  a[2] - b[2],
]
export const times = (a: Vec3, k: number): Vec3 => [
  a[0] * k,
  a[1] * k,
  a[2] * k,
]
export const unit = (v: Vec3): Vec3 => {
  const l = length(v) || 1
  return [v[0] / l, v[1] / l, v[2] / l]
}
export const clamp = (v: number, low: number, high: number) =>
  v < low ? low : v > high ? high : v
/** A point on somebody, this high up on somebody of the usual size. */
export const partOf = (f: { at: Vec3; size: number }, up: number): Vec3 => [
  f.at[0],
  f.at[1] + up * f.size,
  f.at[2],
]
