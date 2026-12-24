// Where sounds go to be heard. The orchestra only ever says "this, then, from there, this loud";
// a desk makes it so. One is made of Web Audio. The other writes everything down, for tests,
// and can mix it into a recording without a sound card in the building.
import type { Take } from './recipe'

export type Vec3 = [number, number, number]
/** The clue is what a puzzle is told by, and nothing may be in its way. */
export const BUSES = ['clue', 'foley', 'voice', 'toon', 'score'] as const
export type Bus = (typeof BUSES)[number]
export type Voice = {
  take: Take
  /** By the desk's clock. */ at: number
  rate: number
  /** To another speed, over so many seconds. */ glide?: readonly [
    number,
    number,
  ]
  gain: number
  bus: Bus
  /** -1 left to 1 right. */ pan: number
  /** Which way, seen from the ear, for desks that can do better than left and right. */ way?: Vec3
  /** Everything above this is lost on the way, in hertz. */ dull: number
  /** How much of the room comes back. */ wet: number
  /** Who gives way when there are too many. */ rank: number
  /** Seconds to arrive and to leave. */ in?: number
  out?: number
  /** Cut short after so long. */ stop?: number
  /** Whose idea it was: a layer of the score, or the name of what happened. */ why: string
}
export type Desk = {
  readonly now: number
  readonly awake: boolean
  play(v: Voice): boolean
  /** Takes a bus to a level, starting then, over so many seconds. */ level(
    bus: Bus,
    to: number,
    at: number,
    seconds: number,
  ): void
  volume(music: number, sounds: number): void
  dispose(): void
}
const longOf = (v: Voice, rate: number) =>
  Math.min(
    v.stop ?? 99,
    v.take.samples.length / rate / Math.min(v.rate, v.glide?.[0] ?? v.rate),
  )
/** How many at once, and who goes when one more wants in. */
export class Seats {
  private readonly taken: {
    end: number
    at: number
    rank: number
    cut: (at: number) => void
  }[] = []
  most: number
  worst = 0
  turned = 0
  constructor(most: number) {
    this.most = most
  }
  count(now: number) {
    for (let i = this.taken.length - 1; i >= 0; i--)
      if (this.taken[i]!.end <= now) this.taken.splice(i, 1)
    return this.taken.length
  }
  sit(
    at: number,
    long: number,
    rank: number,
    now: number,
    cut: (at: number) => void,
  ): boolean {
    this.count(now)
    const mine = this.taken.filter((t) => t.at < at + long && t.end > at)
    if (mine.length >= this.most) {
      const low = mine.reduce((a, b) =>
        b.rank < a.rank || (b.rank === a.rank && b.end < a.end) ? b : a,
      )
      if (low.rank >= rank) {
        this.turned++
        return false
      }
      low.cut(at)
      this.taken.splice(this.taken.indexOf(low), 1)
    }
    this.taken.push({ end: at + long, at, rank, cut })
    this.worst = Math.max(this.worst, Math.min(this.most, mine.length + 1))
    return true
  }
}

export type WebOptions = {
  voices?: number
  /** Both ears properly, for a headset; otherwise left, right and dull. */ head?: boolean
  to?: AudioNode
  rate?: number
  room?: Float32Array
}
export class WebDesk implements Desk {
  private readonly ctx: AudioContext
  private readonly buses = {} as Record<Bus, GainNode>
  private readonly music: GainNode
  private readonly sounds: GainNode
  private readonly bus: GainNode
  private readonly comp: DynamicsCompressorNode
  private readonly stopper: DynamicsCompressorNode
  private readonly trim: GainNode
  private readonly echo: ConvolverNode
  private readonly wet: GainNode
  private readonly buffers = new Map<string, AudioBuffer>()
  private readonly rate: number
  private heads = 0
  head: boolean
  readonly seats: Seats
  constructor(ctx: AudioContext, options: WebOptions = {}) {
    this.ctx = ctx
    this.rate = options.rate ?? 32000
    this.head = !!options.head
    this.seats = new Seats(options.voices ?? 32)
    this.bus = ctx.createGain()
    this.music = ctx.createGain()
    this.sounds = ctx.createGain()
    this.comp = ctx.createDynamicsCompressor()
    this.stopper = ctx.createDynamicsCompressor()
    this.trim = ctx.createGain()
    // A browser's compressor turns everything up again by itself, and more than anybody asked.
    this.trim.gain.value = 0.48
    const set = (
      n: DynamicsCompressorNode,
      t: number,
      r: number,
      k: number,
      a: number,
      e: number,
    ) => {
      n.threshold.value = t
      n.ratio.value = r
      n.knee.value = k
      n.attack.value = a
      n.release.value = e
    }
    set(this.comp, -20, 2.5, 12, 0.012, 0.18)
    set(this.stopper, -4, 20, 0, 0.001, 0.08)
    this.music.connect(this.bus)
    this.sounds.connect(this.bus)
    this.bus
      .connect(this.comp)
      .connect(this.stopper)
      .connect(this.trim)
      .connect(options.to ?? ctx.destination)
    for (const b of BUSES) {
      this.buses[b] = ctx.createGain()
      this.buses[b].connect(b === 'score' ? this.music : this.sounds)
    }
    this.echo = ctx.createConvolver()
    this.wet = ctx.createGain()
    this.wet.gain.value = 0.9
    const ir = options.room ?? tiles(ctx.sampleRate),
      half = ir.length / 2,
      room = ctx.createBuffer(2, half, ctx.sampleRate)
    room.getChannelData(0).set(ir.subarray(0, half))
    room.getChannelData(1).set(ir.subarray(half))
    this.echo.normalize = false
    this.echo.buffer = room
    this.wet.connect(this.echo).connect(this.bus)
  }
  get now() {
    return this.ctx.currentTime
  }
  get awake() {
    return this.ctx.state === 'running'
  }
  private bufferOf(t: Take) {
    let b = this.buffers.get(t.id)
    if (!b) {
      b = this.ctx.createBuffer(1, t.samples.length, this.rate)
      const own = b.getChannelData(0)
      own.set(t.samples)
      /* One copy is enough for both. */ t.samples = own
      this.buffers.set(t.id, b)
    }
    return b
  }
  play(v: Voice): boolean {
    const c = this.ctx,
      at = Math.max(v.at, c.currentTime),
      long = longOf(v, this.rate),
      src = c.createBufferSource(),
      gain = c.createGain()
    let off = false
    const cut = (t: number) => {
      off = true
      gain.gain.cancelScheduledValues(t)
      gain.gain.setTargetAtTime(0, t, 0.012)
      src.stop(t + 0.08)
    }
    if (!this.seats.sit(at, long, v.rank, c.currentTime, cut)) return false
    src.buffer = this.bufferOf(v.take)
    src.playbackRate.setValueAtTime(v.rate, at)
    if (v.glide)
      src.playbackRate.exponentialRampToValueAtTime(v.glide[0], at + v.glide[1])
    const g = gain.gain
    if (v.in) {
      g.setValueAtTime(0, at)
      g.linearRampToValueAtTime(v.gain, at + v.in)
    } else g.setValueAtTime(v.gain, at)
    if (v.out || v.stop) {
      const end = at + long,
        o = Math.min(v.out ?? 0.03, long * 0.8)
      g.setValueAtTime(v.gain, Math.max(at + (v.in ?? 0), end - o))
      g.linearRampToValueAtTime(0, end)
    }
    let last: AudioNode = src
    const nodes: AudioNode[] = [src, gain]
    if (v.dull < 11000) {
      const f = c.createBiquadFilter()
      f.type = 'lowpass'
      f.frequency.value = v.dull
      f.Q.value = 0.5
      last.connect(f)
      last = f
      nodes.push(f)
    }
    last.connect(gain)
    let out: AudioNode = gain,
      head = false
    if (this.head && v.way && this.heads < 12 && v.bus !== 'score') {
      const p = c.createPanner()
      p.panningModel = 'HRTF'
      p.distanceModel = 'linear'
      p.rolloffFactor = 0
      p.positionX.value = v.way[0]
      p.positionY.value = v.way[1]
      p.positionZ.value = -v.way[2]
      out.connect(p)
      out = p
      nodes.push(p)
      this.heads++
      head = true
    } else if (Math.abs(v.pan) > 0.02) {
      const p = c.createStereoPanner()
      p.pan.value = v.pan
      out.connect(p)
      out = p
      nodes.push(p)
    }
    out.connect(this.buses[v.bus])
    if (v.wet > 0.01) {
      const w = c.createGain()
      w.gain.value = v.wet
      out.connect(w).connect(this.wet)
      nodes.push(w)
    }
    src.onended = () => {
      for (const n of nodes) n.disconnect()
      if (head) this.heads--
    }
    src.start(at)
    if (v.stop && !off) src.stop(at + long + 0.01)
    return true
  }
  level(bus: Bus, to: number, at: number, seconds: number) {
    const g = this.buses[bus].gain,
      t = Math.max(at, this.ctx.currentTime)
    g.setTargetAtTime(to, t, Math.max(0.004, seconds / 3))
  }
  volume(music: number, sounds: number) {
    const t = this.ctx.currentTime
    this.music.gain.setTargetAtTime(music, t, 0.05)
    this.sounds.gain.setTargetAtTime(sounds, t, 0.05)
    this.wet.gain.setTargetAtTime(0.9 * Math.max(music, sounds), t, 0.05)
  }
  dispose() {
    this.trim.disconnect()
    this.buffers.clear()
  }
}
/** The room: tiles, enamel, and something soft in the middle. Left ear, then right. */
export function tiles(rate: number, seconds = 0.9): Float32Array {
  const n = Math.floor(seconds * rate),
    out = new Float32Array(n * 2)
  let s = 12345
  const next = () => {
    s = (Math.imul(s ^ (s >>> 15), 2246822519) + 0x9e3779b9) | 0
    return (s >>> 0) / 2147483648 - 1
  }
  for (let ear = 0; ear < 2; ear++) {
    let low = 0
    for (let i = 0; i < n; i++) {
      const t = i / rate,
        dull = Math.min(0.92, 0.25 + t * 0.9)
      low = next() * (1 - dull) + low * dull
      out[ear * n + i] = low * Math.exp(-t * 7.5) * 0.1 * Math.min(1, t / 0.006)
    }
    for (const [d, g] of [
      [0.0071, 0.5],
      [0.0113, -0.4],
      [0.0167, 0.34],
      [0.0229, -0.26],
      [0.0331, 0.2],
    ] as const)
      out[ear * n + Math.floor((d + ear * 0.0009) * rate)]! += g * 0.35
  }
  return out
}

/** Hears nothing and remembers all of it. */
export class PaperDesk implements Desk {
  now = 0
  awake = true
  readonly heard: Voice[] = []
  readonly levels: { bus: Bus; to: number; at: number; seconds: number }[] = []
  readonly rate: number
  readonly seats: Seats
  private readonly cuts = new Map<Voice, number>()
  constructor(rate = 32000, voices = 32) {
    this.rate = rate
    this.seats = new Seats(voices)
  }
  play(v: Voice): boolean {
    if (
      !this.seats.sit(
        Math.max(v.at, this.now),
        longOf(v, this.rate),
        v.rank,
        this.now,
        (at) => {
          this.cuts.set(v, at)
        },
      )
    )
      return false
    this.heard.push(v)
    return true
  }
  level(bus: Bus, to: number, at: number, seconds: number) {
    this.levels.push({ bus, to, at: Math.max(at, this.now), seconds })
  }
  volume() {
    /* as loud as it is */
  }
  dispose() {
    this.heard.length = 0
  }
  /** What it would have sounded like, from one moment to another: left and right, before anything has held it back. */
  mix(
    from: number,
    to: number,
    only?: (v: Voice) => boolean,
  ): { left: Float32Array; right: Float32Array } {
    const n = Math.ceil((to - from) * this.rate),
      left = new Float32Array(n),
      right = new Float32Array(n),
      wetL = new Float32Array(n),
      wetR = new Float32Array(n),
      block = 64
    const curves = {} as Record<Bus, Float32Array>
    for (const b of BUSES) {
      const c = (curves[b] = new Float32Array(Math.ceil(n / block) + 1)),
        moves = this.levels
          .filter((l) => l.bus === b)
          .sort((x, y) => x.at - y.at)
      let now = 1,
        aim = 1,
        k = 1,
        i = 0
      const first = Math.floor((from * this.rate) / block) - 4000
      for (
        let j = first;
        j < Math.floor((from * this.rate) / block) + c.length;
        j++
      ) {
        const t = (j * block) / this.rate
        while (i < moves.length && moves[i]!.at <= t) {
          aim = moves[i]!.to
          k =
            1 -
            Math.exp(
              -block / this.rate / Math.max(0.004, moves[i]!.seconds / 3),
            )
          i++
        }
        now += (aim - now) * k
        const o = j - Math.floor((from * this.rate) / block)
        if (o >= 0) c[o] = now
      }
    }
    for (const v of this.heard) {
      if (only && !only(v)) continue
      const end = Math.min(
        v.at + longOf(v, this.rate),
        (this.cuts.get(v) ?? 1e9) + 0.04,
      )
      if (end <= from || v.at >= to) continue
      const s = v.take.samples,
        curve = curves[v.bus],
        a = Math.exp(
          (-2 * Math.PI * Math.min(v.dull, this.rate * 0.45)) / this.rate,
        ),
        l = Math.cos(((v.pan + 1) * Math.PI) / 4) * 1.2,
        r = Math.sin(((v.pan + 1) * Math.PI) / 4) * 1.2,
        begin = Math.round((v.at - from) * this.rate),
        last = Math.min(n, Math.round((end - from) * this.rate)),
        long = end - v.at,
        cut = this.cuts.has(v),
        out = cut ? 0.03 : (v.out ?? (v.stop ? 0.03 : 0))
      let p = 0,
        y = 0,
        rate = v.rate
      const g = v.glide,
        bend = g ? (g[0] / v.rate) ** (1 / (g[1] * this.rate)) : 1
      for (let i = begin, k = 0; i < last; i++, k++) {
        const q = p | 0
        if (q >= s.length - 1) break
        const x = s[q]! + (s[q + 1]! - s[q]!) * (p - q)
        y = v.dull < 11000 ? x + (y - x) * a : x
        p += rate
        if (g && k < g[1] * this.rate) rate *= bend
        if (i < 0) continue
        const t = k / this.rate,
          e =
            v.gain *
            (v.in ? Math.min(1, t / v.in) : 1) *
            (out ? Math.min(1, (long - t) / out) : 1) *
            curve[(i / block) | 0]!,
          o = y * e
        left[i]! += o * l
        right[i]! += o * r
        if (v.wet) {
          wetL[i]! += o * l * v.wet
          wetR[i]! += o * r * v.wet
        }
      }
    }
    room(wetL, this.rate, 0)
    room(wetR, this.rate, 1)
    for (let i = 0; i < n; i++) {
      left[i]! += wetL[i]!
      right[i]! += wetR[i]!
    }
    return { left, right }
  }
}
/** A cheap copy of the tiled room. */
function room(x: Float32Array, rate: number, ear: number) {
  const lengths = [0.0297, 0.0371, 0.0411, 0.0437].map((s) =>
      Math.floor(s * (0.9 + ear * 0.03) * rate),
    ),
    lines = lengths.map((n) => new Float32Array(n)),
    at = [0, 0, 0, 0],
    low = [0, 0, 0, 0]
  for (let i = 0; i < x.length; i++) {
    const a = lines[0]![at[0]!]!,
      b = lines[1]![at[1]!]!,
      c = lines[2]![at[2]!]!,
      d = lines[3]![at[3]!]!,
      sum = (a + b + c + d) * 0.5,
      v = [a, b, c, d]
    for (let j = 0; j < 4; j++) {
      low[j] = low[j]! * 0.45 + (v[j]! - sum) * 0.55
      lines[j]![at[j]!] = x[i]! + low[j]! * 0.72
      at[j] = (at[j]! + 1) % lengths[j]!
    }
    x[i] = (a - b + c - d) * 0.45
  }
}
/** What a stopper at the end does, for a recording: turns down before it is too late, and never a click. */
export function limit(
  left: Float32Array,
  right: Float32Array,
  rate: number,
  top = 0.94,
): number {
  const ahead = Math.floor(0.004 * rate),
    n = left.length,
    need = new Float32Array(n)
  let most = 0
  for (let i = 0; i < n; i++) {
    const p = Math.max(Math.abs(left[i]!), Math.abs(right[i]!))
    if (p > most) most = p
    need[i] = p > top ? top / p : 1
  }
  let g = 1
  const rel = 1 - Math.exp(-1 / (0.09 * rate)),
    hold: number[] = []
  let head = 0
  for (let i = 0; i < n; i++) {
    const j = Math.min(n - 1, i + ahead)
    while (hold.length > head && need[hold[hold.length - 1]!]! >= need[j]!)
      hold.pop()
    hold.push(j)
    while (hold[head]! < i) head++
    if (head > 5000) {
      hold.splice(0, head)
      head = 0
    }
    const to = need[hold[head]!]!
    g += to < g ? (to - g) * 0.12 : (to - g) * rel
    const k = Math.min(g, need[i]!)
    left[i]! *= k
    right[i]! *= k
  }
  return most
}
