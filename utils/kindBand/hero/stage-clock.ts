// Runs a song against the audio clock: count-in, look-ahead scheduling, pause
// and the time the player is actually hearing. Used with a live AudioContext;
// drawing code asks it what time it is and calls pump() every frame.
import { beatTime } from './tempo'
import type { HeroSong } from './songs'
import type { SongEvent } from './notation'
import type { HeroSynth } from './synth'

const LOOKAHEAD = 0.35
const RECORDING_LEVEL = 0.8
/** How long a finished performance rings on under the next, and how fast a broken-off one goes. */
const RING = 3.6
const BREAK_OFF = 0.12

/** Parts the song still stands up without. */
const isExtra = (event: SongEvent) =>
  event.voice === 'flute' ||
  event.voice === 'reed' ||
  (event.voice === 'pizz' && event.velocity <= 0.5)

export type StageMusic =
  | {
      kind: 'song'
      song: HeroSong
      speed: number
      /** Leave out doubled and accompanying parts, for a headset's processor. */
      light?: boolean
      /** No stick clicks before the first bar. */
      hushed?: boolean
    }
  | { kind: 'recording'; buffer: AudioBuffer; from: number; to: number }
  /** The orchestra on record, playing a song of ours. */
  | {
      kind: 'performance'
      buffer: AudioBuffer
      /** Seconds into the buffer at which beat 0 falls. */
      zero: number
      /** Seconds of music before that. */
      leadIn: number
      /** Song time after which what is left is only the hall ringing. */
      ends: number
    }

export class StageClock {
  private readonly context: AudioContext
  private readonly synth: HeroSynth
  private music: StageMusic | null = null
  private events: { event: SongEvent; time: number; seconds: number }[] = []
  private next = 0
  private origin = 0
  private source: AudioBufferSourceNode | null = null
  private sourceGain: GainNode | null = null
  /** The player's own timing nudge in seconds: positive when they hear late. */
  nudge = 0

  constructor(context: AudioContext, synth: HeroSynth) {
    this.context = context
    this.synth = synth
  }

  /** Seconds the sound takes from the clock to the ear, as the device reports it. */
  get outputDelay(): number {
    const context = this.context as AudioContext & { outputLatency?: number }
    const reported = context.outputLatency || context.baseLatency || 0
    return Math.min(0.4, Math.max(0, reported))
  }
  /** Song time now, on the audio clock. */
  get time(): number {
    return this.context.currentTime - this.origin
  }
  /** Song time as the player hears it: what notes are drawn and judged by. */
  get heard(): number {
    return this.time - this.outputDelay - this.nudge
  }
  get running() {
    return this.music !== null && this.context.state === 'running'
  }

  /** Starts after `lead` seconds, so the first notes can come into view. */
  start(music: StageMusic, lead: number) {
    this.stop()
    this.music = music
    this.origin = this.context.currentTime + lead
    this.next = 0
    this.events = []
    if (music.kind === 'recording') {
      const source = this.context.createBufferSource()
      source.buffer = music.buffer
      const gain = this.context.createGain()
      gain.gain.value = RECORDING_LEVEL
      source.connect(gain).connect(this.synth.recordingInput)
      this.origin -= music.from
      source.start(
        this.context.currentTime + lead,
        music.from,
        music.to - music.from,
      )
      this.source = source
      this.sourceGain = gain
      return
    }
    if (music.kind === 'performance') {
      const source = this.context.createBufferSource()
      source.buffer = music.buffer
      const gain = this.context.createGain()
      source.connect(gain).connect(this.synth.recordingInput)
      const early = Math.min(lead, music.leadIn, music.zero)
      const at = this.context.currentTime + lead - early
      if (early < music.leadIn) {
        // Joined part-way through, so it steps in rather than snaps in.
        gain.gain.setValueAtTime(0.0001, at)
        gain.gain.linearRampToValueAtTime(1, at + 0.4)
      }
      source.start(at, music.zero - early)
      this.source = source
      this.sourceGain = gain
      return
    }
    const { song, speed } = music
    const seconds = (beat: number) => beatTime(song.tempo, beat) / speed
    this.events = song.events
      .filter((event) => !music.light || !isExtra(event))
      .map((event) => ({
        event,
        time: seconds(event.beat),
        seconds: seconds(event.beat + event.length) - seconds(event.beat),
      }))
      .sort((a, b) => a.time - b.time)
    if (song.longRest || music.hushed) return
    const step = seconds(1)
    for (let i = 1; i <= 4 && i * step <= lead; i++)
      this.synth.click(this.origin - i * step, i === 4)
  }

  /** Hands the coming moments of the song to the audio clock. */
  pump() {
    if (this.music?.kind !== 'song') return
    const until = this.time + LOOKAHEAD
    while (this.next < this.events.length) {
      const { event, time, seconds } = this.events[this.next]!
      if (time >= until) break
      this.next++
      // A page that slept through a passage does not play it all at once.
      if (time < this.time - 0.1) continue
      this.synth.play(
        event,
        Math.max(this.context.currentTime, this.origin + time),
        seconds,
      )
    }
  }

  setRecordingLevel(level: number) {
    this.sourceGain?.gain.setTargetAtTime(
      level * RECORDING_LEVEL,
      this.context.currentTime,
      0.03,
    )
  }
  async pause() {
    if (this.context.state === 'running') await this.context.suspend()
  }
  async resume() {
    if (this.context.state !== 'running') await this.context.resume()
  }
  /** Lets a performance that has reached its last bar ring out; anything else is broken off. */
  private release(source: AudioBufferSourceNode, out: GainNode, ends: number) {
    const seconds = this.time >= ends ? RING : BREAK_OFF
    const at = this.context.currentTime
    out.gain.cancelScheduledValues(at)
    out.gain.setValueAtTime(out.gain.value, at)
    out.gain.linearRampToValueAtTime(0, at + seconds)
    source.stop(at + seconds)
    source.onended = () => out.disconnect()
  }
  stop() {
    if (this.source && this.sourceGain && this.music?.kind === 'performance')
      this.release(this.source, this.sourceGain, this.music.ends)
    else if (this.source) {
      try {
        this.source.stop()
      } catch {
        // It never started, or already ended.
      }
      this.source.disconnect()
    }
    this.source = null
    this.sourceGain = null
    this.music = null
    this.events = []
  }
}
