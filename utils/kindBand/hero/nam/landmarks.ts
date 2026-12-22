// The named moments of the music. Everything that happens in Herman's night is
// hung on one of these and never on a number of seconds, so a new recording
// moves the whole show with it: it only has to say when each moment comes.
import type { HeroSong } from '../songs'
import { beatTime, timeBeat } from '../tempo'

/** Landmark: the bar it falls on in music.ts, counted from 0. */
export const LANDMARKS = {
  debut: {
    'hymn-1': 1,
    'hymn-2': 5,
    'hymn-3': 9,
    'hymn-4': 13,
    'wrong-drum': 15,
    'last-chord': 17,
  },
  quiet: {
    'creep-1': 1,
    'creep-2': 5,
    'creep-3': 9,
    'creep-4': 13,
    found: 17,
    'run-2': 21,
    'run-3': 25,
    'run-4': 29,
    'run-5': 33,
    chords: 37,
    'last-chord': 40,
  },
  marsh: {
    'theme-1': 1,
    'theme-2': 5,
    'climb-1': 9,
    'climb-2': 13,
    turn: 17,
    'flood-1': 18,
    'flood-2': 22,
    still: 26,
  },
  village: {
    'hammer-1': 0,
    'wrath-1': 4,
    'verdict-1': 12,
    'hammer-2': 20,
    'wrath-2': 22,
    'verdict-2': 30,
    'hammer-3': 38,
    'last-chord': 40,
  },
  perimeter: { gallop: 0, 'ride-1': 4, 'ride-2': 12, press: 20, stop: 24 },
  finale: {
    stair: 0,
    'bells-1': 4,
    'bells-2': 8,
    'charge-1': 12,
    'charge-2': 16,
    'charge-3': 20,
    cannons: 24,
    'final-1': 28,
    'final-2': 29,
    silence: 30,
    ting: 32,
  },
} as const

export type ActId = keyof typeof LANDMARKS
export type Landmark<A extends ActId> = keyof (typeof LANDMARKS)[A] & string
/** Seconds from the start of a recording, by landmark. */
export type Marks = Readonly<Record<string, number>>

const barsOf = (act: ActId): Readonly<Record<string, number>> => LANDMARKS[act]
const beatsPerBar = (act: ActId) => (act === 'perimeter' ? 3 : 4)

/** The written beat of a landmark, or so many beats after it. */
export const beatOf = <A extends ActId>(
  act: A,
  mark: Landmark<A>,
  beats = 0,
): number => barsOf(act)[mark]! * beatsPerBar(act) + beats

type Stretch = {
  /** Seconds as written, and as they come in the recording. */
  written: number
  real: number
  /** Recorded seconds for each written one, until the next landmark. */
  rate: number
}

/**
 * When each written beat is heard. Without marks that is the tempo map; with
 * them, each passage is drawn out or in between the landmarks that bound it.
 * A landmark the recording has no time for is placed from the one before.
 */
export class Timing {
  readonly song: HeroSong
  /** Landmarks the recording did not give a time for. */
  readonly missing: readonly string[]
  private readonly stretches: Stretch[]

  constructor(song: HeroSong, act: ActId, marks?: Marks) {
    this.song = song
    const names = Object.keys(barsOf(act))
    const written = (name: string) =>
      beatTime(song.tempo, barsOf(act)[name]! * beatsPerBar(act))
    const known = marks ? names.filter((name) => name in marks) : []
    this.missing = marks ? names.filter((name) => !(name in marks)) : []
    this.stretches = known.map((name, i) => {
      const from = written(name)
      const real = marks![name]!
      // `creep-2b` is creep-2 played again: the passage is over by then.
      const repeat = marks![`${name}b`]
      const next =
        repeat === undefined ? known[i + 1] : names[names.indexOf(name) + 1]
      const end = repeat ?? (next === undefined ? undefined : marks![next])
      const rate =
        next === undefined || end === undefined
          ? 1
          : (end - real) / (written(next) - from)
      if (!(rate > 0))
        throw new Error(`${song.id}: ${name} is not before what follows it`)
      return { written: from, real, rate }
    })
  }

  /** From seconds as written to seconds as heard. */
  heard(seconds: number): number {
    const { stretches } = this
    if (!stretches.length) return seconds
    let at = stretches[0]!
    for (const stretch of stretches)
      if (seconds >= stretch.written) at = stretch
    const past = seconds - at.written
    return at.real + past * (past < 0 ? 1 : at.rate)
  }
  /** The second a written beat is heard. */
  at(beat: number): number {
    return this.heard(beatTime(this.song.tempo, beat))
  }
  /** The written beat sounding at `time`. */
  beat(time: number): number {
    const { stretches } = this
    let seconds = time
    if (stretches.length) {
      let i = 0
      while (stretches[i + 1] && time >= stretches[i + 1]!.real) i++
      const at = stretches[i]!
      const past = time - at.real
      seconds = Math.min(
        at.written + past / (past < 0 ? 1 : at.rate),
        stretches[i + 1]?.written ?? Infinity,
      )
    }
    return timeBeat(this.song.tempo, seconds)
  }
}
