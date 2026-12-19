import type { Viseme, VisemeCue } from './serendipityViseme'

export const VISEME_WINDOW_MS = 20
export const VISEME_MIN_CUE_MS = 40
export const DEVICE_MS_PER_CHARACTER = 65
const MAX_DURATION_MS = 120_000

const OPENNESS: Record<Viseme, number> = {
  rest: 0,
  closed: 0,
  teeth: 0.25,
  tongue: 0.35,
  narrow: 0.4,
  round: 0.55,
  wide: 0.6,
  open: 1,
}

export function mouthOpenness(pose: Viseme): number {
  return OPENNESS[pose] ?? 0
}

function mergeRuns(cues: readonly VisemeCue[]): VisemeCue[] {
  const merged: VisemeCue[] = []
  for (const cue of cues) {
    if (cue.endMs <= cue.startMs) continue
    const previous = merged.at(-1)
    if (previous?.pose === cue.pose && previous.endMs === cue.startMs)
      previous.endMs = cue.endMs
    else merged.push({ ...cue })
  }
  return merged
}

function coalesce(cues: readonly VisemeCue[]): VisemeCue[] {
  const absorbed: VisemeCue[] = []
  for (const cue of mergeRuns(cues)) {
    const previous = absorbed.at(-1)
    if (previous && cue.endMs - cue.startMs < VISEME_MIN_CUE_MS)
      previous.endMs = cue.endMs
    else absorbed.push(cue)
  }
  return mergeRuns(absorbed)
}

function classify(
  rms: number,
  crossings: number,
  frequency: number,
  silence: number,
  loud: number,
): Viseme {
  if (rms < silence) return 'rest'
  if (rms < silence * 2 && crossings < 0.12) return 'closed'
  if (crossings > 0.32) return 'teeth'
  if (crossings > 0.2) return 'tongue'
  if (rms < loud * 0.45) return 'narrow'
  if (frequency > 1300) return 'wide'
  if (frequency < 500) return 'round'
  return 'open'
}

export function visemesFromSamples(
  samples: Float32Array,
  sampleRate: number,
): VisemeCue[] {
  if (
    !Number.isFinite(sampleRate) ||
    sampleRate < 8000 ||
    sampleRate > 192_000 ||
    !samples.length
  )
    throw new Error('Invalid audio for viseme timing.')
  const durationMs = (samples.length / sampleRate) * 1000
  if (durationMs > MAX_DURATION_MS)
    throw new Error('Audio is too long for viseme timing.')
  const size = Math.max(1, Math.round((sampleRate * VISEME_WINDOW_MS) / 1000))
  const frames: { rms: number; crossings: number; frequency: number }[] = []
  for (let start = 0; start < samples.length; start += size) {
    const end = Math.min(samples.length, start + size)
    let energy = 0
    let changes = 0
    let crossings = 0
    for (let index = start; index < end; index++) {
      const value = samples[index]!
      energy += value * value
      if (index > start) {
        const previous = samples[index - 1]!
        changes += (value - previous) * (value - previous)
        if (value >= 0 !== previous >= 0) crossings++
      }
    }
    const count = end - start
    const rms = Math.sqrt(energy / count)
    frames.push({
      rms,
      crossings: count > 1 ? crossings / (count - 1) : 0,
      frequency:
        energy > 0
          ? (sampleRate / (2 * Math.PI)) * Math.sqrt(changes / energy)
          : 0,
    })
  }
  const loud = frames.reduce((peak, frame) => Math.max(peak, frame.rms), 0)
  const silence = Math.max(0.004, loud * 0.08)
  const cues = frames.map((frame, index) => ({
    pose: classify(frame.rms, frame.crossings, frame.frequency, silence, loud),
    startMs: index * VISEME_WINDOW_MS,
    endMs: Math.min(durationMs, (index + 1) * VISEME_WINDOW_MS),
  }))
  return coalesce(cues)
}

function letterPose(letter: string): Viseme | null {
  if ('mbp'.includes(letter)) return 'closed'
  if ('fv'.includes(letter)) return 'teeth'
  if ('tdnlszrjcxk'.includes(letter)) return 'tongue'
  if ('ei'.includes(letter)) return 'wide'
  if ('ah'.includes(letter)) return 'open'
  if ('ow'.includes(letter)) return 'round'
  if ('uqy'.includes(letter)) return 'narrow'
  if ('g'.includes(letter)) return 'open'
  return null
}

export function visemesFromText(
  text: string,
  startMs: number,
  msPerCharacter: number,
): VisemeCue[] {
  if (
    !Number.isFinite(startMs) ||
    startMs < 0 ||
    !Number.isFinite(msPerCharacter) ||
    msPerCharacter <= 0
  )
    throw new Error('Invalid speech timing.')
  const characters = Array.from(text.toLowerCase().slice(0, 4000))
  const cues: VisemeCue[] = []
  let cursor = startMs
  for (const character of characters) {
    const endMs = Math.min(MAX_DURATION_MS, cursor + msPerCharacter)
    if (endMs <= cursor) break
    let pose: Viseme = 'rest'
    if (/\p{L}/u.test(character))
      pose = letterPose(character) ?? cues.at(-1)?.pose ?? 'open'
    cues.push({ pose, startMs: cursor, endMs })
    cursor = endMs
  }
  return coalesce(cues)
}

export function reanchorDeviceTimeline(
  timeline: readonly VisemeCue[],
  text: string,
  charIndex: number,
  elapsedMs: number,
  msPerCharacter: number,
): VisemeCue[] {
  if (
    !Number.isInteger(charIndex) ||
    charIndex < 0 ||
    charIndex > text.length ||
    !Number.isFinite(elapsedMs) ||
    elapsedMs < 0
  )
    return [...timeline]
  const kept: VisemeCue[] = []
  for (const cue of timeline) {
    if (cue.startMs >= elapsedMs) break
    kept.push({ ...cue, endMs: Math.min(cue.endMs, elapsedMs) })
  }
  const lastEnd = kept.at(-1)?.endMs ?? 0
  if (lastEnd < elapsedMs)
    kept.push({ pose: 'rest', startMs: lastEnd, endMs: elapsedMs })
  const rest = visemesFromText(text.slice(charIndex), elapsedMs, msPerCharacter)
  return coalesce([...kept, ...rest])
}
