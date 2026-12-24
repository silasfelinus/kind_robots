// Ears for a machine: how loud, how bright, which note, and how alike.
import { RATE } from './bench'

/** Something like what an ear makes of loudness: less for the depths, a little more for the heights. */
export function weighted(x: Float32Array, rate = RATE): Float32Array {
  const y = new Float32Array(x.length),
    a = Math.exp((-2 * Math.PI * 110) / rate),
    b = Math.exp((-2 * Math.PI * 1500) / rate)
  let l1 = 0,
    l2 = 0,
    h = 0
  for (let i = 0; i < x.length; i++) {
    const v = x[i]!
    l1 = v + (l1 - v) * a
    const p = v - l1
    l2 = p + (l2 - p) * a
    const q = p - l2
    h = q + (h - q) * b
    y[i] = q + (q - h) * 0.55
  }
  return y
}
/** The loudest it gets over any stretch as long as this, as a level where 1 is full. */
export function loudness(x: Float32Array, seconds = 0.12, rate = RATE): number {
  const w = weighted(x, rate),
    n = Math.max(1, Math.min(w.length, Math.floor(seconds * rate)))
  let sum = 0,
    best = 0
  for (let i = 0; i < w.length; i++) {
    sum += w[i]! ** 2
    if (i >= n) sum -= w[i - n]! ** 2
    if (sum > best) best = sum
  }
  return Math.sqrt(best / Math.floor(seconds * rate))
}
export function peak(x: Float32Array): number {
  let m = 0
  for (let i = 0; i < x.length; i++) {
    const v = Math.abs(x[i]!)
    if (v > m) m = v
  }
  return m
}
export const db = (x: number) => 20 * Math.log10(Math.max(1e-6, x))
/** The note it sounds, in hertz, or 0 if there is hardly one; and how sure that is, 0 to 1. */
export function pitchOf(
  x: Float32Array,
  from = 0.1,
  to = 0.6,
  low = 60,
  high = 2400,
  rate = RATE,
): { f: number; sure: number } {
  const start = Math.floor(from * x.length),
    n = Math.min(4096, Math.floor((to - from) * x.length)),
    least = Math.floor(rate / high),
    most = Math.min(n >> 1, Math.ceil(rate / low))
  if (n < 256) return { f: 0, sure: 0 }
  const m = n - most,
    r = new Float32Array(most + 2)
  let a = 0
  for (let i = 0; i < m; i++) a += x[start + i]! ** 2
  let b = a,
    best = 0,
    sure = 0
  for (let lag = 1; lag <= most; lag++) {
    b += x[start + lag + m - 1]! ** 2 - x[start + lag - 1]! ** 2
    let s = 0
    for (let i = 0; i < m; i++) s += x[start + i]! * x[start + i + lag]!
    r[lag] = s / (Math.sqrt(a * Math.max(1e-12, b)) || 1)
    if (lag >= least && r[lag]! > sure) {
      sure = r[lag]!
      best = lag
    }
  }
  // The shortest that is nearly as good, so that nothing is heard an octave down.
  for (let lag = Math.max(2, least); lag < best; lag++)
    if (
      r[lag]! > sure * 0.92 &&
      r[lag]! >= r[lag - 1]! &&
      r[lag]! >= r[lag + 1]!
    ) {
      best = lag
      break
    }
  if (!best) return { f: 0, sure: 0 }
  const p = r[best - 1]!,
    q = r[best]!,
    s = r[best + 1]!,
    bow = p - 2 * q + s,
    shift =
      bow < -1e-6 && best < most
        ? Math.max(-1, Math.min(1, (0.5 * (p - s)) / bow))
        : 0
  return { f: rate / (best + shift), sure }
}
/** How bright, how noisy, how long and how quick to start: a small picture of a sound, for telling two apart. */
export function portrait(x: Float32Array, rate = RATE): number[] {
  const bands = [120, 240, 480, 960, 1920, 3840, 7680],
    out: number[] = []
  let last = Float32Array.from(x)
  let whole = 1e-9
  for (const v of x) whole += v * v
  for (const f of bands) {
    const a = Math.exp((-2 * Math.PI * f) / rate)
    let l = 0,
      e = 0
    const low = new Float32Array(x.length)
    for (let i = 0; i < x.length; i++) {
      l = x[i]! + (l - x[i]!) * a
      low[i] = l
    }
    const prev = out.length ? last : new Float32Array(x.length)
    for (let i = 0; i < x.length; i++) e += (low[i]! - prev[i]!) ** 2
    last = low
    out.push(Math.sqrt(e / whole))
  }
  const n = 8,
    part = Math.max(1, Math.floor(x.length / n))
  for (let k = 0; k < n; k++) {
    let e = 0
    for (let i = k * part; i < (k + 1) * part; i++) e += x[i]! ** 2
    out.push(Math.sqrt(e / whole))
  }
  let cross = 0
  for (let i = 1; i < x.length; i++) if (x[i]! * x[i - 1]! < 0) cross++
  out.push(Math.min(1, (cross / x.length) * 4), Math.min(1.5, x.length / rate))
  return out
}
export const apart = (a: readonly number[], b: readonly number[]) =>
  Math.sqrt(a.reduce((s, v, i) => s + (v - b[i]!) ** 2, 0))
