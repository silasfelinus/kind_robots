// utils/portableSpeech.ts
//
// Speech for devices whose browser has no on-device recognition (iPad
// Safari, the Quest browser). Whisper runs inside the page, in a worker, so
// the sound never leaves the device; only the words are sent on, exactly as
// with the browser's own recognizer. These helpers are the pure parts: cut a
// microphone stream into spoken phrases, and tidy what Whisper returns.

export const PORTABLE_SAMPLE_RATE = 16_000
export const PORTABLE_TRANSFORMERS_URL =
  'https://cdn.jsdelivr.net/npm/@huggingface/transformers@3.8.1/dist/transformers.min.js'
export const PORTABLE_MODELS = {
  small: 'Xenova/whisper-tiny.en',
  standard: 'Xenova/whisper-base.en',
} as const

export type PortableModel =
  (typeof PORTABLE_MODELS)[keyof typeof PORTABLE_MODELS]

// Headsets and small devices get the faster model; tablets and computers the
// more accurate one.
export function portableModelFor(
  userAgent: string,
  cores: number,
): PortableModel {
  if (/Oculus|Quest|OculusBrowser/i.test(userAgent))
    return PORTABLE_MODELS.small
  if (Number.isFinite(cores) && cores > 0 && cores <= 4)
    return PORTABLE_MODELS.small
  return PORTABLE_MODELS.standard
}

// Averages each run of input samples into one 16 kHz sample.
export function downsample(input: Float32Array, rate: number): Float32Array {
  if (!Number.isFinite(rate) || rate <= 0) return new Float32Array(0)
  if (rate === PORTABLE_SAMPLE_RATE) return input.slice()
  const ratio = rate / PORTABLE_SAMPLE_RATE
  const length = Math.floor(input.length / ratio)
  const output = new Float32Array(length)
  for (let index = 0; index < length; index++) {
    const start = Math.floor(index * ratio)
    const end = Math.min(input.length, Math.floor((index + 1) * ratio))
    let sum = 0
    for (let at = start; at < end; at++) sum += input[at]!
    output[index] = end > start ? sum / (end - start) : 0
  }
  return output
}

export function rms(frame: Float32Array): number {
  if (!frame.length) return 0
  let sum = 0
  for (let index = 0; index < frame.length; index++) sum += frame[index]! ** 2
  return Math.sqrt(sum / frame.length)
}

export type SegmenterOptions = {
  silenceMs?: number
  maxMs?: number
  minSpeechMs?: number
  prerollMs?: number
  floor?: number
}

export type SegmenterEvent =
  | { kind: 'speech' }
  | { kind: 'phrase'; samples: Float32Array; speechMs: number }

// Finds where speech starts and stops in 16 kHz frames by loudness against a
// slowly learned room noise level. A phrase ends after a stretch of quiet or
// at the length limit; a short click or cough is dropped.
export class SpeechSegmenter {
  private readonly silenceSamples: number
  private readonly maxSamples: number
  private readonly minSpeechSamples: number
  private readonly prerollSamples: number
  private readonly minimumLevel: number
  private noise = 0.004
  private chunks: Float32Array[] = []
  private size = 0
  private preroll: Float32Array[] = []
  private prerollSize = 0
  private speaking = false
  private loudRun = 0
  private quietRun = 0
  private speechSamples = 0

  constructor(options: SegmenterOptions = {}) {
    const samples = (ms: number) =>
      Math.round((ms / 1000) * PORTABLE_SAMPLE_RATE)
    this.silenceSamples = samples(options.silenceMs ?? 900)
    this.maxSamples = samples(options.maxMs ?? 20_000)
    this.minSpeechSamples = samples(options.minSpeechMs ?? 250)
    this.prerollSamples = samples(options.prerollMs ?? 300)
    this.minimumLevel = options.floor ?? 0.012
  }

  get active() {
    return this.speaking
  }

  threshold() {
    return Math.max(this.minimumLevel, this.noise * 3)
  }

  feed(frame: Float32Array): SegmenterEvent[] {
    const events: SegmenterEvent[] = []
    if (!frame.length) return events
    const level = rms(frame)
    const loud = level > this.threshold()
    if (!this.speaking) {
      if (!loud) this.noise = this.noise * 0.95 + level * 0.05
      this.loudRun = loud ? this.loudRun + frame.length : 0
      this.preroll.push(frame)
      this.prerollSize += frame.length
      while (
        this.preroll.length > 1 &&
        this.prerollSize - this.preroll[0]!.length >= this.prerollSamples
      )
        this.prerollSize -= this.preroll.shift()!.length
      if (this.loudRun >= Math.min(this.minSpeechSamples, 1600)) {
        this.speaking = true
        this.chunks = this.preroll
        this.size = this.prerollSize
        this.preroll = []
        this.prerollSize = 0
        this.quietRun = 0
        this.speechSamples = this.loudRun
        events.push({ kind: 'speech' })
      }
      return events
    }
    this.chunks.push(frame)
    this.size += frame.length
    if (loud) {
      this.quietRun = 0
      this.speechSamples += frame.length
    } else this.quietRun += frame.length
    if (this.quietRun >= this.silenceSamples || this.size >= this.maxSamples) {
      const phrase = this.flush()
      if (phrase) events.push(phrase)
    }
    return events
  }

  // Ends the phrase now (a tap on Send), keeping what was said so far.
  flush(): SegmenterEvent | null {
    if (!this.speaking) {
      this.reset()
      return null
    }
    const samples = new Float32Array(this.size)
    let offset = 0
    for (const chunk of this.chunks) {
      samples.set(chunk, offset)
      offset += chunk.length
    }
    const speechMs = Math.round(
      (this.speechSamples / PORTABLE_SAMPLE_RATE) * 1000,
    )
    const enough = this.speechSamples >= this.minSpeechSamples
    this.reset()
    return enough ? { kind: 'phrase', samples, speechMs } : null
  }

  reset() {
    this.chunks = []
    this.size = 0
    this.preroll = []
    this.prerollSize = 0
    this.speaking = false
    this.loudRun = 0
    this.quietRun = 0
    this.speechSamples = 0
  }
}

const NOISE_ONLY = /^[\s.,!?…-]*$/
const TAGGED = /\[[^\]]*\]|\([^)]*\)|\*[^*]*\*|♪+/g
const PHANTOMS = new Set([
  'you',
  'thanks for watching',
  'thank you for watching',
  'please subscribe',
  'subtitles by the amara.org community',
])

// Whisper marks silence and music with tags and, on near silence, invents a
// few stock lines. Those are dropped; real words are returned trimmed.
export function cleanTranscript(text: unknown, speechMs = Infinity): string {
  if (typeof text !== 'string') return ''
  const cleaned = text
    .replace(TAGGED, ' ')
    // eslint-disable-next-line no-control-regex
    .replace(/[\u0000-\u001f\u007f]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
  if (NOISE_ONLY.test(cleaned)) return ''
  const bare = cleaned
    .toLowerCase()
    .replace(/[.,!?…]+$/g, '')
    .trim()
  if (PHANTOMS.has(bare) && speechMs < 1500) return ''
  return cleaned.slice(0, 2000)
}
