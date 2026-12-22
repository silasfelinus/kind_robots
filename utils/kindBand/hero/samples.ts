// Struck sounds, worked out sample by sample once and then replayed: the
// triangle, the cowbell, the drums and the audience. Nothing is recorded or
// fetched. Pure functions of a sample rate, so they can be tested without a
// sound card, and cheap to play on a headset.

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

const make = (
  rate: number,
  seconds: number,
  fill: (t: number, i: number) => number,
) => {
  const out = new Float32Array(Math.ceil(rate * seconds))
  for (let i = 0; i < out.length; i++) out[i] = fill(i / rate, i)
  // Never end on a click.
  const tail = Math.min(out.length, Math.round(rate * 0.01))
  for (let i = 0; i < tail; i++) out[out.length - 1 - i]! *= i / tail
  return out
}

function normalise(samples: Float32Array, peak = 0.9): Float32Array {
  let top = 0
  for (const value of samples) top = Math.max(top, Math.abs(value))
  if (top > 0)
    for (let i = 0; i < samples.length; i++) samples[i]! *= peak / top
  return samples
}

/** One-pole filters, enough to shape noise. */
const lowpass = (rate: number, hz: number) => {
  const k = 1 - Math.exp((-2 * Math.PI * hz) / rate)
  let y = 0
  return (x: number) => (y += k * (x - y))
}
const highpass = (rate: number, hz: number) => {
  const low = lowpass(rate, hz)
  return (x: number) => x - low(x)
}

// A steel bar bent into a triangle rings with partials that are not a chord:
// each is really two, a hair apart, which is the shimmer.
const TRIANGLE_PARTIALS = [
  { ratio: 1, level: 0.34, decay: 2.6 },
  { ratio: 2.41, level: 0.62, decay: 3.4 },
  { ratio: 3.93, level: 1, decay: 3 },
  { ratio: 5.27, level: 0.74, decay: 2.2 },
  { ratio: 6.88, level: 0.5, decay: 1.5 },
  { ratio: 9.31, level: 0.34, decay: 0.8 },
] as const
/** The three sides ring a little differently; the base is the fullest. */
const TRIANGLE_SIDES = [
  { pitch: 1.045, bright: 1.25 },
  { pitch: 1, bright: 1 },
  { pitch: 1.09, bright: 1.5 },
] as const

export function triangleSamples(
  rate: number,
  lane: number,
  muted = false,
): Float32Array {
  const side = TRIANGLE_SIDES[lane] ?? TRIANGLE_SIDES[1]
  const base = 1046 * side.pitch
  const click = noise(11 + lane)
  const sharp = highpass(rate, 5000)
  const seconds = muted ? 0.22 : 3.6
  const partials = TRIANGLE_PARTIALS.filter((p) => base * p.ratio < rate * 0.46)
  return normalise(
    make(rate, seconds, (t) => {
      let sum = 0
      partials.forEach((p, i) => {
        const hz = base * p.ratio
        const level = p.level * (i > 2 ? side.bright : 1)
        const decay = muted ? 0.035 : p.decay / 3
        sum +=
          level *
          Math.exp(-t / decay) *
          (Math.sin(2 * Math.PI * hz * t) +
            0.7 * Math.sin(2 * Math.PI * (hz + 0.9 + i * 0.8) * t + i))
      })
      return (
        sum * Math.min(1, t * 2200) + sharp(click()) * 1.4 * Math.exp(-t * 420)
      )
    }),
  )
}

const COWBELLS = [
  { low: 672, high: 1010, decay: 0.05, tail: 0.1 },
  { low: 562, high: 845, decay: 0.075, tail: 0.2 },
  { low: 498, high: 742, decay: 0.1, tail: 0.34 },
] as const

export function cowbellSamples(rate: number, lane: number): Float32Array {
  const bell = COWBELLS[lane] ?? COWBELLS[1]
  const clank = noise(31 + lane)
  const body = highpass(rate, 380)
  const soft = lowpass(rate, 6500)
  const sharp = highpass(rate, 2500)
  const fold = (hz: number, t: number) =>
    Math.tanh(3 * Math.sin(2 * Math.PI * hz * t))
  return normalise(
    make(rate, bell.tail * 3.2, (t) => {
      const shape =
        0.72 * Math.exp(-t / bell.decay) + 0.28 * Math.exp(-t / bell.tail)
      const tone =
        fold(bell.low, t) +
        0.85 * fold(bell.high, t) +
        0.25 * Math.sin(2 * Math.PI * bell.high * 2.71 * t) * Math.exp(-t * 40)
      return (
        soft(body(tone * shape)) + sharp(clank()) * 0.7 * Math.exp(-t * 300)
      )
    }),
  )
}

// Two soup spoons held back to back. Each clack is two bowls meeting twice, a
// few milliseconds apart, over whatever they were knocked against: a thigh, a
// cupped hand, or the fingers of it one after another.
const SPOON_PARTIALS = [
  { hz: 2140, level: 0.7, decay: 0.016 },
  { hz: 3310, level: 1, decay: 0.02 },
  { hz: 4870, level: 0.75, decay: 0.014 },
  { hz: 7230, level: 0.5, decay: 0.009 },
  { hz: 9900, level: 0.3, decay: 0.006 },
] as const

function clack(rate: number, seed: number, pitch: number) {
  const scrape = noise(seed)
  const sharp = highpass(rate, 3200)
  const partials = SPOON_PARTIALS.filter((p) => p.hz * pitch < rate * 0.46)
  const ring = (t: number) => {
    if (t < 0) return 0
    let sum = 0
    for (const p of partials)
      sum +=
        p.level *
        Math.exp(-t / p.decay) *
        Math.sin(2 * Math.PI * p.hz * pitch * t)
    return sum * Math.min(1, t * 6000)
  }
  return (t: number, bounce: number) =>
    ring(t) +
    0.72 * ring(t - bounce) +
    (t < 0 ? 0 : sharp(scrape()) * 0.9 * Math.exp(-t * 330))
}

/** Knee, fingers, palm. The fingers are a rake: four clacks climbing the hand. */
export function spoonsSamples(
  rate: number,
  lane: number,
  muted = false,
): Float32Array {
  if (lane === 1 && !muted) {
    const steps = [0, 0.034, 0.064, 0.091]
    const clacks = steps.map((_, i) => clack(rate, 71 + i, 0.94 + i * 0.075))
    return normalise(
      make(rate, 0.26, (t) =>
        clacks.reduce(
          (sum, hit, i) => sum + hit(t - steps[i]!, 0.005) * (0.7 + i * 0.12),
          0,
        ),
      ),
    )
  }
  const hit = clack(rate, 67 + lane, lane === 0 ? 0.92 : 1.06)
  const cloth = noise(79)
  const soft = lowpass(rate, lane === 0 ? 420 : 1500)
  const body = highpass(rate, lane === 0 ? 70 : 420)
  let phase = 0
  return normalise(
    make(rate, muted ? 0.12 : 0.24, (t) => {
      // A thigh thumps; a cupped hand is a small round room.
      phase +=
        (2 * Math.PI * (lane === 0 ? 118 + 90 * Math.exp(-t * 70) : 860)) / rate
      const under =
        lane === 0
          ? 1.25 * Math.sin(phase) * Math.exp(-t * 26)
          : 0.6 * Math.sin(phase) * Math.exp(-t * 48)
      const slap = body(soft(cloth())) * 2.2 * Math.exp(-t * 75)
      return (
        (muted ? 0.3 : 1) * hit(t, lane === 0 ? 0.007 : 0.0045) +
        (muted ? 1.4 : 1) * (under + slap)
      )
    }),
  )
}

/** One bounce of a held rake, light enough to come ten to the second. */
export function rattleSamples(rate: number): Float32Array {
  const hit = clack(rate, 83, 1.02)
  return normalise(
    make(rate, 0.09, (t) => hit(t, 0.004)),
    0.8,
  )
}

export const DRUM_SAMPLES = {
  kick: (rate: number) => {
    const click = noise(3)
    let phase = 0
    return normalise(
      make(rate, 0.42, (t) => {
        phase += (2 * Math.PI * (46 + 130 * Math.exp(-t * 34))) / rate
        return (
          Math.tanh(1.7 * Math.sin(phase) * Math.exp(-t * 9)) +
          click() * 0.25 * Math.exp(-t * 260)
        )
      }),
    )
  },
  snare: (rate: number) => {
    const wires = noise(5)
    const high = highpass(rate, 1400)
    return normalise(
      make(
        rate,
        0.3,
        (t) =>
          0.65 *
            Math.sin(2 * Math.PI * (185 + 60 * Math.exp(-t * 60)) * t) *
            Math.exp(-t * 24) +
          high(wires()) * 0.95 * Math.exp(-t * 17),
      ),
    )
  },
  hat: (rate: number) => {
    const sizzle = noise(7)
    const high = highpass(rate, 7800)
    return normalise(
      make(rate, 0.09, (t) => high(sizzle()) * Math.exp(-t * 62)),
      0.7,
    )
  },
  crash: (rate: number) => {
    const wash = noise(9)
    const high = highpass(rate, 3800)
    return normalise(
      make(
        rate,
        2.4,
        (t) =>
          high(wash()) *
          (0.75 * Math.exp(-t * 2.1) + 0.5 * Math.exp(-t * 16)) *
          Math.min(1, t * 900),
      ),
    )
  },
  tom: (rate: number) => {
    let phase = 0
    return normalise(
      make(rate, 0.5, (t) => {
        phase += (2 * Math.PI * (92 + 70 * Math.exp(-t * 18))) / rate
        return Math.sin(phase) * Math.exp(-t * 8)
      }),
    )
  },
  clap: (rate: number) => {
    const hands = noise(13)
    const high = highpass(rate, 900)
    const low = lowpass(rate, 4200)
    return normalise(
      make(rate, 0.26, (t) => {
        const slaps =
          t < 0.033 ? Math.exp(-(t % 0.011) * 330) : Math.exp(-(t - 0.033) * 22)
        return low(high(hands())) * slaps
      }),
    )
  },
  /** The big drum at the back, struck with something like regret. */
  gran: (rate: number) => {
    const skin = noise(15)
    const soft = lowpass(rate, 240)
    let phase = 0
    return normalise(
      make(rate, 1.5, (t) => {
        phase += (2 * Math.PI * (39 + 30 * Math.exp(-t * 22))) / rate
        return Math.tanh(
          1.6 * Math.sin(phase) * Math.exp(-t * 3.6) * Math.min(1, t * 400) +
            soft(skin()) * 2.4 * Math.exp(-t * 26),
        )
      }),
    )
  },
  /** One cannon, outdoors, for people who ask for cannon. */
  cannon: (rate: number) => {
    const powder = noise(19)
    const roll = lowpass(rate, 130)
    const mouth = lowpass(rate, 1500)
    let phase = 0
    return normalise(
      make(rate, 2.8, (t) => {
        const n = powder()
        phase += (2 * Math.PI * (30 + 74 * Math.exp(-t * 11))) / rate
        return Math.tanh(
          2.1 * Math.sin(phase) * Math.exp(-t * 3) * Math.min(1, t * 500) +
            mouth(n) * 2.6 * Math.exp(-t * 11) +
            roll(n) * 5 * Math.exp(-t * 1.35),
        )
      }),
    )
  },
} as const

export const BELL_HZ = 311.13

/** Kettledrum tuned to 110 Hz; the player shifts it. */
export function timpaniSamples(rate: number): Float32Array {
  const stick = noise(17)
  const soft = lowpass(rate, 500)
  const partials = [
    [1, 1, 1.5],
    [1.504, 0.6, 1.1],
    [1.742, 0.3, 0.8],
    [2, 0.35, 0.7],
    [2.245, 0.2, 0.5],
  ] as const
  return normalise(
    make(rate, 2, (t) => {
      let sum = soft(stick()) * 3 * Math.exp(-t * 60)
      for (const [ratio, level, decay] of partials)
        sum +=
          level *
          Math.sin(2 * Math.PI * 110 * ratio * t) *
          Math.exp(-t / (decay / 2.4))
      return sum * Math.min(1, t * 500)
    }),
  )
}

/** A tower bell tuned to E flat; the player shifts it. The minor third is what makes it a bell. */
export function bellSamples(rate: number): Float32Array {
  const partials = [
    [0.5, 0.45, 4],
    [1, 1, 3],
    [1.19, 0.55, 2.2],
    [1.5, 0.3, 1.5],
    [2, 0.7, 1.7],
    [2.52, 0.3, 0.9],
    [3.01, 0.24, 0.7],
    [4.1, 0.18, 0.4],
  ] as const
  return normalise(
    make(rate, 4, (t) => {
      let sum = 0
      for (const [ratio, level, decay] of partials)
        sum +=
          level *
          Math.sin(2 * Math.PI * BELL_HZ * ratio * t) *
          Math.exp(-t / (decay * 0.5))
      return sum * Math.min(1, t * 900)
    }),
  )
}

/** Applause as it is: a few hundred people, each with their own two hands. */
export function applauseSamples(
  rate: number,
  seconds = 4,
  hands = 260,
  seed = 23,
): Float32Array {
  const random = noise(seed)
  const unit = () => (random() + 1) / 2
  const out = new Float32Array(Math.ceil(rate * seconds))
  for (let person = 0; person < hands; person++) {
    const every = 0.19 + unit() * 0.16
    const tone = 700 + unit() * 1500
    const level = 0.15 + unit() ** 3
    for (
      let at = unit() * every;
      at < seconds;
      at += every * (0.9 + unit() * 0.2)
    ) {
      const start = Math.floor(at * rate)
      const length = Math.floor(rate * 0.012)
      let y = 0
      let z = 0
      const k = (2 * Math.PI * tone) / rate
      for (let i = 0; i < length; i++) {
        // A tiny resonator excited by a puff of noise.
        const x = random() * Math.exp(-i / (rate * 0.0022))
        z += k * (x - y - z * 0.6)
        y += k * z
        out[(start + i) % out.length]! += y * level
      }
    }
  }
  return normalise(out, 0.8)
}

/** A house on its feet: breath and voices moving together. Loops. */
export function cheerSamples(
  rate: number,
  seconds = 4,
  seed = 29,
): Float32Array {
  const air = noise(seed)
  const out = new Float32Array(Math.ceil(rate * seconds))
  const formants = [
    [620, 1, 90],
    [1080, 0.7, 120],
    [2500, 0.28, 220],
  ] as const
  const state = formants.map(() => ({ a: 0, b: 0 }))
  for (let i = 0; i < out.length; i++) {
    const t = i / rate
    const x = air()
    const turn = (2 * Math.PI) / seconds
    const swell =
      0.75 + 0.15 * Math.sin(turn * 2 * t) + 0.1 * Math.sin(turn * 5 * t + 1)
    let sum = 0
    formants.forEach(([hz, level, width], f) => {
      const s = state[f]!
      const wander = hz * (1 + 0.05 * Math.sin(turn * (3 + f) * t + f))
      const r = Math.exp((-Math.PI * width) / rate)
      const y =
        x + 2 * r * Math.cos((2 * Math.PI * wander) / rate) * s.a - r * r * s.b
      s.b = s.a
      s.a = y
      sum += y * level * (1 - r)
    })
    out[i] = sum * swell
  }
  const blend = Math.round(rate * 0.25)
  for (let i = 0; i < blend; i++) {
    const mix = i / blend
    out[i] = out[i]! * mix + out[out.length - blend + i]! * (1 - mix)
  }
  return normalise(out.slice(0, out.length - blend), 0.8)
}

/** Six hundred people breathing in at once. */
export function gaspSamples(rate: number): Float32Array {
  const air = noise(37)
  let a = 0
  let b = 0
  return normalise(
    make(rate, 0.75, (t) => {
      const hz = 700 + 1500 * Math.min(1, t * 2.2)
      const r = Math.exp((-Math.PI * 420) / rate)
      const y =
        air() + 2 * r * Math.cos((2 * Math.PI * hz) / rate) * a - r * r * b
      b = a
      a = y
      return y * Math.min(1, t * 9) * Math.exp(-Math.max(0, t - 0.38) * 14)
    }),
    0.7,
  )
}

/** Somebody in row F. */
export function coughSamples(rate: number): Float32Array {
  const throat = noise(41)
  const low = lowpass(rate, 1300)
  const high = highpass(rate, 260)
  return normalise(
    make(rate, 0.62, (t) => {
      const burst = (at: number, hold: number) =>
        t < at ? 0 : Math.min(1, (t - at) * 200) * Math.exp(-(t - at) / hold)
      const voice = Math.sign(Math.sin(2 * Math.PI * (150 - 60 * t) * t)) * 0.35
      return (
        high(low(throat() + voice)) *
        (burst(0, 0.06) + 0.75 * burst(0.27, 0.08))
      )
    }),
    0.5,
  )
}

/** A hall's echo: noise that fades and darkens. Two of them make it wide. */
export function hallSamples(
  rate: number,
  seconds: number,
  seed: number,
): Float32Array {
  const random = noise(seed)
  let y = 0
  return normalise(
    make(rate, seconds, (t) => {
      const dull = Math.min(0.9, 0.2 + (0.7 * t) / seconds)
      y = y * dull + random() * (1 - dull)
      return t < 0.012 ? 0 : y * Math.pow(10, (-3 * t) / seconds)
    }),
    0.5,
  )
}

export type WaveKind =
  'ensemble' | 'reed' | 'pipe' | 'deep' | 'edge' | 'squeeze'

/** How strong the nth harmonic of each tone colour is. */
const HARMONICS: Record<WaveKind, (n: number) => number> = {
  ensemble: (n) => 1 / n,
  reed: (n) => (n % 2 ? 1.6 : 0.6) / n,
  pipe: (n) => [1, 0.28, 0.07, 0.03][n - 1] ?? 0,
  deep: (n) => (n === 1 ? 1.9 : 0.55 / n),
  edge: (n) => (n % 2 ? 1.25 : 0.75) / n,
  squeeze: (n) => (n % 2 ? 1.2 : 0.9) / n ** 0.85,
}
/** Players of one part are never perfectly together: this many hertz apart. */
const SPREAD: Record<WaveKind, number> = {
  ensemble: 1,
  reed: 0,
  pipe: 0,
  deep: 0,
  edge: 1,
  squeeze: 3,
}

/**
 * One second of a steady tone at a whole number of hertz, so it loops without
 * a seam. A note replays it faster or slower; that is one source where
 * oscillators would need several, which a headset notices.
 */
export function waveSamples(
  rate: number,
  kind: WaveKind,
  hz: number,
): Float32Array {
  const size = 2048
  const cycle = new Float32Array(size)
  const top = Math.max(1, Math.min(160, Math.floor((rate * 0.23) / hz)))
  for (let n = 1; n <= top; n++) {
    const level = HARMONICS[kind](n) * (1 - (0.7 * n) / (top + 1))
    if (!level) continue
    for (let i = 0; i < size; i++)
      cycle[i]! += level * Math.sin((2 * Math.PI * n * i) / size)
  }
  const at = (turn: number) => {
    const x = (turn - Math.floor(turn)) * size
    const i = Math.floor(x)
    return cycle[i]! + (x - i) * (cycle[(i + 1) % size]! - cycle[i]!)
  }
  const out = new Float32Array(rate)
  const spread = SPREAD[kind]
  for (let i = 0; i < out.length; i++) {
    const t = i / rate
    out[i] = at(hz * t) + (spread ? at((hz + spread) * t + 0.31) : 0)
  }
  return normalise(out, 0.8)
}

/** A plucked string section at `hz`; the player shifts it to each note. */
export function pizzSamples(rate: number, hz: number): Float32Array {
  const tone = waveSamples(rate, 'ensemble', hz)
  const soft = lowpass(rate, hz * 5 + 350)
  const pick = noise(61)
  return normalise(
    make(
      rate,
      0.7,
      (t, i) =>
        soft(
          (tone[i % tone.length]! + pick() * 0.3 * Math.exp(-t * 300)) *
            Math.exp(-t * 9.5),
        ) * Math.min(1, t * 700),
    ),
  )
}

/**
 * A plucked wire over a drum skin at `hz`: a burst of noise going round a
 * loop one wave long, losing its brightness on every trip.
 */
export function banjoSamples(rate: number, hz: number): Float32Array {
  const period = rate / hz - 0.38
  const size = Math.max(2, Math.ceil(period))
  const part = size - period
  const pick = noise(89)
  const line = new Float32Array(size)
  for (let i = 0; i < size; i++) line[i] = pick()
  const skin = highpass(rate, 260)
  const tap = noise(97)
  const loss = Math.pow(0.001, 1 / (hz * 0.75))
  let last = 0
  let held = 0
  return normalise(
    make(rate, 0.8, (t, i) => {
      const at = i % size
      const now = line[at]!
      const next = line[(at + 1) % size]!
      const between = now + (next - now) * part
      line[at] = loss * (0.62 * between + 0.38 * last)
      last = between
      held += 0.35 * (now - held)
      return (
        skin(now * 0.75 + held * 0.5) * Math.exp(-t * 2.2) +
        tap() * 0.2 * Math.exp(-t * 420)
      )
    }),
  )
}
