import { ref } from 'vue'
import { defineStore } from 'pinia'
import {
  visemeAtAudioTime,
  type Viseme,
  type VisemeCue,
} from '@/utils/serendipityViseme'
import {
  visemesFromSamples,
  visemesFromText,
  reanchorDeviceTimeline,
  DEVICE_MS_PER_CHARACTER,
} from '@/utils/serendipityAudioVisemes'

export type MouthClock = 'webaudio' | 'device-estimate'
export type MouthFrame = {
  shownMs: number
  audioPositionMs: number
  mouthPositionMs: number
}
export type MouthTurn = {
  id: string
  mode: 'cold' | 'warm'
  clock: MouthClock
  firstAudioMs: number | null
  peakVramMiB: number
  frames: MouthFrame[]
}

const MAX_TURNS = 40
const MAX_FRAMES = 3600

type Segment = {
  timeline: VisemeCue[]
  position: () => number | null
}

export const useSerendipityMouthStore = defineStore('serendipityMouth', () => {
  const pose = ref<Viseme>('rest')
  const speaking = ref(false)
  const turns = ref<MouthTurn[]>([])
  let current: { turn: MouthTurn; started: number; segments: number } | null =
    null
  let segment: Segment | null = null
  let frame = 0
  let sequence = 0
  let pending: { mouthPositionMs: number } | null = null
  let device: {
    text: string
    rate: number
    started: number
    timeline: VisemeCue[]
  } | null = null

  function now() {
    return typeof performance === 'undefined' ? Date.now() : performance.now()
  }

  function stopLoop() {
    if (frame && typeof cancelAnimationFrame !== 'undefined')
      cancelAnimationFrame(frame)
    frame = 0
  }

  function record(shown: number, position: number) {
    const active = current
    if (!active || active.turn.firstAudioMs === null || active.segments !== 1)
      return
    const elapsed = shown - active.started
    const presented = pending
    pending = null
    const frames = active.turn.frames
    if (
      presented &&
      frames.length < MAX_FRAMES &&
      elapsed >= active.turn.firstAudioMs &&
      elapsed > (frames.at(-1)?.shownMs ?? -1)
    )
      frames.push({
        shownMs: elapsed,
        audioPositionMs: position,
        mouthPositionMs: presented.mouthPositionMs,
      })
    pending = { mouthPositionMs: position }
  }

  function tick(shown: number) {
    frame = 0
    if (!segment) return
    const position = segment.position()
    if (position === null || position < 0) {
      pose.value = 'rest'
      pending = null
    } else {
      pose.value = visemeAtAudioTime(segment.timeline, position, true)
      record(shown, position)
    }
    schedule()
  }

  function schedule() {
    if (frame || typeof requestAnimationFrame === 'undefined') return
    frame = requestAnimationFrame(tick)
  }

  function beginTurn(
    mode: 'cold' | 'warm',
    clock: MouthClock,
    requestedAt?: number,
  ) {
    endTurn()
    const turn: MouthTurn = {
      id: 'turn-' + Date.now().toString(36) + '-' + ++sequence,
      mode,
      clock,
      firstAudioMs: null,
      peakVramMiB: 0,
      frames: [],
    }
    const started = now()
    current = {
      turn,
      started:
        requestedAt !== undefined &&
        Number.isFinite(requestedAt) &&
        requestedAt <= started
          ? requestedAt
          : started,
      segments: 0,
    }
    speaking.value = true
  }

  function play(timeline: VisemeCue[], position: () => number | null) {
    segment = { timeline, position }
    pending = null
    if (current) current.segments++
    schedule()
  }

  function markAudible(delayMs = 0) {
    const active = current
    if (!active || active.turn.firstAudioMs !== null) return
    active.turn.firstAudioMs =
      Math.max(0, now() - active.started) + Math.max(0, delayMs)
  }

  function playSamples(
    samples: Float32Array,
    sampleRate: number,
    position: () => number | null,
  ) {
    let timeline: VisemeCue[]
    try {
      timeline = visemesFromSamples(samples, sampleRate)
    } catch {
      timeline = []
    }
    play(timeline, position)
  }

  function pause() {
    segment = null
    pending = null
    stopLoop()
    pose.value = 'rest'
  }

  function startDevice(text: string, rate: number) {
    const msPerCharacter =
      DEVICE_MS_PER_CHARACTER / (Number.isFinite(rate) && rate > 0 ? rate : 1)
    const active = {
      text,
      rate: msPerCharacter,
      started: now(),
      timeline: visemesFromText(text, 0, msPerCharacter),
    }
    device = active
    if (current) current.turn.clock = 'device-estimate'
    markAudible()
    play(active.timeline, () =>
      device === active ? now() - active.started : null,
    )
  }

  function deviceBoundary(charIndex: number) {
    const active = device
    if (!active || !segment) return
    active.timeline = reanchorDeviceTimeline(
      active.timeline,
      active.text,
      charIndex,
      now() - active.started,
      active.rate,
    )
    segment.timeline = active.timeline
  }

  function endTurn() {
    pause()
    device = null
    speaking.value = false
    const finished = current
    current = null
    if (!finished || finished.turn.frames.length < 2) return
    turns.value = [...turns.value, finished.turn].slice(-MAX_TURNS)
  }

  function interrupt() {
    endTurn()
  }

  function counts(clock: MouthClock) {
    const own = turns.value.filter((turn) => turn.clock === clock)
    return {
      cold: own.filter((turn) => turn.mode === 'cold').length,
      warm: own.filter((turn) => turn.mode === 'warm').length,
    }
  }

  function receipt(clock: MouthClock) {
    return {
      source: clock === 'webaudio' ? 'host' : 'synthetic',
      collector: 'kind-robots-serendipity-stage',
      clock,
      collectedAt: new Date().toISOString(),
      userAgent: typeof navigator === 'undefined' ? '' : navigator.userAgent,
      peakVramMeasured: false,
      turns: turns.value
        .filter((turn) => turn.clock === clock && turn.firstAudioMs !== null)
        .map((turn) => ({
          id: turn.id,
          mode: turn.mode,
          firstAudioMs: Math.round(turn.firstAudioMs! * 10) / 10,
          peakVramMiB: turn.peakVramMiB,
          frames: turn.frames.map((sample) => ({
            shownMs: Math.round(sample.shownMs * 10) / 10,
            audioPositionMs: Math.round(sample.audioPositionMs * 10) / 10,
            mouthPositionMs: Math.round(sample.mouthPositionMs * 10) / 10,
          })),
        })),
    }
  }

  async function copyReceipt(clock: MouthClock) {
    if (typeof navigator === 'undefined' || !navigator.clipboard) return false
    try {
      await navigator.clipboard.writeText(JSON.stringify(receipt(clock)))
      return true
    } catch {
      return false
    }
  }

  function clearReceipts() {
    turns.value = []
  }

  return {
    pose,
    speaking,
    turns,
    beginTurn,
    markAudible,
    playSamples,
    pause,
    startDevice,
    deviceBoundary,
    endTurn,
    interrupt,
    counts,
    receipt,
    copyReceipt,
    clearReceipts,
  }
})
