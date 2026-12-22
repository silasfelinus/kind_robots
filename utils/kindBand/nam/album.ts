// The record of the evening: the six pieces as an album, with Herman's own
// part played where he meant to play it.
import { MOVEMENTS } from '../hero/nam/night'
import type { NightOrchestra, Performance } from '../hero/nam/recordings'
import type { NamSynth } from '../hero/nam/sound'
import { beatTime } from '../hero/tempo'

export type AlbumView = {
  track: number
  state: 'stopped' | 'fetching' | 'playing' | 'held' | 'missing'
  time: number
  length: number
}

const AHEAD = 0.3
const ROLL_STEP = 0.09

/** Every ting on a track, in seconds from its first beat, rolls and all. */
export function tings(track: number): { time: number; lane: number }[] {
  const { song } = MOVEMENTS[track]!
  return song.strikes
    .flatMap(({ beat, lane, length }) => {
      const from = beatTime(song.tempo, beat)
      const to = beatTime(song.tempo, beat + length)
      const count = length
        ? Math.max(1, Math.floor((to - from) / ROLL_STEP))
        : 1
      return Array.from({ length: count }, (_, i) => ({
        time: from + i * ROLL_STEP,
        lane,
      }))
    })
    .sort((a, b) => a.time - b.time)
}

export class Album {
  readonly view: AlbumView = {
    track: 0,
    state: 'stopped',
    time: 0,
    length: 0,
  }
  private readonly synth: NamSynth
  private readonly orchestra: NightOrchestra
  private source: AudioBufferSourceNode | null = null
  private record: Performance | null = null
  private startedAt = 0
  private part: { time: number; lane: number }[] = []
  private asked = 0

  constructor(synth: NamSynth, orchestra: NightOrchestra) {
    this.synth = synth
    this.orchestra = orchestra
  }

  /** Puts a track on from the top. */
  async play(track: number) {
    this.lift()
    const { id } = MOVEMENTS[track]!
    const asked = ++this.asked
    this.record = null
    Object.assign(this.view, { track, state: 'fetching', time: 0, length: 0 })
    const after = MOVEMENTS[track + 1]?.id
    this.orchestra.keep(after ? [id, after] : [id])
    const record = await this.orchestra.prepare(id)
    if (asked !== this.asked) return
    if (!record) {
      this.view.state = 'missing'
      return
    }
    this.record = record
    this.view.length = record.buffer.duration - this.head
    this.from(0)
    if (after) void this.orchestra.prepare(after)
  }
  /** The file opens with a tick and a breath of nothing, which nobody needs to hear. */
  private get head() {
    return this.record ? this.record.zero - this.record.leadIn : 0
  }
  private from(time: number) {
    this.lift()
    const { record, synth, view } = this
    if (!record) return
    const { context } = synth
    const source = context.createBufferSource()
    source.buffer = record.buffer
    source.connect(synth.recordingInput)
    source.start(0, this.head + time)
    this.source = source
    this.startedAt = context.currentTime - time
    this.part = tings(view.track)
      .map((ting) => ({ ...ting, time: ting.time + record.leadIn }))
      .filter((ting) => ting.time >= time)
    view.time = time
    view.state = 'playing'
  }
  private lift() {
    if (!this.source) return
    this.source.stop()
    this.source.disconnect()
    this.source = null
  }

  toggle() {
    const { view } = this
    if (view.state === 'playing') {
      this.lift()
      view.state = 'held'
    } else if (view.state === 'held') this.from(view.time)
    else if (view.state !== 'fetching') void this.play(view.track)
  }
  skip(by: number) {
    const last = MOVEMENTS.length - 1
    void this.play(Math.min(last, Math.max(0, this.view.track + by)))
  }
  seek(by: number) {
    const { view } = this
    if (!this.record) return
    const time = Math.min(view.length - 0.5, Math.max(0, view.time + by))
    if (view.state === 'playing') this.from(time)
    else view.time = time
  }
  stop() {
    this.asked++
    this.lift()
    this.view.state = 'stopped'
    this.view.time = 0
  }

  /** Call every frame. */
  tick() {
    const { view, synth } = this
    if (view.state !== 'playing') return
    const now = synth.context.currentTime
    view.time = now - this.startedAt
    while (this.part.length && this.part[0]!.time < view.time + AHEAD) {
      const { time, lane } = this.part.shift()!
      // A page that was out of sight does not play all it missed at once.
      if (time < view.time - 0.1) continue
      synth.strike('triangle', lane, 0.85, Math.max(now, this.startedAt + time))
    }
    if (view.time < view.length) return
    if (view.track < MOVEMENTS.length - 1) this.skip(1)
    else this.stop()
  }
}
