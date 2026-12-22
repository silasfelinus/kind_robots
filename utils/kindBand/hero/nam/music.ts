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

type Notes = Pick<HeroSong, 'events' | 'strikes'>
type Line = [SongVoice, string, Parameters<typeof tune>[3]?]

const at = (bar: number) => bar * 4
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
  const notes: Notes = { events: [], strikes: [] }
  HYMN.forEach((melody, i) => {
    const b = at(1 + i * 4)
    const swell = [0.42, 0.5, 0.56, 0.66][i]!
    notes.events.push(
      ...chorus(b, [
        ['strings', melody, { transpose: 3, velocity: swell, gate: 1 }],
        [
          'strings',
          HYMN_UNDER[i]!,
          { transpose: 3, velocity: swell * 0.62, gate: 1 },
        ],
        [
          'strings',
          HYMN_BASS[i]!,
          { transpose: 3, velocity: swell * 0.9, gate: 1 },
        ],
        [
          'choir',
          HYMN_UNDER[i]!,
          { transpose: 3, velocity: 0.2 + i * 0.09, gate: 1 },
        ],
      ]),
    )
    if (i >= 2)
      notes.events.push(
        ...tune('brass', b, melody, {
          transpose: 3,
          velocity: 0.3 + (i - 2) * 0.2,
          gate: 0.96,
        }),
      )
    if (i === 3)
      notes.events.push(
        ...tune('flute', b, melody, { transpose: 15, velocity: 0.4 }),
      )
  })
  notes.events.push(
    ...tune('strings', 0, 'Eb3+Bb3+G4:8', { velocity: 0.3 }),
    // Something in the hall is not in the score.
    ...beat('timpani', 15, 1, '........oooooooo', 0.42, 4, 39),
    ...beat('timpani', 16, 1, 'ooooooooxxxxxxxx', 0.62, 4, 39),
    ...blow('cannon', [at(17)], 0.8),
  )
  notes.strikes.push(
    ...strikes(
      2,
      'b... .... b... .... b... .... b.l. .... b... ..r. b.l. .... b.l. r... b~~~',
    ),
  )
  return {
    id: 'nam-debut',
    title: 'The debut',
    credit: 'Tchaikovsky, 1812 Overture, with Lvov’s hymn',
    blurb: 'Carnegie Hall. Herman, one triangle, and a very clean shirt.',
    bestOn: 'triangle',
    hall: 'opera',
    beats: at(17) + 1,
    beatsPerBar: 4,
    tempo: [
      { beat: 0, bpm: 84 },
      { beat: at(13), bpm: 84 },
      { beat: at(17), bpm: 72 },
    ],
    ...notes,
    golden: [[at(9), at(13)]],
    scenes: [
      { beat: 0, energy: 0.2 },
      { beat: at(9), energy: 0.35 },
      { beat: at(13), energy: 0.5 },
    ],
  }
}

// ------------------------------------------------------ Grieg: not a sound

/** Where the whispering stops and the running starts. */
export const QUIET_BARS = 17

function quiet(): HeroSong {
  const events: SongEvent[] = []
  const creep = (bar: number, kind: 'A' | 'B', size: number) => {
    const part = KING[kind]
    events.push(
      ...chorus(at(bar), [
        ['pizz', part.melody, { velocity: 0.5 + size * 0.1 }],
        ['pizz', part.bass, { velocity: 0.42 + size * 0.1 }],
        ['reed', part.melody, { velocity: 0.26 + size * 0.14, gate: 0.5 }],
      ]),
    )
    if (size > 0)
      events.push(...tune('pizz', at(bar), part.stabs, { velocity: 0.3 }))
  }
  creep(1, 'A', 0)
  creep(5, 'A', 0)
  creep(9, 'B', 1)
  creep(13, 'A', 2)
  const run = (bar: number, kind: 'A' | 'B', size: number) => {
    const part = KING[kind]
    const low = kind === 'A' ? 35 : 42
    events.push(
      ...chorus(at(bar), [
        [
          'strings',
          part.melody,
          { velocity: 0.62 + size * 0.1, transpose: 12, gate: 0.7 },
        ],
        [
          'strings',
          part.melody,
          { velocity: 0.5 + size * 0.1, transpose: 24, gate: 0.6 },
        ],
        ['reed', part.melody, { velocity: 0.5, gate: 0.6 }],
        ['pizz', part.bass, { velocity: 0.8 }],
        ['strings', part.bass, { velocity: 0.7, gate: 0.6 }],
        ['brass', part.stabs, { velocity: 0.4 + size * 0.12, gate: 0.45 }],
      ]),
      ...beat(
        'timpani',
        bar,
        4,
        size > 1 ? 'x.o.x.o.' : 'x...x...',
        0.7,
        4,
        low,
      ),
      ...beat('gran', bar, 4, size > 1 ? 'x...x...' : 'x.......', 0.8),
      ...beat('crash', bar, 1, 'x.......', 0.5 + size * 0.15),
    )
    if (size > 1)
      events.push(
        ...chorus(at(bar), [
          ['brass', part.melody, { velocity: 0.62, transpose: 12, gate: 0.7 }],
          ['flute', part.melody, { velocity: 0.5, transpose: 24, gate: 0.6 }],
        ]),
        ...beat('snare', bar, 4, 'o.oxo.ox', 0.5),
      )
  }
  run(QUIET_BARS, 'B', 1)
  run(QUIET_BARS + 4, 'A', 1)
  run(QUIET_BARS + 8, 'A', 2)
  run(QUIET_BARS + 12, 'B', 2)
  run(QUIET_BARS + 16, 'A', 2)
  const end = QUIET_BARS + 20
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
    ...chorus(at(end + 3), [
      ['strings', 'B2+F#3+B3+D4+F#4:8', { velocity: 0.8 }],
      ['choir', 'B3+D4+F#4:8', { velocity: 0.7 }],
    ]),
    ...beat('timpani', end + 3, 1, 'xxxxooooooo.....', 0.6, 4, 35),
    ...blow('cannon', [at(QUIET_BARS), at(end + 3)], 0.9),
  )
  return {
    id: 'nam-quiet',
    title: 'Not a sound',
    credit: 'Grieg, In the Hall of the Mountain King',
    blurb: 'Charlie is out there. Do not make a sound. On the beat, please.',
    bestOn: 'triangle',
    hall: 'opera',
    beats: at(end + 4),
    beatsPerBar: 4,
    tempo: [
      { beat: 0, bpm: 84 },
      { beat: at(9), bpm: 90 },
      { beat: at(QUIET_BARS), bpm: 112 },
      { beat: at(QUIET_BARS + 8), bpm: 138 },
      { beat: at(end), bpm: 172 },
      { beat: at(end + 3), bpm: 120 },
    ],
    events,
    strikes: [
      // One every time he is told not to.
      ...strikes(
        3,
        '..b. .... ..b. .... b... ..l. b... ..r. b.l. ..b. l.r. ..b. b.b. l.r. ',
      ),
      ...strikes(
        QUIET_BARS,
        '..b...b. l.b.r.b. ..b...b. b.l.b~~~ b.l.b.r. l.b.r.b. b.l.b.r. b.r.b.b.',
      ),
      ...strikes(
        QUIET_BARS + 8,
        'b.l.b.r. b.lrb.lr b.l.b.r. b~~~b.b. b.r.b.l. b.rlb.rl b.r.b.l. b~~~b.b. b.lrb.lr l.r.l.r. b.lrb.lr b~~~~~~~',
      ),
      ...strikes(end, 'b..b.... b..b.... b.l.r.b. b.......'),
    ],
    golden: [
      [at(9), at(13)],
      [at(QUIET_BARS + 4), at(QUIET_BARS + 8)],
      [at(QUIET_BARS + 12), at(QUIET_BARS + 16)],
    ],
    scenes: [
      { beat: 0, energy: 0.1 },
      { beat: at(9), energy: 0.2 },
      { beat: at(QUIET_BARS), energy: 0.75 },
      { beat: at(QUIET_BARS + 8), energy: 1 },
      { beat: at(end + 3), energy: 0.4 },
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

function marsh(): HeroSong {
  const events: SongEvent[] = []
  let bar = 1
  SWAN.forEach((melody, phrase) => {
    const loud = [0, 0.1, 0.25, 0.4, 0.6, 0.85, 0.7][phrase]!
    const b = at(bar)
    events.push(
      ...tune(phrase < 5 ? 'reed' : 'brass', b, melody, {
        transpose: phrase < 5 ? 2 : -10,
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
    if (phrase >= 5)
      events.push(
        ...tune('strings', b, melody, { transpose: 14, velocity: 0.6 }),
        ...tune('choir', b, melody, { transpose: 2, velocity: 0.5, gate: 1 }),
      )
    SWAN_BARS[phrase]!.forEach((chord, i) => {
      const [root, fifth, octave, third] = SWAN_CHORDS[chord]!
      const start = b + at(i)
      const harp = `${root} ${fifth} ${octave} ${third} ${octave}+${third} ${third} ${octave} ${fifth}`
      events.push(
        ...tune('pizz', start, harp, { transpose: 2, velocity: 0.42 }),
        ...tune('strings', start, `${root}+${fifth}+${octave}+${third}:8`, {
          transpose: 2,
          velocity: 0.22 + loud * 0.3,
          gate: 1,
        }),
      )
      if (phrase >= 3)
        events.push(
          ...beat('timpani', bar + i, 1, 'oooooooo', 0.25 + loud * 0.5, 4, 35),
        )
      if (phrase >= 5 && i % 2 === 0) events.push(...blow('gran', [start], 0.7))
    })
    bar += SWAN_BARS[phrase]!.length
  })
  events.push(
    ...tune('strings', 0, 'A2+E3+A3+C4:8', { transpose: 2, velocity: 0.25 }),
    ...tune('strings', at(bar), 'A2+E3+A3+C4+E4:14', {
      transpose: 2,
      velocity: 0.35,
      gate: 1,
    }),
    ...blow('cannon', [at(18), at(26)], 0.45),
  )
  return {
    id: 'nam-marsh',
    title: 'The marsh',
    credit: 'Tchaikovsky, Swan Lake',
    blurb: 'Up to the chin in dark water. The triangle stays dry.',
    bestOn: 'triangle',
    hall: 'opera',
    beats: at(bar + 2),
    beatsPerBar: 4,
    tempo: [
      { beat: 0, bpm: 78 },
      { beat: at(9), bpm: 82 },
      { beat: at(17), bpm: 92 },
      { beat: at(18), bpm: 84 },
      { beat: at(bar), bpm: 76 },
    ],
    events,
    strikes: [
      ...strikes(1, 'b... b... b... b.b. b.l. b.r. b.l. b... '),
      ...strikes(9, 'b.l. b.r. b.l. b.r. l.b. r.b. l.b. blbr '),
      ...strikes(17, 'b~~~'),
      ...strikes(18, 'blbr b.b. blbr b~~. blbr brbl lbrb b~~~ b... ....'),
    ],
    golden: [
      [at(5), at(9)],
      [at(13), at(17)],
      [at(22), at(26)],
    ],
    scenes: [
      { beat: 0, energy: 0.12 },
      { beat: at(9), energy: 0.3 },
      { beat: at(13), energy: 0.5 },
      { beat: at(18), energy: 0.8 },
      { beat: at(bar), energy: 0.2 },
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
  hammer(0)
  hammer(1)
  hammer(2)
  hammer(3)
  wrath(4, 0)
  verdict(12, false)
  hammer(20)
  hammer(21)
  wrath(22, 2)
  verdict(30, true)
  hammer(38)
  hammer(39)
  events.push(
    ...chorus(at(40), [
      ['strings', 'G2+D3+G3+Bb3+D4+G4:8', { velocity: 0.7 }],
      ['choir', 'G3+Bb3+D4:8', { velocity: 0.6 }],
    ]),
    ...beat('timpani', 40, 1, 'xxxxxxooooo.....', 0.6, 4, 43),
    ...blow('cannon', [0, at(20), at(30), at(38), at(40)], 0.85),
  )
  return {
    id: 'nam-village',
    title: 'The village',
    credit: 'Verdi, Requiem: Dies irae',
    blurb: 'People lived here. Get out before the roofs come down.',
    bestOn: 'triangle',
    hall: 'opera',
    beats: at(41),
    beatsPerBar: 4,
    tempo: [
      { beat: 0, bpm: 148 },
      { beat: at(20), bpm: 152 },
      { beat: at(38), bpm: 164 },
      { beat: at(40), bpm: 120 },
    ],
    events,
    strikes: [
      ...strikes(0, 'b....... b....... b....... b.b.b.b.'),
      ...strikes(
        4,
        'b.l.b.r. b.l.b... b.r.b.l. b~~~~~~~ b.l.b.r. b.l.b... b.r.b.l. b~~~~~~~',
      ),
      ...strikes(
        12,
        'b.l.r.b. l...r... b.l.r.b. l.r.b... b.l.r.b. l...r... b.lrb.lr b.......',
      ),
      ...strikes(20, 'b..b...b b..b...b'),
      ...strikes(
        22,
        'b.lrb.rl b.l.b.r. b.lrb.rl b~~~~~~~ b.lrb.rl b.l.b.r. b.lrb.rl b~~~~~~~',
      ),
      ...strikes(
        30,
        'b.l.r.b. l.r.l.r. b.l.r.b. l.rlb.b. b.l.r.b. l.r.l.r. b.lrb.lr b~~~~~~~',
      ),
      ...strikes(38, 'b..b...b b..blrlr b.......'),
    ],
    golden: [
      [at(8), at(12)],
      [at(16), at(20)],
      [at(26), at(30)],
      [at(34), at(38)],
    ],
    scenes: [
      { beat: 0, energy: 0.8 },
      { beat: at(12), energy: 0.65 },
      { beat: at(20), energy: 0.9 },
      { beat: at(30), energy: 1 },
      { beat: at(40), energy: 0.4 },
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
  for (let i = 0; i < 4; i++) gallop(i, 'A2 C3 E3', i * 0.2, 2)
  ride(4, 0.3)
  ride(12, 0.9)
  gallop(20, 'A2 C3 E3', 0.7, 2)
  gallop(21, 'D2 F3 A3', 0.8, 2)
  gallop(22, 'E2 G#3 B3', 0.9, 2)
  gallop(23, 'E2 G#3 B3', 1, 2)
  events.push(
    ...chorus(three(24), [
      ['strings', 'B2+F#3+B3+D4+F#4:9', { unit: 1 / 3, velocity: 0.6 }],
      ['choir', 'B3+D4+F#4:9', { unit: 1 / 3, velocity: 0.4 }],
    ]),
    ...blow('gran', [three(24)], 0.9),
  )
  return {
    id: 'nam-perimeter',
    title: 'Into the dark',
    credit: 'Wagner, Ride of the Valkyries',
    blurb: 'Fire at the dark. The dark has nobody in it. Fire anyway.',
    bestOn: 'triangle',
    hall: 'opera',
    beats: three(27),
    beatsPerBar: 3,
    tempo: [
      { beat: 0, bpm: 84 },
      { beat: three(12), bpm: 92 },
      { beat: three(23), bpm: 98 },
      { beat: three(24), bpm: 80 },
    ],
    events,
    strikes: [
      ...strikes(2, 'b........ b..b..b.. ', 3),
      ...strikes(
        4,
        'b.bl..b.. b.br..b.. b.bl..r.. b.bb~~~~~ b.bl..b.. b.br..b.. b.bl..r.. b.bb~~~~~',
        3,
      ),
      ...strikes(
        12,
        'b.bl.lr.r b.br.rl.l b.bl.lr.r b.bb~~~~~ b.bl.lr.r b.br.rl.l b.bl.lr.r b.bb~~~~~',
        3,
      ),
      ...strikes(20, 'b.bl.lr.r b.bl.lr.r b.bb.bb.b blrblrblr b........', 3),
    ],
    golden: [
      [three(8), three(12)],
      [three(16), three(20)],
    ],
    scenes: [
      { beat: 0, energy: 0.3 },
      { beat: three(4), energy: 0.6 },
      { beat: three(12), energy: 0.95 },
      { beat: three(24), energy: 0.12 },
    ],
    rush: true,
  }
}

// ---------------------------------------------------- 1812: all of it, loud

function finale(): HeroSong {
  const events: SongEvent[] = []
  const rolling: SongStrike[] = []
  // Everything falls down one long stair.
  const stair = [
    'Eb6 D6 C6 Bb5 D6 C6 Bb5 Ab5 C6 Bb5 Ab5 G5 Bb5 Ab5 G5 F5',
    'Ab5 G5 F5 Eb5 G5 F5 Eb5 D5 F5 Eb5 D5 C5 Eb5 D5 C5 Bb4',
    'Eb5 D5 C5 Bb4 D5 C5 Bb4 Ab4 C5 Bb4 Ab4 G4 Bb4 Ab4 G4 F4',
    'Ab4 G4 F4 Eb4 G4 F4 Eb4 D4 F4 Eb4 D4 C4 D4 C4 Bb3 Ab3',
  ]
  stair.forEach((run, i) => {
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
        ['brass', 'Bb2+F3+Bb3+D4:8', { velocity: 0.55 + i * 0.1, gate: 1 }],
      ]),
      ...beat('timpani', i, 1, 'xoxoxoxoxoxoxoxo', 0.6, 4, 34),
      ...blow('cannon', [at(i), at(i) + 2], 1),
    )
  })
  // The hymn, with every bell in the city.
  const bells = 'Eb4 Bb4 G4 Eb5 Bb4 G4 Bb4 Eb5'
  HYMN.forEach((melody, i) => {
    if (i === 1 || i === 2) return
    const b = at(4 + (i ? 4 : 0))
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
      ...beat('gran', 4 + (i ? 4 : 0), 4, 'x...x...', 0.8),
      ...beat('crash', 4 + (i ? 4 : 0), 4, 'x.......', 0.7),
      ...beat('timpani', 4 + (i ? 4 : 0), 4, 'oooooooo', 0.45, 4, 39),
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
  ride(12, 0)
  ride(16, 1)
  ride(20, 2)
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
  for (let i = 0; i < 6; i++) slam(at(24) + i * 2)
  for (let i = 0; i < 4; i++) slam(at(27) + i)
  events.push(...beat('timpani', 28, 1, 'xxxxxxxxxxxxxxxx', 0.8, 4, 39))
  events.push(...beat('snare', 27, 2, 'xxxxxxxxxxxxxxxx', 0.6))
  slam(at(28), 7)
  slam(at(29), 7)
  rolling.push(
    ...strikes(0, 'b~~. b~~. b~~. b~~.'),
    ...strikes(4, 'b.lrb.lr b.l.b.r. b.lrb.lr b~~~~~~~'),
    ...strikes(8, 'b.rlb.rl b.r.b.l. b.rlb.rl b~~~~~~~'),
    ...strikes(12, 'b.lrb.b. l.rlb.b. b.lrl.r. b.rlb.b.'),
    ...strikes(16, 'blrlb.b. lrlrb.b. blrlrlr. b~~~b.b.'),
    ...strikes(20, 'blrlb.b. lrlrb.b. blrlrlrl b~~~~~~~'),
    ...strikes(24, 'b~~.b~~. b~~.b~~. b~~.b~~. b.l.r.b. b~~~~~~~ b~~~~~~.'),
    // One left, in the quiet.
    { beat: at(32), lane: 1, length: 0 },
  )
  return {
    id: 'nam-finale',
    title: 'Every cannon',
    credit: 'Tchaikovsky, 1812 Overture',
    blurb: 'The hall, the village, the marsh and sixteen cannon, all at once.',
    bestOn: 'triangle',
    hall: 'opera',
    beats: at(33),
    beatsPerBar: 4,
    tempo: [
      { beat: 0, bpm: 92 },
      { beat: at(4), bpm: 76 },
      { beat: at(11), bpm: 78 },
      { beat: at(12), bpm: 90 },
      { beat: at(20), bpm: 98 },
      { beat: at(24), bpm: 112 },
      { beat: at(28), bpm: 104 },
      { beat: at(30), bpm: 72 },
    ],
    events,
    strikes: rolling,
    golden: [
      [at(8), at(12)],
      [at(16), at(20)],
      [at(20), at(24)],
    ],
    scenes: [
      { beat: 0, energy: 0.9 },
      { beat: at(4), energy: 0.8 },
      { beat: at(12), energy: 0.85 },
      { beat: at(16), energy: 1 },
      { beat: at(30), energy: 0.15 },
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
