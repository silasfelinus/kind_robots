// The setlist. Every song is note data written here: four arrangements of
// public-domain pieces (Beethoven, 1801; Offenbach, 1858; Grieg, 1875; two
// Irish reels in print by 1733 and 1858) and three originals. No
// audio is shipped or fetched; synth.ts plays the notes. Strikes are written
// for the full instrument (hard); chart.ts thins them for the other levels.
import { beat, strikes, tune } from './notation'
import type { SongEvent, SongStrike } from './notation'
import type { TempoMap } from './tempo'

export type HallId = 'opera' | 'arena'

export type HeroSong = {
  id: string
  title: string
  credit: string
  blurb: string
  /** The instrument it was written to flatter; every song plays on each. */
  bestOn: 'triangle' | 'cowbell' | 'spoons'
  hall: HallId
  beats: number
  beatsPerBar: number
  tempo: TempoMap
  events: SongEvent[]
  strikes: SongStrike[]
  /** Parts written out for the easier levels; without one, `strikes` is thinned. */
  charts?: { readonly [level in 'easy' | 'medium']?: readonly SongStrike[] }
  /** Golden passages, in beats: play every note of one to earn Grandeur. */
  golden: readonly (readonly [number, number])[]
  /** Where the show changes, in beats, for lighting and staging. */
  scenes: readonly { beat: number; energy: number }[]
  /** Beats where the spoons play only what is written, and leave the rest alone. */
  spoonsRest?: readonly (readonly [number, number])[]
  /** One note, and everybody knows it. */
  longRest?: boolean
  /** Easier levels keep more of its strikes: it should feel like too many. */
  rush?: boolean
}

const at = (bar: number) => bar * 4

// ---------------------------------------------------------------- Grieg

const KING_A =
  'B2 C#3 D3 E3 F#3 D3 F#3:2 | F3 C#3 F3:2 E3 C3 E3:2 | B2 C#3 D3 E3 F#3 D3 F#3 B3 | A3 F#3 D3 F#3 A3:4'
const KING_B =
  'F#3 G#3 A#3 B3 C#4 A#3 C#4:2 | D4 A#3 D4:2 C#4 A#3 C#4:2 | F#3 G#3 A#3 B3 C#4 A#3 C#4:2 | D4 A#3 D4:2 C#4:4'
const KING_A_BASS =
  'B1:2 F#2:2 B1:2 F#2:2 | C#2:2 G#2:2 C2:2 G2:2 | B1:2 F#2:2 B1:2 F#2:2 | D2:2 A2:2 D2:2 A2:2'
const KING_B_BASS =
  'F#2:2 C#2:2 F#2:2 C#2:2 | D2:2 A#1:2 F#2:2 C#2:2 | F#2:2 C#2:2 F#2:2 C#2:2 | D2:2 A#1:2 F#2:2 F#1:2'
const KING_A_STABS =
  'r D4+F#4 r D4+F#4 r D4+F#4 r D4+F#4 | r C#4+F4 r C#4+F4 r C4+E4 r C4+E4 | r D4+F#4 r D4+F#4 r D4+F#4 r D4+F#4 | r D4+F#4 r D4+F#4 r D4+F#4 r D4+F#4'
const KING_B_STABS =
  'r A#3+C#4 r A#3+C#4 r A#3+C#4 r A#3+C#4 | r A#3+D4 r A#3+D4 r A#3+C#4 r A#3+C#4 | r A#3+C#4 r A#3+C#4 r A#3+C#4 r A#3+C#4 | r A#3+D4 r A#3+D4 r A#3+C#4 r A#3+C#4'

/** Grieg's two phrases, for anyone else who has to creep past the king. */
export const KING = {
  A: { melody: KING_A, bass: KING_A_BASS, stabs: KING_A_STABS },
  B: { melody: KING_B, bass: KING_B_BASS, stabs: KING_B_STABS },
} as const

function mountainKing(): HeroSong {
  const events: SongEvent[] = []
  const phrase = (bar: number, kind: 'A' | 'B', size: 0 | 1 | 2 | 3) => {
    const melody = kind === 'A' ? KING_A : KING_B
    const bass = kind === 'A' ? KING_A_BASS : KING_B_BASS
    const stabs = kind === 'A' ? KING_A_STABS : KING_B_STABS
    const b = at(bar)
    if (size === 0) {
      events.push(
        ...tune('pizz', b, melody, { velocity: 0.62 }),
        ...tune('reed', b, melody, { velocity: 0.4, gate: 0.6 }),
        ...tune('pizz', b, bass, { velocity: 0.5 }),
      )
      return
    }
    events.push(
      ...tune('pizz', b, bass, { velocity: 0.7 }),
      ...tune('strings', b, melody, {
        velocity: 0.5 + size * 0.12,
        transpose: 12,
        gate: 0.7,
      }),
      ...tune('reed', b, melody, { velocity: 0.55, gate: 0.6 }),
      ...tune('pizz', b, stabs, { velocity: 0.42 }),
    )
    if (size >= 2)
      events.push(
        ...tune('flute', b, melody, {
          velocity: 0.5,
          transpose: 24,
          gate: 0.7,
        }),
        ...tune('brass', b, stabs, { velocity: 0.45, gate: 0.5 }),
        ...beat('timpani', bar, 4, 'x...x...', 0.6, 4, kind === 'A' ? 35 : 42),
      )
    if (size === 3)
      events.push(
        ...tune('guitar', b, bass, { velocity: 0.75, gate: 0.8 }),
        ...tune('bass', b, bass, { velocity: 0.8, gate: 0.85 }),
        ...tune('brass', b, melody, {
          velocity: 0.6,
          transpose: 12,
          gate: 0.7,
        }),
        ...beat('kick', bar, 4, 'x.o.x.o.', 0.95),
        ...beat('snare', bar, 4, '..x...x.', 0.85),
        ...beat('hat', bar, 4, 'xoxoxoxo', 0.45),
        ...beat('crash', bar, 1, 'x.......', 0.8),
      )
  }
  phrase(0, 'A', 0)
  phrase(4, 'A', 0)
  phrase(8, 'B', 0)
  phrase(12, 'A', 1)
  phrase(16, 'B', 1)
  phrase(20, 'A', 1)
  phrase(24, 'A', 2)
  phrase(28, 'B', 2)
  phrase(32, 'A', 2)
  phrase(36, 'A', 3)
  phrase(40, 'B', 3)
  phrase(44, 'A', 3)
  // The mountain falls down: stabs, a roll, one chord and one last ting.
  const crash = (beatAt: number, velocity = 1) => {
    events.push(
      ...tune('brass', beatAt, 'B2+F#3+B3+D4+F#4', { velocity, unit: 0.6 }),
      ...tune('strings', beatAt, 'B3+D4+F#4+B4', { velocity, unit: 0.6 }),
      ...tune('guitar', beatAt, 'B1+F#2', { velocity, unit: 0.6 }),
      { beat: beatAt, voice: 'kick', midi: 36, length: 0.5, velocity },
      { beat: beatAt, voice: 'crash', midi: 49, length: 1, velocity },
      { beat: beatAt, voice: 'timpani', midi: 35, length: 1, velocity },
    )
  }
  for (const b of [0, 1.5, 4, 5.5, 8, 9, 10, 11]) crash(at(48) + b)
  events.push(
    ...tune('strings', at(51), 'B3+D4+F#4+B4:8', { velocity: 0.8 }),
    ...beat('timpani', 51, 1, 'oooooooooooooooo', 0.75, 4, 35),
    ...tune('strings', at(52), 'B2+F#3+B3+D4+F#4+B4:7', { velocity: 1 }),
    ...tune('brass', at(52), 'B2+F#3+B3+D4+F#4:7', { velocity: 1 }),
    ...tune('choir', at(52), 'B3+D4+F#4+B4:7', { velocity: 0.9 }),
    ...tune('guitar', at(52), 'B1+F#2+B2:7', { velocity: 0.9 }),
  )
  crash(at(52), 1)
  return {
    id: 'mountain-king',
    title: 'In the Hall of the Mountain Ting',
    credit: 'After Edvard Grieg, 1875',
    blurb: 'It starts politely. It does not stay polite.',
    bestOn: 'triangle',
    hall: 'opera',
    beats: at(54),
    beatsPerBar: 4,
    tempo: [
      { beat: 0, bpm: 92 },
      { beat: at(8), bpm: 100 },
      { beat: at(24), bpm: 128 },
      { beat: at(36), bpm: 152 },
      { beat: at(48), bpm: 182 },
      { beat: at(51), bpm: 176 },
      { beat: at(52), bpm: 120 },
    ],
    events,
    strikes: [
      ...strikes(
        0,
        '...b ..l. ...b .... ...b ..r. ...b ..b. ..l. ..r. ..l. ..b. ',
      ),
      ...strikes(
        12,
        '..b. l.r. ..b. ..b~ ..b. l.r. ..b. ..b~ .l.r .b.b .l.r ..b. ',
      ),
      ...strikes(
        24,
        '..b...b. l.b.r.b. ..b...b. b.l.b~~~ ..l...r. b.l.b.r. ..l...r. b.l.b~~~ ..b.l.r. l.b.r.b. ..b.l.r. b.r.b...',
      ),
      ...strikes(
        36,
        'b.l.b.r. b.lrb.lr b.l.b.r. b~~~~~~~ b.r.b.l. b.rlb.rl b.r.b.l. b~~~~~~~ b.lrb.lr l.r.l.r. b.lrb.lr b.b.b~~~',
      ),
      ...strikes(48, 'b..b.... b..b.... b.l.r.b. b~~~~~~~'),
      { beat: at(52), lane: 1, length: 0 },
      { beat: at(53) + 2, lane: 1, length: 0 },
    ],
    golden: [
      [at(8), at(12)],
      [at(20), at(24)],
      [at(28), at(32)],
      [at(40), at(44)],
    ],
    scenes: [
      { beat: 0, energy: 0.15 },
      { beat: at(12), energy: 0.4 },
      { beat: at(24), energy: 0.65 },
      { beat: at(36), energy: 1 },
      { beat: at(52), energy: 1 },
    ],
  }
}

// ------------------------------------------------------------- Offenbach

const GALOP_1 =
  'C5:4 D5 F5 E5 D5 | G5:2 G5:2 G5 A5 E5 F5 | D5:2 D5:2 D5 F5 E5 D5 | C5 C6 B5 A5 G5 F5 E5 D5'
const GALOP_2 =
  'C5:4 D5 F5 E5 D5 | G5:2 G5:2 G5 A5 E5 F5 | D5:2 D5:2 D5 F5 E5 D5 | C5 G5 D5 E5 C5:4'
const GALOP_BASS =
  'C2:2 G2:2 G1:2 D2:2 | C2:2 G2:2 C2:2 G2:2 | G1:2 D2:2 G1:2 D2:2 | C2:2 E2:2 G1:2 B1:2'
const GALOP_BASS_2 =
  'C2:2 G2:2 G1:2 D2:2 | C2:2 G2:2 C2:2 G2:2 | G1:2 D2:2 G1:2 D2:2 | C2:2 G1:2 C2:2 r:2'
const GALOP_CHIPS =
  'r E4+G4 r E4+G4 r F4+B4 r F4+B4 | r E4+G4 r E4+G4 r E4+G4 r E4+G4 | r F4+B4 r F4+B4 r F4+B4 r F4+B4 | r E4+G4 r E4+G4 r F4+B4 r F4+B4'
const KICK_LINE =
  'F5 A5 C6 A5 F5:2 C5:2 | F5 A5 C6 A5 G5:4 | E5 G5 C6 G5 E5:2 C5:2 | D5 E5 F5 F#5 G5:4'
const KICK_LINE_BASS =
  'F2:2 C2:2 F2:2 C2:2 | F2:2 C2:2 G2:2 D2:2 | C2:2 G2:2 C2:2 G2:2 | D2:2 D2:2 G2:2 G1:2'

function galop(): HeroSong {
  const events: SongEvent[] = []
  const round = (bar: number, transpose: number, big: boolean) => {
    const parts = [
      [GALOP_1, GALOP_BASS],
      [GALOP_2, GALOP_BASS_2],
    ] as const
    parts.forEach(([melody, bass], i) => {
      const b = at(bar + i * 4)
      events.push(
        ...tune('strings', b, melody, { velocity: 0.72, transpose, gate: 0.6 }),
        ...tune('flute', b, melody, {
          velocity: 0.45,
          transpose: transpose + 12,
          gate: 0.6,
        }),
        ...tune('pizz', b, bass, { velocity: 0.85, transpose }),
        ...tune('bass', b, bass, { velocity: 0.5, transpose, gate: 0.5 }),
        ...tune('pizz', b, GALOP_CHIPS, { velocity: 0.5, transpose }),
      )
      if (big)
        events.push(
          ...tune('brass', b, melody, { velocity: 0.62, transpose, gate: 0.6 }),
          ...tune('brass', b, GALOP_CHIPS, {
            velocity: 0.4,
            transpose,
            gate: 0.4,
          }),
        )
    })
    events.push(
      ...beat('kick', bar, 8, 'x.x.x.x.', big ? 0.9 : 0.6),
      ...beat('snare', bar, 8, '.o.o.o.o .o.o.oxx', big ? 0.75 : 0.5),
      ...beat('crash', bar, 1, 'x.......', 0.75),
    )
  }
  const kickLine = (bar: number, transpose: number) => {
    const b = at(bar)
    events.push(
      ...tune('brass', b, KICK_LINE, { velocity: 0.66, transpose, gate: 0.55 }),
      ...tune('reed', b, KICK_LINE, {
        velocity: 0.5,
        transpose: transpose - 12,
      }),
      ...tune('pizz', b, KICK_LINE_BASS, { velocity: 0.85, transpose }),
      ...tune('bass', b, KICK_LINE_BASS, {
        velocity: 0.55,
        transpose,
        gate: 0.5,
      }),
      ...beat('kick', bar, 4, 'x.x.x.x.', 0.7),
      ...beat('clap', bar, 4, '........ ....x.x.', 0.7),
      ...beat('snare', bar, 4, '.o.o.o.o', 0.5),
    )
  }
  events.push(
    ...tune(
      'strings',
      0,
      'G4 G4 G4 G4 G4+B4 G4+B4 G4+B4 G4+B4 | G4+B4+D5 G4+B4+D5 G4+B4+D5 G4+B4+D5 G4+B4+D5+F5:4',
      { gate: 0.5 },
    ),
    ...tune('brass', 4, 'G3 G3 G3 G3 G3+B3+D4+F4:4', {
      velocity: 0.7,
      gate: 0.6,
    }),
    ...beat('snare', 0, 2, 'oooooooooooooooo oooooooox.......', 0.6),
  )
  round(2, 0, false)
  kickLine(10, 0)
  kickLine(14, 0)
  round(18, 2, false)
  kickLine(26, 2)
  events.push(
    ...tune(
      'strings',
      at(30),
      'A4+E5 A4+E5 A4+E5 A4+E5 B4+E5 B4+E5 B4+E5 B4+E5 | C5+E5 C5+E5 C5+E5 C5+E5 E5+G#5+B5:4',
      { velocity: 0.75, gate: 0.5 },
    ),
    ...tune('brass', at(30), 'A2:8 | A2:4 E3+G#3+B3+D4:4', { velocity: 0.7 }),
    ...beat('snare', 30, 2, 'oooooooooooooooo xxxxxxxxx.......', 0.7),
  )
  round(32, 5, true)
  round(40, 5, true)
  events.push(
    ...tune(
      'strings',
      at(48),
      'F4+A4+C5+F5:2 F4+A4+C5+F5:2 F4+A4+C5+F5:2 F4+A4+C5+F5:2 | F4+A4+C5+F5 r F4+A4+C5+F5 r F4+A4+C5+F5:4',
      { velocity: 0.95, gate: 0.6 },
    ),
    ...tune(
      'brass',
      at(48),
      'F3+C4+F4+A4:2 F3+C4+F4+A4:2 F3+C4+F4+A4:2 F3+C4+F4+A4:2 | F3+C4+F4+A4 r F3+C4+F4+A4 r F3+C4+F4+A4:4',
      { velocity: 0.9, gate: 0.6 },
    ),
    ...beat('kick', 48, 2, 'x.x.x.x. x.x.x...', 1),
    ...beat('crash', 48, 2, 'x.x.x.x. x.x.x...', 0.8),
    ...beat('timpani', 48, 2, 'x.x.x.x. x.x.x...', 0.8, 4, 41),
  )
  return {
    id: 'galop',
    title: "Can-Can't Stop, Won't Stop",
    credit: 'After Jacques Offenbach, 1858',
    blurb: 'Kick on the beat. Ting between the kicks.',
    bestOn: 'triangle',
    hall: 'opera',
    beats: at(51),
    beatsPerBar: 4,
    tempo: [
      { beat: 0, bpm: 138 },
      { beat: at(18), bpm: 146 },
      { beat: at(32), bpm: 156 },
      { beat: at(48), bpm: 172 },
    ],
    events,
    strikes: [
      ...strikes(0, '........ ....b~~~'),
      ...strikes(
        2,
        'b...l.r. b.b...l. b.b...r. ....b... b...l.r. b.b...l. b.b...r. l.r.b...',
      ),
      ...strikes(
        10,
        'l.r.b... l.r.b.b. r.l.b... ..b.b.b. l.r.b... l.r.b.b. r.l.b... ....b~~~',
      ),
      ...strikes(
        18,
        'b..lr.b. b.b.l.r. b.b.r.l. b.l.b.r. b..lr.b. b.b.l.r. b.b.r.l. l.r.b...',
      ),
      ...strikes(26, 'l.r.b.b. l.r.b.b. r.l.b.b. ..b.b.b. '),
      ...strikes(30, 'b~~~~~~~ l.r.b...'),
      ...strikes(
        32,
        'b.lrb.lr b.b.lrb. b.b.rlb. b.lrb.rl b.lrb.lr b.b.lrb. b.b.rlb. lrlrb...',
      ),
      ...strikes(
        40,
        'l.b.r.b. b.b.lrb. b.b.rlb. lrlrlrlr l.b.r.b. b.b.lrb. b.b.rlb. lrlrb~~~',
      ),
      ...strikes(48, 'b.b.b.b. l.r.b...'),
    ],
    golden: [
      [at(6), at(10)],
      [at(14), at(18)],
      [at(26), at(30)],
      [at(36), at(40)],
    ],
    scenes: [
      { beat: 0, energy: 0.3 },
      { beat: at(2), energy: 0.55 },
      { beat: at(18), energy: 0.7 },
      { beat: at(30), energy: 0.45 },
      { beat: at(32), energy: 1 },
    ],
  }
}

// -------------------------------------------------------------- Originals

const BARN_RIFF =
  'E2 r E2 G2 r E2 A2 Bb2 | A2 r G2 E2 r:2 D2 D#2 | E2 r E2 G2 r E2 B2 D3 | C#3 r B2 G2 A2 r G2 r'
const BARN_CLAV =
  'r E4+G4 r E4+G4 r:2 D4+G4 r | r E4+G4 r D4+F#4 r:2 E4+A4 r | r E4+G4 r E4+G4 r:2 D4+G4 r | r E4+A4 r E4+G4 r D4+F#4 r:2'
const BARN_CHORUS_CHORDS =
  'E2+B2:3 E2+B2:1 G2+D3:4 | A2+E3:3 A2+E3:1 D3+A3:4 | E2+B2:3 E2+B2:1 G2+D3:4 | A2+E3:4 B2+F#3:4'
const BARN_CHORUS_BASS =
  'E2 E2 E2 E2 G2 G2 G2 G2 | A2 A2 A2 A2 D2 D2 D2 D2 | E2 E2 E2 E2 G2 G2 G2 G2 | A2 A2 A2 A2 B2 B2 B2 B2'
const BARN_LEAD =
  'B4:3 A4 G4:2 E4:2 | A4:2 C5:2 D5:3 B4 | B4:3 D5 E5:2 D5:2 | C5:2 A4:2 B4:4'
const BARN_HORNS =
  'E4+G4+B4 r:2 E4+G4+B4 G4+B4+D5:4 | A4+C5+E5 r:2 A4+C5+E5 F#4+A4+D5:4 | E4+G4+B4 r:2 E4+G4+B4 G4+B4+D5:4 | A4+C5+E5:4 F#4+B4+D#5:4'

function bovine(): HeroSong {
  const events: SongEvent[] = []
  const riff = (bar: number, drums: boolean) => {
    events.push(
      ...tune('guitar', at(bar), BARN_RIFF, { velocity: 0.7, gate: 0.75 }),
      ...tune('bass', at(bar), BARN_RIFF, { velocity: 0.85, gate: 0.8 }),
    )
    if (drums) groove(bar)
  }
  const groove = (bar: number) =>
    events.push(
      ...beat('kick', bar, 4, 'x..o.x.. x..o.xo.', 0.95),
      ...beat('snare', bar, 4, '..x...x.', 0.85),
      ...beat('hat', bar, 4, 'xoxoxoxo', 0.4),
    )
  const verse = (bar: number) => {
    events.push(
      ...tune('bass', at(bar), BARN_RIFF, { velocity: 0.8, gate: 0.7 }),
      ...tune('clav', at(bar), BARN_CLAV, { velocity: 0.65, gate: 0.6 }),
    )
    groove(bar)
  }
  const chorus = (bar: number, horns: boolean) => {
    events.push(
      ...tune('guitar', at(bar), BARN_CHORUS_CHORDS, { velocity: 0.85 }),
      ...tune('bass', at(bar), BARN_CHORUS_BASS, { velocity: 0.85, gate: 0.8 }),
      ...tune('lead', at(bar), BARN_LEAD, { velocity: 0.62 }),
      ...beat('kick', bar, 4, 'x..xx... x..xx.x.', 1),
      ...beat('snare', bar, 4, '..x...x. ..x...xx', 0.95),
      ...beat('hat', bar, 4, 'x.x.x.x.', 0.55),
      ...beat('crash', bar, 1, 'x.......', 0.85),
    )
    if (horns)
      events.push(
        ...tune('brass', at(bar), BARN_HORNS, { velocity: 0.7, gate: 0.7 }),
      )
  }
  events.push(...beat('hat', 2, 2, 'x.x.x.x. x.x.xoxo', 0.4))
  events.push(...beat('tom', 3, 1, '......xx', 0.8))
  riff(4, true)
  riff(8, true)
  verse(12)
  verse(16)
  chorus(20, false)
  chorus(24, true)
  riff(28, true)
  // The herd listens: four bars of cowbell against single hits.
  for (const bar of [32, 33, 34, 35])
    events.push(
      ...tune('guitar', at(bar), 'E2+B2 r:7', { velocity: 0.9 }),
      ...tune('brass', at(bar), 'E3+B3+E4+G4 r:7', { velocity: 0.85 }),
      ...beat('kick', bar, 1, 'x.......', 1),
      ...beat('crash', bar, 1, 'x.......', 0.6),
    )
  events.push(...beat('tom', 35, 1, '....xxxx', 0.9))
  chorus(36, true)
  chorus(40, true)
  events.push(
    ...tune('guitar', at(44), 'E2+B2 r E2+B2 r G2+D3 r A2+E3 r | E2+B2+E3:8', {
      velocity: 1,
    }),
    ...tune('bass', at(44), 'E2 r E2 r G2 r A2 r | E1:8', { velocity: 1 }),
    ...tune(
      'brass',
      at(44),
      'E4+G4+B4 r E4+G4+B4 r G4+B4+D5 r A4+C#5+E5 r | E4+G#4+B4+E5:8',
      { velocity: 0.9 },
    ),
    ...beat('kick', 44, 2, 'x.x.x.x. x.......', 1),
    ...beat('crash', 44, 2, 'x...x... x.......', 0.9),
    ...beat('snare', 44, 1, '..x...x.', 0.9),
  )
  return {
    id: 'bovine-intervention',
    title: 'Bovine Intervention',
    credit: 'Original for Kind Band',
    blurb: 'Heavy barn rock. The bell leads the herd.',
    bestOn: 'cowbell',
    hall: 'arena',
    beats: at(47),
    beatsPerBar: 4,
    tempo: [{ beat: 0, bpm: 112 }],
    events,
    strikes: [
      ...strikes(0, 'b.b.b.b. b.b.b.b. b.l.b.r. b.l.b.r.'),
      ...strikes(
        4,
        'b.b.b.b. b.b.b.r. b.b.b.b. l.r.b... b.b.b.b. b.b.b.r. b.b.b.b. lrlrb...',
      ),
      ...strikes(
        12,
        'r..r..l. r..r..b. r..r..l. b.l.b.l. r..r..l. r..r..b. r..r..l. l.l.rrb.',
      ),
      ...strikes(
        20,
        'b.l.b.l. b.l.b.r. b.l.b.l. b.b.r~~~ b.l.b.l. b.l.b.r. b.l.b.l. b.b.r~~~',
      ),
      ...strikes(28, 'b.b.b.b. b.b.b.r. b.b.b.b. lrlrb...'),
      ...strikes(32, '..l.l.b. ..rrl.b. ..l.rrb. ..lrlrb.'),
      ...strikes(
        36,
        'b.llb.ll b.l.b.rr b.llb.ll b.b.r~~~ b.llb.rr b.l.b.rr b.llb.rr l.r.b~~~',
      ),
      ...strikes(44, 'b.b.l.r. b.......'),
    ],
    golden: [
      [at(8), at(12)],
      [at(16), at(20)],
      [at(24), at(28)],
      [at(32), at(36)],
    ],
    scenes: [
      { beat: 0, energy: 0.35 },
      { beat: at(4), energy: 0.7 },
      { beat: at(12), energy: 0.5 },
      { beat: at(20), energy: 0.95 },
      { beat: at(28), energy: 0.7 },
      { beat: at(32), energy: 0.4 },
      { beat: at(36), energy: 1 },
    ],
  }
}

function discoHeifer(): HeroSong {
  const events: SongEvent[] = []
  const chords = [
    ['A1', 'A3+C4+E4+G4'],
    ['F1', 'F3+A3+C4+E4'],
    ['D2', 'D3+A3+C4+F4'],
    ['E2', 'E3+G#3+B3+D4'],
  ] as const
  const bars = (bar: number, count: number, layers: number) => {
    for (let i = 0; i < count; i++) {
      const [root, chord] = chords[i % 4]!
      const up = root.replace(/\d/, (n) => String(Number(n) + 1))
      const b = at(bar + i)
      events.push(
        ...tune(
          'bass',
          b,
          `${root} ${up} ${root} ${up} ${root} ${up} ${root} ${up}`,
          { velocity: 0.8, gate: 0.6 },
        ),
      )
      if (layers >= 1)
        events.push(
          ...tune('clav', b, `r ${chord} r:2 ${chord} r ${chord} r`, {
            velocity: 0.55,
            gate: 0.5,
          }),
        )
      if (layers >= 2)
        events.push(
          ...tune('strings', b, `${chord}:8`, {
            velocity: 0.42,
            transpose: 12,
          }),
        )
    }
    events.push(
      ...beat('kick', bar, count, 'x.x.x.x.', 0.95),
      ...beat('hat', bar, count, '.x.x.x.x', 0.5),
      ...beat('clap', bar, count, '..x...x.', 0.7),
      ...beat('crash', bar, 1, 'x.......', 0.6),
    )
  }
  const TUNE =
    'E5:3 D5 C5:2 A4:2 | C5:3 A4 G4:2 F4:2 | A4:2 C5:2 D5:2 F5:2 | E5:6 r:2'
  const ANSWER =
    'A5:2 G5 E5:3 r:2 | F5:2 E5 C5:3 r:2 | D5 E5 F5 E5 D5 C5 A4:2 | B4:4 G#4:4'
  events.push(...beat('kick', 0, 4, 'x.x.x.x.', 0.9))
  events.push(...beat('hat', 2, 2, '.x.x.x.x', 0.45))
  bars(4, 8, 1)
  bars(12, 8, 2)
  events.push(
    ...tune('lead', at(12), TUNE, { velocity: 0.55 }),
    ...tune('lead', at(16), TUNE, { velocity: 0.55 }),
  )
  bars(20, 8, 2)
  events.push(
    ...tune('strings', at(20), ANSWER, { velocity: 0.7, gate: 0.8 }),
    ...tune('strings', at(24), ANSWER, { velocity: 0.7, gate: 0.8 }),
    ...tune(
      'brass',
      at(20),
      'A4+C5+E5 r:7 | F4+A4+C5 r:7 | D4+F4+A4 r:7 | E4+G#4+B4 r E4+G#4+B4 r E4+G#4+B4 r:3',
      { velocity: 0.6, gate: 0.6 },
    ),
    ...tune(
      'brass',
      at(24),
      'A4+C5+E5 r:7 | F4+A4+C5 r:7 | D4+F4+A4 r:7 | E4+G#4+B4 r E4+G#4+B4 r E4+G#4+B4 r:3',
      { velocity: 0.6, gate: 0.6 },
    ),
  )
  events.push(
    ...beat('kick', 28, 4, 'x.x.x.x.', 0.9),
    ...beat('clap', 30, 2, '..x...x. x.x.xxxx', 0.7),
    ...tune('strings', at(28), 'A4:8 | B4:8 | C5:8 | E5:8', { velocity: 0.5 }),
  )
  bars(32, 8, 2)
  events.push(
    ...tune('lead', at(32), TUNE, { velocity: 0.6 }),
    ...tune('lead', at(36), TUNE, { velocity: 0.6, transpose: 12 }),
    ...tune('strings', at(32), ANSWER, { velocity: 0.65, gate: 0.8 }),
    ...tune('strings', at(36), ANSWER, { velocity: 0.65, gate: 0.8 }),
    ...tune('brass', at(40), 'A3+E4+A4+C5+E5:2 r:6', { velocity: 0.9 }),
    ...tune('bass', at(40), 'A1:2 r:6', { velocity: 1 }),
    ...beat('kick', 40, 1, 'x.......', 1),
    ...beat('crash', 40, 1, 'x.......', 0.9),
  )
  return {
    id: 'saturday-night-heifer',
    title: 'Saturday Night Heifer',
    credit: 'Original for Kind Band',
    blurb: 'Four on the floor, one bell, no regrets.',
    bestOn: 'cowbell',
    hall: 'arena',
    beats: at(42),
    beatsPerBar: 4,
    tempo: [{ beat: 0, bpm: 120 }],
    events,
    strikes: [
      ...strikes(0, '........ b...b... b.b.b.b. b.b.l.r.'),
      ...strikes(
        4,
        'b..b..b. l..l..r. b..b..b. l.r.b... b..b..b. l..l..r. b..b..b. l.r.b.b.',
      ),
      ...strikes(
        12,
        'b.l.b.l. b.l.b.r. b.l.b.l. b...r~~~ b.l.b.l. b.l.b.r. b.l.b.l. b.r.b.r.',
      ),
      ...strikes(
        20,
        'b.lrb.l. b.lrb.r. b.lrb.l. b.b.b... b.lrb.l. b.lrb.r. b.lrb.l. b.b.b...',
      ),
      ...strikes(28, 'l...r... l.r.l.r. b.b.b.b. bbbbb~~~'),
      ...strikes(
        32,
        'b.llb.rr b.llb.rr b.lrb.lr b...r~~~ b.llb.rr b.llb.rr b.lrb.lr lrlrlrlr',
      ),
      ...strikes(40, 'b....... '),
    ],
    golden: [
      [at(8), at(12)],
      [at(16), at(20)],
      [at(24), at(28)],
      [at(36), at(40)],
    ],
    scenes: [
      { beat: 0, energy: 0.35 },
      { beat: at(4), energy: 0.6 },
      { beat: at(12), energy: 0.75 },
      { beat: at(20), energy: 0.95 },
      { beat: at(28), energy: 0.45 },
      { beat: at(32), energy: 1 },
    ],
  }
}

function longRest(): HeroSong {
  const events: SongEvent[] = []
  const chords = [
    'D3+A3+D4+F#4',
    'B2+F#3+B3+D4',
    'G2+D3+B3+D4',
    'A2+E3+A3+D4',
    'F#2+D3+A3+D4',
    'G2+D3+G3+B3',
    'E2+E3+G3+B3',
    'A2+E3+G3+C#4',
    'Bb2+F3+Bb3+D4',
    'G2+D3+Bb3+D4',
    'A2+D3+F#3+D4',
    'A2+E3+G3+C#4',
  ]
  const MELODY =
    'F#5:4 A5:3 G5 | F#5:6 D5:2 | G5:4 B5:3 A5 | A5:4 E5:4 | F#5:4 A5:2 D6:2 | B5:6 G5:2 | E5:2 F#5:2 G5:2 B5:2 | A5:8 | Bb5:4 D6:3 C6 | Bb5:4 G5:4 | A5:2 F#5:2 D6:2 F#6:2 | E6:8'
  chords.forEach((chord, bar) => {
    const swell = 0.28 + bar * 0.055
    events.push(
      ...tune('strings', at(bar), `${chord}:8`, { velocity: swell }),
      ...(bar >= 4
        ? tune('choir', at(bar), `${chord}:8`, {
            velocity: swell * 0.8,
            transpose: 12,
          })
        : []),
      ...(bar >= 8
        ? tune('brass', at(bar), `${chord}:8`, { velocity: swell * 0.8 })
        : []),
    )
  })
  events.push(
    ...tune('strings', 0, MELODY, { velocity: 0.62 }),
    ...tune('flute', at(4), MELODY.split('|').slice(4).join('|'), {
      velocity: 0.45,
    }),
    ...beat('timpani', 10, 2, 'oooooooo xxxxxxxxxxxxxxxx', 0.7, 4, 45),
    ...tune('strings', at(14), 'D3+A3+D4+F#4+A4+D5:14', { velocity: 1 }),
    ...tune('brass', at(14), 'D3+A3+D4+F#4+A4:14', { velocity: 1 }),
    ...tune('choir', at(14), 'D4+F#4+A4+D5:14', { velocity: 1 }),
    ...beat('timpani', 14, 1, 'x.......', 1, 4, 38),
    ...beat('crash', 14, 1, 'x.......', 1),
  )
  return {
    id: 'the-long-rest',
    title: 'The Long Rest',
    credit: 'Original for Kind Band',
    blurb: 'Thirteen bars of longing. One note. Yours.',
    bestOn: 'triangle',
    hall: 'opera',
    beats: at(16),
    beatsPerBar: 4,
    tempo: [
      { beat: 0, bpm: 72 },
      { beat: at(10), bpm: 72 },
      { beat: at(12), bpm: 60 },
    ],
    events,
    strikes: [{ beat: at(13), lane: 1, length: 0 }],
    golden: [],
    scenes: [
      { beat: 0, energy: 0.2 },
      { beat: at(8), energy: 0.5 },
      { beat: at(12), energy: 0 },
      { beat: at(13), energy: 1 },
    ],
    longRest: true,
  }
}

// ----------------------------------------------------- Written for spoons

/** One bar of the famous three-against-one, softly, with its octave below. */
const moonBar = (bass: string, first: string, second = first) =>
  [first, first, second, second].join(' ') + `|${bass}`

// The opening of the "Moonlight" sonata: bass and right hand for each bar.
const MOON_BARS = [
  moonBar('C#2+C#3:12', 'G#3 C#4 E4'),
  moonBar('A1+A2:6 F#1+F#2:6', 'A3 C#4 E4', 'A3 D4 F#4'),
  'G#3 C4 F#4 G#3 C#4 E4 G#3 C#4 D#4 F#3 C4 D#4|G#1+G#2:12',
  'E3 G#3 C#4 G#3 C#4 E4 G#3 C#4 E4 G#3 C#4 E4|C#2+C#3:12',
  moonBar('C2+C3:12', 'G#3 D#4 F#4'),
  moonBar('C#2+C#3:6 F#1+F#2:6', 'G#3 C#4 E4', 'A3 C#4 F#4'),
  'G#3 B3 E4 G#3 B3 E4 A3 B3 D#4 A3 B3 D#4|B1+B2:12',
  moonBar('E2+E3:12', 'G#3 B3 E4'),
] as const
// Its melody, in quarters of a beat, from the fourth bar's last beat.
const MOON_TUNE =
  'r:12 G#4:3 G#4 | G#4:12 G#4:3 G#4 | G#4:8 A4:8 | G#4:8 F#4:4 B4:4 | E4:12 r:4'

/** The storm from the last movement: three waves up a chord and two blows at the top. */
const STORM: readonly (readonly [string, string])[] = [
  [
    'C#2',
    'G#3 C#4 E4 G#4 C#4 E4 G#4 C#5 E4 G#4 C#5 E5 C#5+E5+G#5:2 C#5+E5+G#5:2',
  ],
  [
    'C2',
    'G#3 C4 D#4 G#4 C4 D#4 G#4 C5 D#4 G#4 C5 D#5 C5+D#5+G#5:2 C5+D#5+G#5:2',
  ],
  ['B1', 'G#3 C#4 F4 G#4 C#4 F4 G#4 B4 F4 G#4 B4 C#5 B4+C#5+F5:2 B4+C#5+F5:2'],
  [
    'A1',
    'A3 C#4 F#4 A4 C#4 F#4 A4 C#5 F#4 A4 C#5 F#5 C#5+F#5+A5:2 C#5+F#5+A5:2',
  ],
  ['F#1', 'A3 D4 F#4 A4 D4 F#4 A4 D5 F#4 A4 D5 F#5 D5+F#5+A5:2 D5+F#5+A5:2'],
  [
    'G#1',
    'G#3 C#4 E4 G#4 C#4 E4 G#4 C#5 E4 G#4 C#5 E5 C#5+E5+G#5:2 C#5+E5+G#5:2',
  ],
  [
    'G#1',
    'G#3 C4 F#4 G#4 C4 F#4 G#4 C5 F#4 G#4 C5 D#5 C5+D#5+F#5:2 C5+D#5+F#5:2',
  ],
  [
    'G#1',
    'D#5 C5 G#4 F#4 C5 G#4 F#4 D#4 G#4 F#4 D#4 C4 G#3+C4+F#4:2 G#3+C4+F#4:2',
  ],
]
/** The chords under the tune when it comes back dancing. */
const MOON_DANCE: readonly (readonly [string, string, string])[] = [
  ['C#2', 'G#2', 'E4+G#4+C#5'],
  ['C2', 'G#1', 'D#4+F#4+C5'],
  ['C#2', 'F#1', 'E4+A4+C#5'],
  ['B1', 'F#1', 'D#4+F#4+B4'],
  ['E2', 'B1', 'E4+G#4+B4'],
  ['A1', 'E2', 'E4+A4+C#5'],
  ['F#1', 'A1', 'D4+F#4+A4'],
  ['G#1', 'D#2', 'D#4+F#4+C5'],
]
const MOON_DANCE_TUNE =
  'G#4:12 G#4:3 G#4 | G#4:12 G#4:3 G#4 | G#4:8 A4:8 | G#4:8 F#4:4 B4:4 | E4:12 G#4:3 G#4 | A4:12 A4:3 A4 | A4:4 F#4:4 D5:4 A4:4 | G#4:16'

function spoonlight(): HeroSong {
  const events: SongEvent[] = []
  MOON_BARS.forEach((text, bar) => {
    const [hand, bass] = text.split('|') as [string, string]
    const quiet = 0.62 + bar * 0.02
    const thirds = { unit: 1 / 3 }
    events.push(
      ...tune('pizz', at(bar), hand, { ...thirds, velocity: quiet + 0.15 }),
      ...tune('strings', at(bar), hand, {
        ...thirds,
        velocity: quiet - 0.12,
        gate: 1,
      }),
      ...tune('strings', at(bar), bass, { ...thirds, velocity: quiet }),
    )
  })
  events.push(
    ...tune('flute', at(3), MOON_TUNE, { velocity: 0.62, unit: 0.25 }),
    ...tune('strings', at(3), MOON_TUNE, { velocity: 0.5, unit: 0.25 }),
    // Somebody opens the cutlery drawer.
    ...tune('strings', at(8), 'G#2+D#3+F#3+C4:8', { velocity: 0.6 }),
    ...tune('brass', at(8), 'r:4 G#2+D#3+F#3+C4:4', { velocity: 0.5 }),
    ...beat('timpani', 8, 1, 'ooooooooxxxxxxxx', 0.75, 4, 44),
  )
  const storm = (bar: number, count: number, size: 1 | 2) => {
    for (let i = 0; i < count; i++) {
      const [root, wave] = STORM[i % 8]!
      const b = at(bar + i)
      const fast = { unit: 0.25 }
      const up = root.replace(/\d/, (n) => String(Number(n) + 1))
      const walk = `${root} ${up} ${root} ${up} ${root} ${up} ${root} ${root}`
      const top = wave.slice(wave.lastIndexOf(' ') + 1).replace(':2', '')
      const blows = `r:6 ${top} ${top}`
      events.push(
        ...tune('banjo', b, wave, { ...fast, velocity: 0.8 }),
        ...tune('strings', b, wave, { ...fast, velocity: 0.62, gate: 0.7 }),
        ...tune('bass', b, walk, { velocity: 0.8, gate: 0.7 }),
        ...tune('squeeze', b, blows, { velocity: 0.75, gate: 0.7 }),
      )
      if (size === 2)
        events.push(
          ...tune('guitar', b, walk, { velocity: 0.7, gate: 0.65 }),
          ...tune('brass', b, blows, {
            velocity: 0.8,
            gate: 0.7,
            transpose: -12,
          }),
        )
    }
    events.push(
      ...beat('kick', bar, count, 'x.x.x.xx', 0.9),
      ...beat('snare', bar, count, '..x...xx', size === 2 ? 0.85 : 0.65),
      ...beat('hat', bar, count, 'xoxoxoxo', 0.4),
      ...beat('crash', bar, 1, 'x.......', 0.85),
    )
  }
  const dance = (bar: number, big: boolean) => {
    const b = at(bar)
    MOON_DANCE.forEach(([low, fifth, chord], i) => {
      const c = at(bar + i)
      events.push(
        ...tune('bass', c, `${low}:2 ${fifth}:2 ${low}:2 ${fifth}:2`, {
          velocity: 0.85,
          gate: 0.7,
        }),
        ...tune('banjo', c, `r ${chord} r ${chord} r ${chord} r ${chord}`, {
          velocity: 0.55,
        }),
      )
      if (big)
        events.push(
          ...tune('choir', c, `${chord}:8`, { velocity: 0.55 }),
          ...tune('guitar', c, `${low}:2 ${fifth}:2 ${low}:2 ${fifth}:2`, {
            velocity: 0.7,
            gate: 0.7,
          }),
        )
    })
    events.push(
      ...tune('squeeze', b, MOON_DANCE_TUNE, { velocity: 0.8, unit: 0.25 }),
      ...tune('strings', b, MOON_DANCE_TUNE, {
        velocity: 0.7,
        unit: 0.25,
        transpose: 12,
      }),
      ...beat('kick', bar, 8, 'x...x...', 0.9),
      ...beat('snare', bar, 8, '.o.o.o.o', 0.55),
      ...beat('clap', bar, 8, '..x...x.', big ? 0.75 : 0.5),
      ...beat('hat', bar, 8, '.x.x.x.x', 0.4),
      ...beat('crash', bar, 1, 'x.......', 0.7),
    )
    if (big)
      events.push(
        ...tune('brass', b, MOON_DANCE_TUNE, { velocity: 0.7, unit: 0.25 }),
      )
  }
  storm(9, 8, 1)
  dance(17, false)
  storm(25, 8, 2)
  // Stop time: the orchestra asks, the spoons answer.
  ;['C#', 'A', 'F#', 'G#'].forEach((root, i) => {
    const chord = ['E3+G#3+C#4', 'E3+A3+C#4', 'D3+F#3+A3', 'D#3+F#3+C4'][i]!
    events.push(
      ...tune('brass', at(33 + i), `${chord} r:7`, { velocity: 0.9 }),
      ...tune('strings', at(33 + i), `${chord} r:7`, {
        velocity: 0.9,
        transpose: 12,
      }),
      ...tune('guitar', at(33 + i), `${root}2 r:7`, { velocity: 0.9 }),
      ...tune('bass', at(33 + i), `${root}${i ? 1 : 2} r:7`, { velocity: 1 }),
      ...beat('kick', 33 + i, 1, 'x.......', 1),
      ...beat('crash', 33 + i, 1, 'x.......', 0.6),
    )
  })
  events.push(...beat('tom', 36, 1, '....xxxx', 0.9))
  dance(37, true)
  storm(45, 8, 2)
  for (const [bar, chord, root] of [
    [53, 'E4+G#4+C#5', 'C#2'],
    [54, 'D#4+F#4+C5', 'G#1'],
  ] as const)
    for (const b of [0, 1.5, 3])
      events.push(
        ...tune('brass', at(bar) + b, chord, { velocity: 1 }),
        ...tune('strings', at(bar) + b, chord, { velocity: 1, transpose: 12 }),
        ...tune('guitar', at(bar) + b, root, { velocity: 1 }),
        ...tune('bass', at(bar) + b, root, { velocity: 1 }),
        {
          beat: at(bar) + b,
          voice: 'kick',
          midi: 36,
          length: 0.5,
          velocity: 1,
        },
        {
          beat: at(bar) + b,
          voice: 'crash',
          midi: 49,
          length: 1,
          velocity: 0.8,
        },
      )
  events.push(
    ...tune('strings', at(55), 'C#4+E4+G#4+C#5:7', { velocity: 1 }),
    ...tune('brass', at(55), 'C#3+G#3+C#4+E4:7', { velocity: 1 }),
    ...tune('choir', at(55), 'C#4+E4+G#4+C#5:7', { velocity: 1 }),
    ...tune('guitar', at(55), 'C#2+G#2+C#3:7', { velocity: 1 }),
    ...beat('crash', 55, 1, 'x.......', 1),
    ...beat('timpani', 55, 1, 'xxxxxxxxxxxxxxxx', 0.7, 4, 37),
    // And the moon, which has been waiting.
    ...tune('pizz', at(56), 'G#3 C#4 E4 G#3 C#4 E4 G#3 C#4 E4 G#3 C#4 E4', {
      unit: 1 / 3,
      velocity: 0.55,
    }),
    ...tune('strings', at(56), 'C#2+C#3:12', { unit: 1 / 3, velocity: 0.45 }),
    ...tune('strings', at(57), 'C#2+C#3+G#3+E4:7', { velocity: 0.4 }),
  )
  return {
    id: 'spoonlight-sonata',
    title: 'Spoonlight Sonata',
    credit: 'After Ludwig van Beethoven, 1801',
    blurb: 'A quiet night. Then somebody opens the cutlery drawer.',
    bestOn: 'spoons',
    hall: 'opera',
    beats: at(59),
    beatsPerBar: 4,
    tempo: [
      { beat: 0, bpm: 69 },
      { beat: at(8), bpm: 69 },
      { beat: at(8) + 3.99, bpm: 72 },
      { beat: at(9), bpm: 148 },
      { beat: at(37), bpm: 154 },
      { beat: at(55), bpm: 158 },
      { beat: at(55) + 3.99, bpm: 150 },
      { beat: at(56), bpm: 69 },
    ],
    events,
    strikes: [
      // One solemn knock at a time.
      ...strikes(0, 'l... l... l.r. l... l.r. l.r. lr.r l.r. b~~~'),
      ...strikes(
        9,
        'l.r.l.rr l.r.l.rr l.r.l.rr l.r.b~~~ l.r.l.rr l.r.l.rr lrl.lrl. b~~~l.r.',
      ),
      ...strikes(
        17,
        'l.rrl.rr l.rrl.r. l.rrl.rr l.r.b~~~ l.rrl.rr l.rrl.r. l.b.l.b. l.r.b~~~',
      ),
      ...strikes(
        25,
        'lrlrl.rr lrlrl.rr lrlrl.rr l.b.b~~~ lrlrl.rr lrlrl.rr l.b.r.b. b~~~~~~~',
      ),
      ...strikes(33, '..lrlrl. ..rrb.l. ..lrlrb. ..b~~~~~'),
      ...strikes(
        37,
        'l.rrlbr. l.rrlbr. l.rrlbr. l.r.b~~~ l.rrlbr. l.rrlbr. lbr.lbr. l.r.b~~~',
      ),
      ...strikes(
        45,
        'lrlrl.rr lrlrl.rr lrlrlrlr l.b.b~~~ lrlrl.rr lrlrl.rr lrlrlrlr b~~~~~~~',
      ),
      ...strikes(53, 'l..r..b. l..r..b. b~~~~~~~ .... l...'),
    ],
    spoonsRest: [
      [0, at(4)],
      [at(56), at(59)],
    ],
    golden: [
      [at(13), at(17)],
      [at(21), at(25)],
      [at(29), at(33)],
      [at(41), at(45)],
    ],
    scenes: [
      { beat: 0, energy: 0.1 },
      { beat: at(4), energy: 0.2 },
      { beat: at(8), energy: 0.4 },
      { beat: at(9), energy: 0.85 },
      { beat: at(17), energy: 0.7 },
      { beat: at(25), energy: 0.95 },
      { beat: at(33), energy: 0.45 },
      { beat: at(37), energy: 1 },
      { beat: at(56), energy: 0.08 },
    ],
  }
}

// "The Rakes of Mallow", in print by 1733, and "Drowsy Maggie", in print by
// 1858. In quarters of a beat: a four-beat bar here is two bars of the tune.
const RAKES_A =
  'G4:2 B4:2 G4:2 B4:2 G4:2 B4:2 C5 B4 A4 G4 | F#4:2 A4:2 F#4:2 A4:2 F#4:2 A4:2 D5 C5 B4 A4 | G4:2 B4:2 G4:2 B4:2 G4:2 B4:2 D5:3 B4 | C5 B4 A4 G4 F#4 G4 A4 C5 B4:2 G4:2 G4:4'
const RAKES_B =
  'G5:2 F#5 E5 D5:2 C5:2 B4:2 C5:2 D5:4 | G5:2 F#5 E5 D5:2 C5:2 B4:2 D5:2 A4:4 | G5:2 F#5 E5 D5:2 C5:2 B4:2 C5:2 D5:4 | C5 B4 A4 G4 F#4 G4 A4 C5 B4:2 G4:2 G4:4'
const RAKES_A_CHORDS = ['G', 'G', 'D', 'D', 'G', 'G', 'D', 'G'] as const
const RAKES_B_CHORDS = ['G', 'G', 'C', 'D', 'G', 'G', 'D', 'G'] as const
const MAGGIE_A =
  'E4:2 B4 E4 D5 E4 B4 E4 E4:2 B4 E4 A4 F#4 D4 F#4 | E4:2 B4 E4 D5 E4 B4 E4 B4 A4 B4 C#5 D5 A4 F#4 D4'
const MAGGIE_B =
  'D5:2 F#5 D5 C#5:2 E5 C#5 D5 E5 F#5 G5 A5 F#5 G5 E5 | D5:2 F#5 D5 C#5:2 E5 C#5 B4 A4 B4 C#5 D5 A4 F#4 A4 | D5:2 F#5 D5 C#5:2 E5 C#5 D5 E5 F#5 G5 A5 F#5 G5 E5 | A5 F#5 G5 E5 F#5 D5 E5 C#5 B4 A4 B4 C#5 D5 A4 F#4 D4'
const MAGGIE_A_CHORDS = ['Em', 'D', 'Em', 'D'] as const
const MAGGIE_B_CHORDS = ['D', 'D', 'D', 'D', 'D', 'D', 'D', 'D'] as const
/** Bass note, its fifth and the chip on the offbeat, for half a bar. */
const REEL_CHORDS = {
  G: ['G2', 'D2', 'G3+B3+D4'],
  C: ['C2', 'G2', 'G3+C4+E4'],
  D: ['D2', 'A2', 'F#3+A3+D4'],
  Em: ['E2', 'B1', 'G3+B3+E4'],
} as const

function rakes(): HeroSong {
  const events: SongEvent[] = []
  const quick = { unit: 0.25 }
  const backing = (
    bar: number,
    chords: readonly (keyof typeof REEL_CHORDS)[],
    transpose: number,
    velocity: number,
  ) =>
    chords.forEach((name, i) => {
      const [root, fifth, chip] = REEL_CHORDS[name]
      const b = at(bar) + i * 2
      events.push(
        ...tune('bass', b, `${root}:2 ${fifth}:2`, {
          velocity,
          transpose,
          gate: 0.6,
        }),
        ...tune('banjo', b, `r ${chip} r ${chip}`, {
          velocity: velocity * 0.7,
          transpose,
        }),
      )
    })
  const stomp = (bar: number, count: number, size: 0 | 1 | 2) => {
    events.push(
      ...beat('kick', bar, count, 'x...x...', 0.75 + size * 0.1),
      ...beat('tom', bar, count, 'x.oxx.ox', 0.4 + size * 0.1),
    )
    if (size) events.push(...beat('clap', bar, count, '..x...x.', 0.55))
    if (size === 2)
      events.push(
        ...beat('snare', bar, count, '.oxo.oxo', 0.55),
        ...beat('hat', bar, count, 'xoxoxoxo', 0.35),
        ...beat('crash', bar, 1, 'x.......', 0.7),
      )
  }
  /** Four bars of tune: who carries it depends on how late the evening is. */
  const melody = (
    bar: number,
    text: string,
    size: 0 | 1 | 2,
    transpose = 0,
  ) => {
    const b = at(bar)
    events.push(
      ...tune('strings', b, text, {
        ...quick,
        velocity: 0.68 + size * 0.08,
        gate: 0.8,
        transpose,
      }),
    )
    if (size)
      events.push(
        ...tune('squeeze', b, text, {
          ...quick,
          velocity: 0.7,
          gate: 0.85,
          transpose,
        }),
        ...tune('flute', b, text, {
          ...quick,
          velocity: 0.45,
          transpose: transpose + 12,
        }),
      )
    if (size === 2)
      events.push(
        ...tune('banjo', b, text, { ...quick, velocity: 0.75, transpose }),
      )
  }
  // Feet first.
  stomp(0, 4, 0)
  events.push(
    ...tune('squeeze', at(2), 'G2+D3+G3:16', { velocity: 0.45 }),
    ...beat('clap', 2, 2, '..x...x.', 0.45),
  )
  const mallow = (bar: number, size: 0 | 1 | 2, transpose = 0) => {
    melody(bar, RAKES_A, size, transpose)
    backing(bar, RAKES_A_CHORDS, transpose, 0.75)
    melody(bar + 4, RAKES_B, size, transpose)
    backing(bar + 4, RAKES_B_CHORDS, transpose, 0.8)
    stomp(bar, 8, size)
  }
  mallow(4, 0)
  mallow(12, 1)
  // The room makes a circle.
  for (const [i, chord] of ['G', 'C', 'D', 'G'].entries()) {
    const [root, , chip] = REEL_CHORDS[chord as 'G' | 'C' | 'D']
    events.push(
      ...tune('squeeze', at(20 + i), `${chip} r:7`, { velocity: 0.9 }),
      ...tune('bass', at(20 + i), `${root} r:7`, { velocity: 0.95 }),
      ...beat('kick', 20 + i, 1, 'x.......', 0.95),
      ...beat('clap', 20 + i, 1, 'x.......', 0.7),
    )
  }
  const maggie = (bar: number, size: 1 | 2) => {
    for (const again of [0, 2]) {
      melody(bar + again, MAGGIE_A, size)
      backing(bar + again, MAGGIE_A_CHORDS, 0, 0.8)
    }
    melody(bar + 4, MAGGIE_B, size)
    backing(bar + 4, MAGGIE_B_CHORDS, 0, 0.85)
    stomp(bar, 8, size)
  }
  maggie(24, 1)
  maggie(32, 2)
  // Home again, a tone higher and rather faster than is wise.
  events.push(...tune('brass', at(39), 'r:4 E3+B3+E4+G#4:4', { velocity: 0.6 }))
  mallow(40, 2, 2)
  mallow(48, 2, 2)
  for (const bar of [48, 52])
    events.push(
      ...tune('brass', at(bar), bar === 48 ? RAKES_A : RAKES_B, {
        ...quick,
        velocity: 0.55,
        gate: 0.7,
        transpose: 2,
      }),
      ...tune(
        'guitar',
        at(bar),
        'A2+E3:8 | E2+B2:8 | A2+E3:8 | E2+B2:4 A2+E3:4',
        {
          velocity: 0.6,
        },
      ),
    )
  // The oldest joke in music, and the spoons get the last word.
  const knock = 'A4:2 E4 E4 F#4:2 E4:2'
  for (const [voice, shift] of [
    ['strings', 12],
    ['squeeze', 0],
    ['banjo', 0],
    ['bass', -24],
  ] as const)
    events.push(
      ...tune(voice, at(56), knock, {
        velocity: 0.95,
        gate: 0.6,
        transpose: shift,
      }),
    )
  events.push(
    ...beat('kick', 56, 1, 'x.xxx.x.', 0.95),
    ...beat('snare', 56, 1, 'x.xxx.x.', 0.7),
    ...tune('squeeze', at(57) + 2, 'A3+C#4+E4+A4:4', { velocity: 0.95 }),
    ...tune('strings', at(57) + 2, 'A3+E4+A4+C#5:4', { velocity: 1 }),
    ...tune('brass', at(57) + 2, 'A2+E3+A3+C#4:4', { velocity: 0.9 }),
    ...tune('bass', at(57) + 2, 'A1:4', { velocity: 1 }),
    ...beat('crash', 57, 1, '....x...', 0.9),
    ...beat('kick', 57, 1, '....x...', 1),
  )
  return {
    id: 'rakes-of-marshmallow',
    title: 'The Rakes of Marshmallow',
    credit: 'Traditional Irish reels, by 1733 and 1858',
    blurb: 'A kitchen, a fiddle, and a knee that will never be the same.',
    bestOn: 'spoons',
    hall: 'arena',
    beats: at(59),
    beatsPerBar: 4,
    tempo: [
      { beat: 0, bpm: 112 },
      { beat: at(12), bpm: 118 },
      { beat: at(24), bpm: 122 },
      { beat: at(40), bpm: 132 },
      { beat: at(56), bpm: 138 },
      { beat: at(56) + 0.01, bpm: 116 },
    ],
    events,
    strikes: [
      ...strikes(0, 'l...l... l...l... l.r.l.r. l.r.l.rr'),
      ...strikes(
        4,
        'l.r.l.r. l.r.l.r. l.r.l.r. l.r.b... l.r.l.r. l.r.b... l.r.l.r. l.r.b~~~',
      ),
      ...strikes(
        12,
        'l.rrl.r. l.rrl.r. l.rrl.r. lrlrb... l.rrl.r. l.r.b~~~ l.rrl.r. lrlrb~~~',
      ),
      ...strikes(20, '..lrlrb. ..rrl.b. ..lrlrlr ..b~~~~~'),
      ...strikes(
        24,
        'l.rrl.rr l.r.b... l.rrl.rr l.r.b... lrlrl.r. lrlrl.b. lrlrl.r. l.r.b~~~',
      ),
      ...strikes(
        32,
        'l.rrlbr. l.r.b.b. l.rrlbr. l.r.b~~~ lrlrlbr. lrlrlbr. lrlrlbr. b~~~l.r.',
      ),
      ...strikes(
        40,
        'l.rrl.rr l.rrl.rr l.rrl.rr lrlrb.b. lrlrl.b. lrlrb~~~ lrlrl.b. lrlrb~~~',
      ),
      ...strikes(
        48,
        'lbr.lbr. lbr.lbr. lbr.lbr. lrlrb~~~ lrlrlbr. lrlrb~~~ lrlrlrlr b~~~~~~~',
      ),
      // Two bits.
      ...strikes(57, '..l.b...'),
    ],
    spoonsRest: [[at(56), at(59)]],
    golden: [
      [at(8), at(12)],
      [at(20), at(24)],
      [at(32), at(36)],
      [at(44), at(48)],
    ],
    scenes: [
      { beat: 0, energy: 0.3 },
      { beat: at(4), energy: 0.5 },
      { beat: at(12), energy: 0.7 },
      { beat: at(20), energy: 0.4 },
      { beat: at(24), energy: 0.75 },
      { beat: at(32), energy: 0.9 },
      { beat: at(40), energy: 1 },
      { beat: at(56), energy: 0.6 },
      { beat: at(57) + 2, energy: 1 },
    ],
  }
}

export const HERO_SONGS: readonly HeroSong[] = [
  mountainKing(),
  bovine(),
  spoonlight(),
  galop(),
  discoHeifer(),
  rakes(),
  longRest(),
]

export const heroSong = (id: string): HeroSong | undefined =>
  HERO_SONGS.find((song) => song.id === id)

/** The setlist for one instrument: the songs written to flatter it come first. */
export const setlistFor = (instrument: string): readonly HeroSong[] => [
  ...HERO_SONGS.filter((song) => song.bestOn === instrument),
  ...HERO_SONGS.filter((song) => song.bestOn !== instrument),
]
