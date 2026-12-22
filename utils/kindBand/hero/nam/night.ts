// Herman's night: which place each part of the music takes him to, what comes
// at him there, and how he holds up. Nobody is hurt and nobody is a target;
// the worst that can happen is that he flinches. Pure and deterministic.
import { chartForSong } from '../chart'
import type { HeroChart } from '../chart'
import type { HeroLevel } from '../instruments'
import { HeroRun } from '../run'
import type { StrikeOutcome } from '../run'
import { WINDOWS } from '../scoring'
import type { HeroSong } from '../songs'
import { beatTime } from '../tempo'
import { NAM_SONGS, QUIET_BARS } from './music'

export type NamPlace =
  'hall' | 'quiet' | 'treeline' | 'marsh' | 'village' | 'dark' | 'finale'

export type BodyMove = 'duck' | 'left' | 'right' | 'under'

export type BodyCue = {
  beat: number
  /** Beats it has to be held. */
  length: number
  move: BodyMove
  /** The gentlest level that has to do this one. */
  from?: HeroLevel
}

export type Movement = {
  id: string
  song: HeroSong
  /** Said on the programme and as the scene opens. */
  place: string
  places: readonly { beat: number; place: NamPlace }[]
  cues: readonly BodyCue[]
  /** A blink of somewhere else, there and gone. */
  glimpses: readonly { beat: number; place: NamPlace }[]
  /** Where something lands: beat, how far left or right, how near, 0 to 1. */
  blasts: readonly { beat: number; side: number; near: number }[]
}

const song = (id: string) => NAM_SONGS.find((s) => s.id === id)!
const bars = (bar: number, extra = 0) => bar * 4 + extra
const cue = (
  beat: number,
  move: BodyMove,
  length = 2,
  from: HeroLevel = 'easy',
): BodyCue => ({ beat, move, length, from })

const RUN = QUIET_BARS

export const MOVEMENTS: readonly Movement[] = [
  {
    id: 'debut',
    song: song('nam-debut'),
    place: 'Carnegie Hall, tonight',
    places: [{ beat: 0, place: 'hall' }],
    cues: [],
    glimpses: [
      { beat: bars(9), place: 'quiet' },
      { beat: bars(13, 2), place: 'village' },
      { beat: bars(15, 2), place: 'quiet' },
    ],
    blasts: [],
  },
  {
    id: 'quiet',
    song: song('nam-quiet'),
    place: 'Somewhere in 1968',
    places: [
      { beat: 0, place: 'quiet' },
      { beat: bars(RUN), place: 'treeline' },
    ],
    cues: [
      cue(bars(RUN + 2), 'duck'),
      cue(bars(RUN + 4), 'left'),
      cue(bars(RUN + 6), 'right'),
      cue(bars(RUN + 7, 2), 'duck', 2, 'medium'),
      cue(bars(RUN + 9), 'left', 2, 'medium'),
      cue(bars(RUN + 10), 'duck'),
      cue(bars(RUN + 11), 'right', 2, 'hard'),
      cue(bars(RUN + 12), 'right'),
      cue(bars(RUN + 13), 'left', 2, 'medium'),
      cue(bars(RUN + 14), 'duck', 2),
      cue(bars(RUN + 15), 'left', 2, 'hard'),
      cue(bars(RUN + 16), 'left'),
      cue(bars(RUN + 17), 'right', 2, 'medium'),
      cue(bars(RUN + 18), 'duck', 4),
      cue(bars(RUN + 19, 2), 'left', 2, 'medium'),
    ],
    glimpses: [{ beat: bars(RUN + 12), place: 'hall' }],
    blasts: [
      { beat: bars(RUN), side: 0.5, near: 0.3 },
      { beat: bars(RUN + 4), side: -0.8, near: 0.45 },
      { beat: bars(RUN + 8), side: 0.7, near: 0.6 },
      { beat: bars(RUN + 12), side: -0.6, near: 0.65 },
      { beat: bars(RUN + 16), side: 0.8, near: 0.8 },
      { beat: bars(RUN + 20), side: -0.5, near: 0.7 },
      { beat: bars(RUN + 21), side: 0.6, near: 0.85 },
      { beat: bars(RUN + 23), side: 0, near: 1 },
    ],
  },
  {
    id: 'marsh',
    song: song('nam-marsh'),
    place: 'The marsh, later that night',
    places: [{ beat: 0, place: 'marsh' }],
    cues: [
      cue(bars(4), 'under', 3),
      cue(bars(7), 'under', 3, 'medium'),
      cue(bars(8), 'under', 3),
      cue(bars(11), 'under', 4),
      cue(bars(14), 'under', 3, 'medium'),
      cue(bars(16), 'under', 4),
      cue(bars(20), 'under', 4),
      cue(bars(22), 'under', 3, 'medium'),
      cue(bars(24), 'under', 6),
    ],
    glimpses: [{ beat: bars(17), place: 'hall' }],
    blasts: [
      { beat: bars(18), side: -0.7, near: 0.1 },
      { beat: bars(26), side: 0.6, near: 0.15 },
    ],
  },
  {
    id: 'village',
    song: song('nam-village'),
    place: 'The village',
    places: [{ beat: 0, place: 'village' }],
    cues: [
      cue(bars(5), 'left'),
      cue(bars(7), 'duck'),
      cue(bars(9), 'right'),
      cue(bars(11), 'duck', 4, 'medium'),
      cue(bars(13), 'left'),
      cue(bars(15), 'right', 2, 'medium'),
      cue(bars(17), 'duck'),
      cue(bars(18, 2), 'left', 2, 'hard'),
      cue(bars(22), 'right'),
      cue(bars(23), 'left', 2, 'medium'),
      cue(bars(24, 2), 'duck'),
      cue(bars(26), 'left', 2, 'hard'),
      cue(bars(27), 'right'),
      cue(bars(28, 2), 'duck', 2, 'medium'),
      cue(bars(31), 'left'),
      cue(bars(32), 'duck', 2, 'hard'),
      cue(bars(33), 'right'),
      cue(bars(34), 'left', 2, 'medium'),
      cue(bars(35), 'duck'),
      cue(bars(36, 2), 'right', 2, 'medium'),
      cue(bars(37, 2), 'duck', 2),
    ],
    glimpses: [
      { beat: bars(12), place: 'hall' },
      { beat: bars(30), place: 'hall' },
    ],
    blasts: [
      { beat: 0, side: 0.7, near: 0.7 },
      { beat: bars(1), side: -0.8, near: 0.6 },
      { beat: bars(2), side: 0.9, near: 0.5 },
      { beat: bars(12), side: -0.7, near: 0.6 },
      { beat: bars(20), side: 0.8, near: 0.9 },
      { beat: bars(21), side: -0.6, near: 0.8 },
      { beat: bars(26), side: 0.7, near: 0.6 },
      { beat: bars(30), side: -0.9, near: 0.8 },
      { beat: bars(34), side: 0.8, near: 0.7 },
      { beat: bars(38), side: -0.5, near: 0.9 },
      { beat: bars(39), side: 0.6, near: 1 },
    ],
  },
  {
    id: 'perimeter',
    song: song('nam-perimeter'),
    place: 'The edge of the light',
    places: [{ beat: 0, place: 'dark' }],
    cues: [
      cue(18, 'duck', 2),
      cue(24, 'left', 2, 'medium'),
      cue(30, 'right', 2),
      cue(39, 'duck', 2),
      cue(45, 'left', 2),
      cue(51, 'right', 2, 'medium'),
      cue(54, 'duck', 2),
      cue(63, 'left', 2, 'medium'),
      cue(66, 'duck', 2),
    ],
    glimpses: [{ beat: 36, place: 'hall' }],
    blasts: [
      { beat: 36, side: 0.8, near: 0.2 },
      { beat: 48, side: -0.8, near: 0.25 },
      { beat: 60, side: 0.3, near: 0.35 },
    ],
  },
  {
    id: 'finale',
    song: song('nam-finale'),
    place: 'Carnegie Hall, and everywhere else',
    places: [
      { beat: 0, place: 'finale' },
      { beat: bars(30), place: 'hall' },
    ],
    cues: [
      cue(bars(2), 'duck'),
      cue(bars(14), 'left', 2, 'medium'),
      cue(bars(15), 'right'),
      cue(bars(18), 'duck'),
      cue(bars(19), 'left'),
      cue(bars(21), 'right', 2, 'medium'),
      cue(bars(22), 'duck'),
    ],
    glimpses: [
      { beat: bars(3, 2), place: 'village' },
      { beat: bars(16), place: 'treeline' },
      { beat: bars(20), place: 'marsh' },
    ],
    blasts: [
      ...[0, 2, 4, 6, 8, 10, 12, 14].map((beat, i) => ({
        beat,
        side: i % 2 ? 0.8 : -0.8,
        near: 0.4 + i * 0.06,
      })),
      ...[16, 17, 18, 19, 20, 21, 22, 23].map((bar, i) => ({
        beat: bars(bar),
        side: i % 2 ? 0.9 : -0.9,
        near: 0.6,
      })),
      ...[0, 1, 2, 3, 4, 5].map((i) => ({
        beat: bars(24) + i * 2,
        side: i % 2 ? 0.7 : -0.7,
        near: 0.9,
      })),
      { beat: bars(28), side: -0.4, near: 1 },
      { beat: bars(29), side: 0.4, near: 1 },
    ],
  },
]

export const placeAt = (movement: Movement, beat: number): NamPlace => {
  let found = movement.places[0]!.place
  for (const { beat: from, place } of movement.places)
    if (beat >= from) found = place
  return found
}

const RANK: Record<HeroLevel, number> = { easy: 0, medium: 1, hard: 2 }

export type TimedCue = {
  move: BodyMove
  time: number
  end: number
  state: 'coming' | 'held' | 'clear' | 'flinched'
}

export type Pose = { lean: -1 | 0 | 1; low: boolean }

export type NightEvent =
  | { kind: 'flinch' | 'clear'; cue: TimedCue; points: number }
  /** Something landed so close that the triangle rang by itself. */
  | { kind: 'helped'; lane: number }

/** Out there nobody is counting too carefully: an extra ting is a ting. */
export type NightStrike = StrikeOutcome | { kind: 'extra'; points: number }

const CLEAR_POINTS = 150
const EXTRA_POINTS = 10
const EXTRA_GAP = 0.07
/** How near something has to land to ring the triangle for him. */
const RINGS_IT = 0.8
/** A moment's grace at each end of a move. */
const GRACE = 0.14

const suits = (move: BodyMove, pose: Pose) =>
  move === 'duck' || move === 'under'
    ? pose.low
    : move === 'left'
      ? pose.lean < 0
      : pose.lean > 0

/** One movement being played: the notes, the body and the nerve. */
export class NightRun {
  readonly movement: Movement
  readonly chart: HeroChart
  readonly run: HeroRun
  readonly cues: TimedCue[]
  /** How steady he is, 0 to 1. It never ends the song; it only gets darker. */
  nerve = 0.8
  flinches = 0
  clears = 0
  extras = 0
  /** Whether he has struck it himself, even once. */
  played = false
  private lastExtra = Number.NEGATIVE_INFINITY
  private readonly rings: number[]

  constructor(movement: Movement, level: HeroLevel, speed = 1) {
    this.movement = movement
    this.chart = chartForSong(movement.song, level, speed, 'triangle')
    this.run = new HeroRun(this.chart)
    const seconds = (beat: number) =>
      beatTime(movement.song.tempo, beat) / speed
    this.cues = movement.cues
      .filter((c) => RANK[c.from ?? 'easy'] <= RANK[level])
      .map((c) => ({
        move: c.move,
        time: seconds(c.beat),
        end: seconds(c.beat + c.length),
        state: 'coming',
      }))
    this.rings = movement.blasts
      .filter((blast) => blast.near >= RINGS_IT)
      .map((blast) => seconds(blast.beat))
  }

  /** Whether tings nobody wrote down are worth having here. */
  get wild() {
    return this.movement.id !== 'debut' && this.movement.id !== 'quiet'
  }

  /** The move that is on its way or being held, if any. */
  next(at: number, within: number): TimedCue | null {
    for (const c of this.cues) {
      if (c.state === 'clear' || c.state === 'flinched') continue
      return c.time - at <= within ? c : null
    }
    return null
  }

  tick(at: number, pose: Pose): { missed: number[]; events: NightEvent[] } {
    const events: NightEvent[] = []
    while (this.rings.length && at > this.rings[0]! + WINDOWS.perfect) {
      const time = this.rings.shift()!
      const note = this.chart.notes.findIndex(
        (n, i) => !this.run.judged[i] && Math.abs(n.time - time) < 0.03,
      )
      if (note < 0 || at > time + WINDOWS.good) continue
      const { lane } = this.chart.notes[note]!
      this.run.strike(lane, at)
      events.push({ kind: 'helped', lane })
    }
    const missed = this.run.tick(at)
    if (missed.length) this.steady(-0.03 * missed.length)
    for (const c of this.cues) {
      if (c.state === 'clear' || c.state === 'flinched') continue
      if (at < c.time + GRACE) break
      if (at >= c.end - GRACE && c.state === 'held') {
        c.state = 'clear'
        this.clears++
        const points = CLEAR_POINTS * this.run.multiplier
        this.run.tally = {
          ...this.run.tally,
          score: this.run.tally.score + points,
        }
        this.steady(0.05)
        events.push({ kind: 'clear', cue: c, points })
      } else if (suits(c.move, pose)) c.state = 'held'
      else {
        c.state = 'flinched'
        this.flinches++
        this.run.tally = { ...this.run.tally, combo: 0 }
        this.steady(-0.2)
        events.push({ kind: 'flinch', cue: c, points: 0 })
      }
    }
    return { missed, events }
  }

  strike(lane: number, at: number): NightStrike {
    this.played = true
    const { combo } = this.run.tally
    const outcome = this.run.strike(lane, at)
    if (outcome.kind === 'stray' && this.wild) {
      const points =
        at - this.lastExtra < EXTRA_GAP ? 0 : EXTRA_POINTS * this.run.multiplier
      this.lastExtra = at
      this.extras++
      const { tally } = this.run
      this.run.tally = { ...tally, combo, score: tally.score + points }
      return { kind: 'extra', points }
    }
    if (outcome.kind === 'hit')
      this.steady(outcome.judgement === 'perfect' ? 0.014 : 0.007)
    return outcome
  }

  /** Spends what the golden passages earned on one slow breath. */
  breathe(): boolean {
    if (!this.run.unleash()) return false
    this.steady(0.5)
    return true
  }

  private steady(by: number) {
    this.nerve = Math.min(1, Math.max(0, this.nerve + by))
  }
}

export type NightResult = {
  score: number
  accuracy: number
  stars: 0 | 1 | 2 | 3 | 4 | 5
  bestCombo: number
  perfect: number
  total: number
  clears: number
  flinches: number
}

/** The whole evening, or as much of it as was played, added up. */
export function sumNight(runs: readonly NightRun[]): NightResult {
  let score = 0
  let right = 0
  let total = 0
  let bestCombo = 0
  let perfect = 0
  let clears = 0
  let flinches = 0
  for (const night of runs) {
    const { tally, chart } = night.run
    score += tally.score
    total += chart.notes.length
    right += tally.counts.perfect + tally.counts.good * 0.5
    perfect += tally.counts.perfect
    bestCombo = Math.max(bestCombo, tally.bestCombo)
    clears += night.clears
    flinches += night.flinches
  }
  const accuracy = right / (total || 1)
  const moves = clears + flinches
  const whole = accuracy * 0.8 + (moves ? clears / moves : 1) * 0.2
  const played = runs.some((night) => night.played)
  const stars = !played
    ? 0
    : whole >= 0.93
      ? 5
      : whole >= 0.82
        ? 4
        : whole >= 0.66
          ? 3
          : whole >= 0.45
            ? 2
            : 1
  return {
    score,
    accuracy,
    stars,
    bestCombo,
    perfect,
    total,
    clears,
    flinches,
  }
}
