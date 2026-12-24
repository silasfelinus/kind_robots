// The Organic Orchestra, as it plays for this ward: seven scenes, two dozen sections, and the
// rule for how much of each there is. Nothing here is a loop. Every layer decides a sixteenth
// at a time, from what is going on: who is loose, who is asleep, how far along the egg is, and
// how busy the player's hands have been. Its tunes are the puzzles' tunes, heard early.
import type {
  Layer,
  Moment,
  Play,
  Scene,
  Score,
} from '../organicOrchestra/orchestra'
import type { Vec3 } from '../organicOrchestra/desk'
import { HARMONIC, MAJOR, chord, rung } from '../organicOrchestra/theory'
import type { Chord } from '../organicOrchestra/theory'
import { INTERCOM, MONITOR, REMIXER, ring } from './places'
import type { Game } from './game'
import type { Step } from './shift'
import { BABY_KINDS } from './voices'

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

// ---- The scenes. Tempi are relatives, so that one can turn into another without a stumble.
/** What everybody dances to at the end: the same clock that moves them (game.ts, 8.4 a second). */
export const DANCE = 60 / (Math.PI / 4.2)
const c = chord,
  LOUNGE = [c(0, 'six'), c(9, 'min7'), c(2, 'min7'), c(7, 'dom')],
  EXAM = [
    c(2, 'min7'),
    c(2, 'min9'),
    c(7, 'dom'),
    c(7, 'dom'),
    c(2, 'min7'),
    c(5, 'maj7'),
    c(4, 'min7'),
    c(7, 'sus'),
  ],
  HOME = [c(0, 'five')],
  WARM = [c(5, 'maj9'), c(4, 'min7'), c(2, 'min9'), c(0, 'maj9')],
  EDGE = [c(7, 'sus'), c(7, 'dom')],
  SNEAK = [c(9, 'min'), c(9, 'min'), c(4, 'dom'), c(4, 'dom')],
  CHASE = [
    c(9, 'min'),
    c(9, 'min'),
    c(2, 'min'),
    c(4, 'dom'),
    c(9, 'min'),
    c(5, 'maj'),
    c(2, 'min'),
    c(4, 'dom'),
  ],
  BEDTIME = [c(0, 'maj7'), c(5, 'maj7'), c(0, 'six'), c(7, 'sus')],
  WORKS = [c(0, 'min'), c(0, 'min'), c(1, 'maj7'), c(0, 'min')],
  TRANCE = [c(0, 'five'), c(0, 'min7'), c(3, 'maj'), c(1, 'maj')],
  HYMN = [c(0), c(7), c(9, 'min'), c(5), c(0), c(5), c(7, 'sus'), c(7)],
  POLKA = [c(0), c(5), c(7), c(0), c(9, 'min'), c(5), c(7), c(0)]
export const SCENES: Record<Act, (w: Ward) => Scene> = {
  orientation: () => ({
    name: 'Orientation',
    tempo: 78,
    heat: 0.2,
    chords: LOUNGE,
    swing: 0.8,
  }),
  examination: (w) => ({
    name: 'Examination',
    tempo: 84 + 8 * w.far,
    heat: 0.38 + 0.14 * w.far,
    chords: EXAM,
    swing: 0.5,
  }),
  ladder: (w) => ({
    name: 'The ladder',
    tempo: 76,
    heat: 0.22 + 0.15 * w.far,
    chords: HOME,
  }),
  incubation: (w) => ({
    name: 'Incubation',
    tempo: 70 + 26 * w.ripe ** 2,
    heat: 0.45 + 0.22 * w.ripe,
    chords: WARM,
  }),
  cradle: () => ({ name: 'The cradle', tempo: 80, heat: 0.28, chords: HOME }),
  hatching: (w) => ({
    name: 'First hatching',
    tempo: 96 + 44 * w.far,
    heat: 0.6 + 0.25 * w.far,
    chords: EDGE,
  }),
  thief: () => ({
    name: 'Stop, thief',
    tempo: 104,
    heat: 0.34,
    chords: SNEAK,
    scale: HARMONIC,
    swing: 0.3,
  }),
  calling: () => ({ name: 'The call', tempo: 80, heat: 0.24, chords: HOME }),
  outbreak: (w) => ({
    name: 'Population explosion',
    tempo: 126 + 34 * Math.min(1, w.awake.length / 8),
    heat: 0.55 + 0.45 * Math.min(1, w.awake.length / 11),
    chords: CHASE,
    scale: HARMONIC,
  }),
  lullaby: () => ({ name: 'Hush now', tempo: 72, heat: 0.18, chords: BEDTIME }),
  plumbing: (w) => ({
    name: 'Plumbing',
    tempo: 104,
    heat: w.power ? 0.45 : 0.34,
    chords: WORKS,
  }),
  loading: (w) => ({
    name: 'Reprocessing',
    tempo: 104 + 8 * w.far,
    heat: 0.45 + 0.2 * w.far,
    chords: WORKS,
  }),
  blending: (w) => ({
    name: 'The great cycle of life',
    tempo: 112 + 16 * w.blend,
    heat: 0.7 + 0.2 * w.blend,
    chords: TRANCE,
  }),
  blessing: (w) => ({
    name: 'Return to sender',
    tempo: 76,
    heat: 0.3 + 0.12 * w.far,
    chords: HYMN,
  }),
  bloat: () => ({ name: 'Nobody move', tempo: 60, heat: 0.04, chords: HOME }),
  discharge: () => ({
    name: 'Discharge',
    tempo: DANCE,
    heat: 0.62,
    chords: POLKA,
  }),
}

// ---- The sections
type L = Layer<Ward>
type Level = Partial<Record<Act, number | ((w: Ward) => number)>>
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
const PIPES: readonly Vec3[] = [
  ring(-150, 2.1, 0.2),
  ring(60, 2.2, 0.2),
  ring(150, 0.4, 0.1),
  ring(-60, 0.5, 0.1),
  [0.2, 2.5, 0.1],
]
const bass = (ch: Chord, k = 0) => {
  let n = ch.root + k
  while (n > -17) n -= 12
  return n
}
/** One bar in four of the riot, everybody stops but whoever has the solo: a crash is funnier with nothing round it. */
export const BREAK = [4, 2] as const
const breaks = (m: Moment, w: Ward) =>
  w.act === 'outbreak' && m.bar % BREAK[0] === BREAK[1] && m.k > 0
/** So many hits spread as evenly as they will go over sixteen. */
const even = (hits: number, k: number, turn = 0) =>
  ((k + turn) * hits) % 16 < hits
/** Three, five and eight; five, eight, six and three. Everybody will need these later. */
const HATCH_TUNE = [4, 7, 12],
  CALL_TUNE = [7, 12, 9, 4]
/** Twelve notes, one for each head on the pillow. The last of them is home. */
export const LULLABY = [4, 7, 12, 7, 12, 9, 4, 5, 9, 7, 2, 0] as const

const heart = layer(
  'heart',
  at({
    orientation: 0.35,
    examination: (w) => 0.6 + 0.2 * w.far,
    ladder: 0.35,
    incubation: (w) => 0.6 + 0.4 * w.ripe,
    cradle: 0.5,
    hatching: 1,
    thief: 0.4,
    calling: 0.45,
    outbreak: (w) => 0.6 + 0.4 * Math.min(1, w.awake.length / 8),
    lullaby: 0.35,
    plumbing: 0.4,
    loading: 0.6,
    blending: 0.9,
    blessing: 0.45,
    discharge: 0.9,
  }),
  (m, play, w) => {
    const where = w.act === 'incubation' ? w.dennis : w.mother,
      hard = m.heat > 0.55
    if (m.k % (hard ? 4 : 8) === 0)
      play('lub', { at: where, much: m.k === 0 ? 1 : 0.8 })
    if (!hard && (m.k === 3 || m.k === 11))
      play('dub', { at: where, much: 0.7 })
    if (hard && m.k === 14 && m.dice.chance(m.heat - 0.4))
      play('dub', { at: where, much: 0.7 })
  },
)
const squeeze = layer(
  'contractions',
  at({
    examination: (w) => 0.35 + 0.5 * w.far,
    incubation: (w) => 0.7 * w.ripe,
    hatching: (w) => 0.6 + 0.4 * w.far,
    outbreak: 0.55,
    loading: 0.3,
    discharge: 0.4,
  }),
  (m, play, w) => {
    const fill = m.bar % 4 === 3 && m.k >= 10,
      n = [0, 7, 3, 0, -5, 0][(m.k - 10 + 6) % 6]!
    if (fill && m.dice.chance(0.5 + m.heat * 0.5))
      play('squeeze', {
        note: -14 + n,
        at: w.mother,
        much: 0.6 + (m.k - 10) * 0.08,
      })
    else if (w.act === 'hatching' && m.k % 4 === 2 && m.dice.chance(w.far))
      play('skin-drum', { note: -12 + (m.k >> 2), at: w.mother, much: 0.7 })
    else if (m.k === 6 && m.dice.chance(0.5))
      play('squeeze', { note: bass(m.chord), at: w.mother, much: 0.5 })
  },
  { rests: 0.2 },
)
const gut = layer(
  'gut bass',
  at({
    orientation: 0.35,
    examination: 0.65,
    incubation: 0.5,
    thief: 0.5,
    outbreak: (w) => 0.26 + 0.14 * Math.min(1, w.awake.length / 6),
    plumbing: 0.5,
    loading: 0.6,
    blending: 0.75,
    blessing: 0.35,
  }),
  (m, play, w) => {
    const root = bass(m.chord),
      go = (n: number, much = 1) =>
        play('grumble', { note: root + n, at: w.mother, much })
    if (w.act === 'outbreak') {
      if (m.k % 4 === 0) go(m.k % 8 ? 7 : 0, 0.9)
      else if (m.k % 4 === 2 && m.bar % 2) go(m.k === 14 ? -1 : 12, 0.55)
      return
    }
    if (w.act === 'thief') {
      if (m.k === 0 || m.k === 6 || m.k === 8) go(m.k === 6 ? 7 : 0, 0.8)
      return
    }
    if (w.act === 'blending') {
      if (m.k % 4 === 2) go(0, 0.9)
      else if (m.k === 15) go(3, 0.6)
      return
    }
    if (m.k === 0) go(0)
    else if (m.k === 6 && m.dice.chance(0.4 + m.heat)) go(7, 0.7)
    else if (m.k === 10 && m.dice.chance(m.heat))
      go(m.dice.chance(0.5) ? 10 : 12, 0.6)
    else if (m.k === 14 && m.dice.chance(m.heat * 0.8))
      play('grumble', {
        note: bass(m.next) - 1,
        slide: [1, 0.12],
        at: w.mother,
        much: 0.6,
      })
  },
)
/** The accompaniment. It listens: the busier the hands, the more of it there is. */
const bubbles = layer(
  'bubbles',
  shy(
    at({
      orientation: 0.4,
      examination: (w) => 0.55 + 0.35 * w.bustle,
      incubation: (w) => 0.45 + 0.2 * w.ripe,
      hatching: 0.5,
      thief: 0.2,
      lullaby: 0.22,
      plumbing: 0.3,
      loading: 0.4,
      blending: 0.5,
      blessing: 0.4,
      discharge: 0.35,
    }),
  ),
  (m, play, w) => {
    const hits = Math.round(1 + m.heat * 10 + w.bustle * 3),
      low = m.heat > 0.6 ? 0 : -5
    if (!even(hits, m.k, m.bar % 3)) return
    // Every fourth bar, and nobody has noticed yet: the egg's own song, or hers.
    const secret =
        w.act === 'orientation' || w.act === 'examination'
          ? HATCH_TUNE
          : w.act === 'incubation'
            ? CALL_TUNE
            : null,
      i = m.k >> 2
    if (secret && m.bar % 4 === 3) {
      if (m.k % 4 === 0 && i < secret.length)
        play('bloop', { note: secret[i]!, much: 0.95, at: w.mother })
      return
    }
    play(m.dice.chance(0.25) ? 'blup' : 'bloop', {
      note: rung(
        m.chord,
        low,
        [0, 2, 1, 3, 2, 4, 1, 5][(m.k + m.bar * 3) % 8]!,
      ),
      much: m.dice.between(0.45, 0.85),
      at: [m.dice.between(-1, 1), 1, 1.1],
    })
  },
  { rests: 0.12 },
)
const gloops = layer(
  'gloops',
  shy(
    at({
      examination: (w) => 0.4 + 0.4 * w.far,
      incubation: 0.35,
      hatching: 0.5,
      outbreak: 0.35,
      loading: 0.5,
      blending: 0.8,
      blessing: 0.25,
    }),
  ),
  (m, play, w) => {
    if ((m.k === 7 || m.k === 13) && m.dice.chance(0.55 + m.heat * 0.4))
      play('gloop', {
        note: rung(m.chord, -14, m.dice.below(3)),
        at: w.act === 'blending' || w.act === 'loading' ? REMIXER.at : w.mother,
        much: 0.85,
      })
  },
  { rests: 0.3 },
)
const drips = layer(
  'drips',
  at({
    orientation: 0.6,
    examination: 0.65,
    ladder: 0.4,
    incubation: 0.35,
    cradle: 0.45,
    hatching: 0.5,
    thief: 0.6,
    calling: 0.4,
    outbreak: 0.45,
    lullaby: 0.35,
    plumbing: 0.6,
    loading: 0.4,
    blending: 0.45,
    blessing: 0.3,
    bloat: 0.5,
    discharge: 0.2,
  }),
  (m, play, w) => {
    if (w.act === 'bloat') {
      if (m.k === 0 && m.bar % 2 === 0)
        play('drop-far', { note: 7, at: PIPES[2]!, much: 0.8 })
      return
    }
    const where = PIPES[(m.k * 7 + m.bar) % PIPES.length]!
    if ([3, 6, 11, 14].includes(m.k) && m.dice.chance(0.35 + m.heat * 0.5))
      play(w.tune ? 'tick-wet' : 'drip', {
        ...(w.tune ? {} : { note: rung(m.chord, 0, m.dice.below(4)) }),
        at: where,
        much: m.dice.between(0.4, 0.9),
      })
    else if (m.k % 2 === 0 && m.heat > 0.35 && m.dice.chance(m.heat * 0.8))
      play('tick-wet', { at: where, much: m.k % 4 === 2 ? 0.7 : 0.35 })
    if (m.k === 8 && m.bar % 4 === 2 && m.heat < 0.45 && !w.tune)
      play('drop-far', { note: rung(m.chord, 0, 1), at: where, much: 0.6 })
  },
  { rests: 0.15 },
)
const squelches = layer(
  'squelches',
  at({
    orientation: 0.15,
    examination: (w) => 0.35 + 0.3 * w.far,
    hatching: 0.7,
    thief: 0.25,
    outbreak: 0.75,
    loading: 0.5,
    blending: 0.75,
    discharge: 0.35,
    incubation: (w) => 0.4 * w.ripe,
  }),
  (m, play, w) => {
    if (m.k === 4 || m.k === 12) play('squelch', { at: w.mother, much: 0.9 })
    else if (m.heat > 0.6 && m.k === 15 && m.dice.chance(0.4))
      play('squelch', { at: w.mother, much: 0.45 })
  },
  { rests: 0.2 },
)
const slides = layer(
  'suction slides',
  at({
    examination: 0.45,
    incubation: (w) => 0.2 + 0.3 * w.ripe,
    hatching: (w) => 0.4 + 0.5 * w.far,
    thief: 0.2,
    loading: 0.35,
    blending: 0.4,
    orientation: 0.12,
  }),
  (m, play, w) => {
    if (m.k === 12 && m.bar % 2 && m.dice.chance(0.6))
      play(m.dice.chance(0.6) ? 'suck' : 'ooze', {
        note: bass(m.next) + 12,
        at: w.mother,
        much: 0.7,
      })
    if (w.act === 'hatching' && m.k === 8)
      play('creak', {
        note: -12 + Math.round(w.far * 10),
        at: [0.62, 1.1, 0.5],
        much: 0.5 + 0.5 * w.far,
      })
  },
  { rests: 0.25 },
)
const breaths = layer(
  'breathing',
  at({
    orientation: 0.7,
    examination: 0.5,
    ladder: 0.5,
    incubation: 0.7,
    cradle: 0.6,
    calling: 0.6,
    lullaby: 0.6,
    blessing: 0.5,
    bloat: 0.5,
    thief: 0.35,
  }),
  (m, play, w) => {
    if (m.k === 0 && m.bar % 2 === 0)
      play('inhale', { at: [0, 1.8, 1.1], much: 0.7 })
    if (m.k === 0 && m.bar % 2 === 1)
      play('exhale', { at: [0, 1.8, 1.1], much: 0.75 })
    if (w.act === 'incubation' && m.k === 8)
      play(m.bar % 2 ? 'exhale' : 'inhale', {
        at: w.dennis,
        much: 0.4,
        speed: 1.6,
      })
  },
)
/** Air through her, tuned. */
const airs = layer(
  'airs',
  at({
    orientation: 0.3,
    examination: 0.25,
    ladder: (w) => 0.35 + 0.3 * w.far,
    incubation: (w) => 0.6 + 0.3 * w.ripe,
    cradle: 0.4,
    calling: 0.4,
    lullaby: 0.5,
    blending: 0.45,
    blessing: 0.6,
  }),
  (m, play) => {
    if (m.k === 0)
      for (const i of m.chord.tones.length > 3 && m.heat > 0.3
        ? [0, 2, 3]
        : [0, 1])
        play('airs', {
          note: rung(m.chord, -12, i),
          much: 0.55,
          at: [i - 1.2, 1.4, 1.6],
          in: 0.3,
        })
  },
  { in: 3, out: 3 },
)
const choir = layer(
  'choir',
  shy(
    at({
      incubation: (w) => Math.max(0, w.ripe - 0.35) * 1.1,
      blessing: 0.75,
      hatching: (w) => 0.5 * w.far,
      discharge: 0.3,
    }),
  ),
  (m, play) => {
    if (m.k === 0)
      for (const i of [0, 1, 2])
        play('ooh', {
          note: rung(m.chord, -5, i),
          much: 0.5,
          at: [(i - 1) * 1.4, 1.7, 1.5],
          stop: m.long * 17,
          out: 0.5,
        })
  },
  { in: 2, out: 2 },
)
const digest = layer(
  'far insides',
  at({
    orientation: 0.55,
    examination: 0.6,
    incubation: 0.45,
    cradle: 0.3,
    thief: 0.3,
    calling: 0.3,
    lullaby: 0.4,
    plumbing: 0.3,
    blessing: 0.4,
    bloat: 0.9,
  }),
  (m, play, w) => {
    if (w.act === 'bloat') {
      if (m.k === 8 && m.dice.chance(0.8))
        play(m.dice.chance(0.5) ? 'tummy' : 'creak', {
          at: w.mother,
          much: 0.9,
        })
      return
    }
    if (m.k % 8 === 2 && m.dice.chance(0.16 + w.bustle * 0.15))
      play(m.dice.pick(['gurgle', 'tummy', 'burble', 'deep-bubble']), {
        at: w.mother,
        much: m.dice.between(0.35, 0.8),
        inside: 0.45,
      })
  },
)
const monitor = layer(
  'monitor',
  at({
    orientation: 0.5,
    examination: 0.4,
    incubation: 0.35,
    cradle: 0.35,
    ladder: 0.2,
    thief: 0.2,
    calling: 0.2,
    lullaby: 0.2,
    plumbing: 0.35,
    bloat: 0.35,
  }),
  (m, play, w) => {
    if (m.k === 0 || (m.k === 8 && w.act === 'incubation' && w.ripe > 0.5))
      play('beep', {
        note: w.tune ? 0 : rung(m.chord, 0, 2),
        at: MONITOR.at,
        much: 0.7,
      })
  },
  { rests: 0.3 },
)
/** The hospital's own idea of music, out of a very small loudspeaker. */
const LOUNGE_TUNE = [
  16, -1, -1, 14, -1, 12, -1, -1, -1, 12, -1, 11, -1, 9, -1, -1, 14, -1, -1, 12,
  -1, 9, -1, -1, 11, -1, 7, -1, -1, -1, -1, -1,
]
const lounge = layer(
  'waiting music',
  shy(at({ orientation: 0.55 })),
  (m, play) => {
    const n = LOUNGE_TUNE[m.k + 16 * (m.bar % 2)]!,
      horn: Play = { at: INTERCOM, inside: 0.25 }
    if (n >= 0 && m.bar % 8 < 6)
      play('chime', {
        note: n - (m.bar % 4 > 1 ? 2 : 0) * 0,
        much: 0.8,
        ...horn,
      })
    if (m.k === 4)
      for (const i of [1, 2])
        play('tiptoe', { note: rung(m.chord, 0, i), much: 0.35, ...horn })
  },
  { out: 0.4, rests: 0.35 },
)
const relays = layer(
  'machinery',
  at({
    orientation: 0.2,
    examination: 0.35,
    plumbing: (w) => (w.power ? 0.7 : 0.45),
    loading: 0.75,
    blending: 0.6,
    hatching: 0.3,
  }),
  (m, play, w) => {
    const works =
        w.act === 'plumbing' || w.act === 'loading' || w.act === 'blending',
      r = REMIXER.at
    if (works) {
      if (m.k % 4 === 2) play('piston', { at: r, much: 0.55 })
      if ([0, 5, 10].includes(m.k))
        play('clank', {
          note: rung(m.chord, 0, m.k % 3),
          at: r,
          much: 0.4 + 0.3 * w.far,
        })
      if (m.k % 2 === 1 && m.dice.chance(0.5))
        play('tick', { at: ring(-120, 1, 1), much: 0.6 })
      if (m.k === 0 && m.bar % 2 === 0 && w.power)
        play('hum', { note: bass(m.chord) + 12, at: r, much: 0.7 })
    } else {
      if (m.k % (m.heat < 0.3 ? 8 : 4) === 0 || (m.k === 7 && m.heat > 0.3))
        play('tick', { at: ring(-88, 1.3, 0.7), much: 0.5 })
      if (m.k === 0 && m.bar % 4 === 1)
        play('bellows', { at: ring(-148, 1.2, 0.8), much: 0.7 })
    }
  },
  { rests: 0.2 },
)
/** One of them has an idea, and the other one has a worry. */
const parents = layer(
  'call and response',
  shy(
    at({
      examination: 0.45,
      incubation: 0.5,
      lullaby: 0.4,
      blessing: 0.7,
      orientation: 0.2,
    }),
  ),
  (m, play, w) => {
    const turn = m.bar % 8,
      mum = [0, 2, 1, 3],
      long = m.long
    if (turn === 4 && m.k % 4 === 0 && m.k < 12)
      play('mum-hum', {
        note: rung(m.chord, 0, mum[m.k >> 2]!),
        at: [0, 1.85, 1.1],
        much: 0.5,
        stop: long * 5,
        out: 0.15,
      })
    if (turn === 5 && m.k % 4 === 2 && m.k < 14)
      play('dad-hum', {
        note: rung(m.chord, 0, mum[m.k >> 2]!),
        at: w.dennis,
        much: 0.5,
      })
    if (w.act === 'blessing' && turn < 4 && m.k === 0)
      play('mum-hum', {
        note: rung(m.chord, 0, 2),
        at: [0, 1.85, 1.1],
        much: 0.4,
      })
  },
  { rests: 0.15 },
)
// ---- Trouble
const sneak = layer('tiptoe', at({ thief: 0.8 }), (m, play, w) => {
  const line = [0, 3, 7, 3, 8, 7, 3, 2],
    where = w.awake[0]?.at ?? w.dennis
  if (m.k % 2 === 0)
    play('tiptoe', {
      note:
        9 -
        12 +
        line[(m.k >> 1) % 8]! +
        (m.chord.root === 4 ? -1 : 0) * (m.k % 4 ? 1 : 0),
      at: where,
      much: m.k % 4 ? 0.5 : 0.8,
    })
  if (m.k === 14 && m.bar % 2) play('scamper', { at: where, much: 0.5 })
})
const chase = layer(
  'chase',
  at({
    outbreak: (w) => 0.75 * Math.min(1, w.awake.length / 7),
    hatching: (w) => 0.3 * w.far,
  }),
  (m, play) => {
    if (m.k % 4 === 0)
      play('tuba', { note: bass(m.chord, m.k % 8 ? 7 : 0) + 0, much: 0.55 })
    if (m.k % 4 === 2)
      for (const i of [0, 1, 2])
        play('stab', {
          note: rung(m.chord, -3, i),
          much: 0.24,
          stop: 0.12,
          at: [i - 1, 1.8, -1.2],
        })
    if (m.bar % 8 === 7 && m.k >= 8)
      play('stab', {
        note: [4, 5, 6, 7, 8, 9, 10, 11][m.k - 8]! - 5,
        much: 0.42,
        stop: 0.1,
      })
    if (m.k === 0 && m.bar % 8 === 0) play('crash', { much: 0.45 })
    if (m.k === 0 && m.bar % 4 === 0)
      play('timpani', { note: bass(m.chord), much: 0.7 })
  },
)
/** The crockery has rhythm. It always did. */
const kitchen = layer(
  'kitchen percussion',
  at({ outbreak: (w) => Math.min(1, 0.15 + w.awake.length / 10) }),
  (m, play, w) => {
    const where = w.awake.length
        ? w.awake[(m.k + m.bar) % w.awake.length]!.at
        : null,
      wild = w.awake.length / 12
    if (even(5 + Math.round(wild * 6), m.k, m.bar % 4))
      play(m.dice.pick(['clink', 'tile', 'hollow', 'jar-tonk']), {
        note: rung(m.chord, 0, m.dice.below(5)),
        at: where,
        much: m.dice.between(0.35, 0.7),
      })
    if (m.k === 12 && m.dice.chance(0.3 + wild * 0.4))
      play(m.dice.pick(['plate', 'glass', 'plate']), {
        at: PIPES[m.bar % 4]!,
        much: 0.45,
        off: true,
      })
    if (m.k === 4 && m.dice.chance(wild))
      play('scamper', { at: where, much: 0.6 })
  },
  { rests: 0.1 },
)
/** Every one of them is a player. Knock one out and its part goes with it. */
type Part = (
  m: Moment,
  say: (note: number, much?: number, long?: boolean) => void,
  second: boolean,
) => void
const OWN: Record<(typeof BABY_KINDS)[number], Part> = {
  squeaker: (m, say, second) => {
    if (m.k % 4 === (second ? 3 : 2))
      say(rung(m.chord, 0, (m.k >> 2) + (second ? 1 : 0)), 0.8)
    else if (m.bar % 2 && m.k > 11 && !second)
      say(rung(m.chord, 0, m.k - 11), 0.6)
  },
  burbler: (m, say, second) => {
    const k = (m.k + (second ? 8 : 0)) % 16
    if (k < 4) say(rung(m.chord, -5, k), 0.8 - k * 0.08)
  },
  honker: (m, say, second) => {
    if (m.k === 4 || m.k === 12) say(rung(m.chord, -10, second ? 1 : 0), 0.9)
    else if (m.k === 14 && m.bar % 2 && !second)
      say(rung(m.next, -10, 0) + 1, 0.6)
  },
  clacker: (m, say, second) => {
    if ((second ? [2, 5, 7, 10, 13, 15] : [0, 3, 6, 8, 11, 14]).includes(m.k))
      say(rung(m.chord, 0, m.k % 3), m.k % 8 === 0 ? 0.9 : 0.6)
  },
  whistler: (m, say, second) => {
    const tune = [4, 9, 12, 9, 8, 11, 9, 4],
      n = tune[((m.bar % 4) * 2 + (m.k >> 3)) % 8]!
    if (m.k % 8 === 0) say(n + (second ? 3 : 0), 0.75, true)
    else if (m.k % 8 === 6 && m.dice.chance(0.5)) say(n + 2, 0.5)
  },
  accordion: (m, say, second) => {
    if (m.k === (second ? 6 : 2) || m.k === (second ? 14 : 10))
      say(m.chord.root > 4 ? m.chord.root - 12 : m.chord.root, 0.7)
    else if (m.k === 0 && m.bar % 4 === 3 && !second)
      say(m.chord.root - 5, 0.8, true)
  },
}
const parts: L[] = BABY_KINDS.map((kind, i) =>
  layer(
    'baby ' + kind,
    (w) => {
      const n = w.awake.filter((b) => b.id % 6 === i).length
      return n && w.act !== 'cradle'
        ? w.act === 'outbreak'
          ? 0.55 + 0.25 * n
          : w.tune
            ? 0
            : 0.35
        : 0
    },
    (m, play, w) =>
      w.awake
        .filter((b) => b.id % 6 === i)
        .forEach((b, j) => {
          // Two bars each in front of the others.
          if (w.act !== 'outbreak' && m.bar % 2 !== j) return
          const kinds = [...new Set(w.awake.map((q) => q.id % 6))].sort(),
            solo =
              w.act !== 'outbreak' || kinds.length < 3
                ? 1
                : kinds[(m.bar >> 1) % kinds.length] === i
                  ? 1.35
                  : 0.5
          if (solo < 1 && breaks(m, w)) return
          OWN[kind](
            m,
            (note, much = 1, long = false) =>
              play(`${kind}-${long ? 'held' : 'note'}`, {
                note,
                at: b.at,
                much: much * solo,
              }),
            b.id >= 6,
          )
        }),
    { in: 0.4, out: 0.15 },
  ),
)
const build = layer(
  'the build',
  at({
    hatching: (w) => 0.5 + 0.5 * w.far,
    incubation: (w) => Math.max(0, w.ripe - 0.7) * 2,
  }),
  (m, play, w) => {
    if (m.k % (w.far > 0.6 ? 2 : 4) === 0)
      play('timpani', { note: -17, much: 0.4 + 0.5 * w.far * (m.k / 16) })
    if (m.k === 0 && w.act === 'hatching') {
      play('drumroll', { much: 0.5 + 0.3 * w.far })
      if (m.bar % 2) play('swell', { much: 0.6 * w.far })
    }
    if (m.k % 4 === 0)
      play('stab', {
        note: rung(m.chord, -5, (m.k >> 2) + (m.bar % 2) * 2),
        much: 0.22 + 0.3 * w.far,
        stop: 0.3,
      })
  },
  { in: 1, out: 0.05 },
)

// ---- After it
const snores = layer(
  'snoring',
  (w) => (w.asleep.length || (w.act === 'lullaby' && w.jar) ? 0.7 : 0),
  (m, play, w) => {
    const n = w.asleep.length
    if (n && m.k % 4 === 0) {
      const b = w.asleep[(m.i >> 2) % Math.max(n, 6)]
      if (b)
        play('baby-snore', {
          at: b.at,
          much: 0.75,
          speed: b.id >= 6 ? 0.85 : 1.05,
        })
    }
    if (w.jar && m.k === 8)
      play('baby-snore', { at: w.jarAt, much: 0.5, inside: 0.6 })
  },
  { in: 1, out: 0.5 },
)
/** Grows as they drop off, and is all there is when the last one has. */
const musicBox = layer(
  'music box',
  (w) =>
    w.act === 'lullaby'
      ? w.tune
        ? 0
        : 0.8
      : w.act === 'outbreak'
        ? Math.max(0, 0.5 - w.awake.length / 12)
        : 0,
  (m, play, w) => {
    const slow = w.act === 'lullaby' ? 4 : 8
    if (m.i % slow) return
    const n = LULLABY[(m.i / slow) % 12]!
    play('chime', { note: n, much: 0.75, at: [0.4, 1.4, 1.5] })
    if (m.i % (slow * 3) === 0)
      play('chime', {
        note: n - 5 > 0 ? rung(m.chord, -5, 0) : 0,
        much: 0.4,
        at: [-0.4, 1.4, 1.5],
      })
  },
  { in: 2, out: 0.8 },
)

// ---- The machine
/** Four machines that have never met, each on a time of its own; and then, by and by, one. */
const grinder = layer(
  'reprocessor',
  at({
    loading: (w) => (w.power ? 0.25 + 0.3 * w.far : 0),
    blending: (w) => 0.7 + 0.3 * w.blend,
  }),
  (m, play, w) => {
    const together =
        w.act === 'blending' ? Math.min(1, w.blend * 1.7) : w.far * 0.25,
      r = REMIXER.at,
      stray = () => (1 - together) * m.dice.between(0, m.long * 1.4),
      root = bass(m.chord),
      off = Math.round((1 - together) * m.dice.between(-3, 3))
    if (
      even(
        together > 0.5 ? 16 : 7 + Math.round(6 * together),
        m.k,
        together > 0.5 ? 0 : m.bar,
      )
    )
      play('grind', {
        note: root + 12 + (together > 0.5 && m.k % 4 === 3 ? 12 : 0) + off,
        at: r,
        after: stray(),
        much: m.k % 4 === 0 ? 0.8 : m.k % 4 === 2 ? 0.45 : 0.28,
      })
    if (m.i % (together > 0.6 ? 4 : 5) === 2)
      play('remix', { note: root + 12 + off, at: r, after: stray(), much: 0.9 })
    if (m.i % (together > 0.6 ? 8 : 7) === 4)
      play('ratchet', { at: r, after: stray(), much: 0.6 })
    if (m.i % (together > 0.6 ? 16 : 11) === 0)
      play('clunk', { at: r, after: stray(), much: 0.8 })
  },
  { in: 0.6, out: 0.1 },
)
/** Twelve little voices, and then one. */
const chorus = layer(
  'the brood, together',
  at({ loading: (w) => 0.5 * w.far, blending: 0.85 }),
  (m, play, w) => {
    if (m.k === 0 || (w.act === 'blending' && m.k === 8))
      play('babies-all', {
        note:
          m.chord.root +
          (m.chord.root > 5 ? -12 : 0) +
          (w.blend > 0.6 && m.k === 8 ? 7 : 0),
        at: [REMIXER.at[0], REMIXER.at[1] + 0.4, REMIXER.at[2]],
        inside: 0.35,
        much: 0.8,
        slide: w.act === 'blending' ? [0.6, 1.2] : [0, 1],
      })
  },
  { in: 1, out: 0.2 },
)

// ---- Discharge: a very small brass band, entirely sincere
const TUNE = [
  4, -1, 7, -1, 12, -1, -1, 7, 9, -1, 7, -1, 4, -1, -1, -1, 5, -1, 9, -1, 12,
  -1, -1, 9, 11, -1, 7, -1, 2, -1, -1, -1, 4, -1, 7, -1, 12, -1, -1, 12, 11, -1,
  9, -1, 7, -1, -1, -1, 7, -1, 12, -1, 9, -1, 4, -1, 2, -1, 7, -1, 0, -1, -1,
  -1,
]
const band = layer(
  'the band',
  at({ discharge: 1.25 }),
  (m, play) => {
    // Two old-fashioned bars to every sixteen, and a chord to each four of the tune.
    const i = m.i % 128,
      root = [0, 0, 5, 7, 0, 0, 7, 0][(i >> 3) % 8]!,
      ch = chord(root),
      again = i >= 64
    if (m.k % 4 === 0)
      play('tuba', {
        note: bass(ch, m.k % 8 ? 7 : 0),
        much: 0.9,
        at: [0, 1, 1.4],
      })
    if (m.k % 4 === 2)
      for (const j of [0, 1, 2])
        play('stab', {
          note: rung(ch, -5, j),
          much: 0.34,
          stop: 0.12,
          at: [j - 1, 1.6, 1.4],
        })
    const n = TUNE[i % 64]!
    if (n >= 0) {
      play('dad-rib', { note: n, much: 0.95, at: [0.9, 1.2, 0.9] })
      play('stab', { note: n, much: 0.5, at: [-0.6, 1.7, 1.2], stop: 0.4 })
      if (again) play('chime', { note: n, much: 0.7 })
    }
    if (again && m.k % 8 === 0)
      play('mum-hum', {
        note: rung(ch, 0, (i >> 3) % 3),
        at: [0, 1.85, 1.1],
        much: 0.6,
      })
    if (i % 32 === 31) play('raspberry', { at: [0, 1, 1.2], much: 0.7 })
    if (again && i % 16 === 12)
      play(m.dice.pick(['squeaker-chirp', 'whistler-chirp', 'burbler-laugh']), {
        at: [0, 0.9, 1.2],
        inside: 0.6,
        much: 0.9,
      })
    if (i === 0) play('crash', { much: 0.6 })
  },
  { in: 0.1, out: 0.6 },
)

const stops = (l: L): L => ({
  ...l,
  step: (m, play, w) => {
    if (!breaks(m, w)) l.step(m, play, w)
  },
})
export const LAYERS: readonly L[] = [
  ...[
    heart,
    squeeze,
    gut,
    bubbles,
    gloops,
    drips,
    squelches,
    slides,
    breaths,
    airs,
    choir,
    digest,
    monitor,
    lounge,
    relays,
    parents,
    sneak,
    chase,
    kitchen,
  ].map(stops),
  ...parts,
  build,
  snores,
  musicBox,
  grinder,
  chorus,
  band,
]
export const SCORE: Score<Ward> = {
  layers: LAYERS,
  direct: (w) => SCENES[w.act](w),
}
void MAJOR
