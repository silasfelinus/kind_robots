// The players: Silas asked for less alien and more like food, squishes and squelches, each one in
// a classical seat, and all of it driven by two people breathing. The real thing is a kit of
// recordings (organic-orchestra/kit.ts) that a page fetches. What is here is who they are, who
// sits in for them while the kit is on its way, and which of the ward's own noises they replace.
import { BODY } from '../organicOrchestra/body'
import { MACHINE } from '../organicOrchestra/machine'
import { TOON } from '../organicOrchestra/toon'
import type { Instead } from '../organicOrchestra/kit'
import type { Kind, Recipe } from '../organicOrchestra/recipe'
import { VOICES } from './voices'

const known = new Map(
  [BODY, MACHINE, TOON, VOICES].flat().map((r) => [r.id, r]),
)
const span = (from: number, to: number, by: number) =>
  Array.from(
    { length: Math.floor((to - from) / by) + 1 },
    (_, i) => from + i * by,
  )
/** A player, how loud, and who sits in. */
const seat = (
  id: string,
  seated: string,
  stand: string,
  level: number,
  notes?: readonly number[],
  kind: Kind = 'organic',
): Recipe => {
  const r = known.get(stand)!
  return {
    id,
    family: 'kitchen',
    kind,
    tags: ['food', ...seated.split(' ')],
    takes: notes ? notes.length : Math.min(6, Math.max(3, r.takes)),
    level,
    make: r.make,
    ...(notes ? { tuned: (t: number) => notes[t % notes.length]! } : {}),
  }
}
export const KITCHEN: readonly Recipe[] = [
  // The pulse
  seat('mum-in', 'breath in', 'inhale', 1),
  seat('mum-sip', 'breath in short', 'inhale', -4),
  seat('mum-out', 'breath out', 'exhale', 3),
  seat('mum-hee', 'breath out short', 'exhale', 3),
  seat('mum-hoo', 'breath out long', 'exhale', 3, span(-12, 0, 4)),
  seat('dad-in', 'breath in', 'inhale', 1),
  seat('dad-sip', 'breath in short', 'inhale', -5),
  seat('dad-out', 'breath out', 'exhale', 2),
  seat('dad-hee', 'breath out short', 'exhale', 3),
  seat('dad-hoo', 'breath out long', 'exhale', 2, span(-5, 7, 4)),
  seat('dad-wheeze', 'breath wheeze', 'exhale', -1, span(7, 19, 4)),
  // Strings and bass
  seat('belly', 'bass rumble', 'grumble', 0, span(-26, -7, 3)),
  seat('belly-long', 'bass rumble long', 'growl-long', -3, span(-24, -12, 4)),
  seat('plop', 'pizzicato drop', 'bloop', 1, span(-3, 26, 4)),
  seat('rim', 'strings wine glass', 'airs', -1, span(-10, 14, 4)),
  // Wind and brass
  seat('parp', 'brass tuba', 'raspberry', 2, span(-24, 2, 4)),
  seat('burp', 'bassoon', 'raspberry', 2),
  // The tune
  seat('pan', 'tune saucepan', 'jar-tonk', 3, span(-2, 24, 3)),
  seat('goblet', 'tune wine glass', 'ding', 0, span(4, 28, 4)),
  // Percussion
  seat('squish', 'percussion wet', 'squelch', 4),
  seat('slap', 'timpani dough', 'thud', 1),
  seat('snap', 'percussion celery', 'tile', 1),
  seat('crunch', 'percussion carrot', 'chew', 0),
  seat('shake', 'percussion rice', 'tick-wet', -3),
  seat('sizzle', 'percussion pan', 'fizz', -4),
  seat('cork', 'percussion', 'let-go', -2),
  seat('drip-real', 'drop', 'drip', -5),
  seat('gurgle-real', 'water', 'gurgle', -1),
  seat('pour-real', 'water', 'trickle', -5),
  seat('lid-real', 'cymbal lid', 'lid', -5),
  seat('clink-real', 'triangle', 'clink', -3),
  seat('smash-real', 'crash', 'crockery', -2),
  seat('blender-real', 'machine', 'grind', -4),
  // The nursery
  seat('kid-note', 'baby', 'squeaker-note', 0, span(0, 24, 3), 'voice'),
  ...(['chirp', 'eek', 'laugh', 'whee', 'ouch', 'yawn'] as const).map((w) =>
    seat('kid-' + w, 'baby', 'squeaker-' + w, -3, undefined, 'voice'),
  ),
  seat('kid-snore', 'baby', 'baby-snore', -7, undefined, 'voice'),
  seat('snore-real', 'snore', 'baby-snore', -5, undefined, 'voice'),
]
const KIDS = {
  squeaker: 1.18,
  burbler: 0.92,
  honker: 0.8,
  clacker: 1.06,
  whistler: 1.32,
  accordion: 0.86,
}
/** What the recordings stand in for, wherever the game asks for it by its old name. */
export const INSTEAD: Instead = {
  splat: 'squelch',
  slop: 'squelch',
  slither: 'squish',
  suck: 'squelch',
  ooze: 'gurgle-real',
  gulp: 'squish',
  gloop: 'squelch',
  bloop: 'plop',
  blup: 'plop',
  drip: 'plop',
  'drop-far': 'plop',
  'tick-wet': 'drip-real',
  burble: 'gurgle-real',
  gurgle: 'gurgle-real',
  tummy: 'gurgle-real',
  'deep-bubble': 'gurgle-real',
  grumble: 'belly',
  'growl-long': 'belly-long',
  trickle: 'pour-real',
  fizz: 'sizzle',
  raspberry: 'parp',
  burst: 'smash-real',
  chew: 'crunch',
  kiss: 'squish',
  'let-go': 'cork',
  'tube-pop': 'cork',
  poff: 'slap',
  thud: 'slap',
  'skin-drum': 'slap',
  timpani: 'slap',
  footfall: 'slap',
  lub: 'slap',
  dub: ['slap', 1.2],
  tuba: 'parp',
  'horn-bulb': 'parp',
  airs: 'rim',
  ooh: 'rim',
  chime: 'goblet',
  ding: 'goblet',
  beep: 'goblet',
  stab: 'pan',
  'jar-tonk': 'pan',
  clink: 'clink-real',
  'last-tinkle': 'clink-real',
  plate: 'smash-real',
  glass: 'smash-real',
  crockery: 'smash-real',
  toolbox: 'smash-real',
  spill: 'smash-real',
  clatter: ['smash-real', 1.1],
  pans: 'lid-real',
  lid: 'lid-real',
  'lid-spin': 'lid-real',
  crash: 'lid-real',
  tile: 'snap',
  timber: 'crunch',
  whirr: 'blender-real',
  inhale: 'mum-in',
  exhale: 'mum-out',
  'mum-burp': ['burp', 0.72],
  'mum-groan': ['mum-ahh', 0.85],
  'mum-ooh': ['mum-ahh', 1.12],
  'mum-coo': 'mum-ahh',
  'mum-song': 'mum-ahh',
  'mum-hmph': ['mum-ahem', 0.9],
  'mum-kiss': 'squish',
  'mum-hello': ['mum-say', 1.08],
  'mum-chat': 'mum-say',
  'mum-ask': ['mum-say', 1.12],
  'dad-chat': 'dad-say',
  'dad-proud': ['dad-say', 1.12],
  'mum-bloat': 'belly-long',
  'dad-calm': 'dad-out',
  'dad-faint': 'dad-hoo',
  'baby-snore': 'kid-snore',
  'snore-motor': 'snore-real',
  ...Object.fromEntries(
    Object.entries(KIDS).flatMap(([kind, fast]) =>
      (['chirp', 'eek', 'laugh', 'whee', 'ouch', 'yawn'] as const)
        .map((w) => [`${kind}-${w}`, [`kid-${w}`, fast] as const])
        .concat([
          [`${kind}-taunt`, ['kid-laugh', fast * 1.1] as const] as never,
        ]),
    ),
  ),
}
