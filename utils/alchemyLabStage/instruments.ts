// The laboratory's instruments, worked out from nothing: struck steel, plucked
// wire, bowed strings, singing glass, skin and breath. Each is a short
// recording that the score plays higher or lower. No recording comes from
// anywhere else, and the same numbers come out on every device.

export const RATE = 24_000

export type Instrument =
  | 'celesta'
  | 'dulcimer'
  | 'strings'
  | 'glass'
  | 'choir'
  | 'bell'
  | 'growl'
  | 'drum'
  | 'tick'
  | 'zill'
  | 'whisper'

export interface Recording {
  instrument: Instrument
  /** The note it was made at, as a MIDI number. */
  root: number
  seconds: number
}

/** What the first bars need comes first. */
export const RECORDINGS: readonly Recording[] = [
  { instrument: 'strings', root: 60, seconds: 5.6 },
  { instrument: 'celesta', root: 76, seconds: 2.4 },
  { instrument: 'strings', root: 38, seconds: 5.6 },
  { instrument: 'dulcimer', root: 62, seconds: 2.6 },
  { instrument: 'drum', root: 60, seconds: 1.1 },
  { instrument: 'whisper', root: 60, seconds: 3.6 },
  { instrument: 'celesta', root: 88, seconds: 1.8 },
  { instrument: 'dulcimer', root: 74, seconds: 2.2 },
  { instrument: 'dulcimer', root: 50, seconds: 2.8 },
  { instrument: 'strings', root: 69, seconds: 5.2 },
  { instrument: 'whisper', root: 61, seconds: 3.2 },
  { instrument: 'glass', root: 79, seconds: 5.6 },
  { instrument: 'tick', root: 60, seconds: 0.18 },
  { instrument: 'zill', root: 60, seconds: 1.2 },
  { instrument: 'choir', root: 64, seconds: 5.6 },
  { instrument: 'bell', root: 62, seconds: 5 },
  { instrument: 'growl', root: 38, seconds: 5.2 },
]

const TAU = Math.PI * 2
/** Samples worked out before the caller gets a chance to do something else. */
const STRIDE = 1200

export const hz = (note: number) => 440 * 2 ** ((note - 69) / 12)

function dice(seed: number) {
  let state = seed * 7919 + 1
  return () => {
    state = (state * 16_807) % 2_147_483_647
    return state / 2_147_483_647
  }
}

type Work = Generator<void, void>

/** Rings at a few frequencies, each dying away in its own time. */
function* ring(
  out: Float32Array,
  pitch: number,
  modes: readonly (readonly [ratio: number, loud: number, seconds: number])[],
): Work {
  for (const [ratio, loud, seconds] of modes) {
    const turn = (TAU * pitch * ratio) / RATE
    if (turn > Math.PI * 0.95) continue
    const fade = Math.exp(-6.9 / (seconds * RATE))
    const next = 2 * Math.cos(turn) * fade
    const last = fade * fade
    let before = 0
    let now = Math.sin(turn) * loud
    for (let n = 0; n < out.length; n++) {
      out[n]! += before
      const then = next * now - last * before
      before = now
      now = then
      if (n % STRIDE === 0) yield
    }
  }
}

/** A filter that keeps what is near one pitch, or what is below it. */
function filter(kind: 'low' | 'band', pitch: number, sharp: number) {
  const turn = (TAU * Math.min(pitch, RATE * 0.45)) / RATE
  const cos = Math.cos(turn)
  const alpha = Math.sin(turn) / (2 * sharp)
  const scale = 1 / (1 + alpha)
  const b0 = (kind === 'low' ? (1 - cos) / 2 : alpha) * scale
  const b1 = kind === 'low' ? (1 - cos) * scale : 0
  const b2 = kind === 'low' ? b0 : -b0
  const a1 = -2 * cos * scale
  const a2 = (1 - alpha) * scale
  let x1 = 0
  let x2 = 0
  let y1 = 0
  let y2 = 0
  return (x: number) => {
    const y = b0 * x + b1 * x1 + b2 * x2 - a1 * y1 - a2 * y2
    x2 = x1
    x1 = x
    y2 = y1
    y1 = y
    return y
  }
}

/** One bowed string: a saw with its corner rounded off, and an unsteady hand. */
function bow(pitch: number, seed: number, sway = 0.0035) {
  const roll = dice(seed)
  const speed = (TAU * (4.6 + roll() * 1.3)) / RATE
  const start = roll() * TAU
  const tune = 2 ** ((roll() - 0.5) / 95)
  let phase = roll()
  return (n: number) => {
    const settle = Math.min(1, n / (RATE * 1.1))
    const step =
      ((pitch * tune) / RATE) *
      (1 + sway * settle * Math.sin(start + n * speed))
    phase += step
    if (phase >= 1) phase -= 1
    let value = 2 * phase - 1
    if (phase < step) {
      const t = phase / step
      value -= t + t - t * t - 1
    } else if (phase > 1 - step) {
      const t = (phase - 1) / step
      value -= t * t + t + t + 1
    }
    return value
  }
}

const swell = (n: number, size: number, rise: number, fall: number) =>
  Math.min(1, n / (rise * RATE)) *
  Math.min(1, Math.max(0, (size - n) / (fall * RATE)))
const round = (value: number) => value * value * (3 - 2 * value)

function* celesta(out: Float32Array, pitch: number): Work {
  yield* ring(out, pitch, [
    [1, 1, 2.1],
    [1.0016, 0.35, 1.5],
    [2.003, 0.1, 0.9],
    [3.94, 0.16, 0.34],
    [9.1, 0.07, 0.09],
  ])
  const roll = dice(3)
  const felt = filter('band', 1900, 1.2)
  for (let n = 0; n < RATE * 0.02; n++)
    out[n]! += felt(roll() * 2 - 1) * 0.28 * Math.exp(-n / 110)
}

/** How much of its edge a wire loses each time round. */
const DAMP = 0.24

function* dulcimer(out: Float32Array, pitch: number): Work {
  for (const [course, cents] of [-2.4, 1.9].entries()) {
    const tuned = pitch * 2 ** (cents / 1200)
    const length = RATE / tuned - DAMP
    const whole = Math.floor(length - 0.2)
    const part = length - whole
    const allpass = (1 - part) / (1 + part)
    const wire = new Float32Array(whole)
    const roll = dice(11 + course)
    const hammer = filter('low', 4200, 0.7)
    for (let n = 0; n < whole; n++) wire[n] = hammer(roll() * 2 - 1)
    const strike = Math.floor(whole * 0.13) || 1
    const struck = wire.map((value, n) => value - wire[(n + strike) % whole]!)
    const keep = 0.9992 ** (440 / pitch)
    let at = 0
    let last = 0
    let heldIn = 0
    let heldOut = 0
    for (let n = 0; n < out.length; n++) {
      const value = struck[at]!
      out[n]! += value * 0.5
      const soft = (value * (1 - DAMP) + last * DAMP) * keep
      last = value
      heldOut = allpass * (soft - heldOut) + heldIn
      heldIn = soft
      struck[at] = heldOut
      at = (at + 1) % whole
      if (n % STRIDE === 0) yield
    }
  }
  yield* ring(out, 1, [
    [190, 0.1, 0.16],
    [410, 0.05, 0.1],
  ])
}

function* strings(out: Float32Array, pitch: number): Work {
  const low = pitch < 120
  const players = Array.from({ length: low ? 4 : 7 }, (_, n) =>
    bow(pitch, 21 + n * 5, low ? 0.002 : 0.0035),
  )
  const warm = filter('low', low ? 520 : 1150 + pitch, 0.6)
  const body = filter('band', low ? 210 : 470, 0.8)
  for (let n = 0; n < out.length; n++) {
    let sum = 0
    for (const play of players) sum += play(n)
    const dry = warm(sum)
    out[n] = (dry + body(sum) * 0.5) * round(swell(n, out.length, 0.9, 1.1))
    if (n % STRIDE === 0) yield
  }
}

function* glass(out: Float32Array, pitch: number): Work {
  const roll = dice(5)
  const breath = filter('band', pitch * 2, 6)
  const turn = (TAU * pitch) / RATE
  for (let n = 0; n < out.length; n++) {
    const wet = 1 + 0.22 * Math.sin((n * TAU * 3.7) / RATE)
    const drift = 5 * Math.sin((n * TAU * 0.31) / RATE)
    const angle = turn * n + drift * 0.08
    const tone =
      Math.sin(angle) +
      0.16 * Math.sin(angle * 2.001) +
      0.07 * Math.sin(angle * 3.003)
    out[n] =
      (tone * wet + breath(roll() * 2 - 1) * 0.5) *
      round(swell(n, out.length, 0.7, 1.4))
    if (n % STRIDE === 0) yield
  }
}

function* choir(out: Float32Array, pitch: number): Work {
  const singers = Array.from({ length: 4 }, (_, n) => bow(pitch, 61 + n, 0.006))
  const vowel = (
    [
      [430, 5, 1],
      [860, 7, 0.55],
      [2500, 9, 0.12],
    ] as const
  ).map(([at, sharp, loud]) => ({ keep: filter('band', at, sharp), loud }))
  const roll = dice(67)
  const air = filter('band', 2600, 1.5)
  for (let n = 0; n < out.length; n++) {
    let sum = 0
    for (const sing of singers) sum += sing(n)
    let value = air(roll() * 2 - 1) * 0.12
    for (const { keep, loud } of vowel) value += keep(sum) * loud
    out[n] = value * round(swell(n, out.length, 1, 1.3))
    if (n % STRIDE === 0) yield
  }
}

function* bell(out: Float32Array, pitch: number): Work {
  yield* ring(out, pitch, [
    [0.5, 0.5, 5],
    [1, 0.7, 4],
    [1.19, 0.45, 2.8],
    [1.5, 0.22, 2],
    [2, 0.5, 2.2],
    [2.51, 0.16, 1.1],
    [3.01, 0.14, 0.9],
    [4.1, 0.1, 0.5],
  ])
}

/** What a metal band sounds like from the bottom of a well. */
function* growl(out: Float32Array, pitch: number): Work {
  const one = bow(pitch, 81, 0.001)
  const two = bow(pitch * 1.5, 82, 0.001)
  const cabinet = filter('low', 620, 0.9)
  for (let n = 0; n < out.length; n++) {
    out[n] =
      cabinet(Math.tanh((one(n) + two(n) * 0.7) * 2.6)) *
      round(swell(n, out.length, 0.25, 1.6))
    if (n % STRIDE === 0) yield
  }
}

function* drum(out: Float32Array): Work {
  const roll = dice(91)
  const palm = filter('low', 900, 0.7)
  let phase = 0
  for (let n = 0; n < out.length; n++) {
    const t = n / RATE
    phase += (TAU * (74 + 46 * Math.exp(-t * 26))) / RATE
    out[n] =
      Math.sin(phase) * Math.exp(-t * 5.2) +
      Math.sin(phase * 1.593) * 0.32 * Math.exp(-t * 9) +
      Math.sin(phase * 2.136) * 0.2 * Math.exp(-t * 13) +
      palm(roll() * 2 - 1) * 0.7 * Math.exp(-t * 60)
    if (n % STRIDE === 0) yield
  }
}

function* tick(out: Float32Array): Work {
  const roll = dice(101)
  const wood = filter('band', 1150, 5)
  const nail = filter('band', 3100, 2)
  for (let n = 0; n < out.length; n++) {
    const noise = (roll() * 2 - 1) * Math.exp(-n / 60)
    out[n] = wood(noise) * 2.4 + nail(noise) * 0.5
  }
  yield
}

function* zill(out: Float32Array): Work {
  yield* ring(out, 1, [
    [3180, 0.5, 0.9],
    [3212, 0.5, 0.8],
    [4740, 0.36, 0.6],
    [6930, 0.3, 0.4],
    [8610, 0.24, 0.3],
    [10_150, 0.16, 0.2],
  ])
}

/** Somebody in the walls, two syllables short of saying something. */
function* whisper(out: Float32Array, _pitch: number, root: number): Work {
  const roll = dice(root * 3)
  const mouth = [
    [380, 900, 2500],
    [300, 2050, 2900],
    [620, 1150, 2400],
    [340, 760, 2200],
    [450, 1750, 2600],
  ]
  const steps: { from: number; to: number; loud: number; shape: number }[] = []
  for (let at = 0.25; at < out.length / RATE - 0.5;) {
    const long = 0.11 + roll() * 0.2
    steps.push({
      from: at,
      to: at + long,
      loud: 0.45 + roll() * 0.55,
      shape: Math.floor(roll() * mouth.length),
    })
    at += long + (roll() < 0.28 ? 0.24 : 0.02)
  }
  for (const { from, to, loud, shape } of steps) {
    const shaped = mouth[shape]!.map((at) => filter('band', at, 5))
    const teeth = filter('band', 6400, 1.6)
    const hiss = roll() < 0.4 ? 0.5 : 0.06
    const size = Math.floor((to - from) * RATE)
    for (let n = 0; n < size; n++) {
      const noise = roll() * 2 - 1
      const open = Math.sin((Math.PI * n) / size) ** 0.7 * loud
      const index = Math.floor(from * RATE) + n
      let value = teeth(noise) * hiss * (n < size * 0.4 ? 1 : 0.15)
      for (const [k, keep] of shaped.entries())
        value += (keep(noise) * 1.4) / (1 + k * 0.5)
      if (index < out.length) out[index]! += value * open
      if (n % STRIDE === 0) yield
    }
  }
}

const MAKERS: Record<
  Instrument,
  (out: Float32Array, pitch: number, root: number) => Work
> = {
  celesta,
  dulcimer,
  strings,
  glass,
  choir,
  bell,
  growl,
  drum,
  tick,
  zill,
  whisper,
}

/** Works one recording out a little at a time, so that nothing else waits. */
export function* recordTape({
  instrument,
  root,
  seconds,
}: Recording): Generator<void, Float32Array> {
  const out = new Float32Array(Math.round(seconds * RATE))
  yield* MAKERS[instrument](out, hz(root), root)
  let most = 1e-6
  for (const value of out) most = Math.max(most, Math.abs(value))
  const tail = Math.min(out.length, Math.round(RATE * 0.12))
  for (let n = 0; n < out.length; n++)
    out[n]! *= (0.9 / most) * Math.min(1, (out.length - n) / tail)
  return out
}

/** The laboratory's own echo: wood, stone and three hundred globes. */
export function* echo(
  seconds = 1.9,
): Generator<void, [Float32Array, Float32Array]> {
  const ears = [0, 1].map((ear) => {
    const out = new Float32Array(Math.round(seconds * RATE))
    return { out, roll: dice(131 + ear * 17) }
  })
  for (const { out, roll } of ears) {
    let soft = 0
    const wait = Math.round(0.014 * RATE)
    for (let n = wait; n < out.length; n++) {
      const t = (n - wait) / RATE
      const dull = 0.25 + 0.6 * Math.min(1, t / seconds)
      soft += (roll() * 2 - 1 - soft) * (1 - dull)
      out[n] = soft * Math.exp((-5.6 * t) / seconds) * Math.min(1, t / 0.02)
      if (n % STRIDE === 0) yield
    }
    let power = 0
    for (const value of out) power += value * value
    const scale = 1 / Math.sqrt(power)
    for (let n = 0; n < out.length; n++) out[n]! *= scale
  }
  return [ears[0]!.out, ears[1]!.out]
}

/** Which recording is nearest to a note. */
export function nearest(instrument: Instrument, note: number): Recording {
  return RECORDINGS.filter((entry) => entry.instrument === instrument).reduce(
    (best, entry) =>
      Math.abs(entry.root - note) < Math.abs(best.root - note) ? entry : best,
  )
}
