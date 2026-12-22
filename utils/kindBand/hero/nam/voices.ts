// The recorded voices of the night, by script line. A line whose file has not
// come has no recording, and whoever asked reads it out another way.
import type { SoundFetcher } from './recordings'
import { NAM_VOICES } from './voice-pack'

export { NAM_VOICES }

export type Speaker = 'sully' | 'herman' | 'announcer'
export type VoiceTake = { file: string; bytes: number; seconds: number }
export type VoicedLine = {
  /** The line's name in the script. */
  id: string
  who: Speaker
  /** More than one where a second night should not be the first one again. */
  takes: readonly VoiceTake[]
}

/** Every recording is unpacked to this many samples a second, one channel. */
export const VOICE_RATE = 24000
/** Over the orchestra, which steps back for them but does not stop. */
export const VOICE_LEVEL = 1.5
const AT_ONCE = 6

const LINES = new Map(NAM_VOICES.map((line) => [line.id, line]))
export const speakerOf = (id: string): Speaker => LINES.get(id)?.who ?? 'sully'

/** Sully keeps to one ear. The others are in Herman's head, or everywhere. */
export const speakerPan = (who: Speaker) => (who === 'sully' ? -0.35 : 0)

/** Which reading is heard on this visit: never the last one again. */
export const takeFor = ({ takes }: VoicedLine, visit: number) =>
  takes[Math.abs(visit) % takes.length]!

type Unpack = (bytes: ArrayBuffer) => Promise<Float32Array>
const unpackVoice: Unpack = async (bytes) => {
  const context = new OfflineAudioContext(1, 1, VOICE_RATE)
  return (await context.decodeAudioData(bytes)).getChannelData(0)
}

export class NightVoices {
  private readonly load: SoundFetcher
  private readonly unpack: Unpack
  private readonly here = new Map<
    string,
    { file: string; samples: Float32Array }
  >()
  private visit = 0
  private working: Promise<void> | null = null
  private closed = false

  constructor(load: SoundFetcher, unpack = unpackVoice) {
    this.load = load
    this.unpack = unpack
  }

  /**
   * Brings in every line for this visit, soonest heard first. Safe to call
   * again: what is here is kept, and what failed is asked for once more.
   */
  prepare(visit = this.visit): Promise<void> {
    const before = this.working
    if (before && visit === this.visit) return before
    this.visit = visit
    const work = Promise.resolve(before)
      .then(() => this.gather())
      .finally(() => {
        if (this.working === work) this.working = null
      })
    this.working = work
    return work
  }
  private async gather() {
    const queue = [...NAM_VOICES]
    const next = async () => {
      for (
        let line = queue.shift();
        line && !this.closed;
        line = queue.shift()
      ) {
        const { file } = takeFor(line, this.visit)
        if (this.here.get(line.id)?.file === file) continue
        try {
          const samples = await this.unpack(await this.load(file))
          if (!this.closed) this.here.set(line.id, { file, samples })
        } catch {
          // The caption is there for this, and the device's own voice.
        }
      }
    }
    await Promise.all(Array.from({ length: AT_ONCE }, next))
  }

  find(id: string): Float32Array | null {
    return this.here.get(id)?.samples ?? null
  }
  dispose() {
    this.closed = true
    this.here.clear()
  }
}
