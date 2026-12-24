// The Organic Orchestra, as it plays for this ward. Everything is in three, because that is how
// she breathes: hee, hee, hoo. She calls and he answers, bar about, and that is the pulse of the
// whole shift; it hurries when she does and it is held when she holds it. The rest is a small
// classical orchestra made of supper, and nobody ever changes chairs:
//   bass, a stomach, on one · squishes on two and three · dough for timpani · drops for pizzicato
//   a wet finger on a wine glass for strings · saucepans and wine glasses have the tune
//   rice and sizzling fat keep time · celery is the snare · wind is wind
// There is one tune. It is a waltz, a lullaby, a panic and a hymn.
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
import { REMIXER, ring } from './places'
import type { Breath, Game } from './game'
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
    tempo: 92,
    heat: 0.2,
    chords: TUNEFUL,
  }),
  examination: (w) => ({
    name: 'Examination',
    tempo: 100 + 14 * w.far,
    heat: 0.38 + 0.14 * w.far,
    chords: EXAM,
  }),
  ladder: (w) => ({
    name: 'The ladder',
    tempo: 84,
    heat: 0.22 + 0.1 * w.far,
    chords: HOME,
  }),
  incubation: (w) => ({
    name: 'Incubation',
    tempo: 80 + 44 * w.ripe ** 2,
    heat: 0.4 + 0.25 * w.ripe,
    chords: WARM,
  }),
  cradle: () => ({ name: 'The cradle', tempo: 80, heat: 0.24, chords: HOME }),
  hatching: (w) => ({
    name: 'First hatching',
    tempo: 118 + 50 * w.far,
    heat: 0.6 + 0.25 * w.far,
    chords: EDGE,
  }),
  thief: () => ({
    name: 'Stop, thief',
    tempo: 112,
    heat: 0.34,
    chords: WORSE,
    scale: HARMONIC,
  }),
  calling: () => ({ name: 'The call', tempo: 80, heat: 0.24, chords: HOME }),
  outbreak: (w) => ({
    name: 'Population explosion',
    tempo: 172 + 30 * Math.min(1, w.awake.length / 8),
    heat: 0.55 + 0.45 * Math.min(1, w.awake.length / 11),
    chords: WORSE,
    scale: HARMONIC,
  }),
  lullaby: () => ({ name: 'Hush now', tempo: 76, heat: 0.18, chords: TUNEFUL }),
  plumbing: (w) => ({
    name: 'Plumbing',
    tempo: 108,
    heat: w.power ? 0.42 : 0.34,
    chords: WORKS,
  }),
  loading: (w) => ({
    name: 'Reprocessing',
    tempo: 112 + 12 * w.far,
    heat: 0.45 + 0.2 * w.far,
    chords: WORKS,
  }),
  blending: (w) => ({
    name: 'The great cycle of life',
    tempo: 124 + 60 * w.blend,
    heat: 0.7 + 0.2 * w.blend,
    chords: CYCLE,
  }),
  blessing: (w) => ({
    name: 'Return to sender',
    tempo: 76,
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
const PIPES: readonly Vec3[] = [
  ring(-150, 2.1, 0.2),
  ring(60, 2.2, 0.2),
  ring(150, 0.4, 0.1),
  ring(-60, 0.5, 0.1),
]
const bass = (ch: Chord, k = 0) => {
  let n = ch.root + k
  while (n > -13) n -= 12
  return n
}
/** At the start of a shift they come in one at a time, so that everybody can be told apart: four bars of breathing, and then four more for each. */
const cued = (n: number, l: L): L => ({
  ...l,
  step: (m, play, w) => {
    if (w.act !== 'orientation' || m.bar >= n * 4) l.step(m, play, w)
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
])
const breath = layer(
  'breathing',
  at({
    orientation: 1,
    examination: 1,
    ladder: 0.75,
    incubation: 1,
    cradle: 0.7,
    hatching: 1.25,
    thief: 0.75,
    calling: 0.7,
    outbreak: 1.15,
    lullaby: 0.9,
    plumbing: 0.9,
    loading: 0.95,
    blending: 1.1,
    blessing: 1,
    discharge: 0.95,
  }),
  (m, play, w) => {
    const hers = m.bar % 2 === 0,
      who = hers ? 'mum' : 'dad',
      where = hers ? HER : w.dennis,
      say = (id: string, much: number, how: Play = {}) =>
        play(`${who}-${id}`, { at: where, much, ...how }),
      short: Play = { stop: m.long * 2.6, out: 0.05 }
    const hoo = (much: number, stop: number) => {
      const n = hers ? rung(m.chord, -12, 0) : rung(m.chord, -5, 1)
      say('hoo', much, { note: n, stop, out: 0.12 })
      if (!hers) say('wheeze', much * 0.7, { note: n + 12, stop, out: 0.12 })
    }
    if (w.act === 'outbreak') {
      // Panting: both of them, on every beat, and nobody has time to take turns.
      if (m.k % 4 === 0) say('hee', m.k ? 0.8 : 1.1, short)
      if (m.k % 4 === 2) say('sip', 0.7, short)
      if (m.k === 0)
        play(hers ? 'dad-hee' : 'mum-hee', {
          at: hers ? w.dennis : HER,
          much: 0.5,
          ...short,
        })
      return
    }
    if (LABOUR.has(w.act) || (w.act === 'incubation' && w.ripe > 0.45)) {
      // Hee, hee, hoo.
      if (m.k === 0 || m.k === 4) say('hee', m.k ? 0.95 : 1.05, short)
      if (m.k === 2 || m.k === 6) say('sip', 0.55, short)
      if (m.k === 8) hoo(1.1, m.long * 3.6)
      return
    }
    // At rest: in on one, and out for the other two.
    if (m.k === 0) say('in', 0.85, { stop: m.long * 4.2, out: 0.08 })
    if (m.k === 4) {
      say('out', 0.8, { stop: m.long * 7.6, out: 0.2 })
      hoo(0.75, m.long * 7.4)
    }
  },
  { in: 0.3, out: 0.25 },
)
/** What a bar and a bit of that looks like, for whoever has to draw two people breathing in time to it. */
export function lungs(w: Ward, bars: number): Breath {
  const bar = Math.floor(bars),
    p = bars - bar,
    hers = bar % 2 === 0,
    third = p * 3,
    i = Math.floor(third),
    q = third - i,
    up = (x: number) => Math.sin((Math.min(1, Math.max(0, x)) * Math.PI) / 2)
  if (w.act === 'bloat')
    return { bars, mum: 1, dad: 0.6, mumPuff: 0, dadPuff: 0 }
  let full: number, puff: number
  if (w.act === 'outbreak') {
    full = q < 0.5 ? 1 - 1.4 * up(q * 2) : -0.4 + 1.4 * up(q * 2 - 1)
    puff = q < 0.5 ? 1 - q : 0.2
    return { bars, mum: full, dad: 0.9 * full, mumPuff: puff, dadPuff: puff }
  }
  if (LABOUR.has(w.act) || (w.act === 'incubation' && w.ripe > 0.45)) {
    full = i < 2 ? 1 - 0.55 * up(q * 3) + 0.55 * up(q * 2 - 1) : 1 - 1.5 * up(q)
    puff = i < 2 ? Math.max(0, 0.7 - q * 1.4) : 1 - q * 0.6
  } else {
    full = p < 1 / 3 ? up(third) : 1 - 1.35 * up((p - 1 / 3) * 1.5)
    puff = p < 1 / 3 ? 0.15 : 0.55 * (1 - (p - 1 / 3) * 1.5)
  }
  // The other one waits, and gets ready.
  const rest = LABOUR.has(w.act)
    ? -0.5 + 1.5 * Math.max(0, p * 3 - 2)
    : -0.35 * (1 - p)
  return hers
    ? { bars, mum: full, dad: rest, mumPuff: puff, dadPuff: 0 }
    : { bars, mum: rest, dad: full, mumPuff: 0, dadPuff: puff }
}
/** The bass: on one, every bar, whatever else is going on. */
const stomach = layer(
  'bass: stomach',
  at({
    orientation: 0.8,
    examination: 0.9,
    ladder: 0.45,
    incubation: 0.85,
    cradle: 0.45,
    hatching: 1,
    thief: 0.75,
    calling: 0.4,
    outbreak: 0.95,
    lullaby: 0.65,
    plumbing: 0.9,
    loading: 0.95,
    blending: 1,
    blessing: 0.75,
    discharge: 1,
  }),
  (m, play, w) => {
    const root = bass(m.chord),
      fifth = root - 5 >= -26 ? root - 5 : root + 7,
      go = (note: number, much: number) =>
        play('belly', { note, at: BELLY, much, stop: 0.75, out: 0.1 })
    if (m.k === 0) go(m.heat > 0.5 && m.bar % 2 ? fifth : root, 1.1)
    if (w.act === 'hatching' && m.k % 4 === 0 && m.k)
      go(root, 0.5 + 0.3 * w.far)
    else if (m.k === 8 && m.bar % 4 === 3)
      go(bass(m.next) + (m.dice.chance(0.5) ? 2 : -1), 0.7)
    if (m.k === 0 && m.bar % 4 === 0 && m.heat < 0.5)
      play('belly-long', {
        note: root < -24 ? root + 12 : root,
        at: BELLY,
        much: 0.55,
      })
  },
)
/** Two and three. Always two and three. */
const squish = layer(
  'squishes',
  at({
    orientation: 0.65,
    examination: 0.85,
    ladder: 0.3,
    incubation: 0.7,
    cradle: 0.3,
    hatching: 0.95,
    thief: 0.6,
    calling: 0.25,
    outbreak: 0.9,
    lullaby: 0.35,
    plumbing: 0.7,
    loading: 0.85,
    blending: 0.95,
    blessing: 0.45,
    discharge: 1,
  }),
  (m, play, w) => {
    if (m.k === 4)
      play('squish', { at: [-0.7, 1, 1], much: 1, stop: 0.4, out: 0.05 })
    if (m.k === 8)
      play(m.bar % 4 === 3 ? 'squelch' : 'squish', {
        at: [0.7, 1, 1],
        much: 0.8,
        speed: 1.12,
        stop: 0.45,
        out: 0.05,
      })
    if (m.heat > 0.6 && m.k === 10 && m.bar % 2)
      play('squish', { at: [0.7, 1, 1], much: 0.45, speed: 1.3 })
    void w
  },
)
const dough = layer(
  'timpani: dough',
  at({
    examination: 0.4,
    incubation: (w) => 0.7 * w.ripe,
    hatching: 1,
    outbreak: 0.95,
    plumbing: 0.5,
    loading: 0.6,
    blending: 0.9,
    discharge: 0.85,
  }),
  (m, play, w) => {
    if (m.k === 0)
      play('slap', {
        at: BELLY,
        stop: 0.45,
        out: 0.08,
        much: m.bar % 4 === 0 ? 1.1 : 0.85,
      })
    if (m.bar % 4 === 3 && m.k >= 8 && m.k % 2 === 0)
      play('slap', {
        at: BELLY,
        stop: 0.45,
        out: 0.08,
        much: 0.5 + (m.k - 8) * 0.08,
        speed: 1.1,
      })
    if (w.act === 'hatching' && m.k === 8)
      play('slap', {
        at: BELLY,
        stop: 0.45,
        out: 0.08,
        much: 0.4 + 0.4 * w.far,
      })
  },
)
/** Rice in a jar, and something in a pan. */
const rice = layer(
  'shaker: rice',
  at({
    orientation: 0.5,
    examination: 0.6,
    incubation: (w) => 0.7 * w.ripe,
    hatching: 0.8,
    thief: 0.55,
    outbreak: 0.85,
    plumbing: 0.6,
    loading: 0.7,
    blending: 0.9,
    discharge: 0.8,
  }),
  (m, play) => {
    if (m.k % 2 === 0)
      play('shake', {
        at: [-1.3, 1.2, 0.6],
        much: m.k % 4 === 2 ? 0.75 : m.k ? 0.5 : 0.35,
      })
    if (m.heat > 0.7 && m.k % 2)
      play('shake', { at: [-1.3, 1.2, 0.6], much: 0.25 })
  },
)
const fat = layer(
  'hi-hat: hot fat',
  at({
    hatching: (w) => 0.7 * w.far,
    outbreak: 0.7,
    loading: 0.5,
    blending: 0.8,
    discharge: 0.45,
  }),
  (m, play) => {
    if (m.k === 6 || m.k === 10)
      play('sizzle', { at: [1.4, 1.1, 0.5], much: 0.8, stop: 0.16, out: 0.06 })
  },
)
const celery = layer(
  'snare: celery',
  at({
    thief: 0.6,
    outbreak: 0.9,
    plumbing: 0.6,
    loading: 0.7,
    blending: 0.8,
    discharge: 0.8,
    hatching: 0.6,
    examination: 0.35,
  }),
  (m, play) => {
    if (m.heat > 0.5 && (m.k === 4 || m.k === 8))
      play('snap', { stop: 0.25, at: [0.9, 1.2, 0.8], much: 0.7 })
    if (m.bar % 4 === 3 && [6, 8, 10, 11].includes(m.k))
      play('snap', {
        stop: 0.25,
        at: [0.9, 1.2, 0.8],
        much: 0.4 + (m.k - 6) * 0.09,
      })
    if (m.bar % 8 === 7 && m.k === 4)
      play('crunch', { at: [0.9, 1.2, 0.8], much: 0.7 })
  },
)
/** Drops, plucked: up the chord and down again. */
const drops = layer(
  'pizzicato: drops',
  shy(
    at({
      orientation: 0.55,
      examination: 0.8,
      incubation: 0.5,
      hatching: 0.6,
      thief: 0.9,
      outbreak: 0.6,
      lullaby: 0.3,
      plumbing: 0.7,
      loading: 0.45,
      blending: 0.5,
      blessing: 0.45,
      discharge: 0.6,
    }),
  ),
  (m, play, w) => {
    if (m.k % 2) return
    const i = m.k >> 1,
      up = [0, 1, 2, 3, 2, 1][i]!,
      thin = m.heat < 0.3 && i % 2 === m.bar % 2
    if (!thin || i === 0)
      play('plop', {
        note: rung(m.chord, w.act === 'thief' ? -3 : 0, up),
        at: PIPES[i % 4]!,
        much: i ? 0.6 : 0.85,
      })
  },
)
/** A wet finger, going round. */
const rims = layer(
  'strings: wine glasses',
  shy(
    at({
      orientation: 0.35,
      examination: 0.3,
      incubation: (w) => 0.7 + 0.3 * w.ripe,
      hatching: (w) => 0.5 * w.far,
      lullaby: 0.6,
      blessing: 0.95,
      blending: 0.5,
      discharge: 0.4,
    }),
  ),
  (m, play) => {
    if (m.k === 0 && m.bar % 2 === 0)
      for (const i of [0, 1, 2])
        play('rim', {
          note: rung(m.chord, -8, i),
          at: [i * 1.3 - 1.3, 1.5, 1.5],
          much: 0.6,
          stop: m.long * 25,
          out: 0.6,
        })
  },
  { in: 2, out: 1 },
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
const tune = layer(
  'the tune: saucepans',
  shy(
    at({
      orientation: 0.8,
      examination: 0,
      thief: 0.6,
      outbreak: 0.85,
      lullaby: 0.8,
      blessing: 0.85,
      discharge: 1.15,
    }),
  ),
  (m, play, w) => {
    if (m.k % 2) return
    const minor = w.act === 'outbreak' || w.act === 'thief',
      from = w.act === 'orientation' ? m.bar - 20 : m.bar,
      n = TUNE[(((from % 16) + 16) % 16) * 6 + (m.k >> 1)]!
    if (n < 0) return
    const note = minor ? sour(n) : n,
      soft = w.act === 'lullaby' || w.act === 'blessing'
    if (!soft)
      play('pan', { stop: 0.6, out: 0.1, note, at: [0.5, 1.5, 1.4], much: 1 })
    if (soft || w.act === 'discharge' || m.bar % 16 > 7)
      play('goblet', {
        note: note < 4 ? note + 12 : note,
        at: [-0.5, 1.5, 1.4],
        much: soft ? 1 : 0.6,
      })
  },
  { in: 0.6, out: 0.5 },
)
/** Wind, where wind would be: the end of a phrase. */
const wind = layer(
  'brass: wind',
  at({
    orientation: 0.55,
    examination: 0.6,
    incubation: 0.45,
    thief: 0.5,
    outbreak: 0.75,
    lullaby: 0.3,
    plumbing: 0.7,
    loading: 0.7,
    blending: 0.6,
    discharge: 1,
  }),
  (m, play, w) => {
    const root = bass(m.chord),
      go = (note: number, much: number) =>
        play('parp', { note, at: BELLY, much, stop: 0.8, out: 0.06 })
    if (w.act === 'discharge') {
      if (m.k === 0) go(m.bar % 2 ? root + 7 : root, 0.8)
      return
    }
    // The tune asks, and somebody answers.
    if (m.bar % 8 === 3 && m.k === 8) go(rung(m.next, -12, 0), 0.7)
    if (m.bar % 8 === 7) {
      if (m.k === 0) go(root + 7, 0.8)
      if (m.k === 4) go(root + 7, 0.6)
      if (m.k === 8) go(bass(m.next), 1)
    }
    if (m.bar % 16 === 11 && m.k === 8)
      play('burp', { at: HER, much: 0.8, speed: 0.8 })
  },
)
const ooze = layer(
  'oozing',
  at({
    orientation: 0.5,
    examination: (w) => 0.5 + 0.3 * w.far,
    incubation: 0.55,
    hatching: 0.6,
    plumbing: 0.6,
    loading: 0.5,
    blending: 0.7,
    blessing: 0.4,
    lullaby: 0.3,
  }),
  (m, play) => {
    if (m.bar % 4 === 1 && m.k === 0)
      play('gurgle-real', { at: BELLY, much: 0.9, stop: m.long * 11, out: 0.2 })
    if (m.bar % 4 === 3 && m.k === 4)
      play('squelch', { at: BELLY, much: 0.7, speed: 0.75 })
  },
)

// ---- Everybody loose is a player. Knock one out and its part goes with it.
const DOUBLES: Record<
  (typeof BABY_KINDS)[number],
  (m: Moment, say: (id: string, note?: number, much?: number) => void) => void
> = {
  squeaker: (m, say) => {
    if (m.k === 2 || m.k === 6 || m.k === 10)
      say('kid-note', rung(m.chord, 7, m.k >> 2), 0.8)
  },
  burbler: (m, say) => {
    if (m.k === 0) say('gurgle-real', undefined, 0.6)
    if (m.k === 4) say('kid-note', rung(m.chord, 0, 1), 0.7)
  },
  honker: (m, say) => {
    if (m.k === 4 || m.k === 8) say('parp', rung(m.chord, -12, m.k >> 3), 0.7)
  },
  clacker: (m, say) => {
    if ([0, 3, 6, 9].includes(m.k))
      say('clink-real', undefined, m.k ? 0.6 : 0.9)
  },
  whistler: (m, say) => {
    if (m.k === 0) say('kid-note', rung(m.chord, 12, m.bar % 3), 0.9)
  },
  accordion: (m, say) => {
    if (m.k === 0 && m.bar % 2 === 0)
      say('dad-wheeze', rung(m.chord, 7, 0), 0.9)
    if (m.k === 8) say('kid-note', rung(m.chord, 0, 0), 0.6)
  },
}
const parts: L[] = BABY_KINDS.map((kind, i) =>
  layer(
    'baby ' + kind,
    (w) => {
      const n = w.awake.filter((b) => b.id % 6 === i).length
      return n && w.act !== 'cradle'
        ? w.act === 'outbreak'
          ? 0.55 + 0.2 * n
          : w.tune
            ? 0
            : 0.35
        : 0
    },
    (m, play, w) => {
      const kinds = [...new Set(w.awake.map((q) => q.id % 6))].sort(),
        solo =
          w.act !== 'outbreak' || kinds.length < 3
            ? 1
            : kinds[(m.bar >> 1) % kinds.length] === i
              ? 1.35
              : 0.45
      // Two bars each in front of the others.
      if (solo < 1 && breaks(m, w)) return
      const mine = w.awake.filter((b) => b.id % 6 === i),
        b = mine[m.bar % Math.max(1, mine.length)]
      if (b)
        DOUBLES[kind](m, (id, note, much = 1) =>
          play(id, {
            ...(note === undefined ? {} : { note }),
            at: b.at,
            much: much * solo,
            stop: 0.5,
            out: 0.08,
          }),
        )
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
    if (m.k === 0 || m.k === 6)
      play('lid-real', { at: r, much: 0.5, stop: 0.5, out: 0.1 })
    if (m.k % 4 === 2) play('clink-real', { at: r, much: 0.5 })
  },
  { in: 0.6, out: 0.1 },
)
/** Twelve little voices, and then one. */
const chorus = layer(
  'the brood, together',
  at({ loading: (w) => 0.6 * w.far, blending: 0.9, discharge: 0.45 }),
  (m, play, w) => {
    if (m.k % 4 === 0)
      for (const i of w.act === 'blending' ? [0, 1, 2] : [m.k >> 2])
        play('kid-note', {
          note: rung(m.chord, 0, i + (w.blend > 0.6 ? 1 : 0)),
          at: [
            REMIXER.at[0] * (w.act === 'discharge' ? 0 : 1),
            1.2,
            REMIXER.at[2],
          ],
          inside: 0.3,
          much: 0.6,
          stop: 0.45,
          out: 0.08,
        })
  },
  { in: 1, out: 0.2 },
)

export const LAYERS: readonly L[] = [
  breath,
  cued(1, stomach),
  cued(2, squish),
  dough,
  cued(4, rice),
  fat,
  celery,
  cued(3, drops),
  cued(4, rims),
  cued(5, tune),
  cued(5, wind),
  cued(2, ooze),
]
  .map((l, i) => (i ? stops(l) : l))
  .concat(parts, snores, blender, chorus)
export const SCORE: Score<Ward> = {
  bar: 12,
  layers: LAYERS,
  direct: (w) => SCENES[w.act](w),
}
