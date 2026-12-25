// One match of WizBattle, start to finish: rounds until somebody has won enough of
// them. A round goes on until one is left standing. Whoever wins it grows nothing;
// everybody else must take one of three mutations before the next one starts. Sixty fixed steps a second, no clock, no
// screen and no dice but its own, so a page, a test or the room service can run
// the same match from the same seed and inputs and get the same end. Everything
// that matters is in `state`, which is plain data: it can be saved, sent and
// taken up again in the middle of a jump. Nobody hands in a hit or a score.
import { CEILING, DRAIN, STEP, WALL, arenaOf } from './arena'
import type { Arena, Vec3 } from './arena'
import { think, newBrain } from './bots'
import type { Brain } from './bots'
import {
  DT,
  HZ,
  clamp,
  length,
  minus,
  partOf,
  plus,
  secs,
  times,
  unit,
} from './maths'
import {
  LEAP,
  blink,
  burn,
  crouch,
  dig,
  dive,
  exhaust,
  headFirst,
  kickOff,
  lick,
  rebound,
  reel,
  rest,
  runEchoes,
  spring,
  unearth,
  BURROW,
} from './moves'
import type { Echo } from './moves'
import {
  BIGGEST,
  CART,
  SMALLEST,
  TALLEST,
  WEAPONS,
  buildOf,
  fireEvery,
  mutationOf,
  offerFor,
} from './mutations'
import type { Build, ComboId, WeaponId } from './mutations'
import { AT, PARTS, partsFor } from './parts'
import type { By, How, Parts } from './parts'
import { between, dice, roll } from './random'
import type { Dice } from './random'

export { DT, HZ, partOf }

export const WIZ_VERSION = 7
/** Rounds that win a match; 0 goes on until somebody leaves. */
export const TARGETS = [5, 10, 20, 0] as const
export type Target = (typeof TARGETS)[number]
export const SKILLS = ['easy', 'normal', 'hard'] as const
export type Skill = (typeof SKILLS)[number]
export const MOST_FIGHTERS = 8
/**
 * Everything that is counted, so that no pile of mutations can bury a headset, a
 * line or the room service. What does not fit is never simply lost: a shot that
 * may not split any further keeps the strength of what would have split off, few
 * little ones are as strong as the many they stand for, and what goes off over
 * and above so many in one step goes off in the next.
 */
export const LIMITS = {
  shots: 200,
  each: 34,
  gens: 4,
  booms: 7,
  late: 60,
  puddles: 28,
  turrets: 12,
  holes: 6,
  cubes: 12,
  traps: 16,
  slabs: 18,
  echoes: 12,
} as const
/** No blast reaches further than this, whatever went off. */
export const WIDEST = 6.5

export const BODY = { radius: 0.42, height: 1.75, eyes: 1.6 } as const
export const PACE = {
  run: 8.6,
  ground: 80,
  air: 28,
  jump: 7.4,
  second: 6.8,
  gravity: 20,
  spring: 13.6,
  dash: 25,
  dashFor: 0.16,
  dashEvery: 2.2,
  /** Metres of real steps in a headset that count at once, and how many more a second: a lunge does, and legs that nobody has do not. */
  lunge: 0.9,
  walk: 3,
} as const
/** Seconds between one left standing and the next round at the earliest, of standing ready before it, and of grace after that. */
export const ROUND = { rest: 2.4, ready: 1.6, safe: 0.6 } as const
/** Nobody waits a round out: after this many seconds the drains back up, and it hurts more every second. */
export const FLOOD = { after: 50, hurts: 2, more: 1.2 } as const
const MINE = {
  every: 1.1,
  arm: 0.6,
  reach: 2,
  fuse: 0.24,
  blast: 3,
  damage: 65,
} as const
const TURRET = {
  every: 4,
  health: 50,
  lasts: 18,
  reach: 18,
  rate: 2.8,
  damage: 7,
  notices: 0.45,
} as const
/** A cube of jelly: seconds between two, metres a second it slides, how wide and how low it is, how long it keeps, and what comes of it. */
export const CUBE = {
  every: 3.6,
  arm: 0.5,
  pace: 2.5,
  wide: 1.2,
  tall: 1,
  lasts: 24,
  fuse: 0.16,
  blast: 3.6,
  damage: 80,
} as const
/** A mouth on a floor or a wall: how near a wall has to be to take one, how far its line reaches, how wide a floor one gapes, seconds it chews before it bites again, and how hard it throws. */
export const TRAP = {
  every: 1.6,
  arm: 0.6,
  near: 3.2,
  line: 8,
  gape: 1.15,
  chews: 3,
  health: 40,
  damage: 40,
  up: 12.5,
  across: 13,
} as const
/** Between any two things that one held button plants. */
const PLANTS = 0.35
const BUD = { rate: 1.5, damage: 6, reach: 16 } as const
/** Somebody shrunk is this much of themselves, and deals, runs and takes this much of what they did. */
const SHRUNK = { size: 0.5, damage: 0.55, pace: 0.85, takes: 1.35 } as const
/** So many cold hits, less one for each rank, and somebody is a block of ice for so long, takes more, and cannot be again for a while. */
const ICE = { hits: 6, lasts: 1, takes: 1.6, again: 3.5 } as const
/** Sizes a second that somebody grows or shrinks. */
const GROWS = 1.8
/** Whoever is twice as big as somebody, and big for a contestant, treads on them. */
const TREAD = { ratio: 2, from: 1.25, damage: 34, every: 0.7 } as const
const FLOP = { from: 6, every: 0.45 } as const
/** Somebody in slime runs and jumps this much of what they did, and somebody in jelly comes up this fast. */
const WADE = { pace: 0.6, jump: 0.72 } as const,
  RISES = 5
const DOLL = { size: 0.62, health: 0.36, safe: 0.9 } as const
/** A drain hanging in the air: seconds between two of them, seconds it pulls, how far off, metres a second at its middle, and then. */
export const HOLE = {
  every: [6, 4.5, 3],
  lasts: 1.5,
  reach: 7,
  pull: 6.4,
  blast: 3.2,
  damage: 40,
} as const
const JAR = { heals: 35, every: 14, reach: 1 } as const

/** What somebody asks for in one step. Directions are the arena's; `muzzle` is from their feet. */
export type Input = {
  move: [number, number]
  yaw: number
  pitch: number
  aim: Vec3
  muzzle: Vec3
  fire: boolean
  jump: boolean
  dash: boolean
  deploy: boolean
  tongue: boolean
  weapon: WeaponId | null
  /** Which of the three offered mutations, once they are out. */
  pick: number | null
  /** Metres that somebody in a headset really walked. */
  nudge: [number, number]
  /** How many steps ago the others stood where this person saw them when they pulled the trigger. The room service works it out; a page cannot say. */
  late?: number
  /** Which of this person's steps it is, so that their page knows a shot of theirs again when it comes back. */
  n?: number
}
export const still = (yaw = 0): Input => ({
  move: [0, 0],
  yaw,
  pitch: 0,
  aim: [Math.sin(yaw), 0, Math.cos(yaw)],
  muzzle: [0, 1.4, 0],
  fire: false,
  jump: false,
  dash: false,
  deploy: false,
  tongue: false,
  weapon: null,
  pick: null,
  nudge: [0, 0],
})

export type Fighter = {
  id: number
  name: string
  kind: 'human' | 'bot'
  skill: Skill
  coat: number
  here: boolean
  taken: string[]
  offer: string[]
  weapon: WeaponId
  at: Vec3
  velocity: Vec3
  yaw: number
  pitch: number
  aim: Vec3
  grounded: boolean
  jumps: number
  alive: boolean
  health: number
  plates: number
  hurtAt: number
  hurtBy: number
  nemesis: number
  shotAt: number
  shots: number
  heldFor: number
  dashAt: number
  dashUntil: number
  dashWay: [number, number]
  /** How big they are at this moment (1 is how everybody starts), what they have grown this round, how often they have climbed out of themselves in it, and until when they are small. */
  size: number
  swollen: number
  molts: number
  shrunkUntil: number
  /** Cold hits taken, and until when they are ice. */
  cold: number
  frozenUntil: number
  flopAt: number
  troddenAt: number
  /** From which step on something of theirs, or something done to them, can happen again. The rules' own business: it is not sent to anybody. */
  ready: Record<string, number>
  /** Until when acid eats them, how strong and whose it is; until when they wade, and cannot see. */
  acidUntil: number
  acid: number
  acidBy: number
  slimedUntil: number
  blindUntil: number
  /** Who sent them flying last. */
  thrownBy: number
  /** Which way their pushcart points and how fast it is coming round (radians); no cart, no way. */
  cartYaw: number | null
  cartTurn: number
  /** Until when one that was put away still points somewhere, and where. */
  cartLeft: [number, number] | null
  mineAt: number
  turretAt: number
  cubeAt: number
  trapAt: number
  plantAt: number
  budAt: number[]
  guardAt: number
  burnUntil: number
  burnBy: number
  burnRate: number
  chillUntil: number
  safeUntil: number
  fellAt: number
  /** Rounds won; then everybody they ever splattered, how many of those this round, and their best round. */
  score: number
  splats: number
  falls: number
  streak: number
  best: number
  held: { jump: boolean; dash: boolean; tongue: boolean }
  /** Steps that the jump and the dash have been held for, as far as that matters to anything. */
  jumpFor: number
  dashFor: number
  /** Steps somebody has crouched for a leap, and how many bounces are left in the one they are in; -1 on nobody's way anywhere. */
  charge: number
  leap: number
  /** Steps of fuel left, and whether it burns. */
  fuel: number
  jet: boolean
  /** Until when they are under the floor at the most, 0 for whoever is on it, and from when they can dig in again. */
  under: number
  diveAt: number
  /** What their tongue holds on to and until when, from when it is ready again, and whose has hold of them. */
  tongue: { at: Vec3; until: number } | null
  tongueAt: number
  hauled: { by: number; until: number } | null
  /** Real steps that have not been walked off yet, in metres. */
  walked: number
}
export type ShotKind = WeaponId | 'spore' | 'bud' | 'bit' | 'meteor' | 'fly'
/** Whose hand a kind of shot counts as. */
const REACH: Partial<Record<ShotKind, By>> = {
  spore: 'gun',
  bud: 'gun',
  bit: 'any',
  meteor: 'any',
  fly: 'any',
}
/** What a shot is up to: on its way, on its way back, round its owner, hanging in the air, or stuck to something. */
export type Mode = 'fly' | 'back' | 'orbit' | 'hang' | 'stuck'
export type Shot = {
  id: number
  owner: number
  kind: ShotKind
  at: Vec3
  velocity: Vec3
  size: number
  damage: number
  gravity: number
  until: number
  born: number
  /** What it is made of (parts.ts). This stays as it was when the shot left; what is used up is counted below. */
  parts: Parts
  blast: number
  bounces: number
  bounced: number
  pierce: number
  split: number
  branch: number
  trips: number
  /** How many shots it comes out of, one after another; 0 is out of a hand. */
  gen: number
  /** Metres a second it goes when nothing keeps it. */
  pace: number
  mode: Mode
  modeUntil: number
  struck: number[]
  /** The step of its owner's that let it go, for whoever plays from a distance; 0 for anybody and anything else. */
  n: number
}
/** What goes into a shot that its owner's build does not say. */
export type ShotOf = {
  size: number
  damage: number
  gravity: number
  life: number
  bounces: number
  pierce: number
  blast: number
  fire: boolean
  quiet?: boolean
  gen?: number
  nth?: number
  more?: Parts
  pace?: number
}
/** What something does to whoever it touches, however it came to touch them. */
export type Load = Pick<Parts, 'fire' | 'chill' | 'acid' | 'slime' | 'gas'>
export type Mine = {
  id: number
  owner: number
  at: Vec3
  armsAt: number
  goesAt: number
}
export type Turret = {
  id: number
  owner: number
  at: Vec3
  yaw: number
  health: number
  until: number
  shotAt: number
  prey: number
  sawAt: number
}
/** It pulls until it goes. */
export type Hole = {
  id: number
  owner: number
  at: Vec3
  opened: number
  until: number
}
/** It slides after the nearest of the others, and goes off when it is touched or shot. */
export type Cube = {
  id: number
  owner: number
  at: Vec3
  yaw: number
  armsAt: number
  goesAt: number
  until: number
}
/** `normal` is up for one on a floor. `line` is how far one on a wall can feel, and `bitAt` when it last bit. */
export type Trap = {
  id: number
  owner: number
  at: Vec3
  normal: Vec3
  line: number
  armsAt: number
  bitAt: number
  health: number
  bites: number
  /** The small ones that shots grow are counted apart, and do not keep. */ small: boolean
  until: number
}
/** Everything that is planted with the one button. */
export type Planted = 'turret' | 'cube' | 'mine' | 'trap'
/** Somewhere that something lies or hangs about: fire, acid or slime on a floor, or a cloud `tall` metres high. */
export type Puddle = {
  id: number
  owner: number
  at: Vec3
  size: number
  until: number
  tall: number
  load: Load
}
/** Jelly that has set: `at` is the middle of its top, and it is `thick` metres down from there. It holds whoever is on it, and lifts whoever is in it. */
export type Slab = {
  id: number
  owner: number
  at: Vec3
  size: number
  thick: number
  born: number
  until: number
  slime: number
  spring: boolean
}
/** How wide it has spread by now. */
export const slabWide = (
  s: Pick<Slab, 'size' | 'born' | 'until'>,
  tick: number,
) =>
  s.size *
  Math.min(1, 0.35 + (tick - s.born) / 70, Math.max(0, (s.until - tick) / 30))
type Boom = {
  at: Vec3
  size: number
  damage: number
  by: number
  cause: Cause
  not: readonly number[]
  load: Load
  puddle: number
}

export type Cause =
  | 'shot'
  | 'blast'
  | 'mine'
  | 'fire'
  | 'chain'
  | 'pop'
  | 'flop'
  | 'tread'
  | 'hole'
  | 'meteor'
  | 'turret'
  | 'bud'
  | 'cube'
  | 'trap'
  | 'acid'
  | 'gas'
  | 'slam'
  | 'flood'
  | 'jet'
  | 'leap'
  | 'burrow'
  | 'tongue'
  | 'echo'
/** What happened in a step, for eyes and ears. The rules never read these. */
export type WizEvent =
  | {
      type: 'shot'
      by: number
      kind: ShotKind
      at: Vec3
      way: Vec3
      fire: boolean
      n?: number
    }
  | {
      type: 'bounce'
      at: Vec3
      normal: Vec3
      kind: ShotKind
      by: number
      fire: boolean
      bounced: number
      size: number
    }
  | {
      type: 'splat'
      at: Vec3
      normal: Vec3
      kind: ShotKind
      by: number
      size: number
    }
  | {
      type: 'boom'
      at: Vec3
      size: number
      by: number
      cause: Cause
      /** What was in it, if that shows. */ of?: keyof Load
    }
  | {
      type: 'hit'
      who: number
      by: number
      at: Vec3
      amount: number
      cause: Cause
    }
  | { type: 'plates'; who: number; at: Vec3 }
  | { type: 'shrunk'; who: number; by: number; at: Vec3 }
  | { type: 'frozen'; who: number; by: number; at: Vec3 }
  | { type: 'molt'; who: number; by: number; at: Vec3 }
  | { type: 'tread'; who: number; by: number; at: Vec3 }
  | { type: 'hole'; by: number; at: Vec3 }
  | { type: 'burst'; at: Vec3; by: number; fire: boolean }
  | { type: 'guard'; who: number; at: Vec3 }
  | { type: 'slam'; who: number; at: Vec3 }
  | { type: 'knock'; who: number; by: number; at: Vec3; way: Vec3 }
  | { type: 'blind'; who: number; by: number; at: Vec3 }
  | { type: 'warp'; who: number; by: number; from: Vec3; to: Vec3 }
  | { type: 'hatch'; by: number; at: Vec3 }
  | { type: 'slab'; by: number; at: Vec3; size: number }
  | { type: 'cloud'; by: number; at: Vec3; size: number; of: keyof Load }
  | { type: 'chain'; from: Vec3; to: Vec3; by: number }
  | { type: 'fall'; who: number; by: number | null; cause: Cause; at: Vec3 }
  | { type: 'offer'; who: number; offer: string[] }
  | { type: 'grow'; who: number; id: string; rank: number }
  | { type: 'combo'; who: number; id: ComboId }
  | { type: 'back'; who: number; at: Vec3 }
  | { type: 'mine'; by: number; at: Vec3 }
  | { type: 'armed'; at: Vec3 }
  | { type: 'turret'; by: number; at: Vec3 }
  | { type: 'wilt'; at: Vec3 }
  | { type: 'cube'; by: number; at: Vec3 }
  | { type: 'trap'; by: number; at: Vec3; normal: Vec3 }
  | { type: 'bite'; by: number; who: number; at: Vec3; normal: Vec3 }
  /** Ways to get about (moves.ts): off a floor or a wall, off a head, up by fire, down, up again by themselves and by somebody else, a tongue and whoever it got, and a step through nothing. */
  | { type: 'bound'; who: number; at: Vec3; normal: Vec3 }
  | { type: 'stomp'; who: number; by: number; at: Vec3 }
  | { type: 'ignite'; who: number; at: Vec3 }
  | { type: 'dive'; who: number; at: Vec3 }
  | { type: 'surface'; who: number; at: Vec3 }
  | { type: 'unearth'; who: number; by: number; at: Vec3 }
  | { type: 'tongue'; who: number; from: Vec3; to: Vec3; got: boolean }
  | { type: 'lick'; who: number; by: number; at: Vec3 }
  | { type: 'blink'; who: number; from: Vec3; to: Vec3 }
  | {
      type: 'jump'
      who: number
      at: Vec3
      again: boolean
      /** How much of a leap it is. */ power?: number
    }
  | { type: 'spring'; who: number; at: Vec3 }
  | { type: 'dash'; who: number; at: Vec3; way: [number, number] }
  | { type: 'drain'; who: number; from: Vec3; to: Vec3 }
  | { type: 'jar'; who: number; at: Vec3 }
  | { type: 'clang'; who: number; at: Vec3 }
  | { type: 'round'; n: number; winner: number }
  | { type: 'flood' }
  | { type: 'go' }
  | { type: 'over'; winner: number | null }

export type MatchSetup = {
  seed: number
  arena: string
  target: Target
  fighters: readonly {
    name: string
    kind: 'human' | 'bot'
    skill?: Skill
    coat?: number
  }[]
  countdown?: number
  /** Seconds a finished round waits for whoever has not chosen before the first is taken for them; without it, it waits for them. */
  patience?: number
  /** People play from a distance: keep where everybody was for the last few steps, so that a shot meets what its owner saw. */
  distant?: boolean
  /** The Laboratory (lab.ts): nobody wins, nobody waits, no drains back up, and whoever goes down is offered nothing. */
  sandbox?: boolean
}
export type MatchState = {
  version: number
  seed: number
  arena: string
  target: Target
  /** `won` is between rounds: one is left, and the others choose. */
  phase: 'count' | 'live' | 'won' | 'over'
  tick: number
  startsAt: number
  winner: number | null
  round: number
  restUntil: number
  patience: number
  /** Where everybody up stood after each of the last steps (id, x, y, z), oldest first; null when nobody plays from a distance. */
  trail: [number, number, number, number][][] | null
  dice: Dice
  nextId: number
  fighters: Fighter[]
  shots: Shot[]
  mines: Mine[]
  turrets: Turret[]
  puddles: Puddle[]
  holes: Hole[]
  cubes: Cube[]
  traps: Trap[]
  slabs: Slab[]
  echoes: Echo[]
  /** What goes off in the next steps, because this one had enough. */
  late: Boom[]
  jars: number[]
  brains: Record<number, Brain>
  sandbox?: boolean
}

const number = (v: unknown, low: number, high: number) =>
  typeof v === 'number' && Number.isFinite(v) ? clamp(v, low, high) : 0

/** The furthest back, in steps, that anybody's shot is tried against where the others were. */
export const REWIND = 12
/** Seconds between two mines of somebody's, and between two turrets. */
const everyTurret = (build: Build) => TURRET.every / (1 + 0.6 * build.overtime)
/** Seconds between two of a kind. */
export const everyPlant = (kind: Planted, build: Build) =>
  kind === 'turret'
    ? everyTurret(build)
    : kind === 'cube'
      ? CUBE.every
      : kind === 'trap'
        ? TRAP.every
        : MINE.every

/** Whatever was sent, as something the rules can trust: nobody runs, reaches or walks further than a body can. */
export function cleanInput(raw: Input, size = 1): Input {
  let mx = number(raw.move?.[0], -1, 1),
    mz = number(raw.move?.[1], -1, 1)
  const push = Math.hypot(mx, mz)
  if (push > 1) {
    mx /= push
    mz /= push
  }
  let aim: Vec3 = [
    number(raw.aim?.[0], -1, 1),
    number(raw.aim?.[1], -1, 1),
    number(raw.aim?.[2], -1, 1),
  ]
  const yaw = number(raw.yaw, -1e4, 1e4)
  aim = length(aim) < 0.2 ? [Math.sin(yaw), 0, Math.cos(yaw)] : unit(aim)
  // A giant's hands are higher up, and reach further.
  const arm = Math.max(1, size),
    muzzle: Vec3 = [
      number(raw.muzzle?.[0], -arm, arm),
      number(raw.muzzle?.[1], 0.1, 2.3 * arm),
      number(raw.muzzle?.[2], -arm, arm),
    ]
  return {
    move: [mx, mz],
    yaw,
    pitch: number(raw.pitch, -1.55, 1.55),
    aim,
    muzzle,
    fire: raw.fire === true,
    jump: raw.jump === true,
    dash: raw.dash === true,
    deploy: raw.deploy === true,
    tongue: raw.tongue === true,
    weapon:
      typeof raw.weapon === 'string' && raw.weapon in WEAPONS
        ? raw.weapon
        : null,
    pick: raw.pick === 0 || raw.pick === 1 || raw.pick === 2 ? raw.pick : null,
    nudge: [
      number(raw.nudge?.[0], -0.1, 0.1),
      number(raw.nudge?.[1], -0.1, 0.1),
    ],
    late: Math.round(number(raw.late, 0, REWIND)),
    n: Math.round(number(raw.n, 0, 1e9)),
  }
}

/** What does its work bit by bit, wherever somebody stands. */
const SLOW: ReadonlySet<Cause> = new Set([
  'fire',
  'acid',
  'gas',
  'flood',
  'jet',
])
/** What is left of somebody's way when they push a cart that points along `yaw`: most of it ahead, less back, hardly any aside. */
export function pushed(
  yaw: number,
  [x, z]: readonly [number, number],
  quick = 1,
): [number, number] {
  const s = Math.sin(yaw),
    c = Math.cos(yaw),
    along = x * s + z * c,
    aside = x * c - z * s,
    a = Math.min(1, (along > 0 ? CART.ahead : CART.back) * quick) * along,
    b = Math.min(1, CART.side * quick) * aside
  return [s * a + c * b, c * a - s * b]
}

export class Match {
  state: MatchState
  readonly arena: Arena
  /** What the last step did. */
  events: WizEvent[] = []
  /** What happened between steps (somebody ended it, or left): told with the next one. */
  private readonly between: WizEvent[] = []
  /** How much has gone off in this step. */
  private booms = 0
  /** Where what comes down from the ceiling comes from. */
  readonly sky = CEILING - 1
  private readonly builds = new Map<number, { key: number; build: Build }>()
  /** How far behind whoever is acting sees the others, and the shots that left like that in this step. */
  private behind = 0
  private stepOf = 0
  private readonly delayed: { shot: Shot; late: number }[] = []
  /** Working out what will come of somebody's own buttons, before the room service has said so: nothing is hurt, lit or split. */
  guessing = false

  constructor(from: MatchSetup | MatchState) {
    if ('version' in from) {
      if (from.version !== WIZ_VERSION) throw Error('A match of other rules')
      this.state = from
      this.arena = arenaOf(from.arena)
      return
    }
    if (
      !Number.isSafeInteger(from.seed) ||
      !(TARGETS as readonly number[]).includes(from.target)
    )
      throw Error('Invalid match')
    if (from.fighters.length < 1 || from.fighters.length > MOST_FIGHTERS)
      throw Error('One to eight fighters')
    this.arena = arenaOf(from.arena)
    this.state = {
      version: WIZ_VERSION,
      seed: from.seed,
      arena: from.arena,
      target: from.target,
      phase: 'count',
      tick: 0,
      startsAt: secs(from.countdown ?? 3),
      winner: null,
      round: 1,
      restUntil: 0,
      patience: from.patience ?? 0,
      trail: from.distant ? [] : null,
      dice: dice(from.seed),
      nextId: 1,
      fighters: [],
      shots: [],
      mines: [],
      turrets: [],
      puddles: [],
      holes: [],
      cubes: [],
      traps: [],
      slabs: [],
      echoes: [],
      late: [],
      jars: this.arena.jars.map(() => 0),
      brains: {},
      ...(from.sandbox ? { sandbox: true } : {}),
    }
    for (const f of from.fighters) this.join(f.name, f.kind, f.skill, f.coat)
  }
  /** A copy that shares nothing with this one. */
  save(): MatchState {
    return JSON.parse(JSON.stringify(this.state)) as MatchState
  }

  /** Somebody comes in with nothing, like everybody else began. Halfway through a round they wait for the next. `level` is for whoever comes to a match under way: they have grown as much as whoever is in the middle of the others. */
  join(
    name: string,
    kind: 'human' | 'bot',
    skill: Skill = 'normal',
    coat?: number,
    level = false,
  ): Fighter {
    const { state } = this
    if (state.fighters.filter((f) => f.here).length >= MOST_FIGHTERS)
      throw Error('This match is full')
    const id = state.nextId++
    const fighter: Fighter = {
      id,
      name: String(name).slice(0, 24),
      kind,
      skill,
      coat: coat ?? state.fighters.length,
      here: true,
      taken: [],
      offer: [],
      weapon: 'gel',
      at: [0, 0, 0],
      velocity: [0, 0, 0],
      yaw: 0,
      pitch: 0,
      aim: [0, 0, 1],
      grounded: true,
      jumps: 0,
      alive: false,
      health: 0,
      plates: 0,
      hurtAt: -9999,
      hurtBy: -1,
      nemesis: -1,
      shotAt: 0,
      shots: 0,
      heldFor: 0,
      dashAt: 0,
      dashUntil: 0,
      dashWay: [0, 1],
      size: 1,
      swollen: 0,
      molts: 0,
      shrunkUntil: 0,
      cold: 0,
      frozenUntil: -9999,
      ready: {},
      acidUntil: 0,
      acid: 0,
      acidBy: -1,
      slimedUntil: 0,
      blindUntil: 0,
      thrownBy: -1,
      cartYaw: null,
      cartTurn: 0,
      cartLeft: null,
      flopAt: 0,
      troddenAt: 0,
      mineAt: 0,
      turretAt: 0,
      cubeAt: 0,
      trapAt: 0,
      plantAt: 0,
      budAt: [0, 0, 0],
      guardAt: 0,
      burnUntil: 0,
      burnBy: -1,
      burnRate: 0,
      chillUntil: 0,
      safeUntil: 0,
      fellAt: 0,
      score: 0,
      splats: 0,
      falls: 0,
      streak: 0,
      best: 0,
      held: { jump: false, dash: false, tongue: false },
      walked: 0,
      jumpFor: 0,
      dashFor: 0,
      charge: 0,
      leap: -1,
      fuel: 0,
      jet: false,
      under: 0,
      diveAt: 0,
      tongue: null,
      tongueAt: 0,
      hauled: null,
    }
    if (level) {
      const grown = state.fighters
          .filter((f) => f.here)
          .map((f) => f.taken.length)
          .sort((a, b) => a - b),
        many = grown[Math.floor((grown.length - 1) / 2)] ?? 0
      for (let i = 0; i < many; i++) {
        const got = offerFor(fighter.taken, state.dice)[0]!
        fighter.taken.push(got)
        fighter.weapon = mutationOf(got).weapon ?? fighter.weapon
      }
    }
    state.fighters.push(fighter)
    if (kind === 'bot') state.brains[id] = newBrain(state.seed, id)
    if (state.phase === 'count') this.bringBack(fighter)
    return fighter
  }
  /** Somebody goes: their score stands, and nothing of theirs is left in the arena. */
  leave(id: number) {
    const f = this.fighter(id),
      { state } = this
    if (!f?.here) return
    f.here = f.alive = false
    f.offer = []
    Reflect.deleteProperty(state.brains, id)
    state.shots = state.shots.filter((s) => s.owner !== id)
    state.mines = state.mines.filter((m) => m.owner !== id)
    state.turrets = state.turrets.filter((t) => t.owner !== id)
    state.puddles = state.puddles.filter((p) => p.owner !== id)
    state.holes = state.holes.filter((h) => h.owner !== id)
    state.slabs = state.slabs.filter((s) => s.owner !== id)
    state.echoes = state.echoes.filter((e) => e.owner !== id)
    state.late = state.late.filter((b) => b.by !== id)
    if (
      state.phase !== 'over' &&
      state.fighters.filter((o) => o.here).length < 2
    )
      this.finish()
    this.judge(this.between)
  }
  /** Somebody who left is back, as they were, from the next round on. */
  comeBack(id: number) {
    const f = this.fighter(id),
      { state } = this
    if (
      !f ||
      f.here ||
      state.phase === 'over' ||
      state.fighters.filter((o) => o.here).length >= MOST_FIGHTERS
    )
      return false
    f.here = true
    if (f.kind === 'bot') state.brains[id] = newBrain(state.seed, id)
    if (state.phase === 'count') this.bringBack(f)
    return true
  }
  /** A bot carries on for somebody whose line dropped, or hands them their body back. */
  handOver(id: number, kind: 'human' | 'bot') {
    const f = this.fighter(id)
    if (!f?.here || f.kind === kind) return
    f.kind = kind
    if (kind === 'bot') this.state.brains[id] = newBrain(this.state.seed, id)
    else Reflect.deleteProperty(this.state.brains, id)
  }
  /** Ends an endless match, or one everybody gave up on: whoever leads has it, and nobody if two do. */
  finish() {
    const { state } = this
    if (state.phase === 'over') return
    const [first, second] = this.standings().filter((f) => f.here)
    state.phase = 'over'
    for (const f of state.fighters) f.offer = []
    state.winner =
      first && first.score > 0 && first.score !== second?.score
        ? first.id
        : null
    this.between.push({ type: 'over', winner: state.winner })
  }
  fighter(id: number) {
    return this.state.fighters.find((f) => f.id === id)
  }
  build(f: Fighter): Build {
    const known = this.builds.get(f.id)
    if (known?.key === f.taken.length) return known.build
    const build = buildOf(f.taken)
    this.builds.set(f.id, { key: f.taken.length, build })
    return build
  }
  /** How big somebody is on their way to being: what they are, what they have eaten, what was done to them. */
  private wants(f: Fighter) {
    const { size } = SHRUNK,
      own = this.build(f).scale * (1 + f.swollen) * DOLL.size ** f.molts
    return clamp(
      own * (this.state.tick < f.shrunkUntil ? size : 1),
      SMALLEST,
      TALLEST,
    )
  }
  /** Whoever somebody has it in for: the one who got them last, or else whoever leads. */
  foe(f: Fighter): Fighter | undefined {
    if (!this.build(f).grudge) return undefined
    const last = this.fighter(f.nemesis)
    return last?.here ? last : this.standings().find((o) => o.here && o !== f)
  }
  standings(): Fighter[] {
    return [...this.state.fighters].sort(
      (a, b) =>
        b.score - a.score ||
        b.splats - a.splats ||
        a.falls - b.falls ||
        a.id - b.id,
    )
  }
  get seconds() {
    return this.state.tick * DT
  }

  /**
   * One sixtieth of a second. People's inputs come in by id; bots make their own.
   * Somebody far away may have none this time, and two the next: a list is acted
   * on in order, and with an empty one their body waits where it is.
   */
  step(inputs: ReadonlyMap<number, Input | readonly Input[]>): WizEvent[] {
    const { state } = this
    this.events = this.between.splice(0)
    if (state.phase === 'over') return this.events
    state.tick++
    if (state.phase === 'count' && state.tick >= state.startsAt) {
      state.phase = 'live'
      this.events.push({ type: 'go' })
    }
    const live = state.phase === 'live'
    this.booms = 0
    for (const f of state.fighters) {
      if (!f.here) continue
      const given =
          f.kind === 'bot'
            ? think(this, f, state.brains[f.id]!)
            : (inputs.get(f.id) ?? still(f.yaw)),
        all = Array.isArray(given)
          ? (given as readonly Input[])
          : [given as Input]
      if (!f.alive) {
        this.choosing(
          f,
          cleanInput(all[all.length - 1] ?? still(f.yaw), f.size),
        )
        continue
      }
      // What somebody's body has begun is counted in steps of their own, so that it comes out as their page had it.
      if (!all.length) shift(f, 1)
      all.forEach((raw, i) => {
        if (i) shift(f, -1)
        this.act(f, cleanInput(raw, f.size), live)
      })
      this.mend(f)
    }
    for (const b of state.late.splice(
      0,
      Math.max(0, LIMITS.booms - this.booms),
    ))
      this.explode(
        b.at,
        b.size,
        b.damage,
        b.by,
        b.cause,
        b.not,
        b.load,
        b.puddle,
      )
    this.catchUp()
    for (const shot of [...state.shots]) this.fly(shot)
    state.shots = state.shots.filter((s) => s.until > state.tick)
    this.runMines()
    this.runCubes()
    this.runTraps()
    this.runTurrets()
    this.runBuds()
    this.runFires()
    this.runSlabs()
    this.runHoles()
    this.tread()
    runEchoes(this)
    if (state.phase === 'live') this.flood()
    if (
      state.phase === 'won' &&
      state.tick >= state.restUntil &&
      !state.fighters.some((f) => f.here && f.offer.length)
    )
      this.nextRound()
    if (state.trail) {
      state.trail.push(
        state.fighters.filter((f) => f.alive).map((f) => [f.id, ...f.at]),
      )
      if (state.trail.length > REWIND) state.trail.shift()
    }
    return this.events
  }
  /** What somebody who is up does with one input. */
  private act(f: Fighter, input: Input, live: boolean) {
    const { state } = this
    f.yaw = input.yaw
    f.pitch = input.pitch
    f.aim = input.aim
    if (
      input.weapon &&
      this.build(f).weapons.includes(input.weapon) &&
      input.weapon !== f.weapon
    ) {
      f.weapon = input.weapon
      f.shotAt = Math.max(f.shotAt, state.tick + secs(0.18))
    }
    this.swing(f)
    const wants = this.wants(f)
    f.size =
      Math.round(
        (f.size + clamp(wants - f.size, -GROWS * DT, GROWS * DT)) * 1e4,
      ) / 1e4
    this.move(f, input, state.phase !== 'count' || live)
    if (!live || !f.alive) return
    // Down there is nothing to shoot at, nowhere to plant and no room for a gun.
    if (f.under) {
      f.heldFor = 0
      return
    }
    this.behind = state.trail ? (input.late ?? 0) : 0
    this.stepOf = input.n ?? 0
    this.shoot(f, input)
    this.behind = this.stepOf = 0
    if (input.deploy && !this.guessing) this.deploy(f, input.muzzle)
  }
  /** The pushcart comes round after its owner's aim, and takes its time. */
  private swing(f: Fighter) {
    const { tick } = this.state
    if (f.weapon !== 'cart') {
      if (f.cartYaw !== null) f.cartLeft = [tick + secs(CART.stays), f.cartYaw]
      f.cartYaw = null
      f.cartTurn = 0
      return
    }
    const goal =
      Math.hypot(f.aim[0], f.aim[2]) > 0.05
        ? Math.atan2(f.aim[0], f.aim[2])
        : f.yaw
    if (f.cartYaw === null) {
      f.cartYaw =
        f.cartLeft && tick < f.cartLeft[0]
          ? f.cartLeft[1]
          : Math.round(goal * 1e4) / 1e4
      f.cartTurn = 0
      f.heldFor = 0
      f.shotAt = Math.max(f.shotAt, tick + secs(CART.out))
      return
    }
    const quick = 1 + this.build(f).steer,
      left = Math.atan2(Math.sin(goal - f.cartYaw), Math.cos(goal - f.cartYaw))
    // It slows down in time to stop where it should: heavy, and not drunk.
    const want =
      tick < f.frozenUntil
        ? 0
        : Math.sign(left) *
          Math.min(
            CART.turn * quick,
            Math.sqrt(2 * CART.eager * quick * Math.abs(left)) * 0.85,
          )
    f.cartTurn += clamp(
      want - f.cartTurn,
      -CART.eager * quick * DT * 1.5,
      CART.eager * quick * DT * 1.5,
    )
    f.cartYaw =
      Math.abs(left) < 0.004 && Math.abs(f.cartTurn) < 0.05
        ? goal
        : f.cartYaw + f.cartTurn * DT
    f.cartTurn = Math.round(f.cartTurn * 1e4) / 1e4
    f.cartYaw =
      Math.round(Math.atan2(Math.sin(f.cartYaw), Math.cos(f.cartYaw)) * 1e4) /
      1e4
  }
  /** Where a pushcart's barrels end, unless a wall is nearer, and which way what comes out of them goes: where its owner aims, as far round as the cart is. */
  cartAim(f: Fighter, muzzle: Vec3): { from: Vec3; way: Vec3 } {
    const { arena } = this,
      yaw = f.cartYaw ?? f.yaw,
      big = 0.6 + 0.4 * f.size,
      pitch = clamp(
        Math.asin(clamp(f.aim[1], -1, 1)),
        CART.tilt[0],
        CART.tilt[1],
      ),
      flat = Math.cos(pitch)
    const way: Vec3 = [
        Math.sin(yaw) * flat,
        Math.sin(pitch),
        Math.cos(yaw) * flat,
      ],
      back: Vec3 = [f.at[0], f.at[1] + CART.high * big, f.at[2]]
    const room = arena.trace(
        back,
        [Math.sin(yaw), 0, Math.cos(yaw)],
        CART.reach * big + 0.15,
      ),
      from = plus(
        back,
        [Math.sin(yaw), 0, Math.cos(yaw)],
        Math.max(0, Math.min(CART.reach * big, room.distance - 0.15)),
      )
    // What somebody aims at is on a line from their eyes or hand; the barrels are lower down, and meet it there.
    const far = arena.trace(
      [f.at[0], f.at[1] + muzzle[1], f.at[2]],
      way,
      24,
    ).distance
    if (far > 2.5) {
      const mark = plus([f.at[0], f.at[1] + muzzle[1], f.at[2]], way, far)
      return { from, way: unit(minus(mark, from)) }
    }
    return { from, way }
  }
  /** Shots of people who play from a distance fly their first steps among the others as their owner saw them, and are then where everybody else's are. */
  private catchUp() {
    const { state } = this
    for (const { shot, late } of this.delayed.splice(0))
      for (let back = late - 1; back > 0; back--) {
        const then = state.trail?.[state.trail.length - back]
        if (!then) continue
        const moved: { f: Fighter; now: Vec3; was: Vec3 }[] = []
        for (const [id, x, y, z] of then) {
          const f = this.fighter(id)
          if (f?.alive && id !== shot.owner) {
            const was: Vec3 = [x, y, z]
            moved.push({ f, now: f.at, was })
            f.at = was
          }
        }
        shot.born--
        shot.until--
        this.fly(shot)
        // Whoever was set down somewhere else meanwhile stays there.
        for (const { f, now, was } of moved) if (f.at === was) f.at = now
      }
  }
  /**
   * What one input will do for somebody's own body and hand, worked out on their
   * own page before the room service has answered: `f` moves, and the events and
   * the shots that leave come back. The match itself is as it was.
   */
  foresee(
    f: Fighter,
    input: Input,
    tick: number,
  ): { events: WizEvent[]; shots: Shot[] } {
    const { state, events } = this,
      { tick: now, shots, nextId, dice: kept } = state
    state.tick = tick
    state.shots = []
    state.dice = dice(tick)
    this.events = []
    this.guessing = true
    try {
      this.act(
        f,
        cleanInput(input, f.size),
        state.phase === 'live' ||
          (state.phase === 'count' && tick >= state.startsAt),
      )
      for (const h of state.holes) if (tick < h.until) this.pull(h, f)
      return { events: this.events, shots: state.shots }
    } finally {
      state.tick = now
      state.shots = shots
      state.nextId = nextId
      state.dice = kept
      this.events = events
      this.guessing = false
    }
  }
  /** One step of a shot from `foresee`: it flies and bounces, and touches nobody. */
  glide(shot: Shot) {
    const { events } = this
    this.events = []
    this.guessing = true
    try {
      this.fly(shot)
    } finally {
      this.events = events
      this.guessing = false
    }
  }

  /** The last two of a round, and everybody once the drains back up, stand in a spotlight that shows over the walls. */
  get lit() {
    const { state } = this
    return (
      state.phase === 'live' &&
      !state.sandbox &&
      (this.fought > FLOOD.after ||
        (state.fighters.filter((f) => f.here).length > 2 &&
          state.fighters.filter((f) => f.alive).length === 2))
    )
  }
  /** How long this round has been fought, in seconds. */
  get fought() {
    return Math.max(0, this.state.tick - this.state.startsAt) * DT
  }
  private flood() {
    const ticks = this.state.tick - this.state.startsAt - secs(FLOOD.after),
      over = ticks * DT
    if (ticks < 0 || this.state.sandbox) return
    if (!ticks) this.events.push({ type: 'flood' })
    for (const f of this.state.fighters)
      if (f.alive)
        this.hurt(
          f,
          (FLOOD.hurts + FLOOD.more * over) * DT,
          f.id,
          'flood',
          plus(f.at, [0, 0.3, 0]),
        )
  }
  /** One left standing has the round; it is over there and then, so nobody ever goes down with the last of the others. */
  private judge(told: WizEvent[]) {
    const { state } = this,
      up = state.fighters.filter((f) => f.alive)
    if (state.phase !== 'live' || up.length > 1 || state.sandbox) return
    const last = up[0]
    if (!last) {
      this.nextRound()
      return
    }
    last.score++
    told.push({ type: 'round', n: state.round, winner: last.id })
    if (state.target && last.score >= state.target) {
      state.phase = 'over'
      state.winner = last.id
      for (const f of state.fighters) f.offer = []
      told.push({ type: 'over', winner: last.id })
      return
    }
    state.phase = 'won'
    state.restUntil = state.tick + secs(ROUND.rest)
  }
  private nextRound() {
    const { state } = this
    state.round++
    state.phase = 'count'
    state.startsAt = state.tick + secs(ROUND.ready)
    this.sweep()
    for (const f of state.fighters) {
      f.alive = false
      f.streak = 0
    }
    for (const f of state.fighters) if (f.here) this.bringBack(f)
  }

  /** Nothing lies, flies or hangs about any more. */
  sweep() {
    const { state } = this
    state.shots = []
    state.mines = []
    state.turrets = []
    state.puddles = []
    state.holes = []
    state.cubes = []
    state.traps = []
    state.slabs = []
    state.echoes = []
    state.late = []
    state.jars = state.jars.map(() => 0)
  }
  /** Somebody is at once whatever this list of mutations makes of them, and as healthy as that can be. Only the Laboratory does this. */
  become(f: Fighter, taken: readonly string[]) {
    const { combos, weapons } = this.build(f)
    f.taken = [...taken]
    f.offer = []
    this.builds.delete(f.id)
    const build = this.build(f),
      fresh = build.weapons.filter((w) => !weapons.includes(w))
    f.weapon =
      fresh.at(-1) ??
      (build.weapons.includes(f.weapon) ? f.weapon : build.weapons.at(-1)!)
    f.molts = 0
    if (f.alive) {
      f.health = build.health
      f.plates = build.plates
    }
    for (const id of build.combos)
      if (!combos.includes(id))
        this.between.push({ type: 'combo', who: f.id, id })
  }

  private choosing(f: Fighter, input: Input) {
    const { tick } = this.state
    if (f.offer.length && tick - f.fellAt > 12) {
      const choice =
        input.pick !== null && input.pick < f.offer.length
          ? input.pick
          : this.hurry <= 0
            ? 0
            : null
      if (choice !== null) this.grow(f, f.offer[choice]!)
    }
  }
  /** Seconds until a round that is over chooses for whoever has not; endless while one is being fought, and in a match with no patience set. */
  get hurry() {
    const { phase, patience, restUntil, tick } = this.state
    return phase === 'won' && patience
      ? patience - ROUND.rest + (restUntil - tick) * DT
      : Infinity
  }
  private grow(f: Fighter, id: string) {
    const had = this.build(f).combos
    f.taken.push(id)
    f.offer = []
    const build = this.build(f)
    this.events.push({
      type: 'grow',
      who: f.id,
      id,
      rank: f.taken.filter((t) => t === id).length,
    })
    for (const combo of build.combos)
      if (!had.includes(combo))
        this.events.push({ type: 'combo', who: f.id, id: combo })
    // A new weapon is what they wanted it for.
    const { weapon } = mutationOf(id)
    if (weapon) f.weapon = weapon
  }
  /** By the way in that is furthest from everybody who is up, near enough; or where somebody says. */
  bringBack(f: Fighter, post?: { at: Vec3; yaw: number }) {
    const { state, arena } = this
    let best = arena.spawns[0]!,
      view = 0,
      most = -1
    for (const [i, spawn] of arena.spawns.entries()) {
      let near = 60
      for (const o of state.fighters)
        if (o.alive && o !== f) {
          const way = arena.apart(spawn, o.at)
          near = Math.min(near, Math.hypot(way[0], way[2]))
        }
      const worth = Math.min(near, 24) + roll(state.dice) * 8
      if (worth > most) {
        most = worth
        best = spawn
        view = arena.views[i]!
      }
    }
    if (post) {
      best = post.at
      view = post.yaw
    }
    const build = this.build(f)
    f.at = [...best]
    f.velocity = [0, 0, 0]
    f.grounded = true
    f.jumps = 0
    f.yaw = view
    f.swollen = 0
    f.molts = 0
    f.shrunkUntil = 0
    f.cold = 0
    f.frozenUntil = -9999
    f.size = build.scale
    f.flopAt = f.troddenAt = 0
    f.ready = {}
    f.acid = f.acidUntil = f.slimedUntil = f.blindUntil = 0
    f.alive = true
    f.health = build.health
    f.plates = build.plates
    f.burnUntil = f.chillUntil = 0
    f.dashAt =
      f.dashUntil =
      f.shotAt =
      f.mineAt =
      f.turretAt =
      f.cubeAt =
      f.trapAt =
      f.plantAt =
      f.guardAt =
        state.tick
    f.hurtBy = -1
    f.hurtAt = -9999
    f.heldFor = 0
    f.cartYaw = f.cartLeft = null
    f.cartTurn = 0
    f.walked = 0
    rest(f, build)
    f.diveAt = f.tongueAt = state.tick
    f.safeUntil = Math.max(state.tick, state.startsAt) + secs(ROUND.safe)
    this.events.push({ type: 'back', who: f.id, at: [...best] })
  }

  private move(f: Fighter, input: Input, live: boolean) {
    const {
        arena,
        state: { tick },
      } = this,
      build = this.build(f)
    const ice = tick < f.frozenUntil,
      jump = input.jump && !f.held.jump && !ice,
      dash = input.dash && !f.held.dash && !ice,
      tongue = input.tongue && !f.held.tongue && !ice
    f.held.jump = input.jump
    f.held.dash = input.dash
    f.held.tongue = input.tongue
    f.jumpFor = input.jump ? Math.min(60, f.jumpFor + 1) : 0
    f.dashFor = input.dash ? Math.min(60, f.dashFor + 1) : 0
    if (f.under) {
      dig(this, f, input, build, live)
      return
    }
    if (
      live &&
      build.burrow &&
      f.dashFor > BURROW.after &&
      f.grounded &&
      tick >= f.diveAt &&
      !ice &&
      !f.hauled
    ) {
      dive(this, f, build)
      return
    }
    if (live && build.tongue && tongue && tick >= f.tongueAt && !f.hauled) {
      lick(this, f, build)
      if (!f.alive) return
    }
    // On somebody's tongue, one's own or not, that is all there is to it.
    const reeled =
        (f.tongue || f.hauled) &&
        (live && !ice ? reel(this, f, jump) : (f.tongue = f.hauled = null)),
      v = f.velocity
    if (live && dash && !reeled && tick >= f.dashAt) {
      const push = Math.hypot(input.move[0], input.move[1])
      // Whoever pushes a cart goes where the cart goes.
      f.dashWay =
        f.cartYaw !== null
          ? [Math.sin(f.cartYaw), Math.cos(f.cartYaw)]
          : push > 0.2
            ? [input.move[0] / push, input.move[1] / push]
            : [Math.sin(f.yaw), Math.cos(f.yaw)]
      if (!build.blink) f.dashUntil = tick + secs(PACE.dashFor)
      f.dashAt = tick + secs(PACE.dashEvery * build.dash)
      if (!build.blink)
        this.events.push({
          type: 'dash',
          who: f.id,
          at: [...f.at],
          way: [...f.dashWay],
        })
      if (build.trail)
        this.explode(
          plus(f.at, [0, 0.5, 0]),
          1.9 * build.blast,
          16 + 12 * build.trail,
          f.id,
          'blast',
          [f.id],
          { fire: 1 },
          0,
        )
      if (build.blink) blink(this, f, build)
    }
    if (reeled) {
      /* It goes where the tongue goes. */
    } else if (tick < f.dashUntil) {
      v[0] = f.dashWay[0] * PACE.dash
      v[2] = f.dashWay[1] * PACE.dash
      v[1] = Math.max(v[1], 0)
      if (build.trail && tick % 3 === 0)
        this.soak(f, f.at, 0.9, 1.6 + build.trail, { fire: 1 })
    } else {
      const run = ice
          ? 0
          : PACE.run *
            build.pace *
            (tick < f.chillUntil ? 0.5 : 1) *
            (tick < f.shrunkUntil ? SHRUNK.pace : 1) *
            (tick < f.slimedUntil ? WADE.pace : 1),
        go =
          f.cartYaw === null
            ? input.move
            : pushed(f.cartYaw, input.move, 1 + build.steer),
        want: [number, number] = live ? [go[0] * run, go[1] * run] : [0, 0]
      if (f.charge) {
        want[0] *= LEAP.crouch
        want[1] *= LEAP.crouch
      }
      // In a leap somebody steers, and never brakes: what speed they have they keep.
      const flown = f.leap >= 0 && live,
        wish = Math.hypot(...want),
        had = Math.hypot(v[0], v[2])
      if (flown) {
        const k = wish > 0.5 ? Math.max(wish, had) / wish : 0
        want[0] = k ? want[0] * k : v[0]
        want[1] = k ? want[1] * k : v[2]
      }
      const dx = want[0] - v[0],
        dz = want[1] - v[2],
        gap = Math.hypot(dx, dz),
        most =
          (f.cartYaw !== null
            ? CART.push * (1 + build.steer)
            : f.grounded
              ? PACE.ground
              : PACE.air) * DT
      const k = gap > most ? most / gap : 1
      v[0] += dx * k
      v[2] += dz * k
    }
    // Whoever has the legs for it goes down while the button is, and up when it is let go.
    const legs = build.leap > 0 && f.cartYaw === null,
      power = legs ? crouch(f, input, live && !ice && !reeled) : null,
      hop =
        live &&
        !reeled &&
        !ice &&
        (power !== null || (jump && !(legs && f.grounded)))
    if (hop && (f.grounded || power !== null || f.jumps < build.jumps)) {
      if (power !== null) f.grounded = true
      this.events.push({
        type: 'jump',
        who: f.id,
        at: [...f.at],
        again: !f.grounded,
        ...(power ? { power: Math.round(power * 100) / 100 } : {}),
      })
      // Off a ledge without a jump, the first one is spent.
      if (!f.grounded && f.jumps === 0) f.jumps = 1
      if (f.grounded || f.jumps < build.jumps) {
        v[1] =
          (f.grounded ? PACE.jump : PACE.second) *
          (1 + 0.09 * (build.jumps - 1)) *
          (tick < f.slimedUntil ? WADE.jump : 1) *
          (f.cartYaw !== null ? CART.jump : 1)
        f.jumps++
        f.grounded = false
      }
      if (power) spring(f, input, build, power)
    }
    burn(this, f, input, build, live && !reeled && !ice)
    const across = v[0],
      along = v[2]
    const fast = Math.hypot(v[0], v[2])
    // However somebody plays, nobody gets about faster than legs do: real steps are on top of the stick, and there is an end to them.
    const far = Math.hypot(...input.nudge),
      part = far ? Math.min(1, Math.max(0, PACE.lunge - f.walked) / far) : 0
    f.walked = Math.max(0, f.walked + far * part - PACE.walk * DT)
    for (const [dx, dz] of [
      [v[0] * DT, v[2] * DT],
      [input.nudge[0] * part, input.nudge[1] * part],
    ] as const) {
      if (dx && !arena.blocked(f.at[0] + dx, f.at[2], BODY.radius, f.at[1]))
        f.at[0] += dx
      else if (dx) v[0] = 0
      if (dz && !arena.blocked(f.at[0], f.at[2] + dz, BODY.radius, f.at[1]))
        f.at[2] += dz
      else if (dz) v[2] = 0
    }
    // Off a wall again, for whoever is in a leap: the one they went at harder.
    if (f.leap > 0 && live && !f.grounded) {
      const x = v[0] === 0 && across !== 0 ? across : 0,
        z = v[2] === 0 && along !== 0 ? along : 0
      if (x || z)
        kickOff(
          this,
          f,
          Math.abs(x) >= Math.abs(z) ? 0 : 2,
          Math.abs(x) >= Math.abs(z) ? x : z,
        )
    }
    if (
      !this.guessing &&
      tick < (f.ready.thrown ?? 0) &&
      fast > 10 &&
      Math.hypot(v[0], v[2]) < fast * 0.6
    ) {
      f.ready.thrown = 0
      this.events.push({ type: 'slam', who: f.id, at: partOf(f, 1) })
      this.hurt(f, Math.min(34, fast * 1.5), f.thrownBy, 'slam', partOf(f, 1))
      if (!f.alive) return
    }
    const from: Vec3 = [...f.at]
    if (arena.wrap(f.at))
      this.events.push({ type: 'drain', who: f.id, from, to: [...f.at] })
    if (!f.grounded && !reeled) v[1] -= PACE.gravity * DT
    f.at[1] += v[1] * DT
    headFirst(this, f, build)
    // The vault is high; the mouth of a drain is not.
    const top = Math.max(
      0,
      (arena.isDrain(arena.column(f.at[0]), arena.row(f.at[2]))
        ? DRAIN + 0.1
        : CEILING) -
        BODY.height * Math.max(1, f.size),
    )
    if (f.at[1] > top) {
      f.at[1] = top
      v[1] = Math.min(v[1], 0)
    }
    // Whoever is in the middle of a jelly comes up through it.
    const jelly = this.jellied(f)
    if (jelly && f.at[1] < jelly.at[1] - STEP) {
      v[1] = Math.max(v[1], RISES)
      f.grounded = false
    }
    const floor = this.ground(f.at[0], f.at[2], BODY.radius, f.at[1])
    if (f.at[1] <= floor || (f.grounded && f.at[1] - floor < 0.05)) {
      f.at[1] = floor
      if (build.flop && live && v[1] < -FLOP.from && tick >= f.flopAt)
        this.flop(f, -v[1])
      const landed = -v[1],
        thrown = live && jelly?.spring && jelly.owner === f.id && v[1] < -2.5
      if (v[1] <= 0 && !(live && !thrown && rebound(this, f, input, landed))) {
        v[1] = 0
        f.grounded = true
        f.jumps = 0
        f.leap = -1
      }
      if (
        thrown ||
        (live &&
          !jelly &&
          arena.mark(arena.column(f.at[0]), arena.row(f.at[2])) === 'o')
      ) {
        v[1] = thrown ? PACE.spring * 0.9 : PACE.spring
        f.grounded = false
        f.jumps = 1
        this.events.push({ type: 'spring', who: f.id, at: [...f.at] })
      }
    } else f.grounded = false
    if (f.jet) exhaust(this, f, build)
  }
  /** What somebody would stand on here: the maze, or jelly that has set on it. */
  ground(x: number, z: number, radius: number, feet: number) {
    let floor = this.arena.floor(x, z, radius, feet)
    for (const s of this.state.slabs)
      if (
        s.at[1] > floor &&
        s.at[1] <= feet + STEP &&
        Math.hypot(x - s.at[0], z - s.at[2]) <
          slabWide(s, this.state.tick) + radius * 0.4
      )
        floor = s.at[1]
    return floor
  }
  /** The jelly somebody is in or on, if any. */
  private jellied(f: Fighter) {
    return this.state.slabs.find(
      (s) =>
        f.at[1] < s.at[1] + 0.08 &&
        f.at[1] > s.at[1] - s.thick - 0.1 &&
        Math.hypot(f.at[0] - s.at[0], f.at[2] - s.at[2]) <
          slabWide(s, this.state.tick),
    )
  }
  /** Somebody comes down on their belly: worse from higher up, and worse the more of them there is. */
  private flop(f: Fighter, speed: number) {
    const { state } = this,
      build = this.build(f),
      hard = Math.min(9, speed - FLOP.from)
    if (state.phase !== 'live') return
    f.flopAt = state.tick + secs(FLOP.every)
    this.explode(
      plus(f.at, [0, 0.3, 0]),
      (2.9 + 0.28 * hard) *
        (build.artillery && f.leap >= 0 ? 1.3 : 1) *
        (0.6 + 0.4 * f.size) *
        (1 + build.flopWide) *
        build.blast,
      (32 + 5 * hard) * (0.7 + 0.3 * build.flop) * (0.5 + 0.5 * f.size),
      f.id,
      'flop',
      [f.id],
      {},
      0,
    )
  }
  /** The big ones tread on the small ones. */
  private tread() {
    const { state } = this
    if (state.phase !== 'live') return
    for (const f of state.fighters) {
      if (!f.alive || f.under || f.size < TREAD.from) continue
      for (const o of state.fighters) {
        if (
          !o.alive ||
          o === f ||
          o.under ||
          state.tick < o.troddenAt ||
          state.tick < o.safeUntil ||
          f.size < o.size * TREAD.ratio
        )
          continue
        if (
          Math.hypot(f.at[0] - o.at[0], f.at[2] - o.at[2]) >
            BODY.radius * (f.size + o.size) + 0.15 ||
          Math.abs(f.at[1] - o.at[1]) > 1
        )
          continue
        o.troddenAt = state.tick + secs(TREAD.every)
        this.events.push({
          type: 'tread',
          who: o.id,
          by: f.id,
          at: partOf(o, 0.5),
        })
        this.hurt(
          o,
          this.build(f).crush && state.tick < o.shrunkUntil
            ? 999
            : TREAD.damage * f.size,
          f.id,
          'tread',
          partOf(o, 0.9),
        )
      }
    }
  }
  /** What grows back, and what is lying about to help. */
  private mend(f: Fighter) {
    const { state, arena } = this,
      build = this.build(f),
      rested = (state.tick - f.hurtAt) * DT,
      full = this.full(f)
    if (tickBurns(f, state.tick))
      this.hurt(f, f.burnRate * DT, f.burnBy, 'fire', partOf(f, 1))
    if (state.tick < f.acidUntil) {
      f.plates = Math.max(0, f.plates - 16 * f.acid * DT)
      this.hurt(f, (2 + 2 * f.acid) * DT, f.acidBy, 'acid', partOf(f, 1))
    }
    if (!f.alive) return
    if (rested > 6)
      f.health = Math.min(Math.max(full, f.health), f.health + 4 * DT)
    if (rested > 0.7 && build.nurse && build.buds)
      f.health = Math.min(
        Math.max(full, f.health),
        f.health + build.nurse * build.buds * DT,
      )
    if (rested > 4) f.plates = Math.min(build.plates, f.plates + 24 * DT)
    arena.jars.forEach((jar, i) => {
      if (
        state.tick < state.jars[i]! ||
        f.health >= full ||
        Math.hypot(f.at[0] - jar[0], f.at[2] - jar[2]) > JAR.reach ||
        Math.abs(f.at[1] - jar[1]) > 1.5
      )
        return
      state.jars[i] = state.tick + secs(JAR.every)
      f.health = Math.min(full, f.health + JAR.heals)
      this.events.push({ type: 'jar', who: f.id, at: [...jar] })
    })
  }

  /** As healthy as somebody can be just now: what climbed out of somebody is less than they were. */
  full(f: Fighter) {
    return this.build(f).health * (f.molts ? DOLL.health : 1)
  }

  private shoot(f: Fighter, input: Input) {
    const { state } = this
    if (!input.fire) {
      f.heldFor = Math.max(0, f.heldFor - 2)
      return
    }
    f.heldFor = Math.min(secs(2.5), f.heldFor + 1)
    if (state.tick < f.shotAt) return
    const build = this.build(f),
      weapon = WEAPONS[f.weapon],
      brass = 1 + (build.brass * f.heldFor) / secs(2.5)
    // A gun with that many barrels has to get going first.
    const cart = f.cartYaw !== null ? this.cartAim(f, input.muzzle) : null,
      spun = cart ? 0.3 + 0.7 * Math.min(1, f.heldFor / secs(CART.spin)) : 1
    // Nothing goes off oftener than every other step. What is faster than that is worse instead.
    const wait = HZ / (weapon.rate * build.rate * brass * spun),
      worth = Math.max(1, 2 / wait)
    f.shotAt = state.tick + Math.max(2, Math.round(wait))
    f.safeUntil = Math.min(f.safeUntil, state.tick)
    f.shots++
    const every = fireEvery(build),
      fire = every > 0 && f.shots % every === 0
    // Out of the hand, unless the hand is through a wall.
    const chest = partOf(f, 1.3),
      hand = plus(f.at, input.muzzle),
      gap = minus(hand, chest),
      far = length(gap)
    const from = cart
      ? cart.from
      : far > 0.01 && this.arena.trace(chest, unit(gap), far).hit
        ? chest
        : hand
    const scatter = f.weapon === 'scatter',
      count = weapon.pellets + build.pellets * (scatter ? 2 : 1),
      aim = cart ? cart.way : input.aim,
      yaw = Math.atan2(aim[0], aim[2]),
      flat = Math.hypot(aim[0], aim[2])
    for (let i = 0; i < count; i++) {
      // The one in the middle first: it has what only one of them gets.
      const place = i === 0 ? count >> 1 : i <= count >> 1 ? i - 1 : i
      const fan = scatter
          ? 0
          : (place - (count - 1) / 2) * (f.weapon === 'needle' ? 0.05 : 0.075),
        loose = weapon.spread
      const turn = yaw + fan + between(state.dice, -loose, loose),
        up = aim[1] + between(state.dice, -loose, loose)
      const way = unit([Math.sin(turn) * flat, up, Math.cos(turn) * flat])
      this.launch(f, f.weapon, from, way, weapon.speed * build.speed, {
        size: weapon.size * build.size * Math.cbrt(worth),
        damage: weapon.damage * build.damage * worth,
        gravity: weapon.gravity,
        life: weapon.life + build.bounces * 0.35,
        bounces: weapon.bounces + build.bounces,
        pierce: weapon.pierce + build.pierce,
        blast: weapon.blast * build.blast,
        fire,
        quiet: i > 0,
        nth: i,
        more: weapon.gives,
      })
    }
    // A heavy shot is felt.
    if (
      f.weapon === 'glob' ||
      f.weapon === 'rail' ||
      f.weapon === 'bowl' ||
      scatter
    ) {
      f.velocity[0] -= aim[0] * 2.4
      f.velocity[2] -= aim[2] * 2.4
    }
  }
  /** How many more shots somebody can have in the air: as many as anybody, and no more than their share. */
  private room(owner: number) {
    const { state } = this
    let mine = 0,
      others = 0,
      here = 0
    for (const s of state.shots)
      if (s.until > state.tick) {
        if (s.owner === owner) mine++
        else others++
      }
    for (const f of state.fighters) if (f.here) here++
    return Math.min(
      Math.min(LIMITS.each, Math.floor(LIMITS.shots / Math.max(1, here))) -
        mine,
      LIMITS.shots - mine - others,
    )
  }
  /** Lets go of one shot of somebody's, with everything of theirs in it. */
  launch(
    f: Fighter,
    kind: ShotKind,
    at: Vec3,
    way: Vec3,
    speed: number,
    shot: ShotOf,
  ) {
    const { state } = this,
      build = this.build(f),
      by = REACH[kind] ?? 'hand',
      nth = shot.nth ?? 0
    // A giant's shots are a giant's.
    const size = Math.min(
        BIGGEST,
        (shot.fire ? Math.max(shot.size, 0.32) : shot.size) *
          (by === 'any' || kind === 'spore' ? 1 : f.size),
      ),
      weak = state.tick < f.shrunkUntil ? SHRUNK.damage : 1
    if (shot.fire) speed *= 0.86
    if (this.room(f.id) <= 0) {
      // The least of their own makes room: one that came out of another, or else the oldest.
      let least: Shot | undefined
      for (const s of state.shots)
        if (
          s.owner === f.id &&
          s.until > state.tick &&
          (!least || s.gen > least.gen)
        )
          least = s
      if (!least) return
      least.until = 0
      state.shots.splice(state.shots.indexOf(least), 1)
    }
    const parts = partsFor(build, by, shot.fire, shot.more),
      burns = shot.fire || kind === 'glob' || kind === 'meteor'
    for (const [id, amount] of Object.entries(shot.more ?? {}) as [
      keyof Parts,
      number,
    ][])
      if (build[id] && by === 'hand')
        parts[id] = Math.min(PARTS[id].most, build[id] + amount)
    if (kind === 'bowl' && build.gutter)
      parts.puddle = build.gutter + build.puddle
    else if (!burns) delete parts.puddle
    const s: Shot = {
      id: state.nextId++,
      owner: f.id,
      kind,
      at: [...at],
      velocity: times(way, speed),
      size,
      damage: (shot.fire ? shot.damage * 1.15 : shot.damage) * weak,
      gravity: shot.gravity,
      until: state.tick + secs(shot.life),
      born: state.tick,
      parts,
      blast: shot.fire ? Math.max(shot.blast, 1.7 * build.blast) : shot.blast,
      bounces: shot.bounces,
      bounced: 0,
      pierce: shot.pierce,
      split: 0,
      branch: 0,
      trips: 0,
      gen: shot.gen ?? 0,
      pace: shot.pace ?? speed,
      mode: 'fly',
      modeUntil: 0,
      struck: [],
      n: this.stepOf,
    }
    for (const [id, { leave }] of AT.leave)
      if (parts[id]) leave!(this, s, f, parts[id]!, nth)
    s.size = Math.min(BIGGEST, s.size)
    s.blast = Math.min(WIDEST, s.blast)
    state.shots.push(s)
    if (this.behind > 1) this.delayed.push({ shot: s, late: this.behind })
    if (!shot.quiet)
      this.events.push({
        type: 'shot',
        by: f.id,
        kind,
        at: [...at],
        way: [...way],
        fire: shot.fire,
        ...(this.stepOf ? { n: this.stepOf } : {}),
      })
  }
  /** Lets go of a handful: as many as there is room for, each worth as many more as there is not. At the most so many shots come out of one another. */
  brood(
    owner: Fighter,
    count: number,
    gen: number,
    make: (i: number, share: number) => void,
  ) {
    if (this.guessing) return
    const fits =
      gen > LIMITS.gens ? 1 : Math.max(1, Math.min(count, this.room(owner.id)))
    for (let i = 0; i < fits; i++) make(i, count / fits)
  }
  /** Another one like it, going some other way. Where there is no room for one, the first keeps what it would have been; false then. */
  twin(s: Shot, velocity: Vec3, share: number): boolean {
    const { state } = this
    if (this.guessing) return false
    if (s.gen >= LIMITS.gens || this.room(s.owner) <= 0) {
      s.damage *= 1 + 0.6 * share
      this.swell(s, 1.12, 1)
      return false
    }
    s.gen++
    const twin: Shot = {
      ...s,
      id: state.nextId++,
      at: [...s.at],
      velocity,
      damage: s.damage * share,
      struck: [...s.struck],
      n: 0,
    }
    if (s.parts.fire && !s.parts.cluster) {
      const { fire, molten, puddle, ...rest } = s.parts
      twin.parts = rest
      if (s.kind !== 'glob' && !rest.fuse) twin.blast = 0
    }
    state.shots.push(twin)
    return true
  }
  /** One more of a shot that is just leaving, different in so many ways, if there is room for one. */
  another(s: Shot, but: Partial<Shot>) {
    if (this.guessing || this.room(s.owner) <= 1) return
    this.state.shots.push({
      ...s,
      at: [...s.at],
      velocity: [...s.velocity],
      struck: [],
      n: 0,
      ...but,
      id: this.state.nextId++,
    })
  }
  /** Makes a shot this much bigger and this much worse; what it blows up grows along, by less. */
  swell(s: Shot, bigger: number, worse: number) {
    if (s.size >= BIGGEST) return
    const was = s.size
    s.size = Math.min(BIGGEST, s.size * bigger)
    s.damage *= worse
    if (s.blast) s.blast = Math.min(WIDEST, s.blast * Math.sqrt(s.size / was))
  }

  /** Whoever is nearest to a point, not its owner, and in sight. */
  nearest(
    at: Vec3,
    owner: number,
    reach: number,
    not: readonly number[] = [],
  ): Fighter | null {
    let best: Fighter | null = null,
      least = reach
    for (const o of this.state.fighters) {
      if (
        !o.alive ||
        o.id === owner ||
        o.under ||
        not.includes(o.id) ||
        this.state.tick < o.safeUntil
      )
        continue
      const chest = partOf(o, 1.1),
        far = length(minus(chest, at))
      if (far < least && this.arena.sees(at, chest)) {
        least = far
        best = o
      }
    }
    return best
  }
  private fly(s: Shot) {
    const { state, arena } = this
    if (s.until <= state.tick) return
    const owner = this.fighter(s.owner)
    if (!owner) {
      s.until = 0
      return
    }
    for (const [id, { fly }] of AT.fly)
      if (s.parts[id]) {
        fly!(this, s, owner, s.parts[id]!)
        if (s.until <= state.tick) return
      }
    if (s.mode === 'stuck') return
    if (s.mode === 'back') {
      const home = minus(partOf(owner, 1.2), s.at),
        far = length(home)
      if (!owner.alive) {
        s.until = 0
        return
      }
      if (far < 0.9 + s.size * 0.4) {
        // Caught, and thrown again if there is another throw in it.
        if (s.trips <= 0) {
          s.until = 0
          return
        }
        s.mode = 'fly'
        s.born = state.tick
        s.struck = []
        s.velocity = times(owner.aim, s.pace)
      } else s.velocity = times(unit(home), Math.max(s.pace, 24))
    } else if (s.mode === 'fly') s.velocity[1] -= s.gravity * DT
    if (s.parts.puddle && s.kind === 'bowl' && (state.tick - s.born) % 6 === 0)
      this.soak(owner, s.at, 1, s.parts.puddle, { fire: 1 })
    let go = s.velocity
    if (s.mode === 'fly')
      for (const [id, { drift }] of AT.drift)
        if (s.parts[id]) go = plus(go, drift!(this, s, s.parts[id]!))
    // A big ball meets a wall with its side, not with its middle.
    const wide = s.size > 0.3 ? s.size * 0.36 : 0,
      free = s.mode === 'back' || s.mode === 'orbit'
    const steps =
        s.mode === 'orbit'
          ? 1
          : Math.max(1, Math.ceil((length(go) * DT) / 0.3)),
      k = DT / steps
    for (let n = 0; n < steps && s.until > state.tick; n++) {
      if (s.mode !== 'orbit')
        for (const axis of [0, 1, 2] as const) {
          const before = s.at[axis]
          s.at[axis] += go[axis]! * k
          arena.wrap(s.at)
          if (free) continue
          const edge: Vec3 = [...s.at]
          // (Out through a drain it goes by its middle, or it would never fit.)
          if (
            wide &&
            Math.abs(edge[axis] + Math.sign(go[axis]!) * wide) <
              (axis === 0 ? arena.width / 2 : axis === 2 ? arena.depth / 2 : 99)
          )
            edge[axis] += go[axis]! > 0 ? wide : -wide
          if (!arena.solid(...edge)) continue
          s.at[axis] = before
          // Only brushed, on its way round: its own way does not lead into the wall.
          if (go !== s.velocity && go[axis]! * s.velocity[axis]! <= 0) continue
          const normal: Vec3 = [0, 0, 0]
          normal[axis] = go[axis]! > 0 ? -1 : 1
          if (this.meets(s, owner, axis, normal)) return
          if (go !== s.velocity) go = s.velocity
        }
      if (this.strikes(s, owner)) return
    }
    if (s.until - 1 <= state.tick) this.over(s, owner, 'time', [0, 0, 0])
  }
  /** Turns a shot some of the way toward somebody, at the speed it has. */
  lean(s: Shot, prey: Fighter, share: number) {
    const speed = length(s.velocity),
      want = unit(minus(partOf(prey, 1.1), s.at)),
      now = unit(s.velocity)
    if (
      now[0] * want[0] + now[1] * want[1] + now[2] * want[2] < 0.2 &&
      share < 0.3
    )
      return
    s.velocity = plus(
      [0, 0, 0],
      unit(plus(now, minus(want, now), Math.min(1, share))),
      speed,
    )
  }
  /** A shot meets the maze. True when that is the end of its way. */
  private meets(
    s: Shot,
    owner: Fighter,
    axis: 0 | 1 | 2,
    normal: Vec3,
  ): boolean {
    const { state } = this,
      { parts } = s
    // A bowling ball lies on the floor and rolls: only walls count.
    if (s.kind === 'bowl' && axis === 1 && normal[1] > 0) {
      s.velocity[1] = 0
      return false
    }
    if (s.bounces <= 0) {
      this.over(s, owner, 'wall', normal)
      return true
    }
    s.velocity[axis] *= s.gravity > 6 ? -0.72 : -1
    s.bounces--
    s.bounced++
    if (parts.hunt) return false
    s.damage *= 1 + (parts.bounceDamage ?? 0)
    if (parts.snowball) this.swell(s, 1 + parts.snowball, 1)
    // It is a new ball after every wall, for whoever it has hit before.
    if (s.kind === 'bowl') s.struck = []
    const faster = Math.min(
      1 + (parts.bounceSpeed ?? 0),
      78 / (length(s.velocity) || 1),
    )
    if (parts.bounceSpeed && faster > 1) {
      s.velocity = times(s.velocity, faster)
      s.pace = Math.min(78, s.pace * faster)
    }
    this.events.push({
      type: 'bounce',
      at: [...s.at],
      normal,
      kind: s.kind,
      by: s.owner,
      fire: !!parts.fire,
      bounced: s.bounced,
      size: s.size,
    })
    if (parts.molten)
      this.explode(
        s.at,
        s.blast * 0.8,
        s.damage * 0.6,
        s.owner,
        'blast',
        [],
        parts,
        0,
      )
    if (s.split > 0 && !this.guessing) {
      s.split--
      const side = roll(state.dice) < 0.5 ? -1 : 1
      for (let n = 0; n < (parts.pit ? 2 : 1); n++) {
        const turn = between(state.dice, 0.25, 0.6) * (n % 2 ? -side : side),
          [x, y, z] = s.velocity,
          c = Math.cos(turn),
          q = Math.sin(turn),
          way: Vec3 = [x * c + z * q, y, z * c - x * q]
        // The twin must not set out into the wall it came from.
        if (Math.sign(way[axis]) !== normal[axis] && way[axis] !== 0)
          way[axis] *= -1
        if (!this.twin(s, way, parts.pit ? 1 : 0.8)) break
      }
    }
    if (parts.bank) {
      const prey = this.nearest(s.at, s.owner, 18, s.struck)
      if (prey) this.lean(s, prey, 0.3 + 0.3 * parts.bank)
    }
    return false
  }
  /** A shot has come to the end of its way, unless a part of it has other plans. */
  private over(s: Shot, owner: Fighter, how: How, normal: Vec3) {
    for (const [id, { stay }] of AT.stay)
      if (s.parts[id] && stay!(this, s, owner, s.parts[id]!, how, normal))
        return
    if (how === 'wall' || (how === 'time' && s.parts.fuse)) {
      if (s.blast > 0)
        this.explode(
          s.at,
          s.blast,
          s.damage,
          s.owner,
          s.kind === 'glob' || s.parts.fire || s.parts.fuse ? 'blast' : 'shot',
          [],
          s.parts,
          s.parts.puddle ?? 0,
        )
      else
        this.events.push({
          type: 'splat',
          at: [...s.at],
          normal,
          kind: s.kind,
          by: s.owner,
          size: s.size,
        })
    }
    this.finishOff(s, how, normal)
  }
  /** The end of it, and what it leaves. */
  finishOff(s: Shot, how: How, normal: Vec3) {
    s.until = 0
    this.leaves(s, how, normal)
  }
  /** What a shot leaves where it ends, or turns: a handful of little ones, a drain, a cloud, something with teeth. */
  leaves(s: Shot, how: How, normal: Vec3) {
    const owner = this.fighter(s.owner)
    if (!owner || this.guessing) return
    for (const [id, { end }] of AT.end)
      if (s.parts[id]) end!(this, s, owner, s.parts[id]!, how, normal)
  }
  /** Opens a drain in the air. */
  drain(owner: Fighter, from: Vec3, normal: Vec3) {
    const { state } = this
    if (state.holes.length >= LIMITS.holes) state.holes.shift()
    const at = plus(from, normal, 0.7)
    at[1] = Math.max(at[1], this.arena.floor(at[0], at[2], 0.1, at[1]) + 0.9)
    state.holes.push({
      id: state.nextId++,
      owner: owner.id,
      at,
      opened: state.tick,
      until: state.tick + secs(HOLE.lasts),
    })
    this.events.push({ type: 'hole', by: owner.id, at: [...at] })
  }
  /** Puts somebody down somewhere else, not far off, where they fit. */
  elsewhere(o: Fighter, far: number, by: number) {
    const { state, arena } = this,
      from: Vec3 = [...o.at]
    if (this.guessing || state.phase !== 'live') return
    for (let i = 0; i < 24; i++) {
      const turn = roll(state.dice) * Math.PI * 2,
        out = far * between(state.dice, 0.7, 1.3),
        c = arena.column(from[0] + Math.sin(turn) * out),
        r = arena.row(from[2] + Math.cos(turn) * out)
      if (
        c < 1 ||
        r < 1 ||
        c >= arena.columns - 1 ||
        r >= arena.rows - 1 ||
        arena.height(c, r) >= WALL ||
        arena.mark(c, r) === 'o'
      )
        continue
      const to = arena.middle(c, r)
      if (Math.hypot(to[0] - from[0], to[2] - from[2]) < 3) continue
      o.at = to
      o.velocity[1] = Math.max(0, o.velocity[1])
      o.dashUntil = Math.min(o.dashUntil, state.tick)
      this.events.push({ type: 'warp', who: o.id, by, from, to: [...to] })
      return
    }
  }
  /** Moves something that lies about, as far as there is room for it. */
  shove(thing: { at: Vec3 }, step: Vec3) {
    const { arena } = this,
      { at } = thing
    if (step[0] && !arena.blocked(at[0] + step[0], at[2], 0.3, at[1]))
      at[0] += step[0]
    if (step[2] && !arena.blocked(at[0], at[2] + step[2], 0.3, at[1]))
      at[2] += step[2]
    arena.wrap(at)
    at[1] = arena.floor(at[0], at[2], 0.2, at[1])
  }
  /** Grows a little mouth where a shot landed. */
  bitingAt(
    owner: Fighter,
    from: Vec3,
    wall: Vec3,
    most: number,
    bites: number,
  ) {
    const { state, arena } = this,
      floor = arena.floor(from[0], from[2], 0.05, from[1]),
      side = !wall[1] && from[1] - floor < 2.2
    const mine = state.traps.filter((t) => t.owner === owner.id && t.small)
    if (mine.length >= most)
      state.traps.splice(state.traps.indexOf(mine[0]!), 1)
    if (
      state.traps.length >= LIMITS.traps ||
      state.traps.filter((t) => t.small).length >= LIMITS.traps * 0.6
    )
      return
    const at: Vec3 = side
        ? [from[0], clamp(from[1], floor + 0.45, floor + 1.25), from[2]]
        : [from[0], floor, from[2]],
      normal: Vec3 = side ? [...wall] : [0, 1, 0]
    state.traps.push({
      id: state.nextId++,
      owner: owner.id,
      at,
      normal,
      line: side
        ? Math.min(
            3,
            arena.trace(plus(at, normal, 0.05), normal, 3).distance + 0.1,
          )
        : 0,
      armsAt: state.tick + secs(0.5),
      bitAt: -9999,
      health: 15,
      bites,
      small: true,
      until: state.tick + secs(12),
    })
    this.events.push({
      type: 'trap',
      by: owner.id,
      at: [...at],
      normal: [...normal],
    })
  }
  /** Lays jelly where a shot landed: a step on a floor, a ledge on a wall. More of it on what is there already makes that higher and wider. */
  lay(
    owner: Fighter,
    from: Vec3,
    wall: Vec3,
    size: number,
    seconds: number,
    most: number,
    slime: number,
    spring: number,
  ) {
    const { state, arena } = this,
      floor = arena.floor(from[0], from[2], 0.05, from[1]),
      low = !!wall[1] || from[1] - floor < 0.5
    size = Math.min(3.4, size)
    const until = state.tick + secs(seconds),
      near = state.slabs.find(
        (s) =>
          s.owner === owner.id &&
          Math.hypot(s.at[0] - from[0], s.at[2] - from[2]) < s.size &&
          Math.abs(s.at[1] - from[1]) < 0.9,
      )
    if (near) {
      near.until = until
      near.size = Math.min(3.4, near.size + 0.25)
      if (low && near.thick < 2.1) {
        near.at = [near.at[0], near.at[1] + 0.3, near.at[2]]
        near.thick += 0.3
      }
      this.events.push({
        type: 'slab',
        by: owner.id,
        at: [...near.at],
        size: near.size,
      })
      return
    }
    const mine = state.slabs.filter((s) => s.owner === owner.id)
    if (mine.length >= most)
      state.slabs.splice(state.slabs.indexOf(mine[0]!), 1)
    if (state.slabs.length >= LIMITS.slabs) state.slabs.shift()
    const at: Vec3 = low
      ? [from[0], floor + 0.34, from[2]]
      : [
          from[0] + wall[0] * size * 0.55,
          from[1],
          from[2] + wall[2] * size * 0.55,
        ]
    state.slabs.push({
      id: state.nextId++,
      owner: owner.id,
      at,
      size,
      thick: low ? 0.34 : 0.5,
      born: state.tick,
      until,
      slime,
      spring: spring > 0,
    })
    this.events.push({ type: 'slab', by: owner.id, at: [...at], size })
  }
  /** A shot meets somebody, or something they planted. True when that is the end of it. */
  private strikes(s: Shot, owner: Fighter): boolean {
    const { state } = this
    if (this.guessing) return false
    for (const o of state.fighters) {
      if (
        !o.alive ||
        o.id === s.owner ||
        s.struck.includes(o.id) ||
        state.tick < o.safeUntil
      )
        continue
      // Of somebody under the floor there is a heap of earth on it, and that is what to shoot at.
      const scale = o.size,
        y = o.under
          ? o.at[1] + 0.12
          : clamp(s.at[1], o.at[1] + 0.35 * scale, o.at[1] + 1.4 * scale),
        reach =
          (o.under ? BURROW.mound : BODY.radius * scale) + s.size / 2 + 0.05
      if (
        (s.at[0] - o.at[0]) ** 2 +
          (s.at[1] - y) ** 2 +
          (s.at[2] - o.at[2]) ** 2 >
        reach * reach
      )
        continue
      s.struck.push(o.id)
      const cause: Cause =
          s.kind === 'spore'
            ? 'turret'
            : s.kind === 'bud'
              ? 'bud'
              : s.kind === 'meteor'
                ? 'meteor'
                : 'shot',
        dealt = this.hurt(o, s.damage, s.owner, cause, s.at)
      const push = unit(s.velocity),
        hard = s.mode === 'stuck' ? 0 : Math.min(6, s.damage * 0.1)
      o.velocity[0] += push[0] * hard
      o.velocity[2] += push[2] * hard
      if (dealt > 0) {
        this.afflict(o, s.parts, s.owner)
        for (const [id, { hit }] of AT.hit)
          if (s.parts[id]) hit!(this, s, owner, s.parts[id]!, o)
      }
      if (s.blast > 0)
        this.explode(
          s.at,
          s.blast,
          s.damage * 0.7,
          s.owner,
          cause === 'meteor' ? 'meteor' : 'blast',
          [o.id],
          s.parts,
          s.parts.puddle ?? 0,
        )
      else if (s.pierce-- > 0) continue
      this.over(s, owner, 'body', [0, 0, 0])
      return s.until <= state.tick
    }
    for (const t of state.turrets) {
      if (
        t.owner === s.owner ||
        s.struck.includes(t.id) ||
        length(minus(s.at, plus(t.at, [0, 0.55, 0]))) > 0.5 + s.size / 2
      )
        continue
      s.struck.push(t.id)
      t.health -= s.damage
      this.events.push({
        type: 'splat',
        at: [...s.at],
        normal: [0, 1, 0],
        kind: s.kind,
        by: s.owner,
        size: s.size,
      })
      if (s.blast > 0)
        this.explode(
          s.at,
          s.blast,
          s.damage * 0.7,
          s.owner,
          'blast',
          [],
          s.parts,
          s.parts.puddle ?? 0,
        )
      if (s.blast > 0 || s.pierce-- <= 0) {
        s.until = 0
        return true
      }
    }
    // Jelly goes off whoever shoots it. Its owner's shots go through it, until there is somebody beside it worth it.
    for (const c of state.cubes)
      if (
        !c.goesAt &&
        this.boxed(c, s.at, s.size / 2) &&
        (c.owner !== s.owner ||
          (state.tick >= c.armsAt &&
            this.nearest(plus(c.at, [0, 0.6, 0]), c.owner, CUBE.blast * 0.8)))
      ) {
        c.goesAt = state.tick + 2
        s.until = 0
        return true
      }
    for (const t of state.traps) {
      if (
        t.owner === s.owner ||
        s.struck.includes(t.id) ||
        length(minus(s.at, plus(t.at, t.normal, 0.15))) > 0.45 + s.size / 2
      )
        continue
      s.struck.push(t.id)
      t.health -= s.damage
      this.events.push({
        type: 'splat',
        at: [...s.at],
        normal: [...t.normal],
        kind: s.kind,
        by: s.owner,
        size: s.size,
      })
      if (s.blast > 0)
        this.explode(
          s.at,
          s.blast,
          s.damage * 0.7,
          s.owner,
          'blast',
          [],
          s.parts,
          s.parts.puddle ?? 0,
        )
      if (s.blast > 0 || s.pierce-- <= 0) {
        s.until = 0
        return true
      }
    }
    // A mine that is shot goes off, whoever is by.
    for (const m of state.mines)
      if (
        m.owner !== s.owner &&
        !m.goesAt &&
        length(minus(s.at, plus(m.at, [0, 0.1, 0]))) < 0.32 + s.size / 2
      ) {
        m.goesAt = state.tick + 2
        s.until = 0
        return true
      }
    return false
  }
  /** What is in something gets to work on whoever it touched. */
  afflict(o: Fighter, load: Load, by: number) {
    const { tick } = this.state
    if (!o.alive || tick < o.safeUntil) return
    if (load.fire) {
      o.burnUntil = tick + secs(1.6)
      o.burnBy = by
      o.burnRate = 4 + 3 * load.fire
    }
    if (load.chill) {
      if (tick >= o.chillUntil) o.cold = 0
      o.chillUntil = Math.max(o.chillUntil, tick + secs(load.chill))
      if (
        tick >= o.frozenUntil + secs(ICE.again) &&
        ++o.cold > ICE.hits - Math.round(load.chill / 1.4)
      ) {
        o.cold = 0
        o.frozenUntil = tick + secs(ICE.lasts)
        this.events.push({ type: 'frozen', who: o.id, by, at: partOf(o, 1) })
      }
    }
    if (load.acid) {
      o.acid = tick < o.acidUntil ? Math.max(o.acid, load.acid) : load.acid
      o.acidUntil = tick + secs(2 + load.acid)
      o.acidBy = by
    }
    if (load.slime)
      o.slimedUntil = Math.max(
        o.slimedUntil,
        tick + secs(0.7 + 0.5 * load.slime),
      )
  }
  jumpOn(s: Shot, chain: number, from: Fighter) {
    const hit = [from.id]
    let at: Vec3 = partOf(from, 1.1),
      damage = s.damage * 0.55
    for (let i = 0; i < chain; i++) {
      const next = this.nearest(
        at,
        s.owner,
        s.kind === 'bud' && s.parts.far ? 13 : 7.5,
        hit,
      )
      if (!next) {
        // Nobody else about: it goes round and bites the same one again.
        if (!i && from.alive) {
          this.events.push({
            type: 'chain',
            from: plus(at, [
              between(this.state.dice, -1, 1),
              1.2,
              between(this.state.dice, -1, 1),
            ]),
            to: at,
            by: s.owner,
          })
          this.hurt(from, damage * (0.6 + 0.2 * chain), s.owner, 'chain', at)
        }
        return
      }
      const to = partOf(next, 1.1)
      this.events.push({ type: 'chain', from: at, to, by: s.owner })
      if (this.hurt(next, damage, s.owner, 'chain', to) && s.parts.freeze)
        next.chillUntil = Math.max(next.chillUntil, this.state.tick + secs(1.2))
      hit.push(next.id)
      at = to
      damage *= 0.8
    }
  }

  explode(
    at: Vec3,
    size: number,
    damage: number,
    by: number,
    cause: Cause,
    not: readonly number[],
    load: Load,
    puddle: number,
  ) {
    const { state, arena } = this,
      middle: Vec3 = [...at]
    if (this.guessing) return
    const { fire, chill, acid, slime } = load,
      of = fire
        ? 'fire'
        : chill
          ? 'chill'
          : acid
            ? 'acid'
            : slime
              ? 'slime'
              : undefined
    if (++this.booms > LIMITS.booms && state.late.length >= LIMITS.late) {
      // Not even room to wait: the nearest of those that do goes off that much bigger.
      const next = state.late.reduce((a, b) =>
        length(minus(b.at, middle)) < length(minus(a.at, middle)) ? b : a,
      )
      next.size = Math.min(WIDEST, Math.cbrt(next.size ** 3 + size ** 3))
      next.damage = Math.max(next.damage, damage)
      return
    }
    if (this.booms > LIMITS.booms) {
      state.late.push({
        at: middle,
        size,
        damage,
        by,
        cause,
        not: [...not],
        load: {
          ...(fire ? { fire } : {}),
          ...(chill ? { chill } : {}),
          ...(acid ? { acid } : {}),
          ...(slime ? { slime } : {}),
        },
        puddle,
      })
      return
    }
    size = Math.min(WIDEST, size)
    this.events.push({
      type: 'boom',
      at: middle,
      size,
      by,
      cause,
      ...(of ? { of } : {}),
    })
    for (const o of state.fighters) {
      if (!o.alive || not.includes(o.id)) continue
      const chest: Vec3 = o.under ? plus(o.at, [0, 0.3, 0]) : partOf(o, 0.95),
        way = minus(chest, middle),
        far = Math.max(0, length(way) - BODY.radius * o.size)
      if (far > size || !arena.sees(plus(middle, unit(way), 0.05), chest))
        continue
      const share = 1 - (0.55 * far) / size,
        own = o.id === by,
        push = unit(way)
      if (
        this.hurt(o, damage * share * (own ? 0.3 : 1), by, cause, middle) &&
        !own &&
        of
      )
        this.afflict(o, load, by)
      if (state.tick < o.safeUntil && !own) continue
      o.velocity[0] += push[0] * 7 * share
      o.velocity[2] += push[2] * 7 * share
      o.velocity[1] = Math.max(o.velocity[1], (own ? 6.5 : 3.5) * share)
      o.grounded = false
    }
    for (const t of state.turrets)
      if (t.owner !== by && length(minus(t.at, middle)) < size + 0.4)
        t.health -= damage * 0.8
    for (const m of state.mines)
      if (!m.goesAt && m.owner !== by && length(minus(m.at, middle)) < size)
        m.goesAt = state.tick + 6
    for (const c of state.cubes)
      if (!c.goesAt && c.owner !== by && this.boxed(c, middle, size))
        c.goesAt = state.tick + 8
    for (const t of state.traps)
      if (t.owner !== by && length(minus(t.at, middle)) < size + 0.2)
        t.health -= damage * 0.8
    // Flies, gum and whatever hangs about in the air do not survive it either.
    for (const s of state.shots)
      if (
        s.owner !== by &&
        (s.kind === 'fly' || s.mode === 'stuck' || s.mode === 'hang') &&
        length(minus(s.at, middle)) < size
      )
        s.until = Math.min(s.until, state.tick)
    if (puddle > 0)
      this.soak(this.fighter(by), middle, 1.4, puddle, { fire: 1 })
    if (cause === 'meteor') this.strike(middle, by)
  }
  /** Lightning out of what came down from the ceiling. */
  private strike(at: Vec3, by: number) {
    const owner = this.fighter(by)
    if (!owner || !this.build(owner).thunder) return
    const hit: number[] = []
    for (let i = 0; i < 1 + this.build(owner).chain; i++) {
      const next = this.nearest(plus(at, [0, 0.5, 0]), by, 11, hit)
      if (!next) return
      hit.push(next.id)
      this.events.push({
        type: 'chain',
        from: plus(at, [0, 0.5, 0]),
        to: partOf(next, 1.1),
        by,
      })
      this.hurt(next, 16, by, 'chain', partOf(next, 1.1))
    }
  }
  /** Leaves something lying where it does what it does to whoever is in it; `tall` is a cloud, and hangs where it is. */
  soak(
    f: Fighter | undefined,
    at: Vec3,
    size: number,
    seconds: number,
    load: Load,
    tall = 0,
  ) {
    const { state, arena } = this
    if (!f || this.guessing) return
    const floor = arena.floor(at[0], at[2], 0.1, at[1]),
      low = tall ? Math.max(floor, at[1] - tall * 0.6) : floor
    if (!tall && at[1] - floor > 1.3) return
    const kind = Object.keys(load).join(),
      until = state.tick + secs(seconds)
    const near = state.puddles.find(
      (p) =>
        p.owner === f.id &&
        p.tall === tall &&
        Math.hypot(p.at[0] - at[0], p.at[2] - at[2]) < size * 0.5 &&
        Math.abs(p.at[1] - low) < 0.3 + tall * 0.3 &&
        Object.keys(p.load).join() === kind,
    )
    if (near) {
      near.until = Math.max(near.until, until)
      return
    }
    if (state.puddles.length >= LIMITS.puddles) state.puddles.shift()
    state.puddles.push({
      id: state.nextId++,
      owner: f.id,
      at: [at[0], low, at[2]],
      size,
      until,
      tall,
      load: { ...load },
    })
    if (tall)
      this.events.push({
        type: 'cloud',
        by: f.id,
        at: [at[0], low + tall / 2, at[2]],
        size,
        of: Object.keys(load)[0] as keyof Load,
      })
  }

  /** What really got through, after everything they have to say about it. */
  hurt(o: Fighter, amount: number, by: number, cause: Cause, at: Vec3): number {
    const { state } = this,
      build = this.build(o),
      from = this.fighter(by)
    if (
      !o.alive ||
      amount <= 0 ||
      state.phase !== 'live' ||
      state.tick < o.safeUntil ||
      (build.phase && state.tick < o.dashUntil)
    )
      return 0
    // What lies or hangs about does not get through a floor. Whatever hits one does.
    if (o.under && SLOW.has(cause) && cause !== 'flood') return 0
    if (from && from !== o) {
      const { grudge, spurt, leech, overheal } = this.build(from)
      if (grudge && this.foe(from) === o) amount *= 1 + grudge
      if (
        build.guard &&
        build.buds &&
        !SLOW.has(cause) &&
        state.tick >= o.guardAt
      ) {
        o.guardAt = state.tick + secs(6 / build.guard)
        this.events.push({ type: 'guard', who: o.id, at: [...at] })
        return 0
      }
      o.hurtBy = by
      // Behind a cart is a good place to be, and only there: it has one front.
      if (
        o.cartYaw !== null &&
        !SLOW.has(cause) &&
        Math.cos(Math.atan2(at[0] - o.at[0], at[2] - o.at[2]) - o.cartYaw) >
          Math.cos(CART.wide)
      ) {
        amount *= CART.through
        if (state.tick >= (o.ready.clang ?? 0)) {
          o.ready.clang = state.tick + secs(0.12)
          this.events.push({ type: 'clang', who: o.id, at: [...at] })
        }
      }
      // Whoever has grown this round has that much more to get through.
      amount *=
        ((state.tick < o.shrunkUntil ? SHRUNK.takes : 1) *
          (state.tick < o.frozenUntil ? ICE.takes : 1) *
          (state.tick < o.acidUntil ? 1 + 0.15 * o.acid : 1)) /
        (1 + o.swollen)
      const dealt = Math.min(amount, Math.max(0, o.health + o.plates))
      if (from.alive) {
        if (spurt) from.swollen = Math.min(1.2, from.swollen + dealt * spurt)
        if (leech)
          from.health = Math.max(
            from.health,
            Math.min(
              this.full(from) * (1 + overheal),
              from.health + dealt * leech,
            ),
          )
      }
    }
    o.hurtAt = state.tick
    const soaked = Math.min(o.plates, amount),
      slow = SLOW.has(cause)
    if (soaked > 0) {
      o.plates -= soaked
      if (!slow) this.events.push({ type: 'plates', who: o.id, at: [...at] })
    }
    o.health -= amount - soaked
    if (!slow || state.tick % 20 === 0)
      this.events.push({
        type: 'hit',
        who: o.id,
        by,
        at: [...at],
        amount: slow ? amount * 20 : amount,
        cause,
      })
    if (o.under && cause !== 'flood') unearth(this, o, by)
    if (o.health <= 0) this.fall(o, cause)
    return amount
  }
  private fall(o: Fighter, cause: Cause) {
    const { state } = this,
      build = this.build(o),
      by = o.hurtBy !== o.id ? this.fighter(o.hurtBy) : undefined
    rest(o)
    // Not out yet: what is left of them splits, and a smaller one climbs out.
    if (o.molts < build.dolls && cause !== 'flood') {
      o.molts++
      o.swollen = 0
      o.health = this.full(o)
      o.plates = 0
      o.safeUntil = state.tick + secs(DOLL.safe)
      o.burnUntil =
        o.chillUntil =
        o.shrunkUntil =
        o.acidUntil =
        o.slimedUntil =
        o.blindUntil =
          0
      o.frozenUntil = Math.min(o.frozenUntil, state.tick)
      o.dashAt = state.tick
      this.events.push({
        type: 'molt',
        who: o.id,
        by: by?.id ?? o.id,
        at: partOf(o, 0.9),
      })
      return
    }
    o.alive = false
    o.health = 0
    o.falls++
    o.fellAt = state.tick
    if (by?.here) {
      by.splats++
      by.streak++
      by.best = Math.max(by.best, by.streak)
      o.nemesis = by.id
      if (this.build(by).dashBack) by.dashAt = state.tick
    }
    this.events.push({
      type: 'fall',
      who: o.id,
      by: by?.here ? by.id : null,
      cause,
      at: partOf(o, 0.9),
    })
    if (!state.sandbox) {
      o.offer = offerFor(o.taken, state.dice)
      this.events.push({ type: 'offer', who: o.id, offer: [...o.offer] })
    }
    // Judged before they go off: the last of the others takes nobody along.
    this.judge(this.events)
    if (by?.alive && this.build(by).pop)
      this.explode(
        partOf(o, 0.9),
        2.4 + 0.5 * this.build(by).pop,
        26 + 12 * this.build(by).pop,
        by.id,
        'pop',
        [by.id, o.id],
        {},
        0,
      )
  }

  /**
   * What the one button plants next, and from which step on: of all that somebody
   * has grown, whatever has been ready longest. So several take turns, holding the
   * button plants them all, and a page can say beforehand which it will be.
   */
  plants(f: Fighter): { kind: Planted; at: number } | null {
    const build = this.build(f),
      all: { kind: Planted; at: number }[] = []
    if (build.cubes) all.push({ kind: 'cube', at: f.cubeAt })
    if (build.turrets) all.push({ kind: 'turret', at: f.turretAt })
    if (build.traps) all.push({ kind: 'trap', at: f.trapAt })
    if (build.mines) all.push({ kind: 'mine', at: f.mineAt })
    return all.length ? all.reduce((a, b) => (b.at < a.at ? b : a)) : null
  }
  /** Somewhere to put something down, an arm's length ahead or else where somebody stands. */
  private ahead(f: Fighter, far: number, wide: number): Vec3 {
    const { arena } = this,
      at = plus(f.at, [Math.sin(f.yaw) * far, 0, Math.cos(f.yaw) * far])
    const free =
        !arena.blocked(at[0], at[2], wide, f.at[1]) &&
        Math.abs(at[0]) < arena.width / 2 &&
        Math.abs(at[2]) < arena.depth / 2,
      spot: Vec3 = free ? at : [...f.at]
    spot[1] = arena.floor(spot[0], spot[2], 0.2, f.at[1])
    return spot
  }
  /** The one button that plants whatever somebody grows. */
  private deploy(f: Fighter, muzzle: Vec3) {
    const { state } = this,
      build = this.build(f),
      next = this.plants(f),
      { tick } = state
    if (!next || tick < next.at || tick < f.plantAt) return
    f.plantAt = tick + secs(PLANTS)
    // One more than somebody may have out: the oldest makes room.
    const room = <T extends { owner: number; small?: boolean }>(
      list: T[],
      most: number,
      all: number,
    ) => {
      const own = list.filter((o) => o.owner === f.id && !o.small),
        little = list.findIndex((o) => o.small)
      if (list.length >= all && little >= 0) list.splice(little, 1)
      if (own.length >= most) list.splice(list.indexOf(own[0]!), 1)
      return list.length < all
    }
    if (next.kind === 'turret') {
      f.turretAt = tick + secs(everyTurret(build))
      if (!room(state.turrets, build.turrets, LIMITS.turrets)) return
      const at = this.ahead(f, 1.1, 0.35)
      state.turrets.push({
        id: state.nextId++,
        owner: f.id,
        at,
        yaw: f.yaw,
        health: TURRET.health * (1 + 0.5 * build.overtime),
        until: tick + secs(TURRET.lasts + 9 * build.overtime),
        shotAt: tick + secs(0.7),
        prey: -1,
        sawAt: 0,
      })
      this.events.push({ type: 'turret', by: f.id, at: [...at] })
    } else if (next.kind === 'cube') {
      f.cubeAt = tick + secs(CUBE.every)
      if (!room(state.cubes, build.cubes, LIMITS.cubes)) return
      const at = this.ahead(f, 1.7, 0.5)
      state.cubes.push({
        id: state.nextId++,
        owner: f.id,
        at,
        yaw: f.yaw,
        armsAt: tick + secs(CUBE.arm),
        goesAt: 0,
        until: tick + secs(CUBE.lasts),
      })
      this.events.push({ type: 'cube', by: f.id, at: [...at] })
    } else if (next.kind === 'trap') {
      f.trapAt = tick + secs(TRAP.every)
      if (!room(state.traps, build.traps, LIMITS.traps)) return
      const { at, normal, line } = this.trapAt(f, muzzle)
      state.traps.push({
        id: state.nextId++,
        owner: f.id,
        at,
        normal,
        line,
        armsAt: tick + secs(TRAP.arm),
        bitAt: -9999,
        health: TRAP.health,
        bites: TRAP.damage,
        small: false,
        until: 0,
      })
      this.events.push({
        type: 'trap',
        by: f.id,
        at: [...at],
        normal: [...normal],
      })
    } else {
      f.mineAt = tick + secs(MINE.every)
      room(state.mines, build.mines, Infinity)
      const at: Vec3 = [
        f.at[0],
        this.arena.floor(f.at[0], f.at[2], 0.2, f.at[1]),
        f.at[2],
      ]
      state.mines.push({
        id: state.nextId++,
        owner: f.id,
        at,
        armsAt: tick + secs(MINE.arm),
        goesAt: 0,
      })
      this.events.push({ type: 'mine', by: f.id, at: [...at] })
    }
  }
  /** Comes up with somebody who has dug their way there: one more than the button gives, as long as they may have another. */
  plantTurret(f: Fighter, at: Vec3) {
    const { state } = this,
      build = this.build(f),
      own = state.turrets.filter((t) => t.owner === f.id)
    if (own.length >= build.turrets)
      state.turrets.splice(state.turrets.indexOf(own[0]!), 1)
    if (state.turrets.length >= LIMITS.turrets) return
    state.turrets.push({
      id: state.nextId++,
      owner: f.id,
      at: [...at],
      yaw: f.yaw,
      health: TURRET.health * (1 + 0.5 * build.overtime),
      until: state.tick + secs(TURRET.lasts + 9 * build.overtime),
      shotAt: state.tick + secs(0.5),
      prey: -1,
      sawAt: 0,
    })
    this.events.push({ type: 'turret', by: f.id, at: [...at] })
  }
  /** Now and then, for each owner: whether it is time again, and if so not for another so many seconds. */
  due(f: Fighter, what: string, every: number) {
    if (this.state.tick < (f.ready[what] ?? 0)) return false
    f.ready[what] = this.state.tick + secs(every)
    return true
  }
  /** Where a trap would go just now: on the wall somebody points at, if that is close by, and otherwise on the floor ahead. */
  trapAt(f: Fighter, muzzle: Vec3): Pick<Trap, 'at' | 'normal' | 'line'> {
    const { arena } = this,
      hit = arena.trace(plus(f.at, muzzle), f.aim, TRAP.near)
    if (!hit.hit || hit.normal[1] || arena.solid(...plus(f.at, muzzle)))
      return { at: this.ahead(f, 1.2, 0.4), normal: [0, 1, 0], line: 0 }
    // Right up against it: a line is only followed a hand's breadth at a time.
    for (
      let i = 0;
      i < 12 && !arena.solid(...plus(hit.at, hit.normal, -0.02));
      i++
    )
      hit.at = plus(hit.at, hit.normal, -0.02)
    const floor = arena.floor(hit.at[0], hit.at[2], 0.05, f.at[1]),
      at: Vec3 = [
        hit.at[0],
        clamp(hit.at[1], floor + 0.45, floor + 1.25),
        hit.at[2],
      ]
    // Not on the thin air over a ledge.
    if (!arena.solid(...plus(at, hit.normal, -0.3))) at[1] = floor + 0.45
    return {
      at,
      normal: hit.normal,
      line:
        arena.trace(plus(at, hit.normal, 0.05), hit.normal, TRAP.line)
          .distance + 0.1,
    }
  }
  /** Whether something this big around a point is in a cube of jelly. */
  private boxed(c: Cube, at: Vec3, size: number) {
    const x = Math.max(0, Math.abs(at[0] - c.at[0]) - CUBE.wide / 2),
      y = Math.max(
        0,
        Math.abs(at[1] - c.at[1] - CUBE.tall / 2) - CUBE.tall / 2,
      ),
      z = Math.max(0, Math.abs(at[2] - c.at[2]) - CUBE.wide / 2)
    return x * x + y * y + z * z < size * size + 1e-4
  }
  private runCubes() {
    const { state, arena } = this,
      { tick } = state
    for (const c of [...state.cubes]) {
      const owner = this.fighter(c.owner)
      if (!owner) {
        state.cubes.splice(state.cubes.indexOf(c), 1)
        continue
      }
      if (!c.goesAt && tick >= c.until) c.goesAt = tick
      if (c.goesAt) {
        if (tick < c.goesAt) continue
        state.cubes.splice(state.cubes.indexOf(c), 1)
        const build = this.build(owner),
          at = plus(c.at, [0, CUBE.tall / 2, 0])
        this.explode(
          at,
          CUBE.blast * build.blast,
          CUBE.damage + 12 * (build.cubes - 2),
          c.owner,
          'cube',
          [c.owner],
          build.puddle ? { fire: 1 } : {},
          build.puddle,
        )
        if (build.cubeBalls && state.phase === 'live')
          this.brood(owner, build.cubeBalls, 1, (i, share) => {
            const turn =
              ((i + roll(state.dice)) / build.cubeBalls) * Math.PI * 2
            this.launch(
              owner,
              'bit',
              at,
              unit([
                Math.sin(turn),
                between(state.dice, 0.1, 0.7),
                Math.cos(turn),
              ]),
              17,
              {
                size: 0.42 * Math.cbrt(share),
                damage: 15 * share,
                gravity: 10,
                life: 3,
                bounces: 4,
                pierce: 0,
                blast: 0,
                fire: false,
                quiet: true,
                gen: 1,
              },
            )
          })
        continue
      }
      if (tick < c.armsAt || state.phase !== 'live') continue
      let prey: Fighter | undefined,
        least = Infinity
      for (const o of state.fighters) {
        if (!o.alive || o.id === c.owner || o.under || tick < o.safeUntil)
          continue
        const [x, , z] = arena.apart(c.at, o.at),
          far = Math.hypot(x, z)
        if (far < least) {
          least = far
          prey = o
        }
      }
      if (!prey) continue
      if (
        least < CUBE.wide / 2 + BODY.radius * prey.size + 0.12 &&
        prey.at[1] < c.at[1] + CUBE.tall + 0.1 &&
        prey.at[1] + BODY.height * prey.size > c.at[1]
      ) {
        c.goesAt = tick + secs(CUBE.fuse)
        this.events.push({ type: 'armed', at: plus(c.at, [0, 0.5, 0]) })
        continue
      }
      // Down the middle of the lanes, over the ledges, and through the drains.
      const to =
          arena.toward(c.at, prey.at) ?? plus(c.at, arena.apart(c.at, prey.at)),
        x = to[0] - c.at[0],
        z = to[2] - c.at[2],
        far = Math.hypot(x, z)
      if (far < 0.05) continue
      const go = Math.min(far, CUBE.pace * DT),
        next: Vec3 = [
          c.at[0] + (x / far) * go,
          c.at[1],
          c.at[2] + (z / far) * go,
        ]
      arena.wrap(next)
      const floor = arena.height(arena.column(next[0]), arena.row(next[2]))
      if (floor < WALL) {
        next[1] += clamp(floor - next[1], -6 * DT, 4 * DT)
        c.at = next
      }
      c.yaw = Math.atan2(x, z)
    }
  }
  /** Whether somebody is in the way of a trap: over the mouth of one on a floor, or across the line of one on a wall. Whoever jumps high enough is not. */
  private trips(t: Trap, o: Fighter) {
    const { at, normal, line } = t,
      wide = BODY.radius * o.size
    if (o.under && !normal[1]) return false
    if (normal[1])
      return (
        Math.hypot(o.at[0] - at[0], o.at[2] - at[2]) < TRAP.gape + wide * 0.5 &&
        o.at[1] - at[1] < 0.8 &&
        o.at[1] - at[1] > -0.5
      )
    const along = (o.at[0] - at[0]) * normal[0] + (o.at[2] - at[2]) * normal[2],
      beside = Math.abs(
        (o.at[0] - at[0]) * normal[2] - (o.at[2] - at[2]) * normal[0],
      )
    return (
      along > -wide &&
      along < line + wide &&
      beside < wide + 0.12 &&
      o.at[1] < at[1] + 0.05 &&
      o.at[1] + BODY.height * o.size > at[1]
    )
  }
  private runTraps() {
    const { state } = this,
      { tick } = state
    state.traps = state.traps.filter((t) => {
      const gone =
        t.health <= 0 ||
        !this.fighter(t.owner) ||
        (t.until > 0 && state.tick >= t.until)
      if (gone) this.events.push({ type: 'wilt', at: plus(t.at, [0, -0.5, 0]) })
      return !gone
    })
    if (state.phase !== 'live') return
    for (const t of state.traps) {
      if (tick < t.armsAt || tick < t.bitAt + secs(TRAP.chews)) continue
      const owner = this.fighter(t.owner)!,
        o = state.fighters.find(
          (o) =>
            o.alive &&
            o.id !== t.owner &&
            tick >= o.safeUntil &&
            this.trips(t, o),
        )
      if (!o) continue
      t.bitAt = tick
      const build = this.build(owner),
        [x, y, z] = t.normal,
        bitten = partOf(o, y ? 0.3 : 0.95)
      this.events.push({
        type: 'bite',
        by: t.owner,
        who: o.id,
        at: bitten,
        normal: [...t.normal],
      })
      this.hurt(o, t.bites, t.owner, 'trap', bitten)
      if (o.alive && t.small) o.velocity[1] = Math.max(o.velocity[1], 3)
      else if (o.alive) {
        o.velocity[0] += x * TRAP.across
        o.velocity[2] += z * TRAP.across
        o.velocity[1] = Math.max(o.velocity[1], y ? TRAP.up : 4)
        o.grounded = false
        o.dashUntil = Math.min(o.dashUntil, tick)
      }
      if (build.trapFire && !t.small)
        this.explode(
          plus(t.at, t.normal, 0.9),
          2.4 * build.blast,
          24,
          t.owner,
          'trap',
          [o.id, owner.id],
          { fire: 2 },
          2.5 + build.puddle,
        )
      if (build.trapFire && o.alive)
        this.afflict(o, { fire: t.small ? 1 : 2 }, t.owner)
    }
  }
  private runMines() {
    const { state } = this
    for (const m of [...state.mines]) {
      if (!m.goesAt) {
        if (state.tick < m.armsAt) continue
        const near = state.fighters.some(
          (o) =>
            o.alive &&
            o.id !== m.owner &&
            state.tick >= o.safeUntil &&
            length(minus(plus(o.at, [0, 0.3, 0]), m.at)) < MINE.reach &&
            this.arena.sees(plus(m.at, [0, 0.3, 0]), partOf(o, 0.9)),
        )
        if (near) {
          m.goesAt = state.tick + secs(MINE.fuse)
          this.events.push({ type: 'armed', at: [...m.at] })
        }
        continue
      }
      if (state.tick < m.goesAt) continue
      state.mines.splice(state.mines.indexOf(m), 1)
      const owner = this.fighter(m.owner)
      if (!owner) continue
      const build = this.build(owner),
        at = plus(m.at, [0, 0.35, 0]),
        hot = !!build.mineFire
      this.explode(
        at,
        MINE.blast * build.blast,
        MINE.damage,
        m.owner,
        'mine',
        [],
        hot ? { fire: 1 } : {},
        hot ? 2.5 + build.puddle : 0,
      )
      if (build.mineBits)
        this.brood(owner, build.mineBits, 1, (i, share) => {
          const turn = ((i + roll(state.dice)) / build.mineBits) * Math.PI * 2
          this.launch(
            owner,
            'bit',
            at,
            unit([Math.sin(turn) * 0.8, 1, Math.cos(turn) * 0.8]),
            8,
            {
              size: 0.26 * Math.cbrt(share),
              damage: 30 * share,
              gravity: 14,
              life: 2.4,
              bounces: 1,
              pierce: 0,
              blast: 1.9 * build.blast,
              fire: false,
              quiet: true,
              gen: 1,
            },
          )
        })
    }
  }
  private runTurrets() {
    const { state } = this
    state.turrets = state.turrets.filter((t) => {
      const gone = t.health <= 0 || state.tick >= t.until
      if (gone) this.events.push({ type: 'wilt', at: [...t.at] })
      return !gone
    })
    if (state.phase !== 'live') return
    for (const t of state.turrets) {
      const owner = this.fighter(t.owner)!,
        eye = plus(t.at, [0, 0.85, 0]),
        prey =
          (state.tick + t.id) % 6 === 0 || t.prey >= 0
            ? this.nearest(eye, t.owner, TURRET.reach)
            : null
      if (!prey) {
        t.prey = -1
        continue
      }
      // It has to notice somebody first.
      if (t.prey !== prey.id) {
        t.prey = prey.id
        t.sawAt = state.tick
      }
      const build = this.build(owner),
        speed = 34,
        way = minus(partOf(prey, 1.05), eye),
        soon = length(way) / speed
      const aim = unit(
        plus(way, [prey.velocity[0], 0, prey.velocity[2]], soon * 0.6),
      )
      t.yaw = Math.atan2(aim[0], aim[2])
      if (state.tick < t.shotAt || state.tick - t.sawAt < secs(TURRET.notices))
        continue
      t.shotAt =
        state.tick + Math.round(HZ / (TURRET.rate * (1 + 0.5 * build.overtime)))
      const loose = 0.035,
        aimed = unit([
          aim[0] + between(state.dice, -loose, loose),
          aim[1] + between(state.dice, -loose, loose),
          aim[2] + between(state.dice, -loose, loose),
        ])
      const every = fireEvery(build),
        fire = every > 0 && roll(state.dice) < 1 / every
      this.launch(owner, 'spore', plus(eye, aimed, 0.45), aimed, speed, {
        size: 0.16 * Math.sqrt(build.size),
        damage: TURRET.damage * build.damage * (0.75 + 0.25 * build.turrets),
        gravity: 0,
        life: 1.4,
        bounces: build.bounces + build.turretBounces,
        pierce: 0,
        blast: 0,
        fire,
      })
    }
  }
  private runBuds() {
    const { state } = this
    if (state.phase !== 'live') return
    for (const f of state.fighters) {
      const build = this.build(f)
      if (!f.alive || !build.buds) continue
      for (let i = 0; i < build.buds; i++) {
        if (state.tick < f.budAt[i]!) continue
        const at = budAt(f, i, build.buds, state.tick),
          prey = this.arena.solid(...at)
            ? null
            : this.nearest(at, f.id, BUD.reach)
        f.budAt[i] =
          state.tick +
          (prey ? Math.round(HZ / (BUD.rate * (1 + 0.5 * build.overtime))) : 8)
        if (!prey) continue
        const way = unit(minus(partOf(prey, 1.05), at))
        this.launch(f, 'bud', at, way, 30, {
          size: 0.12 * Math.sqrt(build.size),
          damage: BUD.damage * build.damage,
          gravity: 0,
          life: 1.2,
          bounces: build.bounces,
          pierce: 0,
          blast: 0,
          fire: false,
        })
      }
    }
  }
  /** A drain pulls everybody but its owner, less from further off and never faster than somebody can run; then it lets go of everything at once. */
  private runHoles() {
    const { state } = this
    for (const h of [...state.holes]) {
      const owner = this.fighter(h.owner)
      if (state.tick >= h.until || !owner) {
        state.holes.splice(state.holes.indexOf(h), 1)
        if (!owner) continue
        const build = this.build(owner),
          hot = !!build.volcano
        this.explode(
          h.at,
          HOLE.blast * build.blast,
          (HOLE.damage + 8 * build.hole) * (hot ? 2 : 1),
          h.owner,
          'hole',
          [h.owner],
          hot ? { fire: 2 } : {},
          hot ? 2.5 + build.puddle : 0,
        )
        continue
      }
      for (const o of state.fighters) this.pull(h, o)
    }
  }
  /** One step nearer to a drain that hangs open, for whoever is near it. */
  private pull(h: Hole, o: Fighter) {
    const { state, arena } = this
    if (!o.alive || o.id === h.owner || o.under || state.tick < o.safeUntil)
      return
    const way = arena.apart(o.at, h.at),
      far = Math.hypot(way[0], way[2])
    if (far > HOLE.reach || far < 0.3 || !arena.sees(h.at, partOf(o, 1))) return
    const go = Math.min(far, HOLE.pull * (1 - (0.6 * far) / HOLE.reach) * DT),
      dx = (way[0] / far) * go,
      dz = (way[2] / far) * go
    if (!arena.blocked(o.at[0] + dx, o.at[2], BODY.radius, o.at[1]))
      o.at[0] += dx
    if (!arena.blocked(o.at[0], o.at[2] + dz, BODY.radius, o.at[1]))
      o.at[2] += dz
    const from: Vec3 = [...o.at]
    if (arena.wrap(o.at))
      this.events.push({ type: 'drain', who: o.id, from, to: [...o.at] })
  }
  private runFires() {
    const { state } = this
    state.puddles = state.puddles.filter((p) => p.until > state.tick)
    if (state.phase !== 'live') return
    for (const p of state.puddles)
      for (const o of state.fighters) {
        if (
          !o.alive ||
          o.id === p.owner ||
          o.under ||
          state.tick < o.safeUntil ||
          Math.hypot(o.at[0] - p.at[0], o.at[2] - p.at[2]) > p.size + 0.2
        )
          continue
        if (
          p.tall
            ? o.at[1] > p.at[1] + p.tall ||
              o.at[1] + BODY.height * o.size < p.at[1]
            : Math.abs(o.at[1] - p.at[1]) >= 0.6
        )
          continue
        const { fire, chill, acid, slime, gas } = p.load,
          { tick } = state
        if (fire) {
          o.burnUntil = Math.max(o.burnUntil, tick + 12)
          o.burnBy = p.owner
          o.burnRate = Math.max(o.burnRate, 13)
        }
        if (chill) o.chillUntil = Math.max(o.chillUntil, tick + 20)
        if (acid) {
          o.acid = tick < o.acidUntil ? Math.max(o.acid, acid) : acid
          o.acidUntil = Math.max(o.acidUntil, tick + 30)
          o.acidBy = p.owner
        }
        if (slime) o.slimedUntil = Math.max(o.slimedUntil, tick + 14)
        if (gas) this.hurt(o, 9 * gas * DT, p.owner, 'gas', partOf(o, 1.2))
      }
  }
  /** Jelly holds on to whoever stands in it and did not lay it, if there is slime in it. */
  private runSlabs() {
    const { state } = this
    if (!state.slabs.length) return
    state.slabs = state.slabs.filter((s) => s.until > state.tick)
    for (const f of state.fighters) {
      const on = f.alive ? this.jellied(f) : undefined
      if (on?.owner === f.id)
        f.health = Math.min(Math.max(this.full(f), f.health), f.health + 7 * DT)
      if (on?.slime && on.owner !== f.id)
        f.slimedUntil = Math.max(
          f.slimedUntil,
          state.tick + secs(0.25 + 0.15 * on.slime),
        )
    }
  }
}
const shift = (f: Fighter, by: number) => {
  f.dashAt += by
  f.dashUntil += by
  f.shotAt += by
  f.diveAt += by
  f.tongueAt += by
  if (f.under) f.under += by
  if (f.tongue) f.tongue.until += by
  if (f.hauled) f.hauled.until += by
}
const tickBurns = (f: Fighter, tick: number) => {
  if (tick >= f.burnUntil) {
    f.burnRate = 0
    return false
  }
  return true
}
/** Where a buddy hangs about: round its owner, a little above the shoulder. */
export function budAt(
  f: Pick<Fighter, 'at' | 'id' | 'size'>,
  index: number,
  count: number,
  tick: number,
): Vec3 {
  const turn = tick * 0.035 + (index / Math.max(1, count)) * Math.PI * 2
  const wide = 0.95 * (0.5 + 0.5 * f.size)
  return [
    f.at[0] + Math.sin(turn) * wide,
    f.at[1] + 0.35 + 1.4 * f.size + 0.14 * Math.sin(tick * 0.07 + index * 2),
    f.at[2] + Math.cos(turn) * wide,
  ]
}
