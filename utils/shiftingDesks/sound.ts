/**
 * Downward Mobility's score and sound design (conductor shifting-desks t-049,
 * main-game standard item 11). Everything is synthesised with WebAudio through
 * the shared arcade kit (`utils/arcade/sound.ts`), so there are no audio files
 * to render, ship or license: the tunes below are written for this game.
 *
 * - Six loops: lobby hold music, the fluorescent-hum shift theme, elevator
 *   muzak between floors, the Sub-Level Zero drone, the performance-review
 *   theme for a department's Board file, and a celebratory-but-ominous
 *   severance waltz on the ending screen. A mood change fades the old loop out
 *   and the new one in.
 * - Cues: typewriter keys, filing drawers, paper, rubber stamps, dice in a
 *   coffee mug, an elevator ding, a gold-star chime for a commendation, a
 *   klaxon for an incident, a suspicion sting, composure wobbles, a pneumatic
 *   tube for a spent Successor, and an ending sting per kind of ending.
 *
 * Which cues play is decided by `deskCuesFor`, a pure diff of two run states,
 * so the rules engine never knows sound exists and replays stay silent. The
 * levels come from the game's own settings (`deskMixFor`). Nothing sounds
 * until `unlock()` runs from a player gesture, never while muted, and on the
 * server or in a browser without AudioContext every method is a no-op.
 */
import {
  createArcadeSound,
  noteFreq,
  type ArcadeSound,
  type MusicLoop,
  type Note,
} from '../arcade/sound'
import { endingFor, type RunState } from './rules'
import type { DeskSettings } from './preferences'

export type DeskMood =
  'lobby' | 'shift' | 'elevator' | 'basement' | 'review' | 'ending'

export type DeskCue =
  | 'key'
  | 'drawer'
  | 'paper'
  | 'clock-in'
  | 'next-file'
  | 'stamp'
  | 'dice'
  | 'approved'
  | 'denied'
  | 'commendation'
  | 'incident'
  | 'suspicion'
  | 'composure-down'
  | 'composure-up'
  | 'form'
  | 'successor'
  | 'seal'
  | 'favor'
  | 'department-clear'
  | 'elevator'
  | 'milestone'
  | 'ending-board'
  | 'ending-terminated'
  | 'ending-secret'

// ---------------------------------------------------------------- levels

export type DeskMix = { music: number; effects: number; muted: boolean }

/** Reduced motion asks for a calmer page: the music bed sits lower under it. */
export const REDUCED_MOTION_MUSIC_SCALE = 0.6

/**
 * The live mix from the settings panel: its 0-100 sliders as 0-1 levels, the
 * mute switch, and a softer music bed when the player (or their device) asks
 * for reduced motion. Cues keep their level: they are feedback, not ambience.
 */
export function deskMixFor(
  settings: Pick<DeskSettings, 'musicVolume' | 'soundVolume' | 'motion'> & {
    muted?: boolean
  },
  systemReducedMotion = false,
): DeskMix {
  const unit = (value: number) =>
    Number.isFinite(value) ? Math.max(0, Math.min(1, value / 100)) : 0
  const calm =
    settings.motion === 'reduced' || systemReducedMotion
      ? REDUCED_MOTION_MUSIC_SCALE
      : 1
  return {
    music: Math.round(unit(settings.musicVolume) * calm * 1000) / 1000,
    effects: unit(settings.soundVolume),
    muted: settings.muted === true,
  }
}

// ---------------------------------------------------------------- music

/** LOBBY, "Please Continue to Hold": bossa hold music with a sour turn. */
const LOBBY: MusicLoop = {
  bpm: 96,
  tracks: [
    {
      type: 'triangle',
      vol: 0.06,
      steps:
        'C3 . . G2 C3 . . G2 A2 . . E2 A2 . . E2 ' +
        'D3 . . A2 D3 . . A2 G2 . . D3 G2 . F#2 .',
    },
    {
      type: 'sine',
      vol: 0.045,
      steps:
        'E5 - G5 - E5 . D5 . C5 - - . . . . . ' +
        'A4 - C5 - E5 . F#5 . G5 - - - F#5 - Db5 .',
    },
    {
      noise: true,
      vol: 0.012,
      steps:
        '. x . x . x . x . x . x . x . x ' + '. x . x . x . x . x . x . x . x',
    },
  ],
}

/**
 * SHIFT, "Fluorescent Hum": a buzzing tube light, a typewriter backbeat and a
 * muzak tune that keeps landing a half step wrong.
 */
const SHIFT: MusicLoop = {
  bpm: 108,
  tracks: [
    {
      type: 'sawtooth',
      vol: 0.008,
      steps:
        'B1 - - - - - - - B1 - - - - - - - ' +
        'B1 - - - - - - - B1 - - - - - - -',
    },
    {
      type: 'triangle',
      vol: 0.06,
      steps:
        'A2 . A2 . E2 . A2 . F2 . F2 . C3 . F2 . ' +
        'D2 . D2 . A2 . D2 . E2 . E2 . G#2 . B2 .',
    },
    {
      type: 'square',
      vol: 0.018,
      steps:
        'C5 . B4 . A4 - - . E5 . D5 . C5 - - . ' +
        'F5 . E5 . D5 - A4 . G#4 - - - . . . .',
    },
    {
      noise: true,
      vol: 0.02,
      steps:
        'x . . x . x . . x . . x . x x . ' + 'x . . x . x . . x . . x . x x .',
    },
  ],
}

/** ELEVATOR, "Going Down (Easy Listening)": the muzak between floors. */
const ELEVATOR: MusicLoop = {
  bpm: 84,
  tracks: [
    {
      type: 'triangle',
      vol: 0.06,
      steps:
        'F2 . . . C3 . . . Bb2 . . . F2 . . . ' +
        'G2 . . . C3 . . . F2 . A2 . C3 . . .',
    },
    {
      type: 'sine',
      vol: 0.05,
      steps:
        'A4 - C5 - F5 - - - E5 - D5 - C5 - - - ' +
        'D5 - Bb4 - G4 - - - A4 - - - . . . .',
    },
    {
      type: 'triangle',
      vol: 0.02,
      steps:
        'F4 - - - - - - - Bb3 - - - - - - - ' +
        'G3 - - - - - - - C4 - - - - - - -',
    },
  ],
}

/** BASEMENT, "Sub-Level Zero": a low drone, a phrygian whistle, a drip. */
const BASEMENT: MusicLoop = {
  bpm: 70,
  tracks: [
    {
      type: 'sawtooth',
      vol: 0.012,
      steps:
        'E2 - - - - - - - - - - - - - - - ' +
        'F2 - - - - - - - - - - - - - - -',
    },
    {
      type: 'sine',
      vol: 0.04,
      steps:
        'B4 - - . C5 - - . B4 . G4 . F4 - - - ' +
        '. . . . E4 - F4 - G4 . F4 . E4 - - -',
    },
    {
      noise: true,
      vol: 0.015,
      steps:
        '. . . . . . x . . . . . . . . . ' + '. . . . . . . x . . . . . . . .',
    },
  ],
}

/** REVIEW, "Performance Review": the Board file, all pulse and nerves. */
const REVIEW: MusicLoop = {
  bpm: 132,
  tracks: [
    {
      type: 'sawtooth',
      vol: 0.028,
      steps:
        'D2 D2 D3 D2 D2 D2 C3 D2 Bb1 Bb1 Bb2 Bb1 A1 A1 A2 A1 ' +
        'D2 D2 D3 D2 D2 D2 C3 D2 Bb1 Bb1 Bb2 Bb1 A1 A1 A2 A1',
    },
    {
      type: 'square',
      vol: 0.02,
      steps:
        'D5 . . D5 . . F5 . E5 . . C#5 - - . . ' +
        'D5 . . D5 . . A5 . G#5 - - - A5 - - .',
    },
    {
      noise: true,
      vol: 0.03,
      steps:
        'x . x . x . x x x . x . x . x x ' + 'x . x . x . x x x . x . x . x x',
    },
  ],
}

/**
 * ENDING, "Severance Package": a brass-band fanfare in C major that slips into
 * C minor halfway through and does its best to pretend it did not.
 */
const ENDING: MusicLoop = {
  bpm: 112,
  tracks: [
    {
      type: 'triangle',
      vol: 0.07,
      steps:
        'C3 . G2 . C3 . G2 . F2 . C3 . F2 . C3 . ' +
        'Ab2 . Eb3 . Ab2 . Eb3 . G2 . D3 . G2 . B2 .',
    },
    {
      type: 'square',
      vol: 0.024,
      steps:
        'C5 . E5 . G5 - - . A5 . G5 . F5 - E5 . ' +
        'Eb5 . C5 . Ab4 - - . G4 . B4 . D5 - - .',
    },
    {
      noise: true,
      vol: 0.025,
      steps:
        'x . . . x . x . x . . . x . x x ' + 'x . . . x . x . x . . . x . x x',
    },
  ],
}

export const DESK_MUSIC: Record<DeskMood, MusicLoop> = {
  lobby: LOBBY,
  shift: SHIFT,
  elevator: ELEVATOR,
  basement: BASEMENT,
  review: REVIEW,
  ending: ENDING,
}

export type DeskScreen = 'front' | 'hire' | 'play'

/** The loop for what is on screen. */
export function deskMoodFor(input: {
  screen: DeskScreen
  run: Pick<RunState, 'department'> | null
  finished: boolean
  transition: boolean
  boss: boolean
}): DeskMood {
  if (input.screen !== 'play' || !input.run) return 'lobby'
  if (input.finished) return 'ending'
  if (input.transition) return 'elevator'
  if (input.boss) return 'review'
  if (input.run.department === 'sub-level-zero') return 'basement'
  return 'shift'
}

// ---------------------------------------------------------------- cues

const hz = (name: string) => noteFreq(name)!

/** A rubber stamp: a dull thud with a slap of paper on top. */
const STAMP: Note[] = [
  { freq: 1, noise: true, dur: 0.06, vol: 0.16 },
  { freq: hz('A2'), to: hz('E2'), dur: 0.14, type: 'sine', vol: 0.2 },
]

export const DESK_CUES: Record<DeskCue, Note[]> = {
  key: [
    { freq: 1, noise: true, dur: 0.018, vol: 0.06 },
    { freq: hz('E6'), dur: 0.02, type: 'square', vol: 0.012 },
  ],
  drawer: [
    { freq: 1, noise: true, dur: 0.22, vol: 0.05 },
    { freq: hz('D3'), to: hz('A2'), dur: 0.2, type: 'triangle', vol: 0.05 },
    { freq: hz('G2'), dur: 0.08, type: 'sine', vol: 0.12, at: 0.2 },
  ],
  paper: [
    { freq: 1, noise: true, dur: 0.12, vol: 0.04 },
    { freq: 1, noise: true, dur: 0.1, vol: 0.03, at: 0.1 },
  ],
  'clock-in': [
    { freq: 1, noise: true, dur: 0.05, vol: 0.14 },
    { freq: hz('C3'), dur: 0.08, type: 'square', vol: 0.05, at: 0.02 },
    { freq: hz('E6'), dur: 1.1, type: 'sine', vol: 0.09, at: 0.25 },
    { freq: hz('C6'), dur: 1.3, type: 'sine', vol: 0.08, at: 0.55 },
  ],
  'next-file': [
    { freq: hz('G3'), to: hz('G4'), dur: 0.22, type: 'triangle', vol: 0.03 },
    { freq: hz('A6'), dur: 0.5, type: 'sine', vol: 0.06, at: 0.22 },
  ],
  stamp: STAMP,
  dice: Array.from({ length: 6 }, (_, i) => ({
    freq: hz(i % 2 ? 'E6' : 'B5'),
    dur: 0.025,
    type: 'triangle' as const,
    vol: 0.05 - i * 0.005,
    at: 0.045 * i + 0.006 * i * i,
  })),
  approved: [
    ...STAMP,
    { freq: hz('C5'), dur: 0.12, type: 'triangle', vol: 0.07, at: 0.1 },
    { freq: hz('G5'), dur: 0.22, type: 'triangle', vol: 0.07, at: 0.2 },
  ],
  denied: [
    ...STAMP,
    { freq: hz('Bb2'), dur: 0.35, type: 'square', vol: 0.04, at: 0.1 },
    { freq: hz('E2'), dur: 0.35, type: 'square', vol: 0.03, at: 0.1 },
  ],
  commendation: [
    ...STAMP,
    { freq: hz('E5'), dur: 0.1, type: 'triangle', vol: 0.07, at: 0.1 },
    { freq: hz('G5'), dur: 0.1, type: 'triangle', vol: 0.07, at: 0.18 },
    { freq: hz('C6'), dur: 0.5, type: 'sine', vol: 0.08, at: 0.26 },
    { freq: hz('E6'), dur: 0.45, type: 'sine', vol: 0.05, at: 0.34 },
  ],
  incident: [
    ...STAMP,
    { freq: hz('A4'), to: hz('E4'), dur: 0.22, type: 'square', vol: 0.04 },
    {
      freq: hz('A4'),
      to: hz('E4'),
      dur: 0.22,
      type: 'square',
      vol: 0.04,
      at: 0.26,
    },
  ],
  suspicion: [
    { freq: hz('C3'), dur: 0.6, type: 'sawtooth', vol: 0.03 },
    { freq: hz('F#3'), dur: 0.6, type: 'sawtooth', vol: 0.025, at: 0.05 },
  ],
  'composure-down': [
    { freq: hz('E4'), to: hz('C4'), dur: 0.4, type: 'sine', vol: 0.06 },
    { freq: hz('Eb4'), to: hz('B3'), dur: 0.45, type: 'sine', vol: 0.04 },
  ],
  'composure-up': [
    { freq: hz('C4'), to: hz('G4'), dur: 0.35, type: 'sine', vol: 0.05 },
  ],
  form: [
    { freq: 1, noise: true, dur: 0.1, vol: 0.04 },
    { freq: hz('A5'), dur: 0.06, type: 'triangle', vol: 0.05, at: 0.1 },
    { freq: hz('D6'), dur: 0.1, type: 'triangle', vol: 0.05, at: 0.16 },
  ],
  successor: [
    { freq: hz('C6'), to: hz('C4'), dur: 0.45, type: 'sine', vol: 0.04 },
    { freq: 1, noise: true, dur: 0.4, vol: 0.05 },
    { freq: hz('C2'), dur: 0.2, type: 'sine', vol: 0.16, at: 0.42 },
  ],
  seal: [
    { freq: 1, noise: true, dur: 0.07, vol: 0.1 },
    { freq: 1, noise: true, dur: 0.18, vol: 0.04, at: 0.08 },
    { freq: hz('D5'), dur: 0.3, type: 'sine', vol: 0.05, at: 0.12 },
  ],
  favor: [
    { freq: 1, noise: true, dur: 0.12, vol: 0.04 },
    { freq: hz('F5'), dur: 0.14, type: 'sine', vol: 0.06, at: 0.08 },
    { freq: hz('Bb5'), dur: 0.14, type: 'sine', vol: 0.06, at: 0.18 },
    { freq: hz('Db6'), dur: 0.4, type: 'sine', vol: 0.05, at: 0.28 },
  ],
  'department-clear': [
    { freq: 1, noise: true, dur: 0.05, vol: 0.14 },
    { freq: hz('G4'), dur: 0.15, type: 'triangle', vol: 0.06, at: 0.1 },
    { freq: hz('C5'), dur: 0.15, type: 'triangle', vol: 0.06, at: 0.25 },
    { freq: hz('E5'), dur: 0.4, type: 'triangle', vol: 0.06, at: 0.4 },
  ],
  elevator: [
    { freq: hz('E6'), dur: 1.0, type: 'sine', vol: 0.09 },
    { freq: hz('C6'), dur: 1.2, type: 'sine', vol: 0.08, at: 0.3 },
    { freq: hz('A2'), to: hz('E2'), dur: 1.4, type: 'triangle', vol: 0.05 },
  ],
  milestone: [
    { freq: hz('C5'), dur: 0.1, type: 'square', vol: 0.035 },
    { freq: hz('E5'), dur: 0.1, type: 'square', vol: 0.035, at: 0.1 },
    { freq: hz('G5'), dur: 0.1, type: 'square', vol: 0.035, at: 0.2 },
    { freq: hz('C6'), dur: 0.55, type: 'triangle', vol: 0.07, at: 0.3 },
  ],
  // Silas's brief: celebratory, then the floor gives a little.
  'ending-board': [
    { freq: hz('C5'), dur: 0.16, type: 'square', vol: 0.04 },
    { freq: hz('E5'), dur: 0.16, type: 'square', vol: 0.04, at: 0.16 },
    { freq: hz('G5'), dur: 0.16, type: 'square', vol: 0.04, at: 0.32 },
    { freq: hz('C6'), dur: 0.5, type: 'triangle', vol: 0.07, at: 0.48 },
    { freq: hz('Eb5'), dur: 0.9, type: 'triangle', vol: 0.05, at: 1.0 },
    { freq: hz('Ab4'), dur: 0.9, type: 'triangle', vol: 0.05, at: 1.0 },
    { freq: hz('C3'), dur: 1.2, type: 'sawtooth', vol: 0.025, at: 1.0 },
  ],
  'ending-terminated': [
    { freq: 1, noise: true, dur: 0.6, vol: 0.06 },
    { freq: hz('G3'), to: hz('F#3'), dur: 0.3, type: 'sawtooth', vol: 0.04 },
    {
      freq: hz('F3'),
      to: hz('E3'),
      dur: 0.3,
      type: 'sawtooth',
      vol: 0.04,
      at: 0.32,
    },
    {
      freq: hz('Eb3'),
      to: hz('A2'),
      dur: 0.9,
      type: 'sawtooth',
      vol: 0.045,
      at: 0.64,
    },
  ],
  'ending-secret': [
    { freq: hz('B4'), dur: 0.8, type: 'sine', vol: 0.05 },
    { freq: hz('F5'), dur: 0.8, type: 'sine', vol: 0.04, at: 0.2 },
    {
      freq: hz('C6'),
      to: hz('B5'),
      dur: 1.2,
      type: 'sine',
      vol: 0.04,
      at: 0.4,
    },
    { freq: hz('E2'), dur: 1.4, type: 'sawtooth', vol: 0.02 },
  ],
}

/** Stings loud enough that the music ducks under them, played whole. */
export const DUCKING_CUES: readonly DeskCue[] = [
  'elevator',
  'milestone',
  'ending-board',
  'ending-terminated',
  'ending-secret',
]

/** Seconds a cue sounds for, from its first note to the end of its last. */
export function deskCueSeconds(cue: DeskCue): number {
  return DESK_CUES[cue].reduce(
    (end, note) => Math.max(end, (note.at ?? 0) + note.dur),
    0,
  )
}

/** Cues played one after another, as one list of timed notes. */
export function deskCueSequence(cues: readonly DeskCue[]): Note[] {
  const notes: Note[] = []
  let at = 0
  for (const cue of cues) {
    for (const note of DESK_CUES[cue])
      notes.push({ ...note, at: (note.at ?? 0) + at })
    // A sting finishes before what follows it; small cues overlap a little.
    at += DUCKING_CUES.includes(cue)
      ? deskCueSeconds(cue)
      : Math.min(0.3, deskCueSeconds(cue))
  }
  return notes
}

const ENDING_CUE: Record<string, DeskCue> = {
  board: 'ending-board',
  elimination: 'ending-terminated',
  secret: 'ending-secret',
}

/**
 * The cues a move from `prev` to `next` earns, at most three, in the order
 * they play. A new run, a reload or a restored backup is silent.
 */
export function deskCuesFor(
  prev: RunState | null | undefined,
  next: RunState | null | undefined,
): DeskCue[] {
  if (!prev || !next || prev.seed !== next.seed) return []
  if (next.department !== prev.department) return ['elevator']
  const cues: DeskCue[] = []
  const entry =
    next.log.length > prev.log.length ? next.log[next.log.length - 1]! : null
  if (entry) {
    if (entry.cardId === 'dossier') cues.push('favor')
    else if (entry.dice) {
      cues.push('dice')
      cues.push(
        entry.special === 'commendation'
          ? 'commendation'
          : entry.special === 'incident'
            ? 'incident'
            : entry.success
              ? 'approved'
              : 'denied',
      )
    } else cues.push('stamp')
    const was = prev.meters
    const now = next.meters
    if (now.successors < was.successors) cues.push('successor')
    else if (now.suspicion > was.suspicion) cues.push('suspicion')
    else if (now.composure < was.composure) cues.push('composure-down')
    else if (now.forms > was.forms) cues.push('form')
    else if (now.composure > was.composure) cues.push('composure-up')
    return cues.slice(0, 3)
  }
  // The result card is dismissed: the next file, the elevator lobby or the end.
  if (prev.pending && !next.pending) {
    if (next.status === 'complete' || next.status === 'eliminated') {
      const kind = endingFor(next)?.kind
      return [
        ENDING_CUE[kind ?? ''] ??
          (next.status === 'complete' ? 'ending-board' : 'ending-terminated'),
      ]
    }
    if (next.status === 'department-complete') return ['department-clear']
    if (next.position !== prev.position) return ['next-file']
  }
  return cues
}

// ---------------------------------------------------------------- player

/** The effects level under the arcade kit's master output. */
const EFFECTS_SCALE = 0.9
/** The music bus under the effects, so a cue always reads over the score. */
const MUSIC_SCALE = 0.7
export const MUSIC_FADE_OUT = 0.7
export const MUSIC_FADE_IN = 1.4
const DUCK_LEVEL = 0.3

/**
 * One gesture-unlocked player for the front desk and the shift. Effects go
 * through the arcade kit's master output; the score goes through its own bus
 * so the two sliders are independent and a mood change can crossfade.
 */
export class DeskSound {
  private player: ArcadeSound | null = null
  private bus: GainNode | null = null
  private mix: DeskMix = { music: 0.5, effects: 0.65, muted: false }
  private mood: DeskMood = 'lobby'
  private playing: DeskMood | null = null
  private hidden = false
  private swap: ReturnType<typeof setTimeout> | null = null

  constructor(
    private create: (muted?: boolean) => ArcadeSound = createArcadeSound,
  ) {}

  /** Not muted and the tab is visible. */
  get audible(): boolean {
    return !this.mix.muted && !this.hidden
  }

  /** The loop now playing (or fading in), or null when the score is silent. */
  get nowPlaying(): DeskMood | null {
    return this.playing
  }

  get unlocked(): boolean {
    return !!this.bus
  }

  get levels(): Readonly<DeskMix> {
    return this.mix
  }

  /**
   * Start audio from a player gesture. Never creates an AudioContext while
   * muted or hidden; returns whether sound is ready.
   */
  unlock(): boolean {
    if (!this.audible) return false
    try {
      this.player ??= this.create(false)
      this.player.unlock()
      const context = this.player.context()
      if (!context) return false
      if (context.state === 'suspended') void context.resume().catch(() => {})
      if (!this.bus) {
        this.bus = context.createGain()
        this.bus.gain.value = 0
        this.bus.connect(context.destination)
        this.player.routeMusic(this.bus)
      }
      this.sync()
      return true
    } catch {
      this.dispose()
      return false
    }
  }

  setMix(mix: DeskMix): void {
    this.mix = { ...mix }
    this.sync()
  }

  setMood(mood: DeskMood): void {
    this.mood = mood
    this.sync()
  }

  setHidden(hidden: boolean): void {
    this.hidden = hidden
    this.sync()
  }

  play(cues: readonly DeskCue[]): void {
    const player = this.player
    if (!cues.length || !player || !this.bus || !this.audible) return
    if (this.mix.effects <= 0) return
    try {
      const notes = deskCueSequence(cues)
      player.playNotes(notes)
      if (cues.some((cue) => DUCKING_CUES.includes(cue)))
        this.duck(
          notes.reduce((end, n) => Math.max(end, (n.at ?? 0) + n.dur), 0),
        )
    } catch {
      // A sound that cannot play never interrupts the game.
    }
  }

  dispose(): void {
    this.clearSwap()
    try {
      this.player?.dispose()
      this.bus?.disconnect()
    } catch {
      // Already closed.
    }
    this.player = null
    this.bus = null
    this.playing = null
  }

  private musicLevel(): number {
    return MUSIC_SCALE * this.mix.music
  }

  private clearSwap(): void {
    if (this.swap) clearTimeout(this.swap)
    this.swap = null
  }

  private ramp(to: number, seconds: number, from?: number): void {
    const bus = this.bus
    const context = this.player?.context()
    if (!bus || !context) return
    const now = context.currentTime
    bus.gain.cancelScheduledValues(now)
    bus.gain.setValueAtTime(from ?? bus.gain.value, now)
    bus.gain.linearRampToValueAtTime(to, now + seconds)
  }

  private duck(seconds: number): void {
    const bus = this.bus
    const context = this.player?.context()
    if (!bus || !context || !this.playing) return
    const now = context.currentTime
    const level = this.musicLevel()
    bus.gain.cancelScheduledValues(now)
    bus.gain.setValueAtTime(bus.gain.value, now)
    bus.gain.linearRampToValueAtTime(level * DUCK_LEVEL, now + 0.05)
    bus.gain.setValueAtTime(level * DUCK_LEVEL, now + seconds)
    bus.gain.linearRampToValueAtTime(level, now + seconds + 0.6)
  }

  private start(mood: DeskMood): void {
    this.player?.startMusic(DESK_MUSIC[mood])
    this.playing = mood
    this.ramp(this.musicLevel(), MUSIC_FADE_IN, 0)
  }

  private sync(): void {
    const player = this.player
    if (!player || !this.bus) return
    player.setMuted(!this.audible)
    player.setVolume(this.audible ? EFFECTS_SCALE * this.mix.effects : 0)
    if (!this.audible || this.mix.music <= 0) {
      this.clearSwap()
      if (this.playing) player.stopMusic()
      this.playing = null
      this.ramp(0, 0.05)
      return
    }
    if (this.playing === this.mood) {
      if (!this.swap) this.ramp(this.musicLevel(), 0.2)
      return
    }
    this.clearSwap()
    if (!this.playing) {
      this.start(this.mood)
      return
    }
    // Fade the old loop out, then bring the new one in.
    this.playing = this.mood
    this.ramp(0, MUSIC_FADE_OUT)
    const mood = this.mood
    this.swap = setTimeout(() => {
      this.swap = null
      if (this.audible && this.mood === mood) this.start(mood)
    }, MUSIC_FADE_OUT * 1000)
  }
}
