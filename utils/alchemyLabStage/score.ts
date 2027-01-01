// "Four Globes and an Empty Place": the laboratory's music. Every bar has five
// beats, and its tune fills four of them. What is on the shelves decides who
// plays; the fifth beat is answered once there are enough globes to answer it.
import { COLLECTIONS, ELEMENTS } from '../alchemyLab/catalog'
import type { Instrument } from './instruments'

export const BEATS = 5
export const BEAT_SECONDS = 60 / 88
export const BARS = 32

/** What the shelves hold, as far as the musicians care. */
export interface LabMood {
  found: number
  /** Shelves with all thirty globes on them, 0 to 10. */
  shelves: number
  /** Musical elements that have been found. */
  players: ReadonlySet<string>
}

export interface Note {
  instrument: Instrument
  /** Beats from the start of the bar. */
  at: number
  note: number
  /** How long it is held, in beats. Struck things ring as they like. */
  beats: number
  /** 0 to 1. */
  loud: number
}

/** How loud each instrument is, how far from the ear, and on which side. */
export const SEATING: Record<
  Instrument,
  { loud: number; far: number; side: number }
> = {
  celesta: { loud: 0.3, far: 0.42, side: 0.18 },
  dulcimer: { loud: 0.24, far: 0.34, side: -0.34 },
  strings: { loud: 0.15, far: 0.45, side: -0.1 },
  glass: { loud: 0.17, far: 0.6, side: 0.3 },
  choir: { loud: 0.15, far: 0.75, side: 0 },
  bell: { loud: 0.14, far: 0.7, side: 0.42 },
  growl: { loud: 0.06, far: 0.55, side: -0.25 },
  drum: { loud: 0.5, far: 0.3, side: 0.05 },
  tick: { loud: 0.3, far: 0.35, side: 0.36 },
  zill: { loud: 0.1, far: 0.45, side: 0.5 },
  whisper: { loud: 0.2, far: 0.85, side: -0.55 },
}

export const PLAYERS = ELEMENTS.filter(({ tags }) =>
  tags.includes('music'),
).map(({ id }) => id)

export function moodOf(found: ReadonlySet<string>): LabMood {
  return {
    found: found.size,
    shelves: COLLECTIONS.filter(({ elementIds }) =>
      elementIds.every((id) => found.has(id)),
    ).length,
    players: new Set(PLAYERS.filter((id) => found.has(id))),
  }
}

type Chord = readonly [bass: number, ...voices: number[]]

/** Bass, then the upper voices. */
const HARMONY: readonly Chord[] = [
  [38, 57, 62, 65, 69],
  [36, 57, 62, 65, 69],
  [34, 58, 62, 65, 69],
  [33, 57, 62, 64, 67],
  [38, 57, 62, 65, 69],
  [43, 58, 62, 64, 67],
  [39, 58, 63, 67, 74],
  [33, 57, 61, 64, 67],

  [38, 57, 62, 65, 69],
  [36, 57, 60, 65, 69],
  [34, 58, 62, 65, 69],
  [33, 57, 60, 65, 69],
  [43, 58, 62, 67, 70],
  [41, 57, 62, 65, 69],
  [40, 58, 62, 64, 67],
  [38, 57, 62, 65, 69],

  [41, 57, 60, 64, 72],
  [41, 59, 62, 67, 71],
  [41, 57, 60, 64, 72],
  [41, 59, 62, 67, 74],
  [34, 58, 62, 65, 69],
  [34, 60, 64, 67, 72],
  [33, 57, 62, 64, 69],
  [33, 57, 61, 64, 69],

  [38, 57, 62, 65, 69],
  [34, 58, 61, 65, 70],
  [38, 57, 62, 65, 69],
  [34, 56, 61, 65, 68],
  [43, 58, 62, 67, 70],
  [39, 58, 63, 67, 74],
  [33, 58, 61, 64, 67],
  [33, 57, 61, 64, 67],
]
/** The seventh bar of the second line turns round on its fourth beat. */
const TURN_BAR = 14
const TURN: Chord = [33, 57, 61, 64, 67]
/** Once every shelf is full the last chord is a happy one. */
const HOME: Chord = [38, 57, 62, 66, 69]

/** The tune: note and length, and 0 for the place left empty. */
const TUNE: readonly (readonly [note: number, beats: number][])[] = (
  [
    '74 81 77 76 _',
    '77:3 76 74',
    '74 81 77 82 _',
    '81:3 79 76',
    '74 81 77 76 _',
    '76:2 79 82:2',
    '82 79 75 74 _',
    '73:3 _:2',

    '74 81 77 76 _',
    '84:3 81 79',
    '77 86 82 81 _',
    '81:3 79 77',
    '79 86 82 81 _',
    '77:2 81 74:2',
    '76 79 82 81 73',
    '74:4 _',

    '81:3 84:2',
    '83:4 81',
    '84:3 88:2',
    '86:5',
    '86:2 84 81:2',
    '79:3 76:2',
    '74 81 76 74 _',
    '73:5',

    '62 69 65 64 _',
    '73:3 77:2',
    '62 69 65 64 _',
    '80:3 77:2',
    '67 74 70 69 _',
    '79:3 82:2',
    '70 73 76 79 82',
    '81:3 _:2',
  ] as const
).map((bar) =>
  bar.split(' ').map((word): readonly [number, number] => {
    const [note, beats] = word.split(':')
    return [note === '_' ? 0 : Number(note), Number(beats ?? 1)]
  }),
) as never

const PLUCKS = [0, 1, 2, 4, 3, 2, 0, 2, 4, 3]
const PLUCKED = {
  few: [0, 3, 6],
  some: [0, 2, 3, 6, 8],
  all: [0, 1, 2, 3, 4, 5, 6, 7, 8, 9],
}

/** The same bar of the same round always comes out the same. */
function dice(seed: number) {
  let state = (Math.imul(seed + 1, 2_654_435_761) >>> 0) % 2_147_483_646
  return () => {
    state = ((state + 1) * 48_271) % 2_147_483_647
    return state / 2_147_483_647
  }
}

/** Everything one bar holds. `bar` counts on for ever. */
export function barOf(bar: number, mood: LabMood): Note[] {
  const round = Math.floor(bar / BARS)
  const at = bar % BARS
  const line = Math.floor(at / 8)
  const roll = dice(bar)
  const out: Note[] = []
  const whole = mood.found >= ELEMENTS.length
  const chord = whole && (at === 15 || at === 31) ? HOME : HARMONY[at]!
  const [bass, ...voices] = chord
  const has = (id: string) => mood.players.has(id)
  const play = (
    instrument: Instrument,
    when: number,
    note: number,
    beats: number,
    loud: number,
  ) => out.push({ instrument, at: when, note, beats, loud })

  const held = at === TURN_BAR ? 3 : BEATS
  const deep = mood.found >= 60 ? 4 : mood.found >= 12 ? 3 : 2
  const quiet = line === 3 ? 0.78 : 1
  for (const [low, ...upper] of at === TURN_BAR ? [chord, TURN] : [chord]) {
    const late = low === bass ? 0 : 3
    const long = low === bass ? held : BEATS - 3
    for (const voice of upper.slice(0, deep))
      play('strings', late, voice, long, (0.62 + roll() * 0.12) * quiet)
    if (mood.found >= 12) play('strings', late, low, long, 0.9 * quiet)
  }

  // Who has the tune: struck steel, then wire, then glass, so that nobody has
  // to listen to the same thing twice in a row.
  const glassSings = has('music') && line === 2
  const wireSings = line === 3 || (line === 0 && round % 3 === 1)
  const rests = round % 3 === 2 && line === 0 && at < 4
  let when = 0
  for (const [note, beats] of TUNE[at]!) {
    if (note && !rests) {
      const accent = when === 0 ? 1 : 0.8 + roll() * 0.12
      if (glassSings) play('glass', when, note, beats, 0.9)
      if (!glassSings && wireSings)
        play('dulcimer', when, note, beats, 1.25 * accent)
      if (!glassSings && (!wireSings || note > 72))
        play('celesta', when, note, beats, (wireSings ? 0.45 : 0.9) * accent)
      if (line === 1 && mood.found >= 120)
        play('celesta', when, note + 12, beats, 0.28 * accent)
    }
    when += beats
  }
  // The empty place gets its answer.
  const [lastNote] = TUNE[at]!.at(-1)!
  if (!lastNote && mood.found >= 25 && !rests)
    play('celesta', 4, voices[at % voices.length]! + 24, 1, 0.34)
  if (glassSings)
    for (const [n, step] of [0, 1, 2, 3, 2].entries())
      play('celesta', n, voices[step]! + 12, 1, 0.26 + roll() * 0.08)

  const pattern =
    line === 3
      ? PLUCKED.few
      : has('dance') && line !== 0
        ? PLUCKED.all
        : mood.found >= 40 || has('dance')
          ? PLUCKED.some
          : PLUCKED.few
  for (const step of pattern) {
    const pick = PLUCKS[step]!
    const note =
      step >= 6 && at === TURN_BAR
        ? pick
          ? TURN[pick]!
          : TURN[0] + 12
        : pick
          ? chord[pick]!
          : bass + 12
    play('dulcimer', step / 2, note, 1, step % 6 ? 0.42 + roll() * 0.2 : 0.72)
  }

  play('drum', 0, 60, 1, 0.34)
  play('drum', 3, 59, 1, 0.22)
  if (has('drum') && line !== 3) {
    play('drum', 1.5, 62, 1, 0.16)
    play('drum', 4, 61, 1, 0.24)
    for (const step of [1, 2, 2.5, 3.5, 4.5])
      if (roll() < 0.8)
        play('tick', step, 60 + (step % 1 ? 3 : 0), 1, 0.35 + roll() * 0.3)
    if (at % 8 === 7)
      for (const step of [3.5, 3.75, 4, 4.25, 4.5, 4.75])
        play('drum', step, 63, 1, 0.1 + (step - 3.5) * 0.16)
  } else if (at % 2) play('tick', 2, 60, 1, 0.3)
  if (has('dance') && line !== 3) {
    play('zill', 2, 60, 1, 0.5)
    play('zill', 4, 62, 1, 0.7)
  }
  if (has('heavy-metal') && (line === 3 || at % 8 === 7))
    play('growl', 0, bass, BEATS, line === 3 ? 0.8 : 0.45)

  if (mood.shelves > 0 && (line === 2 || (mood.shelves > 3 && line === 1)))
    for (const voice of voices.slice(1, mood.shelves > 6 ? 4 : 3))
      play('choir', 0, voice, held, 0.4 + Math.min(0.4, mood.shelves * 0.05))
  if (mood.shelves > 4 && at % 8 === 0) play('bell', 0, bass + 24, 5, 0.8)

  if (at % 8 === 5 || (line === 3 && at % 4 === 1))
    play(
      'whisper',
      roll() * 2,
      60 + Math.floor(roll() * 2),
      5,
      0.5 + roll() * 0.4,
    )
  return out
}
