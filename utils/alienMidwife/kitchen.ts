// The players: thirty-two sounds that Silas chose by ear (Kind Robots, the squish workshop). In
// each one the breath, the drip or the squelch is itself the note, with no instrument under it.
// The real thing is a kit of recordings (organic-orchestra/kit.ts) that a page fetches. What is
// here is who they are, how far they reach, who sits in for them if the kit never comes, and
// which of the ward's own noises they replace.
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
/** Everybody Silas kept: what it is made of, who sits in, how loud, and from which note to which it sounds best. */
const BAND = {
  // Bass
  'breath-bass': ['bass breath', 'grumble', 0, -24, -5],
  'snore-bass': ['bass snore', 'grumble', -2, -24, -6],
  'long-exhale': ['bass breath', 'grumble', -1, -24, 3],
  'gulp-pizz': ['bass plucked gulp', 'bloop', 0, -24, -5],
  'jug-tuba': ['bass brass jug', 'grumble', -4, -24, 3],
  'tummy-contrabass': ['bass bassoon tummy', 'grumble', -2, -24, 3],
  'low-fart-tuba': ['bass brass wind', 'tuba', 0, -14, 0],
  // Brass
  'sigh-horn': ['brass breath sigh', 'ooh', 0, -16, 3],
  'burp-trombone': ['brass burp', 'dad-hum', 0, -12, 14],
  'lip-trumpet': ['brass lips', 'tuba', -1, -24, -8],
  'squeak-fart': ['brass wind trumpet', 'dad-hum', -2, -12, 12],
  // Strings
  'dog-cello': ['strings cat snore', 'airs', 0, -13, 11],
  'straw-viola': ['strings straw', 'airs', -1, -4, 14],
  'wheeze-violin': ['strings breath wheeze', 'airs', -1, 0, 17],
  'squeak-violin': ['strings squeak', 'airs', -2, 4, 24],
  'kiss-pizz': ['strings plucked kiss', 'bloop', 0, -3, 14],
  // Winds
  'nose-flute': ['wind nose', 'airs', 0, -10, 12],
  'soup-clarinet': ['wind slurp', 'bloop', 0, -20, 0],
  'bottle-flute': ['wind bottle', 'airs', 0, -12, 6],
  'gurgle-bassoon': ['wind gurgle', 'dad-hum', 0, -13, 8],
  'drip-soprano': ['wind drips', 'bloop', -2, 0, 24],
  // Keys, and things that are hit
  'squelch-piano': ['keys squelch', 'jar-tonk', 1, 0, 19],
  'gulp-piano': ['keys gulp', 'jar-tonk', 0, 6, 22],
  'slime-piano': ['keys slime', 'jar-tonk', 0, 7, 24],
  'plop-marimba': ['keys plop', 'jar-tonk', 0, -14, 7],
  'bubble-celesta': ['keys bubble', 'ding', -1, 0, 20],
  'jar-kalimba': ['keys cork', 'jar-tonk', 0, 0, 20],
  'lip-xylophone': ['keys lips', 'jar-tonk', 0, -10, 10],
  'tongue-block': ['keys tongue', 'jar-tonk', 0, -2, 14],
  'bloop-timpani': ['timpani bloop', 'skin-drum', -1, -20, 0],
  'drip-triangle': ['triangle drip', 'ding', -4, 12, 30],
  'tap-triangle': ['triangle tap', 'ding', -4, 12, 30],
} as const satisfies Record<
  string,
  readonly [string, string, number, number, number]
>
export type Player = keyof typeof BAND
/** The lowest and the highest note of each. */
export const REACH = Object.fromEntries(
  Object.entries(BAND).map(([id, [, , , low, high]]) => [
    id,
    [low, high] as const,
  ]),
) as unknown as Record<Player, readonly [number, number]>
export const KITCHEN: readonly Recipe[] = [
  ...Object.entries(BAND).map(([id, [seated, stand, level, low, high]]) =>
    seat(id, seated, stand, level, span(low, high, 4)),
  ),
  // Two people breathing, with nothing done to it
  seat('mum-in', 'breath in', 'inhale', 0),
  seat('mum-sip', 'breath in short', 'inhale', -4),
  seat('mum-out', 'breath out', 'exhale', 0),
  seat('mum-hee', 'breath out short', 'exhale', 1),
  seat('dad-in', 'breath in', 'inhale', 0),
  seat('dad-sip', 'breath in short', 'inhale', -4),
  seat('dad-out', 'breath out', 'exhale', 0),
  seat('dad-hee', 'breath out short', 'exhale', 1),
  // What the ward itself does
  seat('squish', 'percussion wet', 'squelch', 4),
  seat('slap', 'timpani dough', 'thud', 1),
  seat('snap', 'percussion celery', 'tile', 1),
  seat('crunch', 'percussion carrot', 'chew', 0),
  seat('cork', 'percussion', 'let-go', -2),
  seat('gurgle-real', 'water', 'gurgle', -1),
  seat('pour-real', 'water', 'trickle', -5),
  seat('lid-real', 'cymbal lid', 'lid', -5),
  seat('clink-real', 'triangle', 'clink', -3),
  seat('smash-real', 'crash', 'crockery', -2),
  seat('blender-real', 'machine', 'grind', -4),
  // The nursery
  seat('burp', 'voice', 'raspberry', 2),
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
  // Wet
  splat: 'squelch',
  slop: 'squelch',
  slither: 'squish',
  suck: 'squelch',
  ooze: 'gurgle-real',
  gulp: 'gulp-pizz',
  gloop: 'squelch',
  bloop: 'gulp-pizz',
  blup: 'plop-marimba',
  drip: 'drip-triangle',
  'drop-far': 'drip-triangle',
  'tick-wet': 'drip-triangle',
  burble: 'gurgle-real',
  gurgle: 'gurgle-real',
  tummy: 'tummy-contrabass',
  'deep-bubble': 'gurgle-real',
  grumble: 'snore-bass',
  'growl-long': 'snore-bass',
  trickle: 'pour-real',
  fizz: 'pour-real',
  raspberry: 'lip-trumpet',
  burst: 'smash-real',
  chew: 'crunch',
  kiss: 'squish',
  'let-go': 'cork',
  'tube-pop': 'cork',
  skronk: ['burp', 1.3],
  vacuum: 'soup-clarinet',
  puff: 'breath-bass',
  'tickle-run': 'drip-soprano',
  hiccup: ['burp', 1.5],
  servo: 'gurgle-real',
  piston: 'cork',
  grab: 'squelch',
  scamper: 'drip-soprano',
  stars: 'drip-soprano',
  // Knocks and rings
  'far-crash': ['smash-real', 0.8],
  clunk: ['slap', 0.8],
  'door-slide': 'gurgle-real',
  poff: 'slap',
  thud: 'slap',
  'skin-drum': 'bloop-timpani',
  timpani: 'bloop-timpani',
  footfall: 'slap',
  lub: 'slap',
  dub: ['slap', 1.2],
  tuba: 'low-fart-tuba',
  'horn-bulb': 'squeak-fart',
  airs: 'nose-flute',
  ooh: 'sigh-horn',
  chime: 'bubble-celesta',
  ding: 'bubble-celesta',
  beep: 'bubble-celesta',
  stab: 'squelch-piano',
  'jar-tonk': 'jar-kalimba',
  hollow: 'tongue-block',
  cog: 'jar-kalimba',
  clank: 'tongue-block',
  bonk: 'lip-xylophone',
  boing: 'gulp-pizz',
  twang: 'gulp-pizz',
  encourage: 'gulp-pizz',
  tiptoe: 'gulp-pizz',
  creak: 'dog-cello',
  wah: 'burp-trombone',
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
  gong: ['lid-real', 0.6],
  tile: 'snap',
  timber: 'crunch',
  ratchet: 'crunch',
  whirr: 'blender-real',
  'wind-down': ['blender-real', 0.7],
  // The instrument that was a tool all along, and whoever hums along
  reso: 'nose-flute',
  'reso-breath': 'bottle-flute',
  'dad-rib': 'lip-xylophone',
  'dad-hum': 'burp-trombone',
  'mum-hum': 'sigh-horn',
  'dad-inflate': 'squeak-violin',
  'zap-low': 'lip-trumpet',
  'zap-mid': 'squeak-fart',
  'zap-high': 'squeak-fart',
  'buzz-pad': 'lip-trumpet',
  inhale: 'mum-in',
  exhale: 'mum-out',
  gasp: 'mum-gasp',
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
  'mum-bloat': 'jug-tuba',
  'dad-calm': 'dad-out',
  'dad-faint': 'dad-out',
  'baby-snore': 'kid-snore',
  'snore-motor': 'snore-real',
  'babies-all': 'kid-laugh',
  'lullaby-coo': 'kid-chirp',
  'squeaker-note': 'squeak-fart',
  'burbler-note': 'bubble-celesta',
  'honker-note': 'lip-trumpet',
  'clacker-note': 'lip-xylophone',
  'whistler-note': 'nose-flute',
  'accordion-note': 'wheeze-violin',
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
