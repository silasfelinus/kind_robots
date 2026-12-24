// Plays the workshop's instruments. Every note is one whole recording, moved
// by two half steps at most, with nothing between it and the ear but a
// closing filter, a fade and a little room.
import type { Settings, WorkshopSound } from './workshop'
import { KIT_CLICK, KIT_RATE, toneHertz } from './workshop'

export const KIT_PLACE = '/holodeck/sets/squish-workshop'
type Loaded = { buffer: AudioBuffer; late: number }
export type Line = readonly (readonly [note: number, at: number])[]

/** Middle C is 60. Each line is notes against beats. */
export const LINES: readonly {
  id: string
  label: string
  beat: number
  line: Line
}[] = [
  {
    id: 'scale',
    label: 'Every note, C to C',
    beat: 0.3,
    line: Array.from({ length: 13 }, (_, i) => [i, i] as const),
  },
  {
    id: 'lullaby',
    label: 'A lullaby',
    beat: 0.42,
    line: [
      [4, 0],
      [4, 1],
      [7, 2],
      [4, 5],
      [4, 6],
      [7, 7],
      [4, 9.5],
      [7, 10],
      [12, 11],
      [11, 13],
      [9, 14],
      [9, 15],
      [7, 16],
    ],
  },
  {
    id: 'waltz',
    label: 'A waltz',
    beat: 0.4,
    line: [
      [0, 0],
      [7, 1],
      [12, 1],
      [7, 2],
      [12, 2],
      [-5, 3],
      [5, 4],
      [11, 4],
      [5, 5],
      [11, 5],
      [0, 6],
      [4, 7],
      [7, 7],
      [4, 8],
      [7, 8],
      [0, 9],
    ],
  },
  {
    id: 'chord',
    label: 'A chord',
    beat: 0.5,
    line: [
      [0, 0],
      [4, 0],
      [7, 0],
      [12, 0],
    ],
  },
]

export class Player {
  private ctx: AudioContext | null = null
  private out!: AudioNode
  private wet!: AudioNode
  private readonly kept = new Map<string, Promise<Loaded>>()
  private readonly going = new Set<{ stop: () => void }>()

  /** Browsers only let sound start from a press, so every press comes through here. */
  wake(): AudioContext {
    if (!this.ctx) {
      // Without this an iPhone with its ringer off plays nothing.
      const session = (
        navigator as Navigator & { audioSession?: { type: string } }
      ).audioSession
      if (session) session.type = 'playback'
      const ctx = new AudioContext()
      const guard = ctx.createDynamicsCompressor()
      guard.threshold.value = -8
      guard.knee.value = 8
      guard.ratio.value = 8
      guard.attack.value = 0.004
      guard.release.value = 0.2
      const trim = ctx.createGain()
      trim.gain.value = 0.56
      guard.connect(trim).connect(ctx.destination)
      const room = ctx.createConvolver()
      room.normalize = true
      room.buffer = this.ward(ctx)
      room.connect(guard)
      this.out = guard
      this.wet = room
      this.ctx = ctx
    }
    if (this.ctx.state !== 'running') void this.ctx.resume()
    return this.ctx
  }

  /** A tiled room, dark and short. */
  private ward(ctx: AudioContext): AudioBuffer {
    const n = Math.round(ctx.sampleRate * 1.1)
    const buffer = ctx.createBuffer(2, n, ctx.sampleRate)
    for (let side = 0; side < 2; side++) {
      const x = buffer.getChannelData(side)
      let held = 0
      for (let i = 0; i < n; i++) {
        const t = i / n
        held += (Math.random() * 2 - 1 - held) * (0.35 - 0.25 * t)
        x[i] = held * Math.exp(-6 * t) * Math.min(1, i / 400)
      }
    }
    return buffer
  }

  load(sound: WorkshopSound): Promise<Loaded> {
    const there = this.kept.get(sound.id)
    if (there) return there
    const ctx = this.wake()
    const coming = (async () => {
      const response = await fetch(
        `${KIT_PLACE}/${sound.file}?v=${sound.sha256.slice(0, 8)}`,
        { credentials: 'omit' },
      )
      if (!response.ok) throw new Error('The recording did not arrive.')
      const buffer = await ctx.decodeAudioData(await response.arrayBuffer())
      // Decoders add a little silence of their own, so there is a click to look for.
      const x = buffer.getChannelData(0)
      const near = Math.min(x.length, Math.round(buffer.sampleRate * 0.098))
      let top = 0
      for (let i = 1; i < near; i++)
        if (Math.abs(x[i] ?? 0) > Math.abs(x[top] ?? 0)) top = i
      const loud = Math.abs(x[top] ?? 0) > 0.3
      return { buffer, late: loud ? top / buffer.sampleRate - KIT_CLICK : 0 }
    })()
    this.kept.set(sound.id, coming)
    coming.catch(() => this.kept.delete(sound.id))
    // A phone need not remember more than it can hear.
    if (this.kept.size > 8)
      for (const id of this.kept.keys())
        if (id !== sound.id) {
          this.kept.delete(id)
          break
        }
    return coming
  }

  /** One note, now or in a while. */
  note(
    sound: WorkshopSound,
    { buffer, late }: Loaded,
    note: number,
    set: Settings,
    after = 0,
  ) {
    const ctx = this.wake()
    const want = note + set.pitch
    const key = sound.keys.reduce((a, b) =>
      Math.abs((b[0] ?? 0) - want) < Math.abs((a[0] ?? 0) - want) ? b : a,
    )
    const [zone = 60, at = 0, long = 0] = key
    const speed = 2 ** ((want - zone) / 12)
    const seconds = long / KIT_RATE / speed
    const when = ctx.currentTime + after + 0.01
    const fade = Math.min(0.25, seconds * 0.3)
    const lasts = Math.max(0.09, seconds * set.length)
    const swell = 0.004 + set.attack * Math.min(0.6, lasts * 0.6)
    const src = ctx.createBufferSource()
    src.buffer = buffer
    src.playbackRate.value = speed
    const parts = ctx.createChannelSplitter(2)
    const body = ctx.createGain()
    const flesh = ctx.createGain()
    // In the middle both are as they were mixed; at the ends one of them is gone.
    body.gain.value = sound.flesh ? Math.min(1, 2 - 2 * set.squish) : 1
    flesh.gain.value = Math.min(1, 2 * set.squish) * (1 + set.squish * 0.6)
    const close = ctx.createBiquadFilter()
    close.type = 'lowpass'
    close.Q.value = 0.5
    close.frequency.value = Math.min(ctx.sampleRate * 0.45, toneHertz(set.tone))
    const shape = ctx.createGain()
    shape.gain.setValueAtTime(0, when)
    shape.gain.linearRampToValueAtTime(0.8, when + swell)
    shape.gain.setValueAtTime(0.8, when + Math.max(swell, lasts - fade))
    shape.gain.linearRampToValueAtTime(0, when + Math.max(swell, lasts) + 0.02)
    const send = ctx.createGain()
    send.gain.value = set.room * set.room * 1.6
    src.connect(parts)
    parts.connect(body, 0)
    parts.connect(flesh, 1)
    body.connect(close)
    flesh.connect(close)
    close.connect(shape)
    shape.connect(this.out)
    shape.connect(send).connect(this.wet)
    let shake: OscillatorNode | null = null
    if (set.wobble > 0) {
      shake = ctx.createOscillator()
      shake.frequency.value = 3 + 2.2 * set.wobble
      const deep = ctx.createGain()
      deep.gain.setValueAtTime(0, when)
      deep.gain.linearRampToValueAtTime(
        speed * (2 ** ((set.wobble * 90) / 1200) - 1),
        when + 0.35,
      )
      shake.connect(deep).connect(src.playbackRate)
      shake.start(when)
    }
    src.start(when, Math.max(0, at / KIT_RATE + late), long / KIT_RATE)
    const end = when + lasts + 0.05
    src.stop(end)
    shake?.stop(end)
    const one = {
      stop: () => {
        const now = ctx.currentTime
        shape.gain.cancelScheduledValues(now)
        shape.gain.setTargetAtTime(0, now, 0.03)
        src.stop(Math.max(now, when) + 0.2)
      },
    }
    this.going.add(one)
    src.onended = () => {
      this.going.delete(one)
      shape.disconnect()
    }
  }

  /** Everything falls quiet, without a click. */
  hush() {
    for (const one of this.going) one.stop()
    this.going.clear()
  }

  close() {
    this.hush()
    this.kept.clear()
    void this.ctx?.close()
    this.ctx = null
  }
}
