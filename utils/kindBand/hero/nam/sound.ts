// The orchestra on Herman's night, and what gets into the hall with it: loops
// that rise and fall with each place, single sounds, a friend's voice, and the
// cotton wool after something lands too close.
import { HeroSynth } from '../synth'
import { LOOP_IDS, ONCE_IDS, loopSamples, onceSamples } from './sounds'
import type { LoopId, OnceId } from './sounds'

/** Sets a recording as loud as the synthesizer it stands in for. */
const SCORE_LEVEL = 1.4

export type Air = Partial<Record<LoopId, number>>

export class NamSynth extends HeroSynth {
  private readonly outside: GainNode
  private readonly voice: GainNode
  private readonly cotton: BiquadFilterNode
  /** The orchestra on record: it brings its own hall with it. */
  private readonly score: GainNode
  private readonly loops = new Map<
    LoopId,
    { source: AudioBufferSourceNode; gain: GainNode }
  >()
  private speaking: AudioBufferSourceNode | null = null

  constructor(context: BaseAudioContext, out: AudioNode = context.destination) {
    super(context, out)
    this.cotton = this.filter('lowpass', 20000, 0.4)
    this.cotton.connect(this.master)
    this.music.disconnect(this.master)
    this.music.connect(this.cotton)
    this.score = context.createGain()
    this.score.gain.value = this.musicLevel * SCORE_LEVEL
    this.score.connect(this.cotton)
    this.outside = context.createGain()
    this.outside.gain.value = 0.7
    this.outside.connect(this.cotton)
    this.voice = context.createGain()
    this.voice.gain.value = 1
    this.voice.connect(this.master)
  }

  override get recordingInput(): AudioNode {
    return this.score
  }

  /** How loud the world outside the orchestra is. */
  setOutside(level: number) {
    this.outside.gain.setTargetAtTime(level, this.context.currentTime, 0.05)
  }
  /** How loud the friend in it is. */
  setVoice(level: number) {
    this.voice.gain.setTargetAtTime(level, this.context.currentTime, 0.05)
  }

  *prepareNight(): Generator<number> {
    const rate = this.context.sampleRate
    for (const done of this.prepare(true)) yield done * 0.6
    const jobs = [
      ...ONCE_IDS.map(
        (id) => () => this.buffer(`once-${id}`, () => onceSamples(rate, id)),
      ),
      ...LOOP_IDS.map(
        (id) => () => this.buffer(`loop-${id}`, () => loopSamples(rate, id)),
      ),
    ]
    for (let i = 0; i < jobs.length; i++) {
      jobs[i]!()
      yield 0.6 + (0.4 * (i + 1)) / jobs.length
    }
  }

  once(
    id: OnceId,
    level = 1,
    options: { pan?: number; rate?: number; at?: number } = {},
  ) {
    const { pan = 0, rate = 1, at = this.context.currentTime } = options
    this.replay(
      this.buffer(`once-${id}`, () => onceSamples(this.context.sampleRate, id)),
      at,
      level,
      this.outside,
      rate,
      pan,
    )
  }

  /** Lets each loop drift to its new level; any not named fades out. */
  setAir(air: Air, seconds = 1.2) {
    const at = this.context.currentTime
    for (const id of LOOP_IDS) {
      const level = air[id] ?? 0
      let loop = this.loops.get(id)
      if (!loop) {
        if (level <= 0) continue
        loop = this.replay(
          this.buffer(`loop-${id}`, () =>
            loopSamples(this.context.sampleRate, id),
          ),
          at,
          0,
          this.outside,
        )
        loop.source.loop = true
        this.loops.set(id, loop)
      }
      loop.gain.gain.setTargetAtTime(level, at, seconds / 3)
    }
  }
  stopAir() {
    for (const { source } of this.loops.values()) source.stop()
    this.loops.clear()
  }

  /** 0 is a clear head, 1 is a head under water. */
  setCotton(amount: number, quick = 0.08) {
    this.cotton.frequency.setTargetAtTime(
      20000 * (380 / 20000) ** Math.min(1, Math.max(0, amount)),
      this.context.currentTime,
      quick,
    )
  }

  /** Plays a spoken line, by itself close to the left ear. Returns its length in seconds. */
  speak(
    samples: Float32Array,
    rate: number,
    level: number,
    pan = -0.35,
  ): number {
    this.hush()
    const buffer = this.context.createBuffer(1, samples.length, rate)
    buffer.copyToChannel(samples as Float32Array<ArrayBuffer>, 0)
    const { source, gain } = this.replay(
      buffer,
      this.context.currentTime,
      level,
      this.voice,
      1,
      pan,
    )
    const until = this.context.currentTime + buffer.duration
    this.duckMusic(true)
    source.onended = () => {
      gain.disconnect()
      if (this.speaking !== source) return
      this.speaking = null
      this.duckMusic(false)
    }
    this.speaking = source
    return until - this.context.currentTime
  }
  hush() {
    const { speaking } = this
    this.speaking = null
    if (!speaking) return
    speaking.stop()
    this.duckMusic(false)
  }
  private ducked = false
  private musicLevel = 0.8
  override setLevels(music: number, hands: number, house: number) {
    this.musicLevel = music
    super.setLevels(this.ducked ? music * 0.55 : music, hands, house)
    this.setOutside(house)
    this.levelScore(0.03)
  }
  private levelScore(quick: number) {
    this.score.gain.setTargetAtTime(
      this.musicLevel * SCORE_LEVEL * (this.ducked ? 0.55 : 1),
      this.context.currentTime,
      quick,
    )
  }
  /** Steps the orchestra back while somebody is talking. */
  duckMusic(on: boolean) {
    this.ducked = on
    this.music.gain.setTargetAtTime(
      this.musicLevel * (on ? 0.55 : 1),
      this.context.currentTime,
      0.12,
    )
    this.levelScore(0.12)
  }
}
