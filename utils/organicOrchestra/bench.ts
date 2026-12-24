// The workbench that sounds are made on: a strip of silence, and tools that put something in it.
// No Web Audio and no clock, so a sound made in a worker, in a test and next year is the same
// sound, sample for sample.
import type { Dice } from './dice'

export const RATE = 32000
/** A value, or a path through values: [how far along 0..1, value]. Frequencies glide by ratio. */
export type Path = number | readonly (readonly [number, number])[]
const along = (p: Path, k: number, ratio: boolean): number => {
  if (typeof p === 'number') return p
  if (k <= p[0]![0]) return p[0]![1]
  for (let i = 1; i < p.length; i++) {
    const [b, y] = p[i]!
    if (k <= b) {
      const [a, x] = p[i - 1]!,
        m = b > a ? (k - a) / (b - a) : 1
      return ratio && x > 0 && y > 0 ? x * (y / x) ** m : x + (y - x) * m
    }
  }
  return p[p.length - 1]![1]
}
export type Wave = 'sine' | 'saw' | 'pulse' | 'tri'
export type Tone = {
  /** Seconds. */ at?: number
  long: number
  /** In hertz. */ f: Path
  much?: number
  wave?: Wave
  /** Of a pulse, 0..1. */ width?: Path
  /** Seconds to arrive and to leave; plucked things die away all the time instead. */ in?: number
  out?: number
  pluck?: boolean
  /** Loudness on the way. */ shape?: Path
  /** Halves deep, times a second, and how far along it starts. */ vib?: readonly [
    number,
    number,
    number?,
  ]
  /** 0..1 deep, times a second. */ trem?: readonly [number, number]
  /** How unsteady, in halves. */ shake?: number
}
export type Air = {
  at?: number
  long: number
  f: Path
  q?: Path
  much?: number
  in?: number
  out?: number
  pluck?: boolean
  shape?: Path
  kind?: 'band' | 'low' | 'high'
  trem?: readonly [number, number]
}
/** What a struck thing rings with: how many times the note, how loud, and how long in seconds. */
export type Mode = readonly [number, number, number]
export type Vowel = 'a' | 'e' | 'i' | 'o' | 'u' | 'm'
const VOWELS: Record<Vowel, readonly [number, number, number]> = {
  a: [730, 1090, 2440],
  e: [530, 1840, 2480],
  i: [280, 2290, 3010],
  o: [570, 840, 2410],
  u: [310, 870, 2240],
  m: [250, 1100, 2100],
}
const TAU = Math.PI * 2,
  STEP = 16

/** A filter that does not mind being swept. */
class Sieve {
  private a = 0
  private b = 0
  private g = 0
  private k = 1
  private d = 1
  low = 0
  band = 0
  high = 0
  set(f: number, q: number, rate: number) {
    this.g = Math.tan(Math.PI * Math.min(0.46, Math.max(12, f) / rate))
    this.k = 1 / Math.max(0.3, q)
    this.d = 1 / (1 + this.g * (this.g + this.k))
  }
  run(x: number) {
    const v1 = this.d * (this.a + this.g * (x - this.b)),
      v2 = this.b + this.g * v1
    this.a = 2 * v1 - this.a
    this.b = 2 * v2 - this.b
    this.low = v2
    this.band = v1 * this.k
    this.high = x - this.k * v1 - v2
  }
}
const step = (t: number, d: number) =>
  t < d
    ? ((t /= d), t + t - t * t - 1)
    : t > 1 - d
      ? ((t = (t - 1) / d), t * t + t + t + 1)
      : 0

export class Bench {
  readonly out: Float32Array
  readonly dice: Dice
  readonly rate: number
  constructor(seconds: number, dice: Dice, rate = RATE) {
    this.out = new Float32Array(Math.max(8, Math.ceil(seconds * rate)))
    this.dice = dice
    this.rate = rate
  }
  /** Another strip, on the side. */
  side(seconds: number) {
    return new Bench(seconds, this.dice, this.rate)
  }
  get long() {
    return this.out.length / this.rate
  }

  // ---- What makes a sound
  tone(o: Tone): this {
    const { out, rate } = this,
      start = Math.floor((o.at ?? 0) * rate),
      n = Math.min(Math.floor(o.long * rate), out.length - start),
      much = o.much ?? 0.5,
      wave = o.wave ?? 'sine',
      fadeIn = Math.max(1, (o.in ?? 0.004) * rate),
      fadeOut = Math.max(1, (o.out ?? Math.min(0.03, o.long * 0.3)) * rate),
      dying = o.pluck ? -6.9 / (o.long * rate) : 0
    let phase = 0,
      f = 0,
      w = 0.5,
      level = 1,
      sway = 0,
      wander = 0
    const v = o.vib
    for (let i = 0; i < n; i++) {
      if (i % STEP === 0) {
        const k = i / (o.long * rate),
          t = i / rate
        f = along(o.f, k, true)
        level = o.shape === undefined ? 1 : along(o.shape, k, false)
        w = along(o.width ?? 0.5, k, false)
        if (v)
          sway =
            v[0] *
            Math.min(1, Math.max(0, (k - (v[2] ?? 0)) * 5)) *
            Math.sin(TAU * v[1] * t)
        if (o.shake)
          wander = wander * 0.96 + (this.dice.next() - 0.5) * o.shake * 0.5
        if (o.trem)
          level *= 1 - o.trem[0] * (0.5 - 0.5 * Math.cos(TAU * o.trem[1] * t))
        f *= 2 ** ((sway + wander) / 12)
      }
      const d = Math.min(0.49, f / rate)
      let y: number
      if (wave === 'sine') y = Math.sin(TAU * phase)
      else if (wave === 'saw') y = 2 * phase - 1 - step(phase, d)
      else if (wave === 'pulse') {
        const p2 = (phase + 1 - w) % 1
        y = (phase < w ? 1 : -1) + step(phase, d) - step(p2, d)
      } else y = 4 * Math.abs(phase - 0.5) - 1
      phase += d
      if (phase >= 1) phase -= 1
      const e =
        Math.min(1, i / fadeIn) *
        (o.pluck
          ? Math.exp(dying * i) * Math.min(1, (n - i) / 64)
          : Math.min(1, (n - i) / fadeOut))
      out[start + i]! += y * much * level * e
    }
    return this
  }
  air(o: Air): this {
    const { out, rate, dice } = this,
      start = Math.floor((o.at ?? 0) * rate),
      n = Math.min(Math.floor(o.long * rate), out.length - start),
      much = (o.much ?? 0.5) * 1.6,
      fadeIn = Math.max(1, (o.in ?? 0.003) * rate),
      fadeOut = Math.max(1, (o.out ?? Math.min(0.04, o.long * 0.4)) * rate),
      dying = o.pluck ? -6.9 / (o.long * rate) : 0,
      s = new Sieve(),
      kind = o.kind ?? 'band'
    let level = 1,
      q = 1
    for (let i = 0; i < n; i++) {
      if (i % STEP === 0) {
        const k = i / (o.long * rate)
        q = along(o.q ?? 1, k, false)
        s.set(along(o.f, k, true), q, rate)
        level = o.shape === undefined ? 1 : along(o.shape, k, false)
        if (o.trem)
          level *=
            1 - o.trem[0] * (0.5 - 0.5 * Math.cos((TAU * o.trem[1] * i) / rate))
        level *= kind === 'band' ? Math.sqrt(Math.max(1, q)) : 1
      }
      s.run(dice.next() * 2 - 1)
      const y = kind === 'low' ? s.low : kind === 'high' ? s.high : s.band,
        e =
          Math.min(1, i / fadeIn) *
          (o.pluck
            ? Math.exp(dying * i) * Math.min(1, (n - i) / 64)
            : Math.min(1, (n - i) / fadeOut))
      out[start + i]! += y * much * level * e
    }
    return this
  }
  /** Something struck, that rings the way it is made. */
  ring(
    f: number,
    modes: readonly Mode[],
    much = 0.5,
    at = 0,
    bend: Path = 1,
  ): this {
    const { out, rate } = this,
      start = Math.floor(at * rate)
    for (const [ratio, loud, long] of modes) {
      if (f * ratio > rate * 0.45) continue
      const n = Math.min(Math.floor(long * rate), out.length - start),
        dying = Math.exp(-6.9 / (long * rate))
      let e = much * loud,
        p = this.dice.next() * 0.4,
        d = 0
      for (let i = 0; i < n; i++) {
        if (i % STEP === 0)
          d = (TAU * f * ratio * along(bend, i / n, true)) / rate
        p += d
        out[start + i]! +=
          Math.sin(p) * e * Math.min(1, i / 12) * Math.min(1, (n - i) / 64)
        e *= dying
      }
    }
    return this
  }
  /** Air caught under a skin of something wet. It rises as it gets away. */
  bubble(f: number, at = 0, much = 0.5, long = 0.09, rise = 0.5): this {
    return this.tone({
      at,
      long,
      f: [
        [0, f * (1 - rise * 0.35)],
        [0.25, f],
        [1, f * (1 + rise)],
      ],
      much,
      pluck: true,
      in: 0.003,
    })
  }
  /** Many small things, anyhow, between two moments. */
  scatter(
    n: number,
    from: number,
    to: number,
    each: (at: number, i: number) => void,
    bunch = 1,
  ): this {
    for (let i = 0; i < n; i++)
      each(from + (to - from) * this.dice.next() ** bunch, i)
    return this
  }
  add(o: Bench, at = 0, much = 1): this {
    const start = Math.floor(at * this.rate),
      n = Math.min(o.out.length, this.out.length - start)
    for (let i = 0; i < n; i++) this.out[start + i]! += o.out[i]! * much
    return this
  }

  // ---- What is done to it afterwards
  private through(each: (x: number, i: number) => number): this {
    const { out } = this
    for (let i = 0; i < out.length; i++) out[i] = each(out[i]!, i)
    return this
  }
  sieve(kind: 'low' | 'high' | 'band', f: Path, q: Path = 0.8): this {
    const s = new Sieve(),
      n = this.out.length
    return this.through((x, i) => {
      if (i % STEP === 0) {
        const k = i / n
        s.set(along(f, k, true), along(q, k, false), this.rate)
      }
      s.run(x)
      return s[kind]
    })
  }
  /** Said rather than played: vowels on the way, and how big the mouth is (1 is a person). */
  mouth(
    path: readonly (readonly [number, Vowel])[],
    size = 1,
    q = 7,
    dry = 0.08,
  ): this {
    const s = [new Sieve(), new Sieve(), new Sieve()],
      n = this.out.length,
      loud = [1, 0.62, 0.3]
    const at = (k: number, j: number) =>
      along(
        path.map(([a, v]) => [a, VOWELS[v][j]!] as const),
        k,
        true,
      ) / size
    return this.through((x, i) => {
      if (i % STEP === 0)
        for (let j = 0; j < 3; j++)
          s[j]!.set(at(i / n, j), q * (1 + j * 0.35), this.rate)
      let y = x * dry
      for (let j = 0; j < 3; j++) {
        s[j]!.run(x)
        y += s[j]!.band * loud[j]! * 1.8
      }
      return y
    })
  }
  /** No two of anything alive are built alike: a little brighter or duller, with a hollow somewhere of its own. */
  season(): this {
    const d = this.dice,
      tilt = d.between(-0.55, 0.8),
      a = Math.exp((-2 * Math.PI * d.between(500, 1400)) / this.rate),
      s = new Sieve(),
      much = d.between(0.3, 0.9) * (d.chance(0.5) ? 1 : -0.6)
    s.set(260 * 2 ** d.between(0, 3.6), d.between(1.2, 2.6), this.rate)
    let low = 0
    return this.through((x) => {
      low = x + (low - x) * a
      s.run(x)
      return x + (x - low) * tilt + s.band * much
    })
  }
  drive(k: number): this {
    const top = Math.tanh(k)
    return this.through((x) => Math.tanh(x * k) / top)
  }
  gain(k: number): this {
    return this.through((x) => x * k)
  }
  /** A few walls. Long and dull for a corridor, short and bright for a jar. */
  room(size: number, wet: number, dull = 0.5): this {
    const { out, rate } = this,
      lengths = [0.0297, 0.0371, 0.0411, 0.0437].map((x) =>
        Math.max(8, Math.floor(x * size * rate)),
      ),
      lines = lengths.map((n) => new Float32Array(n)),
      at = [0, 0, 0, 0],
      last = [0, 0, 0, 0],
      keep = 0.8
    for (let i = 0; i < out.length; i++) {
      const x = out[i]!,
        v = lines.map((l, j) => l[at[j]!]!),
        sum = (v[0]! + v[1]! + v[2]! + v[3]!) * 0.5
      for (let j = 0; j < 4; j++) {
        last[j] = last[j]! * dull + (v[j]! - sum) * (1 - dull)
        lines[j]![at[j]!] = x + last[j]! * keep
        at[j] = (at[j]! + 1) % lengths[j]!
      }
      out[i] = x * (1 - wet * 0.5) + (v[0]! - v[1]! + v[2]! - v[3]!) * 0.5 * wet
    }
    return this
  }
  /** Played backwards. */
  back(): this {
    this.out.reverse()
    return this
  }
}
