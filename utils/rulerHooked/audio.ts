import { MoodScoreSound } from '../moodScoreSound'

export type RoyalTheme = 'title' | 'lake' | 'night' | 'court' | 'ending'
export type RoyalCue =
  'cast' | 'catch' | 'escape' | 'petition' | 'decree' | 'finale'

export interface RoyalAudioPrefs {
  music: number
  effects: number
  muted: boolean
}

export const ROYAL_AUDIO_DEFAULTS: RoyalAudioPrefs = {
  music: 0.28,
  effects: 0.55,
  muted: false,
}

export function cleanRoyalAudioPrefs(value: unknown): RoyalAudioPrefs {
  const input =
    value && typeof value === 'object'
      ? (value as Partial<RoyalAudioPrefs>)
      : {}
  const level = (n: unknown, fallback: number) =>
    typeof n === 'number' && Number.isFinite(n)
      ? Math.min(1, Math.max(0, n))
      : fallback
  return {
    music: level(input.music, ROYAL_AUDIO_DEFAULTS.music),
    effects: level(input.effects, ROYAL_AUDIO_DEFAULTS.effects),
    muted: input.muted === true,
  }
}

type Note = readonly [midi: number, beats: number]
interface Theme {
  beat: number
  melody: readonly Note[]
  bass: readonly number[]
}

export const ROYAL_THEMES: Record<RoyalTheme, Theme> = {
  title: {
    beat: 0.43,
    melody: [
      [72, 1],
      [76, 1],
      [79, 2],
      [74, 1],
      [77, 1],
      [81, 2],
      [76, 1],
      [79, 1],
      [84, 2],
      [81, 1],
      [77, 1],
      [72, 2],
    ],
    bass: [48, 53, 45, 55],
  },
  lake: {
    beat: 0.57,
    melody: [
      [67, 2],
      [72, 1],
      [74, 1],
      [76, 2],
      [72, 2],
      [69, 2],
      [74, 1],
      [76, 1],
      [67, 2],
      [64, 2],
    ],
    bass: [48, 50, 45, 43],
  },
  night: {
    beat: 0.72,
    melody: [
      [69, 2],
      [72, 2],
      [76, 2],
      [71, 2],
      [67, 2],
      [71, 2],
      [74, 2],
      [64, 2],
    ],
    bass: [45, 52, 43, 40],
  },
  court: {
    beat: 0.39,
    melody: [
      [62, 1],
      [65, 1],
      [69, 1],
      [70, 1],
      [67, 1],
      [65, 1],
      [62, 2],
      [63, 1],
      [67, 1],
      [72, 1],
      [70, 1],
      [69, 1],
      [65, 1],
      [62, 2],
    ],
    bass: [50, 43, 48, 45],
  },
  ending: {
    beat: 0.62,
    melody: [
      [72, 2],
      [76, 2],
      [79, 2],
      [81, 2],
      [79, 2],
      [74, 2],
      [77, 2],
      [72, 2],
    ],
    bass: [48, 45, 53, 48],
  },
}

type Chime = readonly [midi: number, at: number, seconds: number]

export const ROYAL_CHIMES: Record<RoyalCue, readonly Chime[]> = {
  cast: [
    [72, 0, 0.08],
    [60, 0.08, 0.16],
  ],
  catch: [
    [72, 0, 0.14],
    [76, 0.1, 0.14],
    [84, 0.2, 0.34],
  ],
  escape: [
    [65, 0, 0.12],
    [58, 0.12, 0.24],
  ],
  petition: [
    [62, 0, 0.22],
    [69, 0.12, 0.26],
  ],
  decree: [
    [64, 0, 0.16],
    [67, 0.12, 0.2],
  ],
  finale: [
    [60, 0, 0.32],
    [67, 0.15, 0.4],
    [76, 0.3, 0.65],
  ],
}

export const royalFrequency = (midi: number) => 440 * 2 ** ((midi - 69) / 12)

export function royalThemeFor(
  hasSave: boolean,
  screen: string,
  night: boolean,
  complete: boolean,
): RoyalTheme {
  if (!hasSave || screen === 'opening' || screen === 'saves') return 'title'
  if (complete) return 'ending'
  if (screen === 'court') return 'court'
  return night ? 'night' : 'lake'
}

/** Ruler Is Hooked's score on the shared mood-score engine. */
export class RoyalSound extends MoodScoreSound<RoyalTheme, RoyalCue> {
  private prefs = ROYAL_AUDIO_DEFAULTS
  private quiet = false
  private index = 0
  private beats = 0
  private held = 0

  constructor() {
    super({ master: 1, ...ROYAL_AUDIO_DEFAULTS }, 'title', 0)
  }

  setPrefs(prefs: RoyalAudioPrefs) {
    this.prefs = cleanRoyalAudioPrefs(prefs)
    this.applyPrefs()
  }

  setScene(theme: RoyalTheme, quiet: boolean) {
    if (theme !== this.mood) this.rewind()
    this.setMood(theme)
    this.quiet = quiet
    this.applyPrefs()
  }

  private applyPrefs() {
    this.setMix({
      master: 1,
      music: this.quiet ? 0 : this.prefs.music,
      effects: this.prefs.effects,
      muted: this.prefs.muted,
    })
  }

  private rewind() {
    this.index = 0
    this.beats = 0
    this.held = 0
  }

  protected bpm(): number {
    return 15 / ROYAL_THEMES[this.mood].beat
  }

  protected scheduleStep(
    at: number,
    _step: number,
    _stepSeconds: number,
    music: GainNode,
  ): void {
    if (this.held > 0) {
      this.held--
      return
    }
    const theme = ROYAL_THEMES[this.mood]
    const note = theme.melody[this.index]
    if (!note) return
    const [midi, beats] = note
    this.softNote(midi, at, beats * theme.beat * 0.9, 0.11, music, 'triangle')
    if (this.beats % 4 === 0) {
      const bass = theme.bass[Math.floor(this.beats / 4) % theme.bass.length]
      if (bass !== undefined)
        this.softNote(bass, at, theme.beat * 3.6, 0.08, music, 'sine')
    }
    this.beats = (this.beats + beats) % 16
    this.index = (this.index + 1) % theme.melody.length
    this.held = beats - 1
  }

  protected playCue(cue: RoyalCue, at: number, effects: GainNode): void {
    for (const [midi, offset, seconds] of ROYAL_CHIMES[cue])
      this.softNote(midi, at + offset, seconds, 0.15, effects, 'sine')
  }

  protected override onDispose(): void {
    this.rewind()
  }
}
