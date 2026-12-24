// What it sounds like. Nothing is recorded: every gurgle is a few oscillators and some air.
// A thing that happens has a name (shift.ts, game.ts) and here is what each name sounds like;
// a name nobody has written a sound for borrows the voice of whoever it belongs to.
import type { Game, Heard } from './game'
import type { Vec3 } from './math'
import { EGG_SONG } from './sheets'
import { SCALE } from './game'

/** Where a sound goes, and when it starts. */
type Out = {
  to: AudioNode
  at: number
  /** Each time a little different. */ r: () => number
}
type Sing = {
  from: number
  to?: number
  long: number
  much?: number
  kind?: OscillatorType
  wobble?: number
  rate?: number
  open?: readonly [number, number]
  q?: number
  attack?: number
  at?: number
}
const C4 = 261.63
export const pitch = (halves: number) => C4 * 2 ** (halves / 12)
/** The dance everybody does to, in seconds a beat: half of what moves them (game.ts: sin 8.4 t). */
export const BEAT = Math.PI / 8.4

export class Sound {
  private readonly ctx: AudioContext
  private readonly out: GainNode
  private readonly bus: DynamicsCompressorNode
  private readonly noise: AudioBuffer
  private ear: { at: Vec3; ahead: Vec3 } = { at: [0, 1.6, 0], ahead: [0, 0, 1] }
  private live = 0
  private readonly machine: {
    gain: GainNode
    motor: OscillatorNode
    gears: OscillatorNode
    air: AudioBufferSourceNode
    tone: BiquadFilterNode
    stop: () => void
  }
  private next = 0
  private beat = 0
  private tune: 'none' | 'wait' | 'party' = 'none'
  private readonly band: GainNode
  private bandTo = 0
  private gurgle = 2
  private chatter = 1
  constructor(
    ctx: AudioContext,
    to: AudioNode = ctx.destination,
    volume = 0.8,
  ) {
    this.ctx = ctx
    this.bus = ctx.createDynamicsCompressor()
    this.bus.threshold.value = -16
    this.bus.ratio.value = 5
    this.out = ctx.createGain()
    this.out.gain.value = volume
    this.out.connect(this.bus).connect(to)
    this.noise = ctx.createBuffer(1, ctx.sampleRate * 2, ctx.sampleRate)
    const d = this.noise.getChannelData(0)
    let brown = 0
    for (let i = 0; i < d.length; i++) {
      const w = Math.random() * 2 - 1
      brown = (brown + 0.03 * w) / 1.03
      d[i] = w * 0.55 + brown * 2.2
    }
    this.band = ctx.createGain()
    this.band.gain.value = 0
    this.band.connect(this.out)
    // The machine runs all the time, at nothing.
    const gain = ctx.createGain(),
      motor = ctx.createOscillator(),
      gears = ctx.createOscillator(),
      air = ctx.createBufferSource(),
      tone = ctx.createBiquadFilter(),
      part = ctx.createGain()
    gain.gain.value = 0
    motor.type = 'sawtooth'
    motor.frequency.value = 60
    gears.type = 'square'
    gears.frequency.value = 91
    part.gain.value = 0.35
    air.buffer = this.noise
    air.loop = true
    tone.type = 'lowpass'
    tone.frequency.value = 900
    tone.Q.value = 3
    motor.connect(tone)
    gears.connect(part).connect(tone)
    air.connect(part)
    tone.connect(gain).connect(this.out)
    motor.start()
    gears.start()
    air.start()
    this.machine = {
      gain,
      motor,
      gears,
      air,
      tone,
      stop: () => {
        motor.stop()
        gears.stop()
        air.stop()
      },
    }
  }
  set volume(v: number) {
    this.out.gain.setTargetAtTime(v, this.ctx.currentTime, 0.05)
  }
  dispose() {
    this.machine.stop()
    this.out.disconnect()
    this.bus.disconnect()
  }

  // ---- What it is made of
  private place(h: Heard): Out {
    const [ex, ey, ez] = this.ear.at,
      dx = h.at[0] - ex,
      dy = h.at[1] - ey,
      dz = h.at[2] - ez,
      far = Math.hypot(dx, dy, dz) || 1,
      [ax, , az] = this.ear.ahead,
      side = (dx * az - dz * ax) / (Math.hypot(ax, az) || 1) / far,
      pan = this.ctx.createStereoPanner(),
      gain = this.ctx.createGain()
    pan.pan.value = Math.max(-0.8, Math.min(0.8, side * 0.85))
    gain.gain.value =
      Math.min(1.1, 1.15 / (0.55 + far * 0.5)) * (0.25 + 0.75 * h.much)
    gain.connect(pan).connect(this.out)
    setTimeout(() => {
      gain.disconnect()
      pan.disconnect()
    }, 6000)
    return { to: gain, at: this.ctx.currentTime + 0.004, r: Math.random }
  }
  /** One voice: a pitch that goes somewhere, perhaps wobbling, perhaps through a mouth. */
  private sing(o: Out, s: Sing) {
    const c = this.ctx,
      t = o.at + (s.at ?? 0),
      osc = c.createOscillator(),
      g = c.createGain(),
      much = s.much ?? 0.2,
      attack = s.attack ?? 0.012
    osc.type = s.kind ?? 'sine'
    osc.frequency.setValueAtTime(s.from, t)
    if (s.to)
      osc.frequency.exponentialRampToValueAtTime(Math.max(20, s.to), t + s.long)
    g.gain.setValueAtTime(0.0001, t)
    g.gain.exponentialRampToValueAtTime(much, t + attack)
    g.gain.setValueAtTime(much, t + Math.max(attack, s.long * 0.45))
    g.gain.exponentialRampToValueAtTime(0.0001, t + s.long)
    if (s.wobble) {
      const lfo = c.createOscillator(),
        depth = c.createGain()
      lfo.frequency.value = s.rate ?? 7
      depth.gain.value = s.from * s.wobble
      lfo.connect(depth).connect(osc.frequency)
      lfo.start(t)
      lfo.stop(t + s.long + 0.02)
    }
    let last: AudioNode = osc
    if (s.open) {
      const mouth = c.createBiquadFilter()
      mouth.type = 'bandpass'
      mouth.Q.value = s.q ?? 3
      mouth.frequency.setValueAtTime(s.open[0], t)
      mouth.frequency.exponentialRampToValueAtTime(s.open[1], t + s.long * 0.8)
      osc.connect(mouth)
      last = mouth
    }
    last.connect(g).connect(o.to)
    this.live++
    osc.onended = () => {
      this.live--
      g.disconnect()
    }
    osc.start(t)
    osc.stop(t + s.long + 0.03)
  }
  private hiss(
    o: Out,
    from: number,
    to: number,
    long: number,
    much = 0.2,
    q = 1.2,
    at = 0,
    kind: BiquadFilterType = 'bandpass',
  ) {
    const c = this.ctx,
      t = o.at + at,
      src = c.createBufferSource(),
      f = c.createBiquadFilter(),
      g = c.createGain()
    src.buffer = this.noise
    src.loop = true
    f.type = kind
    f.Q.value = q
    f.frequency.setValueAtTime(from, t)
    f.frequency.exponentialRampToValueAtTime(to, t + long)
    much *= 1.9
    g.gain.setValueAtTime(0.0001, t)
    g.gain.exponentialRampToValueAtTime(much, t + Math.min(0.02, long * 0.3))
    g.gain.exponentialRampToValueAtTime(0.0001, t + long)
    src.connect(f).connect(g).connect(o.to)
    this.live++
    src.onended = () => {
      this.live--
      g.disconnect()
    }
    src.start(t, o.r() * 1.5)
    src.stop(t + long + 0.02)
  }
  // ---- Who it is made by
  private bubble(
    o: Out,
    n: number,
    low = 180,
    high = 700,
    much = 0.16,
    gap = 0.05,
  ) {
    for (let i = 0; i < n; i++) {
      const f = low + (high - low) * o.r()
      this.sing(o, {
        from: f,
        to: f * (1.6 + o.r()),
        long: 0.05 + o.r() * 0.06,
        much,
        at: i * gap * (0.6 + o.r() * 0.8),
      })
    }
  }
  private squelch(o: Out, much = 0.3, long = 0.28) {
    this.hiss(o, 300, 1300, long * 0.5, much, 5)
    this.hiss(o, 1200, 260, long * 0.7, much * 0.9, 6, long * 0.4)
    this.bubble(o, 3, 120, 300, much * 0.6, 0.06)
  }
  private thud(o: Out, f = 90, much = 0.5) {
    this.sing(o, { from: f * 1.9, to: f * 0.7, long: 0.2, much })
    this.hiss(o, 700, 180, 0.08, much * 0.4, 0.8)
  }
  private boing(o: Out, f = 170, much = 0.28, long = 0.6) {
    this.sing(o, {
      from: f,
      to: f * 1.5,
      long,
      much,
      kind: 'triangle',
      wobble: 0.3,
      rate: 17,
    })
    this.sing(o, {
      from: f * 2.02,
      to: f * 2.8,
      long: long * 0.7,
      much: much * 0.4,
      wobble: 0.28,
      rate: 17,
    })
  }
  private bell(o: Out, f: number, long = 0.9, much = 0.18, at = 0) {
    this.sing(o, { from: f, long, much, at, attack: 0.004 })
    this.sing(o, {
      from: f * 2.76,
      long: long * 0.5,
      much: much * 0.4,
      at,
      attack: 0.004,
    })
    this.sing(o, {
      from: f * 5.4,
      long: long * 0.2,
      much: much * 0.2,
      at,
      attack: 0.003,
    })
  }
  private clink(o: Out, much = 0.16, f = 1900) {
    for (const k of [1, 1.47, 2.09])
      this.sing(o, {
        from: f * k * (0.97 + 0.06 * o.r()),
        long: 0.16 / k + 0.05,
        much: much / k,
        attack: 0.002,
      })
  }
  /** Moobleth: large, warm and wet. A few notes, each with its vowel. */
  private mother(
    o: Out,
    notes: readonly number[],
    long = 0.24,
    much = 0.3,
    vowel: readonly [number, number] = [420, 820],
  ) {
    notes.forEach((n, i) => {
      const at = i * long * 0.86,
        f = 118 * 2 ** (n / 12)
      this.sing(o, {
        from: f,
        to: f * 1.04,
        long,
        much,
        kind: 'sawtooth',
        open: vowel,
        q: 2.2,
        wobble: 0.03,
        rate: 6,
        at,
      })
      this.sing(o, {
        from: f * 0.5,
        long,
        much: much * 0.6,
        kind: 'triangle',
        at,
      })
      this.hiss(o, vowel[0], vowel[1], long, much * 0.1, 4, at)
    })
  }
  /** Dennis: a kazoo in a waistcoat. */
  private dennis(o: Out, notes: readonly number[], long = 0.16, much = 0.13) {
    notes.forEach((n, i) => {
      const at = i * long * 0.9,
        f = 330 * 2 ** (n / 12)
      this.sing(o, {
        from: f,
        to: f * (0.94 + 0.12 * o.r()),
        long,
        much,
        kind: 'square',
        open: [900, 1500],
        q: 1.6,
        wobble: 0.05,
        rate: 23,
        at,
      })
    })
  }
  /** A baby: small, delighted and slightly out of tune. */
  private baby(o: Out, notes: readonly number[], long = 0.1, much = 0.14) {
    const own = 0.85 + o.r() * 0.4
    notes.forEach((n, i) => {
      const f = 720 * own * 2 ** (n / 12)
      this.sing(o, {
        from: f,
        to: f * (1.1 + 0.3 * o.r()),
        long,
        much,
        kind: 'triangle',
        wobble: 0.06,
        rate: 19,
        at: i * long * 0.9,
      })
    })
  }
  /** Matron Skronk, over a bad line: all of the tune of speech and none of the words. */
  private skronk(o: Out) {
    let at = 0
    const n = 4 + Math.floor(o.r() * 6)
    for (let i = 0; i < n; i++) {
      const f = 190 + 150 * o.r() * (i === n - 1 ? 1.5 : 1),
        long = 0.08 + 0.12 * o.r()
      this.sing(o, {
        from: f,
        to: f * (0.8 + 0.5 * o.r()),
        long,
        much: 0.55,
        kind: 'sawtooth',
        open: [500 + 900 * o.r(), 700 + 1100 * o.r()],
        q: 5,
        at,
      })
      at += long * (o.r() < 0.2 ? 1.9 : 1)
    }
    this.hiss(o, 2400, 2000, at, 0.014, 0.7)
  }
  /** The Resonator: a horn with something living in it. */
  private bulb(o: Out, halves: number, much = 0.4, long = 0.42) {
    const f = pitch(halves)
    this.sing(o, {
      from: f * 0.93,
      to: f,
      long: 0.05,
      much: much * 0.6,
      kind: 'sawtooth',
      open: [700, 1800],
    })
    this.sing(o, {
      from: f,
      long,
      much,
      kind: 'sawtooth',
      open: [f * 2.4, f * 4.2],
      q: 1.1,
      wobble: 0.007,
      rate: 6,
      attack: 0.02,
    })
    this.sing(o, {
      from: f,
      long: long * 1.15,
      much: much * 0.8,
      kind: 'triangle',
    })
    this.sing(o, {
      from: f * 1.5,
      to: f * 2.6,
      long: 0.06,
      much: much * 0.35,
      at: long * 0.9,
    })
  }
  private rib(o: Out, halves: number, much = 0.26) {
    const f = pitch(halves)
    this.sing(o, { from: f, long: 0.5, much, attack: 0.003 })
    this.sing(o, {
      from: f * 3.94,
      long: 0.09,
      much: much * 0.45,
      attack: 0.002,
    })
    this.hiss(o, 1800, 900, 0.025, much * 0.4)
  }
  private clap(o: Out, n = 14) {
    for (let i = 0; i < n; i++)
      this.hiss(
        o,
        1300 + 900 * o.r(),
        700,
        0.05 + 0.04 * o.r(),
        0.32 + 0.2 * o.r(),
        0.9,
        i * 0.085 * (0.7 + 0.6 * o.r()),
      )
  }

  private make(h: Heard, o: Out): void {
    const w = h.what,
      n = h.note ?? 0,
      much = h.much
    switch (w) {
      case 'note':
        return this.bulb(o, n)
      case 'rib':
        return this.rib(o, n)
      case 'listen':
        this.bulb(o, n, 0.1, 0.7)
        return
      case 'horn-hums':
        this.sing(o, {
          from: pitch(n),
          long: 0.5,
          much: 0.09,
          kind: 'sawtooth',
          open: [500, 800],
          q: 5,
          at: 0.12,
        })
        return
      case 'hum-dennis':
        this.rib(o, n, 0.16)
        this.dennis(o, [n + 12 * Math.log2(C4 / 330)], 0.24, 0.1)
        return
      case 'hum-mother':
        this.mother(
          o,
          [n + 12 * Math.log2(C4 / 118) - 12],
          0.42,
          0.34,
          [500, 700],
        )
        this.sing(o, { from: pitch(n), long: 0.42, much: 0.1 })
        return
      case 'hum-egg':
        this.bell(o, pitch(n), 0.8, 0.16)
        this.sing(o, {
          from: pitch(n) / 2,
          long: 0.4,
          much: 0.12,
          kind: 'triangle',
          wobble: 0.02,
        })
        return
      case 'skronk':
        return this.skronk(o)
      case 'hello':
        this.mother(o, [0, 4, 7, 12], 0.26, 0.34)
        this.dennis({ ...o, at: o.at + 0.7 }, [0, 7])
        return
      case 'high-five':
        this.hiss(o, 1500, 500, 0.09, 0.5, 0.7)
        this.squelch(o, 0.12, 0.2)
        return
      case 'giggle':
      case 'mother-laughs':
      case 'hatch-ticklish':
        this.mother(
          o,
          [7, 4, 7].map((x) => x + 3 * o.r()),
          0.11,
          0.24,
          [600, 1000],
        )
        return
      case 'both-tickled':
        this.mother(o, [0, 5, 9, 12, 9, 12], 0.15, 0.3)
        this.dennis(o, [0, 5, 9, 12, 14, 17], 0.13)
        this.bubble(o, 14, 300, 1400, 0.08, 0.07)
        return
      case 'hatch-loosens':
        this.mother(o, [12, 9, 5, 0], 0.17, 0.32, [500, 1200])
        this.squelch({ ...o, at: o.at + 0.3 }, 0.3, 0.5)
        return
      case 'hatch-spits':
        this.sing(o, {
          from: 260,
          to: 700,
          long: 0.09,
          much: 0.34,
          kind: 'triangle',
        })
        this.hiss(o, 500, 2400, 0.12, 0.3, 2)
        return
      case 'hatch-takes':
        this.squelch(o, 0.42, 0.4)
        this.mother({ ...o, at: o.at + 0.2 }, [9, 14], 0.2, 0.22, [900, 700])
        return
      case 'hatch-ratchets':
      case 'ratchet':
        for (let i = 0; i < 5; i++) {
          this.hiss(o, 2600, 1700, 0.022, 0.28, 3, i * 0.055)
          this.sing(o, {
            from: 420 + i * 40,
            long: 0.03,
            much: 0.1,
            kind: 'square',
            at: i * 0.055,
          })
        }
        if (w === 'hatch-ratchets')
          this.mother({ ...o, at: o.at + 0.2 }, [5 + o.r() * 4], 0.22, 0.2)
        return
      case 'hatch-opens':
        for (let i = 0; i < 7; i++)
          this.hiss(o, 2600, 1700, 0.022, 0.26, 3, i * 0.05)
        this.squelch({ ...o, at: o.at + 0.3 }, 0.5, 0.6)
        this.mother({ ...o, at: o.at + 0.5 }, [0, 7, 12], 0.24, 0.32)
        return
      case 'hatch-burps':
        this.sing(o, {
          from: 95,
          to: 62,
          long: 0.7,
          much: 0.5,
          kind: 'sawtooth',
          open: [260, 700],
          q: 1.6,
          wobble: 0.22,
          rate: 27,
        })
        return
      case 'hatch-kisses':
      case 'mother-kiss':
        this.hiss(o, 700, 2600, 0.12, 0.26, 7)
        this.sing(o, { from: 900, to: 1700, long: 0.05, much: 0.22, at: 0.11 })
        return
      case 'hatch-lets-go':
        this.squelch(o, 0.4, 0.35)
        this.sing(o, { from: 300, to: 900, long: 0.07, much: 0.3, at: 0.2 })
        return
      case 'slurp':
        this.hiss(o, 380, 1500, 0.42, 0.34, 6)
        this.bubble(o, 7, 160, 520, 0.14, 0.055)
        return
      case 'puff':
        this.hiss(o, 1900, 380, 0.35, 0.34, 1.4)
        this.sing(o, {
          from: 210,
          to: 120,
          long: 0.24,
          much: 0.18,
          kind: 'triangle',
          wobble: 0.1,
          rate: 31,
        })
        return
      case 'zap':
        for (let i = 0; i < 3 + 4 * much; i++) {
          this.sing(o, {
            from: 500 + 1500 * o.r(),
            to: 90,
            long: 0.05,
            much: 0.15,
            kind: 'square',
            at: i * 0.028,
          })
          this.hiss(o, 5200, 2600, 0.03, 0.17, 1, i * 0.03)
        }
        return
      case 'boing':
        return this.boing(o, 130, 0.36, 0.55)
      case 'thwack':
        this.thud(o, 130, 0.34 + 0.3 * much)
        this.squelch(o, 0.14, 0.18)
        return
      case 'flutter':
        for (let i = 0; i < 8; i++)
          this.hiss(o, 3600, 5000, 0.03, 0.06, 1, i * 0.045)
        return
      case 'dial':
        this.sing(o, {
          from: 300 + 500 * much,
          long: 0.05,
          much: 0.16,
          kind: 'square',
        })
        this.hiss(o, 3000, 2200, 0.02, 0.2)
        return
      case 'valve':
        this.sing(o, {
          from: 640,
          to: 220,
          long: 0.12,
          much: 0.16,
          kind: 'triangle',
        })
        this.hiss(o, 2600, 1300, 0.05, 0.16)
        return
      case 'clamp':
      case 'clack':
        this.hiss(o, 2300, 900, 0.04, 0.3 * much, 2)
        this.clink(o, 0.08 * much, 1300)
        return
      case 'shutter':
        for (let i = 0; i < 18; i++)
          this.hiss(o, 1500 + i * 40, 900, 0.035, 0.18, 2, i * 0.052)
        this.bell({ ...o, at: o.at + 1.1 }, 1046, 0.8, 0.14)
        return
      case 'drum-pops':
        this.sing(o, { from: 150, to: 1100, long: 0.07, much: 0.55 })
        this.hiss(o, 800, 3000, 0.06, 0.4)
        this.boing({ ...o, at: o.at + 0.06 }, 240, 0.2, 0.5)
        return
      case 'drum-booms':
      case 'mother-unmoved':
        this.sing(o, {
          from: 120,
          to: 55,
          long: 0.7,
          much: 0.62,
          wobble: 0.05,
          rate: 9,
        })
        this.squelch(o, 0.08, 0.3)
        return
      case 'lantern-lights':
        ;[0, 4, 7, 12, 16].forEach((x, i) =>
          this.bell(o, pitch(x + 12), 0.9, 0.12, i * 0.08),
        )
        return
      case 'lantern-raspberry':
      case 'chew':
        this.sing(o, {
          from: w === 'chew' ? 90 : 120,
          to: 80,
          long: w === 'chew' ? 0.14 : 0.6,
          much: 0.3 * much,
          kind: 'sawtooth',
          open: [500, 380],
          q: 1.5,
          wobble: 0.35,
          rate: 33,
        })
        if (w === 'chew') this.squelch(o, 0.12, 0.15)
        return
      case 'lantern-balloons':
        this.sing(o, {
          from: 180,
          to: 950,
          long: 1.3,
          much: 0.18,
          kind: 'triangle',
          wobble: 0.04,
          rate: 11,
        })
        this.hiss(o, 1600, 3800, 1.3, 0.1, 3)
        return
      case 'egg-tugged':
        this.squelch(o, 0.26, 0.3)
        this.mother(o, [3 + 6 * o.r()], 0.24, 0.24, [500, 900])
        return
      case 'egg-out':
        this.sing(o, { from: 170, to: 1500, long: 0.09, much: 0.6 })
        this.squelch(o, 0.6, 0.6)
        this.mother({ ...o, at: o.at + 0.35 }, [0, 4, 7, 12, 16], 0.22, 0.36)
        this.dennis({ ...o, at: o.at + 0.6 }, [0, 4, 7, 12], 0.15)
        return
      case 'egg-bonk':
        this.sing(o, {
          from: 520,
          to: 400,
          long: 0.11,
          much: 0.05 + 0.34 * much,
          attack: 0.003,
        })
        this.boing(o, 260, 0.1 * much, 0.25)
        return
      case 'egg-cracks':
        for (let i = 0; i < 6; i++)
          this.hiss(o, 4000, 1500, 0.03, 0.34, 2, i * 0.06 + 0.03 * o.r())
        this.bell({ ...o, at: o.at + 0.35 }, 784, 1.2, 0.18)
        return
      case 'egg-uncapped':
        this.sing(o, { from: 300, to: 1200, long: 0.08, much: 0.4 })
        this.hiss(o, 900, 3200, 0.4, 0.2, 2, 0.05)
        return
      case 'egg-turning':
        this.hiss(o, 700, 1200, 0.2, 0.22, 8)
        this.sing(o, {
          from: 170,
          to: 230,
          long: 0.2,
          much: 0.08,
          kind: 'sawtooth',
          open: [900, 1400],
        })
        return
      case 'egg-laughs':
      case 'egg-hysterics':
      case 'egg-wriggles':
      case 'egg-peeks':
        this.baby(
          o,
          w === 'egg-hysterics' ? [0, 4, 0, 5, 0, 7, 4, 9] : [0, 3, 0],
          0.08,
          0.13,
        )
        return
      case 'egg-too-hard':
      case 'egg-punches-back':
        this.thud(o, 150, 0.4)
        this.clink(o, 0.12, 900)
        return
      case 'hatches':
        this.sing(o, { from: 110, to: 1700, long: 0.1, much: 0.7 })
        this.hiss(o, 3600, 500, 0.5, 0.5, 0.7)
        this.squelch({ ...o, at: o.at + 0.1 }, 0.5, 0.7)
        ;[0, 4, 7, 12].forEach((x, i) =>
          this.bulb(
            { ...o, at: o.at + 0.7 + i * 0.11 },
            x,
            0.16,
            i === 3 ? 0.9 : 0.2,
          ),
        )
        return
      case 'pouch-opens':
        ;[0, 4, 7, 12].forEach((x, i) =>
          this.dennis(
            { ...o, at: o.at + i * 0.13 },
            [x],
            i === 3 ? 0.6 : 0.16,
            0.16,
          ),
        )
        this.squelch({ ...o, at: o.at + 0.3 }, 0.4, 0.7)
        return
      case 'pouch-shut':
      case 'pouch-knocks':
        this.thud(o, 190, 0.3)
        this.dennis({ ...o, at: o.at + 0.15 }, [3, 0])
        return
      case 'pouch-spits':
        this.sing(o, { from: 160, to: 900, long: 0.12, much: 0.5 })
        this.squelch(o, 0.4, 0.4)
        return
      case 'pouch-filled':
      case 'goo-gone':
      case 'goo-returns':
        this.squelch(o, 0.34, 0.5)
        this.bubble(o, 8, 140, 500, 0.14)
        return
      case 'ripe':
        this.sing(o, {
          from: 200,
          to: 1300,
          long: 1.1,
          much: 0.2,
          kind: 'triangle',
          wobble: 0.05,
          rate: 16,
        })
        this.dennis({ ...o, at: o.at + 0.2 }, [0, 2, 4, 5, 7, 9, 11, 12], 0.12)
        return
      case 'rung':
        this.dennis({ ...o, at: o.at + 0.1 }, [5, 9], 0.09, 0.08)
        this.hiss(o, 1000, 500, 0.05, 0.14, 3, 0.05)
        return
      case 'rung-slips':
        this.dennis({ ...o, at: o.at + 0.1 }, [2, -3], 0.16, 0.1)
        return
      case 'honk':
      case 'honk-calls':
        this.sing(o, {
          from: 330,
          long: 0.16,
          much: 0.6,
          kind: 'sawtooth',
          open: [700, 900],
          q: 1.5,
        })
        this.sing(o, {
          from: 262,
          to: 240,
          long: 0.3,
          much: 0.6,
          kind: 'sawtooth',
          open: [650, 420],
          q: 1.5,
          at: 0.18,
        })
        return
      case 'dennis-stripes':
        this.dennis(o, [12, 0, 14, 2, 16, 4], 0.06, 0.16)
        return
      case 'dennis-faints':
      case 'pouch-kicks':
        this.dennis(o, [12, 7, 0, -7], 0.16, 0.15)
        this.thud({ ...o, at: o.at + 0.5 }, 80, 0.3)
        return
      case 'pouch-transforms':
        this.bubble(o, 26, 200, 1600, 0.11, 0.055)
        this.sing(o, {
          from: 120,
          to: 480,
          long: 1.5,
          much: 0.16,
          kind: 'sawtooth',
          open: [300, 1800],
          wobble: 0.2,
          rate: 13,
        })
        return
      case 'baby-coos':
        return this.baby(o, [0, 5, 3], 0.22, 0.16)
      case 'baby-cackle':
        return this.baby(o, [7, 4, 7, 3, 7, 2, 7, 0], 0.09, 0.18)
      case 'baby-caught':
        return this.baby(o, [5, 12], 0.07, 0.16)
      case 'baby-in':
        this.baby(o, [0, 4, 7], 0.08, 0.13)
        this.clink(o, 0.1, 1500)
        return
      case 'baby-whee':
      case 'baby-escapes':
        this.sing(o, {
          from: 700 + 200 * o.r(),
          to: 1700,
          long: 0.42,
          much: 0.13,
          kind: 'triangle',
          wobble: 0.03,
          rate: 14,
        })
        return
      case 'baby-in-machine':
        this.sing(o, { from: 400, to: 900, long: 0.06, much: 0.26 })
        this.clink(o, 0.14, 1700)
        this.baby({ ...o, at: o.at + 0.05 }, [7, 12], 0.07, 0.1)
        return
      case 'baby-bonk':
      case 'baby-lands':
        this.sing(o, {
          from: 620,
          to: 380,
          long: 0.07,
          much: 0.18 * much + 0.03,
        })
        return
      case 'baby-dies':
        this.baby(o, [7, 5, 3, 0, -5], 0.14, 0.11)
        return
      case 'pop':
      case 'hatchling':
        this.sing(o, {
          from: 220 + 200 * o.r(),
          to: 1400,
          long: 0.07,
          much: 0.34,
        })
        if (w === 'hatchling')
          this.baby({ ...o, at: o.at + 0.08 }, [0, 7], 0.08)
        return
      case 'clutch':
        this.mother(o, [0, 0, 5, 12, 17], 0.3, 0.36, [500, 1100])
        this.squelch(o, 0.4, 0.8)
        return
      case 'gathered':
        ;[0, 4, 7, 12, 7, 12].forEach((x, i) =>
          this.bell(o, pitch(x + 12), 0.5, 0.12, i * 0.11),
        )
        return
      case 'lid-shuts':
      case 'lid-opens':
      case 'cap-on':
        this.clink(o, 0.22, 700)
        this.thud(o, 200, 0.16)
        return
      case 'tile-hollow':
        this.sing(o, { from: 180, to: 140, long: 0.35, much: 0.42 })
        this.sing(o, { from: 361, long: 0.2, much: 0.14 })
        return
      case 'tile-solid':
      case 'tile-taps':
      case 'tile-open':
        this.sing(o, { from: 1250, long: 0.05, much: 0.2, attack: 0.002 })
        this.thud(o, 240, 0.12)
        return
      case 'tile-falls':
        for (let i = 0; i < 5; i++)
          this.clink(
            { ...o, at: o.at + 0.05 + i * i * 0.05 },
            0.12,
            1100 + 500 * o.r(),
          )
        this.thud(o, 110, 0.4)
        return
      case 'fuse-in':
        this.squelch(o, 0.4, 0.3)
        for (const at of [0.3, 0.55, 1.0, 1.25])
          this.sing(o, { from: 88, to: 50, long: 0.16, much: 0.5, at })
        return
      case 'fuse-beats':
      case 'fuse-jumps':
        for (const at of [0, 0.22])
          this.sing(o, { from: 105, to: 55, long: 0.15, much: 0.5, at })
        return
      case 'machine-wakes':
        this.make({ ...h, what: 'zap', much: 1 }, o)
        this.sing(o, {
          from: 40,
          to: 220,
          long: 1.5,
          much: 0.34,
          kind: 'sawtooth',
          open: [200, 1400],
          q: 1.4,
          wobble: 0.04,
          rate: 22,
        })
        this.bell({ ...o, at: o.at + 1.5 }, 1318, 1.0, 0.16)
        return
      case 'machine-snores':
        this.sing(o, {
          from: 70,
          to: 95,
          long: 0.7,
          much: 0.4,
          kind: 'sawtooth',
          open: [260, 420],
          wobble: 0.25,
          rate: 24,
        })
        this.sing(o, { from: 700, to: 420, long: 0.5, much: 0.08, at: 0.75 })
        return
      case 'machine-tickled':
      case 'machine-hiccups':
        this.sing(o, {
          from: 120,
          to: 340,
          long: 0.13,
          much: 0.3,
          kind: 'square',
          open: [400, 900],
        })
        this.clink(o, 0.12)
        return
      case 'machine-dents':
        this.clink(o, 0.4, 380)
        this.thud(o, 90, 0.5)
        return
      case 'machine-dead':
      case 'machine-empty':
        this.sing(o, {
          from: 60,
          to: 45,
          long: 0.3,
          much: 0.22,
          kind: 'square',
          open: [200, 160],
        })
        return
      case 'lever-down':
      case 'lever-clunks':
        this.thud(o, 120, 0.4)
        this.hiss(o, 2600, 1200, 0.05, 0.3, 2, 0.05)
        return
      case 'blend-starts':
        this.dennis({ ...o, at: o.at + 0.3 }, [12, 14, 16, 19], 0.2, 0.12)
        for (let i = 0; i < 9; i++)
          this.baby(
            { ...o, at: o.at + 0.2 + i * 0.2 },
            [0, 5, 9, 14],
            0.16,
            0.06,
          )
        return
      case 'blend-done':
        this.bell(o, 1568, 1.6, 0.34)
        this.bell(o, 2093, 1.4, 0.2, 0.02)
        return
      case 'pouring':
        this.bubble(o, 7, 200, 620, 0.16, 0.05)
        this.hiss(o, 700, 460, 0.34, 0.18, 3)
        return
      case 'poured':
        this.mother(o, [0, 4, 7, 12, 16, 19], 0.28, 0.4, [500, 1300])
        this.bubble(o, 18, 200, 1200, 0.1, 0.08)
        return
      case 'bloom-opens':
        this.clink(o, 0.3, 1100)
        ;[0, 5, 9, 12, 17].forEach((x, i) =>
          this.bell(o, pitch(x), 0.8, 0.13, 0.15 + i * 0.09),
        )
        return
      case 'bloom-turning':
        this.clink(o, 0.14, 1400)
        this.hiss(o, 1800, 1300, 0.04, 0.2, 3)
        return
      case 'bloom-locked':
        this.clink(o, 0.2, 800)
        this.hiss(o, 1300, 900, 0.05, 0.2, 3, 0.09)
        return
      case 'applause':
        return this.clap(o, 26)
      case 'party':
        this.clap(o, 30)
        for (let i = 0; i < 6; i++)
          this.sing(o, {
            from: 500 + 90 * i,
            to: 1500,
            long: 0.3,
            much: 0.08,
            kind: 'square',
            open: [900, 2200],
            at: i * 0.14,
          })
        return
      case 'organs':
        for (const x of [-12, 0, 4, 7])
          this.sing(o, {
            from: pitch(x),
            long: 1.6,
            much: 0.1,
            kind: 'square',
            open: [500, 1500],
            q: 0.8,
            wobble: 0.008,
            rate: 5,
          })
        return
      case 'chart-turns':
        this.hiss(o, 1500, 4200, 0.22, 0.45, 0.8)
        return
      case 'mother-ahem':
        return this.mother(o, [2, 7], 0.17, 0.26, [400, 600])
      case 'mother-tuts':
        for (const at of [0, 0.2, 0.4])
          this.hiss(o, 2600, 1500, 0.035, 0.24, 5, at)
        return
      case 'mother-coos':
      case 'mother-pats':
        return this.mother(o, [7, 4], 0.3, 0.18, [420, 520])
      case 'mother-hair':
        this.mother(o, [0, 12, 19], 0.08, 0.3, [900, 1800])
        return
      case 'door':
      case 'leave':
        this.hiss(o, 500, 1300, 0.4, 0.14, 4)
        return
      case 'window-ducks':
        this.dennis(o, [9, 4], 0.1, 0.07)
        return
      case 'clatter':
        for (let i = 0; i < 4; i++)
          this.clink(
            { ...o, at: o.at + i * 0.07 },
            0.12 * much,
            900 + 700 * o.r(),
          )
        return
      case 'clink':
      case 'tray-rings':
      case 'hang':
      case 'jar-rattles':
        this.clink(o, 0.16 * much, w === 'hang' ? 1500 : 1000)
        return
      case 'throw':
        this.hiss(o, 700, 1700, 0.16, 0.1, 1)
        return
      case 'patter':
        for (let i = 0; i < 4; i++)
          this.hiss(o, 900, 500, 0.025, 0.14, 2, i * 0.055)
        return
      case 'twang':
      case 'gland-wobbles':
        return this.boing(o, 190, 0.2, 0.4)
      case 'plop':
        this.sing(o, { from: 320, to: 170, long: 0.09, much: 0.28 * much })
        return
      case 'nothing':
      case 'junk':
        return
      default:
    }
    // Nobody in particular wrote this one down.
    if (w.startsWith('take')) {
      this.squelch(o, 0.1, 0.12)
      this.sing(o, { from: 380, to: 520, long: 0.05, much: 0.12 })
      return
    }
    if (w.startsWith('found-')) {
      this.sing(o, { from: 180, to: 900, long: 0.08, much: 0.4 })
      this.bell({ ...o, at: o.at + 0.12 }, 880, 0.5, 0.1)
      return
    }
    if (w.startsWith('eats-')) {
      this.make({ ...h, what: 'chew' }, o)
      return
    }
    if (w.startsWith('mother') || w.startsWith('lobe'))
      return this.mother(o, [4 + 6 * o.r(), 2 + 6 * o.r()], 0.18, 0.22)
    if (w.startsWith('dennis') || w.startsWith('pouch') || w.startsWith('key'))
      return this.dennis(o, [4 * o.r(), 7 * o.r(), 5 * o.r()], 0.12, 0.1)
    if (w.startsWith('baby') || w.startsWith('thief'))
      return this.baby(o, [6 * o.r(), 9 * o.r(), 7 * o.r()], 0.08, 0.12)
    if (w.startsWith('egg')) {
      this.sing(o, {
        from: 440,
        to: 560,
        long: 0.12,
        much: 0.12,
        kind: 'triangle',
        wobble: 0.06,
        rate: 15,
      })
      return
    }
    if (w.startsWith('horn')) {
      this.sing(o, {
        from: 220,
        to: 330,
        long: 0.4,
        much: 0.2,
        kind: 'sawtooth',
        open: [400, 1200],
        wobble: 0.04,
        rate: 9,
      })
      return
    }
    if (
      w.startsWith('machine') ||
      w.startsWith('jug') ||
      w.startsWith('lever') ||
      w.startsWith('jar') ||
      w.startsWith('monitor')
    )
      return this.clink(o, 0.12, 600 + 300 * o.r())
    this.squelch(o, 0.18, 0.2)
  }

  /** Once a frame: what was heard, and whatever goes on by itself. Empties what it has heard. */
  update(game: Game, dt: number, at: Readonly<Vec3>, ahead: Readonly<Vec3>) {
    this.ear = { at: [...at], ahead: [...ahead] }
    if (this.ctx.state !== 'running') {
      game.heard.length = 0
      return
    }
    let n = 0
    for (const h of game.heard) {
      if (n++ > 7 || this.live > 90) break
      this.make(h, this.place(h))
    }
    game.heard.length = 0
    const s = game.state,
      t = this.ctx.currentTime,
      run = s.blend > 0 && s.blend < 1,
      m = this.machine
    m.gain.gain.setTargetAtTime(
      run ? 0.16 : s.power && s.blend < 1 ? 0.01 : 0,
      t,
      run ? 0.12 : 0.25,
    )
    m.motor.frequency.setTargetAtTime(
      run ? 105 + 90 * s.blend + 14 * Math.sin(t * 9) * (1 - s.blend) : 52,
      t,
      0.12,
    )
    m.gears.frequency.setTargetAtTime(run ? 171 + 130 * s.blend : 79, t, 0.12)
    m.tone.frequency.setTargetAtTime(
      run ? 900 + 1900 * s.blend + 500 * Math.sin(t * 13) : 240,
      t,
      0.05,
    )
    // Insides, and the young.
    this.gurgle -= dt
    if (this.gurgle < 0) {
      this.gurgle = 3 + Math.random() * 6
      this.bubble(
        this.place({ what: '', at: [0, 0.9, 1.1], much: 0.6 }),
        4,
        70,
        210,
        0.16,
        0.13,
      )
    }
    const loose = game.brood.loose
    this.chatter -= dt
    if (loose.length && this.chatter < 0) {
      this.chatter = 0.3 + (Math.random() * 3.5) / Math.sqrt(loose.length)
      const b = loose[Math.floor(Math.random() * loose.length)]!
      this.baby(
        this.place({ what: '', at: b.at, much: 0.5 }),
        [5 * Math.random(), 9 * Math.random(), 5 * Math.random()],
        0.07 + Math.random() * 0.06,
        0.08,
      )
    }
    this.play(game)
  }
  /** Music for waiting to, from the horn, which stops for anybody with something to say; and then, for the end of it, the band. */
  private play(game: Game) {
    const want = game.state.done ? 'party' : game.musicOk ? 'wait' : 'none',
      t = this.ctx.currentTime
    if (want !== this.tune) {
      if (want === 'party' || this.tune === 'party' || this.next < t) {
        this.beat = 0
        this.next = t + (want === 'party' ? 0.5 : 0.1)
      }
      this.tune = want
    }
    const to = want === 'party' ? 0.9 : want === 'wait' ? 0.3 : 0
    if (to !== this.bandTo) {
      this.bandTo = to
      this.band.gain.setTargetAtTime(to, t, want === 'none' ? 0.15 : 0.6)
    }
    const beat = want === 'party' ? BEAT / 2 : 0.27
    while (this.next < t + 0.25) {
      const o: Out = { to: this.band, at: this.next, r: Math.random }
      if (want === 'party') this.oompah(o, this.beat)
      else if (want === 'wait') this.lounge(o, this.beat)
      this.beat++
      this.next += beat
      if (this.next < t) this.next = t
    }
  }
  /** Two bars to a chord, in halves of a beat; the tune is made of the two everybody has just learned. */
  private oompah(o: Out, i: number) {
    const k = i % 128,
      bar = Math.floor(k / 8),
      root = [0, 0, 5, 5, 7, 7, 0, 0, 9, 9, 5, 5, 7, 7, 0, 0][bar]!,
      minor = root === 9,
      chord = [0, minor ? 3 : 4, 7]
    if (k % 4 === 0) {
      const f = pitch(root - 24 + (k % 8 ? 7 : 0))
      this.sing(o, {
        from: f * 1.02,
        to: f,
        long: 0.26,
        much: 0.42,
        kind: 'sawtooth',
        open: [240, 420],
        q: 1,
      })
      this.sing(o, { from: 120, to: 48, long: 0.12, much: 0.4 })
    }
    if (k % 4 === 2) {
      for (const x of chord)
        this.sing(o, {
          from: pitch(root + x - 12 + (root + x > 9 ? 0 : 12)),
          long: 0.11,
          much: 0.085,
          kind: 'square',
          open: [900, 1300],
          q: 0.8,
        })
      this.hiss(o, 6000, 4200, 0.05, 0.13, 0.8)
    }
    const tune = [
        3, 0, 5, 0, 8, 0, 0, 5, 6, 0, 5, 0, 3, 0, 0, 0, 4, 0, 6, 0, 8, 0, 0, 6,
        7, 0, 5, 0, 2, 0, 0, 0, 3, 0, 5, 0, 8, 0, 0, 8, 7, 0, 6, 0, 5, 0, 0, 0,
        5, 0, 8, 0, 6, 0, 3, 0, 2, 0, 5, 0, 1, 0, 0, 0,
      ],
      n = tune[k % 64]!
    if (n) {
      this.bulb(o, SCALE[n - 1]! + (k >= 64 ? 12 : 0), 0.22, 0.24)
      if (k >= 64)
        this.sing(o, {
          from: pitch(SCALE[n - 1]! + 7),
          long: 0.2,
          much: 0.05,
          kind: 'triangle',
        })
    }
    if (k % 32 === 30)
      this.sing(o, {
        from: 85,
        to: 60,
        long: 0.34,
        much: 0.3,
        kind: 'sawtooth',
        open: [260, 600],
        wobble: 0.22,
        rate: 26,
      })
    if (k % 16 === 12 && k >= 64) this.baby(o, [0, 4, 7], 0.08, 0.09)
  }
  private lounge(o: Out, i: number) {
    const k = i % 64,
      bar = Math.floor(k / 8),
      root = [0, 9, 2, 7, 4, 9, 2, 7][bar]!,
      minor = [9, 2, 4].includes(root)
    if (k % 8 === 0 || k % 8 === 3)
      this.sing(o, {
        from: pitch(root - 24 + (k % 8 ? 7 : 0)),
        long: 0.4,
        much: 0.2,
        kind: 'triangle',
      })
    if (k % 8 === 2 || k % 8 === 5)
      for (const x of [minor ? 3 : 4, 7, minor ? 10 : 11])
        this.sing(o, {
          from: pitch(root + x - (root + x > 12 ? 12 : 0)),
          long: 0.26,
          much: 0.045,
        })
    const tune = [
        16, 0, 0, 14, 0, 12, 0, 0, 0, 12, 0, 11, 0, 9, 0, 0, 14, 0, 0, 12, 0, 9,
        0, 0, 11, 0, 7, 0, 0, 0, 0, 0, 16, 0, 0, 19, 0, 16, 0, 0, 0, 12, 0, 16,
        0, 12, 0, 0, 14, 0, 0, 17, 0, 14, 0, 12, 11, 0, 0, 0, 0, 0, 0, 0,
      ],
      n = tune[k]!
    if (n) this.bell(o, pitch(n), 0.5, 0.07)
    if (k % 4 === 2) this.hiss(o, 7000, 5000, 0.04, 0.035, 0.8)
  }
}
void EGG_SONG
