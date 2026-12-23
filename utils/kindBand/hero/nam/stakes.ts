// What there is to lose, and what there is to win. The orchestra stays with
// him for as long as he plays what is written; in the dark a second meter
// fills with everything else that makes a noise; and the longer he keeps time,
// the brighter the night burns. How it all went decides how it ends. Pure.
import type { HeroLevel } from '../instruments'

const clamp = (value: number, low = 0, high = 1) =>
  Math.min(high, Math.max(low, value))

/** Seconds of music each note stands for: half the way to the notes around it. */
export function shareOf(notes: readonly { time: number }[]): number[] {
  return notes.map(({ time }, i) => {
    const before = notes[i - 1]?.time
    const after = notes[i + 1]?.time
    const gaps: number[] = []
    if (before !== undefined) gaps.push(time - before)
    if (after !== undefined) gaps.push(after - time)
    return gaps.length
      ? gaps.reduce((sum, gap) => sum + gap, 0) / gaps.length
      : 4
  })
}

// ------------------------------------------------------------ the orchestra

/** So long without a note empties a full meter, where the notes come quickly. */
const PATIENCE = 14
/** Where they come slowly, it is so many notes instead. */
const FEWEST = 5
const MOST = 22
const STRICTNESS: Record<HeroLevel, number> = {
  easy: 0.8,
  medium: 1,
  hard: 1.1,
}
export const ORCHESTRA_OPENS = 0.7
/** Below this they begin to lose their place, and it can be heard. */
export const UNSURE = 0.3

export class OrchestraMeter {
  /** How sure of him they are, 0 to 1. At 0 they stop. */
  level = ORCHESTRA_OPENS
  private readonly worth: readonly number[]
  private readonly strict: number

  constructor(notes: readonly { time: number }[], level: HeroLevel) {
    this.worth = shareOf(notes).map((seconds) =>
      clamp(seconds / PATIENCE, 1 / MOST, 1 / FEWEST),
    )
    this.strict = STRICTNESS[level]
  }
  hit(note: number, perfect: boolean) {
    this.move(this.worth[note]! * (perfect ? 1 : 0.65))
  }
  miss(note: number) {
    this.move(-this.worth[note]! * this.strict)
  }
  /** Something that was not in the score. */
  off(by: number) {
    this.move(-by)
  }
  get gone() {
    return this.level <= 0
  }
  private move(by: number) {
    this.level = clamp(this.level + by)
    if (this.level < 1e-6) this.level = 0
  }
}

// ---------------------------------------------------------------- the noise

/** Who has to be told, and how urgently. */
export type Warning = 'loud' | 'room' | 'last'

const STRAY = 0.24
/** One that was meant for a written note, and only came at the wrong time. */
const CLUMSY = 0.12
const WRITTEN = { perfect: 0.06, good: 0.09 } as const
/** Tings that are in the music can never fill it past this by themselves. */
const WRITTEN_MOST = 0.3
/** A room at full volume fills an empty meter in this many seconds. */
const ROOM_SECONDS = 2.2
const FADES = 0.055
const FIRST = 0.35
const LAST = 0.75
/** It stops just short of full until he has been told, and has had this long. */
const FAIR = 1.4
const SHORT_OF = 0.96

export class NoiseMeter {
  /** How much of it the trees have heard, 0 to 1. */
  level = 0
  private from: 'loud' | 'room' = 'loud'
  private toldFirst = false
  private toldLast = false
  /** Seconds since he was last told, or none if he never was. */
  private since: number | null = null

  written(perfect: boolean) {
    const by = perfect ? WRITTEN.perfect : WRITTEN.good
    this.level = Math.max(this.level, Math.min(WRITTEN_MOST, this.level + by))
  }
  stray(clumsy: boolean) {
    this.from = 'loud'
    this.add(clumsy ? CLUMSY : STRAY)
  }
  /** What the microphone makes of the player's own room, 0 to 1. */
  room(loud: number, seconds: number) {
    if (loud <= 0) return
    this.from = 'room'
    this.add((clamp(loud) * seconds) / ROOM_SECONDS)
  }
  private add(by: number) {
    this.level = Math.min(this.fair ? 1 : SHORT_OF, this.level + by)
  }
  private get fair() {
    return this.since !== null && this.since >= FAIR
  }
  /** Sully has got a warning out. */
  told() {
    this.since = 0
  }
  /** Time passes, and it fades. Returns what he ought to be warned of now. */
  tick(seconds: number): Warning | null {
    if (this.since !== null) this.since += seconds
    if (this.full) return null
    this.level = Math.max(0, this.level - FADES * seconds)
    if (this.level < FIRST * 0.6) this.toldFirst = false
    if (this.level < LAST * 0.7) this.toldLast = false
    if (this.level >= LAST && !this.toldLast) {
      this.toldLast = this.toldFirst = true
      return 'last'
    }
    if (this.level >= FIRST && !this.toldFirst) {
      this.toldFirst = true
      return this.from
    }
    return null
  }
  get full() {
    return this.level >= 1
  }
  /** Going on in spite of it: they have looked round, and seen nothing. */
  settle() {
    this.level = 0.4
  }
}

// ----------------------------------------------------------------- the glow

/** How far the picture may go with him: as it was, further, or all the way. */
export type Build = 'calm' | 'builds' | 'blazes'
export const BUILDS: readonly Build[] = ['calm', 'builds', 'blazes']
const REACH: Record<Build, number> = { calm: 0, builds: 0.62, blazes: 1 }
const PACE: Record<Build, number> = { calm: 0, builds: 1, blazes: 1.5 }
/** Seconds of perfect playing from nothing to everything. */
const FULL_GLOW = 90
/** What one lapse costs, in seconds of good playing. */
const LAPSE = 8
/** Where each step of it begins. */
export const GLOW_STEPS = [0.2, 0.45, 0.7, 0.92] as const

/** Kept through the whole night, from act to act, for as long as he keeps time. */
export class Glow {
  /** How long and how well he has kept it, 0 to 1. */
  kept = 0
  build: Build
  /** The finale is on fire however he got there. */
  floor = 0

  constructor(build: Build) {
    this.build = build
  }
  /** What the picture is to do about it, 0 to 1. */
  get power(): number {
    return Math.max(this.kept, this.floor) * REACH[this.build]
  }
  /** How many steps up he is. */
  get step(): number {
    return this.build === 'calm'
      ? 0
      : GLOW_STEPS.filter((at) => this.kept >= at).length
  }
  hit(seconds: number, perfect: boolean) {
    const by = (Math.min(4, seconds) * (perfect ? 1 : 0.4)) / FULL_GLOW
    this.kept = clamp(this.kept + by * PACE[this.build])
  }
  lapse(seconds = 1) {
    this.kept = clamp(
      this.kept - clamp((seconds * LAPSE) / FULL_GLOW, 0.02, 0.12),
    )
  }
}

// --------------------------------------------------------------- the endings

/** Why an act broke off. */
export type StopReason = 'orchestra' | 'noise'

export type EndingId =
  /** He went home after an act broke off. */
  | 'curtain'
  /** He never struck a note. */
  | 'quiet'
  | 'polite'
  | 'warm'
  | 'standing'
  /** Brilliant, and it never once broke off. */
  | 'encore'
export const ENDINGS: readonly EndingId[] = [
  'curtain',
  'quiet',
  'polite',
  'warm',
  'standing',
  'encore',
]

export function endingFor(night: {
  played: boolean
  stars: number
  /** How many times it broke off, or would have. */
  stops: number
}): Exclude<EndingId, 'curtain'> {
  if (!night.played) return 'quiet'
  if (night.stars < 3) return 'polite'
  if (night.stars < 4) return 'warm'
  return night.stars < 5 || night.stops ? 'standing' : 'encore'
}
