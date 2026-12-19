import {
  MEMORY_DISPLAY_DEFAULTS,
  sanitizeMemoryDisplay,
  type MemoryDisplaySettings,
} from './displaySettings'
import { MoodScoreSound } from '../moodScoreSound'

type Scene = 'title' | 'briar' | 'shadow' | 'tide' | 'combat' | 'finale'
type Cue = 'match' | 'miss' | 'turn' | 'victory'

type Theme = {
  beat: number
  melody: readonly number[]
  bass: readonly number[]
}

export const MEMORY_THEMES: Record<Scene, Theme> = {
  title: {
    beat: 0.56,
    melody: [69, 76, 72, -1, 71, 67, 64, -1, 69, 74, 77, 76, 72, -1, 71, -1],
    bass: [45, 48, 41, 40],
  },
  briar: {
    beat: 0.48,
    melody: [62, 69, 65, 67, -1, 70, 69, -1, 65, 72, 70, 67, 64, -1, 62, -1],
    bass: [38, 43, 46, 45],
  },
  shadow: {
    beat: 0.72,
    melody: [60, -1, 66, -1, 63, 61, -1, -1, 59, -1, 65, 62, 60, -1, 54, -1],
    bass: [36, 42, 35, 41],
  },
  tide: {
    beat: 0.64,
    melody: [71, 74, 78, -1, 76, 73, 69, -1, 67, 71, 74, -1, 73, 69, 66, -1],
    bass: [47, 45, 43, 42],
  },
  combat: {
    beat: 0.25,
    melody: [57, 57, 64, 60, 57, 67, 65, -1, 55, 55, 62, 58, 55, 64, 61, -1],
    bass: [33, 41, 31, 40],
  },
  finale: {
    beat: 0.7,
    melody: [69, 72, 76, 81, 79, -1, 76, 74, 72, 77, 81, 84, 83, 79, 76, -1],
    bass: [45, 48, 41, 43],
  },
}

export const MEMORY_CUES: Record<Cue, readonly number[]> = {
  match: [72, 79, 84],
  miss: [57, 54],
  turn: [62],
  victory: [69, 72, 76, 81],
}

/** Memory Dungeon's score on the shared mood-score engine. */
export class MemoryDungeonSound extends MoodScoreSound<Scene, Cue> {
  constructor() {
    super(
      {
        master: 1,
        music: MEMORY_DISPLAY_DEFAULTS.musicVolume,
        effects: MEMORY_DISPLAY_DEFAULTS.effectsVolume,
        muted: MEMORY_DISPLAY_DEFAULTS.muted,
      },
      'title',
      0,
    )
  }

  setPrefs(prefs: MemoryDisplaySettings): void {
    const clean = sanitizeMemoryDisplay(prefs)
    this.setMix({
      master: 1,
      music: clean.musicVolume,
      effects: clean.effectsVolume,
      muted: clean.muted,
    })
  }

  protected bpm(): number {
    return 15 / MEMORY_THEMES[this.mood].beat
  }

  protected scheduleStep(
    at: number,
    step: number,
    _stepSeconds: number,
    music: GainNode,
  ): void {
    const theme = MEMORY_THEMES[this.mood]
    const index = step % theme.melody.length
    const midi = theme.melody[index]!
    if (midi >= 0)
      this.softNote(midi, at, theme.beat * 0.9, 0.1, music, 'triangle')
    if (index % 4 === 0)
      this.softNote(
        theme.bass[index / 4]!,
        at,
        theme.beat * 3.6,
        0.08,
        music,
        'sine',
      )
  }

  protected playCue(cue: Cue, at: number, effects: GainNode): void {
    MEMORY_CUES[cue].forEach((midi, index) =>
      this.softNote(midi, at + index * 0.08, 0.2, 0.12, effects, 'sine'),
    )
  }
}
