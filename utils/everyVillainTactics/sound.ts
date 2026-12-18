/**
 * Original Comet City tactical score and event-led sound design.
 *
 * Seven distinct four-bar synthesised themes with percussion and a melodic
 * counterline, plus short game-state cues. No files, external music, autoplay
 * or renderer-dependent rules. The engine creates WebAudio only when unlocked
 * in a genuine player gesture. The pure cue rules run in Node tests.
 */
import {
  ChordLoopSound,
  REST,
  type AudioMix,
  type ChordLoopTheme,
} from '../moodScoreSound'
import type { TrainingState } from './training'

export type TacticsMood =
  | 'title'
  | 'planning'
  | 'battle'
  | 'danger'
  | 'cinematic'
  | 'victory'
  | 'defeat'

export type TacticsCue =
  | 'stage'
  | 'select'
  | 'move'
  | 'shot-hit'
  | 'shot-miss'
  | 'damage'
  | 'power'
  | 'rescue'
  | 'objective'
  | 'turn'
  | 'scene'
  | 'victory'
  | 'defeat'

export type TacticsMix = AudioMix

export const TACTICS_MIX_KEY = 'kr-every-villain-tactics:audio-v1'
export const DEFAULT_TACTICS_MIX: Readonly<TacticsMix> = {
  master: 0.7,
  music: 0.5,
  effects: 0.75,
  muted: false,
}

export type TacticsAudioFrame = {
  screen: string | null
  scene: string | null
  stage: string | null
  phase: TrainingState['phase']
  turn: number
  impactSerial: number
  impactHit: boolean
  selected: string
  positions: string
  squadHp: number
  squadMaxHp: number
  rescued: number
  flags: number
  log: string
}

export function tacticsAudioFrame(
  state: TrainingState,
  screen: string | null,
  scene: string | null,
): TacticsAudioFrame {
  const squad = state.units.filter((unit) => unit.team === 'squad')
  return {
    screen,
    scene,
    stage: state.stageId,
    phase: state.phase,
    turn: state.turn,
    impactSerial: state.impact?.serial ?? -1,
    impactHit: state.impact?.hit ?? false,
    selected: state.selected,
    positions: state.units
      .map((unit) => [unit.id, unit.x, unit.y].join(':'))
      .join('|'),
    squadHp: squad.reduce((hp, unit) => hp + Math.max(0, unit.hp), 0),
    squadMaxHp: squad.reduce((hp, unit) => hp + unit.maxHp, 0),
    rescued:
      state.civilians?.filter((civilian) => civilian.status === 'rescued')
        .length ?? 0,
    flags: state.flags?.length ?? 0,
    log: state.log,
  }
}

export function tacticsMoodFor(frame: TacticsAudioFrame): TacticsMood {
  if (frame.screen) return 'title'
  if (frame.phase === 'victory') return 'victory'
  if (frame.phase === 'defeat') return 'defeat'
  if (frame.scene) return 'cinematic'
  if (frame.squadHp <= frame.squadMaxHp * 0.35) return 'danger'
  return frame.turn <= 1 ? 'planning' : 'battle'
}

export function tacticsCuesFor(
  previous: TacticsAudioFrame,
  next: TacticsAudioFrame,
): TacticsCue[] {
  if (previous.stage !== next.stage) return ['stage']
  if (previous.phase !== next.phase) {
    if (next.phase === 'victory') return ['victory']
    if (next.phase === 'defeat') return ['defeat']
  }
  if (next.screen !== previous.screen && next.screen) return []
  const cues: TacticsCue[] = []
  if (next.impactSerial > previous.impactSerial)
    cues.push(next.impactHit ? 'shot-hit' : 'shot-miss')
  if (next.squadHp < previous.squadHp) cues.push('damage')
  if (next.rescued > previous.rescued) cues.push('rescue')
  if (next.flags > previous.flags) cues.push('objective')
  if (
    next.log !== previous.log &&
    / uses | channels | unleashes /i.test(next.log)
  )
    cues.push('power')
  if (next.scene && next.scene !== previous.scene) cues.push('scene')
  if (next.turn > previous.turn) cues.push('turn')
  if (next.positions !== previous.positions && !cues.length) cues.push('move')
  if (next.selected !== previous.selected && !cues.length) cues.push('select')
  return cues.slice(0, 3)
}

export type TacticsTheme = ChordLoopTheme

// Original heroic brass-synth themes: each changes harmony and hook, not
// merely the tempo of a single recycled loop. Notes are MIDI pitches.
export const TACTICS_THEMES: Record<TacticsMood, TacticsTheme> = {
  title: {
    bpm: 104,
    chords: [
      [55, 58, 62],
      [51, 55, 58],
      [48, 51, 55],
      [53, 57, 60],
    ],
    lead: [
      74,
      REST,
      77,
      REST,
      79,
      77,
      REST,
      74,
      70,
      REST,
      72,
      REST,
      74,
      REST,
      67,
      REST,
    ],
    energy: 0.65,
  },
  planning: {
    bpm: 88,
    chords: [
      [57, 60, 64],
      [53, 57, 60],
      [55, 59, 62],
      [52, 55, 59],
    ],
    lead: [
      69,
      REST,
      REST,
      72,
      REST,
      76,
      REST,
      72,
      71,
      REST,
      69,
      REST,
      67,
      REST,
      64,
      REST,
    ],
    energy: 0.42,
  },
  battle: {
    bpm: 132,
    chords: [
      [52, 55, 59],
      [48, 52, 55],
      [50, 53, 57],
      [55, 59, 62],
    ],
    lead: [
      76,
      REST,
      79,
      76,
      71,
      REST,
      74,
      REST,
      83,
      REST,
      79,
      76,
      74,
      71,
      REST,
      74,
    ],
    energy: 0.84,
  },
  danger: {
    bpm: 146,
    chords: [
      [48, 51, 55],
      [47, 50, 54],
      [46, 49, 53],
      [43, 47, 50],
    ],
    lead: [
      72,
      REST,
      71,
      REST,
      75,
      74,
      REST,
      71,
      70,
      REST,
      68,
      REST,
      67,
      63,
      REST,
      62,
    ],
    energy: 0.91,
  },
  cinematic: {
    bpm: 72,
    chords: [
      [50, 53, 57],
      [46, 50, 53],
      [43, 46, 50],
      [48, 52, 55],
    ],
    lead: [
      74,
      REST,
      REST,
      REST,
      77,
      REST,
      79,
      REST,
      81,
      REST,
      REST,
      77,
      74,
      REST,
      69,
      REST,
    ],
    energy: 0.37,
  },
  victory: {
    bpm: 116,
    chords: [
      [62, 66, 69],
      [57, 61, 64],
      [59, 62, 66],
      [62, 66, 69],
    ],
    lead: [
      74,
      REST,
      78,
      81,
      86,
      REST,
      81,
      78,
      79,
      81,
      86,
      REST,
      88,
      REST,
      86,
      REST,
    ],
    energy: 0.72,
  },
  defeat: {
    bpm: 66,
    chords: [
      [47, 50, 54],
      [43, 47, 50],
      [45, 48, 52],
      [42, 47, 50],
    ],
    lead: [
      71,
      REST,
      REST,
      69,
      REST,
      REST,
      66,
      REST,
      64,
      REST,
      62,
      REST,
      59,
      REST,
      REST,
      REST,
    ],
    energy: 0.28,
  },
}

export const TACTICS_CUE_NOTES: Record<TacticsCue, readonly number[]> = {
  stage: [62, 74, 79],
  select: [72, 79],
  move: [58, 65],
  'shot-hit': [72, 60, 48],
  'shot-miss': [72, 69, 65],
  damage: [57, 51, 45],
  power: [64, 71, 76, 83],
  rescue: [67, 72, 79, 84],
  objective: [62, 69, 74, 81],
  turn: [55, 62, 67],
  scene: [69, 74, 77],
  victory: [74, 78, 81, 86],
  defeat: [62, 59, 54, 47],
}

export const createTacticsSound = () =>
  new ChordLoopSound<TacticsMood, TacticsCue>({
    themes: TACTICS_THEMES,
    cueNotes: TACTICS_CUE_NOTES,
    defaults: DEFAULT_TACTICS_MIX,
    initialMood: 'title',
    voicing: {
      pad: { wave: 'sawtooth', steps: 14, level: 0.018 },
      bass: { wave: 'triangle', steps: 2.4, level: 0.09 },
      lead: { wave: 'square', steps: 1.5, level: 0.045 },
      kick: { notes: [35, 43], wave: 'sine', level: 0.06 },
      cue: {
        wave: 'square',
        gap: 0.18,
        spacing: 0.055,
        length: 0.09,
        level: 0.075,
      },
    },
  })
