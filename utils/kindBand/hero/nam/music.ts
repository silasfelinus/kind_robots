// The programme for Herman's night, arranged here note by note from pieces
// long out of copyright: Tchaikovsky's 1812 (1880) with Lvov's hymn (1833)
// inside it, Grieg's Mountain King (1875), Tchaikovsky's Swan Lake (1876),
// Verdi's Dies irae (1874) and Wagner's Valkyries (1870). The recordings are
// performed from these very notes, so a change here needs a new one
// (recorded.ts); synth.ts plays any act that has none. Strikes are written for
// all three sides.
import { beat, strikes, tune } from '../notation'
import type { SongEvent, SongStrike, SongVoice } from '../notation'
import { KING } from '../songs'
import type { HeroSong } from '../songs'
import { LANDMARK_BARS } from './landmarks'

type Line = [SongVoice, string, Parameters<typeof tune>[3]?]

const at = (bar: number) => bar * 4
/** The bars each act is laid out on. */
const {
  debut: HYMNS,
  quiet: KINGS,
  marsh: LAKE,
  village: FIRE,
  perimeter: DARK,
  finale: LAST,
} = LANDMARK_BARS
const chorus = (start: number, lines: readonly Line[]) =>
  lines.flatMap(([voice, text, options]) => tune(voice, start, text, options))
const blow = (
  voice: 'cannon' | 'gran' | 'crash' | 'timpani',
  beats: readonly number[],
  velocity = 1,
  midi = 39,
): SongEvent[] =>
  beats.map((b) => ({ beat: b, voice, midi, length: 1, velocity }))

// --------------------------------------------- 1812: the hymn, and the ride

/** Written in C, sung in E flat. */
const HYMN = [
  'G4:4 A4:2 A4:2 | G4:3 E4 C4:4 | C5:4 B4:2 A4:2 | G4:4 A4:4',
  'F4:4 G4:2 G4:2 | E4:3 D4 E4:2 F#4:2 | G4:4 F#4:4 | E4:8',
  'F4:4 E4:2 D4:2 | E4:4 E4:2 E4:2 | C5:3 B4 A4:2 G#4:2 | A4:4 G4:4',
  'C5:4 B4:2 A4:2 | G4:4 G4:2 F4:2 | E4:4 D4:4 | C4:8',
] as const
const HYMN_UNDER = [
  'C4+E4:4 C4+F4:4 | C4+E4:8 | A4+F4:4 G4+D4:2 F4+C4:2 | E4+C4:4 E4+C4:4',
  'D4+A3:4 D4+B3:4 | C4+G3:4 C4+G3:2 C4+A3:2 | B3+E4:4 B3+D#4:4 | B3+G#3:8',
  'D4+A3:4 B3+G3:4 | C4+A3:8 | E4+A4:4 E4+C4:2 D4+B3:2 | C4+E4:4 C4+E4:4',
  'E4+G4:4 G4+D4:2 F4+C4:2 | E4+C4:4 B3+D4:4 | C4+G3:4 B3+G3:4 | C4+E3+G3:8',
] as const
const HYMN_BASS = [
  'C3:4 F2:4 | C3:8 | F2:4 G2:2 A2:2 | C3:4 A2:4',
  'D3:4 G2:4 | C3:4 C3:2 A2:2 | E3:4 B2:4 | E2:8',
  'D3:4 G2:4 | A2:8 | A2:4 A2:2 E2:2 | A2:4 C3:4',
  'C3:4 G2:2 F2:2 | G2:8 | G2:8 | C2:8',
] as const

/** What the kettledrums hold under each bar of it. */
const HYMN_DRUM = [
  [39, 39, 41, 39],
  [41, 39, 43, 43],
  [41, 36, 44, 36],
  [36, 34, 34, 39],
] as const

/** This is the one with the cannons. */
const RIDE = [
  'Eb5 Bb4 Eb5 F5 G5 F5 Eb5 F5 G5 r Eb5 r Eb5:4 | r Bb4 Eb5 F5 G5 F5 Eb5 F5 G5 r Eb5 r Eb5:4',
  'r C5 F5 G5 F5 C5 Ab4 C5 F5 C5 Ab4 C5 F5:4 | r Bb4 Eb5 F5 Eb5 Bb4 G4 Bb4 Eb5 Bb4 G4 Bb4 Eb5:4',
] as const
const RIDE_CHIPS =
  'Eb3+G3:2 Bb3+Eb4:2 Eb3+G3:2 Bb3+Eb4:2 Eb3+G3:2 Bb3+Eb4:2 Eb3+G3:2 Bb3+Eb4:2 | Eb3+G3:2 Bb3+Eb4:2 Eb3+G3:2 Bb3+Eb4:2 Eb3+G3:2 Bb3+Eb4:2 Eb3+G3:2 Bb3+Eb4:2'
const RIDE_CHIPS_2 =
  'F3+Ab3:2 C4+F4:2 F3+Ab3:2 C4+F4:2 F3+Ab3:2 C4+F4:2 F3+Ab3:2 C4+F4:2 | Eb3+G3:2 Bb3+Eb4:2 Eb3+G3:2 Bb3+Eb4:2 Eb3+G3:2 Bb3+Eb4:2 Eb3+G3:2 Bb3+Eb4:2'

function debut(): HeroSong {
  const events: SongEvent[] = []
  // Low strings ask, the woodwind answers, and then everybody is sure of it.
  const verse = (
    bar: number,
    phrase: number,
    who: 'low' | 'winds' | 'strings' | 'all',
    swell: number,
  ) => {
    const b = at(bar)
    const melody = HYMN[phrase]!
    const under = HYMN_UNDER[phrase]!
    const bass = HYMN_BASS[phrase]!
    const legato = { transpose: 3, gate: 1 }
    if (who === 'winds') {
      events.push(
        ...chorus(b, [
          ['reed', melody, { transpose: 15, velocity: swell, gate: 1 }],
          ['reed', under, { ...legato, velocity: swell * 0.62 }],
          ['flute', melody, { transpose: 15, velocity: swell * 0.7, gate: 1 }],
          ['reed', bass, { transpose: 15, velocity: swell * 0.6, gate: 1 }],
        ]),
      )
      return
    }
    const low = who === 'low'
    events.push(
      ...chorus(b, [
        [
          'strings',
          melody,
          { transpose: low ? -9 : 3, velocity: swell, gate: 1 },
        ],
        [
          'strings',
          under,
          { transpose: low ? -9 : 3, velocity: swell * 0.6, gate: 1 },
        ],
        ['strings', bass, { ...legato, velocity: swell * (low ? 0.6 : 0.9) }],
      ]),
    )
    if (low) return
    events.push(...tune('choir', b, under, { ...legato, velocity: swell / 2 }))
    if (who === 'all')
      events.push(
        ...chorus(b, [
          [
            'strings',
            melody,
            { transpose: 15, velocity: swell * 0.8, gate: 1 },
          ],
          ['brass', melody, { ...legato, velocity: swell * 0.75, gate: 0.96 }],
          ['brass', under, { transpose: -9, velocity: swell * 0.5, gate: 1 }],
          ['flute', melody, { transpose: 15, velocity: swell * 0.6 }],
          ['choir', melody, { ...legato, velocity: swell * 0.6 }],
        ]),
      )
  }
  verse(HYMNS['hymn-1'], 0, 'low', 0.5)
  verse(HYMNS['hymn-1b'], 0, 'winds', 0.42)
  verse(HYMNS['hymn-2'], 1, 'low', 0.54)
  verse(HYMNS['hymn-3'], 2, 'strings', 0.55)
  verse(HYMNS['hymn-4'], 3, 'strings', 0.6)
  verse(HYMNS['hymn-4b'], 3, 'all', 0.74)
  const drum = HYMNS['wrong-drum']
  const end = HYMNS['last-chord']
  events.push(
    ...tune('strings', 0, 'Eb3+Bb3+G4:8', { velocity: 0.3 }),
    // Something in the hall is not in the score.
    ...beat('timpani', drum, 1, '........oooooooo', 0.42, 4, 39),
    ...beat('timpani', drum + 1, 1, 'ooooooooxxxxxxxx', 0.62, 4, 39),
    ...chorus(at(end), [
      ['strings', 'Eb2+Bb2+Eb3+G3+Bb3+Eb4+G4:12', { velocity: 0.62, gate: 1 }],
      ['brass', 'Eb3+Bb3+Eb4:10', { velocity: 0.45, gate: 1 }],
      ['choir', 'Eb4+G4+Bb4:10', { velocity: 0.4, gate: 1 }],
      ['reed', 'G4+Bb4+Eb5:8', { velocity: 0.4, gate: 1 }],
    ]),
    ...blow('cannon', [at(end)], 0.8),
  )
  // Thirteen, on every level. That is the whole part.
  const part = strikes(
    2,
    'b... .... b... .... b... .... b... .... b... .... b... .... b.l. .... b... .... b... .... b... .... b... .... .... b~~~',
  )
  return {
    id: 'nam-debut',
    title: 'The debut',
    credit: 'Tchaikovsky, 1812 Overture, with Lvov’s hymn',
    blurb: 'Carnegie Hall. Herman, one triangle, and a very clean shirt.',
    bestOn: 'triangle',
    hall: 'opera',
    beats: at(end + 2),
    beatsPerBar: 4,
    tempo: [
      { beat: 0, bpm: 68 },
      { beat: at(HYMNS['hymn-3']), bpm: 72 },
      { beat: at(HYMNS['hymn-4b']), bpm: 72 },
      { beat: at(end), bpm: 62 },
    ],
    events,
    strikes: part,
    charts: { easy: part, medium: part },
    golden: [[at(HYMNS['hymn-3']), at(HYMNS['hymn-4b'])]],
    scenes: [
      { beat: 0, energy: 0.2 },
      { beat: at(HYMNS['hymn-3']), energy: 0.35 },
      { beat: at(HYMNS['hymn-4b']), energy: 0.5 },
    ],
  }
}

// ------------------------------------------------------ Grieg: not a sound

/** Where the whispering stops and the running starts. */
export const QUIET_BARS = KINGS.found

function quiet(): HeroSong {
  const events: SongEvent[] = []
  // On tiptoe: low pluckers and a bassoon, answered from higher up.
  const creep = (bar: number, kind: 'A' | 'B', size: number, high: boolean) => {
    const part = KING[kind]
    const b = at(bar)
    events.push(
      ...chorus(b, [
        [
          'pizz',
          part.melody,
          { velocity: 0.48 + size * 0.07, transpose: high ? 12 : 0 },
        ],
        ['pizz', part.bass, { velocity: 0.4 + size * 0.07 }],
        [
          'reed',
          part.melody,
          {
            velocity: 0.26 + size * 0.08,
            transpose: high ? 12 : 0,
            gate: 0.5,
          },
        ],
      ]),
    )
    if (size > 1)
      events.push(...tune('pizz', b, part.stabs, { velocity: 0.24 }))
  }
  creep(KINGS['creep-1'], 'A', 0, false)
  creep(KINGS['creep-2'], 'A', 0, true)
  creep(KINGS['creep-3'], 'B', 1, false)
  creep(KINGS['creep-3b'], 'B', 1, true)
  creep(KINGS['creep-4'], 'A', 2, false)
  creep(KINGS['creep-4b'], 'A', 3, true)
  const run = (bar: number, kind: 'A' | 'B', size: 0 | 1 | 2 | 3) => {
    const part = KING[kind]
    const low = kind === 'A' ? 35 : 42
    const b = at(bar)
    events.push(
      ...chorus(b, [
        [
          'strings',
          part.melody,
          { velocity: 0.56 + size * 0.1, transpose: 12, gate: 0.7 },
        ],
        ['reed', part.melody, { velocity: 0.5, gate: 0.6 }],
        ['pizz', part.bass, { velocity: 0.8 }],
        ['strings', part.bass, { velocity: 0.55 + size * 0.1, gate: 0.6 }],
      ]),
      ...beat(
        'timpani',
        bar,
        4,
        size > 1 ? 'x.o.x.o.' : 'x...x...',
        0.55 + size * 0.1,
        4,
        low,
      ),
      ...beat('crash', bar, 1, 'x.......', 0.35 + size * 0.15),
    )
    if (size === 0) {
      events.push(...tune('pizz', b, part.stabs, { velocity: 0.5 }))
      return
    }
    events.push(
      ...chorus(b, [
        [
          'strings',
          part.melody,
          { velocity: 0.45 + size * 0.1, transpose: 24, gate: 0.6 },
        ],
        ['brass', part.stabs, { velocity: 0.34 + size * 0.12, gate: 0.45 }],
      ]),
      ...beat('gran', bar, 4, size > 1 ? 'x...x...' : 'x.......', 0.8),
    )
    if (size > 1)
      events.push(
        ...chorus(b, [
          ['brass', part.melody, { velocity: 0.6, transpose: 12, gate: 0.7 }],
          ['flute', part.melody, { velocity: 0.5, transpose: 24, gate: 0.6 }],
        ]),
        ...beat('snare', bar, 4, 'o.oxo.ox', 0.35 + size * 0.07),
      )
    // Everything that lives in the hill, shouting on the off beat.
    if (size > 2)
      events.push(
        ...tune('choir', b, part.stabs, {
          velocity: 0.7,
          transpose: 12,
          gate: 0.6,
        }),
        ...beat('crash', bar + 2, 1, 'x.......', 0.6),
      )
  }
  run(KINGS.found, 'A', 0)
  run(KINGS['run-2'], 'A', 1)
  run(KINGS['run-3'], 'B', 0)
  run(KINGS['run-3b'], 'B', 1)
  run(KINGS['run-4'], 'A', 1)
  run(KINGS['run-4b'], 'A', 2)
  run(KINGS['run-5'], 'A', 1)
  run(KINGS['run-5b'], 'A', 2)
  run(KINGS['run-6'], 'B', 2)
  run(KINGS['run-6b'], 'B', 2)
  run(KINGS['run-7'], 'A', 3)
  run(KINGS['run-7b'], 'A', 3)
  const end = KINGS.chords
  const last = KINGS['last-chord']
  for (const b of [0, 1.5, 4, 5.5, 8, 9, 10, 11]) {
    const hit = at(end) + b
    events.push(
      ...chorus(hit, [
        ['brass', 'B2+F#3+B3+D4+F#4', { velocity: 0.95, unit: 0.6 }],
        ['strings', 'B3+D4+F#4+B4+D5', { velocity: 0.95, unit: 0.6 }],
      ]),
      ...blow('gran', [hit], 1),
      ...blow('timpani', [hit], 0.9, 35),
    )
  }
  events.push(
    ...chorus(at(last), [
      ['strings', 'B2+F#3+B3+D4+F#4:8', { velocity: 0.8 }],
      ['choir', 'B3+D4+F#4:8', { velocity: 0.7 }],
    ]),
    ...beat('timpani', last, 1, 'xxxxooooooo.....', 0.6, 4, 35),
    ...blow('cannon', [at(KINGS.found), at(last)], 0.9),
  )
  return {
    id: 'nam-quiet',
    title: 'Not a sound',
    credit: 'Grieg, In the Hall of the Mountain King',
    blurb: 'Charlie is out there. Do not make a sound. On the beat, please.',
    bestOn: 'triangle',
    hall: 'opera',
    beats: at(last + 1),
    beatsPerBar: 4,
    tempo: [
      { beat: 0, bpm: 84 },
      { beat: at(KINGS['creep-3']), bpm: 90 },
      { beat: at(KINGS['creep-4b']), bpm: 98 },
      { beat: at(KINGS.found), bpm: 116 },
      { beat: at(KINGS['run-5']), bpm: 146 },
      { beat: at(end), bpm: 180 },
      { beat: at(last), bpm: 120 },
    ],
    events,
    strikes: [
      // One every time he is told not to, each in a gap he can be told off in.
      ...strikes(
        3,
        '..b. .... ..b. .... b... ..l. .... b... ..r. .... b.l. .... ..b. l... .... b.r. .... ..b. b... ..l. .r.. b.b. ',
      ),
      ...strikes(
        KINGS.found,
        '..b...b. l.b.r.b. ..b...b. b.l.b~~~ b.l.b... b.r.b... b.l.b.r. b~~~b.b.',
      ),
      ...strikes(
        KINGS['run-3'],
        '..b...b. l.r.b... ..b...b. l.r.b~~~ b.l.b.r. l.b.r.b. b.l.b.r. b~~~~~~~',
      ),
      ...strikes(
        KINGS['run-4'],
        'b.l.b.r. b.lrb... b.r.b.l. b~~~b.b. b.lrb.b. b.rlb.b. b.l.b.r. b~~~~~~~',
      ),
      ...strikes(
        KINGS['run-5'],
        'b.l.b.r. b.lrb.lr b.l.b.r. b~~~b.b. b.r.b.l. b.rlb.rl b.r.b.l. b~~~~~~~',
      ),
      ...strikes(
        KINGS['run-6'],
        'b.b.l.r. b.b.r.l. b.b.l.r. b.lrb... b.b.l.r. b.b.r.l. b.lrb.lr b~~~~~~~',
      ),
      ...strikes(
        KINGS['run-7'],
        'b.lrb.lr l.r.l.r. b.lrb.lr b~~~b.b. b.lrb.lr l.r.l.r. b.lrb.lr b~~~~~~~',
      ),
      ...strikes(end, 'b..b.... b..b.... b.l.r.b. b.......'),
    ],
    charts: {
      easy: [
        ...strikes(
          3,
          '.... .... ..b. .... .... ..b. .... .... ..b. .... b... .... .... b... .... b... .... .... b... .... .... b... ',
        ),
        ...strikes(
          KINGS.found,
          'b... b... b... b~~. b... b... b... b... b... b... b... b~~. b.b. b... b.b. b~~~',
        ),
        ...strikes(
          KINGS['run-4'],
          'b.b. b... b.b. b... b.b. b... b.b. b~~~ b.b. b.b. b.b. b... b.b. b.b. b.b. b~~~',
        ),
        ...strikes(
          KINGS['run-6'],
          'b.b. b.b. b.b. b... b.b. b.b. b.b. b~~~ b.b. b.b. b.b. b... b.b. b.b. b.b. b~~~',
        ),
        ...strikes(end, 'b... b... b.b. b...'),
      ],
      medium: [
        ...strikes(
          3,
          '..b. .... ..b. .... b... .... .... b... ..r. .... b... .... ..b. .... .... b.r. .... ..b. b... .... .... b.b. ',
        ),
        ...strikes(
          KINGS.found,
          '.b.b l.r. .b.b l.b~ b.b. l.r. b.b. b~.. .b.b l.r. .b.b l.b~ bb.b l.r. bb.b b~~~',
        ),
        ...strikes(
          KINGS['run-4'],
          'bb.b l.r. bb.b b~.b bb.b l.r. bbbb b~~~ bb.b lr.b bb.b b~.b bbbb l.r. bbbb b~~~',
        ),
        ...strikes(
          KINGS['run-6'],
          'bblr b.b. bbrl b... bblr b.b. bbbb b~~~ bbbb l.r. bbbb b~.b bbbb lrlr bbbb b~~~',
        ),
        ...strikes(end, 'b... b... bbbb b...'),
      ],
    },
    golden: [
      [at(KINGS['creep-3']), at(KINGS['creep-4'])],
      [at(KINGS['run-2']), at(KINGS['run-3'])],
      [at(KINGS['run-4']), at(KINGS['run-4b'])],
      [at(KINGS['run-6']), at(KINGS['run-6b'])],
    ],
    scenes: [
      { beat: 0, energy: 0.1 },
      { beat: at(KINGS['creep-3']), energy: 0.2 },
      { beat: at(KINGS.found), energy: 0.75 },
      { beat: at(KINGS['run-5']), energy: 1 },
      { beat: at(last), energy: 0.4 },
    ],
  }
}

// ---------------------------------------------- Tchaikovsky: the lake, sunk

/** Written in A minor, played where the oboe likes it. */
const SWAN = [
  'E5:4 A4 B4 C5 D5 | E5:3 C5 E5:3 C5 | E5:3 A4 C5 A4 F4 C5 | A4:4 r D5 C5 B4',
  'E5:4 A4 B4 C5 D5 | E5:3 C5 E5:3 C5 | E5:3 A4 C5 A4 F4 C5 | A4:8',
  'B4:2 C5:2 D5:2 E5 F5 | G5:3 F5 E5:2 F5 G5 | A5:3 G5 F5:2 G5 A5 | B5:3 A5 E5 C5 B4 A4',
  'B4:2 C5:2 D5:2 E5 F5 | G5:3 F5 E5:2 F5 G5 | A5:3 G5 F5:2 G5 A5 | Bb5:3 F5 D5:2 F5 Bb5',
  'B5:3 F#5 B5:3 E5',
  'E5:4 A4 B4 C5 D5 | E5:3 C5 E5:3 C5 | E5:3 A4 C5 G#4 F4 C5 | A4:4 A4 B4 C5 D5',
  'E5:4 A4 B4 C5 D5 | E5:3 C5 E5:3 A4 | E5:3 A4 C5 G#4 F4 C5 | A4:8',
] as const
const SWAN_CHORDS = [
  ['A2', 'E3', 'A3', 'C4'],
  ['F2', 'C3', 'F3', 'A3'],
  ['D2', 'A2', 'D3', 'F3'],
  ['E2', 'B2', 'E3', 'G#3'],
  ['G2', 'D3', 'G3', 'B3'],
  ['Bb2', 'F3', 'Bb3', 'D4'],
  ['C3', 'G3', 'C4', 'E4'],
] as const
/** Which of those chords each bar sits on, phrase by phrase. */
const SWAN_BARS = [
  [0, 0, 1, 0],
  [0, 0, 1, 0],
  [4, 6, 2, 0],
  [4, 6, 2, 5],
  [3],
  [0, 0, 1, 3],
  [0, 0, 1, 0],
] as const

/** Which phrase of the tune each passage is, and how far it opens up, 0 to 1. */
const SWAN_ORDER = [
  ['theme-1', 0, 0],
  ['theme-2', 1, 0.1],
  ['climb-1', 2, 0.25],
  ['climb-2', 3, 0.42],
  ['turn', 4, 0.6],
  ['flood-1', 5, 0.85],
  ['flood-2', 6, 0.7],
  // Once more up the hill, with the brass awake this time.
  ['climb-2b', 3, 0.8],
  ['turn-b', 4, 0.9],
  ['flood-2b', 6, 1],
] as const

function marsh(): HeroSong {
  const events: SongEvent[] = []
  const ripple = (start: number, chord: number, velocity: number) => {
    const [root, fifth, octave, third] = SWAN_CHORDS[chord]!
    const harp = `${root} ${fifth} ${octave} ${third} ${octave}+${third} ${third} ${octave} ${fifth}`
    events.push(...tune('pizz', start, harp, { transpose: 2, velocity }))
  }
  const bed = (start: number, chord: number, velocity: number) => {
    const [root, fifth, octave, third] = SWAN_CHORDS[chord]!
    events.push(
      ...tune('strings', start, `${root}+${fifth}+${octave}+${third}:8`, {
        transpose: 2,
        velocity,
        gate: 1,
      }),
    )
  }
  for (const [name, phrase, loud] of SWAN_ORDER) {
    const melody = SWAN[phrase]!
    const bar = LAKE[name]
    const b = at(bar)
    const flood = name.startsWith('flood')
    const again = name.endsWith('b')
    events.push(
      ...tune(flood ? 'brass' : 'reed', b, melody, {
        transpose: flood ? -10 : 2,
        velocity: 0.62 + loud * 0.3,
        gate: 1,
      }),
    )
    if (phrase >= 2)
      events.push(
        ...tune('strings', b, melody, {
          transpose: 2,
          velocity: 0.3 + loud * 0.55,
          gate: 1,
        }),
      )
    if (flood || again)
      events.push(
        ...tune('strings', b, melody, {
          transpose: 14,
          velocity: 0.4 + loud * 0.25,
        }),
        ...tune('choir', b, melody, {
          transpose: 2,
          velocity: 0.3 + loud * 0.25,
          gate: 1,
        }),
      )
    if (again && !flood)
      events.push(
        ...tune('brass', b, melody, {
          transpose: -10,
          velocity: 0.72,
          gate: 1,
        }),
      )
    if (name === 'flood-2b')
      events.push(
        ...tune('brass', b, melody, { transpose: 2, velocity: 0.8, gate: 1 }),
        ...beat('crash', bar, 1, 'x.......', 0.6),
      )
    SWAN_BARS[phrase]!.forEach((chord, i) => {
      const start = b + at(i)
      ripple(start, chord, 0.42)
      bed(start, chord, 0.22 + loud * 0.3)
      if (loud > 0.4)
        events.push(
          ...beat('timpani', bar + i, 1, 'oooooooo', 0.25 + loud * 0.5, 4, 35),
        )
      if (loud > 0.65 && i % 2 === 0)
        events.push(...blow('gran', [start], 0.4 + loud * 0.4))
    })
  }
  // The oboe again, by itself, further and further off.
  const still = LAKE.still
  SWAN_BARS[1].forEach((chord, i) => {
    ripple(at(still + i), chord, 0.34 - i * 0.05)
    bed(at(still + i), chord, 0.24 - i * 0.02)
  })
  events.push(
    ...tune('strings', 0, 'A2+E3+A3+C4:8', { transpose: 2, velocity: 0.25 }),
    ...tune('reed', at(still), SWAN[1], {
      transpose: 2,
      velocity: 0.5,
      gate: 1,
    }),
    ...tune('strings', at(still + 4), 'A2+E3+A3+C4+E4:14', {
      transpose: 2,
      velocity: 0.28,
      gate: 1,
    }),
    ...tune('pizz', at(still + 4), 'A3 C4 E4 A4 C5 E5 A5:8', {
      transpose: 2,
      velocity: 0.26,
    }),
    ...blow('cannon', [at(LAKE['flood-1']), at(still)], 0.45),
  )
  return {
    id: 'nam-marsh',
    title: 'The marsh',
    credit: 'Tchaikovsky, Swan Lake',
    blurb: 'Up to the chin in dark water. The triangle stays dry.',
    bestOn: 'triangle',
    hall: 'opera',
    beats: at(still + 6),
    beatsPerBar: 4,
    tempo: [
      { beat: 0, bpm: 76 },
      { beat: at(LAKE['climb-1']), bpm: 80 },
      { beat: at(LAKE.turn), bpm: 92 },
      { beat: at(LAKE['flood-1']), bpm: 84 },
      { beat: at(LAKE['climb-2b']), bpm: 88 },
      { beat: at(LAKE['turn-b']), bpm: 92 },
      { beat: at(LAKE['flood-2b']), bpm: 82 },
      { beat: at(still), bpm: 76 },
      { beat: at(still + 4), bpm: 66 },
    ],
    events,
    strikes: [
      ...strikes(LAKE['theme-1'], 'b... b... b... b.b. b.l. b.r. b.l. b... '),
      ...strikes(LAKE['climb-1'], 'b.l. b.r. b.l. b.r. l.b. r.b. l.b. blbr '),
      ...strikes(LAKE.turn, 'b~~~'),
      ...strikes(
        LAKE['flood-1'],
        'blbr b.b. blbr b~~. blbr brbl lbrb b~~~ l.b. r.b. lbrb lbrb b~~~ blbr brbl blbr b~~~',
      ),
      ...strikes(still, 'b... .... b... .... b...'),
    ],
    charts: {
      easy: [
        ...strikes(1, 'b... .... b... .... b... .... b... b... '),
        ...strikes(LAKE['climb-1'], 'b... b... b... b... b... b... b... b.b. '),
        ...strikes(LAKE.turn, 'b~~~'),
        ...strikes(
          LAKE['flood-1'],
          'b... b.b. b... b~~. b... b.b. b... b~~~ b... b... b.b. b.b. b~~~ b... b.b. b... b~~~',
        ),
        ...strikes(still, 'b... .... .... .... b...'),
      ],
      // The oboe's own rhythm: the long note, then the turn at the end of it.
      medium: [
        ...strikes(1, 'b... b..b b... b... b.b. b..b b.b. b... '),
        ...strikes(LAKE['climb-1'], 'b.b. b.b. b.b. b.b. b.b. b.b. b.b. bb.b '),
        ...strikes(LAKE.turn, 'b~~~'),
        ...strikes(
          LAKE['flood-1'],
          'b.bb b..b b.bb b~~. b.bb b..b b.bb b~~~ b.b. b.b. b.bb bb.b b~~~ b.bb b..b b.bb b~~~',
        ),
        ...strikes(still, 'b... .... b... .... b...'),
      ],
    },
    golden: [
      [at(LAKE['theme-2']), at(LAKE['climb-1'])],
      [at(LAKE['climb-2']), at(LAKE.turn)],
      [at(LAKE['flood-2']), at(LAKE['climb-2b'])],
      [at(LAKE['flood-2b']), at(still)],
    ],
    scenes: [
      { beat: 0, energy: 0.12 },
      { beat: at(LAKE['climb-1']), energy: 0.3 },
      { beat: at(LAKE['climb-2']), energy: 0.5 },
      { beat: at(LAKE['flood-1']), energy: 0.8 },
      { beat: at(LAKE['flood-2b']), energy: 0.95 },
      { beat: at(still), energy: 0.2 },
    ],
  }
}

// --------------------------------------------------- Verdi: the day of fire

const WRATH =
  'G4:6 G4:2 | F#4:4 F4:4 | E4:6 E4:2 | Eb4:4 D4:4 | Bb4:6 Bb4:2 | A4:4 Ab4:4 | G4:6 G4:2 | F#4:8'
const WRATH_BASS =
  'G2:8 | G2:8 | C2:8 | C2:4 D2:4 | G2:8 | D2:8 | Eb2:6 C2:2 | D2:8'
/** Strings tearing downhill, four to the beat. */
const FALL = [
  'G5 F#5 F5 E5 Eb5 D5 C#5 C5 B4 C5 C#5 D5 Eb5 E5 F5 F#5',
  'F#5 F5 E5 Eb5 D5 C#5 C5 B4 Bb4 B4 C5 C#5 D5 Eb5 E5 F5',
  'E5 Eb5 D5 C#5 C5 B4 Bb4 A4 Ab4 A4 Bb4 B4 C5 C#5 D5 Eb5',
  'Eb5 D5 C#5 C5 B4 Bb4 A4 Ab4 D4 E4 F#4 G4 A4 Bb4 C5 D5',
] as const
const VERDICT =
  'G4:2 G4:2 Bb4:3 G4 | D5:4 D4:4 | Eb5:3 D5 C5:2 Bb4:2 | A4:4 D4:4 | G4:2 G4:2 Bb4:3 G4 | D5:4 F5:4 | Eb5:3 D5 C5:2 A4:2 | G4:8'
const VERDICT_CHORDS =
  'G3+Bb3+D4:8 | G3+Bb3+D4:4 F#3+A3+D4:4 | C4+Eb4+G4:8 | D3+F#3+A3+D4:8 | G3+Bb3+D4:8 | Bb3+D4+F4:8 | C4+Eb4+G4:4 F#3+A3+D4:4 | G3+Bb3+D4:8'
const VERDICT_BASS =
  'G2 r G2 r G2 r G2 r | G2 r G2 r D2 r D2 r | C2 r C2 r C2 r C2 r | D2 r D2 r D2 r D2 r | G2 r G2 r G2 r G2 r | Bb2 r Bb2 r Bb2 r Bb2 r | C2 r C2 r D2 r D2 r | G2 r G2 r G2 r G2 r'
/** How much trembling there will be, said very quietly. */
const MUTTER =
  'D4 D4 D4 r D4 D4 D4 r | C#4 C#4 C#4 r C4 C4 C4 r | D4 D4 D4 r Eb4 Eb4 D4 r | C#4:2 C4:2 Bb3:2 r:2 | D4 D4 D4 r D4 D4 D4 r | C#4 C#4 C#4 r C4 C4 C4 r | Bb3:2 A3:2 G3:2 r:2 | F#3:2 A3:2 D4:4'
const MUTTER_BASS =
  'G2:2 r:2 G2:2 r:2 | G2:2 r:2 F#2:2 r:2 | G2:2 r:2 C2:2 r:2 | G2:2 r:2 G2:2 r:2 | G2:2 r:2 G2:2 r:2 | E2:2 r:2 F#2:2 r:2 | G2:2 r:2 Eb2:2 r:2 | D2:2 r:2 D2:4'
const SHIVER = 'G3 Bb3 D4 Bb3 G3 Bb3 D4 Bb3 G3 Bb3 D4 Bb3 G3 Bb3 D4 Bb3'

function village(): HeroSong {
  const events: SongEvent[] = []
  const hammer = (bar: number) => {
    const b = at(bar)
    events.push(
      ...chorus(b, [
        ['brass', 'G2+D3+G3+Bb3+D4', { velocity: 1 }],
        ['strings', 'G3+D4+G4+Bb4+G5', { velocity: 1 }],
        ['choir', 'G3+D4+G4+Bb4', { velocity: 0.9 }],
        [
          'strings',
          `r:4 ${FALL[3]!.split(' ').slice(4).join(' ')}`,
          { unit: 0.25 },
        ],
      ]),
      ...blow('timpani', [b], 1, 43),
      ...blow('crash', [b], 0.6),
      // The big drum answers off the beat, as Verdi asked, very hard.
      ...blow('gran', [b, b + 1.5, b + 3.5], 1),
    )
  }
  const wrath = (bar: number, lift: number) => {
    const b = at(bar)
    events.push(
      ...chorus(b, [
        ['choir', WRATH, { velocity: 0.95, gate: 0.97, transpose: lift }],
        ['brass', WRATH, { velocity: 0.8, gate: 0.95, transpose: lift }],
        ['brass', WRATH, { velocity: 0.7, gate: 0.95, transpose: lift - 12 }],
        ['strings', WRATH_BASS, { velocity: 0.9, transpose: lift }],
      ]),
      ...beat('gran', bar, 8, 'x..x...x x...x...', 0.95),
      ...beat('timpani', bar, 8, 'oooooooooooooooo', 0.32, 4, 43 + lift),
      ...beat('crash', bar, 8, 'x....... ........', 0.5),
    )
    for (let i = 0; i < 8; i++)
      events.push(
        ...tune('strings', b + at(i), FALL[i % 4]!, {
          unit: 0.25,
          velocity: 0.62,
          transpose: lift + (i > 3 ? 3 : 0),
          gate: 0.9,
        }),
      )
  }
  const verdict = (bar: number, big: boolean) => {
    const b = at(bar)
    events.push(
      ...chorus(b, [
        ['strings', VERDICT, { velocity: 0.8, gate: 0.85 }],
        ['strings', VERDICT, { velocity: 0.6, gate: 0.8, transpose: 12 }],
        ['choir', VERDICT, { velocity: 0.7 }],
        ['brass', VERDICT_CHORDS, { velocity: big ? 0.6 : 0.4 }],
        ['strings', VERDICT_BASS, { velocity: 0.8, gate: 0.6 }],
        ['pizz', VERDICT_BASS, { velocity: 0.8 }],
      ]),
      ...beat('gran', bar, 8, 'x...x...', 0.75),
      ...beat('snare', bar, 8, 'o.ooo.oo', big ? 0.55 : 0.35),
    )
    if (big)
      events.push(
        ...tune('brass', b, VERDICT, { velocity: 0.75, gate: 0.85 }),
        ...tune('flute', b, VERDICT, { velocity: 0.5, transpose: 24 }),
      )
  }
  // The voices drop to a mutter. It is worse.
  const tremor = (bar: number) => {
    const b = at(bar)
    events.push(
      ...chorus(b, [
        ['choir', MUTTER, { velocity: 0.42, gate: 0.6 }],
        ['reed', MUTTER, { velocity: 0.32, gate: 0.5, transpose: -12 }],
        ['pizz', MUTTER_BASS, { velocity: 0.6 }],
        ['strings', MUTTER_BASS, { velocity: 0.36, gate: 0.5 }],
      ]),
      ...beat('gran', bar, 6, '...x.... .....x..', 0.45),
      ...beat('timpani', bar + 6, 1, '........oooooooo', 0.5, 4, 43),
      ...beat('timpani', bar + 7, 1, 'ooooooooxxxxxxxx', 0.8, 4, 43),
    )
    for (let i = 0; i < 8; i++)
      events.push(
        ...tune('strings', b + at(i), i < 6 ? SHIVER : FALL[3]!, {
          unit: 0.25,
          velocity: i < 6 ? 0.24 : 0.2 + (i - 5) * 0.22,
          gate: 0.8,
        }),
      )
  }
  const { 'hammer-2': second, 'hammer-3': third, 'last-chord': last } = FIRE
  for (let i = 0; i < 4; i++) hammer(i)
  wrath(FIRE['wrath-1'], 0)
  wrath(FIRE['wrath-1b'], 5)
  verdict(FIRE['verdict-1'], false)
  hammer(second)
  hammer(second + 1)
  wrath(FIRE['wrath-2'], 2)
  verdict(FIRE['verdict-2'], true)
  tremor(FIRE.tremor)
  for (let i = 0; i < 4; i++) hammer(third + i)
  events.push(
    ...chorus(at(last), [
      ['strings', 'G2+D3+G3+Bb3+D4+G4:4', { velocity: 0.9 }],
      ['choir', 'G3+Bb3+D4:4', { velocity: 0.8 }],
      ['brass', 'G2+D3+G3+Bb3+D4:4', { velocity: 0.8 }],
    ]),
    ...beat('timpani', last, 1, 'xxxxxxxx........', 0.7, 4, 43),
    ...blow(
      'cannon',
      [0, at(second), at(FIRE['verdict-2']), at(third), at(last)],
      0.85,
    ),
  )
  return {
    id: 'nam-village',
    title: 'The village',
    credit: 'Verdi, Requiem: Dies irae',
    blurb: 'People lived here. Get out before the roofs come down.',
    bestOn: 'triangle',
    hall: 'opera',
    beats: at(last + 1),
    beatsPerBar: 4,
    tempo: [
      { beat: 0, bpm: 146 },
      { beat: at(second), bpm: 152 },
      { beat: at(FIRE.tremor), bpm: 148 },
      { beat: at(third), bpm: 162 },
      { beat: at(last), bpm: 140 },
    ],
    events,
    strikes: [
      ...strikes(0, 'b....... b....... b....... b.b.b.b.'),
      ...strikes(
        FIRE['wrath-1'],
        'b.l.b.r. b.l.b... b.r.b.l. b~~~~~~~ b.l.b.r. b.l.b... b.r.b.l. b~~~~~~~ b.l.b.r. b.lrb... b.r.b.l. b~~~~~~~ b.l.b.r. b.lrb... b.r.b.l. b~~~~~~~',
      ),
      ...strikes(
        FIRE['verdict-1'],
        'b.l.r.b. l...r... b.l.r.b. l.r.b... b.l.r.b. l...r... b.lrb.lr b.......',
      ),
      ...strikes(second, 'b..b...b b..b...b'),
      ...strikes(
        FIRE['wrath-2'],
        'b.lrb.rl b.l.b.r. b.lrb.rl b~~~~~~~ b.lrb.rl b.l.b.r. b.lrb.rl b~~~~~~~',
      ),
      ...strikes(
        FIRE['verdict-2'],
        'b.l.r.b. l.r.l.r. b.l.r.b. l.rlb.b. b.l.r.b. l.r.l.r. b.lrb.lr b~~~~~~~',
      ),
      ...strikes(
        FIRE.tremor,
        '...b.... .....b.. ...l.... .....r.. ...b.... .....b.. b...b... b.b.b.b.',
      ),
      ...strikes(third, 'b..b...b b..b...b b..b...b b..blrlr b.......'),
    ],
    charts: {
      easy: [
        ...strikes(0, 'b... b... b... b...'),
        ...strikes(
          FIRE['wrath-1'],
          'b.b. b.b. b.b. b~~. b.b. b.b. b.b. b~~. b.b. b.b. b.b. b~~. b.b. b.b. b.b. b~~~',
        ),
        ...strikes(
          FIRE['verdict-1'],
          'b.b. b... b.b. b... b.b. b... b.b. b...',
        ),
        ...strikes(second, 'b... b...'),
        ...strikes(FIRE['wrath-2'], 'b.b. b.b. b.b. b~~. b.b. b.b. b.b. b~~~'),
        ...strikes(
          FIRE['verdict-2'],
          'b.b. b.b. b.b. b... b.b. b.b. b.b. b~~~',
        ),
        ...strikes(FIRE.tremor, 'b... .... b... .... b... .... b... b.b.'),
        ...strikes(third, 'b... b... b... b.b. b...'),
      ],
      medium: [
        ...strikes(0, 'b....... b....... b....... b...b...'),
        ...strikes(
          FIRE['wrath-1'],
          'b.bb b.b. bb.b b~~. b.bb b.b. bb.b b~~~ b.bb b.b. bb.b b~~. b.bb b.b. bbbb b~~~',
        ),
        ...strikes(
          FIRE['verdict-1'],
          'bb.b b.b. bb.b bbb. bb.b b.b. bbbb b...',
        ),
        // The drum that answers off the beat.
        ...strikes(second, 'b..b.... b..b....'),
        ...strikes(FIRE['wrath-2'], 'bbbb b.bb bbbb b~~. bbbb b.bb bbbb b~~~'),
        ...strikes(
          FIRE['verdict-2'],
          'bb.b bbbb bb.b bbbb bb.b bbbb bbbb b~~~',
        ),
        ...strikes(FIRE.tremor, 'b... ..b. b... ..b. b... ..b. b.b. bbbb'),
        ...strikes(third, 'b..b.... b..b.... b..b.... b..b.b.b b.......'),
      ],
    },
    golden: [
      [at(FIRE['wrath-1'] + 4), at(FIRE['wrath-1b'])],
      [at(FIRE['verdict-1'] + 4), at(second)],
      [at(FIRE['wrath-2'] + 4), at(FIRE['verdict-2'])],
      [at(FIRE['verdict-2'] + 4), at(FIRE.tremor)],
    ],
    scenes: [
      { beat: 0, energy: 0.8 },
      { beat: at(FIRE['verdict-1']), energy: 0.65 },
      { beat: at(second), energy: 0.9 },
      { beat: at(FIRE['verdict-2']), energy: 1 },
      { beat: at(FIRE.tremor), energy: 0.45 },
      { beat: at(third), energy: 1 },
      { beat: at(last), energy: 0.4 },
    ],
    rush: true,
  }
}

// ------------------------------------------- Wagner: firing into the dark

// Three slow beats a bar, each of them three quavers; written in semiquavers.
const RIDERS =
  'A4:3 E4 A4:2 C5:6 A4:6 | C5:3 A4 C5:2 E5:6 C5:6 | E5:3 C5 E5:2 G5:6 G4:6 | C5:3 G4 C5:2 E5:10 r:2'
const RIDERS_2 =
  'C5:3 G4 C5:2 E5:6 C5:6 | E5:3 C5 E5:2 G5:6 E5:6 | G5:3 E5 G5:2 B5:6 B4:6 | E5:3 B4 E5:2 G#5:10 r:2'
const RIDERS_CHORDS = [
  'A2 C3 E3',
  'A2 C3 E3',
  'C3 E3 G3',
  'C3 E3 G3',
  'C3 E3 G3',
  'C3 E3 G3',
  'E2 G3 B3',
  'E2 G#3 B3',
] as const
/** Woodwind shakes over the gallop, one a bar. */
const SHAKES = [
  'r:6 E5 F5 E5 F5 E5 F5 E5:6',
  'r:6 F5 G5 F5 G5 F5 G5 F5:6',
  'A5 Bb5 A5 Bb5 A5 Bb5 A5:6 A5 Bb5 A5 Bb5 A5 Bb5',
  'B5 C6 B5 C6 B5 C6 B5 C6 B5 C6 B5 C6 B5:6',
] as const

function perimeter(): HeroSong {
  const events: SongEvent[] = []
  const three = (bar: number) => bar * 3
  const gallop = (bar: number, chord: string, loud: number, lift: number) => {
    const [root, third, fifth] = chord.split(' ') as [string, string, string]
    const stack = `${root}+${third}+${fifth}`
    for (let i = 0; i < 3; i++) {
      const b = three(bar) + i
      events.push(
        ...tune('brass', b, `${stack}:3 ${stack} ${stack}:2`, {
          unit: 1 / 6,
          velocity: 0.24 + loud * 0.24,
          gate: 0.55,
          transpose: lift,
        }),
        ...tune(
          'strings',
          b,
          `${root} ${third} ${fifth} ${root} ${fifth} ${third}`,
          {
            unit: 1 / 6,
            velocity: 0.34 + loud * 0.3,
            transpose: lift + 24,
            gate: 0.8,
          },
        ),
        ...tune('strings', b, `${root}:6`, {
          unit: 1 / 6,
          velocity: 0.5 + loud * 0.3,
          transpose: lift - 12 + (root === 'E2' ? 12 : 0),
        }),
      )
    }
    events.push(
      ...beat(
        'timpani',
        bar,
        1,
        'x.oo.oo.o',
        0.3 + loud * 0.4,
        3,
        35 + (lift - 2),
      ),
    )
  }
  const ride = (bar: number, loud: number) => {
    RIDERS_CHORDS.forEach((chord, i) => gallop(bar + i, chord, loud, 2))
    const b = three(bar)
    const options = { unit: 1 / 6, transpose: 2, gate: 0.94 }
    for (const [i, melody] of [RIDERS, RIDERS_2].entries())
      events.push(
        ...chorus(b + three(i * 4), [
          ['brass', melody, { ...options, velocity: 0.8 + loud * 0.2 }],
          [
            'brass',
            melody,
            { ...options, transpose: -10, velocity: 0.75 + loud * 0.2 },
          ],
        ]),
      )
    if (loud > 0.6)
      events.push(
        ...tune('choir', b, `${RIDERS} | ${RIDERS_2}`, {
          ...options,
          velocity: 0.6,
        }),
        ...beat('gran', bar, 8, 'x..x..x..', 0.8, 3),
        ...beat('crash', bar, 8, 'x........ .........', 0.55, 3),
      )
  }
  // Six bars of horses before anybody is on them.
  for (let i = 0; i < 6; i++) gallop(i, 'A2 C3 E3', i * 0.13, 2)
  ride(DARK['ride-1'], 0.3)
  const between = DARK['gallop-b']
  for (const [i, chord] of [
    'A2 C3 E3',
    'F2 A2 C3',
    'D2 F3 A3',
    'E2 G#3 B3',
  ].entries())
    gallop(between + i, chord, 0.45 + i * 0.12, 2)
  // Something up there shakes itself awake.
  for (let i = 0; i < 4; i++)
    events.push(
      ...tune('flute', three(between + i), SHAKES[i]!, {
        unit: 1 / 6,
        transpose: 2,
        velocity: 0.42 + i * 0.08,
        gate: 0.8,
      }),
    )
  ride(DARK['ride-2'], 0.9)
  ride(DARK['ride-2b'], 1)
  for (let i = 0; i < 8; i++)
    events.push(
      ...tune(
        'flute',
        three(DARK['ride-2b'] + i),
        i % 2 ? 'E5 A5 C6 E6 C6 A5 E5:3 r:9' : 'r:9 A5 B5 C6 D6 E6:5',
        { unit: 1 / 6, transpose: 2, velocity: 0.5, gate: 0.8 },
      ),
    )
  const press = DARK.press
  for (const [i, chord] of [
    'A2 C3 E3',
    'F2 A2 C3',
    'D2 F3 A3',
    'D2 F3 A3',
    'E2 G#3 B3',
    'E2 G#3 B3',
  ].entries())
    gallop(press + i, chord, 0.7 + i * 0.06, 2)
  events.push(
    ...chorus(three(press), [
      [
        'brass',
        'A4:3 E4 A4:2 C5:12 | C5:3 A4 C5:2 F5:12 | F5:3 D5 F5:2 A5:12 | F5:3 D5 F5:2 A5:12 | G#5:3 E5 G#5:2 B5:12 | B5:6 G#5:6 E5:6',
        { unit: 1 / 6, transpose: -10, velocity: 0.95, gate: 0.94 },
      ],
    ]),
    ...beat('gran', press, 6, 'x..x..x..', 0.8, 3),
    ...chorus(three(DARK.stop), [
      ['strings', 'B2+F#3+B3+D4+F#4:2', { unit: 1 / 3, velocity: 0.95 }],
      ['brass', 'B2+F#3+B3+D4:2', { unit: 1 / 3, velocity: 0.95 }],
      ['choir', 'B3+D4+F#4:2', { unit: 1 / 3, velocity: 0.8 }],
    ]),
    ...blow('gran', [three(DARK.stop)], 0.9),
    ...blow('timpani', [three(DARK.stop)], 0.9, 35),
  )
  return {
    id: 'nam-perimeter',
    title: 'Into the dark',
    credit: 'Wagner, Ride of the Valkyries',
    blurb: 'Fire at the dark. The dark has nobody in it. Fire anyway.',
    bestOn: 'triangle',
    hall: 'opera',
    beats: three(DARK.stop + 3),
    beatsPerBar: 3,
    tempo: [
      { beat: 0, bpm: 84 },
      { beat: three(DARK['ride-2']), bpm: 90 },
      { beat: three(DARK['ride-2b']), bpm: 94 },
      { beat: three(DARK.stop) - 1, bpm: 100 },
      { beat: three(DARK.stop), bpm: 84 },
    ],
    events,
    strikes: [
      ...strikes(2, 'b........ b........ b..b..b.. b..b..b.. ', 3),
      ...strikes(
        DARK['ride-1'],
        'b.bl..b.. b.br..b.. b.bl..r.. b.bb~~~~~ b.bl..b.. b.br..b.. b.bl..r.. b.bb~~~~~',
        3,
      ),
      ...strikes(between, 'b.bl.bb.. b.br.bb.. b.bl.bb.r b..b..b~~', 3),
      ...strikes(
        DARK['ride-2'],
        'b.bl.lr.r b.br.rl.l b.bl.lr.r b.bb~~~~~ b.bl.lr.r b.br.rl.l b.bl.lr.r b.bb~~~~~',
        3,
      ),
      ...strikes(
        DARK['ride-2b'],
        'b.bl.lr.r b.blrbl.. b.br.rl.l b.bb~~~~~ b.bl.lr.r b.brlbr.. b.bl.lr.r b.bb~~~~~',
        3,
      ),
      ...strikes(
        press,
        'b.bl.lr.r b.bl.lr.r b.bb.bb.b b.bb.bb.b blrblrblr blrblrblr b........',
        3,
      ),
    ],
    charts: {
      // The long notes, where the riders lean back.
      easy: [
        ...strikes(2, 'b.. ... b.. b.. ', 3),
        ...strikes(
          DARK['ride-1'],
          'b.. b.. b.. b~~ b.. b.. b.. b~~ b.. b.. b.. b.b',
          3,
        ),
        ...strikes(
          DARK['ride-2'],
          'b.b b.. b.b b~~ b.b b.. b.b b~~ b.b b.. b.b b~~ b.b b.. b.b b~~',
          3,
        ),
        ...strikes(press, 'b.. b.. b.b b.b bbb bbb b..', 3),
      ],
      // Every hoof that lands on the beat.
      medium: [
        ...strikes(2, 'b.. b.. b.b bbb ', 3),
        ...strikes(
          DARK['ride-1'],
          'bbb bb. bbb b~~ bbb bb. bbb b~~ bb. bb. bbb bbb',
          3,
        ),
        ...strikes(
          DARK['ride-2'],
          'b.bb..b.. b..b..b.. b.bb..b.. b.bb~~~~~ b.bb..b.. b..b..b.. b.bb..b.. b.bb~~~~~ b.bb..b.b b..b..b.. b.bb..b.b b.bb~~~~~ b.bb..b.b b..b..b.. b.bb..b.b b.bb~~~~~',
          3,
        ),
        ...strikes(
          press,
          'b.bb..b.. b.bb..b.. b.bb.bb.. b.bb.bb.. b.bb.bb.b b.bb.bb.b b........',
          3,
        ),
      ],
    },
    golden: [
      [three(DARK['ride-1'] + 4), three(between)],
      [three(DARK['ride-2'] + 4), three(DARK['ride-2b'])],
      [three(DARK['ride-2b'] + 4), three(press)],
    ],
    scenes: [
      { beat: 0, energy: 0.3 },
      { beat: three(DARK['ride-1']), energy: 0.6 },
      { beat: three(DARK['ride-2']), energy: 0.9 },
      { beat: three(DARK['ride-2b']), energy: 1 },
      { beat: three(DARK.stop), energy: 0.12 },
    ],
    rush: true,
  }
}

// ---------------------------------------------------- 1812: all of it, loud

function finale(): HeroSong {
  const events: SongEvent[] = []
  // Everything falls down one long stair.
  const stair = [
    'Eb6 D6 C6 Bb5 D6 C6 Bb5 Ab5 C6 Bb5 Ab5 G5 Bb5 Ab5 G5 F5',
    'Ab5 G5 F5 Eb5 G5 F5 Eb5 D5 F5 Eb5 D5 C5 Eb5 D5 C5 Bb4',
    'Eb5 D5 C5 Bb4 D5 C5 Bb4 Ab4 C5 Bb4 Ab4 G4 Bb4 Ab4 G4 F4',
    'Ab4 G4 F4 Eb4 G4 F4 Eb4 D4 F4 Eb4 D4 C4 D4 C4 Bb3 Ab3',
  ]
  // Twice down: first the strings alone, then the roof as well.
  for (const [i, run] of [...stair, ...stair].entries()) {
    const full = i > 3
    if (!full) {
      events.push(
        ...chorus(at(i), [
          ['strings', run, { unit: 0.25, velocity: 0.8, gate: 0.8 }],
          [
            'strings',
            run,
            { unit: 0.25, velocity: 0.6, gate: 0.8, transpose: -12 },
          ],
          ['reed', run, { unit: 0.25, velocity: 0.45, gate: 0.6 }],
          ['brass', 'Bb2+F3+Bb3:8', { velocity: 0.4 + i * 0.06, gate: 1 }],
        ]),
        ...beat('timpani', i, 1, 'x.o.x.o.x.o.x.o.', 0.5, 4, 34),
        ...blow('cannon', [at(i)], 0.7),
      )
      continue
    }
    events.push(
      ...chorus(at(i), [
        ['strings', run, { unit: 0.25, velocity: 0.9, gate: 0.8 }],
        [
          'strings',
          run,
          { unit: 0.25, velocity: 0.7, gate: 0.8, transpose: -12 },
        ],
        [
          'brass',
          run,
          { unit: 0.25, velocity: 0.5, gate: 0.6, transpose: -12 },
        ],
        ['brass', 'Bb2+F3+Bb3+D4:8', { velocity: 0.3 + i * 0.09, gate: 1 }],
      ]),
      ...beat('timpani', i, 1, 'xoxoxoxoxoxoxoxo', 0.6, 4, 34),
      ...blow('cannon', [at(i), at(i) + 2], 1),
    )
  }
  // The hymn, with every bell in the city.
  const bells = 'Eb4 Bb4 G4 Eb5 Bb4 G4 Bb4 Eb5'
  HYMN.forEach((melody, i) => {
    const bar = LAST['bells-1'] + i * 4
    const b = at(bar)
    events.push(
      ...chorus(b, [
        ['brass', melody, { transpose: 3, velocity: 1, gate: 1 }],
        ['brass', melody, { transpose: -9, velocity: 0.9, gate: 1 }],
        ['brass', HYMN_UNDER[i]!, { transpose: 3, velocity: 0.6, gate: 1 }],
        ['strings', melody, { transpose: 15, velocity: 0.8, gate: 1 }],
        ['choir', melody, { transpose: 3, velocity: 1, gate: 1 }],
        ['choir', HYMN_UNDER[i]!, { transpose: 3, velocity: 0.7, gate: 1 }],
        ['strings', HYMN_BASS[i]!, { transpose: -9, velocity: 1, gate: 1 }],
        [
          'bell',
          `${bells} | ${bells} | ${bells} | ${bells}`,
          { velocity: 0.7 },
        ],
      ]),
      ...beat('gran', bar, 4, 'x...x...', 0.8),
      ...beat('crash', bar, 4, 'x.......', 0.7),
      ...HYMN_DRUM[i]!.flatMap((midi, j) =>
        beat('timpani', bar + j, 1, 'oooooooo', 0.45, 4, midi),
      ),
    )
  })
  // And off it goes.
  const ride = (bar: number, size: number) => {
    RIDE.forEach((melody, i) => {
      const b = at(bar + i * 2)
      events.push(
        ...chorus(b, [
          ['strings', melody, { unit: 0.25, velocity: 0.85, gate: 0.75 }],
          [
            'strings',
            melody,
            { unit: 0.25, velocity: 0.7, gate: 0.7, transpose: 12 },
          ],
          ['reed', melody, { unit: 0.25, velocity: 0.6, gate: 0.6 }],
          [
            'pizz',
            i ? RIDE_CHIPS_2 : RIDE_CHIPS,
            { unit: 0.25, velocity: 0.55 },
          ],
          [
            'brass',
            i ? RIDE_CHIPS_2 : RIDE_CHIPS,
            { unit: 0.25, velocity: 0.4 + size * 0.1, gate: 0.4 },
          ],
        ]),
        ...beat('snare', bar + i * 2, 2, 'x.xxx.xxx.x.xxxx', 0.35 + size * 0.1),
        ...beat('gran', bar + i * 2, 2, 'x.x.x.x.', 0.5 + size * 0.15),
      )
      if (size > 0)
        events.push(
          ...tune('brass', b, melody, { unit: 0.25, velocity: 0.7, gate: 0.6 }),
          ...tune('flute', b, melody, {
            unit: 0.25,
            velocity: 0.5,
            transpose: 24,
          }),
        )
    })
    if (size > 0) {
      // The hymn again, underneath, where the trombones live.
      const slow = HYMN[size > 1 ? 3 : 0]!
      events.push(
        ...tune('brass', at(bar), slow, {
          transpose: -9,
          velocity: 0.95,
          gate: 1,
        }),
        ...tune('choir', at(bar), slow, { transpose: 3, velocity: 0.7 }),
        ...blow(
          'cannon',
          [at(bar), at(bar + 1), at(bar + 2), at(bar + 3)],
          0.95,
        ),
        ...beat('crash', bar, 4, 'x...x...', 0.55),
        ...tune('bell', at(bar), `${bells} | ${bells} | ${bells} | ${bells}`, {
          velocity: 0.5,
        }),
      )
    }
  }
  ride(LAST['charge-1'], 0)
  ride(LAST['charge-2'], 1)
  ride(LAST['charge-3'], 2)
  // Sixteen cannon, or as many as the insurance allows.
  const slam = (b: number, long = 1, velocity = 1) =>
    events.push(
      ...chorus(b, [
        ['brass', `Eb3+Bb3+Eb4+G4:${long}`, { velocity }],
        ['strings', `Eb4+G4+Bb4+Eb5+G5:${long}`, { velocity }],
        ['choir', `Eb4+G4+Bb4:${long}`, { velocity: velocity * 0.9 }],
        ['bell', `Eb4+Eb5:${long}`, { velocity: 0.7 }],
      ]),
      ...blow('timpani', [b], 1, 39),
      ...blow('gran', [b], 1),
      ...blow('crash', [b], 0.7),
      ...blow('cannon', [b], 1),
    )
  const guns = LAST.cannons
  const end = LAST['final-1']
  for (let i = 0; i < 6; i++) slam(at(guns) + i * 2)
  for (let i = 0; i < 4; i++) slam(at(guns + 3) + i)
  events.push(...beat('timpani', end, 1, 'xxxxxxxxxxxxxxxx', 0.8, 4, 39))
  events.push(...beat('snare', guns + 3, 2, 'xxxxxxxxxxxxxxxx', 0.6))
  slam(at(end), 7)
  slam(at(LAST['final-2']), 7)
  // One left, in the quiet.
  const ting: SongStrike = { beat: at(LAST.ting), lane: 1, length: 0 }
  return {
    id: 'nam-finale',
    title: 'Every cannon',
    credit: 'Tchaikovsky, 1812 Overture',
    blurb: 'The hall, the village, the marsh and sixteen cannon, all at once.',
    bestOn: 'triangle',
    hall: 'opera',
    beats: at(LAST.ting + 1),
    beatsPerBar: 4,
    tempo: [
      { beat: 0, bpm: 96 },
      { beat: at(LAST['stair-b']), bpm: 96 },
      { beat: at(LAST['bells-1']), bpm: 78 },
      { beat: at(LAST['charge-1'] - 1), bpm: 80 },
      { beat: at(LAST['charge-1']), bpm: 92 },
      { beat: at(LAST['charge-3']), bpm: 100 },
      { beat: at(guns), bpm: 112 },
      { beat: at(end), bpm: 104 },
      { beat: at(LAST.silence), bpm: 72 },
    ],
    events,
    strikes: [
      ...strikes(LAST.stair, 'b... b.b. b... b.b. b~~. b~~. b~~. b~~.'),
      ...strikes(
        LAST['bells-1'],
        'b.lrb.lr b.l.b.r. b.lrb.lr b~~~~~~~ b.l.b.r. b.rlb.rl b.l.b.r. b~~~~~~~',
      ),
      ...strikes(
        LAST['bells-2'],
        'b.lrb... b.rlb... b.lrb.lr b.r.b.l. b.rlb.rl b.r.b.l. b.rlb.rl b~~~~~~~',
      ),
      ...strikes(LAST['charge-1'], 'b.lrb.b. l.rlb.b. b.lrl.r. b.rlb.b.'),
      ...strikes(LAST['charge-2'], 'blrlb.b. lrlrb.b. blrlrlr. b~~~b.b.'),
      ...strikes(LAST['charge-3'], 'blrlb.b. lrlrb.b. blrlrlrl b~~~~~~~'),
      ...strikes(guns, 'b~~.b~~. b~~.b~~. b~~.b~~. b.l.r.b. b~~~~~~~ b~~~~~~.'),
      ting,
    ],
    charts: {
      easy: [
        ...strikes(LAST.stair, 'b... b... b... b... b~~. b~~. b~~. b~~.'),
        ...strikes(
          LAST['bells-1'],
          'b.b. b.b. b.b. b~~. b.b. b.b. b.b. b~~. b.b. b.b. b.b. b... b.b. b.b. b.b. b~~~',
        ),
        ...strikes(
          LAST['charge-1'],
          'b.b. b.b. b.b. b... b.b. b.b. b.b. b~b. b.b. b.b. bbb. b~~~',
        ),
        ...strikes(guns, 'b.b. b.b. b.b. bbbb b~~~ b~~~'),
        ting,
      ],
      medium: [
        ...strikes(LAST.stair, 'b... b.b. b... b.b. b~~. b~~. b~~. b~~.'),
        ...strikes(
          LAST['bells-1'],
          'b.bb b.b. b.bb b~~. b.bb bb.b b.bb b~~. b.bb b.b. b.bb b.b. b.bb bb.b bbbb b~~~',
        ),
        // The tune under the galloping, not the gallop.
        ...strikes(
          LAST['charge-1'],
          'b.bbb.b. b.bbb.b. b.b.b.b. b.bbb.b. b.bbb.b. b.bbb.b. b.b.b.b. b~~~b.b. b.bbb.b. b.bbb.b. b.bbb.bb b~~~~~~~',
        ),
        ...strikes(guns, 'b~b~ b~b~ b~b~ bbbb b~~~ b~~~'),
        ting,
      ],
    },
    golden: [
      [at(LAST['bells-1b']), at(LAST['bells-2'])],
      [at(LAST['bells-2b']), at(LAST['charge-1'])],
      [at(LAST['charge-2']), at(LAST['charge-3'])],
      [at(LAST['charge-3']), at(guns)],
    ],
    scenes: [
      { beat: 0, energy: 0.85 },
      { beat: at(LAST['bells-1']), energy: 0.8 },
      { beat: at(LAST['charge-1']), energy: 0.85 },
      { beat: at(LAST['charge-2']), energy: 1 },
      { beat: at(LAST.silence), energy: 0.15 },
    ],
    rush: true,
  }
}

export const NAM_SONGS: readonly HeroSong[] = [
  debut(),
  quiet(),
  marsh(),
  village(),
  perimeter(),
  finale(),
]
