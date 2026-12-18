/**
 * Prom of Doom's original school, patrol and finale score.
 *
 * Pure campaign-state cues stay separate from browser-only WebAudio playback.
 * Every instrument is synthesized locally, with no licensed audio or network.
 */
import {
  ChordLoopSound,
  REST,
  type AudioMix,
  type ChordLoopTheme,
} from '../moodScoreSound'
import type { AcademyRun } from './rules'

export type PromMood =
  'title' | 'campus' | 'discovery' | 'patrol' | 'crisis' | 'finale' | 'ending'

export type PromCue =
  | 'choice'
  | 'new-term'
  | 'school-bell'
  | 'dispatch'
  | 'investigate'
  | 'recruit'
  | 'injury'
  | 'success'
  | 'setback'
  | 'villain'
  | 'finale'
  | 'ending'

export type PromMix = AudioMix

export const PROM_MIX_KEY = 'kr-prom-of-doom:audio-v1'
export const DEFAULT_PROM_MIX: Readonly<PromMix> = {
  master: 0.7,
  music: 0.5,
  effects: 0.7,
  muted: false,
}

export type PromAudioFrame = {
  seed: number | null
  phase: AcademyRun['phase'] | 'title'
  day: number
  danger: number
  influence: number
  contacts: number
  injuries: number
  reports: number
  failedReports: number
  clues: number
  revelations: number
  villain: string | null
  ending: string | null
  scene: string
  lastLog: string
}

export function promAudioFrame(run: AcademyRun | null): PromAudioFrame {
  return {
    seed: run?.seed ?? null,
    phase: run?.phase ?? 'title',
    day: run?.day ?? 0,
    danger: run?.danger ?? 0,
    influence: run?.influence ?? 0,
    contacts: run?.contacts?.length ?? 0,
    injuries: Object.values(run?.injuries ?? {}).filter((n) => (n ?? 0) > 0)
      .length,
    reports: run?.reports.length ?? 0,
    failedReports:
      run?.reports.filter((report) => report.grade === 'failed').length ?? 0,
    clues:
      (run?.missionClues?.length ?? 0) + (run?.districtSecrets?.length ?? 0),
    revelations: run?.plotEvidence?.length ?? 0,
    villain: run?.mastermind ?? null,
    ending: run?.ending ?? null,
    scene: run?.scene ?? '',
    lastLog: run?.log.at(-1) ?? '',
  }
}

export function promMoodFor(frame: PromAudioFrame): PromMood {
  if (frame.phase === 'title') return 'title'
  if (frame.phase === 'ending') return 'ending'
  if (frame.phase === 'finale') return 'finale'
  if (frame.danger >= 12) return 'crisis'
  if (frame.phase === 'dispatch') return 'patrol'
  if (frame.phase === 'debrief') return 'discovery'
  return 'campus'
}

export function promCuesFor(
  previous: PromAudioFrame,
  current: PromAudioFrame,
): PromCue[] {
  if (current.seed !== previous.seed)
    return current.seed === null ? [] : ['new-term']
  if (current.phase === 'ending' && previous.phase !== 'ending')
    return ['ending']
  if (current.phase === 'finale' && previous.phase !== 'finale')
    return ['finale']
  const cues: PromCue[] = []
  if (current.villain && current.villain !== previous.villain)
    cues.push('villain')
  if (current.day > previous.day) cues.push('school-bell')
  if (current.contacts > previous.contacts) cues.push('recruit')
  if (current.injuries > previous.injuries) cues.push('injury')
  if (current.clues > previous.clues) cues.push('investigate')
  if (current.revelations > previous.revelations) cues.push('villain')
  if (current.reports > previous.reports) {
    cues.push(
      current.failedReports > previous.failedReports ? 'setback' : 'success',
    )
  } else if (current.phase === 'dispatch' && previous.phase !== 'dispatch') {
    cues.push('dispatch')
  }
  if (
    !cues.length &&
    (current.lastLog !== previous.lastLog || current.scene !== previous.scene)
  )
    cues.push('choice')
  return cues.slice(0, 3)
}

export type PromTheme = ChordLoopTheme

// Four bars per theme; distinct original lead motifs for the lived-in academy,
// uneasy secrets, street patrols and the increasingly dire prom-night score.
export const PROM_THEMES: Record<PromMood, PromTheme> = {
  title: {
    bpm: 98,
    chords: [
      [60, 64, 67],
      [57, 60, 64],
      [53, 57, 60],
      [55, 59, 62],
    ],
    lead: [
      79,
      REST,
      76,
      72,
      REST,
      74,
      76,
      REST,
      81,
      REST,
      79,
      76,
      74,
      REST,
      72,
      REST,
    ],
    energy: 0.66,
  },
  campus: {
    bpm: 110,
    chords: [
      [65, 69, 72],
      [60, 64, 67],
      [62, 65, 69],
      [67, 71, 74],
    ],
    lead: [
      77,
      REST,
      81,
      REST,
      79,
      77,
      REST,
      74,
      76,
      REST,
      72,
      74,
      REST,
      76,
      79,
      REST,
    ],
    energy: 0.56,
  },
  discovery: {
    bpm: 84,
    chords: [
      [57, 60, 64],
      [53, 56, 60],
      [50, 53, 57],
      [52, 55, 59],
    ],
    lead: [
      72,
      REST,
      REST,
      76,
      REST,
      75,
      REST,
      72,
      69,
      REST,
      72,
      REST,
      74,
      REST,
      68,
      REST,
    ],
    energy: 0.43,
  },
  patrol: {
    bpm: 134,
    chords: [
      [50, 53, 57],
      [55, 58, 62],
      [53, 57, 60],
      [48, 52, 55],
    ],
    lead: [
      74,
      REST,
      77,
      81,
      REST,
      77,
      74,
      REST,
      72,
      74,
      77,
      REST,
      79,
      77,
      REST,
      74,
    ],
    energy: 0.86,
  },
  crisis: {
    bpm: 150,
    chords: [
      [48, 51, 55],
      [47, 50, 54],
      [45, 48, 52],
      [43, 47, 50],
    ],
    lead: [
      84,
      83,
      REST,
      79,
      78,
      REST,
      75,
      72,
      REST,
      73,
      75,
      78,
      79,
      REST,
      83,
      REST,
    ],
    energy: 0.98,
  },
  finale: {
    bpm: 120,
    chords: [
      [53, 57, 60],
      [58, 62, 65],
      [55, 59, 62],
      [60, 64, 67],
    ],
    lead: [
      77,
      REST,
      81,
      REST,
      84,
      81,
      79,
      REST,
      86,
      REST,
      84,
      81,
      79,
      77,
      74,
      REST,
    ],
    energy: 0.91,
  },
  ending: {
    bpm: 70,
    chords: [
      [60, 64, 67],
      [56, 60, 63],
      [53, 57, 60],
      [60, 65, 69],
    ],
    lead: [
      72,
      REST,
      REST,
      76,
      REST,
      79,
      REST,
      REST,
      77,
      REST,
      76,
      REST,
      72,
      REST,
      69,
      REST,
    ],
    energy: 0.33,
  },
}

export const PROM_CUE_NOTES: Record<PromCue, readonly number[]> = {
  choice: [72, 76],
  'new-term': [60, 67, 72, 79],
  'school-bell': [74, 81, 74],
  dispatch: [50, 57, 62],
  investigate: [69, 73, 76, 81],
  recruit: [72, 76, 79],
  injury: [62, 57, 53],
  success: [67, 74, 79, 83],
  setback: [69, 65, 60, 55],
  villain: [60, 59, 55, 51],
  finale: [65, 72, 77, 84],
  ending: [72, 76, 79, 84],
}

export const createPromSound = () =>
  new ChordLoopSound<PromMood, PromCue>({
    themes: PROM_THEMES,
    cueNotes: PROM_CUE_NOTES,
    defaults: DEFAULT_PROM_MIX,
    initialMood: 'title',
    voicing: {
      pad: { wave: 'sine', steps: 14, level: 0.014 },
      bass: { wave: 'triangle', steps: 2.5, level: 0.075 },
      lead: { wave: 'sine', steps: 1.5, level: 0.045 },
      kick: { notes: [40, 47], wave: 'square', level: 0.025 },
      cue: {
        wave: 'triangle',
        gap: 0.2,
        spacing: 0.065,
        length: 0.14,
        level: 0.06,
      },
    },
  })
