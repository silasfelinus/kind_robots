// Finds the beat all the way through a recording the player brings, so a
// cowbell part can sit on it even as a live band breathes. The sound stays on
// the player's device: this takes decoded samples and returns beat times.
//
// The Cube World analyser (cube-world/beatChart.ts) estimates one steady
// tempo from clear pulses, up to three minutes; this follows the beat through
// a whole song and a dense mix: onset strength from a short-time spectrum, a
// tempo from its autocorrelation, then the best-scoring chain of beats.
import type { BeatGrid } from './chart'

export const MAX_RECORDING_SECONDS = 15 * 60
const RATE = 11025
const FFT = 512
const HOP = 128
const BANDS = 24
export const FRAME_SECONDS = HOP / RATE

export type FoundBeats = BeatGrid & { bpm: number; confidence: number }

/** Averages the samples down to the analysis rate. */
function resample(samples: Float32Array, rate: number): Float32Array {
  const step = rate / RATE
  const out = new Float32Array(Math.floor(samples.length / step))
  for (let i = 0; i < out.length; i++) {
    const from = Math.floor(i * step)
    const to = Math.max(from + 1, Math.floor((i + 1) * step))
    let sum = 0
    for (let j = from; j < to; j++) sum += samples[j] ?? 0
    out[i] = sum / (to - from)
  }
  return out
}

/** In-place radix-2 FFT. */
function fft(re: Float32Array, im: Float32Array) {
  const n = re.length
  for (let i = 1, j = 0; i < n; i++) {
    let bit = n >> 1
    for (; j & bit; bit >>= 1) j ^= bit
    j ^= bit
    if (i < j) {
      const r = re[i]!
      re[i] = re[j]!
      re[j] = r
      const m = im[i]!
      im[i] = im[j]!
      im[j] = m
    }
  }
  for (let size = 2; size <= n; size <<= 1) {
    const angle = (-2 * Math.PI) / size
    const wr = Math.cos(angle)
    const wi = Math.sin(angle)
    for (let start = 0; start < n; start += size) {
      let cr = 1
      let ci = 0
      for (let k = 0; k < size / 2; k++) {
        const a = start + k
        const b = a + size / 2
        const tr = re[b]! * cr - im[b]! * ci
        const ti = re[b]! * ci + im[b]! * cr
        re[b] = re[a]! - tr
        im[b] = im[a]! - ti
        re[a] = re[a]! + tr
        im[a] = im[a]! + ti
        const next = cr * wr - ci * wi
        ci = cr * wi + ci * wr
        cr = next
      }
    }
  }
}

/** Where each band of the spectrum starts, low bands narrow and high ones wide. */
function bandEdges(): number[] {
  const top = FFT / 2
  return Array.from({ length: BANDS + 1 }, (_, i) =>
    Math.round(1 + (top - 1) * ((Math.pow(40, i / BANDS) - 1) / 39)),
  )
}

/** How much louder each frame is than the last, across the spectrum. */
async function onsetStrength(
  samples: Float32Array,
  breathe: (done: number) => Promise<void>,
): Promise<Float32Array> {
  const frames = Math.max(0, Math.floor((samples.length - FFT) / HOP))
  const strength = new Float32Array(frames)
  const window = Float32Array.from(
    { length: FFT },
    (_, i) => 0.5 - 0.5 * Math.cos((2 * Math.PI * i) / FFT),
  )
  const edges = bandEdges()
  const re = new Float32Array(FFT)
  const im = new Float32Array(FFT)
  let previous = new Float32Array(BANDS)
  for (let frame = 0; frame < frames; frame++) {
    for (let i = 0; i < FFT; i++) {
      re[i] = samples[frame * HOP + i]! * window[i]!
      im[i] = 0
    }
    fft(re, im)
    const bands = new Float32Array(BANDS)
    let rise = 0
    for (let band = 0; band < BANDS; band++) {
      const to = Math.max(edges[band]! + 1, edges[band + 1]!)
      let energy = 0
      for (let bin = edges[band]!; bin < to; bin++)
        energy += re[bin]! * re[bin]! + im[bin]! * im[bin]!
      bands[band] = Math.log1p(20 * Math.sqrt(energy / (to - edges[band]!)))
      rise += Math.max(0, bands[band]! - previous[band]!)
    }
    strength[frame] = frame ? rise : 0
    previous = bands
    if (frame % 2000 === 1999) await breathe(frame / frames)
  }
  // Take away the local average, so a loud chorus and a quiet verse count alike.
  const reach = Math.round(0.5 / FRAME_SECONDS)
  const sums = new Float64Array(frames + 1)
  const squares = new Float64Array(frames + 1)
  for (let i = 0; i < frames; i++) {
    sums[i + 1] = sums[i]! + strength[i]!
    squares[i + 1] = squares[i]! + strength[i]! ** 2
  }
  const wide = reach * 8
  const flat = new Float32Array(frames)
  for (let i = 0; i < frames; i++) {
    const a = Math.max(0, i - reach)
    const b = Math.min(frames, i + reach + 1)
    const c = Math.max(0, i - wide)
    const d = Math.min(frames, i + wide + 1)
    const mean = (sums[b]! - sums[a]!) / (b - a)
    const around = (sums[d]! - sums[c]!) / (d - c)
    const spread = Math.sqrt(
      Math.max(1e-6, (squares[d]! - squares[c]!) / (d - c) - around * around),
    )
    flat[i] = Math.max(0, strength[i]! - mean) / (spread + 0.05)
  }
  return flat
}

/** Frames in one beat: the strongest regular spacing, leaning toward walking pace. */
function beatPeriod(onsets: Float32Array): number {
  const shortest = Math.round(60 / 190 / FRAME_SECONDS)
  const longest = Math.round(60 / 62 / FRAME_SECONDS)
  const lags = longest * 4 + 4
  const auto = new Float32Array(lags + 1)
  for (let lag = shortest - 1; lag <= lags; lag++) {
    let sum = 0
    for (let i = lag; i < onsets.length; i++)
      sum += onsets[i]! * onsets[i - lag]!
    auto[lag] = sum / Math.max(1, onsets.length - lag)
  }
  const near = (lag: number) => {
    const at = Math.round(lag)
    return Math.max(auto[at - 1] ?? 0, auto[at] ?? 0, auto[at + 1] ?? 0)
  }
  let best = shortest
  let bestScore = -1
  for (let lag = shortest; lag <= longest; lag += 0.25) {
    const bpm = 60 / (lag * FRAME_SECONDS)
    const lean = Math.exp(-0.5 * (Math.log2(bpm / 118) / 0.7) ** 2)
    const score =
      lean *
      (near(lag) +
        0.6 * near(lag * 2) +
        0.35 * near(lag * 3) +
        0.35 * near(lag * 4))
    if (score > bestScore) {
      bestScore = score
      best = lag
    }
  }
  return best
}

/** The chain of frames that lands on strong onsets while keeping close to the period. */
function chain(onsets: Float32Array, period: number): number[] {
  const n = onsets.length
  const score = new Float32Array(n)
  const from = new Int32Array(n).fill(-1)
  const shortest = Math.max(1, Math.round(period * 0.6))
  const longest = Math.round(period * 1.6)
  const cost = new Float32Array(longest + 1)
  for (let gap = shortest; gap <= longest; gap++)
    cost[gap] = 120 * Math.log(gap / period) ** 2
  for (let i = 0; i < n; i++) {
    let best = 0
    for (let gap = shortest; gap <= longest && gap <= i; gap++) {
      const value = score[i - gap]! - cost[gap]!
      if (value > best) {
        best = value
        from[i] = i - gap
      }
    }
    score[i] = onsets[i]! + best
  }
  let end = n - 1
  for (let i = Math.max(0, n - longest); i < n; i++)
    if (score[i]! > score[end]!) end = i
  const beats: number[] = []
  for (let i = end; i >= 0; i = from[i]!) beats.push(i)
  return beats.reverse()
}

/** The exact top of the onset near a frame, between frames. */
function peakNear(onsets: Float32Array, frame: number): number {
  let top = frame
  for (
    let i = Math.max(1, frame - 2);
    i <= Math.min(onsets.length - 2, frame + 2);
    i++
  )
    if (onsets[i]! > onsets[top]!) top = i
  const a = onsets[top - 1] ?? 0
  const b = onsets[top] ?? 0
  const c = onsets[top + 1] ?? 0
  const bend = a - 2 * b + c
  return bend < 0 ? top + (0.5 * (a - c)) / bend : top
}

export async function findBeats(
  samples: Float32Array,
  rate: number,
  progress: (done: number) => void = () => {},
): Promise<FoundBeats> {
  const duration = samples.length / rate
  if (!(rate >= 8000) || duration < 5 || duration > MAX_RECORDING_SECONDS)
    throw new Error('Choose a song between five seconds and fifteen minutes.')
  const breathe = async (done: number) => {
    progress(done * 0.9)
    await new Promise((resolve) => setTimeout(resolve, 0))
  }
  const onsets = await onsetStrength(resample(samples, rate), breathe)
  const period = beatPeriod(onsets)
  const frames = chain(onsets, period)
  // A frame's onset is heard when its window is about two thirds filled.
  const seconds = (frame: number) => (frame * HOP + FFT * 0.66) / RATE
  const raw = frames.map((frame) => seconds(peakNear(onsets, frame)))
  // Even out the finder's own jitter while following the band's.
  const beats = raw.map((time, i) => {
    const a = raw[i - 2]
    const b = raw[i + 2]
    return a === undefined || b === undefined
      ? time
      : 0.4 * time + 0.2 * (raw[i - 1]! + raw[i + 1]!) + 0.1 * (a + b)
  })
  const strengthAt = (time: number) => {
    const at = Math.round((time * RATE - FFT * 0.66) / HOP)
    let top = 0
    for (let i = at - 2; i <= at + 2; i++) top = Math.max(top, onsets[i] ?? 0)
    return top
  }
  const on = beats.map(strengthAt)
  const half = beats.map((time, i) =>
    i + 1 < beats.length ? strengthAt((time + beats[i + 1]!) / 2) : 0,
  )
  const loudest = on.concat(half).sort((a, b) => a - b)
  const top = loudest[Math.floor(loudest.length * 0.9)] || 1
  const mean = (list: readonly number[]) =>
    list.reduce((a, b) => a + b, 0) / (list.length || 1)
  let everywhere = 0
  for (let i = 0; i < onsets.length; i++) everywhere += onsets[i]!
  everywhere /= onsets.length || 1
  const span = beats.length > 1 ? beats[beats.length - 1]! - beats[0]! : 1
  progress(1)
  return {
    beats,
    offbeats: half.map((value) => Math.min(1, value / top)),
    duration,
    bpm: Math.round(((beats.length - 1) * 600) / span) / 10,
    confidence: Math.min(1, mean(on) / (everywhere * 5 + 1e-6)),
  }
}

/** The same recording counted twice as fast, half as fast, or from the next beat. */
export function recount(
  grid: FoundBeats,
  how: 'double' | 'half' | 'shift',
): FoundBeats {
  if (how === 'double') {
    const beats: number[] = []
    grid.beats.forEach((time, i) => {
      beats.push(time)
      const next = grid.beats[i + 1]
      if (next !== undefined) beats.push((time + next) / 2)
    })
    return { ...grid, beats, offbeats: beats.map(() => 0), bpm: grid.bpm * 2 }
  }
  const keep = (_: number, i: number) => i % 2 === 0
  if (how === 'half')
    return {
      ...grid,
      beats: grid.beats.filter(keep),
      offbeats: grid.beats.filter(keep).map(() => 0.5),
      bpm: grid.bpm / 2,
    }
  return {
    ...grid,
    beats: grid.beats.slice(1),
    offbeats: grid.offbeats.slice(1),
  }
}
