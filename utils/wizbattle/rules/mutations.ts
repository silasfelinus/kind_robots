// What a death can do for you, all of it while you are up: nothing here waits for
// you to lose, and nothing is so mild that you would have to be told. Each
// mutation is one row of plain data: a name, a line for its card, how often it
// stacks, what every rank adds, and what it puts on a gun and a body. What two or
// three of them make together is a row like that too. `buildOf` adds a whole list
// of them up, always in the same order, and holds every number inside its bounds;
// the match only ever reads the sum and has never heard of any of them by name.
// Nothing here outlasts a match.
import { PARTS, PART_IDS } from './parts'
import type { Part, Parts, Rule } from './parts'
import { roll, weighted } from './random'
import type { Dice } from './random'

export type Family =
  'rubber' | 'cinder' | 'spore' | 'bud' | 'body' | 'move' | 'splice' | 'weapon'
export const FAMILIES: Readonly<
  Record<Family, { name: string; color: string }>
> = {
  rubber: { name: 'Rubber Riot', color: '#ff4fa3' },
  cinder: { name: 'Cinder Gland', color: '#ff7a1f' },
  spore: { name: 'Spore Works', color: '#b4f02c' },
  bud: { name: 'Buddy System', color: '#3fe0e6' },
  body: { name: 'Gigantigoo', color: '#b06cff' },
  move: { name: 'Itchy Feet', color: '#5b9dff' },
  splice: { name: 'Loose Splice', color: '#ffd23f' },
  weapon: { name: 'New weapon', color: '#f4f0ff' },
}

export type WeaponId =
  'gel' | 'scatter' | 'glob' | 'rail' | 'boomer' | 'needle' | 'bowl' | 'cart'
export type Weapon = {
  id: WeaponId
  name: string
  /** Shots a second, what each does, metres a second, how many at once and how far apart (radians). */
  rate: number
  damage: number
  speed: number
  pellets: number
  spread: number
  /** Metres across its middle, metres a second it falls each second, and seconds it lasts. */
  size: number
  gravity: number
  life: number
  bounces: number
  pierce: number
  blast: number
  /** What is in every shot of it anyway. */
  gives?: Parts
}
export const WEAPONS: Readonly<Record<WeaponId, Weapon>> = {
  gel: {
    id: 'gel',
    name: 'Gel Blaster',
    rate: 5.5,
    damage: 15,
    speed: 44,
    pellets: 1,
    spread: 0.008,
    size: 0.16,
    gravity: 0,
    life: 1.6,
    bounces: 0,
    pierce: 0,
    blast: 0,
  },
  scatter: {
    id: 'scatter',
    name: 'Scatter Spleen',
    rate: 1.7,
    damage: 9,
    speed: 38,
    pellets: 7,
    spread: 0.085,
    size: 0.1,
    gravity: 2,
    life: 0.55,
    bounces: 0,
    pierce: 0,
    blast: 0,
  },
  glob: {
    id: 'glob',
    name: 'Glob Knuckle',
    rate: 1.7,
    damage: 44,
    speed: 24,
    pellets: 1,
    spread: 0,
    size: 0.5,
    gravity: 11,
    life: 3,
    bounces: 1,
    pierce: 0,
    blast: 3,
  },
  rail: {
    id: 'rail',
    name: 'Zap Antenna',
    rate: 1.35,
    damage: 54,
    speed: 130,
    pellets: 1,
    spread: 0,
    size: 0.14,
    gravity: 0,
    life: 0.7,
    bounces: 0,
    pierce: 2,
    blast: 0,
  },
  boomer: {
    id: 'boomer',
    name: 'Boomer Rib',
    rate: 2.1,
    damage: 32,
    speed: 27,
    pellets: 1,
    spread: 0,
    size: 0.55,
    gravity: 0,
    life: 1.7,
    bounces: 0,
    pierce: 9,
    blast: 0,
    gives: { home: 1 },
  },
  needle: {
    id: 'needle',
    name: 'Needle Gland',
    rate: 13,
    damage: 9.5,
    speed: 54,
    pellets: 1,
    spread: 0.03,
    size: 0.07,
    gravity: 0,
    life: 1,
    bounces: 0,
    pierce: 0,
    blast: 0,
  },
  cart: {
    id: 'cart',
    name: 'Pushcart Minigun',
    rate: 20,
    damage: 13,
    speed: 52,
    pellets: 1,
    spread: 0.032,
    size: 0.11,
    gravity: 0,
    life: 0.95,
    bounces: 0,
    pierce: 0,
    blast: 0,
  },
  bowl: {
    id: 'bowl',
    name: 'Bowling Gland',
    rate: 1,
    damage: 46,
    speed: 20,
    pellets: 1,
    spread: 0,
    size: 1.1,
    gravity: 16,
    life: 4.5,
    bounces: 5,
    pierce: 9,
    blast: 0,
  },
}
/**
 * What makes the pushcart a cow. The gun stands on wheels in front of whoever has
 * it and follows where they aim in its own time; only the gun does, never anybody's
 * view. Radians a second at the most, how fast it gets going (radians a second,
 * every second), the share of a run forward, backward and sideways, how hard it
 * is to get rolling or stopped (metres a second, every second; legs alone do 80),
 * seconds until it fires as fast as it can, seconds to get it out (and for so many
 * more it still points the way it was put away: swapping does not turn it), and how it takes shots from the front:
 * how far round its shield reaches to either side, and how much still gets through.
 */
export const CART = {
  turn: 1.25,
  eager: 3,
  ahead: 0.78,
  back: 0.42,
  side: 0.3,
  push: 13,
  jump: 0.72,
  spin: 0.5,
  out: 0.4,
  stays: 3,
  wide: 1.1,
  through: 0.3,
  reach: 1.45,
  high: 0.8,
  tilt: [-0.4, 0.6],
} as const
/** No shot gets wider than this: it still has to fit down a lane. */
export const BIGGEST = 1.7

/** Everything about a contestant that mutations change and that is not in a shot itself. */
export type Body = {
  damage: number
  rate: number
  speed: number
  size: number
  pellets: number
  pierce: number
  bounces: number
  /** Every so many shots is a fireball, one more often for every one of these; and how much wider everything blows up. */
  hot: number
  blast: number
  trail: number
  leech: number
  grudge: number
  brass: number
  health: number
  plates: number
  regen: number
  pace: number
  scale: number
  jumps: number
  dash: number
  phase: number
  /** How much bigger for each point of damage dealt, how hard they land, and how often a smaller one climbs out of what is left. */
  spurt: number
  flop: number
  dolls: number
  mines: number
  mineBits: number
  turrets: number
  overtime: number
  cubes: number
  traps: number
  buds: number
  nurse: number
  guard: number
  /** What only a combination does: fire under mines, balls out of cubes, fire out of traps and drains, bowling balls that burn, turrets that bounce, a dash back, wider landings, flat enemies, health past full. */
  mineFire: number
  cubeBalls: number
  trapFire: number
  volcano: number
  gutter: number
  turretBounces: number
  dashBack: number
  flopWide: number
  crush: number
  overheal: number
  steer: number
  /** Ways to get about (moves.ts): a jetpack, a leap, a tunnel, a tongue and a step through nothing; and what three combinations do with them: bounces that go off, a bomb bay, a turret that comes up too. */
  jet: number
  leap: number
  burrow: number
  tongue: number
  blink: number
  artillery: number
  bomber: number
  ambush: number
  glow: number
}
export type Stat = keyof Body | Part
export type Build = Body &
  Record<Part, number> & { weapons: WeaponId[]; combos: ComboId[] }
export type Adds = Partial<Record<Stat, number>>
const BODY: Readonly<Body> = {
  damage: 1,
  rate: 1,
  speed: 1,
  size: 1,
  pellets: 0,
  pierce: 0,
  bounces: 0,
  hot: 0,
  blast: 1,
  trail: 0,
  leech: 0,
  grudge: 0,
  brass: 0,
  health: 100,
  plates: 0,
  regen: 0,
  pace: 1,
  scale: 1,
  jumps: 1,
  dash: 1,
  phase: 0,
  spurt: 0,
  flop: 0,
  dolls: 0,
  mines: 0,
  mineBits: 0,
  turrets: 0,
  overtime: 0,
  cubes: 0,
  traps: 0,
  buds: 0,
  nurse: 0,
  guard: 0,
  mineFire: 0,
  cubeBalls: 0,
  trapFire: 0,
  volcano: 0,
  gutter: 0,
  turretBounces: 0,
  dashBack: 0,
  flopWide: 0,
  crush: 0,
  overheal: 0,
  steer: 0,
  jet: 0,
  leap: 0,
  burrow: 0,
  tongue: 0,
  blink: 0,
  artillery: 0,
  bomber: 0,
  ambush: 0,
  glow: 0,
}
const plain = (): Build => ({
  ...BODY,
  ...(Object.fromEntries(PART_IDS.map((id) => [id, 0])) as Record<
    Part,
    number
  >),
  weapons: ['gel'],
  combos: [],
})
/** As small as anybody gets, and as tall: eyes just under the mouth of a drain. */
export const SMALLEST = 0.35,
  TALLEST = 2
/** No stack of anything gets past these, nor past what each part of a shot says of itself. */
const BOUNDS: Partial<Record<Stat, [number, number]>> = {
  damage: [0.4, 3],
  rate: [0.5, 2.8],
  speed: [0.6, 2],
  size: [0.7, 6],
  pellets: [0, 4],
  pierce: [0, 4],
  bounces: [0, 12],
  blast: [1, 2.4],
  hot: [0, 3],
  health: [60, 300],
  plates: [0, 100],
  pace: [0.8, 1.5],
  scale: [SMALLEST, TALLEST],
  jumps: [1, 3],
  dash: [0.3, 1],
  mines: [0, 7],
  turrets: [0, 3],
  cubes: [0, 4],
  traps: [0, 4],
  buds: [0, 3],
  leech: [0, 0.4],
}
/** Every so many shots is a fireball; 0 is never. */
export const fireEvery = (build: Build) => (build.hot ? 4 - build.hot : 0)

/** What can be bolted to a gun or break out of a body. The client knows how each is drawn. */
export type GunLook =
  | 'ball'
  | 'barrel'
  | 'coil'
  | 'eye'
  | 'antenna'
  | 'chamber'
  | 'bulb'
  | 'crystal'
  | 'fringe'
  | 'dropper'
  | 'drain'
  | 'claw'
  | 'propeller'
  | 'vent'
  | 'horn'
  | 'teeth'
  | 'spring'
  | 'dish'
  | 'hive'
  | 'boot'
  | 'gum'
  | 'orbit'
export type BodyLook =
  | 'spikes'
  | 'eyes'
  | 'warts'
  | 'fins'
  | 'hive'
  | 'chimney'
  | 'mouth'
  | 'ringed'
  | 'jelly'
  | 'drips'
export type Looks = {
  gun?: readonly [GunLook, string][]
  body?: readonly [BodyLook, string][]
}

export type Mutation = {
  id: string
  name: string
  family: Family
  /** What its card promises, in one breath. */
  line: string
  most: number
  /** What every rank adds, and what the first one adds on top of that. */
  adds: Adds
  first?: Adds
  looks?: Looks
  /** How likely it is to turn up, beside the others' 1. */
  odds?: number
  /** Never offered to somebody who has one of these. */
  not?: readonly string[]
  /** Offered only once one of these is in. */
  after?: readonly string[]
  weapon?: WeaponId
}
const weapon = (id: string, weaponId: WeaponId, line: string): Mutation => ({
  id,
  name: WEAPONS[weaponId].name,
  family: 'weapon',
  line,
  most: 1,
  odds: 0.75,
  weapon: weaponId,
  adds: {},
})

const PINK = '#ff4fa3',
  EMBER = '#ff8a1f',
  LIME = '#c4ff2e',
  CYAN = '#48ecf2',
  GOLD = '#ffcf3a',
  RED = '#e8283c',
  STEEL = '#8d88a6',
  ICE = '#a9ecff',
  VIOLET = '#c06cff',
  WHITE = '#fbf6e8'
export const MUTATIONS: readonly Mutation[] = [
  {
    id: 'rubber-riot',
    name: 'Rubber Riot',
    family: 'rubber',
    line: 'Your shots are fat superballs. Three more bounces, each one harder.',
    most: 4,
    odds: 1.7,
    adds: { bounces: 3, bounceDamage: 0.16, size: 0.35 },
    looks: { gun: [['ball', PINK]] },
  },
  {
    id: 'multiball',
    name: 'Multiball',
    family: 'rubber',
    line: 'A superball splits in two when it bounces. Then again.',
    most: 3,
    after: ['rubber-riot'],
    odds: 1.5,
    adds: { split: 1, bounces: 1 },
    looks: {
      gun: [
        ['ball', PINK],
        ['chamber', PINK],
      ],
    },
  },
  {
    id: 'hot-potato',
    name: 'Hot Potato',
    family: 'rubber',
    line: 'Every bounce sends it off faster and meaner than it came.',
    most: 2,
    after: ['rubber-riot'],
    adds: { bounceSpeed: 0.3, bounceDamage: 0.15, bounces: 1 },
    looks: { gun: [['spring', GOLD]] },
  },
  {
    id: 'bank-shot',
    name: 'Bank Shot',
    family: 'rubber',
    line: 'After a bounce, your balls turn toward whoever is nearest.',
    most: 2,
    after: ['rubber-riot'],
    adds: { bank: 1 },
    looks: { gun: [['dish', PINK]] },
  },
  {
    id: 'pinata',
    name: 'Piñata',
    family: 'rubber',
    line: 'A ball that is out of bounces bursts into four little ones.',
    most: 2,
    after: ['rubber-riot', 'bowling-gland'],
    odds: 1.3,
    adds: { burst: 4 },
    looks: { gun: [['fringe', PINK]] },
  },

  {
    id: 'cinder-gland',
    name: 'Cinder Gland',
    family: 'cinder',
    line: 'Every third shot is a fireball. Stack it and it is every one.',
    most: 3,
    odds: 1.7,
    adds: { hot: 1, fire: 1 },
    looks: { gun: [['vent', EMBER]] },
  },
  {
    id: 'heartburn',
    name: 'Heartburn',
    family: 'cinder',
    line: 'Everything you blow up blows up much wider, and the floor stays lit.',
    most: 3,
    after: [
      'cinder-gland',
      'glob-knuckle',
      'mine-clutch',
      'gelatinous-cube',
      'bad-weather',
      'plughole',
      'short-fuse',
      'chewing-gum',
    ],
    adds: { blast: 0.42, puddle: 1.6 },
    looks: { gun: [['bulb', EMBER]] },
  },
  {
    id: 'afterburner',
    name: 'Afterburner',
    family: 'cinder',
    line: 'You dash off on an explosion and leave the road burning.',
    most: 2,
    adds: { trail: 1, dash: -0.2 },
  },
  {
    id: 'pop-rocks',
    name: 'Pop Rocks',
    family: 'cinder',
    line: 'Every hit pops. Whoever you splat goes off like a bomb.',
    most: 3,
    odds: 1.3,
    adds: { pop: 1 },
    looks: { gun: [['crystal', CYAN]] },
  },
  {
    id: 'bad-weather',
    name: 'Bad Weather',
    family: 'cinder',
    line: 'Hit somebody and the ceiling drops a burning glob on them.',
    most: 3,
    odds: 1.4,
    adds: { weather: 1 },
    looks: { gun: [['antenna', EMBER]] },
  },
  {
    id: 'short-fuse',
    name: 'Short Fuse',
    family: 'cinder',
    line: 'Whatever you shoot goes off where it ends. All of it.',
    most: 3,
    odds: 1.4,
    adds: { fuse: 1 },
    looks: { gun: [['chamber', RED]] },
  },
  {
    id: 'bad-breath',
    name: 'Bad Breath',
    family: 'cinder',
    line: 'Shots leave a cloud of whatever is in them. Nobody wants to be in it.',
    most: 3,
    odds: 1.2,
    adds: { gas: 1 },
    looks: { gun: [['vent', LIME]], body: [['mouth', LIME]] },
  },

  {
    id: 'spore-turret',
    name: 'Spore Turret',
    family: 'spore',
    line: 'Plant a mushroom that shoots. It fires whatever you fire.',
    most: 3,
    odds: 1.7,
    adds: { turrets: 1 },
  },
  {
    id: 'gelatinous-cube',
    name: 'Gelatinous Cube',
    family: 'spore',
    line: 'Let out a cube that oozes after them. Touch it or shoot it: boom.',
    most: 3,
    odds: 1.7,
    adds: { cubes: 1 },
    first: { cubes: 1 },
  },
  {
    id: 'mouth-trap',
    name: 'Mouth Trap',
    family: 'spore',
    line: 'Stick a mouth on a floor or a wall. It bites whoever goes past.',
    most: 3,
    odds: 1.7,
    adds: { traps: 1 },
    first: { traps: 1 },
  },
  {
    id: 'fruit-flies',
    name: 'Fruit Flies',
    family: 'spore',
    line: 'Shots that miss hatch. What comes out bites, and does not miss.',
    most: 3,
    odds: 1.5,
    adds: { flies: 1 },
    looks: { gun: [['hive', GOLD]], body: [['hive', GOLD]] },
  },
  {
    id: 'baby-teeth',
    name: 'Baby Teeth',
    family: 'spore',
    line: 'Shots that miss grow a little mouth, right where they landed.',
    most: 3,
    odds: 1.2,
    adds: { teeth: 1 },
    looks: { gun: [['teeth', WHITE]], body: [['spikes', WHITE]] },
  },
  {
    id: 'chewing-gum',
    name: 'Chewing Gum',
    family: 'spore',
    line: 'Shots that miss stick there, and go off once somebody comes by.',
    most: 3,
    odds: 1.4,
    adds: { sticky: 1 },
    looks: { gun: [['gum', PINK]], body: [['drips', PINK]] },
  },
  {
    id: 'mine-clutch',
    name: 'Mine Clutch',
    family: 'spore',
    line: 'Lay goo mines. They blink, then they do not.',
    most: 3,
    odds: 1.7,
    adds: { mines: 2 },
    first: { mines: 1 },
  },
  {
    id: 'cluster-clutch',
    name: 'Cluster Clutch',
    family: 'spore',
    line: 'Your mines throw out little mines, all over the place.',
    most: 2,
    after: ['mine-clutch'],
    adds: { mineBits: 4 },
  },
  {
    id: 'overtime',
    name: 'Unpaid Overtime',
    family: 'spore',
    line: 'Turrets and buddies work half as fast again, and turrets are tougher.',
    most: 2,
    after: ['spore-turret', 'buddy-bud'],
    adds: { overtime: 1 },
  },

  {
    id: 'buddy-bud',
    name: 'Buddy Bud',
    family: 'bud',
    line: 'Something hatches out of you. It flies, it shoots, it adores you.',
    most: 3,
    odds: 1.7,
    adds: { buds: 1 },
  },
  {
    id: 'nurse-bud',
    name: 'Nurse Bud',
    family: 'bud',
    line: 'Your buddies patch you up, also in the middle of it.',
    most: 2,
    after: ['buddy-bud'],
    adds: { nurse: 5 },
  },
  {
    id: 'bodyguard',
    name: 'Bodyguard',
    family: 'bud',
    line: 'A buddy eats the next hit for you, then sulks for a bit.',
    most: 2,
    after: ['buddy-bud'],
    adds: { guard: 1 },
  },

  {
    id: 'gigantigoo',
    name: 'Gigantigoo',
    family: 'body',
    line: 'A head taller than everybody. Then two. So is all you shoot.',
    most: 3,
    odds: 1.7,
    not: ['tiny-terror'],
    adds: { scale: 0.34, health: 50, damage: 0.06, pace: -0.03 },
  },
  {
    id: 'tiny-terror',
    name: 'Tiny Terror',
    family: 'body',
    line: 'Knee-high, very fast, and nearly impossible to hit.',
    most: 2,
    odds: 1.7,
    not: ['gigantigoo'],
    adds: { scale: -0.3, health: -18, pace: 0.18, dash: -0.2, size: 0.5 },
  },
  {
    id: 'growth-spurt',
    name: 'Growth Spurt',
    family: 'body',
    line: 'Every hit you land makes you bigger and tougher, all round long.',
    most: 2,
    odds: 1.4,
    adds: { spurt: 0.0045 },
  },
  {
    id: 'nesting-doll',
    name: 'Nesting Doll',
    family: 'body',
    line: 'Go down and you are not out: a smaller you climbs out, once a round.',
    most: 1,
    odds: 1.3,
    adds: { dolls: 1 },
  },
  {
    id: 'belly-flop',
    name: 'Belly Flop',
    family: 'body',
    line: 'A bigger belly. Land on it and the floor goes off. Higher is worse.',
    most: 2,
    odds: 1.3,
    adds: { flop: 1, health: 25 },
  },
  {
    id: 'thick-skin',
    name: 'Thick Skin',
    family: 'body',
    line: 'Plates that soak up a beating and grow back.',
    most: 3,
    adds: { plates: 30 },
  },
  {
    id: 'phase-jelly',
    name: 'Phase Jelly',
    family: 'body',
    line: 'Nothing touches you while you dash, and you dash much more.',
    most: 2,
    adds: { phase: 1, dash: -0.27 },
  },
  {
    id: 'leech-gland',
    name: 'Leech Gland',
    family: 'body',
    line: 'A share of what you deal comes back as health.',
    most: 2,
    adds: { leech: 0.18 },
    looks: { gun: [['teeth', RED]] },
  },

  {
    id: 'rocket-butt',
    name: 'Rocket Butt',
    family: 'move',
    line: 'Hold your jump in the air, and fly. Whoever is under it gets cooked.',
    most: 3,
    odds: 1.7,
    adds: { jet: 1 },
  },
  {
    id: 'frog-legs',
    name: 'Frog Legs',
    family: 'move',
    line: 'Hold jump, let go: a huge leap that bounces off walls, floors and heads.',
    most: 2,
    odds: 1.7,
    adds: { leap: 1, jumps: 1, pace: 0.1 },
  },
  {
    id: 'burrow',
    name: 'Burrow',
    family: 'move',
    line: 'Keep your dash held and dig. Under walls, and up under somebody.',
    most: 2,
    odds: 1.5,
    adds: { burrow: 1 },
  },
  {
    id: 'grapple-tongue',
    name: 'Grapple Tongue',
    family: 'move',
    line: 'Lick a wall and be there. Lick somebody and have them.',
    most: 2,
    odds: 1.6,
    adds: { tongue: 1 },
  },
  {
    id: 'blink',
    name: 'Blink',
    family: 'move',
    line: 'Your dash skips the way there. What you leave behind goes off.',
    most: 3,
    odds: 1.6,
    adds: { blink: 1, dash: -0.08 },
  },

  {
    id: 'big-glob',
    name: 'Big Glob',
    family: 'splice',
    line: 'Shots twice as wide that hit harder. Then three times. Then silly.',
    most: 3,
    odds: 1.7,
    adds: { size: 1.1, damage: 0.16 },
    looks: { gun: [['bulb', LIME]] },
  },
  {
    id: 'snowballer',
    name: 'Snowballer',
    family: 'splice',
    line: 'Shots swell as they fly. From far enough off, it is a boulder.',
    most: 2,
    odds: 1.4,
    adds: { swell: 2.2 },
    looks: { gun: [['crystal', WHITE]] },
  },
  {
    id: 'shrink-spit',
    name: 'Shrink Spit',
    family: 'splice',
    line: 'Whoever you hit is half the size and half the trouble for a while.',
    most: 2,
    odds: 1.4,
    adds: { shrink: 2.4 },
    looks: { gun: [['dropper', VIOLET]] },
  },
  {
    id: 'plughole',
    name: 'Plughole',
    family: 'splice',
    line: 'Now and then a shot opens a drain that pulls them in, then blows.',
    most: 3,
    odds: 1.4,
    adds: { hole: 1 },
    looks: { gun: [['drain', CYAN]] },
  },
  {
    id: 'spare-arm',
    name: 'Spare Arm',
    family: 'splice',
    line: 'It has its own gun, and its own opinions. One more shot at a time.',
    most: 3,
    adds: { pellets: 1, damage: -0.1 },
    looks: { gun: [['barrel', STEEL]] },
  },
  {
    id: 'twitch-gland',
    name: 'Twitch Gland',
    family: 'splice',
    line: 'You cannot stop pulling the trigger. Shoot a third faster.',
    most: 3,
    adds: { rate: 0.33 },
    looks: { gun: [['chamber', GOLD]] },
  },
  {
    id: 'static-sac',
    name: 'Static Sac',
    family: 'splice',
    line: 'Hits jump to somebody else nearby, or bite the same one twice.',
    most: 3,
    adds: { chain: 1 },
    looks: { gun: [['coil', CYAN]] },
  },
  {
    id: 'cold-snot',
    name: 'Cold Snot',
    family: 'splice',
    line: 'Whoever you hit slows down. A few more hits and they freeze solid.',
    most: 2,
    adds: { chill: 1.4 },
    looks: { gun: [['dropper', ICE]] },
  },
  {
    id: 'long-tongue',
    name: 'Long Tongue',
    family: 'splice',
    line: 'Much faster shots that go through the first one to the second.',
    most: 2,
    adds: { pierce: 1, speed: 0.35, damage: 0.08 },
    looks: { gun: [['barrel', RED]] },
  },
  {
    id: 'corkscrew',
    name: 'Corkscrew',
    family: 'splice',
    line: 'Your shots wind their way there. Stepping aside does not help.',
    most: 2,
    adds: { spiral: 1, damage: 0.2, size: 0.4 },
    looks: { gun: [['spring', STEEL]], body: [['ringed', GOLD]] },
  },
  {
    id: 'homesick',
    name: 'Homesick',
    family: 'splice',
    line: 'Every shot turns round and comes home, through everybody.',
    most: 2,
    odds: 1.3,
    adds: { home: 1, damage: -0.12 },
    looks: { gun: [['claw', WHITE]], body: [['fins', WHITE]] },
  },
  {
    id: 'merry-go-round',
    name: 'Merry-Go-Round',
    family: 'splice',
    line: 'Every fourth shot is two. One goes round you, then where you point.',
    most: 3,
    adds: { orbit: 1 },
    looks: { gun: [['orbit', GOLD]], body: [['ringed', PINK]] },
  },
  {
    id: 'family-tree',
    name: 'Family Tree',
    family: 'splice',
    line: 'One shot becomes two in the air. Then four. Then eight.',
    most: 3,
    odds: 1.4,
    adds: { branch: 1 },
    looks: {
      gun: [
        ['barrel', LIME],
        ['barrel', LIME],
      ],
      body: [['warts', LIME]],
    },
  },
  {
    id: 'stage-fright',
    name: 'Stage Fright',
    family: 'splice',
    line: 'Shots stop dead in the air, and leave when somebody shows up.',
    most: 2,
    adds: { hang: 1, damage: -0.12 },
    looks: { gun: [['eye', WHITE]], body: [['eyes', WHITE]] },
  },
  {
    id: 'soap-gland',
    name: 'Soap Gland',
    family: 'splice',
    line: 'Enormous bubbles, in no hurry at all. They hurt far more.',
    most: 2,
    adds: { bubble: 1 },
    looks: { gun: [['bulb', ICE]], body: [['jelly', ICE]] },
  },
  {
    id: 'event-horizon',
    name: 'Event Horizon',
    family: 'splice',
    line: 'Your shots drag everything along: people, mines, their shots.',
    most: 3,
    odds: 1.4,
    adds: { pull: 1 },
    looks: {
      gun: [
        ['drain', VIOLET],
        ['coil', VIOLET],
      ],
      body: [['ringed', VIOLET]],
    },
  },
  {
    id: 'big-boot',
    name: 'Big Boot',
    family: 'splice',
    line: 'Whoever you hit leaves. Backwards, off the floor, and into a wall.',
    most: 3,
    odds: 1.2,
    adds: { knock: 1, damage: 0.12 },
    looks: { gun: [['boot', RED]], body: [['warts', RED]] },
  },
  {
    id: 'elsewhere',
    name: 'Elsewhere',
    family: 'splice',
    line: 'Whoever you hit is suddenly somewhere else, and has no idea where.',
    most: 2,
    adds: { warp: 1, damage: 0.15 },
    looks: { gun: [['dish', VIOLET]], body: [['fins', VIOLET]] },
  },
  {
    id: 'pocket-sand',
    name: 'Pocket Sand',
    family: 'splice',
    line: 'Goo in their eyes. They shoot at where you might have been.',
    most: 2,
    adds: { blind: 1 },
    looks: { gun: [['horn', GOLD]], body: [['eyes', GOLD]] },
  },
  {
    id: 'acid-reflux',
    name: 'Acid Reflux',
    family: 'splice',
    line: 'It eats plates, it keeps on eating, and everything else hurts more.',
    most: 3,
    odds: 1.2,
    adds: { acid: 1 },
    looks: { gun: [['chamber', LIME]], body: [['drips', LIME]] },
  },
  {
    id: 'slime-mould',
    name: 'Slime Mould',
    family: 'splice',
    line: 'Whoever you hit wades. So does whoever steps in what is left.',
    most: 3,
    odds: 1.2,
    adds: { slime: 1 },
    looks: { gun: [['gum', LIME]], body: [['jelly', LIME]] },
  },
  {
    id: 'jelly-floor',
    name: 'Jelly Floor',
    family: 'splice',
    line: 'Shots that miss set into jelly. Climb it, stand on it, heal on it.',
    most: 3,
    odds: 1.3,
    adds: { slabs: 1 },
    looks: { gun: [['propeller', PINK]], body: [['jelly', PINK]] },
  },
  {
    id: 'nosy-goo',
    name: 'Nosy Goo',
    family: 'splice',
    line: 'Your shots lean toward people.',
    most: 3,
    adds: { homing: 1 },
    looks: { gun: [['eye', LIME]] },
  },
  {
    id: 'grudge',
    name: 'Grudge',
    family: 'splice',
    line: 'Whoever got you last shows over the walls, and gets it much worse.',
    most: 2,
    adds: { grudge: 0.5 },
    looks: { gun: [['eye', RED]] },
  },

  weapon(
    'scatter-spleen',
    'scatter',
    'Seven shots at once. Get close, say hello.',
  ),
  weapon('glob-knuckle', 'glob', 'Lobs a fat one over walls. It goes off.'),
  weapon('zap-antenna', 'rail', 'Slow, exact, and goes through three people.'),
  weapon(
    'boomer-rib',
    'boomer',
    'Throw a rib. It comes back, through everybody.',
  ),
  weapon(
    'bowling-gland',
    'bowl',
    'Rolls one enormous ball down the lane. It keeps going.',
  ),
  weapon(
    'pushcart',
    'cart',
    'Twenty shots a second, on wheels. It steers like a cow.',
  ),
  weapon(
    'needle-gland',
    'needle',
    'Thirteen needles a second, none of them sterile.',
  ),
]
/** What is left when there is nothing left: it does nothing at all, very beautifully. */
export const GLOW_UP: Mutation = {
  id: 'glow-up',
  name: 'Glow Up',
  family: 'splice',
  line: 'You have everything. Have a sparkle.',
  most: 999,
  adds: { glow: 1 },
}
const BY_ID = new Map([...MUTATIONS, GLOW_UP].map((m) => [m.id, m]))
export function mutationOf(id: string): Mutation {
  const found = BY_ID.get(id)
  if (!found) throw Error('No such mutation: ' + id)
  return found
}

/** What two or three of them make together, beyond the sum: named out loud the first time somebody has them all. */
export type Combo = {
  id: string
  name: string
  needs: readonly (string | readonly string[])[]
  line: string
  adds: Adds
}
export const COMBOS = [
  {
    id: 'molten-superballs',
    name: 'Molten Superballs',
    needs: ['rubber-riot', 'cinder-gland'],
    line: 'Fireballs go off at every bounce.',
    adds: { molten: 1 },
  },
  {
    id: 'cluster-headache',
    name: 'Cluster Headache',
    needs: ['multiball', 'cinder-gland'],
    line: 'What splits off a fireball is on fire too.',
    adds: { cluster: 1 },
  },
  {
    id: 'pinball-garden',
    name: 'Pinball Garden',
    needs: ['spore-turret', 'rubber-riot'],
    line: 'Your turrets fire superballs with two bounces more.',
    adds: { turretBounces: 2 },
  },
  {
    id: 'hot-feet',
    name: 'Hot Feet',
    needs: ['mine-clutch', 'cinder-gland'],
    line: 'Mines leave the floor on fire.',
    adds: { mineFire: 1 },
  },
  {
    id: 'bouncy-castle',
    name: 'Bouncy Castle',
    needs: ['gelatinous-cube', 'rubber-riot'],
    line: 'Your cubes go off into ten superballs.',
    adds: { cubeBalls: 10 },
  },
  {
    id: 'dragon-breath',
    name: 'Dragon Breath',
    needs: ['mouth-trap', 'cinder-gland'],
    line: 'Your traps breathe fire when they bite.',
    adds: { trapFire: 1 },
  },
  {
    id: 'tesla-choir',
    name: 'Tesla Choir',
    needs: ['buddy-bud', 'static-sac'],
    line: "Your buddies' shots jump twice as far.",
    adds: { far: 1 },
  },
  {
    id: 'slush-fund',
    name: 'Slush Fund',
    needs: ['cold-snot', 'static-sac'],
    line: 'The jump freezes whoever it lands on.',
    adds: { freeze: 1 },
  },
  {
    id: 'flea-circus',
    name: 'Flea Circus',
    needs: ['tiny-terror', 'phase-jelly'],
    line: 'An elimination gives you your dash back.',
    adds: { dashBack: 1 },
  },
  {
    id: 'brass-section',
    name: 'Brass Section',
    needs: ['spare-arm', 'twitch-gland'],
    line: 'Hold the trigger and it speeds up.',
    adds: { brass: 0.45 },
  },
  {
    id: 'wrecking-ball',
    name: 'Wrecking Ball',
    needs: ['rubber-riot', 'snowballer'],
    line: 'Every bounce makes the ball a third bigger.',
    adds: { snowball: 0.33 },
  },
  {
    id: 'ball-pit',
    name: 'Ball Pit',
    needs: ['big-glob', 'multiball'],
    line: 'They split in three, all as big as the first.',
    adds: { pit: 1 },
  },
  {
    id: 'fireworks',
    name: 'Fireworks',
    needs: ['pinata', 'cinder-gland'],
    line: 'The little ones go off too.',
    adds: { fireworks: 1 },
  },
  {
    id: 'kaiju-landing',
    name: 'Kaiju Landing',
    needs: ['gigantigoo', 'belly-flop'],
    line: 'You land twice as wide.',
    adds: { flopWide: 1 },
  },
  {
    id: 'fee-fi-fo',
    name: 'Fee Fi Fo',
    needs: ['gigantigoo', 'shrink-spit'],
    line: 'Tread on somebody small and that is that.',
    adds: { crush: 1 },
  },
  {
    id: 'all-you-can-eat',
    name: 'All You Can Eat',
    needs: ['growth-spurt', 'leech-gland'],
    line: 'You heal well past full.',
    adds: { overheal: 0.6 },
  },
  {
    id: 'matryoshka',
    name: 'Matryoshka',
    needs: ['nesting-doll', 'tiny-terror'],
    line: 'There is one more of you inside.',
    adds: { dolls: 1 },
  },
  {
    id: 'gutter-fire',
    name: 'Gutter Fire',
    needs: ['bowling-gland', 'cinder-gland'],
    line: 'Your bowling balls burn, and so does the lane.',
    adds: { gutter: 2.2 },
  },
  {
    id: 'thunderhead',
    name: 'Thunderhead',
    needs: ['bad-weather', 'static-sac'],
    line: 'What falls from the ceiling throws lightning.',
    adds: { thunder: 1 },
  },
  {
    id: 'volcano',
    name: 'Volcano',
    needs: ['plughole', 'cinder-gland'],
    line: 'Your drains blow up twice as hard, on fire.',
    adds: { volcano: 1 },
  },
  {
    id: 'pinball-wizard',
    name: 'The Pinball Wizard',
    needs: ['rubber-riot', 'snowballer', 'short-fuse'],
    line: 'Three more bounces, and the last one takes the room.',
    adds: { bounces: 3, fuse: 1 },
  },
  {
    id: 'pollinator',
    name: 'The Pollinator',
    needs: ['nosy-goo', 'family-tree', 'fruit-flies'],
    line: 'What hatches lives twice as long, and there is more of it.',
    adds: { flyLife: 1, flies: 1 },
  },
  {
    id: 'space-janitor',
    name: 'The Space Janitor',
    needs: ['event-horizon', 'homesick', 'big-boot'],
    line: 'It sweeps the whole lane, and brings you what it found.',
    adds: { pull: 1, home: 1 },
  },
  {
    id: 'terraformer',
    name: 'The Terraformer',
    needs: [
      'slime-mould',
      'jelly-floor',
      ['big-glob', 'snowballer', 'soap-gland'],
    ],
    line: 'Your jelly spreads half as wide again, and holds on to them.',
    adds: { slabWide: 0.6, slabs: 1 },
  },
  {
    id: 'trampoline',
    name: 'Trampoline',
    needs: ['jelly-floor', 'rubber-riot'],
    line: 'Your jelly throws you into the air. Only you.',
    adds: { slabSpring: 1 },
  },
  {
    id: 'minefield',
    name: 'Bubble Wrap',
    needs: ['chewing-gum', 'soap-gland'],
    line: 'Gum the size of a car, and more of it.',
    adds: { sticky: 1 },
  },
  {
    id: 'swamp-gas',
    name: 'Swamp Gas',
    needs: ['bad-breath', 'slime-mould'],
    line: 'Clouds that nobody walks out of.',
    adds: { gas: 1 },
  },
  {
    id: 'lost-luggage',
    name: 'Lost Luggage',
    needs: ['big-boot', 'elsewhere'],
    line: 'They arrive still flying.',
    adds: { knock: 1, warp: 1 },
  },
  {
    id: 'solar-system',
    name: 'Solar System',
    needs: ['merry-go-round', 'event-horizon'],
    line: 'What circles you pulls everybody in, and then it hits them.',
    adds: { orbit: 1 },
  },
  {
    id: 'eviction',
    name: 'Eviction Notice',
    needs: ['stage-fright', 'family-tree'],
    line: 'They wait in the air as a crowd.',
    adds: { hang: 1 },
  },
  {
    id: 'stampede',
    name: 'Stampede',
    needs: ['pushcart', ['twitch-gland', 'afterburner']],
    line: 'The cart turns and rolls half as fast again. Still a cow.',
    adds: { steer: 0.5 },
  },
  {
    id: 'living-artillery',
    name: 'Living Artillery',
    needs: ['frog-legs', 'belly-flop'],
    line: 'Everything you bounce off goes off. You are the shell.',
    adds: { artillery: 1 },
  },
  {
    id: 'aerial-bomber',
    name: 'Aerial Bomber',
    needs: ['rocket-butt', 'mine-clutch'],
    line: 'You drop bombs for as long as you fly.',
    adds: { bomber: 1 },
  },
  {
    id: 'ambush-engineer',
    name: 'Ambush Engineer',
    needs: ['burrow', 'spore-turret'],
    line: 'A turret comes up with you, wherever you do.',
    adds: { ambush: 1 },
  },
] satisfies readonly Combo[]
export type ComboId = (typeof COMBOS)[number]['id']
export const comboOf = (id: ComboId): Combo & { id: ComboId } =>
  COMBOS.find((c) => c.id === id)!
/** Whether somebody has all that a combination wants; where it names several, one of those will do. */
export const makes = (combo: Combo, has: (id: string) => boolean) =>
  combo.needs.every((need) =>
    typeof need === 'string' ? has(need) : need.some(has),
  )
/** Every mutation that a combination can be made of. */
export const partsOfCombo = (combo: Combo): readonly string[] =>
  combo.needs.flat()

export function ranksOf(taken: readonly string[]): Map<string, number> {
  const ranks = new Map<string, number>()
  for (const id of taken) ranks.set(id, (ranks.get(id) ?? 0) + 1)
  return ranks
}
/** The whole of somebody, from what they have grown. The order they came in never matters, except for weapons. */
export function buildOf(taken: readonly string[]): Build {
  const build = plain(),
    ranks = ranksOf(taken)
  const add = (adds: Adds | undefined, times = 1) => {
    for (const stat in adds) build[stat as Stat] += adds[stat as Stat]! * times
  }
  for (const id of taken) {
    const { weapon } = mutationOf(id)
    if (weapon && !build.weapons.includes(weapon)) build.weapons.push(weapon)
  }
  for (const m of [...MUTATIONS, GLOW_UP]) {
    const rank = Math.min(m.most, ranks.get(m.id) ?? 0)
    if (rank) {
      add(m.adds, rank)
      add(m.first)
    }
  }
  for (const combo of COMBOS)
    if (makes(combo, (id) => ranks.has(id))) {
      build.combos.push(combo.id)
      add(combo.adds)
    }
  for (const [stat, [low, high]] of Object.entries(BOUNDS) as [
    Stat,
    [number, number],
  ][])
    build[stat] =
      Math.round(Math.max(low, Math.min(high, build[stat])) * 1000) / 1000
  for (const id of PART_IDS)
    build[id] =
      Math.round(
        Math.max(0, Math.min((PARTS[id] as Rule).most, build[id])) * 1000,
      ) / 1000
  return build
}
/** Whether this can still be grown by somebody who has these. */
export function eligible(m: Mutation, ranks: ReadonlyMap<string, number>) {
  return (
    (ranks.get(m.id) ?? 0) < m.most &&
    !m.not?.some((id) => ranks.has(id)) &&
    (!m.after || m.after.some((id) => ranks.has(id)))
  )
}
export const OFFERED = 3
/** Three different ones, from three families wherever there are that many, and one weapon at most. */
export function offerFor(taken: readonly string[], d: Dice): string[] {
  const ranks = ranksOf(taken),
    offer: Mutation[] = []
  while (offer.length < OFFERED) {
    const left = MUTATIONS.filter(
        (m) => eligible(m, ranks) && !offer.includes(m),
      ),
      fresh = left.filter((m) => !offer.some((o) => o.family === m.family))
    const next = weighted(
      d,
      fresh.length ? fresh : left.filter((m) => m.family !== 'weapon'),
      (m) => m.odds ?? 1,
    )
    if (!next) break
    offer.push(next)
  }
  // Which one is in the middle says nothing about which one is good.
  for (let i = offer.length - 1; i > 0; i--) {
    const j = Math.floor(roll(d) * (i + 1))
    ;[offer[i], offer[j]] = [offer[j]!, offer[i]!]
  }
  const ids = offer.map((m) => m.id)
  if (!ids.length) ids.push(GLOW_UP.id)
  return ids
}
/** Which mutations give somebody something to plant with the one button for that. */
export const PLANTABLE: Readonly<
  Record<string, 'turret' | 'cube' | 'mine' | 'trap'>
> = {
  'spore-turret': 'turret',
  'gelatinous-cube': 'cube',
  'mine-clutch': 'mine',
  'mouth-trap': 'trap',
}
