// Every sound in the laboratory, made on the spot. The small ones are struck
// here; the music is written in score.ts and played on the instruments of
// instruments.ts, which are worked out a few milliseconds at a time.
import {
  echo,
  hz,
  type Instrument,
  nearest,
  RATE,
  recordTape,
  type Recording,
  RECORDINGS,
} from './instruments'
import {
  BEAT_SECONDS,
  barOf,
  BEATS,
  type LabMood,
  moodOf,
  type Note,
  SEATING,
} from './score'

export type LabSound =
  | 'lift'
  | 'set'
  | 'plop'
  | 'discovery'
  | 'recipe'
  | 'again'
  | 'nothing'
  | 'smash'
  | 'page'
  | 'hint'
  | 'badge'
  | 'shelf'
  | 'secret'
  | 'gold'
  | 'snow'
  | 'disco'
  | 'visitor'
  | 'cat'
  | 'frog'
  | 'bat'
  | 'bird'

const HELD: ReadonlySet<Instrument> = new Set([
  'strings',
  'glass',
  'choir',
  'growl',
])
const BAR_SECONDS = BEATS * BEAT_SECONDS
/** Bars are handed to the browser this long before they are heard. */
const AHEAD_SECONDS = 1.3
const LOOK_MS = 350
/** One helping of work on the instruments, and the rest after it. */
const WORK_MS = 4
const MOST_WORK_MS = 24
const REST_MS = 22
/** What the music steps back for. */
const SOLOS: ReadonlySet<LabSound> = new Set([
  'discovery',
  'badge',
  'shelf',
  'secret',
])

interface Voice {
  from: number
  to?: number
  seconds: number
  loud: number
  wave?: OscillatorType
  after?: number
  attack?: number
}

/** The same echo with a different number of samples a second, as loud as before. */
function stretched(data: Float32Array, step: number): Float32Array {
  const out = new Float32Array(Math.ceil(data.length / step))
  for (let n = 0; n < out.length; n++) {
    const at = n * step
    const low = Math.floor(at)
    const next = data[low + 1] ?? 0
    out[n] = ((data[low] ?? 0) + (next - (data[low] ?? 0)) * (at - low)) * step
  }
  return out
}

export class LabSounds {
  private context: AudioContext | null = null
  private effects: GainNode | null = null
  private music: GainNode | null = null
  private duck: GainNode | null = null
  private hall: ConvolverNode | null = null
  private hiss: AudioBuffer | null = null
  private seats = new Map<Instrument, GainNode>()
  private tapes = new Map<Recording, AudioBuffer>()
  private making: Generator<void, void> | null = null
  private timer: ReturnType<typeof setInterval> | null = null
  private bench: ReturnType<typeof setTimeout> | null = null
  private bar = 0
  private next = 0
  private dancing = 0
  private levels = { music: 0, effects: 0 }
  /** Which player the levels were last told to. */
  private levelled: AudioContext | null = null
  private mood: LabMood = moodOf(new Set())
  private heard = -1

  /** Tells the musicians what is on the shelves. */
  hear(found: ReadonlySet<string>) {
    if (found.size === this.heard) return
    this.heard = found.size
    this.mood = moodOf(found)
  }

  /** Everybody dances for a while, whoever has been found so far. */
  dance(seconds: number) {
    if (this.context) this.dancing = this.context.currentTime + seconds
  }

  /** Browsers only allow sound after a tap, so the first tap calls this. */
  wake() {
    if (typeof window === 'undefined' || !window.AudioContext) return
    if (!this.context) this.build(new AudioContext())
    if (this.context!.state === 'suspended')
      void this.context!.resume().catch(() => {})
    this.work()
    if (!this.timer && this.levels.music > 0) {
      this.next = Math.max(this.next, this.context!.currentTime + 0.15)
      this.timer = setInterval(() => this.read(), LOOK_MS)
      this.read()
    }
  }

  private build(context: AudioContext) {
    this.context = context
    const gain = (value: number, to: AudioNode) => {
      const node = context.createGain()
      node.gain.value = value
      node.connect(to)
      return node
    }
    const limit = context.createDynamicsCompressor()
    limit.threshold.value = -12
    limit.ratio.value = 6
    limit.attack.value = 0.004
    limit.release.value = 0.2
    limit.connect(context.destination)
    this.effects = gain(0, limit)
    this.music = gain(0, limit)
    this.duck = gain(1, this.music)
    this.hall = context.createConvolver()
    this.hall.normalize = false
    this.hall.connect(this.duck)
    for (const [name, { loud, far, side }] of Object.entries(SEATING)) {
      const pan = context.createStereoPanner()
      pan.pan.value = side
      pan.connect(this.duck)
      pan.connect(gain(far, this.hall))
      this.seats.set(name as Instrument, gain(loud, pan))
    }
    this.hiss = context.createBuffer(1, context.sampleRate, context.sampleRate)
    const data = this.hiss.getChannelData(0)
    for (let n = 0; n < data.length; n++) data[n] = Math.random() * 2 - 1
    this.making = this.make(context)
    this.level(this.levels.music, this.levels.effects)
  }

  /** Works the instruments out, one after another. */
  private *make(context: AudioContext): Generator<void, void> {
    const keep = (channels: Float32Array[], rate = RATE) => {
      const buffer = context.createBuffer(
        channels.length,
        channels[0]!.length,
        rate,
      )
      for (const [n, data] of channels.entries())
        buffer.getChannelData(n).set(data)
      return buffer
    }
    const room = yield* echo()
    // An echo has to be at the sound card's own rate, which the tapes do not.
    if (this.hall)
      this.hall.buffer = keep(
        room.map((channel) => stretched(channel, RATE / context.sampleRate)),
        context.sampleRate,
      )
    for (const recording of RECORDINGS)
      this.tapes.set(recording, keep([yield* recordTape(recording)]))
  }

  private work() {
    if (this.bench || !this.making || this.levels.music <= 0) return
    const asked = performance.now()
    this.bench = setTimeout(() => {
      this.bench = null
      // Where a turn is long in coming, a helping can be bigger unnoticed.
      const waited = performance.now() - asked
      const stop =
        performance.now() +
        Math.min(MOST_WORK_MS, Math.max(WORK_MS, waited * 0.15))
      while (this.making && performance.now() < stop)
        if (this.making.next().done) this.making = null
      this.work()
    }, REST_MS)
  }

  level(music: number, effects: number) {
    const same = music === this.levels.music && effects === this.levels.effects
    if (same && this.levelled === this.context) return
    this.levels = { music, effects }
    const { context } = this
    if (!context || !this.effects || !this.music) return
    this.levelled = context
    this.effects.gain.setTargetAtTime(effects * 0.7, context.currentTime, 0.03)
    this.music.gain.setTargetAtTime(music * 1.1, context.currentTime, 0.2)
    if (music > 0 && !this.timer) this.wake()
    else if (music <= 0) this.rest()
  }

  private rest() {
    if (this.timer) clearInterval(this.timer)
    if (this.bench) clearTimeout(this.bench)
    this.timer = null
    this.bench = null
  }

  /** Hidden tabs are silent. What was about to sound waits. */
  hush() {
    this.rest()
    if (this.context?.state === 'running')
      void this.context.suspend().catch(() => {})
  }

  close() {
    this.rest()
    void this.context?.close().catch(() => {})
    this.context = null
    this.making = null
    this.seats.clear()
    this.tapes.clear()
  }

  // ---- The music ---------------------------------------------------------

  private read() {
    const { context } = this
    if (context?.state !== 'running' || !this.tapes.size) {
      if (context) this.next = Math.max(this.next, context.currentTime + 0.15)
      return
    }
    // After a long wait the bars that nobody heard are not caught up on.
    if (this.next < context.currentTime) this.next = context.currentTime + 0.1
    while (this.next < context.currentTime + AHEAD_SECONDS) {
      const mood =
        this.next < this.dancing
          ? {
              ...this.mood,
              players: new Set([...this.mood.players, 'dance', 'drum']),
            }
          : this.mood
      for (const note of barOf(this.bar, mood)) this.strike(note, this.next)
      this.bar++
      this.next += BAR_SECONDS
    }
  }

  private strike(note: Note, bar: number, out?: AudioNode) {
    const { context } = this
    const recording = nearest(note.instrument, note.note)
    const tape = this.tapes.get(recording)
    const seat = out ?? this.seats.get(note.instrument)
    if (!context || !tape || !seat) return
    const loose = (Math.random() - 0.5) * 0.016
    const start = Math.max(
      context.currentTime,
      bar + note.at * BEAT_SECONDS + loose,
    )
    const source = context.createBufferSource()
    source.buffer = tape
    source.playbackRate.value = 2 ** ((note.note - recording.root) / 12)
    const gain = context.createGain()
    gain.gain.value = note.loud
    source.connect(gain).connect(seat)
    source.start(start)
    if (HELD.has(note.instrument)) {
      const end = start + note.beats * BEAT_SECONDS
      gain.gain.setTargetAtTime(0, end, 0.3)
      source.stop(end + 2)
    }
  }

  // ---- Everything else ---------------------------------------------------

  private voice(voice: Voice) {
    const { context, effects } = this
    if (!context || !effects) return
    const start = context.currentTime + (voice.after ?? 0)
    const end = start + voice.seconds
    const oscillator = context.createOscillator()
    const gain = context.createGain()
    oscillator.type = voice.wave ?? 'sine'
    oscillator.frequency.setValueAtTime(voice.from, start)
    if (voice.to)
      oscillator.frequency.exponentialRampToValueAtTime(voice.to, end)
    gain.gain.setValueAtTime(0.0001, start)
    gain.gain.exponentialRampToValueAtTime(
      voice.loud,
      start + (voice.attack ?? 0.006),
    )
    gain.gain.exponentialRampToValueAtTime(0.0001, end)
    oscillator.connect(gain).connect(effects)
    oscillator.start(start)
    oscillator.stop(end + 0.05)
  }

  private rush(pitch: number, seconds: number, loud: number, after = 0) {
    const { context, hiss, effects } = this
    if (!context || !hiss || !effects) return
    const start = context.currentTime + after
    const source = context.createBufferSource()
    const filter = context.createBiquadFilter()
    const gain = context.createGain()
    source.buffer = hiss
    source.loop = true
    filter.type = 'bandpass'
    filter.frequency.value = pitch
    filter.Q.value = 0.8
    gain.gain.setValueAtTime(loud, start)
    gain.gain.exponentialRampToValueAtTime(0.0001, start + seconds)
    source.connect(filter).connect(gain).connect(effects)
    source.start(start, Math.random() * 0.4)
    source.stop(start + seconds)
  }

  /** A struck glass: a few tones that do not quite agree. */
  private glass(pitch: number, loud: number, seconds: number, after = 0) {
    for (const [ratio, share] of [
      [1, 1],
      [2.76, 0.45],
      [5.4, 0.2],
    ] as const)
      this.voice({
        from: pitch * ratio,
        seconds: seconds / Math.sqrt(ratio),
        loud: loud * share,
        after,
      })
  }

  private glasses(
    notes: readonly number[],
    loud: number,
    seconds: number,
    apart: number,
    after = 0,
  ) {
    for (const [index, note] of notes.entries())
      this.glass(hz(note), loud, seconds, after + index * apart)
  }

  play(sound: LabSound) {
    const { context, duck } = this
    if (!context || this.levels.effects <= 0) return
    if (duck && SOLOS.has(sound)) {
      const now = context.currentTime
      const long = sound === 'shelf' ? 3.2 : 1.3
      duck.gain.cancelScheduledValues(now)
      duck.gain.setTargetAtTime(0.5, now, 0.06)
      duck.gain.setTargetAtTime(1, now + long, 0.6)
    }
    const vary = 0.94 + Math.random() * 0.12
    switch (sound) {
      case 'lift':
        return this.glass(1250 * vary, 0.12, 0.35)
      case 'set':
        return this.glass(820 * vary, 0.12, 0.28)
      case 'plop':
        this.voice({ from: 210 * vary, to: 620, seconds: 0.16, loud: 0.3 })
        this.voice({
          from: 300,
          to: 880,
          seconds: 0.12,
          loud: 0.16,
          after: 0.13,
        })
        return this.rush(700, 0.3, 0.12)
      // Notes that sit well on every chord of the music.
      case 'discovery':
        return this.glasses([69, 74, 76, 81, 86], 0.16, 1.5, 0.085)
      case 'recipe':
        return this.glasses([76, 81], 0.13, 1, 0.11)
      case 'again':
        return this.glass(hz(74), 0.09, 0.6)
      case 'nothing':
        this.voice({
          from: 190 * vary,
          to: 88,
          seconds: 0.34,
          loud: 0.16,
          wave: 'triangle',
        })
        return this.rush(380, 0.4, 0.14)
      case 'smash':
        this.rush(3400, 0.32, 0.5)
        this.rush(6200, 0.55, 0.22, 0.03)
        for (let n = 0; n < 7; n++)
          this.glass(
            1500 + Math.random() * 3600,
            0.09,
            0.22,
            0.02 + Math.random() * 0.32,
          )
        return
      case 'page':
        return this.rush(2300, 0.16, 0.12)
      case 'hint':
        return this.glasses([74, 81], 0.08, 0.8, 0.16)
      case 'badge':
        return this.glasses([62, 69, 74, 76, 81], 0.13, 1.7, 0.12, 0.4)
      // The tune's first four notes, and at last a fifth.
      case 'shelf':
        this.glasses([74, 81, 77, 76], 0.15, 1.6, 0.26)
        return this.glasses([62, 69, 74, 78, 86], 0.12, 3.2, 0.03, 1.12)
      // The same four, the other way round.
      case 'secret':
        this.rush(1700, 1.2, 0.05)
        return this.glasses([76, 77, 81, 74], 0.11, 1.8, 0.22)
      case 'gold':
        return this.glasses([62, 66, 69, 74, 78, 81, 86, 90], 0.08, 2.2, 0.07)
      case 'snow':
        for (let n = 0; n < 9; n++)
          this.glass(
            hz([86, 88, 93, 98][n % 4]!),
            0.03,
            1.4,
            n * 0.19 + Math.random() * 0.12,
          )
        return
      case 'disco':
        this.glasses([74, 74, 81, 77], 0.1, 0.4, 0.17)
        return this.rush(7200, 0.2, 0.12, 0.34)
      case 'visitor':
        this.voice({
          from: 330,
          to: 494,
          seconds: 2.6,
          loud: 0.06,
          attack: 0.9,
        })
        return this.voice({
          from: 332,
          to: 466,
          seconds: 2.8,
          loud: 0.05,
          attack: 1.1,
        })
      case 'cat':
        for (let n = 0; n < 26; n++)
          this.voice({
            from: 62 + (n % 13 < 7 ? 0 : 9),
            seconds: 0.05,
            loud: 0.16,
            wave: 'triangle',
            after: n * 0.042,
          })
        return
      case 'frog':
        for (let n = 0; n < 2; n++)
          for (let m = 0; m < 6; m++)
            this.voice({
              from: 170 + n * 50,
              to: 240 + n * 60,
              seconds: 0.045,
              loud: 0.17,
              wave: 'triangle',
              after: n * 0.24 + m * 0.03,
            })
        return
      case 'bat':
        for (let n = 0; n < 3; n++)
          this.voice({
            from: 3900 + Math.random() * 500,
            to: 2900,
            seconds: 0.06,
            loud: 0.07,
            after: n * 0.09,
          })
        return
      case 'bird':
        for (const [n, [from, to]] of (
          [
            [1900, 2500],
            [2600, 2100],
            [2200, 3000],
          ] as const
        ).entries())
          this.voice({ from, to, seconds: 0.11, loud: 0.1, after: n * 0.14 })
    }
  }
}
