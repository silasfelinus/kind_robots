// The orchestra, the rock band, the instrument in the player's hand and the
// audience, all on Web Audio. Every sound starts from samples worked out once
// (samples.ts); a note is one source, a filter and a gain, which keeps a full
// orchestra light enough for a headset. Works on a live or offline context.
import {
  BELL_HZ,
  DRUM_SAMPLES,
  applauseSamples,
  banjoSamples,
  bellSamples,
  cheerSamples,
  coughSamples,
  cowbellSamples,
  gaspSamples,
  hallSamples,
  pizzSamples,
  rattleSamples,
  spoonsSamples,
  timpaniSamples,
  triangleSamples,
  waveSamples,
} from './samples'
import type { WaveKind } from './samples'
import type { DrumVoiceId, SongEvent, SongVoice } from './notation'
import type { HeroInstrumentId } from './instruments'
import type { HallId } from './songs'

const SILENT = 0.0001
const hertz = (midi: number) => 440 * 2 ** ((midi - 69) / 12)

const DRUM_LEVEL: Record<DrumVoiceId, number> = {
  kick: 0.8,
  snare: 0.5,
  hat: 0.2,
  crash: 0.3,
  tom: 0.6,
  clap: 0.4,
  gran: 0.85,
  cannon: 0.95,
}
/** Only a night with cannon in it needs these worked out ahead. */
const HEAVY: readonly DrumVoiceId[] = ['gran', 'cannon']

/** How much of each voice goes to the hall. */
const HALL_SEND: Record<HallId, number> = { opera: 0.34, arena: 0.14 }

type Struck = 'timpani' | 'bell'

type Part = {
  wave: WaveKind
  level: number
  attack: number
  release: number
  sustain?: number
  /** Part of the written length that is held. */
  hold?: number
  pan: number
  tone?: {
    type: BiquadFilterType
    q: number
    /** Filter from, to, and how quickly. */
    sweep: (hz: number, velocity: number) => readonly [number, number, number]
  }
}

const PARTS: Record<Exclude<SongVoice, Struck | 'pizz' | 'banjo'>, Part> = {
  strings: {
    wave: 'ensemble',
    level: 0.13,
    attack: 0.07,
    release: 0.22,
    pan: -0.25,
    tone: {
      type: 'lowpass',
      q: 0.7,
      sweep: (hz, v) => [1100 + 2600 * v + hz, 1100 + 2600 * v + hz, 1],
    },
  },
  reed: {
    wave: 'reed',
    level: 0.12,
    attack: 0.02,
    release: 0.08,
    pan: 0.3,
    tone: {
      type: 'bandpass',
      q: 0.6,
      sweep: (hz) => [Math.min(1400, hz * 3.2), Math.min(1400, hz * 3.2), 1],
    },
  },
  flute: { wave: 'pipe', level: 0.1, attack: 0.025, release: 0.1, pan: 0.35 },
  brass: {
    wave: 'ensemble',
    level: 0.13,
    attack: 0.03,
    release: 0.12,
    sustain: 0.85,
    pan: 0.2,
    tone: {
      type: 'lowpass',
      q: 1.1,
      sweep: (hz, v) => [420 + hz, 1100 + 2400 * v, 0.035],
    },
  },
  choir: { wave: 'ensemble', level: 0.16, attack: 0.28, release: 0.6, pan: 0 },
  bass: {
    wave: 'deep',
    level: 0.4,
    attack: 0.006,
    release: 0.07,
    sustain: 0.65,
    pan: 0,
    tone: { type: 'lowpass', q: 1.4, sweep: () => [1500, 420, 0.09] },
  },
  clav: {
    wave: 'reed',
    level: 0.2,
    attack: 0.003,
    release: 0.06,
    sustain: 0.4,
    hold: 0.7,
    pan: 0.45,
    tone: { type: 'bandpass', q: 2.2, sweep: () => [2600, 800, 0.07] },
  },
  guitar: {
    wave: 'ensemble',
    level: 0.45,
    attack: 0.005,
    release: 0.09,
    sustain: 0.75,
    pan: 0,
  },
  lead: {
    wave: 'edge',
    level: 0.11,
    attack: 0.012,
    release: 0.14,
    sustain: 0.8,
    pan: -0.15,
    tone: { type: 'lowpass', q: 2, sweep: () => [3400, 3400, 1] },
  },
  squeeze: {
    wave: 'squeeze',
    level: 0.11,
    attack: 0.018,
    release: 0.07,
    pan: 0.28,
    tone: {
      type: 'lowpass',
      q: 0.8,
      sweep: (hz, v) => [1500 + 1700 * v + hz, 1500 + 1700 * v + hz, 1],
    },
  },
}

export type CrowdSound = 'applause' | 'cheer' | 'gasp' | 'cough'

export class HeroSynth {
  readonly context: BaseAudioContext
  protected readonly master: GainNode
  protected readonly music: GainNode
  protected readonly hands: GainNode
  protected readonly house: GainNode
  private readonly echo: ConvolverNode
  private readonly musicEcho: GainNode
  private readonly guitar: AudioNode
  private readonly buffers = new Map<string, AudioBuffer>()
  private readonly seats = new Map<string, AudioNode>()
  private ringing: GainNode | null = null
  private rattles = 0
  private bed: { source: AudioBufferSourceNode; gain: GainNode }[] = []
  /** Taps the finished mix, for lights that follow the music. */
  readonly meter: AnalyserNode

  constructor(context: BaseAudioContext, out: AudioNode = context.destination) {
    this.context = context
    const limiter = context.createDynamicsCompressor()
    limiter.threshold.value = -9
    limiter.knee.value = 8
    limiter.ratio.value = 10
    limiter.attack.value = 0.003
    limiter.release.value = 0.18
    this.meter = context.createAnalyser()
    this.meter.fftSize = 512
    this.meter.smoothingTimeConstant = 0.55
    this.master = context.createGain()
    this.master.gain.value = 0.62
    // Whatever the limiter lets through is rounded off, never clipped.
    const round = context.createWaveShaper()
    const curve = new Float32Array(1025)
    for (let i = 0; i < curve.length; i++) {
      const x = (i / 512 - 1) * 1.5
      curve[i] = Math.tanh(x) * 0.98
    }
    round.curve = curve as Float32Array<ArrayBuffer>
    const trim = context.createGain()
    trim.gain.value = 1 / 1.5
    this.master.connect(limiter).connect(trim).connect(round)
    round.connect(out)
    round.connect(this.meter)
    this.music = context.createGain()
    this.hands = context.createGain()
    this.house = context.createGain()
    this.echo = context.createConvolver()
    this.musicEcho = context.createGain()
    this.musicEcho.gain.value = HALL_SEND.opera
    for (const bus of [this.music, this.hands, this.house])
      bus.connect(this.master)
    this.music.connect(this.musicEcho).connect(this.echo)
    const handsEcho = context.createGain()
    handsEcho.gain.value = 0.3
    this.hands.connect(handsEcho).connect(this.echo)
    this.echo.connect(this.master)
    this.guitar = this.buildGuitarRig()
    this.setHall('opera')
  }

  setHall(hall: HallId) {
    this.musicEcho.gain.value = HALL_SEND[hall]
    this.echo.buffer = this.hallBuffer(hall)
  }
  setLevels(music: number, hands: number, house: number) {
    const at = this.context.currentTime
    this.music.gain.setTargetAtTime(music, at, 0.03)
    this.hands.gain.setTargetAtTime(hands, at, 0.03)
    this.house.gain.setTargetAtTime(house, at, 0.03)
  }
  /** Where a player's own recording joins the mix: no hall, no colour. */
  get recordingInput(): AudioNode {
    return this.master
  }

  protected buffer(
    key: string,
    build: () => Float32Array | Float32Array[],
  ): AudioBuffer {
    let buffer = this.buffers.get(key)
    if (!buffer) {
      const built = build()
      const channels = Array.isArray(built) ? built : [built]
      buffer = this.context.createBuffer(
        channels.length,
        channels[0]!.length,
        this.context.sampleRate,
      )
      channels.forEach((samples, i) =>
        buffer!.copyToChannel(samples as Float32Array<ArrayBuffer>, i),
      )
      this.buffers.set(key, buffer)
    }
    return buffer
  }
  private hallBuffer(hall: HallId) {
    const seconds = hall === 'opera' ? 2.6 : 1.5
    const rate = this.context.sampleRate
    return this.buffer(`hall-${hall}`, () => [
      hallSamples(rate, seconds, 51),
      hallSamples(rate, seconds, 52),
    ])
  }
  /** Works the struck sounds out ahead of the show, one at a time so a page can breathe. */
  *prepare(heavy = false): Generator<number> {
    const rate = this.context.sampleRate
    const jobs: (() => void)[] = []
    for (const lane of [0, 1, 2]) {
      jobs.push(() =>
        this.buffer(`triangle-${lane}`, () => triangleSamples(rate, lane)),
      )
      jobs.push(() =>
        this.buffer(`cowbell-${lane}`, () => cowbellSamples(rate, lane)),
      )
      jobs.push(() =>
        this.buffer(`spoons-${lane}`, () => spoonsSamples(rate, lane)),
      )
    }
    jobs.push(() =>
      this.buffer('spoons-muted', () => spoonsSamples(rate, 0, true)),
    )
    jobs.push(() => this.buffer('rattle', () => rattleSamples(rate)))
    jobs.push(() =>
      this.buffer('triangle-muted', () => triangleSamples(rate, 1, true)),
    )
    for (const drum of Object.keys(DRUM_SAMPLES) as DrumVoiceId[]) {
      if (!heavy && HEAVY.includes(drum)) continue
      jobs.push(() => this.buffer(drum, () => DRUM_SAMPLES[drum](rate)))
    }
    if (heavy) jobs.push(() => this.buffer('bell', () => bellSamples(rate)))
    jobs.push(() => this.buffer('timpani', () => timpaniSamples(rate)))
    jobs.push(() => this.hallBuffer('arena'))
    for (const sound of ['applause', 'cheer', 'gasp', 'cough'] as const)
      jobs.push(() => this.crowdBuffer(sound))
    for (let i = 0; i < jobs.length; i++) {
      jobs[i]!()
      yield (i + 1) / jobs.length
    }
  }

  protected replay(
    buffer: AudioBuffer,
    at: number,
    level: number,
    into: AudioNode,
    rate = 1,
    pan = 0,
  ) {
    const source = this.context.createBufferSource()
    source.buffer = buffer
    source.playbackRate.value = rate
    const gain = this.context.createGain()
    gain.gain.value = level
    let last: AudioNode = source.connect(gain)
    if (pan) {
      const side = this.context.createStereoPanner()
      side.pan.value = pan
      last = last.connect(side)
    }
    last.connect(into)
    source.start(at)
    return { source, gain }
  }

  // ---------------------------------------------------- the player's hands
  /** The note the whole evening is about. */
  strike(
    instrument: HeroInstrumentId,
    lane: number,
    velocity = 1,
    at = this.context.currentTime,
    muted = false,
  ) {
    const rate = this.context.sampleRate
    const pan = (lane - 1) * 0.22
    if (instrument === 'triangle') {
      const buffer = muted
        ? this.buffer('triangle-muted', () => triangleSamples(rate, 1, true))
        : this.buffer(`triangle-${lane}`, () => triangleSamples(rate, lane))
      // The new stroke takes most of the bar's ring with it, as a hand would.
      this.ringing?.gain.setTargetAtTime(0.1, at, 0.05)
      this.ringing = this.replay(
        buffer,
        at,
        0.4 * velocity,
        this.hands,
        1,
        pan,
      ).gain
      return
    }
    if (instrument === 'spoons') {
      const buffer = muted
        ? this.buffer('spoons-muted', () => spoonsSamples(rate, 0, true))
        : this.buffer(`spoons-${lane}`, () => spoonsSamples(rate, lane))
      // No two bounces land quite alike.
      const wobble = 1 + 0.025 * Math.sin(this.rattles++ * 2.4)
      this.replay(buffer, at, 0.82 * velocity, this.hands, wobble, pan)
      return
    }
    this.replay(
      this.buffer(`cowbell-${lane}`, () => cowbellSamples(rate, lane)),
      at,
      0.62 * velocity * (muted ? 0.4 : 1),
      this.hands,
      1,
      pan,
    )
  }
  /** One bounce of a rake the player is holding on to. */
  rattle(velocity = 1, at = this.context.currentTime) {
    const n = this.rattles++
    this.replay(
      this.buffer('rattle', () => rattleSamples(this.context.sampleRate)),
      at,
      (n % 2 ? 0.46 : 0.58) * velocity,
      this.hands,
      0.95 + (n % 4) * 0.04,
      ((n % 4) - 1.5) * 0.08,
    )
  }
  /** A stick click for the count-in. */
  click(at: number, accent: boolean) {
    const osc = this.context.createOscillator()
    osc.frequency.value = accent ? 1760 : 1320
    osc.type = 'triangle'
    const gain = this.context.createGain()
    gain.gain.setValueAtTime(accent ? 0.4 : 0.26, at)
    gain.gain.exponentialRampToValueAtTime(SILENT, at + 0.06)
    osc.connect(gain).connect(this.hands)
    osc.start(at)
    osc.stop(at + 0.08)
  }

  // ------------------------------------------------------------ the house
  private crowdBuffer(sound: CrowdSound) {
    const rate = this.context.sampleRate
    return this.buffer(sound, () =>
      sound === 'applause'
        ? [applauseSamples(rate, 4, 220, 23), applauseSamples(rate, 4, 220, 24)]
        : sound === 'cheer'
          ? [cheerSamples(rate, 4, 29), cheerSamples(rate, 4, 30)]
          : sound === 'gasp'
            ? gaspSamples(rate)
            : coughSamples(rate),
    )
  }
  crowd(sound: CrowdSound, level = 1, seconds = 3) {
    const at = this.context.currentTime
    const { source, gain } = this.replay(
      this.crowdBuffer(sound),
      at,
      0,
      this.house,
      1,
      sound === 'cough' ? -0.6 : 0,
    )
    if (sound === 'gasp' || sound === 'cough') {
      gain.gain.value = level * 0.5
      return
    }
    source.loop = true
    gain.gain.setValueAtTime(SILENT, at)
    gain.gain.linearRampToValueAtTime(level * 0.4, at + 0.25)
    gain.gain.setTargetAtTime(SILENT, at + Math.max(0.3, seconds - 1), 0.5)
    source.stop(at + seconds + 2.5)
  }
  /** The murmur under the show: louder and wilder with the house's mood. */
  setBed(mood: number) {
    if (!this.bed.length)
      this.bed = (['cheer', 'applause'] as const).map((sound) => {
        const { source, gain } = this.replay(
          this.crowdBuffer(sound),
          this.context.currentTime,
          0,
          this.house,
        )
        source.loop = true
        return { source, gain }
      })
    const heat = Math.max(0, mood - 0.55) / 0.45
    const at = this.context.currentTime
    this.bed[0]!.gain.gain.setTargetAtTime(0.012 + 0.13 * heat ** 1.5, at, 0.5)
    this.bed[1]!.gain.gain.setTargetAtTime(0.1 * heat ** 2, at, 0.5)
  }
  stopBed() {
    for (const { source } of this.bed) source.stop()
    this.bed = []
  }

  // ------------------------------------------------------------- the band
  /** Plays one written note; `seconds` is its length once the tempo is known. */
  play(event: SongEvent, at: number, seconds: number) {
    const { voice, velocity } = event
    if (voice in DRUM_LEVEL) {
      const drum = voice as DrumVoiceId
      const buffer = this.buffer(drum, () =>
        DRUM_SAMPLES[drum](this.context.sampleRate),
      )
      this.replay(buffer, at, DRUM_LEVEL[drum] * velocity, this.music)
      return
    }
    if (voice === 'timpani') {
      const buffer = this.buffer('timpani', () =>
        timpaniSamples(this.context.sampleRate),
      )
      this.replay(
        buffer,
        at,
        0.55 * velocity,
        this.music,
        hertz(event.midi) / 110,
      )
      return
    }
    if (voice === 'bell') {
      const buffer = this.buffer('bell', () =>
        bellSamples(this.context.sampleRate),
      )
      this.replay(
        buffer,
        at,
        0.2 * velocity,
        this.seat('bell', 0.4),
        hertz(event.midi) / BELL_HZ,
      )
      return
    }
    this.sustain(
      voice as Exclude<SongVoice, Struck>,
      event.midi,
      at,
      seconds,
      velocity,
    )
  }

  /** A seat in the band: one panned bus for every note a voice plays. */
  protected seat(voice: string, pan: number): AudioNode {
    let seat = this.seats.get(voice)
    if (!seat) {
      const side = this.context.createStereoPanner()
      side.pan.value = pan
      side.connect(this.music)
      seat = side
      this.seats.set(voice, seat)
    }
    return seat
  }
  /** All the singers share one set of vowels. */
  private choirLoft(): AudioNode {
    let loft = this.seats.get('choir')
    if (!loft) {
      const mouth = this.context.createGain()
      for (const [formant, q, level] of [
        [720, 5, 1],
        [1150, 6, 0.6],
        [2700, 7, 0.22],
      ] as const) {
        const band = this.filter('bandpass', formant, q)
        const amount = this.context.createGain()
        amount.gain.value = level
        mouth.connect(band).connect(amount).connect(this.music)
      }
      loft = mouth
      this.seats.set('choir', loft)
    }
    return loft
  }
  protected filter(type: BiquadFilterType, hz: number, q = 0.7) {
    const filter = this.context.createBiquadFilter()
    filter.type = type
    filter.frequency.value = Math.min(hz, this.context.sampleRate * 0.45)
    filter.Q.value = q
    return filter
  }

  private sustain(
    voice: Exclude<SongVoice, Struck>,
    midi: number,
    at: number,
    seconds: number,
    velocity: number,
  ) {
    const hz = hertz(midi)
    // The stored tone an octave step at or below the note.
    const base = 2 ** Math.max(4, Math.min(10, Math.floor(Math.log2(hz))))
    const rate = this.context.sampleRate
    if (voice === 'pizz') {
      const buffer = this.buffer(`pizz-${base}`, () => pizzSamples(rate, base))
      this.replay(
        buffer,
        at,
        0.3 * velocity,
        this.seat('pizz', 0.15),
        hz / base,
      )
      return
    }
    if (voice === 'banjo') {
      const buffer = this.buffer(`banjo-${base}`, () =>
        banjoSamples(rate, base),
      )
      const { gain } = this.replay(
        buffer,
        at,
        0.26 * velocity,
        this.seat('banjo', -0.35),
        hz / base,
      )
      gain.gain.setTargetAtTime(SILENT, at + Math.max(0.09, seconds), 0.04)
      return
    }
    const part = PARTS[voice]
    const source = this.context.createBufferSource()
    source.buffer = this.buffer(`${part.wave}-${base}`, () =>
      waveSamples(rate, part.wave, base),
    )
    source.loop = true
    source.playbackRate.value = hz / base
    const gain = this.context.createGain()
    const attack = Math.min(part.attack, seconds * 0.35)
    const end = at + Math.max(attack, seconds * (part.hold ?? 1))
    const peak = part.level * velocity
    gain.gain.setValueAtTime(SILENT, at)
    gain.gain.linearRampToValueAtTime(peak, at + attack)
    if (part.sustain)
      gain.gain.setTargetAtTime(
        peak * part.sustain,
        at + attack,
        Math.max(0.03, seconds / 3),
      )
    gain.gain.setTargetAtTime(SILENT, end, part.release / 3)
    if (part.tone) {
      const tone = this.filter(part.tone.type, 1000, part.tone.q)
      const [from, to, settle] = part.tone.sweep(hz, velocity)
      tone.frequency.setValueAtTime(Math.min(from, rate * 0.45), at)
      if (to !== from) tone.frequency.setTargetAtTime(to, at, settle)
      source.connect(tone).connect(gain)
    } else source.connect(gain)
    gain.connect(
      voice === 'guitar'
        ? this.guitar
        : voice === 'choir'
          ? this.choirLoft()
          : this.seat(voice, part.pan),
    )
    // Begin anywhere in the loop, so doubled notes do not cancel.
    source.start(at, (midi * 0.137) % 1)
    source.stop(end + part.release * 1.8)
  }

  /** One amplifier for every guitar note, so chords growl together. */
  private buildGuitarRig(): AudioNode {
    const drive = this.context.createWaveShaper()
    const curve = new Float32Array(1024)
    for (let i = 0; i < curve.length; i++)
      curve[i] = Math.tanh((i / 511.5 - 1) * 7) * 0.8
    drive.curve = curve as Float32Array<ArrayBuffer>
    drive.oversample = '2x'
    const tight = this.filter('highpass', 95)
    const bite = this.filter('peaking', 1700, 0.9)
    bite.gain.value = 5
    const cabinet = this.filter('lowpass', 4300, 0.8)
    const level = this.context.createGain()
    level.gain.value = 0.2
    const input = this.context.createGain()
    input
      .connect(tight)
      .connect(drive)
      .connect(bite)
      .connect(cabinet)
      .connect(level)
    level.connect(this.seat('guitar', -0.3))
    return input
  }
}
