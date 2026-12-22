// The orchestra on record. Every act has a recording made from the same notes
// its chart is cut from, so the two cannot drift apart. The files are fetched
// in playing order and kept packed; only the act being played and the one after
// it are ever unpacked, because a phone and a headset have to hold them. An
// act whose recording is not ready the moment it begins is played by synth.ts.
import type { HeroSong } from '../songs'
import { beatTime } from '../tempo'
import { NAM_RECORDINGS } from './recorded'

export { NAM_RECORDINGS }

export type NamRecording = {
  /** The movement it belongs to. */
  id: string
  file: string
  bytes: number
  /** Seconds from the tick at the head of the file to the first beat. */
  zero: number
  /** Seconds of music before the first beat. */
  leadIn: number
  /** The notes it was played from; other notes make it the wrong recording. */
  score: string
}

/** Where they come from, for the programme and for anyone who asks. */
export const RECORDING_CREDITS = {
  performance:
    'Arranged and performed for Kind Robots from recorded orchestral instruments.',
  sources: [
    {
      what: 'Orchestra',
      by: 'Sam Gossner and Simon Dalzell, Versilian Studios Chamber Orchestra 2',
      license: 'CC0 1.0',
      url: 'https://github.com/sgossner/VSCO-2-CE',
    },
    {
      what: 'Choir',
      by: 'Frank Wen and Michael Cowgill, Fluid R3 Mono',
      license: 'MIT',
      url: 'https://github.com/musescore/MuseScore/tree/v3.6.2/share/sound',
    },
    {
      what: 'Cannon',
      by: 'Kind Robots',
      license: 'original',
      url: '',
    },
  ],
} as const

/** A short name for exactly these notes at exactly these moments. */
export function scoreOf(song: HeroSong): string {
  let a = 0x811c9dc5
  let b = 0x1b873593
  const eat = (value: number) => {
    const n = Math.round(value * 1000) | 0
    a = Math.imul(a ^ n, 0x01000193)
    b = Math.imul(b ^ (n + 0x9e37), 0x85ebca6b)
    b ^= b >>> 13
  }
  for (const event of song.events) {
    eat(beatTime(song.tempo, event.beat))
    eat(event.midi)
    eat(event.length)
    eat(event.velocity)
    for (let i = 0; i < event.voice.length; i++) eat(event.voice.charCodeAt(i))
  }
  eat(beatTime(song.tempo, song.beats))
  const hex = (n: number) => (n >>> 0).toString(16).padStart(8, '0')
  return hex(a) + hex(b)
}

/** The tick sits this far into the file, and nothing else is near it. */
const TICK_AT = 0.1
const TICK_WITHIN = 0.3

/**
 * Where the tick landed. Decoders add up to a twentieth of a second of silence
 * to the head of a packed file, or take it off, and a chart cannot shrug at that.
 */
export function findTick(samples: Float32Array, rate: number): number {
  const until = Math.min(samples.length, Math.round(rate * TICK_WITHIN))
  let best = -1
  let peak = 0.05
  for (let i = 0; i < until; i++) {
    const size = Math.abs(samples[i]!)
    if (size > peak) {
      peak = size
      best = i
    }
  }
  return best < 0 ? TICK_AT : best / rate
}

export type Performance = {
  buffer: AudioBuffer
  /** Seconds into the buffer at which the first beat falls. */
  zero: number
  leadIn: number
}

export type SoundFetcher = (file: string) => Promise<ArrayBuffer>

export class NightOrchestra {
  private readonly context: BaseAudioContext
  private readonly load: SoundFetcher
  private readonly recordings: readonly NamRecording[]
  private readonly packed = new Map<string, Promise<ArrayBuffer | null>>()
  private readonly open = new Map<string, Promise<Performance | null>>()
  private readonly ready = new Map<string, Performance>()
  private readonly arrived = new Set<string>()

  constructor(
    context: BaseAudioContext,
    load: SoundFetcher,
    recordings = NAM_RECORDINGS,
  ) {
    this.context = context
    this.load = load
    this.recordings = recordings
  }

  private find(id: string) {
    return this.recordings.find((recording) => recording.id === id)
  }
  has(id: string) {
    return !!this.find(id)
  }
  /** How much of the evening is on this device, 0 to 1. */
  get progress(): number {
    let all = 0
    let here = 0
    for (const { id, bytes } of this.recordings) {
      all += bytes
      if (this.arrived.has(id)) here += bytes
    }
    return all ? here / all : 1
  }

  private fetch(id: string): Promise<ArrayBuffer | null> {
    let file = this.packed.get(id)
    if (!file) {
      const recording = this.find(id)
      file = recording
        ? this.load(recording.file).then(
            (bytes) => {
              this.arrived.add(id)
              return bytes
            },
            () => {
              // Asked for again the next time somebody wants it.
              this.packed.delete(id)
              return null
            },
          )
        : Promise.resolve(null)
      this.packed.set(id, file)
    }
    return file
  }
  /** Brings the files in one at a time, in the order they will be played. */
  async gather(ids: readonly string[]): Promise<void> {
    for (const id of ids) await this.fetch(id)
  }

  /** Unpacks one recording, ready to play. Null when there is none to be had. */
  prepare(id: string): Promise<Performance | null> {
    let opening = this.open.get(id)
    if (!opening) {
      opening = this.unpack(id).catch(() => null)
      this.open.set(id, opening)
      void opening.then((performance) => {
        if (this.open.get(id) !== opening) return
        if (performance) this.ready.set(id, performance)
        else this.open.delete(id)
      })
    }
    return opening
  }
  private async unpack(id: string): Promise<Performance | null> {
    const bytes = await this.fetch(id)
    if (!bytes) return null
    // Decoding empties the buffer it is handed, so it gets a copy.
    const buffer = await this.context.decodeAudioData(bytes.slice(0))
    const { zero, leadIn } = this.find(id)!
    const tick = findTick(buffer.getChannelData(0), buffer.sampleRate)
    return { buffer, zero: tick + zero, leadIn }
  }
  /** The recording for this song if it is ready this moment. */
  take(id: string, song: HeroSong): Performance | null {
    const recording = this.find(id)
    if (!recording || recording.score !== scoreOf(song)) return null
    return this.ready.get(id) ?? null
  }
  /** Puts back every unpacked recording but these. */
  keep(ids: readonly string[]) {
    for (const id of [...this.open.keys()])
      if (!ids.includes(id)) {
        this.open.delete(id)
        this.ready.delete(id)
      }
  }
}

const CUPBOARD = 'kind-band-soundtrack'
/** Every take has its own name, so a file that is kept never goes stale. */
const takeOf = (name: string) => /([a-z]+)-[0-9a-f]{8}\.mp3$/.exec(name)?.[1]

/**
 * Fetches recordings from the first of these places that has them and keeps
 * them on the device, so a second evening needs no download.
 */
export function soundFrom(places: readonly string[]): SoundFetcher {
  return async (file) => {
    const cupboard =
      typeof caches === 'undefined'
        ? null
        : await caches.open(CUPBOARD).catch(() => null)
    const key = `/${CUPBOARD}/${file}`
    const kept = await cupboard?.match(key).catch(() => undefined)
    if (kept) return kept.arrayBuffer()
    for (const place of places) {
      const answer = await fetch(place + file).catch(() => null)
      const type = answer?.headers.get('content-type') ?? ''
      if (!answer?.ok || !type.startsWith('audio/')) continue
      const bytes = await answer.arrayBuffer()
      if (cupboard)
        try {
          for (const old of await cupboard.keys())
            if (takeOf(old.url) === takeOf(file)) await cupboard.delete(old)
          await cupboard.put(key, new Response(bytes.slice(0)))
        } catch {
          // No room to keep it: it is fetched again another evening.
        }
      return bytes
    }
    throw new Error(`No recording: ${file}`)
  }
}
