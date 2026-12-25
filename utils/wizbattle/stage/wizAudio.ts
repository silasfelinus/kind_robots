// What WizBattle sounds like, made on the spot and played from where it happens:
// wet shots, rubber, things going off, a bell for every elimination and a beat
// that gets busier as a match nears its end. Nothing plays before a touch.
import { ownMusic } from './ownMusic'
import type { Vec3 } from '../rules/arena'

type Where = Vec3 | null
export class WizAudio {
  private context?: AudioContext
  private out?: GainNode
  private music?: GainNode
  private noise?: AudioBuffer
  private ear: { at: Vec3; right: Vec3 } = { at: [0, 0, 0], right: [1, 0, 0] }
  private beat = 0
  private step = 0
  private busy = 0
  private turns = 0
  muted = false

  private ready(): AudioContext | null {
    if (this.muted) return null
    if (this.context) {
      if (this.context.state === 'suspended')
        void this.context.resume().catch(() => {})
      return this.context
    }
    if (
      typeof AudioContext === 'undefined' ||
      !navigator.userActivation?.hasBeenActive
    )
      return null
    const c = (this.context = new AudioContext()),
      squash = c.createDynamicsCompressor()
    this.out = c.createGain()
    this.out.gain.value = 0.5
    this.music = c.createGain()
    this.music.gain.value = 0.32
    this.out.connect(squash)
    this.music.connect(squash)
    squash.connect(c.destination)
    this.noise = c.createBuffer(1, c.sampleRate, c.sampleRate)
    const data = this.noise.getChannelData(0)
    for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1
    return c
  }
  listen(at: Vec3, right: Vec3) {
    this.ear = { at, right }
  }
  /** How loud something is from here, and on which side. Null is in your own head. */
  private place(where: Where) {
    if (!where) return { loud: 1, side: 0 }
    const { at, right } = this.ear,
      d: Vec3 = [where[0] - at[0], where[1] - at[1], where[2] - at[2]],
      far = Math.hypot(...d)
    return {
      loud: 1 / (1 + far * far * 0.018),
      side:
        far < 0.5
          ? 0
          : Math.max(
              -0.85,
              Math.min(0.85, (d[0] * right[0] + d[2] * right[2]) / far),
            ),
    }
  }
  private hiss(
    where: Where,
    seconds: number,
    from: number,
    to: number,
    volume: number,
    after = 0,
  ) {
    const c = this.ready(),
      { loud, side } = this.place(where)
    if (
      !c ||
      !this.noise ||
      !this.out ||
      volume * loud < 0.006 ||
      this.busy > 40
    )
      return
    const source = c.createBufferSource(),
      filter = c.createBiquadFilter(),
      gain = c.createGain(),
      pan = c.createStereoPanner(),
      t = c.currentTime + after
    source.buffer = this.noise
    filter.type = 'lowpass'
    filter.frequency.setValueAtTime(from, t)
    filter.frequency.exponentialRampToValueAtTime(to, t + seconds)
    gain.gain.setValueAtTime(volume * loud, t)
    gain.gain.exponentialRampToValueAtTime(0.0006, t + seconds)
    pan.pan.value = side
    source.connect(filter).connect(gain).connect(pan).connect(this.out)
    this.busy++
    source.onended = () => {
      this.busy--
      pan.disconnect()
    }
    source.start(t, Math.random() * 0.5)
    source.stop(t + seconds)
  }
  private note(
    where: Where,
    frequency: number,
    seconds: number,
    volume: number,
    type: OscillatorType = 'triangle',
    bend = 1,
    after = 0,
    to: GainNode | undefined = this.out,
  ) {
    const c = this.ready(),
      { loud, side } = this.place(where)
    if (!c || !this.out || volume * loud < 0.006 || this.busy > 40) return
    const tone = c.createOscillator(),
      gain = c.createGain(),
      pan = c.createStereoPanner(),
      t = c.currentTime + after
    tone.type = type
    tone.frequency.setValueAtTime(frequency, t)
    tone.frequency.exponentialRampToValueAtTime(
      Math.max(20, frequency * bend),
      t + seconds,
    )
    gain.gain.setValueAtTime(0.0001, t)
    gain.gain.exponentialRampToValueAtTime(volume * loud, t + 0.008)
    gain.gain.exponentialRampToValueAtTime(0.0001, t + seconds)
    pan.pan.value = side
    tone
      .connect(gain)
      .connect(pan)
      .connect(to ?? this.out)
    this.busy++
    tone.onended = () => {
      this.busy--
      pan.disconnect()
    }
    tone.start(t)
    tone.stop(t + seconds)
  }
  shot(where: Where, kind: string, fire: boolean) {
    const v = where ? 0.22 : 0.3
    if (kind === 'meteor') {
      this.note(where, 1500, 0.5, 0.2, 'sine', 0.2)
      return
    }
    if (fire) {
      this.hiss(where, 0.35, 2600, 240, v * 1.4)
      this.note(where, 150, 0.25, v, 'sawtooth', 0.4)
    } else if (kind === 'rail') {
      this.note(where, 1900, 0.3, v, 'sawtooth', 0.12)
      this.hiss(where, 0.2, 9000, 900, v)
    } else if (kind === 'glob') {
      this.note(where, 210, 0.22, v * 1.5, 'sine', 0.3)
      this.hiss(where, 0.14, 900, 200, v)
    } else if (kind === 'bowl') {
      this.note(where, 95, 0.4, v * 1.8, 'sine', 0.5)
      this.hiss(where, 0.5, 500, 120, v * 1.2)
    } else if (kind === 'scatter') {
      this.hiss(where, 0.18, 3400, 300, v * 1.7)
      this.note(where, 130, 0.14, v, 'square', 0.5)
    } else if (kind === 'needle')
      this.note(where, 1300 + Math.random() * 500, 0.05, v * 0.6, 'square', 0.6)
    // Every other one, or it would be all that anybody hears.
    else if (kind === 'cart') {
      if (this.turns++ % 2) return
      this.note(where, 190 + Math.random() * 40, 0.07, v * 0.9, 'square', 0.5)
      this.hiss(where, 0.05, 4200, 900, v * 0.7)
    } else if (kind === 'boomer') {
      this.note(where, 380, 0.3, v, 'triangle', 1.7)
      this.hiss(where, 0.2, 1800, 700, v * 0.6)
    } else {
      this.note(where, kind === 'gel' ? 520 : 760, 0.1, v, 'triangle', 0.35)
      this.hiss(where, 0.07, 3000, 600, v * 0.7)
    }
  }
  bounce(where: Vec3, times: number, size = 0.2) {
    this.note(
      where,
      260 * 1.12 ** Math.min(times, 10) * Math.max(0.35, 1.1 - size * 0.6),
      0.13 + size * 0.1,
      0.26,
      'sine',
      1.7,
    )
    if (size > 0.6) this.note(where, 70, 0.2, 0.4, 'sine', 0.6)
  }
  shrunk(where: Vec3 | null) {
    this.note(where, 900, 0.5, 0.26, 'triangle', 0.25)
    this.note(where, 1800, 0.3, 0.12, 'sine', 2.2, 0.12)
  }
  molt(where: Vec3 | null) {
    this.hiss(where, 0.35, 500, 3000, 0.4)
    for (const [i, f] of [260, 390, 620].entries())
      this.note(where, f, 0.2, 0.24, 'triangle', 1.6, i * 0.07)
  }
  frozen(where: Vec3) {
    for (const [i, f] of [2100, 2700, 3400].entries())
      this.note(where, f, 0.35, 0.16, 'triangle', 0.98, i * 0.04)
    this.hiss(where, 0.2, 9000, 4000, 0.25)
  }
  tread(where: Vec3) {
    this.note(where, 75, 0.35, 0.7, 'sine', 0.5)
    this.hiss(where, 0.2, 900, 120, 0.5)
  }
  hole(where: Vec3) {
    this.note(where, 480, 1.4, 0.3, 'sawtooth', 0.12)
    this.hiss(where, 1.4, 300, 2400, 0.35)
  }
  burst(where: Vec3) {
    for (const i of [0, 1, 2])
      this.note(where, 700 + i * 260, 0.09, 0.16, 'sine', 1.5, i * 0.025)
  }
  /** Something very large puts a foot down. */
  footfall(where: Vec3, big: number) {
    this.note(where, 62 - big * 8, 0.16, 0.12 + 0.12 * big, 'sine', 0.6)
  }
  splat(where: Vec3) {
    this.hiss(where, 0.12, 1500, 220, 0.2)
  }
  boom(where: Vec3, size: number) {
    this.hiss(where, 0.55, 1600, 60, 0.5 + size * 0.09)
    this.note(where, 105, 0.5, 0.5, 'sine', 0.3)
  }
  hit(mine: boolean, amount: number) {
    if (mine) {
      this.note(
        null,
        1250 + Math.min(amount, 60) * 9,
        0.055,
        0.16,
        'square',
        1.1,
      )
    } else {
      this.note(null, 120, 0.14, 0.3, 'sawtooth', 0.5)
      this.hiss(null, 0.1, 900, 200, 0.3)
    }
  }
  chain(where: Vec3) {
    this.hiss(where, 0.16, 9000, 2000, 0.3)
    this.note(where, 900, 0.12, 0.14, 'sawtooth', 2.2)
  }
  /** The bell in the gantry, and the crowd's opinion. */
  fall(where: Vec3, mine: boolean, own: boolean) {
    this.hiss(where, 0.4, 2400, 120, 0.5)
    this.note(where, 300, 0.4, 0.3, 'sawtooth', 0.2)
    if (mine)
      for (const [i, f] of [784, 1175, 1568].entries())
        this.note(null, f, 0.4, 0.2, 'triangle', 1, i * 0.06)
    if (own) this.note(null, 330, 0.9, 0.35, 'sawtooth', 0.25)
  }
  offer() {
    for (const [i, f] of [330, 415, 494].entries())
      this.note(null, f, 0.5, 0.14, 'sine', 1.01, i * 0.1)
  }
  grow() {
    this.hiss(null, 0.6, 400, 3400, 0.2)
    for (const [i, f] of [220, 277, 370, 554, 740].entries())
      this.note(null, f, 0.3, 0.16, 'square', 1.5, i * 0.05)
  }
  combo() {
    for (const [i, f] of [392, 494, 587, 784, 988, 1175].entries())
      this.note(null, f, i === 5 ? 1.1 : 0.22, 0.17, 'sawtooth', 1, i * 0.08)
  }
  spring(where: Vec3) {
    this.note(where, 140, 0.4, 0.4, 'triangle', 4)
  }
  jump(where: Vec3) {
    this.note(where, 210, 0.12, 0.13, 'sine', 1.7)
  }
  /** Off a floor, a wall or a head. */
  bound(where: Where) {
    this.note(where, 170, 0.26, 0.34, 'triangle', 3.2)
    this.hiss(where, 0.1, 900, 260, 0.2)
  }
  /** A crouch, let go of: the more of it, the lower it starts. */
  leap(where: Where, power: number) {
    this.note(where, 190 - 90 * power, 0.3 + 0.2 * power, 0.3, 'triangle', 3.4)
    this.hiss(where, 0.3, 500, 2600, 0.16 + 0.2 * power)
  }
  wound(where: Where) {
    this.note(where, 620, 0.09, 0.16, 'square', 1.25)
  }
  ignite(where: Where) {
    this.hiss(where, 0.4, 400, 5200, 0.42)
    this.note(where, 90, 0.35, 0.4, 'sawtooth', 1.8)
  }
  /** One tenth of a second of jet, over and over; and whose backside it is should not be in doubt. */
  jet(where: Where) {
    this.hiss(where, 0.16, 1500, 900, where ? 0.2 : 0.13)
    this.note(
      where,
      72 + Math.random() * 26,
      0.13,
      where ? 0.16 : 0.1,
      'sawtooth',
      0.85,
    )
  }
  /** Earth on the move; `out` is somebody going in or being dug up. */
  dig(where: Where, out = false) {
    this.hiss(where, out ? 0.4 : 0.2, out ? 700 : 380, 90, out ? 0.5 : 0.24)
    this.note(
      where,
      out ? 80 : 48,
      out ? 0.3 : 0.16,
      out ? 0.4 : 0.22,
      'sine',
      0.7,
    )
  }
  tongue(where: Where, got: boolean) {
    this.note(where, 260, 0.16, 0.3, 'sine', 2.6)
    if (got) {
      this.hiss(where, 0.12, 1400, 300, 0.3, 0.05)
      this.note(where, 520, 0.2, 0.24, 'triangle', 0.4, 0.06)
    }
  }
  blink(where: Where) {
    this.note(where, 1300, 0.12, 0.2, 'sine', 0.3)
    this.note(where, 420, 0.16, 0.2, 'triangle', 2.8, 0.06)
  }
  dash(where: Vec3) {
    this.hiss(where, 0.24, 700, 4200, 0.3)
  }
  drain(where: Vec3) {
    this.note(where, 700, 0.4, 0.26, 'sine', 0.15)
    this.hiss(where, 0.4, 2200, 200, 0.26)
  }
  plant(where: Vec3) {
    this.note(where, 180, 0.2, 0.24, 'triangle', 1.6)
    this.hiss(where, 0.1, 800, 200, 0.2)
  }
  /** Something wet and heavy is let out, or slides a bit further. */
  ooze(where: Vec3, out = false) {
    this.note(
      where,
      out ? 130 : 85,
      out ? 0.4 : 0.22,
      out ? 0.4 : 0.12,
      'sine',
      out ? 2.4 : 1.6,
    )
    this.hiss(where, out ? 0.35 : 0.2, 500, 160, out ? 0.4 : 0.1)
  }
  bite(where: Vec3) {
    this.hiss(where, 0.06, 6000, 1500, 0.6)
    this.note(where, 240, 0.1, 0.6, 'square', 0.35)
    this.note(where, 95, 0.3, 0.5, 'sine', 0.5, 0.04)
    this.hiss(where, 0.25, 900, 200, 0.3, 0.08)
  }
  armed(where: Vec3) {
    for (const i of [0, 1, 2])
      this.note(where, 1400, 0.05, 0.3, 'square', 1, i * 0.08)
  }
  jar() {
    for (const [i, f] of [523, 659, 880].entries())
      this.note(null, f, 0.18, 0.15, 'sine', 1.1, i * 0.05)
  }
  /** What a pushcart thinks of being turned round. */
  moo(where: Where) {
    this.note(where, 165, 0.9, 0.34, 'sawtooth', 0.72)
    this.note(where, 247, 0.75, 0.13, 'triangle', 0.7, 0.05)
    this.hiss(where, 0.8, 700, 260, 0.1)
  }
  clang(where: Vec3) {
    this.note(where, 1150 + Math.random() * 250, 0.12, 0.2, 'square', 0.85)
    this.note(where, 2600, 0.2, 0.08, 'triangle', 0.9)
  }
  guard(where: Vec3 | null) {
    this.note(where, 1700, 0.25, 0.25, 'triangle', 0.6)
  }
  go() {
    for (const [i, f] of [392, 392, 784].entries())
      this.note(null, f, i === 2 ? 0.8 : 0.18, 0.24, 'sawtooth', 1, i * 0.2)
  }
  over(won: boolean) {
    for (const [i, f] of (won
      ? [523, 659, 784, 1047, 784, 1047, 1319]
      : [392, 370, 349, 330, 196]
    ).entries())
      this.note(
        null,
        f,
        i >= (won ? 6 : 4) ? 1.6 : 0.26,
        0.22,
        'sawtooth',
        1,
        i * 0.15,
      )
  }

  /** A stomping bass line in the sewers. `heat` from 0 to 1 is how close the match is to its end. */
  play(seconds: number, heat: number, on: boolean) {
    const c = on ? this.ready() : (this.context ?? null)
    if (!c || !this.music) return
    this.music.gain.setTargetAtTime(
      on && !ownMusic.playing ? 0.32 : 0,
      c.currentTime,
      0.3,
    )
    if (!on) return
    this.beat -= seconds
    if (this.beat > 0) return
    const pace = 60 / (124 + heat * 28) / 2,
      n = this.step++ % 32,
      root = [55, 55, 65.4, 49][Math.floor(n / 8)]!,
      line = [1, 0, 1, 1.5, 0, 1, 2, 1.19][n % 8]!
    this.beat = Math.max(0.02, this.beat + pace)
    if (line)
      this.note(
        null,
        root * line,
        pace * 0.95,
        0.5,
        'sawtooth',
        0.98,
        0,
        this.music,
      )
    if (n % 4 === 0) this.note(null, 130, 0.14, 0.9, 'sine', 0.3, 0, this.music)
    if (n % 8 === 4)
      this.note(null, 320, 0.08, 0.35, 'square', 0.4, 0, this.music)
    if (heat > 0.35 && n % 2)
      this.note(
        null,
        root * [4, 4.76, 6, 7.12][(n >> 1) % 4]!,
        pace * 0.5,
        0.16,
        'square',
        1,
        0,
        this.music,
      )
    if (heat > 0.7)
      this.note(
        null,
        root * [8, 9.5, 12, 14.2][n % 4]!,
        pace * 0.4,
        0.1,
        'triangle',
        1,
        0,
        this.music,
      )
  }
  quiet() {
    if (this.context && this.music)
      this.music.gain.setTargetAtTime(0, this.context.currentTime, 0.1)
  }
  dispose() {
    void this.context?.close().catch(() => {})
    this.context = undefined
  }
}
