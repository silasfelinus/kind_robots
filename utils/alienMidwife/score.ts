// The Organic Orchestra, as it plays for this ward. It is a waltz, because that is how she
// breathes: hoo, hee, hee, and the hoo is the bass note. She calls for a bar and he answers for a
// bar, and that is the pulse of the whole shift; it hurries when she does and stops when she holds
// it. Round the two of them sits a small classical orchestra of the sounds Silas chose, one body
// or one supper to a chair, and every note of it is one whole recording left to finish:
//   gulps, snores and jugs have the bass · kisses are plucked on two and three
//   squelches are the piano · sleepy cats, straws and wheezes are the strings
//   noses, slurps and gurgles are the winds · wind is the brass · drips are the triangle
// There is one tune, a question and an answer. It is a lullaby, a panic and a hymn as well.
import type {
  Layer,
  Moment,
  Play,
  Scene,
  Score,
} from '../organicOrchestra/orchestra'
import type { Vec3 } from '../organicOrchestra/desk'
import { HARMONIC, chord, rung } from '../organicOrchestra/theory'
import type { Chord } from '../organicOrchestra/theory'
import { REMIXER } from './places'
import type { Breath, Game } from './game'
import type { Step } from './shift'
import { BABY_KINDS } from './voices'
import { REACH } from './kitchen'
import type { Player } from './kitchen'

export type Act =
  | 'orientation'
  | 'examination'
  | 'ladder'
  | 'incubation'
  | 'cradle'
  | 'hatching'
  | 'thief'
  | 'calling'
  | 'outbreak'
  | 'lullaby'
  | 'plumbing'
  | 'loading'
  | 'blending'
  | 'blessing'
  | 'bloat'
  | 'discharge'
/** What the orchestra knows of the ward. */
export type Ward = {
  act: Act
  step: Step
  /** 0 to 1 through whatever this act is about. */ far: number
  /** Awake and at large, asleep and about, and where. */ awake: {
    id: number
    at: Vec3
  }[]
  asleep: { id: number; at: Vec3 }[]
  jar: number
  machine: number
  ripe: number
  blend: number
  power: boolean
  /** How busy hands have been lately, 0 to 1. */ bustle: number
  /** Somebody is playing, or being taught, a tune: whatever else has a tune keeps it to itself. */ tune: boolean
  dennis: Vec3
  mother: Vec3
  jarAt: Vec3
}
const ACT_OF: Record<Step, Act> = {
  hello: 'orientation',
  open: 'orientation',
  drain: 'examination',
  wake: 'examination',
  hold: 'examination',
  egg: 'examination',
  scale: 'ladder',
  brood: 'incubation',
  cradle: 'cradle',
  tune: 'cradle',
  twist: 'hatching',
  tickle: 'hatching',
  punch: 'hatching',
  thief: 'thief',
  call: 'calling',
  mallet: 'outbreak',
  bonk: 'outbreak',
  gather: 'lullaby',
  heart: 'plumbing',
  spark: 'plumbing',
  load: 'loading',
  levers: 'loading',
  key: 'blessing',
  pour: 'blessing',
  burp: 'bloat',
  party: 'discharge',
}
export function wardOf(g: Game, bustle: number, tune: boolean): Ward {
  const s = g.state,
    step = g.shift.step,
    awake: Ward['awake'] = [],
    asleep: Ward['asleep'] = []
  for (const b of g.brood.all)
    if (b.where === 'loose' || b.where === 'held')
      (b.asleep ? asleep : awake).push({ id: b.id, at: b.at })
  const blending = s.blend > 0 && s.blend < 1
  let act: Act = blending ? 'blending' : ACT_OF[step]
  // They are loose the moment they are out, and it is over the moment nobody is.
  if (g.amok) act = 'outbreak'
  else if (act === 'outbreak' || act === 'lullaby')
    act =
      asleep.length || s.mallet
        ? 'lullaby'
        : awake.length > 1
          ? 'outbreak'
          : 'calling'
  if (act === 'discharge' && !g.merry) act = 'bloat'
  const steps = { drain: 0, wake: 0.3, hold: 0.55, egg: 0.8 } as Partial<
    Record<Step, number>
  >
  const far =
    act === 'examination'
      ? (steps[step] ?? 0) + (step === 'egg' ? 0.2 * Math.min(1, s.tugs) : 0)
      : act === 'incubation'
        ? s.ripe
        : act === 'hatching'
          ? (s.twisted + s.tickled) / 2
          : act === 'outbreak'
            ? 1 - awake.length / 12
            : act === 'lullaby'
              ? s.inJar / 12
              : act === 'loading'
                ? s.inMachine / 12
                : act === 'blending'
                  ? s.blend
                  : act === 'ladder'
                    ? s.ladder / 8
                    : act === 'blessing'
                      ? (s.unlocked + s.poured) / 2
                      : act === 'orientation'
                        ? Math.min(1, s.cranks / 3 + (s.hello ? 0.2 : 0))
                        : 0
  return {
    act,
    step,
    far,
    awake,
    asleep,
    jar: s.inJar,
    machine: s.inMachine,
    ripe: s.ripe,
    blend: s.blend,
    power: s.power,
    bustle,
    tune,
    dennis: g.dennis.nose,
    mother: [0, 1.1, 1.25],
    jarAt: g.items.jar.at,
  }
}

// ---- The scenes
/** What everybody dances to at the end: the game sways to it too, with or without the music. */
export const DANCE = 160
const c = chord
/** Under the tune: eight bars and eight more. */
const TUNEFUL = [
  c(0),
  c(0),
  c(7, 'dom'),
  c(7, 'dom'),
  c(2, 'min'),
  c(7, 'dom'),
  c(0),
  c(0),
  c(5),
  c(5),
  c(0),
  c(0),
  c(2, 'dom'),
  c(7, 'dom'),
  c(0),
  c(0),
]
/** The same sixteen, somewhere worse. */
const WORSE = [
  c(9, 'min'),
  c(9, 'min'),
  c(4, 'dom'),
  c(4, 'dom'),
  c(2, 'min'),
  c(4, 'dom'),
  c(9, 'min'),
  c(9, 'min'),
  c(2, 'min'),
  c(2, 'min'),
  c(9, 'min'),
  c(9, 'min'),
  c(11, 'dom'),
  c(4, 'dom'),
  c(9, 'min'),
  c(4, 'dom'),
]
const HOME = [c(0, 'five')],
  EXAM = [
    c(2, 'min7'),
    c(7, 'dom'),
    c(0, 'six'),
    c(9, 'min'),
    c(2, 'min7'),
    c(7, 'dom'),
    c(4, 'min'),
    c(7, 'sus'),
  ],
  WARM = [
    c(5, 'maj7'),
    c(5, 'maj7'),
    c(4, 'min7'),
    c(4, 'min7'),
    c(2, 'min7'),
    c(2, 'min7'),
    c(0, 'maj7'),
    c(0, 'maj7'),
  ],
  EDGE = [c(7, 'sus'), c(7, 'sus'), c(7, 'dom'), c(7, 'dom')],
  WORKS = [c(0, 'min'), c(0, 'min'), c(7, 'dom'), c(0, 'min')],
  CYCLE = [c(0, 'min'), c(3), c(5), c(7, 'dom')]
export const SCENES: Record<Act, (w: Ward) => Scene> = {
  orientation: () => ({
    name: 'Orientation',
    tempo: 84,
    heat: 0.2,
    chords: TUNEFUL,
  }),
  examination: (w) => ({
    name: 'Examination',
    tempo: 92 + 12 * w.far,
    heat: 0.38 + 0.14 * w.far,
    chords: EXAM,
  }),
  ladder: (w) => ({
    name: 'The ladder',
    tempo: 78,
    heat: 0.22 + 0.1 * w.far,
    chords: HOME,
  }),
  incubation: (w) => ({
    name: 'Incubation',
    tempo: 76 + 36 * w.ripe ** 2,
    heat: 0.4 + 0.25 * w.ripe,
    chords: WARM,
  }),
  cradle: () => ({ name: 'The cradle', tempo: 76, heat: 0.24, chords: HOME }),
  hatching: (w) => ({
    name: 'First hatching',
    tempo: 112 + 44 * w.far,
    heat: 0.6 + 0.25 * w.far,
    chords: EDGE,
  }),
  thief: () => ({
    name: 'Stop, thief',
    tempo: 108,
    heat: 0.34,
    chords: WORSE,
    scale: HARMONIC,
  }),
  calling: () => ({ name: 'The call', tempo: 76, heat: 0.24, chords: HOME }),
  outbreak: (w) => ({
    name: 'Population explosion',
    tempo: 166 + 24 * Math.min(1, w.awake.length / 8),
    heat: 0.55 + 0.45 * Math.min(1, w.awake.length / 11),
    chords: WORSE,
    scale: HARMONIC,
  }),
  lullaby: () => ({ name: 'Hush now', tempo: 72, heat: 0.18, chords: TUNEFUL }),
  plumbing: (w) => ({
    name: 'Plumbing',
    tempo: 100,
    heat: w.power ? 0.42 : 0.34,
    chords: WORKS,
  }),
  loading: (w) => ({
    name: 'Reprocessing',
    tempo: 104 + 14 * w.far,
    heat: 0.45 + 0.2 * w.far,
    chords: WORKS,
  }),
  blending: (w) => ({
    name: 'The great cycle of life',
    tempo: 118 + 54 * w.blend,
    heat: 0.7 + 0.2 * w.blend,
    chords: CYCLE,
  }),
  blessing: (w) => ({
    name: 'Return to sender',
    tempo: 72,
    heat: 0.3 + 0.12 * w.far,
    chords: TUNEFUL,
  }),
  bloat: () => ({ name: 'Nobody move', tempo: 60, heat: 0.04, chords: HOME }),
  discharge: () => ({
    name: 'Discharge',
    tempo: DANCE,
    heat: 0.66,
    chords: TUNEFUL,
  }),
}

// ---- The sections. A bar is twelve sixteenths: one is 0, two is 4, three is 8.
type L = Layer<Ward>
type Level = Partial<Record<Act, number | ((w: Ward) => number)>>
type Say = (id: string, how?: Play) => void
const at = (levels: Level) => (w: Ward) => {
  const l = levels[w.act]
  return l === undefined ? 0 : typeof l === 'number' ? l : l(w)
}
/** For anything with a tune: none of it while somebody is trying to hear one. */
const shy = (want: (w: Ward) => number) => (w: Ward) => (w.tune ? 0 : want(w))
const layer = (
  id: string,
  want: (w: Ward) => number,
  step: L['step'],
  fade: { in?: number; out?: number; rests?: number } = {},
): L => ({ id, want, step, ...fade })
const HER: Vec3 = [0, 1.75, 1.15],
  BELLY: Vec3 = [0, 1.05, 1.2]
/** Where everybody sits: strings to the left, winds in the middle, brass and drums to the right. */
const CHAIR: Partial<Record<Player, Vec3>> = {
  'dog-cello': [1.5, 1.2, 1],
  'straw-viola': [0.6, 1.2, 1.4],
  'wheeze-violin': [-1.5, 1.4, 1],
  'squeak-violin': [-1.7, 1.4, 0.8],
  'kiss-pizz': [-0.9, 1.3, 1.1],
  'squelch-piano': [-1.2, 1, 0.6],
  'gulp-piano': [1.1, 1, 0.7],
  'slime-piano': [-0.8, 1, 1],
  'jar-kalimba': [1, 1.2, 0.9],
  'nose-flute': [-0.4, 1.5, 1.4],
  'soup-clarinet': [0.4, 1.4, 1.4],
  'bottle-flute': [0.6, 1.4, 1.3],
  'gurgle-bassoon': [0.8, 1.1, 1.3],
  'burp-trombone': [1.4, 1.4, 1.1],
  'lip-trumpet': [1.2, 1.4, 1.2],
  'squeak-fart': [1, 1.5, 1.2],
  'bubble-celesta': [-1.1, 1.3, 0.9],
  'lip-xylophone': [0.9, 1.3, 0.9],
  'plop-marimba': [-0.7, 1.2, 1],
  'tongue-block': [1.3, 1.2, 0.7],
  'drip-triangle': [-1.8, 0.6, 0.4],
  'tap-triangle': [1.8, 1.4, 0.4],
  'drip-soprano': [-1.6, 1.8, 0.6],
}
/** Into the octave where somebody sounds best. */
export const fit = (id: Player, note: number) => {
  const [low, high] = REACH[id]
  while (note < low) note += 12
  while (note > high) note -= 12
  return note < low ? note + 12 : note
}
const sing = (
  play: Say,
  id: Player,
  note: number,
  much: number,
  how: Play = {},
) => play(id, { note: fit(id, note), at: CHAIR[id] ?? BELLY, much, ...how })
const bass = (ch: Chord, k = 0) => {
  let n = ch.root + k
  while (n > -13) n -= 12
  return n
}
/** At the start of a shift they come in one at a time, so that everybody can be told apart: four bars of breathing, and then somebody new every so often. */
const cued = (bar: number, l: L): L => ({
  ...l,
  step: (m, play, w) => {
    if (w.act !== 'orientation' || m.bar >= bar) l.step(m, play, w)
  },
})
/** One bar in four of the riot, everybody stops but the breathing: a crash is funnier with nothing round it. */
export const BREAK = [4, 2] as const
const breaks = (m: Moment, w: Ward) =>
  w.act === 'outbreak' && m.bar % BREAK[0] === BREAK[1] && m.k > 0
const stops = (l: L): L => ({
  ...l,
  step: (m, play, w) => {
    if (!breaks(m, w)) l.step(m, play, w)
  },
})

/** One calls, the other answers. */
const LABOUR = new Set<Act>([
  'examination',
  'hatching',
  'plumbing',
  'loading',
  'blending',
  'discharge',
  'thief',
  'outbreak',
])
const panting = (w: Ward) =>
  LABOUR.has(w.act) || (w.act === 'incubation' && w.ripe > 0.45)
/** Her breath is the double bass, on one. His is a horn a little way up, or a wheeze when there is work to do. */
const breath = layer(
  'breathing',
  at({
    orientation: 1.15,
    examination: 1.05,
    ladder: 0.8,
    incubation: 1.1,
    cradle: 0.75,
    hatching: 1.2,
    thief: 0.9,
    calling: 0.8,
    outbreak: 1.1,
    lullaby: 1,
    plumbing: 1,
    loading: 1,
    blending: 1.05,
    blessing: 1.1,
    discharge: 1,
  }),
  (m, play, w) => {
    const hers = m.bar % 2 === 0,
      who = hers ? 'mum' : 'dad',
      where = hers ? HER : w.dennis,
      next = hers ? 'dad' : 'mum',
      nextAt = hers ? w.dennis : HER
    if (m.k === 0) {
      if (hers)
        play('breath-bass', {
          note: fit('breath-bass', bass(m.chord)),
          at: HER,
          much: 1.05,
        })
      else if (panting(w))
        play('wheeze-violin', {
          note: rung(m.chord, 0, 1),
          at: w.dennis,
          much: 0.55,
        })
      if (!hers)
        play(
          w.act === 'incubation' || w.act === 'lullaby'
            ? 'long-exhale'
            : 'sigh-horn',
          {
            note:
              w.act === 'incubation' || w.act === 'lullaby'
                ? fit('long-exhale', m.chord.root + 7)
                : rung(m.chord, -13, 1),
            at: w.dennis,
            much: panting(w) ? 0.75 : 0.95,
          },
        )
      play(`${who}-out`, {
        at: where,
        much: 0.5,
        stop: Math.min(1.3, m.long * 8),
        out: 0.25,
      })
      return
    }
    // Hoo, hee, hee: the same three steps as everybody else's.
    if (panting(w)) {
      if (m.k === 4 || m.k === 8)
        play(`${w.act === 'outbreak' && m.k === 8 ? next : who}-hee`, {
          at: w.act === 'outbreak' && m.k === 8 ? nextAt : where,
          much: m.k === 4 ? 0.8 : 0.65,
        })
      if (m.k === 10 && m.long > 0.13)
        play(`${next}-sip`, { at: nextAt, much: 0.5 })
      return
    }
    // While one lets go, the other one gets ready.
    if (m.k === 7)
      play(`${next}-in`, {
        at: nextAt,
        much: 0.75,
        stop: m.long * 5.4,
        out: 0.12,
      })
  },
  { in: 0.3, out: 0.25 },
)
/** What a bar and a bit of that looks like, for whoever has to draw two people breathing in time to it. */
export function lungs(w: Ward, bars: number): Breath {
  if (w.act === 'bloat')
    return { bars, mum: 1, dad: 0.6, mumPuff: 0, dadPuff: 0 }
  const bar = Math.floor(bars),
    p = bars - bar,
    hers = bar % 2 === 0,
    third = p * 3,
    i = Math.floor(third),
    q = third - i,
    ease = (x: number) => {
      const c = Math.min(1, Math.max(0, x))
      return c * c * (3 - 2 * c)
    }
  // Letting go on one, and for as long as it lasts; then empty, until it is nearly time again.
  let full: number, puff: number
  if (panting(w)) {
    full =
      i === 0
        ? 1 - 1.4 * ease(q * 1.2)
        : -0.4 + 0.5 * ease(1 - Math.abs(q * 2 - 1))
    puff = i === 0 ? 1 - 0.6 * q : Math.max(0, 0.6 - q * 1.4)
  } else {
    full = 1 - 1.4 * ease(p * 1.4)
    puff = 0.6 * Math.max(0, 1 - p * 1.3)
  }
  const rest = -0.4 + 1.4 * ease(panting(w) ? p * 3 - 2 : (p - 0.55) / 0.43)
  return hers
    ? { bars, mum: full, dad: rest, mumPuff: puff, dadPuff: 0 }
    : { bars, mum: rest, dad: full, mumPuff: 0, dadPuff: puff }
}

type Cast = Partial<Record<Act, Player>>
/** On one, under everybody. */
const LOW: Cast = {
  orientation: 'gulp-pizz',
  examination: 'gulp-pizz',
  incubation: 'snore-bass',
  hatching: 'snore-bass',
  thief: 'gulp-pizz',
  outbreak: 'low-fart-tuba',
  lullaby: 'snore-bass',
  plumbing: 'jug-tuba',
  loading: 'tummy-contrabass',
  blending: 'jug-tuba',
  blessing: 'long-exhale',
  discharge: 'low-fart-tuba',
}
const low = layer(
  'the bass',
  at({
    orientation: 0.9,
    examination: 1,
    incubation: 0.7,
    hatching: 0.95,
    thief: 1,
    outbreak: 0.9,
    lullaby: 0.6,
    plumbing: 0.9,
    loading: 0.95,
    blending: 0.95,
    blessing: 0.6,
    discharge: 1,
  }),
  (m, play, w) => {
    const id = LOW[w.act]
    if (!id) return
    const root = bass(m.chord)
    if (m.k === 0) sing(play, id, m.bar % 2 ? root + 7 : root, 1)
    if (m.k === 8 && m.bar % 4 === 3 && m.heat < 0.7)
      sing(play, id, bass(m.next) - 1, 0.6)
    if (w.act === 'hatching' && w.far > 0.4 && m.k === 6)
      sing(play, id, root, 0.6 * w.far)
  },
)
/** Two and three. Always two and three. */
const PLUCK: Cast = {
  orientation: 'kiss-pizz',
  examination: 'squelch-piano',
  incubation: 'slime-piano',
  hatching: 'kiss-pizz',
  thief: 'kiss-pizz',
  outbreak: 'kiss-pizz',
  plumbing: 'tongue-block',
  loading: 'gulp-piano',
  blending: 'squelch-piano',
  discharge: 'kiss-pizz',
}
const pluck = layer(
  'two and three',
  at({
    orientation: 0.75,
    examination: 0.65,
    incubation: 0.5,
    hatching: 0.8,
    thief: 0.75,
    outbreak: 0.75,
    plumbing: 0.8,
    loading: 0.75,
    blending: 0.8,
    discharge: 0.9,
  }),
  (m, play, w) => {
    const id = PLUCK[w.act]
    if (!id || (m.k !== 4 && m.k !== 8)) return
    sing(play, id, rung(m.chord, -5, 2), m.k === 4 ? 0.9 : 0.7)
    if (m.k === 4 || m.heat < 0.6)
      sing(play, id, rung(m.chord, -5, 1), m.k === 4 ? 0.8 : 0.6)
  },
)
/** Up the chord and down again, for whoever has the piano. */
const RUN: Cast = {
  orientation: 'slime-piano',
  examination: 'plop-marimba',
  incubation: 'bubble-celesta',
  thief: 'tongue-block',
  lullaby: 'jar-kalimba',
  plumbing: 'jar-kalimba',
  loading: 'plop-marimba',
  blessing: 'slime-piano',
}
const run = layer(
  'up and down',
  shy(
    at({
      orientation: 0.5,
      examination: 0.6,
      incubation: (w) => 0.35 + 0.35 * w.ripe,
      thief: 0.6,
      lullaby: 0.5,
      plumbing: 0.65,
      loading: 0.6,
      blessing: 0.6,
    }),
  ),
  (m, play, w) => {
    const id = RUN[w.act]
    if (!id || m.k % 2) return
    const i = m.k >> 1,
      up = [0, 1, 2, 3, 2, 1][i]!
    // In a quiet scene it only answers, in the bars that are his.
    if (
      (m.heat < 0.5 && m.bar % 2 === 0 && i > 0) ||
      i === 5 ||
      (m.heat > 0.6 && i % 2)
    )
      return
    sing(play, id, rung(m.chord, 0, up), i ? 0.6 : 0.8)
  },
)
/** The strings breathe out when she does. */
const STRINGS: readonly (readonly [Player, number, number])[] = [
  ['dog-cello', -13, 0],
  ['straw-viola', -5, 1],
  ['wheeze-violin', 2, 2],
]
const strings = layer(
  'the strings',
  shy(
    at({
      orientation: 0.55,
      examination: 0.4,
      incubation: (w) => 0.6 + 0.3 * w.ripe,
      hatching: (w) => 0.4 + 0.5 * w.far,
      thief: 0,
      lullaby: 0.6,
      blessing: 1,
      blending: 0.6,
    }),
  ),
  (m, play, w) => {
    if (m.k || (w.act !== 'blessing' && m.bar % 2)) return
    for (const [id, from, i] of STRINGS)
      sing(play, id, rung(m.chord, from, i), 0.6)
  },
  { in: 1.5, out: 0.8 },
)

/** The tune: six eighths to a bar, and -1 is a breath. */
export const TUNE = [
  4, -1, 7, -1, 12, -1, 11, -1, -1, -1, 7, -1, 2, -1, 7, -1, 11, -1, 9, -1, -1,
  -1, 5, -1, 2, -1, 5, -1, 9, -1, 7, -1, 5, -1, 2, -1, 4, -1, -1, 2, 4, 5, 7,
  -1, -1, -1, -1, -1, 9, -1, 12, -1, 17, -1, 16, -1, 14, -1, 12, -1, 16, -1, -1,
  -1, 12, -1, 7, -1, -1, -1, -1, -1, 6, -1, 9, -1, 14, -1, 11, -1, 9, -1, 7, -1,
  12, -1, -1, 7, 9, 11, 12, -1, -1, -1, -1, -1,
] as const
/** Down to the relative minor, where the same steps have further to fall. */
const sour = (n: number) => n - 3 - ([4, 9].includes(n % 12) ? 1 : 0)
/** Whoever asks, and whoever answers: four bars each, and how far from where it is written. */
type Lead = readonly [Player, number]
const LEADS: Partial<Record<Act, readonly [Lead, Lead]>> = {
  orientation: [
    ['squelch-piano', 0],
    ['straw-viola', 0],
  ],
  thief: [
    ['gurgle-bassoon', -12],
    ['plop-marimba', -12],
  ],
  outbreak: [
    ['burp-trombone', 0],
    ['squelch-piano', 0],
  ],
  lullaby: [
    ['bubble-celesta', 0],
    ['wheeze-violin', 0],
  ],
  blessing: [
    ['wheeze-violin', 0],
    ['gurgle-bassoon', -12],
  ],
  discharge: [
    ['burp-trombone', 0],
    ['straw-viola', 0],
  ],
}
const FROM = 16
const tune = layer(
  'the tune',
  shy(
    at({
      orientation: 1,
      thief: 0.9,
      outbreak: 1,
      lullaby: 0.9,
      blessing: 1,
      discharge: 1.05,
    }),
  ),
  (m, play, w) => {
    const two = LEADS[w.act]
    if (!two || m.k % 2) return
    const minor = w.act === 'outbreak' || w.act === 'thief',
      bar = m.bar % 16,
      n = TUNE[bar * 6 + (m.k >> 1)]!
    if (n < 0) return
    const turn = (bar >> 2) % 2,
      go = ([id, up]: Lead, much: number) =>
        play(id, {
          note: (minor ? sour(n) : n) + up,
          at: CHAIR[id] ?? BELLY,
          much,
        })
    go(two[turn]!, 1.15)
    // The last time round there is somebody with them.
    if (w.act === 'discharge') go(['plop-marimba', -12], 0.7)
    else if (bar > 11 && w.act !== 'outbreak') go(two[1 - turn]!, 0.55)
  },
  { in: 0.4, out: 0.5 },
)
/** Where there is no tune, two of them talk it over. Which step of the chord, on which beat. */
const TALKERS: Partial<Record<Act, readonly [Player, Player]>> = {
  examination: ['straw-viola', 'gurgle-bassoon'],
  incubation: ['nose-flute', 'bottle-flute'],
  hatching: ['burp-trombone', 'squeak-violin'],
  plumbing: ['burp-trombone', 'lip-xylophone'],
  loading: ['gurgle-bassoon', 'soup-clarinet'],
  blending: ['burp-trombone', 'straw-viola'],
}
const ASKS = [
    [
      [0, 1],
      [4, 2],
      [6, 3],
    ],
    [
      [0, 2],
      [6, 4],
      [8, 3],
    ],
    [
      [0, 0],
      [4, 2],
      [8, 4],
    ],
    [
      [0, 3],
      [2, 2],
      [4, 1],
    ],
  ] as const,
  SAYS = [
    [
      [0, 2],
      [4, 1],
      [8, 0],
    ],
    [
      [0, 0],
      [8, 1],
    ],
    [
      [0, 3],
      [4, 2],
      [6, 1],
      [8, 0],
    ],
    [
      [0, 1],
      [6, 0],
    ],
  ] as const
const talk = layer(
  'talking it over',
  shy(
    at({
      examination: 0.85,
      incubation: 0.8,
      hatching: 0.8,
      plumbing: 0.9,
      loading: 0.85,
      blending: 0.85,
    }),
  ),
  (m, play, w) => {
    const two = TALKERS[w.act]
    if (!two) return
    const turn = m.bar % 4,
      i = (m.bar >> 2) % 4
    if (turn === 1 || (turn === 3 && m.heat < 0.6)) {
      if (m.k === 0 && turn === 1) sing(play, two[0], rung(m.chord, 0, 1), 0.7)
      return
    }
    const id = two[turn >> 1]!
    for (const [k, step] of turn < 2 ? ASKS[i]! : SAYS[i]!)
      if (k === m.k)
        sing(
          play,
          id,
          rung(
            m.chord,
            id === 'squeak-violin' ? Math.round(9 * w.far) : 0,
            step,
          ),
          0.9,
        )
  },
  { in: 0.6, out: 0.5 },
)
/** Wind, where wind would be: it has the last word. */
const BRASS: Cast = {
  orientation: 'low-fart-tuba',
  examination: 'low-fart-tuba',
  thief: 'burp-trombone',
  outbreak: 'lip-trumpet',
  plumbing: 'low-fart-tuba',
  loading: 'burp-trombone',
  blending: 'lip-trumpet',
  discharge: 'lip-trumpet',
}
const brass = layer(
  'the last word',
  at({
    orientation: 0.8,
    examination: 0.8,
    thief: 0.7,
    outbreak: 0.7,
    plumbing: 0.85,
    loading: 0.8,
    blending: 0.8,
    discharge: 0.9,
  }),
  (m, play, w) => {
    const id = BRASS[w.act]
    if (!id) return
    const root = bass(m.chord),
      bar = m.bar
    if (bar % 8 === 7) {
      if (m.k === 4) sing(play, id, root + 7, 0.8)
      if (m.k === 8) sing(play, id, root, 1)
    } else if (bar % 8 === 3 && m.k === 8) sing(play, id, bass(m.next) + 7, 0.6)
  },
)
/** A drip, or a tap that wants fixing, with a note like a triangle's. And once in a while the whole gutter. */
const bells = layer(
  'triangle and drips',
  at({
    orientation: 0.55,
    examination: 0.5,
    ladder: 0.3,
    incubation: 0.5,
    cradle: 0.3,
    thief: 0.5,
    calling: 0.3,
    lullaby: 0.5,
    plumbing: 0.7,
    loading: 0.4,
    blending: 0.5,
    blessing: 0.6,
    bloat: 0.4,
    discharge: 0.6,
  }),
  (m, play, w) => {
    const id: Player = m.heat > 0.4 ? 'tap-triangle' : 'drip-triangle',
      every = w.act === 'bloat' ? 4 : w.act === 'plumbing' ? 1 : 2
    if (m.k === (w.act === 'plumbing' ? 6 : 8) && m.bar % every === every - 1)
      sing(play, id, rung(m.chord, 24, m.bar % 3), 0.8)
    if (
      !w.tune &&
      m.k === 0 &&
      m.bar % 16 === 15 &&
      [
        'orientation',
        'examination',
        'incubation',
        'lullaby',
        'blessing',
        'plumbing',
      ].includes(w.act)
    )
      sing(play, 'drip-soprano', m.chord.root + 12, 0.7)
  },
)
const drum = layer(
  'timpani',
  at({
    examination: (w) => 0.4 + 0.3 * w.far,
    incubation: (w) => 0.8 * w.ripe,
    hatching: 1,
    outbreak: 0.95,
    plumbing: 0.5,
    loading: 0.7,
    blending: 1,
    discharge: 0.9,
  }),
  (m, play) => {
    const root = bass(m.chord),
      hit = (note: number, much: number) =>
        sing(play, 'bloop-timpani', note, much)
    if (m.k === 0 && (m.heat > 0.5 || m.bar % 2 === 0))
      hit(root, m.bar % 4 ? 0.8 : 1)
    if (m.bar % 8 === 7 && (m.k === 4 || m.k === 8))
      hit(root + 7, 0.6 + m.k * 0.04)
  },
)

// ---- Everybody loose is a player. Knock one out and its part goes with it.
/** Which chair each kind of baby has got into. */
export const SEATS: Record<(typeof BABY_KINDS)[number], Player> = {
  squeaker: 'squeak-fart',
  burbler: 'bubble-celesta',
  honker: 'lip-trumpet',
  clacker: 'lip-xylophone',
  whistler: 'nose-flute',
  accordion: 'wheeze-violin',
}
/** What it plays there: on which sixteenth, and how far up the chord. */
const DOUBLES: Record<
  (typeof BABY_KINDS)[number],
  readonly (readonly [number, number])[]
> = {
  squeaker: [
    [4, 2],
    [8, 3],
  ],
  burbler: [
    [0, 0],
    [4, 1],
    [8, 2],
  ],
  honker: [
    [4, 0],
    [8, 0],
  ],
  clacker: [
    [0, 0],
    [6, 1],
    [8, 2],
  ],
  whistler: [[0, 3]],
  accordion: [
    [0, 1],
    [8, 2],
  ],
}
const parts: L[] = BABY_KINDS.map((kind, i) =>
  layer(
    'baby ' + kind,
    (w) => {
      const n = w.awake.filter((b) => b.id % 6 === i).length
      return n && w.act !== 'cradle'
        ? w.act === 'outbreak'
          ? 0.55 + 0.15 * n
          : w.tune
            ? 0
            : 0.35
        : 0
    },
    (m, play, w) => {
      // Two bars each in front of the others, who only mark the one meanwhile.
      const kinds = [...new Set(w.awake.map((q) => q.id % 6))].sort(),
        front =
          w.act !== 'outbreak' ||
          kinds.length < 3 ||
          kinds[(m.bar >> 1) % kinds.length] === i
      if (breaks(m, w) && !front) return
      const mine = w.awake.filter((b) => b.id % 6 === i),
        b = mine[m.bar % Math.max(1, mine.length)],
        id = SEATS[kind]
      if (!b) return
      for (const [k, step] of DOUBLES[kind])
        if (
          k === m.k &&
          (front || (k === DOUBLES[kind][0]![0] && m.bar % 2 === i % 2))
        )
          play(id, {
            note: fit(id, rung(m.chord, 0, step)),
            at: b.at,
            much: front ? 1.2 : 0.45,
          })
    },
    { in: 0.4, out: 0.15 },
  ),
)

// ---- After it
const snores = layer(
  'snoring',
  (w) => (w.asleep.length || (w.act === 'lullaby' && w.jar) ? 0.7 : 0),
  (m, play, w) => {
    const n = w.asleep.length
    if (n && m.k === 4) {
      const b = w.asleep[m.bar % Math.max(n, 3)]
      if (b)
        play('kid-snore', {
          at: b.at,
          much: 0.9,
          speed: b.id >= 6 ? 0.85 : 1.05,
        })
    }
    if (w.jar && m.k === 8 && m.bar % 2)
      play('kid-snore', { at: w.jarAt, much: 0.6, inside: 0.6 })
  },
  { in: 1, out: 0.5 },
)
/** The same twelve notes as the mallet's, once round for every four bars. */
export const LULLABY = [4, 7, 12, 7, 12, 9, 4, 5, 9, 7, 2, 0] as const

// ---- The machine
const blender = layer(
  'the blender',
  at({
    loading: (w) => (w.power ? 0.25 + 0.3 * w.far : 0),
    blending: (w) => 0.55 + 0.3 * w.blend,
  }),
  (m, play, w) => {
    const r = REMIXER.at
    if (w.act === 'blending' && m.k === 0)
      play('blender-real', {
        at: r,
        much: 0.8,
        speed: 0.9 + 0.35 * w.blend,
        stop: m.long * 13,
        in: 0.05,
        out: 0.15,
      })
    if (m.k === 0)
      sing(play, 'tongue-block', bass(m.chord) + 12, 0.8, { at: r })
    if (m.k === 6) sing(play, 'jar-kalimba', bass(m.chord) + 19, 0.6, { at: r })
  },
  { in: 0.6, out: 0.1 },
)
/** Six little parts, one after another, and then all at once. */
const chorus = layer(
  'the brood, together',
  at({ loading: (w) => 0.5 * w.far, blending: 0.8, discharge: 0.4 }),
  (m, play, w) => {
    if (m.k % (w.act === 'discharge' ? 12 : 4)) return
    const all = w.act === 'blending' && w.blend > 0.4 && m.k === 0
    for (const i of all ? [0, 2, 4] : [(m.bar * 3 + (m.k >> 2)) % 6]) {
      const id = SEATS[BABY_KINDS[i]!]
      play(id, {
        note: fit(id, rung(m.chord, 0, i % 3)),
        at: [w.act === 'discharge' ? 0 : REMIXER.at[0], 1.2, REMIXER.at[2]],
        inside: 0.3,
        much: 0.6,
      })
    }
  },
  { in: 1, out: 0.2 },
)

export const LAYERS: readonly L[] = [
  breath,
  cued(4, low),
  cued(8, pluck),
  cued(24, run),
  cued(20, strings),
  cued(FROM, tune),
  talk,
  cued(FROM, brass),
  cued(12, bells),
  drum,
]
  .map((l, i) => (i ? stops(l) : l))
  .concat(parts, snores, blender, chorus)
export const SCORE: Score<Ward> = {
  bar: 12,
  layers: LAYERS,
  direct: (w) => SCENES[w.act](w),
}
