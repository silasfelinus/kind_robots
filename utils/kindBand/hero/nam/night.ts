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
import type { HallCues } from './hall'
import { Timing, mark } from './landmarks'
import type { Landmark, Marks, NamAct } from './landmarks'
import { NAM_SONGS } from './music'
import { NoiseMeter, OrchestraMeter, endingFor, shareOf } from './stakes'
import type { EndingId, StopReason, Warning } from './stakes'

export type NamPlace =
  | 'hall'
  | 'quiet'
  | 'treeline'
  | 'marsh'
  | 'village'
  | 'dark'
  | 'finale'
  /** Backstage, before; and the empty hall, after. */
  | 'backstage'
  | 'afterwards'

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
  id: NamAct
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
  /**
   * The lights of the place itself: how far up, or what the hall is to do, and
   * how many beats it takes over it.
   */
  lights?: readonly {
    beat: number
    beats: number
    house?: number
    hall?: HallCues
  }[]
}

/** What is known about a recording that does not keep the written time. */
export type Reading = {
  /** Seconds from its start to each landmark. */
  marks?: Marks
  /** Seconds until it is over. */
  length?: number
  chart?: HeroChart
}

const song = (id: NamAct) => NAM_SONGS.find((s) => s.id === `nam-${id}`)!
const cue = (
  beat: number,
  move: BodyMove,
  length = 2,
  from: HeroLevel = 'easy',
): BodyCue => ({ beat, move, length, from })
const blast = (beat: number, side: number, near: number) => ({
  beat,
  side,
  near,
})

const run = (bars: number, beats = 0) => mark('quiet', 'found', bars, beats)
const lake = (name: Landmark<'marsh'>, bars = 0) => mark('marsh', name, bars)
const fire = (name: Landmark<'village'>, bars = 0, beats = 0) =>
  mark('village', name, bars, beats)
const dark = (name: Landmark<'perimeter'>, bars = 0) =>
  mark('perimeter', name, bars)
const last = (name: Landmark<'finale'>, bars = 0, beats = 0) =>
  mark('finale', name, bars, beats)

export const MOVEMENTS: readonly Movement[] = [
  {
    id: 'debut',
    song: song('debut'),
    place: 'Carnegie Hall, tonight',
    places: [{ beat: 0, place: 'hall' }],
    cues: [],
    glimpses: [
      { beat: mark('debut', 'hymn-3'), place: 'quiet' },
      { beat: mark('debut', 'wrong-drum'), place: 'village' },
      { beat: mark('debut', 'wrong-drum', 1), place: 'quiet' },
    ],
    blasts: [],
    lights: [
      { beat: mark('debut', 'hymn-2'), hall: { ring: 1 }, beats: 4 },
      { beat: mark('debut', 'hymn-4'), hall: { mist: 1 }, beats: 16 },
      { beat: mark('debut', 'wrong-drum'), hall: { house: 1 }, beats: 8 },
    ],
  },
  {
    id: 'quiet',
    song: song('quiet'),
    place: 'Somewhere in 1968',
    places: [
      { beat: 0, place: 'quiet' },
      { beat: run(0), place: 'treeline' },
    ],
    cues: [
      cue(run(2), 'duck'),
      cue(run(5), 'left'),
      cue(run(7), 'right', 2, 'hard'),
      cue(run(8), 'right'),
      cue(run(11), 'duck', 2, 'medium'),
      cue(run(13), 'left'),
      cue(run(15), 'right', 2, 'hard'),
      cue(run(16), 'duck'),
      cue(run(18), 'left', 2, 'medium'),
      cue(run(20), 'right'),
      cue(run(22), 'left', 2, 'hard'),
      cue(run(23), 'duck', 4),
      cue(run(25), 'right', 2, 'medium'),
      cue(run(27), 'left'),
      cue(run(29), 'duck', 2, 'hard'),
      cue(run(30), 'duck'),
      cue(run(32), 'right'),
      cue(run(34), 'left', 2, 'medium'),
      cue(run(36), 'duck'),
      cue(run(38), 'left', 2, 'hard'),
      cue(run(39), 'left', 4),
      cue(run(41), 'right', 2, 'medium'),
      cue(run(43), 'duck', 4),
      cue(run(45), 'left'),
      cue(run(47), 'right', 4, 'medium'),
    ],
    glimpses: [{ beat: mark('quiet', 'run-4'), place: 'hall' }],
    blasts: [
      blast(run(0), 0.5, 0.3),
      blast(run(4), -0.8, 0.4),
      blast(run(8), 0.7, 0.45),
      blast(run(16), -0.6, 0.55),
      blast(run(20), 0.9, 0.5),
      blast(run(24), 0.7, 0.6),
      blast(run(32), -0.8, 0.65),
      blast(run(36), 0.6, 0.6),
      blast(run(40), 0.8, 0.8),
      blast(run(44), -0.7, 0.7),
      blast(mark('quiet', 'chords'), -0.5, 0.7),
      blast(mark('quiet', 'chords', 1), 0.6, 0.85),
      blast(mark('quiet', 'last-chord'), 0, 1),
    ],
  },
  {
    id: 'marsh',
    song: song('marsh'),
    place: 'The marsh, later that night',
    places: [{ beat: 0, place: 'marsh' }],
    cues: [
      cue(lake('theme-1', 3), 'under', 3),
      cue(lake('theme-2', 2), 'under', 3, 'medium'),
      cue(lake('theme-2', 3), 'under', 3),
      cue(lake('climb-1', 2), 'under', 4),
      cue(lake('climb-2', 1), 'under', 3, 'medium'),
      cue(lake('climb-2', 3), 'under', 4),
      cue(lake('flood-1', 2), 'under', 4),
      cue(lake('flood-2'), 'under', 3, 'medium'),
      cue(lake('flood-2', 2), 'under', 6),
      cue(lake('climb-2b', 1), 'under', 3, 'medium'),
      cue(lake('climb-2b', 3), 'under', 4),
      cue(lake('flood-2b', 1), 'under', 4),
    ],
    glimpses: [
      { beat: lake('turn'), place: 'hall' },
      { beat: lake('turn-b'), place: 'hall' },
    ],
    // All of them only light on the clouds; at the end nothing moves at all.
    blasts: [
      blast(lake('flood-1'), -0.7, 0.1),
      blast(lake('flood-1', 2), 0.6, 0.15),
      blast(lake('climb-2b'), 0.8, 0.12),
    ],
  },
  {
    id: 'village',
    song: song('village'),
    place: 'The village',
    places: [{ beat: 0, place: 'village' }],
    cues: [
      cue(fire('wrath-1', 1), 'left'),
      cue(fire('wrath-1', 3), 'duck'),
      cue(fire('wrath-1', 5), 'right'),
      cue(fire('wrath-1', 7), 'duck', 4, 'medium'),
      cue(fire('wrath-1b', 1), 'right'),
      cue(fire('wrath-1b', 3), 'left', 2, 'medium'),
      cue(fire('wrath-1b', 5), 'duck'),
      cue(fire('wrath-1b', 7), 'right', 4, 'hard'),
      cue(fire('verdict-1', 1), 'left'),
      cue(fire('verdict-1', 3), 'right', 2, 'medium'),
      cue(fire('verdict-1', 5), 'duck'),
      cue(fire('verdict-1', 6, 2), 'left', 2, 'hard'),
      cue(fire('wrath-2'), 'right'),
      cue(fire('wrath-2', 1), 'left', 2, 'medium'),
      cue(fire('wrath-2', 2, 2), 'duck'),
      cue(fire('wrath-2', 4), 'left', 2, 'hard'),
      cue(fire('wrath-2', 5), 'right'),
      cue(fire('wrath-2', 6, 2), 'duck', 2, 'medium'),
      cue(fire('verdict-2', 1), 'left'),
      cue(fire('verdict-2', 2), 'duck', 2, 'hard'),
      cue(fire('verdict-2', 3), 'right'),
      cue(fire('verdict-2', 4), 'left', 2, 'medium'),
      cue(fire('verdict-2', 5), 'duck'),
      cue(fire('verdict-2', 6, 2), 'right', 2, 'medium'),
      // Under the smoke, for as long as the voices are down.
      cue(fire('tremor', 1), 'duck', 6),
      cue(fire('tremor', 4), 'duck', 6, 'medium'),
      cue(fire('hammer-3', 1, 2), 'left', 2, 'hard'),
      cue(fire('hammer-3', 2, 2), 'right'),
    ],
    glimpses: [
      { beat: fire('verdict-1'), place: 'hall' },
      { beat: fire('verdict-2'), place: 'hall' },
    ],
    blasts: [
      // Four blows, four roofs.
      blast(fire('hammer-1'), 0.7, 0.7),
      blast(fire('hammer-1', 1), -0.8, 0.6),
      blast(fire('hammer-1', 2), 0.9, 0.5),
      blast(fire('hammer-1', 3), -0.4, 0.45),
      blast(fire('wrath-1b'), -0.9, 0.5),
      blast(fire('wrath-1b', 4), 0.8, 0.55),
      blast(fire('verdict-1'), -0.7, 0.6),
      blast(fire('hammer-2'), 0.8, 0.9),
      blast(fire('hammer-2', 1), -0.6, 0.8),
      blast(fire('wrath-2', 4), 0.7, 0.6),
      blast(fire('verdict-2'), -0.9, 0.8),
      blast(fire('verdict-2', 4), 0.8, 0.7),
      blast(fire('hammer-3'), 0.7, 0.8),
      blast(fire('hammer-3', 1), -0.5, 0.9),
      blast(fire('hammer-3', 2), 0.6, 1),
    ],
    lights: [{ beat: fire('last-chord'), house: 0, beats: 1 }],
  },
  {
    id: 'perimeter',
    song: song('perimeter'),
    place: 'The edge of the light',
    places: [{ beat: 0, place: 'dark' }],
    cues: [
      cue(dark('ride-1', 2), 'duck'),
      cue(dark('ride-1', 4), 'left', 2, 'medium'),
      cue(dark('ride-1', 6), 'right'),
      cue(dark('gallop-b', 1), 'duck'),
      cue(dark('gallop-b', 3), 'left', 2, 'hard'),
      cue(dark('ride-2', 1), 'duck'),
      cue(dark('ride-2', 3), 'left'),
      cue(dark('ride-2', 5), 'right', 2, 'medium'),
      cue(dark('ride-2', 6), 'duck'),
      cue(dark('ride-2b', 1), 'left'),
      cue(dark('ride-2b', 3), 'right', 2, 'medium'),
      cue(dark('ride-2b', 5), 'duck'),
      cue(dark('ride-2b', 7), 'left', 2, 'hard'),
      cue(dark('press', 1), 'left', 2, 'medium'),
      cue(dark('press', 3), 'duck'),
    ],
    glimpses: [{ beat: dark('ride-2'), place: 'hall' }],
    blasts: [
      blast(dark('ride-1'), -0.6, 0.15),
      blast(dark('ride-2'), 0.8, 0.2),
      blast(dark('ride-2', 4), -0.8, 0.25),
      blast(dark('ride-2b'), 0.7, 0.3),
      blast(dark('ride-2b', 4), -0.5, 0.3),
      blast(dark('press'), 0.3, 0.35),
    ],
    // One to a phrase, and the last goes out over nothing.
    flares: [
      dark('gallop', 1),
      dark('ride-1', 1),
      dark('ride-1', 4),
      dark('gallop-b', 1),
      dark('ride-2', 1),
      dark('ride-2', 5),
      dark('ride-2b', 1),
      dark('ride-2b', 5),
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
      { beat: last('silence'), place: 'hall' },
    ],
    cues: [
      cue(last('stair', 2), 'left', 2, 'medium'),
      cue(last('stair-b', 2), 'duck'),
      cue(last('bells-1b', 2), 'left', 2, 'medium'),
      cue(last('bells-2', 2), 'right', 2, 'medium'),
      cue(last('charge-1', 2), 'left', 2, 'medium'),
      cue(last('charge-1', 3), 'right'),
      cue(last('charge-2', 2), 'duck'),
      cue(last('charge-2', 3), 'left'),
      cue(last('charge-3', 1), 'right', 2, 'medium'),
      cue(last('charge-3', 2), 'duck'),
    ],
    glimpses: [
      { beat: last('bells-1', 0, -2), place: 'village' },
      { beat: last('charge-2'), place: 'treeline' },
      { beat: last('charge-3'), place: 'marsh' },
    ],
    blasts: [
      ...[0, 1, 2, 3].map((bar, i) =>
        blast(last('stair', bar), i % 2 ? 0.8 : -0.8, 0.35 + i * 0.04),
      ),
      ...[0, 2, 4, 6, 8, 10, 12, 14].map((beats, i) =>
        blast(last('stair-b', 0, beats), i % 2 ? 0.8 : -0.8, 0.4 + i * 0.06),
      ),
      ...[0, 1, 2, 3, 4, 5, 6, 7].map((bar, i) =>
        blast(last('charge-2', bar), i % 2 ? 0.9 : -0.9, 0.6),
      ),
      // Spaced, and then the quick last four.
      ...[0, 2, 4, 6, 8, 10, 12, 13, 14, 15].map((beats, i) =>
        blast(last('cannons', 0, beats), i % 2 ? 0.7 : -0.7, 0.9),
      ),
      blast(last('final-1'), -0.4, 1),
      blast(last('final-2'), 0.4, 1),
    ],
    // The hall comes up through the village, and its fires are chandeliers.
    lights: [
      { beat: last('stair'), hall: { rise: 1 }, beats: 30 },
      { beat: last('bells-2b'), hall: { gold: 1 }, beats: 20 },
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
  /** Too much noise in the dark: Sully ought to say so. */
  | { kind: 'warned'; of: Warning }
  /** They have heard enough, or the orchestra has. */
  | { kind: 'stopped'; why: StopReason }

/** Out there nobody is counting too carefully: an extra ting is a ting. */
export type NightStrike = StrikeOutcome | { kind: 'extra'; points: number }

const CLEAR_POINTS = 150
const EXTRA_POINTS = 10
const EXTRA_GAP = 0.07
/** Closer together than this they are not tings but banging, and it puts the orchestra off. */
const BANGING = 0.45
const PUT_OFF = { banging: 0.02, stray: 0.04 } as const
/** A stray this near a written note was only a clumsy one. */
const CLUMSY_WITHIN = 0.4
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
  /** How sure of him the orchestra is. It stops when they are not. */
  readonly orchestra: OrchestraMeter
  /** How much of him the treeline has heard, for as long as he has to be quiet. */
  readonly noise: NoiseMeter | null
  /** Seconds of music that each note stands for. */
  readonly shares: readonly number[]
  /** How many times this act has broken off tonight, or would have. */
  stops = 0
  /** How steady he is, 0 to 1. It never ends the song; it only gets darker. */
  nerve = 0.8
  flinches = 0
  clears = 0
  extras = 0
  /** Whether he has struck it himself, even once. */
  played = false
  private lastExtra = Number.NEGATIVE_INFINITY
  private lastTick = Number.NaN
  private readonly late: number[] = []
  /** Until when he has to be quiet. */
  private readonly quietUntil: number
  /** It broke off, and he is playing on: the next time has to be earned. */
  private over = false
  private readonly rings: number[]
  private readonly last: number

  constructor(
    movement: Movement,
    level: HeroLevel,
    speed = 1,
    { marks, length, chart }: Reading = {},
  ) {
    const { song } = movement
    this.movement = movement
    this.timing = new Timing(song, movement.id, marks)
    const seconds = (beat: number) => this.timing.at(beat) / speed
    this.length = length ?? seconds(song.beats)
    this.chart = chart ?? this.written(level, speed)
    this.run = new HeroRun(this.chart)
    this.shares = shareOf(this.chart.notes)
    this.orchestra = new OrchestraMeter(this.chart.notes, level)
    const dark = movement.id === 'quiet'
    this.noise = dark ? new NoiseMeter() : null
    this.quietUntil = dark ? seconds(mark('quiet', 'found')) : -Infinity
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

  /** Whether he still has to be quiet. */
  hiding(at: number) {
    return at < this.quietUntil
  }
  /** What the microphone hears of the room he is really in. */
  hear(loud: number, seconds: number, at: number) {
    if (this.hiding(at)) this.noise?.room(loud, seconds)
  }
  /** Both meters, and whether either has had enough. */
  private weigh(at: number): NightEvent[] {
    const { noise, orchestra } = this
    const seconds = Math.min(0.25, Math.max(0, at - this.lastTick)) || 0
    this.lastTick = at
    const events: NightEvent[] = []
    const of = noise?.tick(seconds)
    const hiding = this.hiding(at)
    if (of && hiding) events.push({ kind: 'warned', of })
    const why =
      noise?.full && hiding
        ? 'noise'
        : orchestra.gone && !this.run.finished
          ? 'orchestra'
          : null
    if (!why) {
      this.over &&= orchestra.level < 0.35
      return events
    }
    if (why === 'noise') noise!.settle()
    else if (this.over) return events
    else this.over = true
    this.stops++
    return [...events, { kind: 'stopped', why }]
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
      this.orchestra.hit(note, false)
      events.push({ kind: 'helped', lane })
    }
    const missed = [...this.late.splice(0), ...this.run.tick(at)]
    if (missed.length) this.steady(-0.03 * missed.length)
    for (const note of missed) this.orchestra.miss(note)
    events.push(...this.weigh(at))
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
    // What went by since the last frame is told with the next one.
    this.late.push(...this.run.tick(at))
    const outcome = this.run.strike(lane, at)
    if (outcome.kind === 'stray' && this.wild) {
      const points =
        at - this.lastExtra < EXTRA_GAP ? 0 : EXTRA_POINTS * this.run.multiplier
      // In the last act he may be as loud as he wants.
      if (at - this.lastExtra < BANGING && this.movement.id !== 'finale')
        this.orchestra.off(PUT_OFF.banging)
      this.lastExtra = at
      this.extras++
      const { tally } = this.run
      this.run.tally = { ...tally, combo, score: tally.score + points }
      return { kind: 'extra', points }
    }
    if (outcome.kind === 'stray') {
      const near = this.chart.notes.some(
        (note) => Math.abs(note.time - at) < CLUMSY_WITHIN,
      )
      if (this.hiding(at)) this.noise?.stray(near)
      else this.orchestra.off(PUT_OFF.stray)
    }
    if (outcome.kind === 'hit') {
      const perfect = outcome.judgement === 'perfect'
      this.steady(perfect ? 0.014 : 0.007)
      this.orchestra.hit(outcome.index, perfect)
      if (this.hiding(at)) this.noise?.written(perfect)
    }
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
  /** How many times it broke off, or would have if it could. */
  stops: number
  ending: EndingId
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
  let stops = 0
  for (const night of runs) {
    const { tally, chart } = night.run
    score += tally.score
    total += chart.notes.length
    right += tally.counts.perfect + tally.counts.good * 0.5
    perfect += tally.counts.perfect
    bestCombo = Math.max(bestCombo, tally.bestCombo)
    clears += night.clears
    flinches += night.flinches
    stops += night.stops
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
    stops,
    ending: endingFor({ played, stars, stops }),
  }
}
