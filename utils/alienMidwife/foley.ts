// What everything that can happen in the ward sounds like. Three kinds, kept apart: what is
// really there ('foley', 'voice'), what is only heard ('toon', and mishaps.ts), and the remarks
// the music makes about it. What a hand does is heard at once, and in tune; what the music has
// to say about it waits for the beat.
import type { Offstage } from '../organicOrchestra/gags'
import type { Orchestra, Play } from '../organicOrchestra/orchestra'
import { rung } from '../organicOrchestra/theory'
import type { Heard } from './game'
import type { State } from './shift'
import type { Vec3 } from './math'
import { INTERCOM, REMIXER } from './places'
import { LULLABY } from './score'
import type { Ward } from './score'
import { BABY_KINDS } from './voices'

const MUM: Vec3 = [0, 1.85, 1.1],
  BELLY: Vec3 = [0, 1.05, 1.2]
export type Cue = {
  /** The event, and how many like it there have been in a row just now, from 0. */ h: Heard
  row: number
  /** And how many altogether. */ nth: number
  o: Orchestra<Ward>
  off: Offstage
  g: { readonly state: State }
  w: Ward
  /** From where it happened. */ p: (id: string, how?: Play) => void
  /** The music's opinion. */ t: (id: string, how?: Play) => void
  mum: (id: string, how?: Play) => void
  dad: (id: string, how?: Play) => void
  /** Whichever baby it is, in its own voice. */ kid: (
    word: string,
    how?: Play,
  ) => void
  /** Up the chord that is on now, from middle C. */ up: (
    i: number,
    low?: number,
  ) => number
}
type Say = (q: Cue) => void
const some = (q: Cue, list: readonly string[]) => q.o.dice.pick(list)
const now: Play = { when: 'now' },
  soon: Play = { when: 'eighth' }
void now
const zap: Say = (q) => {
  const n = q.h.much > 0.8 ? 'zap-high' : q.h.much > 0.5 ? 'zap-mid' : 'zap-low'
  q.p(n, { note: q.up(q.row % 5) })
  if (q.h.much > 0.8) q.p('crackle', { after: 0.1 })
}
const shimmer: Say = (q) => {
  q.p('tickle-run', { speed: 2 ** (Math.min(q.row, 10) / 12) })
}
const lung = (q: Cue) => q.g.state.sac
const wrong: Say = (q) => {
  q.p('hiccup', { much: 0.7 })
  q.dad('dad-hm', { after: 0.25 })
}

export const FOLEY: Record<string, Say> = {
  nothing: () => {},
  junk: () => {},
  // The instruments
  note: (q) => {
    q.p('reso', { note: q.h.note ?? 0, bus: 'clue', much: 1.3, wet: 0.15 })
  },
  rib: (q) => {
    q.p('dad-rib', { note: q.h.note ?? 0, bus: 'clue', much: 1.1 })
  },
  listen: (q) =>
    q.p('reso-breath', { note: q.h.note ?? 0, bus: 'clue', much: 1.9 }),
  'horn-hums': (q) =>
    q.o.play('reso-breath', {
      note: q.h.note ?? 0,
      at: INTERCOM,
      inside: 0.3,
      after: 0.12,
      much: 0.6,
    }),
  'hum-dennis': (q) => {
    q.p('dad-rib', { note: q.h.note ?? 0, bus: 'clue', much: 0.7 })
    q.p('dad-hum', { note: q.h.note ?? 0, bus: 'clue', much: 0.9 })
  },
  'hum-mother': (q) =>
    q.p('mum-hum', { note: q.h.note ?? 0, bus: 'clue', much: 1.2 }),
  'hum-egg': (q) => {
    q.p('ding', { note: q.h.note ?? 0, bus: 'clue', much: 1.2 })
    q.p('bloop', { note: (q.h.note ?? 0) - 12, bus: 'clue', much: 0.6 })
  },
  ratchet: (q) => {
    q.p('ratchet', { speed: 1 + Math.min(q.row, 6) * 0.05 })
  },
  zap,
  flutter: shimmer,
  boing: (q) =>
    q.p('encourage', {
      note: q.up(q.row % 6, -10),
      much: 0.7 + 0.4 * q.h.much,
    }),
  thwack: (q) => {
    q.p('poff', { much: 0.6 + 0.5 * q.h.much })
    q.p('skin-drum', { note: q.up(q.row % 3, -14), much: 0.4 + 0.5 * q.h.much })
  },
  slurp: (q) => {
    q.p('vacuum', { note: -9 + lung(q) * 2 + Math.min(q.row, 4) })
    if (lung(q) >= 3) q.p('gulp', { after: 0.4, much: 0.7 })
  },
  puff: (q) => q.p('puff', { note: -8 - (q.row % 4) }),
  valve: (q) => {
    q.p('servo', { much: 0.8 })
    q.p('kiss', { after: 0.15, much: 0.5 })
  },
  dial: (q) => {
    q.p('cog', { note: Math.round(q.h.much * 9) })
    q.p('buzz-pad', {
      note: [0, -8, -5][Math.round(q.h.much * 3) % 3]!,
      much: 0.3,
      stop: 0.3,
    })
  },
  clamp: (q) => {
    q.p('grab')
    q.p('clunk', { much: 0.5 })
    q.p('let-go', { after: 0.12, much: 0.6 })
  },
  clack: (q) =>
    q.p('grab', {
      speed: 1 + Math.min(q.row, 8) * 0.04,
      much: 0.6 + 0.4 * q.h.much,
    }),
  hang: (q) => q.p('clink', { much: 0.6 }),
  take: (q) => {
    q.p('bloop', { note: q.up(1), much: 0.5 })
  },
  throw: (q) => q.p('whistle-up', { much: 0.35, stop: 0.35, speed: 1.2 }),
  // The mallet
  'mallet-offered': (q) => {
    q.p('lullaby-coo')
    q.dad('dad-proud', { when: 'beat' })
    q.t('chime', { note: 12, when: 'beat' })
    q.t('chime', { note: 7, when: 'beat', steps: 2 })
  },
  'mallet-swings': (q) => q.p('swish'),
  'mallet-thumps': (q) => {
    q.p('poff')
    q.p('bonk', { note: q.up(q.row % 4), much: 0.55 })
    if (q.o.dice.chance(0.3)) q.p('lullaby-coo', { after: 0.4, much: 0.6 })
  },
  bonk: (q) => {
    const n = q.nth % 12
    q.p('bonk', { note: LULLABY[n]!, bus: 'toon', much: 1.1, wet: 0.25 })
    q.p('poff', { much: 0.7 })
    q.t('chime', { note: LULLABY[n]!, when: 'sixteenth', much: 0.8 })
  },
  'baby-sleeps': (q) => {
    q.kid('ouch', { after: 0.05 })
    q.p('stars', { after: 0.35, bus: 'toon' })
    q.kid('yawn', { after: 1.5 })
    if (!q.w.awake.length) {
      q.o.hush(1.6, 0.4)
      q.t('chime', { note: 0, after: 2.0, much: 1 })
      q.mum('mum-coo', { after: 2.4 })
      q.p('boing', { note: -12, after: 1.0, much: 0.4 })
    }
  },
  // Orientation
  hello: (q) => {
    q.mum('mum-hello')
    q.dad('dad-proud', { after: 0.75, much: 0.8 })
    q.t('stab', { note: 12, when: 'beat', much: 0.35 })
  },
  skronk: (q) => {
    q.p('skronk', { bus: 'voice', inside: 0.1 })
    q.o.bow(0.45, 1.6)
  },
  'horn-answers': (q) => {
    q.p('skronk', { bus: 'voice' })
    q.p('crackle')
  },
  'horn-sneezes': (q) => {
    q.p('raspberry', { inside: 0.25 })
    q.p('skronk', { after: 0.6, bus: 'voice' })
  },
  shutter: (q) => {
    q.p('door-slide')
    q.p('ding', { note: 12, after: 1.15 })
    q.t('stab', { note: 7, after: 1.15, much: 0.4 })
    q.t('stab', { note: 12, after: 1.15, much: 0.4 })
  },
  'high-five': (q) => {
    q.p('squelch')
    q.p('poff')
    q.t('ding', { note: 12, ...soon, much: 0.4 })
  },
  'chart-turns': (q) => q.p('paper'),
  door: (q) => q.p('door-slide', { much: 0.6 }),
  leave: (q) => q.p('door-slide', { much: 0.6 }),
  'window-ducks': (q) => {
    q.p('dad-yelp', { inside: 0.5, much: 0.6 })
    q.p('tile', { after: 0.2, much: 0.5 })
  },
  'monitor-fizzes': (q) => {
    q.p('crackle')
    q.p('beep', { note: q.up(q.row % 5), after: 0.05 })
  },
  // The mother, outside
  giggle: (q) => {
    q.p('tickle-run', { much: 0.5 })
    q.mum('mum-giggle')
  },
  'mother-laughs': (q) => q.mum(q.row > 3 ? 'mum-laugh' : 'mum-giggle'),
  'hatch-ticklish': (q) => {
    q.p('kiss', { much: 0.6 })
    q.mum('mum-giggle')
  },
  'both-tickled': (q) => {
    q.mum('mum-laugh')
    q.dad('dad-giggle')
    q.o.hush(0.5, 0.6)
    q.t('crash', { after: 1.1, much: 0.5 })
    q.t('stab', { note: 12, after: 1.1 })
    q.t('burble', { after: 1.2 })
  },
  'mother-pats': (q) => q.mum('mum-coo', { much: 0.8 }),
  'mother-coos': (q) => q.mum('mum-coo'),
  'mother-ahem': (q) => {
    q.mum('mum-ahem')
    q.o.bow(0.5, 0.8)
  },
  'mother-tuts': (q) => {
    q.mum('mum-tut')
    q.o.bow(0.5, 0.8)
  },
  'mother-nods': (q) => q.mum('mum-chat', { much: 0.6 }),
  'mother-unmoved': (q) => {
    q.p('squeeze', { note: -17 })
    q.p('thud', { much: 0.5 })
    q.o.hush(0.9)
    q.mum('mum-hmph', { after: 0.55, much: 0.7 })
  },
  // One look, and nobody plays.
  'mother-glares': (q) => {
    q.o.hush(2.3)
    q.mum('mum-hmph', { after: 0.25 })
    q.o.play('drip', {
      note: 7,
      at: [-0.9, 0.4, -0.8],
      after: 1.5,
      bus: 'toon',
      wet: 0.6,
    })
    q.dad('dad-hm', { after: 1.9, much: 0.6 })
  },
  'mother-hair': (q) => {
    q.mum('mum-ooh')
    q.p('zap-mid', { much: 0.5 })
  },
  'mother-kiss': (q) => {
    q.mum('mum-kiss')
    q.mum('mum-giggle', { after: 0.5 })
  },
  'mother-ripples': (q) => {
    q.p('raspberry', { much: 0.7 })
    q.mum('mum-ahh', { after: 0.2 })
  },
  'lobe-swings': (q) => {
    q.p('twang', { note: q.up(q.row % 4, -12) })
    q.p('squelch', { much: 0.5 })
  },
  'lobe-stretches': (q) => q.p('creak', { note: -7 }),
  'lobe-honks': (q) => q.p('horn-bulb', { note: q.up(q.row % 3, -5) }),
  'lobe-prodded': (q) => {
    q.p('blup', { note: q.up(q.row % 5) })
  },
  twang: (q) => q.p('twang', { note: q.up(0, -12) }),
  'drum-pops': (q) => {
    q.p('let-go')
    q.p('skin-drum', { note: -5 })
    q.p('boing', { note: -5, after: 0.08 })
    q.mum('mum-gasp', { after: 0.1 })
  },
  'drum-booms': (q) =>
    q.p('timpani', { note: q.up(q.row % 3, -24), bus: 'foley' }),
  'drum-taps': (q) =>
    q.p('skin-drum', { note: q.up(q.row % 4, -12), much: 0.7 }),
  'drum-purrs': (q) => {
    q.p('snore-motor', { much: 0.5, speed: 1.3 })
  },
  'drum-rolls': (q) => q.p('drumroll', { bus: 'foley', stop: 0.9, much: 0.8 }),
  'gland-held': (q) => {
    q.p('creak', { note: -5 })
    q.mum('mum-ooh', { after: 0.15, much: 0.7 })
  },
  'gland-wobbles': (q) => q.p('twang', { note: -7 }),
  'gland-retreats': (q) => {
    q.p('let-go', { speed: 0.8 })
    q.p('gulp', { after: 0.1 })
  },
  'dennis-holds-gland': (q) => {
    q.p('creak', { note: -3 })
    q.dad('dad-hm')
  },
  'lantern-lights': (q) => {
    for (let i = 0; i < 5; i++) q.p('ding', { note: q.up(i), after: i * 0.08 })
    q.p('buzz-pad', { note: 0, much: 0.4 })
    q.mum('mum-ahh', { after: 0.3, much: 0.6 })
  },
  'lantern-raspberry': (q) => q.p('raspberry'),
  'lantern-balloons': (q) => {
    q.p('dad-inflate', { note: 0 })
    q.p('dad-inflate', { note: 4, after: 0.4 })
    q.p('dad-inflate', { note: 9, after: 0.8 })
    q.o.bow(0.3, 1.5)
  },
  'lantern-hums': (q) => q.p('buzz-pad', { note: 0 }),
  'lantern-rings': (q) => q.p('ding', { note: q.up(q.row % 5) }),
  'lantern-flickers': (q) => {
    q.p('tickle-run', { much: 0.6 })
    q.p('crackle', { much: 0.6 })
  },
  'lantern-asleep': (q) => {
    q.p('jar-tonk', { note: 0, much: 0.7 })
    q.p('baby-snore', { after: 0.2, much: 0.6, speed: 0.8 })
  },
  // The way in
  'hatch-loosens': (q) => {
    q.mum('mum-laugh')
    q.p('slither', { after: 0.2 })
    q.p('ooze', { note: -5, after: 0.3 })
  },
  'hatch-shuts': (q) => {
    q.p('suck', { note: -5, much: 0.7 })
    q.p('kiss', { after: 0.4 })
  },
  'hatch-spits': (q) => {
    q.p('let-go')
    q.p('raspberry', { after: 0.05, stop: 0.3 })
    q.t('whistle-up', { after: 0.08, much: 0.7 })
    q.t('clatter', { after: 0.7, much: 0.6 })
    q.mum('mum-giggle', { after: 0.9, much: 0.7 })
  },
  'hatch-takes': (q) => {
    q.p('suck', { note: -3 })
    q.p('gulp', { after: 0.4 })
    q.mum('mum-ooh', { after: 0.35 })
  },
  'hatch-ratchets': (q) => {
    const n = q.g.state.cranks
    q.p('cog', { note: n * 4 })
    q.p('ratchet', { speed: 0.9 + n * 0.12 })
    q.p('creak', { note: -10 + n * 4, after: 0.12 })
    q.mum('mum-ooh', { after: 0.3, much: 0.6, speed: 0.95 + n * 0.08 })
  },
  'hatch-opens': (q) => {
    q.p('ratchet', { speed: 1.25 })
    q.p('creak', { note: 0 })
    q.p('suck', { note: 0, after: 0.25 })
    q.p('burst', { after: 0.55, much: 0.55 })
    q.mum('mum-ahh', { after: 0.6 })
    for (let i = 0; i < 3; i++)
      q.t('stab', { note: q.up(i + 1), when: 'beat', steps: i * 2, much: 0.45 })
  },
  'hatch-wide': (q) => q.p('ratchet', { much: 0.6 }),
  'hatch-shy': (q) => q.p('kiss', { much: 0.7 }),
  'hatch-kisses': (q) => q.p('kiss'),
  'hatch-flinches': (q) => {
    q.p('squelch', { much: 0.6 })
    q.p('gulp', { after: 0.1, much: 0.5 })
  },
  'hatch-burps': (q) => {
    q.p('raspberry', { speed: 0.7 })
    q.t('rimshot', { ...soon, after: 0.35, much: 0.6 })
  },
  'hatch-spins': (q) => {
    q.p('zap-mid', { much: 0.5 })
    q.p('whirr', { stop: 0.7, much: 0.6 })
  },
  'hatch-lets-go': (q) => {
    q.p('ooze', { note: -3 })
    q.p('let-go', { after: 0.25 })
  },
  'hatch-whistles': (q) => q.p('whistle-up', { bus: 'foley', much: 0.7 }),
  'hatch-dry': (q) => {
    q.p('suck', { note: 0, much: 0.6 })
    q.p('kiss', { after: 0.35 })
  },
  'hatch-echo': (q) => {
    q.p('drop-far', { note: 0 })
    deep(q, 0.6)
  },
  'dig-goo': (q) => {
    q.p('slop')
    deep(q, 0.35)
  },
  'dig-deep': (q) => {
    q.p('squelch')
    q.p('slither', { after: 0.1 })
    deep(q, 0.6)
  },
  'goo-slurps': (q) => {
    q.p('slop')
    q.p('gurgle', { after: 0.2, much: 0.7 })
  },
  'goo-gone': (q) => {
    q.p('slop')
    q.p('suck', { note: 3, after: 0.1 })
    q.p('let-go', { after: 0.55 })
    q.mum('mum-ahh', { after: 0.7 })
  },
  'goo-returns': (q) => {
    q.p('slop', { speed: 0.85 })
    q.mum('mum-hmph', { after: 0.4, much: 0.6 })
  },
  'sac-full': (q) => {
    q.p('creak', { note: 0 })
    q.p('raspberry', { after: 0.2, much: 0.6 })
  },
  'sac-empty': (q) => {
    q.p('puff', { note: -5, much: 0.6 })
    q.p('kiss', { after: 0.3, much: 0.4 })
  },
  'claw-slips': (q) => {
    q.p('slither')
    q.p('grab', { after: 0.1 })
    q.t('whistle-down', { after: 0.1, much: 0.4, stop: 0.4 })
  },
  'claw-empty': (q) => {
    q.p('grab')
    deep(q, 0.4)
  },
  'egg-shies': (q) => {
    q.p('blup', { note: 7 })
    q.p('slither', { after: 0.05 })
    q.mum('mum-ask', { after: 0.4 })
  },
  'egg-gripped': (q) => {
    q.p('grab')
    q.p('squelch', { after: 0.05 })
  },
  'egg-tugged': (q) => {
    const n = Math.round(q.g.state.tugs * 10)
    q.p('creak', { note: -10 + n })
    q.p('suck', { note: -10 + n, much: 0.5 })
    if (q.row % 3 === 0) q.mum('mum-groan', { much: 0.8 })
  },
  'egg-out': (q) => {
    q.p('let-go', { speed: 0.7, much: 1.2 })
    q.p('burst', { after: 0.04 })
    q.mum('mum-song', { after: 0.4 })
    q.dad('dad-proud', { after: 0.8 })
    q.t('timpani', { note: -24, when: 'beat' })
    q.t('crash', { when: 'beat', much: 0.7 })
    ;[0, 4, 7, 12].forEach((n, i) =>
      q.t('stab', { note: n + 5 - 5, when: 'beat', steps: i * 2, much: 0.6 }),
    )
  },
  'found-badge': (q) => found(q, 'clink'),
  'found-keys': (q) => found(q, 'spill'),
  'found-small': (q) => found(q, 'ratchet'),
  'found-sandwich': (q) => found(q, 'slop'),
  // The egg
  'egg-bonk': (q) => {
    q.p('hollow', {
      note: q.up(3 - (q.row % 4), -5),
      much: 0.5 + 0.6 * q.h.much,
    })
    q.p('boing', { note: -8, much: 0.35 * q.h.much })
  },
  'egg-bounces': (q) => {
    q.p('hollow', { note: 0 })
    q.t('boing', { note: -5 })
  },
  'egg-rolls': (q) => q.p('grumble', { note: -17, much: 0.5, bus: 'foley' }),
  'egg-rolls-off': (q) => {
    q.p('hollow', { note: -3 })
    q.t('whistle-down', { much: 0.6 })
  },
  'egg-held': (q) => q.p('bloop', { note: 0, much: 0.7 }),
  'egg-cold': (q) => q.p('hollow', { note: -7, much: 0.5 }),
  'egg-hums': (q) =>
    q.p('airs', { note: 0, stop: 0.8, much: 0.6, bus: 'foley' }),
  'egg-sings': (q) => {
    q.p('zap-low', { note: 0, much: 0.4 })
  },
  'egg-shivers': (q) => {
    q.p('scamper', { inside: 0.3, much: 0.8 })
    q.p('jar-tonk', { note: q.h.note ?? 4, much: 0.4 })
  },
  'egg-settles': (q) => {
    q.p('ratchet', { much: 0.6 })
    q.p('hollow', { note: 0, after: 0.1 })
    q.t('stab', { note: 7, ...soon, much: 0.3 })
  },
  cradled: (q) => {
    q.p('ratchet')
    q.p('clunk', { after: 0.15, much: 0.7 })
  },
  'egg-wriggles': (q) => {
    q.p('scamper', { inside: 0.35 })
    q.p('squeaker-laugh', { inside: 0.5, much: 0.7 })
  },
  'egg-dizzy': (q) => {
    q.p('stars', { inside: 0.2 })
  },
  'egg-ready': (q) => q.p('hollow', { note: 4 }),
  'egg-punches-back': (q) => {
    q.p('thud', { much: 0.7 })
    q.p('hollow', { note: -5 })
    q.p('honker-laugh', { inside: 0.45, after: 0.3 })
  },
  'egg-too-hard': (q) => {
    q.p('hollow', { note: -10 })
    q.p('clank', { note: 0, much: 0.4 })
    q.t('wah', { note: -5, after: 0.3, much: 0.5 })
  },
  'egg-peeks': (q) => q.p('whistler-chirp', { inside: 0.3 }),
  'egg-cracks': (q) => {
    q.p('timber', { much: 0.5, speed: 1.5 })
    q.p('tile', { after: 0.1 })
    q.p('last-tinkle', { after: 0.3 })
    q.p('ding', { note: 12, after: 0.35 })
    q.t('timpani', { note: -17, when: 'beat' })
  },
  'egg-turning': (q) =>
    q.p('creak', { note: -12 + Math.round(q.g.state.twisted * 12), much: 0.9 }),
  'egg-turned': (q) => q.p('cog', { note: 7 }),
  'egg-uncapped': (q) => {
    q.p('let-go', { speed: 1.2 })
    q.p('piston', { after: 0.06 })
    q.t('stab', { note: 7, ...soon })
    q.p('squeaker-eek', { after: 0.4, inside: 0.2 })
  },
  'egg-laughs': (q) =>
    q.p(some(q, ['squeaker-laugh', 'burbler-laugh', 'accordion-laugh']), {
      inside: 0.25,
      speed: 1 + Math.min(q.row, 6) * 0.04,
    }),
  'egg-hysterics': (q) => {
    q.p('babies-all', { note: 5, inside: 0.2 })
    q.p('scamper')
  },
  // It is a boy, or a girl, or a third thing.
  hatches: (q) => {
    q.o.hush(1.0)
    q.p('burst', { much: 1.3 })
    q.p('splat', { after: 0.05 })
    q.p('timber', { after: 0.02, much: 0.7, speed: 1.4 })
    q.t('thud', { much: 0.8 })
    for (let i = 0; i < 4; i++)
      q.o.play('splat', {
        at: [q.o.dice.between(-1, 1), 0.5, q.o.dice.between(-1, 1)],
        after: 0.35 + i * 0.17,
        much: 0.6,
      })
    q.t('timpani', { note: -24, after: 0.95 })
    q.t('crash', { after: 0.95 })
    ;[
      [0, 4, 7],
      [5, 9, 12],
      [7, 11, 14],
      [12, 16, 19],
    ].forEach((ch, i) =>
      ch.forEach((n) =>
        q.t('stab', {
          note: n - (i < 3 ? 0 : 0),
          after: 0.95 + [0, 0.24, 0.48, 0.72][i]!,
          much: 0.55,
          ...(i < 3 ? { stop: 0.2 } : {}),
        }),
      ),
    )
    q.t('gong', { after: 1.67, much: 0.6 })
    q.mum('mum-song', { after: 1.7 })
    q.dad('dad-faint', { after: 1.9 })
  },
  // Dennis
  'dennis-inflates': (q) => {
    const n = q.h.note ?? 0
    q.p('dad-inflate', { note: n, bus: 'voice', much: 0.8 + n * 0.03 })
    if (n >= 11) q.dad('dad-yelp', { after: 0.4 })
    q.o.bow(0.55, 0.5)
  },
  'pouch-opens': (q) => {
    q.p('kiss')
    q.p('suck', { note: 0, after: 0.1 })
    q.dad('dad-proud', { after: 0.3 })
    ;[0, 4, 7, 12].forEach((n, i) =>
      q.t('stab', { note: n, when: 'beat', steps: i * 2, much: 0.45 }),
    )
  },
  'pouch-shut': (q) => {
    q.p('poff', { much: 0.7 })
    q.dad('dad-hm', { after: 0.15 })
  },
  'pouch-knocks': (q) => {
    q.p('hollow', { note: -7 })
    q.dad('dad-hm', { after: 0.2 })
  },
  'pouch-clenches': (q) => {
    q.p('creak', { note: -3, much: 0.7 })
    q.dad('dad-giggle')
  },
  'pouch-waits': (q) => q.p('blup', { note: 4 }),
  'pouch-warms': (q) => {
    if (q.row % 2 === 0) q.p('burble', { much: 0.6 })
    if (q.row % 4 === 1) q.dad('dad-calm')
  },
  'pouch-kicks': (q) => {
    q.p('skin-drum', { note: -7, inside: 0.2 })
    q.dad('dad-yelp', { after: 0.08 })
  },
  'pouch-filled': (q) => {
    q.p('slop')
    q.p('burble', { after: 0.25 })
    q.dad('dad-calm', { after: 0.5 })
  },
  'pouch-spits': (q) => {
    q.p('let-go')
    q.p('splat', { after: 0.05, much: 0.7 })
    q.t('whistle-up', { much: 0.6 })
  },
  'pouch-transforms': (q) => {
    q.o.hush(1.2, 0.2)
    q.p('burble')
    q.p('whirr', { after: 0.2, stop: 1.2 })
    q.t('vanish', { after: 1.4 })
  },
  'egg-in': (q) => {
    q.p('gulp')
    q.p('slop', { after: 0.15 })
    q.dad('dad-hm', { after: 0.5 })
  },
  'egg-in-dry': (q) => {
    q.p('creak', { note: -5 })
    q.p('hollow', { note: -5, after: 0.2 })
    q.dad('dad-yelp', { after: 0.4 })
  },
  ripe: (q) => {
    q.o.hush(1.1)
    q.p('dad-inflate', { note: 12, bus: 'voice' })
    q.p('creak', { note: 7, after: 0.2 })
    q.p('burst', { after: 1.05, much: 0.8 })
    q.t('whistle-up', { after: 0.5, much: 0.6 })
    q.dad('dad-faint', { after: 1.3 })
    q.t('stab', { note: 12, after: 1.15 })
  },
  rung: (q) => {
    const n = [0, 0, 2, 4, 5, 7, 9, 11, 12][q.g.state.ladder] ?? 0
    q.p('blup', { note: n, much: 0.6 })
    q.p('kiss', { after: 0.08, much: 0.4 })
  },
  'rung-again': (q) => q.dad('dad-hm', { much: 0.7 }),
  'rung-slips': (q) => {
    q.t('whistle-down', { much: 0.4, stop: 0.4 })
    q.dad('dad-calm', { after: 0.2 })
  },
  honk: (q) => q.p('horn-bulb', { note: q.up(q.row % 4, -5) }),
  'honk-calls': (q) => {
    q.p('horn-bulb', { note: q.up(0, -5) })
    q.p('horn-bulb', { note: q.up(1, -5), after: 0.35 })
  },
  'key-led': (q) => q.p('clink', { much: 0.6 }),
  'key-curls': (q) => {
    q.p('creak', { note: 0, much: 0.6 })
    q.dad('dad-giggle', { after: 0.1, much: 0.7 })
  },
  'dennis-hm': (q) => q.dad('dad-hm'),
  'dennis-proud': (q) => q.dad('dad-proud'),
  'dennis-giggles': (q) =>
    q.dad('dad-giggle', { speed: 1 + Math.min(q.row, 6) * 0.03 }),
  'dennis-calms': (q) => q.dad('dad-calm'),
  'dennis-faints': (q) => {
    q.dad('dad-faint')
    q.p('poff')
  },
  'dennis-stripes': (q) => {
    q.dad('dad-yelp')
    q.p('zap-low', { note: 7, much: 0.5 })
  },
  'dennis-led': (q) => q.dad('dad-hm'),
  'dennis-shakes': (q) => {
    q.p('squelch', { much: 0.6 })
    q.dad('dad-chat', { after: 0.1 })
  },
  // The babies, as themselves
  'baby-coos': (q) => q.kid('chirp'),
  'baby-squeaks': (q) => {
    q.kid('laugh', { speed: 1 + Math.min(q.row, 6) * 0.03 })
  },
  'baby-bounces': (q) => {
    q.t('boing', { note: -5, much: 0.7 })
    q.kid('whee')
  },
  'baby-buzzes': (q) => {
    q.p('zap-low', { note: 4, much: 0.5 })
    q.kid('eek')
  },
  'baby-tumbles': (q) => {
    q.kid('whee')
  },
  'baby-stares': (q) => q.kid('chirp', { much: 0.6 }),
  'baby-eek': (q) => {
    q.kid('eek')
    q.t('scamper', { after: 0.05, much: 0.6 })
  },
  'baby-cackle': (q) => q.kid('laugh'),
  'baby-caught': (q) => {
    q.p('blup', { note: 7, much: 0.6 })
    q.kid('chirp', { after: 0.05 })
  },
  'baby-whee': (q) => q.kid('whee'),
  'baby-escapes': (q) => {
    q.p('lid', { much: 0.6 })
    q.kid('whee', { after: 0.05 })
  },
  'baby-stacks': (q) => {
    q.p('blup', { note: 9, much: 0.5 })
    q.kid('chirp', { after: 0.1, much: 0.6 })
  },
  'baby-taunts': (q) => q.kid('taunt'),
  'baby-lands': (q) =>
    q.p('blup', { note: q.up(q.o.dice.below(4)), much: 0.3 + 0.3 * q.h.much }),
  'baby-bonk': (q) =>
    q.p('hollow', {
      note: q.up(q.o.dice.below(4)),
      much: 0.3 + 0.5 * q.h.much,
    }),
  'baby-dies': (q) => {
    q.kid('ouch')
    q.t('wah', { note: -8, after: 0.35, much: 0.4 })
    q.p('poff', { after: 0.55, much: 0.5 })
  },
  'baby-smash': (q) => {
    q.p(
      some(q, [
        'clatter',
        'plate',
        'glass',
        'pans',
        'toolbox',
        'spill',
        'plate',
      ]),
      { much: 0.35 + 0.5 * q.h.much },
    )
    if (q.h.much > 0.75) q.kid('laugh', { after: 0.3, much: 0.7 })
  },
  // Out of sight, and very much not out of mind.
  'baby-hides': (q) => {
    q.p('scamper', { inside: 0.3 })
    const six = q.o.sixteenth,
      last = q.off.told[q.off.told.length - 1],
      said =
        last && q.o.moment() - last.at < 1.8
          ? null
          : q.off.tell('hide', q.h.at, {
              most: 0.3 + 0.7 * Math.min(1, q.w.awake.length / 6),
              over: true,
              much: 1.1,
            })
    if (said) q.kid('chirp', { after: 34 * six, inside: 0.35 })
  },
  'baby-falls': (q) => {
    const fall = Math.max(0.3, Math.sqrt((2 * q.h.much * 2.5) / 6.5))
    q.t('whistle-down', { stop: fall + 0.12, out: 0.04, much: 0.9 })
  },
  'baby-thud': (q) => {
    q.p('thud', { much: 0.8 + 0.5 * q.h.much, bus: 'toon' })
    q.p('last-tinkle', { after: 0.9, off: true, bus: 'toon' })
  },
  'baby-slips': (q) => {
    q.p('creak', { note: 0, much: 0.8 })
    q.t('whistle-up', { much: 0.4, stop: 0.3 })
    q.p('let-go', { after: 0.3 })
    q.kid('laugh', { after: 0.4 })
  },
  'baby-sucked': (q) => {
    q.p('tube-pop', { note: q.up(q.w.jar % 5), bus: 'toon' })
    q.p('suck', { note: 0, after: 0.15, much: 0.6 })
    q.t('whistle-up', { after: 0.25, much: 0.35, stop: 0.6 })
  },
  'baby-in': (q) => {
    const n = [0, 2, 4, 5, 7, 9, 11, 12, 14, 16, 17, 19][
      Math.min(11, Math.max(0, q.g.state.inJar - 1))
    ]!
    q.p('jar-tonk', { note: n - (n > 12 ? 12 : 0) })
    q.p('ding', { note: n > 13 ? n - 12 : n, much: 0.5, ...soon })
  },
  'baby-in-machine': (q) => {
    const n = q.g.state.inMachine
    q.p('gulp')
    q.p('clank', { note: q.up(n % 6), after: 0.05, much: 0.6 })
    q.kid('chirp', { after: 0.1, inside: 0.4 })
  },
  hatchling: (q) => {
    q.p('let-go', { speed: 1.15 })
    q.p('splat', { after: 0.03, much: 0.7 })
    q.kid('chirp', { after: 0.12 })
  },
  pop: (q) => q.p('let-go', { much: 0.8 }),
  'thief-giggles': (q) => {
    q.p('squeaker-laugh', { inside: 0.55 })
    q.p('clink', { inside: 0.4, after: 0.3 })
  },
  'thief-knocks-back': (q) => {
    for (const [i, at] of [0, 0.16, 0.3].entries())
      q.p('hollow', { note: i === 2 ? 4 : 0, after: 0.25 + at, inside: 0.3 })
  },
  'thief-lured': (q) => {
    q.p('squeaker-eek')
    q.t('scamper', { much: 0.7 })
  },
  'thief-blown': (q) => {
    q.p('timber', { much: 0.4 })
    q.p('squeaker-whee')
  },
  'crevice-dark': (q) => q.p('drop-far', { note: 0, much: 0.6, inside: 0.3 }),
  dust: (q) => {
    q.p('puff', { note: -5, much: 0.6 })
    q.dad('dad-yelp', { after: 0.5, much: 0.5 })
  },
  // All of them, at once
  clutch: (q) => {
    q.o.hush(1.2)
    q.mum('mum-groan')
    q.p('tummy', { after: 0.3 })
    q.p('burst', { after: 1.0 })
    q.t('drumroll', { after: 0.1, much: 0.8, stop: 1 })
  },
  amok: (q) => {
    q.t('crash', { when: 'bar' })
    q.t('gasp')
    q.o.play('babies-all', { note: 0, at: BELLY, much: 0.9 })
    q.off.tell('riot', [1.4, 1, -1.6], { least: 0.5, over: true, when: 'bar' })
  },
  gathered: (q) => {
    q.p('lid')
    ;[0, 4, 7, 12].forEach((n, i) =>
      q.t('ding', { note: n, when: 'beat', steps: i * 2 }),
    )
    q.mum('mum-ahh', { after: 0.6 })
    q.p('babies-all', {
      note: 0,
      inside: 0.7,
      after: 0.8,
      much: 0.6,
      speed: 0.75,
    })
  },
  'hose-on': (q) => {
    q.p('slither')
    q.p('tube-pop', { note: 0, after: 0.3 })
  },
  'lid-shuts': (q) => q.p('lid'),
  'lid-opens': (q) => {
    q.p('lid', { much: 0.7, speed: 1.15 })
    q.p('kiss', { after: 0.05, much: 0.4 })
  },
  'cap-on': (q) => {
    q.p('lid')
    q.p('ratchet', { after: 0.15 })
  },
  'jar-rattles': (q) => {
    q.p('jar-tonk', { note: q.up(q.row % 4), much: 0.6 })
    if (q.w.jar)
      q.p('babies-all', { note: 0, inside: 0.7, much: 0.3, stop: 0.5 })
  },
  'jar-content': (q) => {
    q.p('jar-tonk', { note: 7, much: 0.7 })
    q.p('baby-snore', { inside: 0.5 })
  },
  // Behind the wall
  'tile-solid': (q) => q.p('tile'),
  'tile-taps': (q) => q.p('tile', { much: 0.6 }),
  'tile-open': (q) => q.p('hollow', { note: -12 }),
  'tile-hollow': (q) => {
    q.p('hollow', { note: -12, bus: 'clue', much: 1.1 })
    q.p('drop-far', { note: 0, after: 0.2, much: 0.4 })
    q.o.bow(0.35, 0.7)
  },
  'tile-falls': (q) => {
    q.p('tile')
    q.p('clatter', { after: 0.1 })
    q.p('plate', { after: 0.45 })
    q.t('last-tinkle', { after: 1.1 })
  },
  'fuse-beats': (q) => {
    q.p('lub', { bus: 'foley' })
    q.p('dub', { after: 0.22, bus: 'foley' })
  },
  'fuse-jumps': (q) => {
    q.p('lub', { bus: 'foley', speed: 1.3 })
    q.p('dub', { after: 0.15, bus: 'foley', speed: 1.3 })
    q.t('boing', { note: -8, after: 0.1, much: 0.5 })
  },
  'fuse-in': (q) => {
    q.p('squelch')
    q.p('gulp', { after: 0.15 })
    for (const t of [0.5, 1.1]) {
      q.p('lub', { after: t, bus: 'foley' })
      q.p('dub', { after: t + 0.2, bus: 'foley' })
    }
  },
  // The machine
  'machine-wakes': (q) => {
    q.o.hush(1.3)
    q.p('zap-high')
    q.p('whirr', { after: 0.15 })
    q.p('hiccup', { after: 1.5 })
    q.p('ding', { note: 12, after: 1.9 })
  },
  'machine-snores': (q) => q.p('snore-motor'),
  'machine-tickled': (q) => {
    q.p('hiccup')
    q.p('squeaker-laugh', { speed: 0.5, after: 0.2, much: 0.5 })
  },
  'machine-hiccups': (q) => q.p('hiccup'),
  'machine-dents': (q) => {
    q.p('clank', { note: 0, speed: 0.6 })
    q.p('thud', { much: 0.6 })
  },
  'machine-empty': wrong,
  'machine-dead': (q) => {
    q.p('clunk', { much: 0.6 })
    q.p('tick', { after: 0.25 })
  },
  'machine-full': wrong,
  'machine-spits': (q) => {
    q.p('hiccup')
    q.p('let-go', { after: 0.15 })
    q.t('whistle-up', { after: 0.15, much: 0.5 })
  },
  'machine-purrs': (q) => q.p('snore-motor', { speed: 1.4, much: 0.6 }),
  'machine-takes': (q) => {
    q.p('piston')
    q.p('servo', { after: 0.1 })
  },
  'lever-down': (q) => {
    q.p('clunk')
    q.p('piston', { after: 0.08 })
  },
  'lever-clunks': (q) => {
    q.p('clunk')
    q.t('wah', { note: -10, after: 0.3, much: 0.35 })
  },
  'lever-held': (q) => q.p('creak', { note: -10, much: 0.35 }),
  'lever-wobbles': (q) => q.p('twang', { note: -12, much: 0.6 }),
  'blend-starts': (q) => {
    q.o.hush(0.7)
    q.p('whirr', { much: 1.1 })
    q.p('babies-all', { note: 7, after: 0.2, slide: [5, 0.9] })
    q.dad('dad-faint', { after: 0.6 })
    q.t('timpani', { note: -24, after: 0.75 })
  },
  'blend-done': (q) => {
    q.o.hush(1.7)
    q.p('wind-down')
    q.p('ding', { note: 12, after: 1.75, much: 1.4 })
    q.p('squeaker-laugh', { after: 2.2, inside: 0.6 })
  },
  'jug-sloshes': (q) => {
    q.p('slop', { much: 0.7 })
    q.p(some(q, ['burbler-laugh', 'whistler-chirp', 'squeaker-chirp']), {
      inside: 0.65,
      after: 0.1,
      much: 0.7,
    })
  },
  'jug-stuck': (q) => {
    q.p('jar-tonk', { note: -0, much: 0.6 })
    q.p('creak', { note: -7, much: 0.4 })
  },
  // And back
  'bloom-locked': (q) => {
    q.p('clink')
    q.p('ratchet', { after: 0.06, much: 0.6 })
  },
  'bloom-turning': (q) =>
    q.p('cog', { note: Math.round(q.g.state.unlocked * 12) % 12 }),
  'bloom-opens': (q) => {
    q.p('clunk')
    q.p('ooze', { note: -3, after: 0.1 })
    for (let i = 0; i < 5; i++)
      q.p('ding', { note: Math.min(13, q.up(i)), after: 0.15 + i * 0.09 })
    q.mum('mum-ahh', { after: 0.4 })
  },
  'bloom-sighs': (q) => {
    q.p('exhale', { much: 0.8, bus: 'foley' })
  },
  'bloom-sneezes': (q) => {
    q.p('gasp')
    q.p('raspberry', { after: 0.35, stop: 0.3 })
  },
  'bloom-spits': (q) => {
    q.p('let-go')
    q.p('splat', { much: 0.5, after: 0.04 })
  },
  pouring: (q) => {
    q.p('slop')
    q.p('gurgle', { speed: 0.9 + q.g.state.poured * 0.6, much: 0.8 })
    if (q.row % 3 === 0)
      q.p(
        some(q, [
          'squeaker-whee',
          'burbler-whee',
          'honker-whee',
          'whistler-whee',
          'clacker-laugh',
          'accordion-whee',
        ]),
        { inside: 0.45, much: 0.7 },
      )
  },
  poured: (q) => {
    q.p('gulp')
    q.p('gulp', { after: 0.4, speed: 0.8 })
    q.mum('mum-song', { after: 0.2, much: 0.7, stop: 0.7, out: 0.1 })
  },
  'mother-bloats': (q) => {
    q.o.hush(1.5)
    q.mum('mum-bloat')
    q.dad('dad-hm', { after: 2.6 })
  },
  'mother-burps': (q) => {
    q.o.hush(5.2)
    q.p('poff')
    q.mum('mum-burp', { after: 0.15, much: 1.25, rank: 9 })
    q.o.play('footfall', { at: BELLY, after: 0.2 })
    q.o.play('glass', {
      at: [1.6, 1.8, -1.4],
      after: 2.3,
      off: true,
      much: 1.2,
      bus: 'toon',
    })
    q.o.play('last-tinkle', {
      at: [1.6, 0.4, -1.4],
      after: 4.0,
      off: true,
      much: 1.2,
      bus: 'toon',
    })
    q.mum('mum-giggle', { after: 4.6 })
  },
  party: (q) => {
    q.t('crash', { much: 0.8 })
    q.p('claps', { at: BELLY })
    q.t('timpani', { note: -24 })
    q.dad('dad-proud', { after: 0.3 })
  },
  applause: (q) => {
    q.p('claps')
    q.mum('mum-laugh', { after: 0.4, much: 0.7 })
  },
  organs: (q) => {
    for (const n of [0, 4, 7]) q.p('ooh', { note: n, bus: 'voice', much: 0.5 })
    q.p('slither', { after: 0.4 })
    q.p('squelch', { after: 0.9 })
    q.p('squelch', { after: 1.2 })
  },
  // Supper
  chew: (q) => q.p('chew', { much: 0.9 }),
  'eats-sandwich': (q) => {
    q.p('gulp', { after: 0.9 })
    q.mum('mum-laugh', { after: 1.2 })
  },
  'eats-snack': (q) => {
    q.p('gulp', { after: 0.9 })
    q.mum('mum-song', { after: 1.4 })
  },
  'eats-badge': (q) => {
    q.p('clink')
    q.o.hush(1.1, 0.2)
    q.p('let-go', { after: 0.9 })
    q.t('rimshot', { after: 1.3 })
  },
  'eats-keys': (q) => {
    q.p('spill', { much: 0.6 })
    q.o.hush(1.1, 0.2)
    q.p('let-go', { after: 0.9 })
    q.t('rimshot', { after: 1.3 })
  },
  'eats-small': (q) => {
    q.p('ratchet')
    q.o.hush(1.1, 0.2)
    q.p('let-go', { after: 0.9 })
    q.t('rimshot', { after: 1.3 })
  },
  'snack-made': (q) => {
    q.p('slop')
    q.p('ding', { note: 7, after: 0.3 })
  },
  // Loose ends
  plop: (q) =>
    q.p('blup', {
      note: q.up(q.o.dice.below(3), -7),
      much: 0.4 + 0.6 * q.h.much,
    }),
  patter: (q) => q.p('scamper', { much: 0.4 }),
  clatter: (q) => q.p('clatter', { much: 0.4 + 0.6 * q.h.much }),
  clink: (q) => q.p('clink', { much: 0.5 + 0.5 * q.h.much }),
  'tray-rings': (q) => q.p('clank', { note: q.up(q.row % 5), much: 0.6 }),
}
const TAKES: Record<string, Say> = {
  speculator: (q) => {
    q.p('ratchet', { much: 0.7 })
  },
  stimulator: (q) => {
    q.p('zap-low', { note: q.up(0), much: 0.6 })
    q.p('buzz-pad', { note: 0, much: 0.3, stop: 0.5 })
  },
  tickle: (q) => q.p('tickle-run', { much: 0.7 }),
  encourager: (q) => q.p('encourage', { note: q.up(0, -10), much: 0.5 }),
  grabulator: (q) => q.p('grab'),
  extractoplasm: (q) => {
    q.p('gurgle', { much: 0.6, stop: 0.6 })
    q.p('kiss', { after: 0.2, much: 0.5 })
  },
  resonator: (q) => {
    q.p('reso-breath', { note: 0, much: 0.7 })
  },
  lullaby: (q) => {
    q.p('lullaby-coo')
    q.p('poff', { much: 0.4 })
    ;[0, 4, 7].forEach((n, i) =>
      q.t('chime', { note: n, when: 'eighth', steps: i, much: 0.7 }),
    )
  },
}
for (const [tool, say] of Object.entries(TAKES)) FOLEY['take-' + tool] = say
/** Whatever it is in there, it has noticed. */
function deep(q: Cue, chance: number) {
  if (q.w.tune || !q.o.dice.chance(q.row ? chance * 0.3 : chance)) return
  q.off.tell('deep', [0, 0.95, 1.9], { off: false, much: 0.9 })
}
function found(q: Cue, id: string) {
  q.p('let-go')
  q.p('splat', { after: 0.04, much: 0.5 })
  q.t('whistle-up', { after: 0.05, much: 0.45, stop: 0.4 })
  q.p(id, { after: 0.55, much: 0.8 })
  ;[0, 4, 7].forEach((n, i) =>
    q.t('chime', { note: n + 5, after: 0.6 + i * 0.09 }),
  )
  q.mum('mum-ask', { after: 1.0, much: 0.7 })
}
/** Which of the six a baby is. */
export const kindOf = (id: number | undefined) => BABY_KINDS[(id ?? 0) % 6]!
/** Every name there is a sound for. */
export const CUES: readonly string[] = Object.keys(FOLEY)
void REMIXER
void rung
void MUM
