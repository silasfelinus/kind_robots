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
import type { StageMusic } from '../stage-clock'
import { Timing, beatOf } from './landmarks'
import type { ActId, Landmark, Marks } from './landmarks'
import { NAM_SONGS } from './music'

export type NamPlace =
  | 'hall'
  | 'quiet'
  | 'treeline'
  | 'marsh'
  | 'village'
  | 'dark'
  | 'finale'
  /** Backstage, before; and the empty hall, after. */
  | 'wing'
  | 'bare'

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
  id: ActId
  song: HeroSong
  /** Said on the programme and as the scene opens. */
  place: string
  places: readonly { beat: number; place: NamPlace }[]
  cues: readonly BodyCue[]
  /** A blink of somewhere else, there and gone. */
  glimpses: readonly { beat: number; place: NamPlace }[]
  /** Where something lands: beat, how far left or right, how near, 0 to 1. */
  blasts: readonly { beat: number; side: number; near: number }[]
  /** Lights that go up and hang there. */
  flares?: readonly number[]
  /** The lights of the place itself: how far up, and how many beats it takes. */
  lights?: readonly { beat: number; house: number; beats: number }[]
}

/** A recording to play an act to, and what is known about it. */
export type Performance = {
  music?: StageMusic
  /** Seconds from its start to each landmark. */
  marks?: Marks
  /** Seconds until it is over. */
  length?: number
  chart?: HeroChart
}

const song = (id: ActId) => NAM_SONGS.find((s) => s.id === `nam-${id}`)!
const cue = (
  beat: number,
  move: BodyMove,
  length = 2,
  from: HeroLevel = 'easy',
): BodyCue => ({ beat, move, length, from })
/** So many bars and beats after a landmark. */
const after =
  <A extends ActId>(act: A) =>
  (mark: Landmark<A>, bars = 0, beats = 0) =>
    beatOf(act, mark, bars * (act === 'perimeter' ? 3 : 4) + beats)

const debut = after('debut')
const quiet = after('quiet')
const marsh = after('marsh')
const village = after('village')
const dark = after('perimeter')
const finale = after('finale')

export const MOVEMENTS: readonly Movement[] = [
  {
    id: 'debut',
    song: song('debut'),
    place: 'Carnegie Hall, tonight',
    places: [{ beat: 0, place: 'hall' }],
    cues: [],
    glimpses: [
      { beat: debut('hymn-3'), place: 'quiet' },
      { beat: debut('wrong-drum'), place: 'village' },
      { beat: debut('wrong-drum', 1), place: 'quiet' },
    ],
    blasts: [],
    lights: [
      { beat: debut('hymn-2'), house: 0.86, beats: 4 },
      { beat: debut('wrong-drum'), house: 0.45, beats: 8 },
    ],
  },
  {
    id: 'quiet',
    song: song('quiet'),
    place: 'Somewhere in 1968',
    places: [
      { beat: 0, place: 'quiet' },
      { beat: quiet('found'), place: 'treeline' },
    ],
    cues: [
      cue(quiet('found', 2), 'duck'),
      cue(quiet('run-2'), 'left'),
      cue(quiet('run-2', 2), 'right'),
      cue(quiet('run-2', 3, 2), 'duck', 2, 'medium'),
      cue(quiet('run-3', 1), 'left', 2, 'medium'),
      cue(quiet('run-3', 2), 'duck'),
      cue(quiet('run-3', 3), 'right', 2, 'hard'),
      cue(quiet('run-4'), 'right'),
      cue(quiet('run-4', 1), 'left', 2, 'medium'),
      cue(quiet('run-4', 2), 'duck', 2),
      cue(quiet('run-4', 3), 'left', 2, 'hard'),
      cue(quiet('run-5'), 'left'),
      cue(quiet('run-5', 1), 'right', 2, 'medium'),
      cue(quiet('run-5', 2), 'duck', 4),
      cue(quiet('run-5', 3, 2), 'left', 2, 'medium'),
    ],
    glimpses: [{ beat: quiet('run-4'), place: 'hall' }],
    blasts: [
      { beat: quiet('found'), side: 0.5, near: 0.3 },
      { beat: quiet('run-2'), side: -0.8, near: 0.45 },
      { beat: quiet('run-3'), side: 0.7, near: 0.6 },
      { beat: quiet('run-4'), side: -0.6, near: 0.65 },
      { beat: quiet('run-5'), side: 0.8, near: 0.8 },
      { beat: quiet('chords'), side: -0.5, near: 0.7 },
      { beat: quiet('chords', 1), side: 0.6, near: 0.85 },
      { beat: quiet('last-chord'), side: 0, near: 1 },
    ],
  },
  {
    id: 'marsh',
    song: song('marsh'),
    place: 'The marsh, later that night',
    places: [{ beat: 0, place: 'marsh' }],
    cues: [
      cue(marsh('theme-1', 3), 'under', 3),
      cue(marsh('theme-2', 2), 'under', 3, 'medium'),
      cue(marsh('theme-2', 3), 'under', 3),
      cue(marsh('climb-1', 2), 'under', 4),
      cue(marsh('climb-2', 1), 'under', 3, 'medium'),
      cue(marsh('climb-2', 3), 'under', 4),
      cue(marsh('flood-1', 2), 'under', 4),
      cue(marsh('flood-2'), 'under', 3, 'medium'),
      cue(marsh('flood-2', 2), 'under', 6),
    ],
    glimpses: [{ beat: marsh('turn'), place: 'hall' }],
    // Both are only light on the clouds; at the end nothing moves at all.
    blasts: [
      { beat: marsh('flood-1'), side: -0.7, near: 0.1 },
      { beat: marsh('flood-1', 2), side: 0.6, near: 0.15 },
    ],
  },
  {
    id: 'village',
    song: song('village'),
    place: 'The village',
    places: [{ beat: 0, place: 'village' }],
    cues: [
      cue(village('wrath-1', 1), 'left'),
      cue(village('wrath-1', 3), 'duck'),
      cue(village('wrath-1', 5), 'right'),
      cue(village('wrath-1', 7), 'duck', 4, 'medium'),
      cue(village('verdict-1', 1), 'left'),
      cue(village('verdict-1', 3), 'right', 2, 'medium'),
      cue(village('verdict-1', 5), 'duck'),
      cue(village('verdict-1', 6, 2), 'left', 2, 'hard'),
      cue(village('wrath-2'), 'right'),
      cue(village('wrath-2', 1), 'left', 2, 'medium'),
      cue(village('wrath-2', 2, 2), 'duck'),
      cue(village('wrath-2', 4), 'left', 2, 'hard'),
      cue(village('wrath-2', 5), 'right'),
      cue(village('wrath-2', 6, 2), 'duck', 2, 'medium'),
      cue(village('verdict-2', 1), 'left'),
      cue(village('verdict-2', 2), 'duck', 2, 'hard'),
      cue(village('verdict-2', 3), 'right'),
      cue(village('verdict-2', 4), 'left', 2, 'medium'),
      cue(village('verdict-2', 5), 'duck'),
      cue(village('verdict-2', 6, 2), 'right', 2, 'medium'),
      cue(village('verdict-2', 7, 2), 'duck', 2),
    ],
    glimpses: [
      { beat: village('verdict-1'), place: 'hall' },
      { beat: village('verdict-2'), place: 'hall' },
    ],
    blasts: [
      // Four blows, four roofs.
      { beat: village('hammer-1'), side: 0.7, near: 0.7 },
      { beat: village('hammer-1', 1), side: -0.8, near: 0.6 },
      { beat: village('hammer-1', 2), side: 0.9, near: 0.5 },
      { beat: village('hammer-1', 3), side: -0.4, near: 0.45 },
      { beat: village('verdict-1'), side: -0.7, near: 0.6 },
      { beat: village('hammer-2'), side: 0.8, near: 0.9 },
      { beat: village('hammer-2', 1), side: -0.6, near: 0.8 },
      { beat: village('wrath-2', 4), side: 0.7, near: 0.6 },
      { beat: village('verdict-2'), side: -0.9, near: 0.8 },
      { beat: village('verdict-2', 4), side: 0.8, near: 0.7 },
      { beat: village('hammer-3'), side: -0.5, near: 0.9 },
      { beat: village('hammer-3', 1), side: 0.6, near: 1 },
    ],
    lights: [{ beat: village('last-chord'), house: 0, beats: 1 }],
  },
  {
    id: 'perimeter',
    song: song('perimeter'),
    place: 'The edge of the light',
    places: [{ beat: 0, place: 'dark' }],
    cues: [
      cue(dark('ride-1', 2), 'duck', 2),
      cue(dark('ride-1', 4), 'left', 2, 'medium'),
      cue(dark('ride-1', 6), 'right', 2),
      cue(dark('ride-2', 1), 'duck', 2),
      cue(dark('ride-2', 3), 'left', 2),
      cue(dark('ride-2', 5), 'right', 2, 'medium'),
      cue(dark('ride-2', 6), 'duck', 2),
      cue(dark('press', 1), 'left', 2, 'medium'),
      cue(dark('press', 2), 'duck', 2),
    ],
    glimpses: [{ beat: dark('ride-2'), place: 'hall' }],
    blasts: [
      { beat: dark('ride-2'), side: 0.8, near: 0.2 },
      { beat: dark('ride-2', 4), side: -0.8, near: 0.25 },
      { beat: dark('press'), side: 0.3, near: 0.35 },
    ],
    // One to a phrase, and the last goes out over nothing.
    flares: [
      dark('gallop', 1),
      dark('ride-1'),
      dark('ride-1', 4),
      dark('ride-2', 1),
      dark('ride-2', 5),
      dark('press', 1),
    ],
    lights: [{ beat: dark('stop'), house: 0.5, beats: 6 }],
  },
  {
    id: 'finale',
    song: song('finale'),
    place: 'Carnegie Hall, and everywhere else',
    places: [
      { beat: 0, place: 'finale' },
      { beat: finale('silence'), place: 'hall' },
    ],
    cues: [
      cue(finale('stair', 2), 'duck'),
      cue(finale('charge-1', 2), 'left', 2, 'medium'),
      cue(finale('charge-1', 3), 'right'),
      cue(finale('charge-2', 2), 'duck'),
      cue(finale('charge-2', 3), 'left'),
      cue(finale('charge-3', 1), 'right', 2, 'medium'),
      cue(finale('charge-3', 2), 'duck'),
    ],
    glimpses: [
      { beat: finale('stair', 3, 2), place: 'village' },
      { beat: finale('charge-2'), place: 'treeline' },
      { beat: finale('charge-3'), place: 'marsh' },
    ],
    blasts: [
      ...[0, 2, 4, 6, 8, 10, 12, 14].map((beat, i) => ({
        beat: finale('stair', 0, beat),
        side: i % 2 ? 0.8 : -0.8,
        near: 0.4 + i * 0.06,
      })),
      ...(['charge-2', 'charge-3'] as const).flatMap((mark) =>
        [0, 1, 2, 3].map((bar) => ({
          beat: finale(mark, bar),
          side: bar % 2 ? 0.9 : -0.9,
          near: 0.6,
        })),
      ),
      // Sixteen cannon: spaced, and then the quick last four.
      ...[0, 2, 4, 6, 8, 10, 12, 13, 14, 15].map((beat, i) => ({
        beat: finale('cannons', 0, beat),
        side: i % 2 ? 0.7 : -0.7,
        near: 0.9,
      })),
      { beat: finale('final-1'), side: -0.4, near: 1 },
      { beat: finale('final-2'), side: 0.4, near: 1 },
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
  readonly timing: Timing
  readonly chart: HeroChart
  /** Seconds the music lasts. */
  readonly length: number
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
  private readonly last: number

  constructor(
    movement: Movement,
    level: HeroLevel,
    speed = 1,
    { marks, length, chart }: Performance = {},
  ) {
    const { song } = movement
    this.movement = movement
    this.timing = new Timing(song, movement.id, marks)
    const seconds = (beat: number) => this.timing.at(beat) / speed
    this.length = length ?? seconds(song.beats)
    this.chart = chart ?? this.written(level, speed)
    this.run = new HeroRun(this.chart)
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
    this.last = movement.id === 'finale' ? this.chart.notes.length - 1 : -1
  }
  /** The written part, wherever the recording has put its beats. */
  private written(level: HeroLevel, speed: number): HeroChart {
    const chart = chartForSong(this.movement.song, level, speed, 'triangle')
    const heard = (time: number) => this.timing.heard(time * speed) / speed
    return {
      ...chart,
      duration: this.length,
      notes: chart.notes.map((note) => ({
        ...note,
        time: heard(note.time),
        roll: note.roll && heard(note.time + note.roll) - heard(note.time),
      })),
    }
  }

  /** The very last ting of the night waits for him: when it is due, if it does. */
  get waits(): number | null {
    return this.last < 0 || this.run.judged[this.last]
      ? null
      : this.chart.notes[this.last]!.time
  }
  /** He never struck it, so it settles on its stand and rings by itself. */
  ringLast(): NightEvent | null {
    const { waits } = this
    if (waits === null) return null
    const { lane } = this.chart.notes[this.last]!
    this.run.strike(lane, waits)
    return { kind: 'helped', lane }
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

  tick(now: number, pose: Pose): { missed: number[]; events: NightEvent[] } {
    const events: NightEvent[] = []
    const at = Math.min(now, this.waits ?? now)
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

  strike(side: number, now: number): NightStrike {
    this.played = true
    const { waits } = this
    // Any side will do for the last one, whenever he is ready.
    const ready = waits !== null && now >= waits - WINDOWS.good
    const lane = ready ? this.chart.notes[this.last]!.lane : side
    const at = ready ? Math.min(now, waits) : now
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
