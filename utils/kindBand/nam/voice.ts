// Sully's voice. His lines are acted on this device, soonest needed first,
// while the opening piece plays; until a line is ready, or if it never can be,
// the device's own voice reads it. The captions carry him either way.
import type {
  CallVoiceReply,
  CallVoiceRequest,
} from '~/stores/helpers/chatCallVoiceTypes'
import { SULLY_LINES, spokenSeconds } from '../hero/nam/friend'
import type { FriendLine } from '../hero/nam/friend'
import type { NamSynth } from '../hero/nam/sound'
import { whisper } from '../hero/nam/sounds'
import type { VoiceChoice } from './ui'

const ACTOR = 'am_fenrir'

type Take = { samples: Float32Array; rate: number }

/** Trims the silence a model leaves around a line and levels it. */
export function tidy(samples: Float32Array, rate: number): Float32Array {
  let peak = 0
  for (const x of samples) peak = Math.max(peak, Math.abs(x))
  if (peak <= 0) return samples
  const floor = peak * 0.02
  let from = 0
  let to = samples.length - 1
  while (from < to && Math.abs(samples[from]!) < floor) from++
  while (to > from && Math.abs(samples[to]!) < floor) to--
  const pad = Math.round(rate * 0.04)
  const kept = samples.slice(Math.max(0, from - pad), to + pad * 3)
  const gain = 0.85 / peak
  for (let i = 0; i < kept.length; i++) kept[i]! *= gain
  return kept
}

export class SullyVoice {
  choice: VoiceChoice = 'captions'
  /** For the device's own voice, which does not pass through the mixer. */
  loudness = 1
  private readonly synth: NamSynth
  private readonly takes = new Map<string, Take>()
  private worker: Worker | null = null
  private failed = false
  private asked = 0

  constructor(synth: NamSynth) {
    this.synth = synth
  }

  /** Starts fetching the voice and acting the lines, if that is wanted. */
  prepare(choice: VoiceChoice) {
    this.choice = choice
    if (choice !== 'full' || this.worker || this.failed) return
    if (this.takes.size === SULLY_LINES.length) return
    try {
      this.worker = new Worker(
        new URL(
          '../../../stores/helpers/chatCallVoice.worker.ts',
          import.meta.url,
        ),
        { type: 'module' },
      )
    } catch {
      this.failed = true
      return
    }
    this.worker.onerror = () => this.giveUp()
    this.worker.onmessage = ({ data }: MessageEvent<CallVoiceReply>) => {
      if (data.kind === 'progress') return
      if (data.kind === 'error' && data.id === 0) return this.giveUp()
      if (data.kind === 'audio') {
        const line = SULLY_LINES[data.id - 1]!
        const { sampleRate: rate } = data
        this.takes.set(line.id, {
          samples: tidy(
            whisper(tidy(data.samples, rate), rate, line.hush),
            rate,
          ),
          rate,
        })
      }
      this.ask()
    }
    this.send({ kind: 'load', small: true })
  }
  private send(request: CallVoiceRequest) {
    this.worker?.postMessage(request)
  }
  private ask() {
    const line = SULLY_LINES[this.asked]
    if (!line) {
      this.worker?.terminate()
      this.worker = null
      return
    }
    this.asked++
    this.send({
      kind: 'speak',
      id: this.asked,
      text: line.text,
      voice: ACTOR,
      speed: line.speed,
    })
  }
  private giveUp() {
    this.failed = true
    this.worker?.terminate()
    this.worker = null
  }

  /** Says it, and returns how long that will take. */
  say(line: FriendLine): number {
    const seconds = spokenSeconds(line.text, line.speed)
    // One actor, and he is Sully; the others are read until theirs arrive.
    if (this.choice === 'captions' || line.who !== 'sully') return seconds
    const take = this.choice === 'full' ? this.takes.get(line.id) : undefined
    if (take)
      // Breath carries less than voice does.
      return this.synth.speak(
        take.samples,
        take.rate,
        line.level * (0.8 + 0.5 * line.hush),
      )
    this.device(line)
    return seconds
  }
  private device(line: FriendLine) {
    if (typeof speechSynthesis === 'undefined') return
    const voices = speechSynthesis
      .getVoices()
      .filter((voice) => voice.localService && voice.lang.startsWith('en'))
    if (!voices.length) return
    speechSynthesis.cancel()
    const words = new SpeechSynthesisUtterance(line.text)
    words.voice = voices.find((voice) => voice.lang === 'en-US') ?? voices[0]!
    words.volume = Math.min(
      1,
      line.level * (1 - 0.45 * line.hush) * this.loudness,
    )
    words.rate = line.speed * 1.05
    words.pitch = 0.8
    this.synth.duckMusic(true)
    words.onend = words.onerror = () => this.synth.duckMusic(false)
    speechSynthesis.speak(words)
  }
  hush() {
    this.synth.hush()
    if (typeof speechSynthesis !== 'undefined' && speechSynthesis.speaking) {
      speechSynthesis.cancel()
      this.synth.duckMusic(false)
    }
  }
  dispose() {
    this.hush()
    this.worker?.terminate()
    this.worker = null
  }
}
