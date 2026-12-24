// One shift: what has been done, what a hand or an instrument does to what it touches, and what
// comes next. No clock but the one it is given, no picture, no sound: it answers with the name of
// what happened, and the ward (game.ts) acts that out. There is no way to lose, and nothing
// that has been done is ever undone; a wrong idea gets an answer of its own.
import { CALL, EGG_SONG } from './sheets'
import type { SheetId } from './sheets'
import type { Tool } from './tools'

/** What is left to do, in the order a shift usually goes. Some of it can be done early. */
export const STEPS = [
  'hello',
  'open',
  'drain',
  'wake',
  'hold',
  'egg',
  'scale',
  'brood',
  'cradle',
  'tune',
  'twist',
  'tickle',
  'punch',
  'thief',
  'call',
  'mallet',
  'bonk',
  'gather',
  'heart',
  'spark',
  'load',
  'levers',
  'key',
  'pour',
  'burp',
  'party',
] as const
export type Step = (typeof STEPS)[number]
/** The page of the chart that shows a step. */
export const PAGE_OF: Record<Step, SheetId> = {
  hello: 'open',
  open: 'open',
  drain: 'egg',
  wake: 'egg',
  hold: 'egg',
  egg: 'egg',
  scale: 'pouch',
  brood: 'pouch',
  cradle: 'hatch',
  tune: 'hatch',
  twist: 'hatch',
  tickle: 'hatch',
  punch: 'hatch',
  thief: 'round-up',
  call: 'round-up',
  mallet: 'amok',
  bonk: 'amok',
  gather: 'amok',
  heart: 'remix',
  spark: 'remix',
  load: 'remix',
  levers: 'remix',
  key: 'return',
  pour: 'return',
  burp: 'return',
  party: 'return',
}
export const BABIES = 12
/** The tile that rings hollow. */
export const HOLLOW = 2

export type Target =
  | 'greeting'
  | 'lobe'
  | 'hatch'
  | 'drum'
  | 'gland'
  | 'lantern'
  | 'bloom'
  | 'belly'
  | 'mother'
  | 'pouch'
  | 'rib'
  | 'nose'
  | 'key'
  | 'dennis'
  | 'dennis-hand'
  | 'egg'
  | 'tray'
  | 'crevice'
  | 'baby'
  | 'jar'
  | 'jar-lid'
  | 'jar-body'
  | 'tile'
  | 'fuse'
  | 'socket'
  | 'machine'
  | 'lever'
  | 'jug'
  | 'chart'
  | 'horn'
  | 'monitor'
  | 'door'
  | 'junk'
  | 'window'
export type Verb =
  | 'prod'
  | 'pull'
  | 'tickle'
  | 'punch'
  | 'squeeze'
  | 'turn'
  | 'zap'
  | 'suck'
  | 'blow'
  | 'grab'
  | 'put'
export type Act = {
  verb: Verb
  on: Target
  /** Which rib, tile or lever. */ index?: number
  /** Which baby, and whether it is out cold. */ baby?: number
  asleep?: boolean
  with?:
    | Tool
    | 'hand'
    | 'egg'
    | 'fuse'
    | 'jug'
    | 'jar'
    | 'baby'
    | 'junk'
    | 'dennis'
    | 'hose'
  /** The Stimulator's, 1 to 3. */ setting?: number
  /** Seconds of it, for what takes a while. */ dt?: number
  by?: string
}

export type EggAt = 'deep' | 'out' | 'pouch' | 'hatched'
export type State = {
  version: 1
  seed: number
  time: number
  since: number
  hello: boolean
  /** Seconds for which she is still giggling and everything is loose. */
  loose: number
  giggle: number
  /** Whether the Speculator is in her, and how far it has been cranked. */
  pried: boolean
  cranks: number
  opened: boolean
  /** Bags of goo in her, in the Extractoplasm and in Dennis. */
  goo: number
  sac: number
  pouchGoo: number
  lit: boolean
  drum: boolean
  gland: string | null
  held: boolean
  egg: EggAt
  tugs: number
  ripe: number
  /** Notes played lately, lowest 1 to 8; a sharp is a half more. */
  notes: number[]
  ladder: number
  scale: boolean
  /** The Speculator, upside down on the tray. */
  cradle: boolean
  onTray: boolean
  tuned: boolean
  twisted: number
  tickled: number
  thief: 'none' | 'hiding' | 'loose' | 'caught'
  called: boolean
  /** The Lullaby has been handed over, and how many it has put to sleep that are not in the vessel yet. */
  mallet: boolean
  asleep: number
  inJar: number
  lid: boolean
  gathered: boolean
  tile: boolean
  fuse: 'wall' | 'out' | 'in'
  power: boolean
  inMachine: number
  levers: [string | null, string | null]
  blend: number
  unlocked: number
  poured: number
  /** What was poured has settled, loudly. */ burped: boolean
  done: boolean
  /** What the brood is like, by how it was kept: what was done to it most while it ripened. */
  kept: { tickle: number; punch: number; music: number }
  found: string[]
  /** Time spent on each step, for tuning. */
  spent: Partial<Record<Step, number>>
}
export type Mood = 'giggly' | 'rowdy' | 'musical' | 'sweet'

export const fresh = (seed = 1): State => ({
  version: 1,
  seed,
  time: 0,
  since: 0,
  hello: false,
  loose: 0,
  giggle: 0,
  pried: false,
  cranks: 0,
  opened: false,
  goo: 3,
  sac: 0,
  pouchGoo: 0,
  lit: false,
  drum: false,
  gland: null,
  held: false,
  egg: 'deep',
  tugs: 0,
  ripe: 0,
  notes: [],
  ladder: 0,
  scale: false,
  cradle: false,
  onTray: false,
  tuned: false,
  twisted: 0,
  tickled: 0,
  thief: 'none',
  called: false,
  mallet: false,
  asleep: 0,
  inJar: 0,
  lid: true,
  gathered: false,
  tile: false,
  fuse: 'wall',
  power: false,
  inMachine: 0,
  levers: [null, null],
  blend: 0,
  unlocked: 0,
  poured: 0,
  burped: false,
  done: false,
  kept: { tickle: 0, punch: 0, music: 0 },
  found: [],
  spent: {},
})
/** Seconds that Dennis takes, and that the machine does. */
export const RIPE = 22,
  BLEND = 9,
  POUR = 3.2

export class Shift {
  s: State
  constructor(state: State = fresh()) {
    this.s = state
  }
  get step(): Step {
    const s = this.s
    if (!s.hello) return 'hello'
    if (s.egg === 'deep')
      return !s.opened
        ? 'open'
        : s.goo > 0
          ? 'drain'
          : !s.lit
            ? 'wake'
            : !(s.gland && s.held)
              ? 'hold'
              : 'egg'
    if (!s.scale) return 'scale'
    if (s.ripe < 1) return 'brood'
    if (s.egg !== 'hatched')
      return !(s.cradle && s.onTray)
        ? 'cradle'
        : !s.tuned
          ? 'tune'
          : s.twisted < 1
            ? 'twist'
            : s.tickled < 1
              ? 'tickle'
              : 'punch'
    if (s.thief !== 'caught') return 'thief'
    if (!s.called) return 'call'
    if (!s.gathered)
      return s.inJar >= BABIES
        ? 'gather'
        : !s.mallet
          ? 'mallet'
          : s.asleep + s.inJar < BABIES
            ? 'bonk'
            : 'gather'
    if (s.fuse !== 'in') return 'heart'
    if (!s.power) return 'spark'
    if (s.inMachine < BABIES) return 'load'
    if (s.blend <= 0) return 'levers'
    if (s.unlocked < 1) return 'key'
    if (s.poured < 1) return 'pour'
    return s.burped || s.done ? 'party' : 'burp'
  }
  get done() {
    return this.s.done
  }
  get mood(): Mood {
    const { tickle, punch, music } = this.s.kept,
      most = Math.max(tickle, punch, music)
    return most < 0.6
      ? 'sweet'
      : most === music
        ? 'musical'
        : most === tickle
          ? 'giggly'
          : 'rowdy'
  }
  private find(what: string) {
    if (!this.s.found.includes(what)) this.s.found.push(what)
  }

  /** Time goes by. Answers with whatever came of it alone. */
  tick(dt: number): string[] {
    const s = this.s,
      out: string[] = [],
      step = this.step
    s.time += dt
    s.since += dt
    s.spent[step] = (s.spent[step] ?? 0) + dt
    s.giggle = Math.max(0, s.giggle - dt * 0.8)
    if (s.loose > 0) {
      s.loose = Math.max(0, s.loose - dt)
      if (!s.loose && !s.pried) out.push('hatch-shuts')
    }
    if (s.egg === 'pouch' && s.scale && s.pouchGoo > 0 && s.ripe < 1) {
      s.ripe = Math.min(1, s.ripe + dt / RIPE)
      if (s.ripe === 1) out.push('ripe')
    }
    if (
      s.levers[0] &&
      s.levers[1] &&
      s.power &&
      s.inMachine >= BABIES &&
      s.blend <= 0
    ) {
      s.blend = 0.001
      out.push('blend-starts')
    }
    if (s.blend > 0 && s.blend < 1) {
      s.blend = Math.min(1, s.blend + dt / BLEND)
      if (s.blend === 1) {
        s.levers = [null, null]
        out.push('blend-done')
      }
    }
    if (this.step !== step) s.since = 0
    return out
  }

  /** Somebody does something to something. */
  act(a: Act): string {
    const before = this.step,
      answer = this.answer(a)
    if (this.step !== before) this.s.since = 0
    return answer
  }
  private answer(a: Act): string {
    const s = this.s,
      dt = a.dt ?? 0.25,
      hand = !a.with || a.with === 'hand'
    if (!s.hello && a.on !== 'door') {
      if (
        ['mother', 'greeting', 'belly', 'dennis', 'dennis-hand'].includes(a.on)
      ) {
        s.hello = true
        return 'hello'
      }
    }
    // Full to the brim. One good pat, anywhere she is round, and everything settles.
    if (
      s.poured >= 1 &&
      !s.done &&
      a.verb === 'punch' &&
      ['belly', 'mother', 'hatch', 'drum', 'lobe', 'lantern', 'bloom'].includes(
        a.on,
      )
    ) {
      s.burped = s.done = true
      return 'mother-burps'
    }
    switch (a.on) {
      case 'greeting':
        return 'high-five'
      case 'lobe':
        if (a.verb === 'tickle') {
          s.giggle += dt * (hand ? 1.6 : 3)
          if (s.giggle > 1.5) {
            s.giggle = 1.5
            const was = s.loose
            s.loose = hand ? 7 : 12
            return was ? 'giggle' : 'hatch-loosens'
          }
          return 'giggle'
        }
        return a.verb === 'punch'
          ? 'lobe-swings'
          : a.verb === 'pull'
            ? 'lobe-stretches'
            : a.verb === 'zap'
              ? 'lobe-honks'
              : 'lobe-prodded'
      case 'hatch':
        return this.hatch(a, dt)
      case 'drum':
        if (a.verb === 'punch') {
          if (s.drum) return 'drum-booms'
          s.drum = true
          return 'drum-pops'
        }
        return a.verb === 'tickle'
          ? 'drum-purrs'
          : a.verb === 'zap'
            ? 'drum-rolls'
            : 'drum-taps'
      case 'gland':
        if (!s.drum) return 'nothing'
        if (a.verb === 'pull' || a.verb === 'grab') {
          s.gland = a.by ?? 'hand'
          s.held = true
          return a.with === 'dennis' ? 'dennis-holds-gland' : 'gland-held'
        }
        if (a.verb === 'punch') {
          if (s.gland !== 'dennis') {
            s.drum = false
            s.gland = null
            s.held = false
          }
          return 'gland-retreats'
        }
        return 'gland-wobbles'
      case 'lantern':
        if (a.verb === 'zap') {
          if ((a.setting ?? 1) > 1)
            return a.setting === 2 ? 'lantern-raspberry' : 'lantern-balloons'
          if (s.lit) return 'lantern-hums'
          s.lit = true
          return 'lantern-lights'
        }
        return a.verb === 'punch'
          ? 'lantern-rings'
          : a.verb === 'tickle'
            ? 'lantern-flickers'
            : 'lantern-asleep'
      case 'bloom':
        if (s.unlocked >= 1) {
          if (a.with === 'jug' && s.blend >= 1 && s.poured < 1) {
            s.poured = Math.min(1, s.poured + dt / POUR)
            return s.poured === 1 ? 'poured' : 'pouring'
          }
          return a.with && !hand ? 'bloom-spits' : 'bloom-sighs'
        }
        if (a.with === 'dennis') {
          s.unlocked = Math.min(1, s.unlocked + dt / 1.1)
          return s.unlocked === 1 ? 'bloom-opens' : 'bloom-turning'
        }
        return a.with === 'jug'
          ? 'bloom-locked'
          : a.verb === 'tickle'
            ? 'bloom-sneezes'
            : 'bloom-locked'
      case 'belly':
      case 'mother':
        return a.verb === 'tickle'
          ? 'mother-laughs'
          : a.verb === 'punch'
            ? a.with === 'lullaby'
              ? 'mother-glares'
              : 'mother-unmoved'
            : a.verb === 'zap'
              ? 'mother-hair'
              : a.verb === 'suck'
                ? 'mother-kiss'
                : a.verb === 'blow'
                  ? 'mother-ripples'
                  : 'mother-pats'
      case 'pouch':
        return this.pouch(a)
      case 'rib':
        return 'rib'
      case 'nose':
        return s.thief === 'none' || (s.thief === 'caught' && !s.called)
          ? 'honk'
          : 'honk-calls'
      case 'key':
        return a.verb === 'pull' || a.verb === 'grab' ? 'key-led' : 'key-curls'
      case 'dennis':
        if (s.egg === 'pouch' && s.ripe < 1) {
          if (a.verb === 'tickle') {
            s.kept.tickle += dt
            s.ripe = Math.min(0.998, s.ripe + dt * 0.03)
          }
          if (a.verb === 'punch') s.kept.punch += 1
        }
        return a.verb === 'tickle'
          ? 'dennis-giggles'
          : a.verb === 'punch'
            ? 'dennis-faints'
            : a.verb === 'zap'
              ? 'dennis-stripes'
              : 'dennis-calms'
      case 'dennis-hand':
        return a.verb === 'pull' || a.verb === 'grab'
          ? 'dennis-led'
          : 'dennis-shakes'
      case 'egg':
        return this.eggy(a, dt)
      case 'tray':
        if (a.with === 'speculator') {
          s.cradle = true
          if (s.pried) {
            s.pried = false
            s.cranks = 0
          }
          return 'cradled'
        }
        if (a.with === 'egg') {
          s.onTray = true
          return s.cradle ? 'egg-settles' : 'egg-rolls-off'
        }
        return 'tray-rings'
      case 'crevice':
        if (s.thief !== 'hiding')
          return a.verb === 'blow' ? 'dust' : 'crevice-dark'
        if (a.verb === 'tickle' || a.verb === 'blow') {
          s.thief = 'loose'
          return a.verb === 'blow' ? 'thief-blown' : 'thief-lured'
        }
        return a.verb === 'punch' ? 'thief-knocks-back' : 'thief-giggles'
      case 'baby':
        if (a.with === 'lullaby' && a.verb === 'punch') {
          if (a.asleep || !s.called || s.gathered) return 'baby-bounces'
          s.asleep = Math.min(BABIES - s.inJar, s.asleep + 1)
          return 'baby-sleeps'
        }
        if (a.verb === 'suck') return a.asleep ? 'baby-sucked' : 'baby-slips'
        return a.verb === 'tickle'
          ? 'baby-squeaks'
          : a.verb === 'punch'
            ? 'baby-bounces'
            : a.verb === 'zap'
              ? 'baby-buzzes'
              : a.verb === 'blow'
                ? 'baby-tumbles'
                : 'baby-stares'
      case 'jar-lid':
        if (s.gathered) return 'jar-content'
        if (
          a.verb === 'tickle' ||
          a.verb === 'zap' ||
          a.verb === 'suck' ||
          a.verb === 'blow'
        )
          return 'jar-rattles'
        s.lid = !s.lid
        return this.gather() ?? (s.lid ? 'lid-shuts' : 'lid-opens')
      case 'jar':
        if (a.with === 'baby' || a.with === 'hose') {
          if (a.with === 'baby') s.lid = false
          s.inJar = Math.min(BABIES, s.inJar + 1)
          if (a.asleep) s.asleep = Math.max(0, s.asleep - 1)
          if (s.thief === 'loose') s.thief = 'caught'
          return 'baby-in'
        }
        return 'jar-rattles'
      case 'jar-body':
        return 'jar-rattles'
      case 'tile':
        if (a.verb !== 'punch') return 'tile-taps'
        if (a.index !== HOLLOW) return 'tile-solid'
        if (s.tile) return 'tile-open'
        s.tile = true
        if (s.fuse === 'wall') s.fuse = 'out'
        return 'tile-falls'
      case 'fuse':
        return a.verb === 'zap' ? 'fuse-jumps' : 'fuse-beats'
      case 'socket':
      case 'machine':
        if (a.with === 'fuse') {
          s.fuse = 'in'
          return 'fuse-in'
        }
        if ((a.with === 'jar' || a.with === 'baby') && s.power) {
          if (s.inMachine >= BABIES) return 'machine-full'
          return 'machine-takes'
        }
        if (a.with === 'jar' || a.with === 'baby') return 'machine-dead'
        if (a.verb === 'zap') {
          if (s.power) return 'machine-hiccups'
          if (s.fuse !== 'in') return 'machine-empty'
          if ((a.setting ?? 1) < 3)
            return a.setting === 2 ? 'machine-snores' : 'machine-tickled'
          s.power = true
          return 'machine-wakes'
        }
        return a.verb === 'punch'
          ? 'machine-dents'
          : a.with === 'junk'
            ? 'machine-spits'
            : s.power
              ? 'machine-purrs'
              : 'machine-dead'
      case 'lever': {
        const i = (a.index ?? 0) as 0 | 1
        if (a.verb === 'pull' || a.verb === 'grab') {
          const was = s.levers[i]
          s.levers[i] = a.by ?? 'hand'
          return was ? 'lever-held' : s.power ? 'lever-down' : 'lever-clunks'
        }
        return 'lever-wobbles'
      }
      case 'jug':
        return s.blend >= 1 ? 'jug-sloshes' : 'jug-stuck'
      case 'chart':
        return 'chart-turns'
      case 'horn':
        return a.verb === 'tickle' ? 'horn-sneezes' : 'horn-answers'
      case 'monitor':
        return 'monitor-fizzes'
      case 'window':
        return 'window-ducks'
      case 'junk':
        return 'junk'
      case 'door':
        return 'leave'
    }
    return 'nothing'
  }
  private hatch(a: Act, dt: number): string {
    const s = this.s,
      open = s.pried && s.cranks >= 3
    if (a.with === 'speculator') {
      if (s.egg !== 'deep') return 'hatch-shy'
      if (s.pried) {
        if (s.cranks >= 3) return 'hatch-wide'
        s.cranks++
        if (s.cranks >= 3) {
          s.opened = true
          return 'hatch-opens'
        }
        return 'hatch-ratchets'
      }
      if (s.loose <= 0) return 'hatch-spits'
      s.pried = true
      s.cradle = false
      return 'hatch-takes'
    }
    // Her goo is wanted later on, and she is generous with it.
    if (a.verb === 'suck') {
      if (!open && s.egg === 'deep') return 'hatch-kisses'
      if (s.sac >= 3) return 'sac-full'
      if (s.goo > 0) {
        s.goo--
        s.sac++
        return s.goo ? 'goo-slurps' : 'goo-gone'
      }
      if (s.sac < 1) {
        s.sac++
        return 'goo-slurps'
      }
      return 'hatch-dry'
    }
    if (a.verb === 'blow') {
      if (s.sac > 0 && open && s.goo < 3 && s.goo > 0) {
        s.sac--
        s.goo++
        return 'goo-returns'
      }
      return 'hatch-whistles'
    }
    if (!open)
      return a.verb === 'tickle'
        ? 'hatch-ticklish'
        : a.verb === 'punch'
          ? 'hatch-burps'
          : a.verb === 'zap'
            ? 'hatch-spins'
            : 'hatch-flinches'
    if (s.egg !== 'deep') return 'hatch-echo'
    if (a.with === 'grabulator') {
      if (s.goo > 0) return 'claw-slips'
      if (!s.lit) return this.junk() ?? 'claw-empty'
      if (!(s.gland && s.held)) return 'egg-shies'
      if (a.verb === 'pull') {
        s.tugs += dt
        if (s.tugs >= 1) {
          s.egg = 'out'
          s.gland = null
          s.held = false
          return 'egg-out'
        }
        return 'egg-tugged'
      }
      return 'egg-gripped'
    }
    if (hand(a))
      return s.goo > 0
        ? (this.junk() ?? 'dig-goo')
        : (this.junk() ?? 'dig-deep')
    return a.verb === 'zap' ? 'hatch-spins' : 'hatch-echo'
  }
  /** What the last few midwives left in there. */
  private junk(): string | null {
    for (const what of ['badge', 'keys', 'small', 'sandwich'])
      if (!this.s.found.includes(what)) {
        this.find(what)
        return 'found-' + what
      }
    return null
  }
  private pouch(a: Act): string {
    const s = this.s
    if (!s.scale)
      return a.verb === 'tickle'
        ? 'pouch-clenches'
        : a.with === 'egg'
          ? 'pouch-knocks'
          : 'pouch-shut'
    if (a.with === 'egg') {
      if (s.egg === 'pouch') return 'nothing'
      s.egg = 'pouch'
      s.onTray = false
      return s.pouchGoo ? 'egg-in' : 'egg-in-dry'
    }
    if (a.verb === 'blow') {
      if (s.sac <= 0) return 'sac-empty'
      s.sac--
      s.pouchGoo++
      return 'pouch-filled'
    }
    if (a.with === 'junk') return 'pouch-transforms'
    if (s.egg === 'pouch' && s.ripe < 1) {
      if (a.verb === 'tickle') s.kept.tickle += a.dt ?? 0.25
      if (a.verb === 'punch') s.kept.punch += 1
      if (a.verb !== 'punch')
        s.ripe = Math.min(0.998, s.ripe + (a.dt ?? 0.25) * 0.04)
      return a.verb === 'punch' ? 'pouch-kicks' : 'pouch-warms'
    }
    return s.egg === 'pouch' ? 'egg-ready' : 'pouch-waits'
  }
  private eggy(a: Act, dt: number): string {
    const s = this.s
    if (a.verb === 'grab') return 'egg-held'
    if (s.ripe < 1)
      return a.verb === 'tickle'
        ? 'egg-wriggles'
        : a.verb === 'punch'
          ? 'egg-bounces'
          : a.verb === 'zap'
            ? 'egg-sings'
            : a.verb === 'turn'
              ? 'egg-dizzy'
              : 'egg-cold'
    if (!(s.cradle && s.onTray))
      return a.verb === 'punch' ? 'egg-bounces' : 'egg-rolls'
    if (!s.tuned)
      return a.verb === 'punch'
        ? 'egg-too-hard'
        : a.verb === 'tickle'
          ? 'egg-wriggles'
          : a.verb === 'zap'
            ? 'egg-sings'
            : 'egg-hums'
    if (a.verb === 'turn' || a.verb === 'pull') {
      if (s.twisted >= 1) return 'egg-turned'
      s.twisted = Math.min(1, s.twisted + dt / 0.9)
      return s.twisted === 1 ? 'egg-uncapped' : 'egg-turning'
    }
    if (s.twisted < 1)
      return a.verb === 'punch'
        ? 'egg-punches-back'
        : a.verb === 'tickle'
          ? 'egg-wriggles'
          : 'egg-hums'
    if (a.verb === 'tickle') {
      if (s.tickled >= 1) return 'egg-hysterics'
      s.tickled = Math.min(1, s.tickled + dt / 1.3)
      return s.tickled === 1 ? 'egg-hysterics' : 'egg-laughs'
    }
    if (s.tickled < 1)
      return a.verb === 'punch' ? 'egg-punches-back' : 'egg-peeks'
    if (a.verb === 'punch') {
      s.egg = 'hatched'
      s.thief = 'hiding'
      return 'hatches'
    }
    return 'egg-hysterics'
  }
  /** All of them in, and the lid on. */
  gather(): string | null {
    const s = this.s
    if (!s.gathered && s.called && s.inJar >= BABIES && s.lid) {
      s.gathered = true
      s.asleep = 0
      return 'gathered'
    }
    return null
  }
  /** Somebody has the Lullaby at last. */
  arm() {
    const s = this.s
    if (!s.mallet) {
      s.mallet = true
      s.since = 0
    }
  }
  /** One gets out while nobody is looking. */
  escape(): boolean {
    const s = this.s
    if (s.gathered || s.lid || s.inJar < 1 || s.thief !== 'caught') return false
    s.inJar--
    return true
  }
  /** One hops from the vessel into the machine. */
  hop(): boolean {
    const s = this.s
    if (!s.power || s.inMachine >= BABIES || s.inJar < 1) return false
    s.inJar--
    s.inMachine++
    return true
  }
  /** Whoever held on lets go. */
  letGo(who: string) {
    const s = this.s
    if (s.gland === who) {
      s.gland = null
      s.held = false
    }
    for (const i of [0, 1] as const) if (s.levers[i] === who) s.levers[i] = null
  }
  /** The Speculator comes out of her, or off the tray. */
  takeSpeculator() {
    const s = this.s
    if (s.pried) {
      s.pried = false
      s.cranks = 0
      if (s.egg === 'deep') s.opened = false
    }
    s.cradle = false
  }

  /** A note on the Resonator: 1 to 8, and a half more for a sharp. */
  note(n: number): string {
    const s = this.s,
      before = this.step
    s.notes.push(n)
    if (s.notes.length > 12) s.notes.shift()
    const answer = this.hear(n)
    if (this.step !== before) s.since = 0
    return answer
  }
  private ends(tune: readonly number[]) {
    const n = this.s.notes
    return (
      n.length >= tune.length &&
      tune.every((t, i) => n[n.length - tune.length + i] === t)
    )
  }
  /** How many of a tune's notes the last ones played already are. */
  progress(tune: readonly number[]): number {
    const n = this.s.notes
    for (let k = Math.min(tune.length, n.length); k > 0; k--)
      if (tune.slice(0, k).every((t, i) => n[n.length - k + i] === t)) return k
    return 0
  }
  private hear(n: number): string {
    const s = this.s
    if (s.egg === 'pouch' && s.ripe < 1) s.kept.music += 0.34
    if (!s.scale) {
      // One rung at a time; a wrong one costs a rung, and never the ladder.
      if (n === s.ladder + 1) {
        s.ladder++
        if (s.ladder >= 8) {
          s.scale = true
          return 'pouch-opens'
        }
        return 'rung'
      }
      if (n === s.ladder && s.ladder) return 'rung-again'
      if (s.ladder && n !== s.ladder) {
        s.ladder = n === 1 ? 1 : Math.max(0, s.ladder - 1)
        return n === 1 ? 'rung' : 'rung-slips'
      }
      return 'note'
    }
    if (s.egg === 'out' && s.ripe >= 1 && s.cradle && s.onTray && !s.tuned) {
      if (this.ends(EGG_SONG)) {
        s.tuned = true
        return 'egg-cracks'
      }
      return this.progress(EGG_SONG) ? 'egg-shivers' : 'note'
    }
    if (s.thief === 'caught' && !s.called) {
      if (this.ends(CALL)) {
        s.called = true
        return 'clutch'
      }
      return this.progress(CALL) ? 'mother-nods' : 'note'
    }
    return 'note'
  }
}
const hand = (a: Act) => !a.with || a.with === 'hand'

/** A saved shift, or null if it is none of ours. */
export function restore(raw: unknown): State | null {
  if (!raw || typeof raw !== 'object') return null
  const from = raw as Record<string, unknown>,
    out = fresh() as unknown as Record<string, unknown>
  if (from.version !== 1) return null
  for (const key of Object.keys(out)) {
    const a = out[key],
      b = from[key]
    if (b === undefined || (typeof a !== typeof b && a !== null)) continue
    if (typeof a === 'number' && !Number.isFinite(b)) continue
    if (Array.isArray(a) !== Array.isArray(b)) continue
    out[key] = b
  }
  const s = out as unknown as State
  s.found = s.found.filter((x) => typeof x === 'string').slice(0, 60)
  s.notes = []
  s.gland = null
  s.held = false
  s.levers = [null, null]
  s.inJar = Math.max(0, Math.min(BABIES, Math.round(s.inJar)))
  s.inMachine = Math.max(0, Math.min(BABIES, Math.round(s.inMachine)))
  if (s.blend > 0 && s.blend < 1) s.blend = 0
  s.asleep = s.gathered
    ? 0
    : Math.max(0, Math.min(BABIES - s.inJar, Math.round(s.asleep)))
  s.done ||= s.burped
  if (s.egg === 'pouch' && s.ripe >= 1) s.egg = 'out'
  s.onTray = s.onTray && s.cradle
  return s
}
