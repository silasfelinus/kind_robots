// The sounds of Herman's night, worked out sample by sample: insects, rain,
// fire, far-off guns, a passing round, a friend's whisper. Nothing is recorded
// or fetched. Pure functions of a sample rate.
import { triangleSamples } from '../samples'

function noise(seed: number) {
  let a = seed >>> 0
  return () => {
    a = (a + 0x6d2b79f5) >>> 0
    let t = a
    t = Math.imul(t ^ (t >>> 15), t | 1)
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61)
    return ((t ^ (t >>> 14)) >>> 0) / 2147483648 - 1
  }
}
const unit = (random: () => number) => () => (random() + 1) / 2

const lowpass = (rate: number, hz: number) => {
  const k = 1 - Math.exp((-2 * Math.PI * hz) / rate)
  let y = 0
  return (x: number) => (y += k * (x - y))
}
const highpass = (rate: number, hz: number) => {
  const low = lowpass(rate, hz)
  return (x: number) => x - low(x)
}

function make(rate: number, seconds: number, fill: (t: number) => number) {
  const out = new Float32Array(Math.ceil(rate * seconds))
  for (let i = 0; i < out.length; i++) out[i] = fill(i / rate)
  const tail = Math.min(out.length, Math.round(rate * 0.02))
  for (let i = 0; i < tail; i++) out[out.length - 1 - i]! *= i / tail
  return out
}
function level(samples: Float32Array, peak = 0.9) {
  let top = 0
  for (const value of samples) top = Math.max(top, Math.abs(value))
  if (top > 0)
    for (let i = 0; i < samples.length; i++) samples[i]! *= peak / top
  return samples
}
/** Folds the end over the beginning, so it goes round without a seam. */
function loop(samples: Float32Array, rate: number, seconds = 0.6) {
  const over = Math.round(rate * seconds)
  const out = samples.slice(0, samples.length - over)
  for (let i = 0; i < over; i++) {
    const t = i / over
    out[i] =
      samples[i]! * Math.sqrt(t) + samples[out.length + i]! * Math.sqrt(1 - t)
  }
  return out
}

/** A shell landing: the crack, the thump in the chest, the long roll away. */
export function blastSamples(rate: number, near: number, seed = 91) {
  const grit = noise(seed)
  const rumble = lowpass(rate, 90 + near * 60)
  const rumble2 = lowpass(rate, 140)
  const body = lowpass(rate, 500 + near * 2600)
  const crack = highpass(rate, 1800)
  let phase = 0
  return level(
    make(rate, 2.6 + (1 - near) * 1.4, (t) => {
      const n = grit()
      phase += (2 * Math.PI * (28 + 60 * Math.exp(-t * 14))) / rate
      return Math.tanh(
        1.5 * Math.sin(phase) * Math.exp(-t * 3.4) * Math.min(1, t * 300) +
          rumble2(rumble(n)) * 9 * Math.exp(-t * 1.5) +
          body(n) * 1.8 * Math.exp(-t * (7 - near * 2)) +
          near * crack(n) * 0.8 * Math.exp(-t * 60),
      )
    }),
  )
}

const LOOPS = {
  /** Crickets, tree frogs, one gecko with opinions. */
  jungle(rate: number) {
    const random = noise(41)
    const pick = unit(random)
    const crickets = Array.from({ length: 7 }, () => ({
      hz: 3600 + pick() * 2600,
      rate: 13 + pick() * 22,
      slow: 0.4 + pick() * 1.3,
      phase: pick() * 7,
      level: 0.15 + pick() * 0.5,
    }))
    const frogs = Array.from({ length: 11 }, () => ({
      at: pick() * 7.4,
      hz: 420 + pick() * 900,
      level: 0.2 + pick() * 0.6,
    }))
    const leaves = lowpass(rate, 900)
    return make(rate, 8, (t) => {
      let sum = leaves(random()) * (0.5 + 0.2 * Math.sin(t * 0.8))
      for (const c of crickets) {
        const chirp = Math.max(0, Math.sin(t * c.rate * 6.283 + c.phase))
        const song = Math.max(0, Math.sin(t * c.slow * 6.283 + c.phase) + 0.35)
        sum += c.level * 0.28 * chirp * song * Math.sin(6.283 * c.hz * t)
      }
      for (const f of frogs) {
        const s = t - f.at
        if (s < 0 || s > 0.3) continue
        const croak = Math.max(0, Math.sin(s * 6.283 * 26))
        sum +=
          f.level *
          croak *
          Math.exp(-s * 9) *
          Math.sin(6.283 * f.hz * s * (1 + s * 0.5))
      }
      return sum
    })
  },
  rain(rate: number) {
    const random = noise(43)
    const pick = unit(noise(44))
    const far = lowpass(rate, 5200)
    const thin = highpass(rate, 700)
    const out = make(rate, 6, () => thin(far(random())) * 0.55)
    for (let drop = 0; drop < 900; drop++) {
      const start = Math.floor(pick() * (out.length - rate * 0.05))
      const hz = 900 + pick() ** 2 * 5200
      const loud = 0.08 + pick() ** 4 * 0.7
      const long = Math.floor(rate * (0.008 + pick() * 0.02))
      for (let i = 0; i < long; i++)
        out[start + i]! +=
          loud * Math.sin((6.283 * hz * i) / rate) * Math.exp((-i / long) * 5)
    }
    return out
  },
  fire(rate: number) {
    const random = noise(47)
    const pick = unit(noise(48))
    const roar = lowpass(rate, 260)
    const breath = lowpass(rate, 1400)
    const out = make(rate, 6, (t) => {
      const n = random()
      const gust = 0.7 + 0.3 * Math.sin(t * 5.1) * Math.sin(t * 2.3)
      return roar(n) * 3.4 * gust + breath(n) * 0.4 * gust
    })
    for (let snap = 0; snap < 210; snap++) {
      const start = Math.floor(pick() * (out.length - rate * 0.05))
      const loud = 0.15 + pick() ** 3 * 1.3
      const high = highpass(rate, 1200 + pick() * 3200)
      const long = Math.floor(rate * (0.004 + pick() * 0.02))
      for (let i = 0; i < long; i++)
        out[start + i]! += loud * high(random()) * Math.exp((-i / long) * 6)
    }
    return out
  },
  /** Blades a long way up. Nobody needs to see it to know it. */
  rotor(rate: number) {
    const random = noise(53)
    const thud = lowpass(rate, 210)
    const wash = lowpass(rate, 1500)
    return make(rate, 4 + 0.6, (t) => {
      const turn = (t * 11) % 1
      const slap = Math.exp(-turn * 13)
      const n = random()
      return (
        thud(n) * 5 * slap +
        Math.sin(6.283 * 58 * turn * 0.09) * slap * 1.4 +
        wash(n) * 0.22 * (0.5 + 0.5 * slap)
      )
    })
  },
  /** Below the surface: a slow, heavy hush. */
  under(rate: number) {
    const random = noise(59)
    const deep = lowpass(rate, 170)
    const deeper = lowpass(rate, 120)
    return make(
      rate,
      5,
      (t) => deeper(deep(random())) * 14 * (0.75 + 0.25 * Math.sin(t * 2.5)),
    )
  },
} as const
export type LoopId = keyof typeof LOOPS
export const LOOP_IDS = Object.keys(LOOPS) as LoopId[]
export const loopSamples = (rate: number, id: LoopId) =>
  level(loop(LOOPS[id](rate), rate), 0.8)

const ONCE = {
  near: (rate: number) => blastSamples(rate, 1),
  far: (rate: number) => blastSamples(rate, 0.12, 93),
  /** A shot across the paddies: the report, then its echo off the trees. */
  shot(rate: number) {
    const n = noise(61)
    const low = lowpass(rate, 1700)
    const high = highpass(rate, 240)
    const crack = highpass(rate, 2400)
    return make(rate, 0.9, (t) => {
      const x = n()
      const echo = t > 0.16 ? Math.exp(-(t - 0.16) * 9) * 0.3 : 0
      return Math.tanh(
        high(low(x)) * 3.4 * (Math.exp(-t * 26) + echo) +
          crack(x) * Math.exp(-t * 150),
      )
    })
  },
  /** A round going past: a snap, and the air closing behind it. */
  whiz(rate: number) {
    const n = noise(67)
    const crack = highpass(rate, 2600)
    let low = 0
    let band = 0
    return make(rate, 0.5, (t) => {
      const x = n()
      const hz = 3600 * Math.exp(-t * 4.4) + 500
      const f = 2 * Math.sin((Math.PI * hz) / rate)
      low += f * band
      const high = x - low - 0.24 * band
      band += f * high
      const pass = Math.exp(-(((t - 0.07) / 0.09) ** 2))
      return band * 0.5 * pass + crack(x) * 1.6 * Math.exp(-t * 190)
    })
  },
  /** A round that found the triangle. It counts. */
  ricochet(rate: number) {
    const ring = triangleSamples(rate, 2)
    let phase = 0
    let i = 0
    return make(rate, 1.6, (t) => {
      phase += (6.283 * (2900 * Math.exp(-t * 2.6) + 640)) / rate
      const whine =
        Math.sin(phase + 1.4 * Math.sin(phase * 0.503)) *
        Math.exp(-t * 4.6) *
        Math.min(1, t * 90)
      return ring[i++]! * 0.8 + whine * 0.42
    })
  },
  drip(rate: number) {
    let phase = 0
    return make(rate, 0.22, (t) => {
      phase += (6.283 * (700 + 2300 * t * 4)) / rate
      return Math.sin(phase) * Math.exp(-t * 26) * Math.min(1, t * 400)
    })
  },
  splash(rate: number) {
    const n = noise(71)
    const low = lowpass(rate, 2600)
    const high = highpass(rate, 260)
    return make(
      rate,
      1.1,
      (t) =>
        high(low(n())) *
        Math.min(1, t * 60) *
        (Math.exp(-t * 6) + 0.25 * Math.exp(-(((t - 0.35) / 0.12) ** 2))),
    )
  },
  /** Up it goes, and everything is the wrong colour. */
  flare(rate: number) {
    const n = noise(73)
    const high = highpass(rate, 1500)
    const low = lowpass(rate, 6400)
    return make(rate, 1.9, (t) => {
      const x = low(high(n()))
      const pop = t > 1.3 ? Math.exp(-(t - 1.3) * 24) * 2.4 : 0
      return x * (Math.min(1, t * 6) * Math.exp(-t * 2.2) * 0.8 + pop)
    })
  },
  /** What is left after something lands too close. */
  ringing(rate: number) {
    return make(
      rate,
      3.4,
      (t) =>
        (Math.sin(6.283 * 4180 * t) + 0.5 * Math.sin(6.283 * 4193 * t)) *
        Math.min(1, t * 5) *
        Math.exp(-t * 1.25),
    )
  },
  heart(rate: number) {
    const beatAt = (t: number) =>
      t < 0
        ? 0
        : Math.sin(6.283 * (44 + 26 * Math.exp(-t * 30)) * t) *
          Math.exp(-t * 17) *
          Math.min(1, t * 160)
    return make(rate, 0.62, (t) => beatAt(t) + 0.72 * beatAt(t - 0.21))
  },
  breath(rate: number) {
    const n = noise(79)
    const low = lowpass(rate, 1500)
    const high = highpass(rate, 420)
    return make(rate, 2.4, (t) => {
      const way =
        t < 1
          ? Math.sin(t * Math.PI)
          : 0.7 * Math.sin(((t - 1) / 1.4) * Math.PI)
      return high(low(n())) * Math.max(0, way)
    })
  },
} as const
export type OnceId = keyof typeof ONCE
export const ONCE_IDS = Object.keys(ONCE) as OnceId[]
export const onceSamples = (rate: number, id: OnceId) => level(ONCE[id](rate))

// ------------------------------------------------------------- a whisper

function transform(re: Float32Array, im: Float32Array, back: boolean) {
  const n = re.length
  for (let i = 1, j = 0; i < n; i++) {
    let bit = n >> 1
    for (; j & bit; bit >>= 1) j ^= bit
    j ^= bit
    if (i < j) {
      ;[re[i], re[j]] = [re[j]!, re[i]!]
      ;[im[i], im[j]] = [im[j]!, im[i]!]
    }
  }
  for (let size = 2; size <= n; size <<= 1) {
    const angle = ((back ? 1 : -1) * 2 * Math.PI) / size
    const half = size >> 1
    for (let i = 0; i < n; i += size)
      for (let k = 0; k < half; k++) {
        const c = Math.cos(angle * k)
        const s = Math.sin(angle * k)
        const a = i + k
        const b = a + half
        const x = re[b]! * c - im[b]! * s
        const y = re[b]! * s + im[b]! * c
        re[b] = re[a]! - x
        im[b] = im[a]! - y
        re[a]! += x
        im[a]! += y
      }
  }
}

/**
 * Takes the voice out of a spoken line and leaves the breath: the shape of
 * each moment is kept and the pitch is shuffled away. `amount` 1 is all
 * whisper, 0 is the line as it was.
 */
export function whisper(
  samples: Float32Array,
  rate: number,
  amount: number,
): Float32Array {
  if (amount <= 0) return samples
  const size = rate > 30000 ? 2048 : 1024
  const hop = size / 4
  const random = noise(83)
  const window = Float32Array.from(
    { length: size },
    (_, i) => 0.5 - 0.5 * Math.cos((2 * Math.PI * i) / size),
  )
  const out = new Float32Array(samples.length + size)
  const spread = Math.max(2, Math.round((180 * size) / rate))
  const re = new Float32Array(size)
  const im = new Float32Array(size)
  const half = size / 2
  const shape = new Float32Array(half + 1)
  for (let start = -hop; start < samples.length; start += hop) {
    for (let i = 0; i < size; i++) {
      re[i] = (samples[start + i] ?? 0) * window[i]!
      im[i] = 0
    }
    transform(re, im, false)
    // Smoothed wide enough that no harmonic of the voice survives.
    let run = 0
    const loud = (k: number) =>
      Math.hypot(
        re[Math.min(half, Math.abs(k))]!,
        im[Math.min(half, Math.abs(k))]!,
      )
    for (let k = -spread; k <= spread; k++) run += loud(k)
    for (let k = 0; k <= half; k++) {
      shape[k] = run / (spread * 2 + 1)
      run += loud(k + spread + 1) - loud(k - spread)
    }
    re.fill(0)
    im.fill(0)
    for (let k = 1; k < half; k++) {
      const hz = (k * rate) / size
      // Whispers carry little below the first vowels and plenty of air.
      const air = Math.min(1, (hz / 520) ** 2) * (1 + Math.min(1.6, hz / 3600))
      const angle = random() * Math.PI
      re[k] = shape[k]! * air * Math.cos(angle)
      im[k] = shape[k]! * air * Math.sin(angle)
      re[size - k] = re[k]!
      im[size - k] = -im[k]!
    }
    transform(re, im, true)
    for (let i = 0; i < size; i++)
      if (start + i >= 0) out[start + i]! += (re[i]! / size) * window[i]! * 0.67
  }
  const breathy = out.subarray(0, samples.length)
  const power = (x: Float32Array) => {
    let sum = 0
    for (const v of x) sum += v * v
    return Math.sqrt(sum / x.length) + 1e-6
  }
  const match = power(samples) / power(breathy)
  return Float32Array.from(
    samples,
    (voice, i) => voice * (1 - amount) + breathy[i]! * match * 0.8 * amount,
  )
}
