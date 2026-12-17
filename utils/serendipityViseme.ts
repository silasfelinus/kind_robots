export const VISEMES = [
  'rest',
  'closed',
  'teeth',
  'tongue',
  'wide',
  'open',
  'round',
  'narrow',
] as const

export type Viseme = (typeof VISEMES)[number]
export type PhonemeCue = { phoneme: string; startMs: number; endMs: number }
export type VisemeCue = { pose: Viseme; startMs: number; endMs: number }

const GROUPS: Record<Viseme, readonly string[]> = {
  rest: ['SIL', 'SP', 'SPN', 'PAU'],
  closed: ['P', 'B', 'M'],
  teeth: ['F', 'V', 'TH', 'DH'],
  tongue: ['T', 'D', 'N', 'L', 'S', 'Z', 'SH', 'ZH', 'CH', 'JH', 'R'],
  wide: ['IY', 'IH', 'EY', 'EH', 'AE', 'Y'],
  open: ['AA', 'AH', 'AW', 'AY', 'HH', 'K', 'G', 'NG'],
  round: ['AO', 'OW', 'OY', 'W'],
  narrow: ['UH', 'UW', 'ER'],
}

export function phonemePose(phoneme: string): Viseme {
  const normalized = phoneme.toUpperCase().replace(/[012]$/, '')
  for (const pose of VISEMES) {
    if (GROUPS[pose].includes(normalized)) return pose
  }
  return 'rest'
}

export function buildVisemeTimeline(
  phonemes: readonly PhonemeCue[],
  durationMs: number,
): VisemeCue[] {
  if (
    !Number.isFinite(durationMs) ||
    durationMs <= 0 ||
    durationMs > 120_000 ||
    phonemes.length > 6000
  )
    throw new Error('Invalid audio timing bounds.')
  const timeline: VisemeCue[] = []
  let cursor = 0
  const append = (pose: Viseme, startMs: number, endMs: number) => {
    if (startMs === endMs) return
    const previous = timeline.at(-1)
    if (previous?.pose === pose && previous.endMs === startMs)
      previous.endMs = endMs
    else timeline.push({ pose, startMs, endMs })
  }
  for (const cue of phonemes) {
    if (
      typeof cue.phoneme !== 'string' ||
      !Number.isFinite(cue.startMs) ||
      !Number.isFinite(cue.endMs) ||
      cue.startMs < cursor ||
      cue.endMs <= cue.startMs ||
      cue.endMs > durationMs
    )
      throw new Error('Invalid or overlapping phoneme timing.')
    append('rest', cursor, cue.startMs)
    append(phonemePose(cue.phoneme), cue.startMs, cue.endMs)
    cursor = cue.endMs
  }
  append('rest', cursor, durationMs)
  return timeline
}

export function visemeAtAudioTime(
  timeline: readonly VisemeCue[],
  audioPositionMs: number,
  playing: boolean,
): Viseme {
  if (!playing || !Number.isFinite(audioPositionMs) || audioPositionMs < 0)
    return 'rest'
  let low = 0
  let high = timeline.length - 1
  while (low <= high) {
    const middle = Math.floor((low + high) / 2)
    const cue = timeline[middle]!
    if (audioPositionMs < cue.startMs) high = middle - 1
    else if (audioPositionMs >= cue.endMs) low = middle + 1
    else return cue.pose
  }
  return 'rest'
}
