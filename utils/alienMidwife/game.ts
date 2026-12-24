// The ward, alive: hands and a pointer on one side, the shift's rules (shift.ts) on the other,
// and between them everything that can be picked up, prodded, dropped, thrown or lost. It takes
// where the hands are and gives back what stands where, what is heard and what is felt. The same
// code runs a headset, a mouse and a finger; nothing here knows what draws it.
import { Air, Sheet } from './stage'
import { DROPS, stock } from './stock'
import type { Shake, Show } from './stage'
import { Brood, HOME_HIDE, PERCHES, under } from './brood'
import type { Baby } from './brood'
import { Dennis } from './dennisActs'
import { Moobleth } from './moobleth'
import { Spring } from './acting'
import { Skin } from './skin'
import { M } from './mother'
import { D } from './dennis'
import { idle, hideTool, placeTool } from './pose'
import type { Works } from './pose'
import { CALL, EGG_SONG, PAGES } from './sheets'
import type { SheetId } from './sheets'
import { BABIES, HOLLOW, PAGE_OF, Shift, fresh } from './shift'
import type { Act, State, Target } from './shift'
import { KEYS, T, TIP, TOOLS } from './tools'
import type { Tool } from './tools'
import { FINGERS, G, H, JUNK } from './things'
import type { Junk } from './things'
import { W, hook, rackAt } from './ward'
import {
  BLOOM,
  CHART,
  CREVICE,
  DEEP,
  DOOR,
  DRUM,
  HATCH,
  INTERCOM,
  LANTERN,
  LEVERS,
  LOBE,
  MONITOR,
  REMIXER,
  ROOM,
  SOCKET,
  TILES,
  TRAY,
  TROLLEY,
  WINDOW,
  inward,
  ring,
} from './places'
import {
  Dice,
  about,
  add,
  between,
  bezier,
  clamp,
  dist,
  dot,
  ease,
  euler,
  facing,
  into,
  len,
  meets,
  mix,
  mix3,
  scale,
  slerp,
  smooth,
  still,
  sub,
  times,
  turn,
  unit,
  within,
} from './math'
import type { Quat, Vec3 } from './math'

export type Bare = 'stimulate' | 'pull' | 'tickle' | 'punch'
export type HandId = 'left' | 'right' | 'mouse'
/** A hand in a headset: +z the way it points, +y out of its back. */
export type HandIn = {
  id: 'left' | 'right'
  at: Vec3
  turn: Quat
  grip: boolean
  trigger: boolean
  /** It is busy with something that is not the game's. */ away?: boolean
}
/** A mouse or a finger, as a ray, with what an empty hand would do. */
export type PointerIn = { from: Vec3; ahead: Vec3; down: boolean; bare: Bare }
export type Input = {
  eyes: Vec3
  look: Vec3
  /** How far the head leans, in radians. */ tilt?: number
  hands?: readonly HandIn[]
  pointer?: PointerIn | null
}
export type Heard = {
  what: string
  at: Vec3
  much: number
  /** A note, in halves above the lowest C. */ note?: number
  /** Which baby. */ who?: number
}

export type Item = 'egg' | 'jar' | 'jug' | 'fuse' | 'snack' | Junk
const ITEMS: readonly Item[] = ['egg', 'jar', 'jug', 'fuse', 'snack', ...JUNK]
type Body = {
  at: Vec3
  turn: Quat
  vel: Vec3
  spin: Vec3
  by: HandId | null
  here: boolean
  rest: number
  r: number
  /** Grown legs. */ legs: number
}
type ToolBody = {
  tool: Tool
  index: number
  at: Vec3
  turn: Quat
  vel: Vec3
  by: HandId | null
  where:
    | 'hook'
    | 'held'
    | 'loose'
    | 'hatch'
    | 'tray'
    | 'lever'
    | 'stolen'
    | 'offered'
    | 'home'
    | /** Nobody has been given it yet. */ 'away'
  lever: 0 | 1
  works: Works
  t: number
  from: Vec3
  fromTurn: Quat
  /** A baby in its claws. */ carry: number
  spring: Spring
  aim: Vec3 | null
  /** The Lullaby: how much of a swing is left, at what, and where its pillow was. */ swing: number
  at_: Vec3
  was: Vec3
}
type Held =
  | { kind: 'tool'; tool: ToolBody }
  | { kind: 'item'; item: Item }
  | { kind: 'baby'; id: number }
  | {
      kind: 'fix'
      on: 'gland' | 'lever' | 'key' | 'dennis-hand' | 'lobe' | 'egg'
      index: number
      far: number
      off: Vec3
      roll: number
    }
export type Hint = {
  at: Vec3
  tool: Tool | null
  how: Bare | 'play' | 'put'
  /** For what is pulled somewhere. */ to?: Vec3
  /** The Stimulator's. */ setting?: 1 | 2 | 3
}
export type Spot = {
  on: Target
  index?: number
  at: Vec3
  r: number
  tool?: ToolBody
  item?: Item
  baby?: number
  asleep?: boolean
}
type Hand = {
  id: HandId
  at: Vec3
  turn: Quat
  ahead: Vec3
  up: Vec3
  vel: Vec3
  grip: boolean
  trigger: boolean
  held: Held | null
  curl: number[]
  seen: number
  rub: number
  still: number
  cool: number
  near: Spot | null
  pull: number
  keyed: number
  lunge: number
  busy: number
}

const FIRST: Vec3 = [0, 1.2, 0.3],
  GRAVITY = 5.2
/** Half steps above C for the eight notes of the scale, and the note a bulb plays with its sharp. */
export const SCALE = [0, 2, 4, 5, 7, 9, 11, 12] as const
const LIME: Vec3 = [0.55, 1.0, 0.29],
  PINK: Vec3 = [1.0, 0.5, 0.76],
  WHITE: Vec3 = [1, 1, 1],
  GOLD: Vec3 = [1, 0.85, 0.3],
  CHINA: Vec3 = [0.86, 0.93, 1]
const MALLET = TOOLS.indexOf('lullaby')
/** Which of Dennis's hands it comes out in, and where he holds it. */
const HOLDS = 1,
  OFFER: Vec3 = [-0.6, 1.24, 0.24]
/** Seconds into the nozzle, and then along the hose. */
const SWALLOW = 0.26,
  TRAVEL = 0.7
/** Said over and over while something goes on: heard now and then, not sixty times a second. */
const LASTING = new Set([
  'giggle',
  'mother-laughs',
  'dennis-giggles',
  'egg-tugged',
  'egg-laughs',
  'egg-turning',
  'bloom-turning',
  'pouring',
  'pouch-warms',
  'baby-squeaks',
  'egg-wriggles',
  'hatch-ticklish',
  'drum-purrs',
  'pouch-clenches',
  'horn-sneezes',
  'egg-hysterics',
  'lantern-flickers',
  'lever-held',
  'bloom-sneezes',
  'thief-giggles',
  'dennis-calms',
  'mother-pats',
  'egg-rolls',
  'egg-cold',
  'egg-hums',
  'egg-turned',
  'gland-held',
  'nothing',
  'hatch-flinches',
  'machine-purrs',
  'lobe-stretches',
])

let SKINS: { belly: Skin; mother: Skin; dennis: Skin } | null = null

export type Breath = {
  bars: number | null
  mum: number
  dad: number
  mumPuff: number
  dadPuff: number
}
/** A sway to every two bars of the last waltz (score.ts). */
const SWAY = Math.PI / ((3 * 60) / 160)
export class Game {
  readonly shift: Shift
  readonly dice: Dice
  readonly air = new Air()
  readonly mother = new Moobleth()
  readonly dennis = new Dennis()
  readonly brood = new Brood()
  readonly room = new Sheet('ward', stock('ward'))
  readonly kit = new Sheet('tools', stock('tools'))
  readonly stuff = new Sheet('things', stock('things'))
  readonly clear = new Sheet('glass', stock('glass'), true)
  readonly hands = new Sheet('gloves', stock('gloves'))
  readonly wet = new Sheet('drops', stock('drops'))
  readonly pages: Record<SheetId, Sheet>
  private readonly skins = (SKINS ??= {
    belly: new Skin(this.mother.sheet.mesh, M.body),
    mother: new Skin(this.mother.sheet.mesh, M.head),
    dennis: new Skin(this.dennis.sheet.mesh, D.body),
  })
  readonly shows: Show[]
  /** What there is to hear and to feel since the last look. */
  readonly heard: Heard[] = []
  readonly felt: { hand: HandId; much: number }[] = []
  time = 0
  readonly left = hand('left')
  readonly right = hand('right')
  readonly mouse = hand('mouse')
  readonly tools: ToolBody[] = TOOLS.map((tool, index) => ({
    tool,
    index,
    at: hook(index),
    turn: hung(index),
    vel: [0, 0, 0],
    by: null,
    where: 'hook',
    lever: 0,
    works: idle(),
    t: 0,
    from: [0, 0, 0],
    fromTurn: [0, 0, 0, 1],
    carry: -1,
    spring: new Spring(0.07, 420, 14),
    aim: null,
    swing: 0,
    at_: [0, 0, 0],
    was: [0, 0, 0],
  }))
  readonly items: Record<Item, Body>
  private readonly splash: {
    at: Vec3
    vel: Vec3
    r: number
    age: number
    long: number
    color: Vec3
    glow: number
  }[] = []
  private nextDrop = 0
  private eyes: Vec3 = [0, 1.6, 0]
  private look: Vec3 = [0, 0, 1]
  private tilt = 0
  private headset = false
  private spotted: Spot[] = []
  private readonly tiles = TILES.map(() => new Spring(0, 220, 12))
  private tileFell = 0
  private tileAt: Vec3 = [...TILES[HOLLOW]!]
  private tileV: Vec3 = [0, 0, 0]
  private readonly levers = [new Spring(0, 160, 13), new Spring(0, 160, 13)]
  private readonly leverAt: [Vec3, Vec3] = [[...LEVERS[0]], [...LEVERS[1]]]
  private shutter = 0
  private readonly lid = new Spring(1, 130, 12)
  private jarNear = 0
  private escapeIn = 9
  private hopIn = 0
  private pourFrom: Vec3 | null = null
  private wake = 0
  private eggGlow = 0
  private readonly eggTop = new Spring(0, 200, 9)
  private eggYaw = 0
  private eggShake = 0
  private eggDepth = 1
  private clawed = false
  private clutch: {
    at: Vec3
    vel: Vec3
    t: number
    id: number
    spin: number
    out: boolean
  }[] = []
  private quiet = 99
  private callIn = 3
  private singing: {
    who: 'mother' | 'egg' | 'dennis' | 'machine'
    notes: number[]
    i: number
    t: number
  } | null = null
  private readonly said = new Map<string, number>()
  private attention: Vec3 | null = null
  private attentionFor = 0
  private feel = { smile: 0.5, talk: 0, tilt: 0, left: 0 }
  private dFeel = { worry: 0.55, smile: -0.2, talk: 0, left: 0 }
  private readonly gestures: ({
    left: number
    at: (t: number) => Vec3
    palm?: Vec3
    up?: Vec3
  } | null)[] = [null, null, null, null]
  private dennisHolds: {
    on: 'gland' | 'lever'
    index: number
    hand: 0 | 1
  } | null = null
  private dennisLed: { hand: 0 | 1; at: Vec3; left: number } | null = null
  /** The brood is out, and the ward is not what it was. */
  private riot = false
  private readonly pillow = new Spring(0, 330, 11)
  private readonly jolts = {
    lamp: new Spring(0, 70, 3.2),
    screen: new Spring(0, 150, 6),
    doors: new Spring(0, 90, 4),
    rack: new Spring(0, 160, 6),
  }
  /** On their way through the hose. */
  private riders: { id: number; t: number; from: Vec3 }[] = []
  private hoseOut = 0
  private quarry = -1
  private inflated = -1
  private bloat = 0
  private belch = 0
  private groan = 2
  private skronk = { show: 0, left: 13, talk: 0, wave: 0 }
  private staff = [0, 0, 0]
  private staffDuck = 0
  private hinted = 0
  private hintAsked = 0
  private offering: ToolBody | null = null
  private hintBeat = 0
  private page: SheetId = 'open'
  private pageHeld = 0
  /** Told by whoever plays the music: how full each of them is, how open their mouths are, and how many bars it has been. */
  breath: Breath | null = null
  private sway = 0
  private partyFor = 0
  private confetti = 0
  private slosh = 0
  private certAt: Vec3 = [0.8, 1.9, 1.6]
  onLeave: (() => void) | null = null
  /** Something worth keeping has happened. */
  changed = false

  constructor(state: State = fresh(), options: { talk?: boolean } = {}) {
    this.shift = new Shift(state)
    this.dice = new Dice(state.seed * 7919 + 13)
    const body = (at: Vec3, r: number, here = true): Body => ({
      at: [...at],
      turn: [0, 0, 0, 1],
      vel: [0, 0, 0],
      spin: [0, 0, 0],
      by: null,
      here,
      rest: 0,
      r,
      legs: 0,
    })
    this.items = {
      egg: body(DEEP, 0.12),
      jar: body(TROLLEY, 0.17),
      jug: body(add(REMIXER.at, [0, 0.215, 0]), 0.14),
      fuse: body(TILES[HOLLOW]!, 0.06, false),
      snack: body([0, -9, 0], 0.06, false),
      badge: body([0, -9, 0], 0.05, false),
      keys: body([0, -9, 0], 0.05, false),
      small: body([0, -9, 0], 0.05, false),
      sandwich: body([0, -9, 0], 0.06, false),
    }
    this.pages = Object.fromEntries(
      (Object.keys(PAGES) as SheetId[]).map((id) => [
        id,
        new Sheet('page-' + id, stock('page-' + id)),
      ]),
    ) as Record<SheetId, Sheet>
    const no: Shake = [0, 0, 0, 0]
    this.shows = [
      { sheet: this.room, shake: no },
      { sheet: this.mother.sheet, shake: this.mother.shake },
      { sheet: this.dennis.sheet, shake: this.dennis.shake },
      { sheet: this.stuff, shake: no },
      { sheet: this.kit, shake: no },
      ...this.brood.sheets.map((sheet) => ({ sheet, shake: no })),
      ...Object.values(this.pages).map((sheet) => ({ sheet, shake: no })),
      { sheet: this.hands, shake: no },
      { sheet: this.wet, shake: no },
      { sheet: this.clear, shake: no },
    ]
    void options
    this.stand()
    this.update(0, { eyes: [0, 1.6, 0], look: [0, 0, 1] })
  }
  get state() {
    return this.shift.s
  }
  /** Everything where a saved shift says it must be. */
  private stand() {
    const s = this.state,
      by = (tool: Tool) => this.tools[TOOLS.indexOf(tool)]!
    if (s.hello) this.shutter = 1
    if (s.pried) {
      by('speculator').where = 'hatch'
      this.mother.pried = s.cranks / 3
    }
    if (s.cradle) by('speculator').where = 'tray'
    if (s.egg === 'out') {
      const egg = this.items.egg
      egg.at =
        s.cradle && s.onTray
          ? [TRAY[0], TRAY[1] + 0.2, TRAY[2]]
          : [0.25, 0.14, 0.35]
    } else if (s.egg !== 'deep') this.items.egg.here = false
    if (s.egg === 'hatched') {
      const born = s.called ? BABIES : 1
      let jar = s.inJar,
        machine = s.inMachine
      for (let i = 0; i < born; i++) {
        const b = this.brood.all[i]!
        if (s.blend > 0) b.where = 'gone'
        else if (machine > 0) {
          machine--
          b.where = 'machine'
          b.at = add(REMIXER.at, [0, 0.4, 0])
        } else if (jar > 0) {
          jar--
          b.where = 'jar'
          b.at = add(TROLLEY, [0, 0.1, 0])
        } else {
          b.where = 'loose'
          b.perch = i === 0 && s.thief === 'hiding' ? HOME_HIDE : 1 + i
          b.at = [...PERCHES[b.perch]!.at]
          b.up = [...PERCHES[b.perch]!.up]
        }
      }
      if (s.thief === 'hiding' || s.thief === 'loose')
        by('resonator').where = 'stolen'
    }
    if (s.gathered) s.mallet = true
    by('lullaby').where = s.mallet ? 'hook' : 'away'
    let cold = s.asleep
    for (const b of this.brood.all)
      b.asleep =
        b.where === 'machine' ||
        (b.where === 'jar' && s.mallet) ||
        (b.where === 'loose' && cold-- > 0)
    for (const b of this.brood.all)
      if (b.asleep && b.where === 'loose') this.brood.drop(b, [0, 0, 0])
    if (s.called && !s.gathered) {
      this.riot = true
      if (!s.mallet) this.later(1.5, () => this.offer())
    }
    if (s.fuse === 'out') {
      this.items.fuse.here = true
      this.items.fuse.at = ring(-128, 1.05, 0.95)
    }
    if (s.tile) this.tileFell = 2
    for (const j of JUNK)
      if (s.found.includes(j)) {
        this.items[j].here = true
        this.items[j].at = [-0.2 + JUNK.indexOf(j) * 0.13, 0.03, 0.42]
      }
    this.page = PAGE_OF[this.shift.step]
  }

  // ---- Being heard and felt

  private say(
    what: string,
    at: Readonly<Vec3>,
    much = 1,
    note?: number,
    who?: number,
  ) {
    this.heard.push({
      what,
      at: [...at],
      much,
      ...(note === undefined ? {} : { note }),
      ...(who === undefined ? {} : { who }),
    })
  }
  private buzz(h: Hand | null, much: number) {
    if (h && h.id !== 'mouse') this.felt.push({ hand: h.id, much })
  }
  private spray(
    at: Readonly<Vec3>,
    color: Vec3,
    n: number,
    speed: number,
    up = 1.2,
    size = 0.018,
    glow = 0.15,
  ) {
    for (let i = 0; i < n; i++) {
      const a = this.dice.between(0, Math.PI * 2),
        k = this.dice.between(0.25, 1) * speed
      this.splash[this.nextDrop++ % DROPS] = {
        at: [...at],
        vel: [
          Math.cos(a) * k,
          this.dice.between(0.3, 1) * up * speed,
          Math.sin(a) * k - 0.25 * speed,
        ],
        r: size * this.dice.between(0.5, 1.4),
        age: 0,
        long: this.dice.between(0.5, 1.3),
        color,
        glow,
      }
    }
  }

  // ---- What there is to touch, this frame

  private spots(): Spot[] {
    const s = this.state,
      m = this.mother,
      d = this.dennis,
      list: Spot[] = [],
      put = (on: Target, at: Vec3, r: number, index?: number) => {
        list.push(index === undefined ? { on, at, r } : { on, at, r, index })
      }
    put('greeting', add(m.hand(1), [0, 0.09, 0]), s.hello ? 0.08 : 0.17)
    put('lobe', add(m.lobe.x, [0, -0.02, 0]), 0.085)
    put('hatch', [HATCH[0], HATCH[1], HATCH[2] - 0.01], 0.17)
    if (s.drum) put('gland', this.glandAt(), 0.075)
    put('drum', DRUM, 0.09)
    put('lantern', LANTERN, 0.08)
    put('bloom', add(BLOOM, [-0.02, 0.08, -0.05]), 0.13)
    put('pouch', d.world([0, 0.98, -0.3]), 0.17)
    for (let i = 0; i < 8; i++)
      put('rib', d.rib(i), i === 0 || i === 7 ? 0.036 : 0.03, i)
    put('nose', d.nose, 0.05)
    put('key', d.keyAt, 0.075)
    put('dennis-hand', d.hand(0), 0.065, 0)
    if (this.tools[MALLET]!.where !== 'offered' || s.mallet)
      put('dennis-hand', d.hand(1), 0.065, 1)
    if (s.egg === 'out' && !this.items.egg.by)
      list.push({ on: 'egg', at: this.items.egg.at, r: 0.15, item: 'egg' })
    put('tray', [TRAY[0], TRAY[1], TRAY[2]], 0.19)
    for (const a of [74, 92, 110, 128]) put('crevice', ring(a, 1.17, 0.1), 0.12)
    const jar = this.items.jar
    if (s.inMachine < BABIES || s.inJar) {
      list.push({ on: 'jar-lid', at: add(jar.at, [0, 0.4, 0]), r: 0.17 })
      list.push({
        on: 'jar',
        at: add(jar.at, [0, 0.17, 0]),
        r: 0.2,
        item: 'jar',
      })
    }
    TILES.forEach((t, i) =>
      put('tile', i === HOLLOW && s.tile ? add(t, [0, 0, 0]) : t, 0.115, i),
    )
    for (const item of ['fuse', 'snack', ...JUNK] as const) {
      const b = this.items[item]
      if (b.here && !b.by && !(item === 'fuse' && s.fuse === 'in'))
        list.push({
          on: item === 'fuse' ? 'fuse' : 'junk',
          at: b.at,
          r: 0.085,
          item,
        })
    }
    put('socket', SOCKET, 0.085)
    put('machine', add(REMIXER.at, [0, 0.13, 0]), 0.19)
    if (s.blend >= 1 && !this.items.jug.by && s.poured < 1)
      list.push({
        on: 'jug',
        at: add(this.items.jug.at, [0, 0.19, 0]),
        r: 0.17,
        item: 'jug',
      })
    else if (!this.items.jug.by) put('jug', add(REMIXER.at, [0, 0.42, 0]), 0.16)
    for (const i of [0, 1]) put('lever', this.leverAt[i]!, 0.085, i)
    put('horn', INTERCOM, 0.17)
    put('monitor', MONITOR.at, 0.36)
    put('chart', CHART.at, 0.36)
    put('window', WINDOW, 0.5)
    put('door', [DOOR[0], 1.15, DOOR[2] + 0.05], 0.42)
    put('door', [DOOR[0], 2.2, DOOR[2] + 0.05], 0.25)
    for (const b of this.brood.all)
      if (b.where === 'loose' && !(b.id === 0 && s.thief === 'hiding'))
        list.push({
          on: 'baby',
          at: add(b.at, scale(b.up, 0.06)),
          r: 0.095,
          baby: b.id,
          asleep: b.asleep,
        })
    for (const t of this.tools)
      if (this.reachable(t))
        list.push({
          on:
            t.where === 'hatch'
              ? 'hatch'
              : t.where === 'tray'
                ? 'tray'
                : 'junk',
          at: add(
            t.at,
            turn(t.turn, [
              0,
              0,
              t.where === 'hook' || t.where === 'home' ? 0.05 : 0.03,
            ]),
          ),
          r: 0.125,
          tool: t,
        })
    put('belly', [0, 0.98, 1.36], 0.52)
    put('belly', [0, 1.42, 1.47], 0.36)
    put('mother', [0, 1.92, 1.38], 0.31)
    for (const y of [0.72, 1.2, 1.5]) put('dennis', d.world([0, y, 0.02]), 0.19)
    put('dennis', add(d.nose, scale(unit(sub(d.nose, this.eyes)), 0.18)), 0.17)
    return list
  }
  private reachable(t: ToolBody) {
    return (
      this.shutter > 0.8 &&
      !t.by &&
      t.where !== 'stolen' &&
      t.where !== 'away' &&
      !(
        t.where === 'offered' &&
        t.tool === 'lullaby' &&
        t.t < 0.9 &&
        !this.state.mallet
      ) &&
      !(t.where === 'home' && t.t < 0.4)
    )
  }
  private glandAt(): Vec3 {
    return this.mother.gland ?? add(DRUM, scale(unit([-0.42, 0.2, -0.9]), 0.08))
  }

  /** Whether anybody would mind some music: not while a tune is being taught, or tried. */
  get musicOk(): boolean {
    const step = this.shift.step
    return (
      !this.holding('resonator') &&
      !this.singing &&
      this.quiet > 6 &&
      !['scale', 'tune', 'thief', 'call'].includes(step) &&
      !(this.state.blend > 0 && this.state.blend < 1)
    )
  }
  /** For whoever wants to know what there is. */
  everything(): readonly Spot[] {
    return this.spotted
  }

  /** They are all over the place, and at least one of them is awake. */
  get amok(): boolean {
    return (
      this.riot &&
      !this.state.gathered &&
      this.brood.all.some((b) => b.where === 'loose' && !b.asleep)
    )
  }
  /** It is all over and everybody is dancing, now that the echo has gone. */
  get merry(): boolean {
    return this.state.done && this.belch <= 0
  }
  /** The Extractoplasm has somewhere to put a baby. */
  private get hosed() {
    const s = this.state
    return s.called && !s.gathered && (s.mallet || s.asleep > 0)
  }

  // ---- Doing things

  private do_(a: Act, spot: Pick<Spot, 'at'>, h: Hand | null): string {
    const answer = this.shift.act(a)
    this.react(answer, a, spot.at, h)
    return answer
  }
  private tune(n: number, at: Vec3, from: 'bulb' | 'rib') {
    const whole = Math.floor(n),
      half = SCALE[whole - 1]! + (n % 1 ? 1 : 0)
    this.say(from === 'rib' ? 'rib' : 'note', at, 1, half)
    this.quiet = 0
    if (from === 'rib') {
      this.dennis.strike(whole - 1)
      return
    }
    // What is tuned to a note answers it.
    if (!(n % 1)) {
      this.dennis.strike(whole - 1, 0.35)
      this.tools[6]!.works.keys[whole - 1] = 1
    }
    const answer = this.shift.note(n)
    this.react(answer, { verb: 'prod', on: 'pouch' }, at, null)
    if (whole === 8 && !(n % 1)) for (const e of this.mother.eyes) e.wide = 1
    if (dist(at, INTERCOM) < 1.3 || this.state.found.includes('horn'))
      this.say('horn-hums', INTERCOM, 0.5, half - 12)
  }
  /** Played on the Resonator while somebody has it. 1 to 8, and a half more for a sharp. */
  play(n: number): boolean {
    const t = this.tools[6]!
    if (t.by === null) return false
    this.tune(clamp(n, 1, 8.5), t.at, 'bulb')
    return true
  }
  holding(tool: Tool) {
    return this.tools[TOOLS.indexOf(tool)]!.by !== null
  }
  /** What the pointer has hold of, for whoever shows it. */
  get inHand(): {
    tool: Tool | null
    item: Item | 'baby' | null
    setting: number
    blow: boolean
  } {
    const h = this.mouse.held
    return {
      tool: h?.kind === 'tool' ? h.tool.tool : null,
      item: h?.kind === 'item' ? h.item : h?.kind === 'baby' ? 'baby' : null,
      setting: h?.kind === 'tool' ? h.tool.works.setting : 0,
      blow: h?.kind === 'tool' && h.tool.works.blow > 0.5,
    }
  }
  /** The instrument's other way of being: the next setting, or the other direction. */
  switch_(h: Hand = this.mouse, way = 1): boolean {
    if (h.held?.kind !== 'tool') return false
    const { works: w, tool, at } = h.held.tool
    if (tool === 'stimulator') {
      w.setting = ((w.setting - 1 + way + 3) % 3) + 1
      this.say('dial', at, w.setting / 3)
    } else if (tool === 'extractoplasm') {
      w.blow = w.blow ? 0 : 1
      this.say('valve', at)
    } else if (tool === 'speculator') {
      w.crank += way
      w.open = w.open > 0.5 ? 0 : 1
      this.say('ratchet', at)
    } else return false
    this.buzz(h, 0.4)
    return true
  }
  /** Back on its hook, or down where it is. */
  putBack(h: Hand = this.mouse) {
    const held = h.held
    if (!held) return
    h.held = null
    if (held.kind === 'tool') this.home(held.tool)
    else if (held.kind === 'item') this.release(held.item, h, [0, 0.3, 0])
    else if (held.kind === 'baby') {
      const b = this.brood.all[held.id]!
      this.brood.drop(b, [0, 0.4, 0])
    } else this.unfix(held, h)
  }
  hint() {
    this.hintAsked = 1
    this.hinted = Math.max(this.hinted, 1)
  }

  private home(t: ToolBody) {
    if (t.carry >= 0) {
      const b = this.brood.all[t.carry]!
      t.carry = -1
      this.brood.drop(b, [0, 0.3, -0.2])
    }
    if (t.where === 'lever') this.shift.letGo('tool')
    if (t.where === 'away' || (t.tool === 'lullaby' && !this.state.mallet))
      return
    t.by = null
    t.where = 'home'
    t.t = 0
    t.from = [...t.at]
    t.fromTurn = [...t.turn]
    t.aim = null
    if (this.offering === t) this.offering = null
  }
  private take(h: Hand, spot: Spot): boolean {
    const s = this.state
    if (spot.tool) {
      const t = spot.tool
      if (t.where === 'hatch') {
        if (s.egg === 'deep') {
          this.do_({ verb: 'turn', on: 'hatch', with: 'speculator' }, spot, h)
          return true
        }
      }
      if (t.where === 'hatch' || t.where === 'tray') {
        this.shift.takeSpeculator()
        this.mother.pried = 0
        t.works.open = 0
        if (t.where === 'tray' && s.onTray && s.egg === 'out') {
          this.items.egg.vel = [-0.3, 0.5, -0.4]
          s.onTray = false
        }
        this.say(t.where === 'hatch' ? 'hatch-lets-go' : 'clink', t.at)
      }
      if (t.where === 'lever') this.shift.letGo('tool')
      if (t.tool === 'lullaby' && !s.mallet) {
        this.shift.arm()
        this.dennis.play[HOLDS] = null
        this.dFeel = { worry: 0.2, smile: 1, talk: 0.7, left: 2.5 }
        this.changed = true
      }
      t.by = h.id
      t.where = 'held'
      t.t = 0
      t.aim = null
      t.was = [...t.at]
      h.held = { kind: 'tool', tool: t }
      if (this.offering === t) this.offering = null
      this.say('take-' + t.tool, t.at, 0.7)
      this.buzz(h, 0.4)
      return true
    }
    if (spot.item) {
      if (spot.item === 'egg' && s.onTray && s.cradle && s.ripe >= 1) {
        if (h.id === 'mouse') return false
        h.held = {
          kind: 'fix',
          on: 'egg',
          index: 0,
          far: 0,
          off: [0, 0, 0],
          roll: 0,
        }
        this.buzz(h, 0.4)
        return true
      }
      if (spot.item === 'jug' && s.blend < 1) return false
      const b = this.items[spot.item]
      b.by = h.id
      b.rest = 0
      b.legs = 0
      h.held = { kind: 'item', item: spot.item }
      if (spot.item === 'egg') {
        this.cupped = 0
        s.onTray = false
        this.do_({ verb: 'grab', on: 'egg' }, spot, h)
      } else
        this.say(
          spot.item === 'jar'
            ? 'jar-rattles'
            : spot.item === 'jug'
              ? 'jug-sloshes'
              : 'take',
          spot.at,
          0.6,
        )
      this.buzz(h, 0.4)
      return true
    }
    if (spot.baby !== undefined) {
      const b = this.brood.all[spot.baby]!,
        s0 = this.state
      if (s0.thief === 'loose' && b.id === 0) this.drop(this.tools[6]!)
      b.where = 'held'
      b.by = h.id
      b.spin = [0, 0, 0, 1]
      h.held = { kind: 'baby', id: b.id }
      this.say('baby-caught', b.at, 1, undefined, b.id)
      this.buzz(h, 0.6)
      return true
    }
    if (
      spot.on === 'gland' ||
      spot.on === 'lever' ||
      spot.on === 'key' ||
      spot.on === 'dennis-hand'
    ) {
      if (spot.on === 'lever' && s.levers[spot.index as 0 | 1] === 'tool')
        return false
      if (spot.on === 'lever' && s.levers[spot.index as 0 | 1] === 'dennis') {
        this.dennisLets()
      }
      if (spot.on === 'dennis-hand' && this.dennisHolds?.hand === spot.index)
        this.dennisLets()
      if (spot.on === 'gland' && this.dennisHolds?.on === 'gland')
        this.dennisLets()
      h.held = {
        kind: 'fix',
        on: spot.on,
        index: spot.index ?? 0,
        far: dist(this.eyes, spot.at),
        off: sub(spot.at, h.at),
        roll: 0,
      }
      this.do_(
        {
          verb: 'grab',
          on: spot.on,
          by: h.id,
          ...(spot.index === undefined ? {} : { index: spot.index }),
        },
        spot,
        h,
      )
      this.buzz(h, 0.5)
      return true
    }
    return false
  }
  private unfix(f: Extract<Held, { kind: 'fix' }>, h: Hand) {
    const s = this.state
    this.shift.letGo(h.id)
    if (f.on === 'gland') {
      const at = this.mother.gland
      this.mother.gland = null
      if (
        at &&
        !this.dennisHolds &&
        dist(at, this.dennis.world([0, 1.35, -0.2])) < 0.62
      )
        this.dennisTakes('gland', 0)
    }
    if (f.on === 'dennis-hand') {
      const hand_ = f.index as 0 | 1,
        at = this.dennis.hand(hand_),
        g = this.glandAt()
      this.dennis.play[hand_] = null
      const i = dist(at, this.leverAt[0]) < dist(at, this.leverAt[1]) ? 0 : 1
      if (dist(at, this.leverAt[i]!) < 0.24 && !s.levers[i as 0 | 1])
        this.dennisTakes('lever', i, hand_)
      else if (s.drum && dist(at, g) < 0.28) this.dennisTakes('gland', 0, hand_)
      else this.say('dennis-hm', at, 0.6)
    }
    if (f.on === 'key') {
      this.dennis.keyTo = null
    }
    if (f.on === 'lobe') {
      this.mother.lobeHeld = null
      this.say('twang', LOBE)
    }
  }
  private dennisTakes(on: 'gland' | 'lever', index: number, hand_: 0 | 1 = 1) {
    this.dennisHolds = { on, index, hand: hand_ }
    const at = on === 'gland' ? this.glandAt() : this.leverAt[index]!
    this.do_(
      on === 'gland'
        ? { verb: 'pull', on: 'gland', with: 'dennis', by: 'dennis' }
        : { verb: 'pull', on: 'lever', index, with: 'dennis', by: 'dennis' },
      { at },
      null,
    )
    this.dFeel = { worry: 0.15, smile: 0.9, talk: 0.6, left: 2.5 }
    this.say('dennis-proud', this.dennis.nose)
  }
  private dennisLets() {
    if (!this.dennisHolds) return
    this.dennis.play[this.dennisHolds.hand] = null
    if (this.dennisHolds.on === 'gland') this.mother.gland = null
    this.shift.letGo('dennis')
    this.dennisHolds = null
  }
  private drop(t: ToolBody) {
    t.by = null
    t.where = 'loose'
    t.vel = [0, 0.8, -0.2]
    t.t = 0
  }
  private release(item: Item, h: Hand | null, vel: Vec3) {
    const b = this.items[item]
    b.by = null
    b.vel = [...vel]
    b.rest = 0
    b.spin = [this.dice.between(-2, 2), this.dice.between(-2, 2), 0]
    if (item === 'jar' && h) {
      const far = dist(b.at, TROLLEY)
      if (far < 0.6 || this.state.inJar > 0) this.jarNear = 0.01
    }
  }

  /** Something from the hand goes somewhere: in, on, or through the air. */
  private place(
    h: Hand,
    spot: Spot | null,
    toward: Vec3 | null,
    vel: Vec3,
  ): boolean {
    const held = h.held,
      s = this.state
    if (held?.kind === 'baby') {
      const b = this.brood.all[held.id]!
      h.held = null
      if (spot && (spot.on === 'jar' || spot.on === 'jar-lid')) {
        const was = s.thief
        b.where = 'jar'
        b.by = ''
        this.do_(
          {
            verb: 'put',
            on: 'jar',
            with: 'baby',
            baby: b.id,
            asleep: b.asleep,
          },
          { at: this.items.jar.at },
          h,
        )
        this.escapeIn = 9
        if (was === 'loose') {
          const r = this.tools[6]!
          if (r.where === 'stolen' || r.where === 'loose') this.home(r)
        }
        return true
      }
      if (
        spot &&
        (spot.on === 'machine' || spot.on === 'jug' || spot.on === 'socket') &&
        s.power &&
        s.inMachine < BABIES &&
        s.gathered
      ) {
        s.inJar++
        if (this.shift.hop()) {
          b.where = 'hopping'
          b.from = [...b.at]
          b.to = add(REMIXER.at, [0, 0.45, 0])
          b.t = 0
          b.long = 0.5
          b.asleep = true
          return true
        }
        s.inJar--
      }
      this.brood.drop(b, toward ? lob(b.at, toward) : vel)
      this.say('baby-whee', b.at, 1, undefined, b.id)
      return true
    }
    if (held?.kind !== 'item') return false
    const item = held.item,
      b = this.items[item],
      put = (a: Act, at: Vec3) => {
        h.held = null
        b.by = null
        return this.do_(a, { at }, h)
      }
    if (item === 'egg') {
      if (spot?.on === 'pouch' && s.ripe < 1) {
        if (!s.scale) {
          this.do_({ verb: 'put', on: 'pouch', with: 'egg' }, spot, h)
          return true
        }
        put({ verb: 'put', on: 'pouch', with: 'egg' }, spot.at)
        b.here = false
        return true
      }
      if (spot && (spot.on === 'tray' || spot.tool?.where === 'tray')) {
        b.at = [TRAY[0], TRAY[1] + 0.22, TRAY[2]]
        b.vel = [0, 0, 0]
        b.turn = [0, 0, 0, 1]
        const r = put({ verb: 'put', on: 'tray', with: 'egg' }, TRAY)
        if (r === 'egg-rolls-off') b.rest = -1
        return true
      }
    }
    if (
      item === 'fuse' &&
      spot &&
      (spot.on === 'socket' || spot.on === 'machine')
    ) {
      put({ verb: 'put', on: 'socket', with: 'fuse' }, SOCKET)
      return true
    }
    if (item === 'jar') {
      if (spot && ['machine', 'jug', 'socket'].includes(spot.on)) {
        const r = this.do_({ verb: 'put', on: 'machine', with: 'jar' }, spot, h)
        if (r === 'machine-takes' && s.gathered) {
          this.hopIn = 0.2
          return true
        }
      }
      this.release('jar', h, vel)
      h.held = null
      this.jarNear = 0.01
      return true
    }
    if (item === 'jug') {
      if (spot?.on === 'bloom' && s.unlocked >= 1) return true
      if (spot?.on === 'bloom') {
        this.do_({ verb: 'put', on: 'bloom', with: 'jug' }, spot, h)
        return true
      }
      h.held = null
      this.release('jug', h, [0, 0, 0])
      this.jugHome = 0.01
      return true
    }
    if (item !== 'egg' && item !== 'fuse' && spot) {
      if (spot.on === 'mother' || spot.on === 'greeting') {
        h.held = null
        b.by = null
        b.here = false
        const good = item === 'snack'
        this.react(
          good
            ? 'eats-snack'
            : item === 'sandwich'
              ? 'eats-sandwich'
              : 'eats-' + item,
          { verb: 'put', on: 'mother' },
          spot.at,
          h,
        )
        if (!good && item !== 'sandwich') {
          b.here = true
          b.at = [0, 1.8, 0.95]
          b.vel = [0.2, 1.1, -1.2]
        }
        return true
      }
      if (spot.on === 'pouch' && s.scale) {
        h.held = null
        b.by = null
        b.here = false
        this.do_({ verb: 'put', on: 'pouch', with: 'junk' }, spot, h)
        this.later(1.6, () => {
          b.here = true
          b.at = this.dennis.world([0, 1.0, -0.42])
          b.vel = scale(unit(sub([0, 1.3, 0], b.at)), 1.3)
          b.vel[1] = 1.4
          b.legs = 14
          this.say('pouch-spits', b.at)
          this.spray(b.at, LIME, 8, 1.2)
        })
        return true
      }
      if (['hatch', 'machine', 'bloom', 'jug'].includes(spot.on)) {
        this.do_({ verb: 'put', on: spot.on, with: 'junk' }, spot, h)
        h.held = null
        b.by = null
        b.vel = scale(unit(sub(this.eyes, b.at)), 1.6)
        b.vel[1] = 1.6
        return true
      }
    }
    h.held = null
    b.by = null
    b.vel = toward ? lob(b.at, toward) : vel
    b.rest = 0
    b.spin = [
      this.dice.between(-4, 4),
      this.dice.between(-4, 4),
      this.dice.between(-4, 4),
    ]
    this.say('throw', b.at, 0.6)
    if (item === 'egg') s.onTray = false
    return true
  }
  private jugHome = 0
  private readonly queue: { at: number; do: () => void }[] = []
  private later(seconds: number, act: () => void) {
    this.queue.push({ at: this.time + seconds, do: act })
  }

  /** An instrument at work on whatever its end is at. `first` when it has only just begun. */
  private use(
    t: ToolBody,
    h: Hand,
    spot: Spot,
    first: boolean,
    dt: number,
    moved: number,
  ) {
    const s = this.state,
      w = t.works,
      on = spot.on,
      base = { ...told(spot), with: t.tool } as const
    const other =
      spot.tool && spot.tool.where === 'hatch'
        ? { ...base, on: 'hatch' as const }
        : base
    switch (t.tool) {
      case 'speculator':
        if (!first) return
        if (on === 'hatch') {
          const r = this.do_({ ...other, verb: 'put' }, spot, h)
          if (r === 'hatch-takes') {
            h.held = null
            t.by = null
            t.where = 'hatch'
            t.aim = null
          }
          return
        }
        if (on === 'tray' || on === 'egg') {
          if (on === 'egg') {
            this.items.egg.at[1] += 0.2
            this.items.egg.vel = [0, 0.6, 0]
          }
          this.do_(
            { verb: 'put', on: 'tray', with: 'speculator' },
            { at: TRAY },
            h,
          )
          h.held = null
          t.by = null
          t.where = 'tray'
          t.aim = null
          const egg = this.items.egg
          if (s.onTray && egg.here) {
            egg.at = [TRAY[0], TRAY[1] + 0.24, TRAY[2]]
          }
          return
        }
        w.open = 1
        this.say('ratchet', spot.at)
        if (on !== 'junk') this.do_({ ...base, verb: 'prod' }, spot, h)
        return
      case 'stimulator':
        if (first) {
          w.zap = 1
          this.say('zap', spot.at, w.setting / 3)
          this.buzz(h, 0.3 * w.setting)
          this.do_({ ...other, verb: 'zap', setting: w.setting }, spot, h)
          this.spray(spot.at, [0.8, 0.7, 1], 3 * w.setting, 0.7, 1, 0.007, 0.9)
          if (spot.baby !== undefined)
            this.brood.tickle(this.brood.all[spot.baby]!, 0.4)
        }
        return
      case 'tickle':
        w.flutter = 1
        if (first) this.say('flutter', spot.at)
        this.do_({ ...other, verb: 'tickle', dt }, spot, h)
        if (spot.baby !== undefined)
          this.brood.tickle(this.brood.all[spot.baby]!, dt)
        return
      case 'encourager':
        if (first) {
          t.spring.kick(5.2)
          this.say('boing', spot.at)
          this.buzz(h, 0.9)
          this.do_({ ...other, verb: 'punch' }, spot, h)
          if (spot.baby !== undefined) this.bop(this.brood.all[spot.baby]!)
        }
        return
      case 'extractoplasm': {
        if (!first && h.busy > 0) return
        if (this.hosed) {
          const b = spot.asleep
            ? this.brood.all[spot.baby!]!
            : this.near(spot.at, 0.22, (q) => q.asleep)
          if (b) {
            this.suck(h, t, b)
            return
          }
          if (spot.baby !== undefined && w.blow < 0.5) {
            this.slips(h, t, this.brood.all[spot.baby]!)
            return
          }
        }
        h.busy = 0.62
        const out = w.blow > 0.5 || on === 'pouch'
        w.squeeze = 1
        this.say(out ? 'puff' : 'slurp', spot.at)
        this.buzz(h, 0.4)
        const said = this.do_(
          { ...other, verb: out ? 'blow' : 'suck' },
          spot,
          h,
        )
        // With nothing in it to blow, it thinks better of it and turns round by itself.
        if (
          out &&
          w.blow &&
          s.sac < 1 &&
          (said === 'hatch-whistles' || said === 'sac-empty')
        )
          this.later(0.35, () => {
            w.blow = 0
            this.say('valve', t.at)
          })
        if (on === 'junk' && spot.item === 'sandwich' && out && s.sac > 0) {
          s.sac--
          const b = this.items.sandwich,
            n = this.items.snack
          b.here = false
          n.here = true
          n.at = [...b.at]
          n.turn = [...b.turn]
          this.react('snack-made', { verb: 'blow', on: 'junk' }, spot.at, h)
        }
        if (spot.baby !== undefined) {
          const b = this.brood.all[spot.baby]!
          if (out)
            this.brood.drop(
              b,
              add(scale(unit(sub(b.at, this.eyes)), 1.6), [0, 1.8, 0]),
            )
          else {
            this.brood.send(b, mix3(b.at, h.at, 0.7), [0, 1, 0], 2.2)
            b.nerve = 0
          }
        }
        if (out)
          this.spray(
            spot.at,
            s.sac > 0 || on === 'pouch' ? LIME : [0.9, 0.95, 1],
            5,
            0.8,
            0.8,
            0.012,
          )
        return
      }
      case 'grabulator': {
        w.claw = 1
        if (on === 'hatch') {
          if (first) {
            const r = this.do_({ ...other, verb: 'grab' }, spot, h)
            this.clawed = r === 'egg-gripped' || r === 'egg-tugged'
          } else if (this.clawed && moved > 0) {
            const r = this.do_({ ...other, verb: 'pull', dt: moved }, spot, h)
            if (r === 'egg-out') {
              this.clawed = false
              this.eggOut(h)
            } else if (r === 'egg-shies') this.clawed = false
          }
          return
        }
        if (!first) return
        if (on === 'lever') {
          const i = spot.index as 0 | 1
          if (!s.levers[i]) {
            this.do_(
              {
                verb: 'pull',
                on: 'lever',
                index: i,
                by: 'tool',
                with: 'grabulator',
              },
              spot,
              h,
            )
            h.held = null
            t.by = null
            t.where = 'lever'
            t.lever = i
            t.aim = null
            this.say('clamp', spot.at)
          }
          return
        }
        if (spot.baby !== undefined && t.carry < 0) {
          const b = this.brood.all[spot.baby]!
          if (b.id === 0 && s.thief === 'loose') this.drop(this.tools[6]!)
          b.where = 'held'
          b.by = 'claw'
          t.carry = b.id
          this.say('baby-caught', b.at, 1, undefined, b.id)
          return
        }
        if ((on === 'jar' || on === 'jar-lid') && t.carry >= 0) {
          const b = this.brood.all[t.carry]!,
            was = s.thief
          t.carry = -1
          b.where = 'jar'
          b.by = ''
          this.do_(
            {
              verb: 'put',
              on: 'jar',
              with: 'baby',
              baby: b.id,
              asleep: b.asleep,
            },
            spot,
            h,
          )
          this.escapeIn = 9
          if (was === 'loose') {
            const r = this.tools[6]!
            if (r.where === 'stolen' || r.where === 'loose') this.home(r)
          }
          return
        }
        if (on === 'gland') {
          this.say('clamp', spot.at)
          this.do_({ verb: 'prod', on: 'gland' }, spot, h)
          return
        }
        if (
          spot.item &&
          spot.item !== 'egg' &&
          spot.item !== 'jar' &&
          spot.item !== 'jug'
        ) {
          this.release(
            spot.item,
            null,
            add(scale(unit(sub(this.eyes, spot.at)), 1.5), [0, 1.6, 0]),
          )
          this.say('clamp', spot.at)
          return
        }
        this.say('clack', spot.at)
        this.do_({ ...base, verb: 'prod' }, spot, h)
        return
      }
      case 'resonator':
        if (first && on !== 'junk') {
          const n =
            on === 'rib'
              ? (spot.index ?? 0) + 1
              : on === 'egg' && s.ripe >= 1
                ? EGG_SONG[Math.floor(this.time) % 3]!
                : on === 'hatch' || on === 'belly'
                  ? 5
                  : 1
          this.say('listen', spot.at, 1, SCALE[n - 1]! - 12)
          this.attend(spot.at)
        }
        return
    }
  }
  /** Whichever of the brood is nearest to somewhere, of those that will do. */
  private near(
    at: Readonly<Vec3>,
    within_: number,
    want: (b: Baby) => boolean,
  ): Baby | null {
    let best: Baby | null = null,
      least = within_
    for (const b of this.brood.all) {
      if (
        b.where !== 'loose' ||
        (b.id === 0 && this.state.thief === 'hiding') ||
        !want(b)
      )
        continue
      const d = dist(at, add(b.at, scale(b.up, 0.06)))
      if (d < least) {
        least = d
        best = b
      }
    }
    return best
  }
  /** And whichever is most nearly where something points. `wide` in radians, over and above its own size. */
  private toward(
    from: Readonly<Vec3>,
    ahead: Readonly<Vec3>,
    most: number,
    wide: number,
    want: (b: Baby) => boolean,
  ): Baby | null {
    let best: Baby | null = null,
      least = wide
    for (const b of this.brood.all) {
      if (
        b.where !== 'loose' ||
        (b.id === 0 && this.state.thief === 'hiding') ||
        !want(b)
      )
        continue
      const off = sub(add(b.at, scale(b.up, 0.06)), from),
        far = len(off)
      if (far > most || far < 0.01) continue
      const miss =
        Math.acos(clamp(dot(off, ahead) / far, -1, 1)) -
        0.1 / Math.max(0.3, far)
      if (miss < least) {
        least = miss
        best = b
      }
    }
    return best
  }
  /** The Lullaby comes down on something, and whoever is anywhere near it feels sleepy. */
  private strike(
    h: Hand,
    t: ToolBody,
    at: Readonly<Vec3>,
    spot: Spot | null,
    force: number,
  ) {
    t.swing = 1
    t.at_ = [...at]
    h.cool = 0.26
    this.pillow.kick(9 * force + 4)
    this.buzz(h, 0.5 + 0.5 * force)
    this.air.dent(at, 0.16, scale(unit(sub(at, this.eyes)), 0.05))
    const hit = this.brood.all.filter(
      (b) =>
        b.where === 'loose' &&
        !b.asleep &&
        !(b.id === 0 && this.state.thief === 'hiding') &&
        dist(add(b.at, scale(b.up, 0.06)), at) < 0.3,
    )
    for (const b of hit) this.knock(b, force, h)
    if (hit.length) return
    if (!spot) {
      this.say('mallet-swings', at, force)
      return
    }
    this.say('mallet-thumps', at, force)
    if (spot.baby !== undefined) {
      this.brood.all[spot.baby]!.squashV -= 9
      return
    }
    if (!spot.tool && !(spot.item && spot.item !== 'egg'))
      this.do_({ ...told(spot), verb: 'punch', with: 'lullaby' }, spot, h)
  }
  private knock(b: Baby, force: number, h: Hand | null) {
    this.say('bonk', b.at, force, undefined, b.id)
    if (
      this.do_(
        {
          verb: 'punch',
          on: 'baby',
          with: 'lullaby',
          baby: b.id,
          asleep: false,
        },
        { at: b.at },
        h,
      ) !== 'baby-sleeps'
    ) {
      this.bop(b)
      return
    }
    for (let i = 0; i < 7; i++)
      this.spray(add(b.at, [0, 0.1, 0]), GOLD, 1, 0.9, 1.4, 0.008, 0.7)
    const far = Math.hypot(b.at[0], b.at[2]) > 0.8,
      way: Vec3 = far ? [-b.at[0], 0, -b.at[2] - 0.2] : sub(b.at, this.eyes)
    this.brood.sleep(
      b,
      add(scale(unit([way[0], 0, way[2]]), far ? 1.1 : 0.6), [0, 1.5, 0]),
    )
    if (this.quarry === b.id) this.quarry = -1
  }
  /** Up it goes. */
  private suck(h: Hand, t: ToolBody, b: Baby) {
    h.busy = 0.4
    t.works.squeeze = 1
    if (t.works.blow > 0.5) {
      t.works.blow = 0
      this.say('valve', t.at)
    }
    this.say('slurp', b.at)
    this.buzz(h, 0.7)
    this.do_(
      {
        verb: 'suck',
        on: 'baby',
        with: 'extractoplasm',
        baby: b.id,
        asleep: true,
      },
      { at: b.at },
      h,
    )
    b.where = 'hose'
    this.riders.push({ id: b.id, t: 0, from: [...b.at] })
  }
  /** One that is wide awake is far too wriggly: most of the way, and then it is off, in fits. */
  private slips(h: Hand, t: ToolBody, b: Baby) {
    h.busy = 0.62
    t.works.squeeze = 1
    this.say('slurp', b.at)
    this.buzz(h, 0.4)
    this.do_(
      {
        verb: 'suck',
        on: 'baby',
        with: 'extractoplasm',
        baby: b.id,
        asleep: false,
      },
      { at: b.at },
      h,
    )
    b.squashV += 9
    this.brood.send(
      b,
      mix3(b.at, within(t, TIP.extractoplasm), 0.72),
      [0, 1, 0],
      2.6,
    )
    b.perch = -1
    this.later(0.42, () => {
      if (b.where === 'loose' && !b.asleep)
        this.brood.drop(
          b,
          add(scale(unit(sub(b.at, this.eyes)), 1.2), [0, 1.9, 0]),
        )
    })
  }
  private bop(b: Baby) {
    this.brood.drop(b, add(scale(unit(sub(b.at, this.eyes)), 1.1), [0, 2.3, 0]))
    b.dizzy = 2
  }
  private eggOut(h: Hand) {
    const egg = this.items.egg
    egg.at = [HATCH[0], HATCH[1], HATCH[2] - 0.12]
    egg.vel = [0.25, 1.5, -0.9]
    egg.here = true
    egg.rest = 0
    egg.spin = [5, 1, 3]
    this.dennisLets()
    this.mother.gland = null
    this.spray(HATCH, LIME, 22, 1.7, 1, 0.022)
    this.buzz(h, 1)
    this.mother.wobble.kick([0, 0.8, -1.6])
    this.mother.hatch = 1
    this.later(1.2, () => {
      this.mother.hatch = 0
    })
  }
  private hatches(at: Vec3) {
    const egg = this.items.egg,
      b = this.brood.all[0]!
    egg.here = false
    this.state.onTray = false
    this.eggTop.kick(9)
    this.spray(add(at, [0, 0.1, 0]), LIME, 26, 2.6, 1.3, 0.026)
    this.spray(add(at, [0, 0.1, 0]), PINK, 14, 1.8, 1.6, 0.018)
    this.brood.born(b, add(at, [0, 0.12, 0]), [-0.1, 2.6, -0.25])
    b.size = 0.9
    // It looks at you. You look at it. Then it has your instrument, and is gone.
    this.later(1.5, () => {
      b.wave = 1.2
      this.say('baby-coos', b.at, 1, undefined, b.id)
    })
    this.later(3.0, () => {
      const r = this.tools[6]!
      for (const h of [this.left, this.right, this.mouse])
        if (h.held?.kind === 'tool' && h.held.tool === r) h.held = null
      if (r.where === 'lever') this.shift.letGo('tool')
      r.by = null
      r.where = 'stolen'
      this.say('baby-cackle', b.at, 1, undefined, b.id)
      this.brood.goTo(b, HOME_HIDE, 1.9)
    })
    this.applaud()
  }
  /** Somebody small has come down on something that was not made for it. */
  private smash(at: Readonly<Vec3>, much: number) {
    for (let i = 0; i < 4; i++)
      this.spray(
        add(at, [0, 0.05, 0]),
        [WHITE, CHINA, [1, 0.83, 0.4], [0.62, 0.87, 0.94]][
          this.dice.below(4)
        ] as Vec3,
        1,
        1.1 + much,
        1.3,
        0.017,
        0.05,
      )
    this.tiles.forEach((tile, i) => {
      if (dist(TILES[i]!, at) < 0.8) tile.kick(1.2 * much)
    })
    if (at[1] > 2.2) this.jolts.lamp.kick(1.6 * much)
    if (dist(at, MONITOR.at) < 0.8) this.jolts.screen.kick(2.4 * much)
    if (at[2] < -1.1) this.jolts.doors.kick(3 * much)
    if (Math.hypot(at[0] - 1.3, at[2]) < 1.0) this.jolts.rack.kick(2 * much)
    for (const item of [...JUNK, 'snack'] as const) {
      const b = this.items[item]
      if (b.here && !b.by && b.legs <= 0 && dist(b.at, at) < 0.9) {
        b.vel = [
          this.dice.between(-0.4, 0.4),
          1.1 + much,
          this.dice.between(-0.4, 0.4),
        ]
        b.spin = [4, 2, 3]
        b.rest = 0
      }
    }
    if (this.dFeel.left < 0.2)
      this.dFeel = { worry: 1, smile: -0.6, talk: 0.9, left: 0.7 }
  }
  /** Out from behind his back, where it has been all along. */
  private offer() {
    const t = this.tools[MALLET]!
    if (t.where !== 'away' || this.state.mallet) return
    t.where = 'offered'
    t.t = 0
    this.dFeel = { worry: 0.8, smile: 0.3, talk: 0.8, left: 3 }
    this.later(0.75, () => {
      if (t.where === 'offered') {
        this.say('mallet-offered', t.at)
        this.attend(t.at, 2.5)
      }
    })
  }
  /** What goes on by itself while they are out: the hose, and whoever is in it. */
  private outbreak(dt: number) {
    const s = this.state,
      t = this.tools[5]!,
      m = this.mother,
      d = this.dennis
    const out =
      this.riders.length > 0 ||
      (this.hosed && (t.where === 'held' || t.where === 'loose'))
    if (out && this.hoseOut <= 0) this.say('hose-on', t.at)
    this.hoseOut = clamp(this.hoseOut + (out ? dt / 0.35 : -dt / 0.25))
    for (const r of [...this.riders]) {
      const b = this.brood.all[r.id]!
      r.t += dt
      const end = within(t, TIP.extractoplasm)
      if (r.t < SWALLOW) {
        const k = r.t / SWALLOW
        b.at = mix3(r.from, end, k * k)
        b.size = 1 - 0.88 * k * k
        b.up = unit(mix3(b.up, sub(end, r.from), 0.2))
        continue
      }
      b.size = 0
      b.at = this.along_(clamp((r.t - SWALLOW) / TRAVEL))
      if (r.t < SWALLOW + TRAVEL) continue
      this.riders.splice(this.riders.indexOf(r), 1)
      b.where = 'jar'
      b.size = 0.35
      b.at = add(this.items.jar.at, [0, 0.33, 0])
      b.squashV = -8
      this.lid.kick(1.6)
      this.do_(
        { verb: 'put', on: 'jar', with: 'hose', baby: b.id, asleep: true },
        { at: b.at },
        null,
      )
      const all = this.shift.gather()
      if (all)
        this.react(all, { verb: 'put', on: 'jar' }, this.items.jar.at, null)
    }
    // A twelfth at a time, and each one a surprise to him.
    if (s.egg === 'pouch' && s.scale && s.pouchGoo > 0) {
      const k = Math.min(12, Math.floor(s.ripe * 12 + 1e-6))
      if (this.inflated < 0) this.inflated = k
      else if (k > this.inflated) {
        this.inflated = k
        d.swell = 1.06 + (0.34 * k) / 12
        d.wobble.kick([0.2, 0.5, 0])
        this.say('dennis-inflates', d.world([0, 1.0, -0.3]), 0.5 + k / 24, k)
      }
    } else this.inflated = -1
    // Full to here.
    const full = s.poured >= 1 && !s.done
    this.bloat += ((full ? 1 : 0) - this.bloat) * ease(full ? 1.2 : 9, dt)
    m.stuffed = this.bloat
    this.belch = Math.max(0, this.belch - dt)
    if (full) {
      this.groan -= dt
      if (this.groan <= 0) {
        this.groan = 2.6 + this.dice.next() * 2
        m.wobble.kick([0.3, 0.7, -0.3])
        this.feel = { smile: -0.7, talk: 0.05, tilt: 0.06, left: 2 }
      }
      if (!this.gestures[0])
        this.gesture(
          0,
          2.2,
          (q) => [-0.4, 1.16 + 0.02 * Math.sin(q * 3), 0.84],
          [0, 1.1, 1.4],
        )
      if (!this.gestures[1])
        this.gesture(
          1,
          2.2,
          (q) => [0.42, 1.14 - 0.02 * Math.sin(q * 3), 0.84],
          [0, 1.1, 1.4],
        )
    }
    for (const j of Object.values(this.jolts)) j.step(dt, 0)
    this.tools[MALLET]!.works.flat = this.pillow.step(dt, 0) * 0.5
  }
  /** Where along the hose. */
  private hosePath(): [Vec3, Vec3, Vec3, Vec3] {
    const t = this.tools[5]!,
      a = within(t, [0, -0.115, -0.02]),
      jar = this.items.jar,
      z = add(jar.at, turn(jar.turn, [0, 0.4, 0])),
      k = smooth(this.hoseOut),
      end = mix3(a, z, k)
    return [
      a,
      add(a, scale(turn(t.turn, [0, -0.7, -0.7]), 0.34 * k)),
      add(end, [0, 0.42 * k, 0]),
      end,
    ]
  }
  private along_(k: number): Vec3 {
    return bezier(this.hosePath(), k)
  }
  private applaud(seconds = 3) {
    for (let i = 0; i < 4; i++) {
      const pair = i < 2 ? 0.2 : 0.05,
        side = i % 2 ? 1 : -1
      this.gestures[i] = {
        left: seconds,
        at: (t) => [
          side * (0.05 + 0.15 * Math.abs(Math.sin(t * (i < 2 ? 9 : 11)))),
          1.42 + pair,
          0.86 - (i < 2 ? 0 : 0.08),
        ],
        palm: [-side * 2, 1.4 + pair, 0.86],
      }
    }
    this.feel = { smile: 1, talk: 0.7, tilt: 0.1, left: seconds }
    this.mother.laugh(1.2)
    this.later(0.1, () => this.say('applause', [0, 1.5, 1], 1))
  }
  private attend(at: Readonly<Vec3>, seconds = 1.4) {
    this.attention = [...at]
    this.attentionFor = seconds
  }
  private gesture(
    i: number,
    seconds: number,
    at: (t: number) => Vec3,
    palm?: Vec3,
    up?: Vec3,
  ) {
    this.gestures[i] = {
      left: seconds,
      at,
      ...(palm ? { palm } : {}),
      ...(up ? { up } : {}),
    }
  }
  /** Whoever is about to, sings. */
  private sing(
    who: 'mother' | 'egg' | 'dennis' | 'machine',
    notes: readonly number[],
  ) {
    this.singing = { who, notes: [...notes], i: 0, t: 0 }
  }

  /** What everybody makes of it. */
  private react(what: string, a: Act, at: Readonly<Vec3>, h: Hand | null) {
    if (what === 'nothing') return
    const last = this.said.get(what) ?? -9,
      lasting = LASTING.has(what),
      again =
        this.time - last <
        (lasting
          ? 0.34
          : a.verb === 'tickle'
            ? 1.1
            : a.verb === 'prod'
              ? 0.2
              : 0)
    if (again && !lasting) return
    if (!again) {
      this.said.set(what, this.time)
      this.say(what, at, 1, undefined, a.baby)
    }
    this.attend(at)
    const m = this.mother,
      d = this.dennis,
      s = this.state,
      away = unit(sub(at, this.eyes)),
      feel = (smile: number, talk: number, left: number, tilt = 0) => {
        this.feel = { smile, talk, tilt, left }
      },
      fret = (worry: number, talk = 0, left = 2, smile = -0.4) => {
        this.dFeel = { worry, smile, talk, left }
      }
    if (!this.state.found.includes(what) && this.state.found.length < 200)
      this.state.found.push(what)
    if (!again && !lasting) this.changed = true
    switch (what) {
      case 'hello':
        feel(1, 0.8, 2.4, 0.12)
        m.laugh(0.8)
        this.gesture(1, 1.2, () => [0.34, 1.62, 0.72], this.eyes)
        this.wake = 0.6
        fret(0.3, 0.5, 2, 0.6)
        break
      case 'high-five':
        feel(1, 0.6, 1.4)
        this.mother.arms[1]!.tip.kick(scale(away, 2))
        break
      case 'giggle':
      case 'mother-laughs':
      case 'hatch-ticklish':
        feel(
          1,
          0.55 + 0.25 * Math.sin(this.time * 16),
          0.6,
          0.12 * Math.sin(this.time * 7),
        )
        if (!again) {
          m.laugh(0.7)
          if (a.on === 'lobe') m.lobe.kick([this.dice.between(-1, 1), 0.5, 0])
        }
        if (what === 'mother-laughs') {
          this.motherTickled = 1.2
          this.both()
        }
        break
      case 'hatch-loosens':
        feel(1, 0.9, 1.6, 0.15)
        m.laugh(1.2)
        break
      case 'hatch-shuts':
        m.hatch = 0
        break
      case 'lobe-swings':
        m.lobe.kick(scale(away, 5))
        feel(0.2, 0.4, 1)
        break
      case 'lobe-honks':
        m.lobeBig = 1.5
        this.later(0.5, () => {
          m.lobeBig = 1
        })
        feel(-0.2, 0.5, 0.8)
        break
      case 'lobe-prodded':
        m.lobe.kick(scale(away, 1.6))
        break
      case 'hatch-spits':
        m.hatch = 0.25
        this.later(0.18, () => {
          m.hatch = 0
        })
        feel(0.7, 0.2, 1.2, -0.12)
        this.spray(at, LIME, 5, 1.2)
        if (h?.held?.kind === 'tool') {
          const t = h.held.tool
          h.held = null
          t.by = null
          t.where = 'loose'
          t.t = 0
          t.vel = [0.3, 1.9, -1.5]
          if (h.id === 'mouse') this.later(1.1, () => this.home(t))
        }
        break
      case 'hatch-takes':
        m.pried = 0.34
        m.hatch = 0
        feel(0.1, 0.35, 1.2)
        for (const e of m.eyes) e.wide = 1
        break
      case 'hatch-ratchets':
        m.pried = 0.34 + s.cranks * 0.22
        this.crank()
        feel(0.2, 0.2 + s.cranks * 0.1, 0.8)
        break
      case 'hatch-opens':
        m.pried = 1
        this.crank()
        feel(0.9, 0.9, 1.8)
        this.spray(at, LIME, 8, 0.9)
        fret(0.75, 0.4)
        break
      case 'hatch-flinches':
      case 'hatch-kisses':
      case 'hatch-shy':
        m.hatch = -0.05
        feel(0.3, 0.1, 0.8, -0.1)
        this.later(0.3, () => {
          m.hatch = 0
        })
        break
      case 'hatch-burps':
        m.hatch = 0.5
        this.later(0.25, () => {
          m.hatch = 0
        })
        this.spray(at, LIME, 7, 1.4)
        feel(0.8, 0.7, 1)
        m.laugh(0.6)
        break
      case 'hatch-spins':
        m.hatch = 0.35
        this.later(0.6, () => {
          m.hatch = 0
        })
        break
      case 'goo-slurps':
      case 'goo-gone':
        feel(0.4, 0.4, 1)
        this.spray(at, LIME, 6, 0.6)
        break
      case 'goo-returns':
        this.spray(at, LIME, 8, 0.9)
        feel(-0.3, 0.2, 1)
        break
      case 'found-badge':
      case 'found-keys':
      case 'found-small':
      case 'found-sandwich': {
        const item = what.slice(6) as Junk,
          b = this.items[item]
        b.here = true
        b.at = [HATCH[0], HATCH[1], HATCH[2] - 0.05]
        b.vel = [this.dice.between(-0.4, 0.4), 1.5, -1.0]
        b.spin = [6, 3, 0]
        this.spray(at, LIME, 6, 1)
        feel(item === 'sandwich' ? 1 : 0.2, 0.6, 1.6, 0.15)
        for (const e of m.eyes) e.look(b.at)
        break
      }
      case 'dig-goo':
      case 'dig-deep':
        feel(0.8, 0.5, 1)
        this.spray(at, s.goo ? LIME : PINK, 4, 0.6)
        break
      case 'claw-slips':
        feel(0.4, 0.2, 1, 0.1)
        this.spray(at, LIME, 5, 0.7)
        break
      case 'egg-shies':
        this.eggDepth = 1.35
        feel(0.9, 0.5, 1.2, -0.15)
        this.point(this.glandAt(), 1.6)
        break
      case 'egg-gripped':
        feel(-0.1, 0.4, 1)
        break
      case 'egg-tugged':
        this.eggDepth = clamp(1 - s.tugs, 0.05, 1)
        feel(-0.4, 0.5 + 0.3 * Math.sin(this.time * 9), 0.5)
        if (!again) {
          m.wobble.kick([0, 0.2, -0.9])
          fret(1, 0.6, 1)
        }
        this.buzz(h, 0.25)
        break
      case 'egg-out':
        feel(1, 1, 2.5)
        fret(0.2, 0.9, 3, 1)
        break
      case 'drum-pops':
        m.drumOut = 1
        m.hit(scale(away, 1.1))
        feel(0.6, 0.9, 1.2, 0.1)
        break
      case 'drum-booms':
      case 'mother-unmoved':
        m.hit(scale(away, 1.3))
        feel(what === 'mother-unmoved' ? -0.1 : 0.3, 0.1, 1.2)
        m.eyes[1]!.wide = 0.35
        this.later(1, () => {
          m.eyes[1]!.wide = 0.72
        })
        break
      case 'gland-retreats':
        m.drumOut = 0
        m.gland = null
        feel(0.8, 0.3, 1)
        break
      case 'lantern-lights':
        feel(1, 0.6, 2)
        this.eggDepth = 1
        this.spray(at, [1, 0.95, 0.6], 8, 0.6, 1, 0.009, 1)
        break
      case 'lantern-raspberry':
        m.lanternBig = 1.5
        this.later(0.7, () => {
          m.lanternBig = 1
        })
        feel(0.6, 0.6, 1.2)
        break
      case 'lantern-balloons':
        m.lanternBig = 2.7
        this.later(1.4, () => {
          m.lanternBig = 1
          this.say('lantern-raspberry', LANTERN)
        })
        feel(-0.3, 0.9, 1.6)
        for (const e of m.eyes) e.wide = 1
        break
      case 'bloom-locked':
        if (!again) {
          this.point(BLOOM, 1.4, 0)
          m.lockTurn += 0.25
          this.later(0.15, () => {
            m.lockTurn -= 0.25
          })
        }
        break
      case 'bloom-turning':
        m.lockTurn = s.unlocked * Math.PI * 2.2
        this.dennis.keyTurn = m.lockTurn
        break
      case 'bloom-opens':
        m.bloom = 1
        m.lockGone = 1
        feel(1, 0.8, 2)
        fret(0, 0.8, 3, 1)
        this.spray(at, [1, 0.85, 0.4], 12, 0.9, 1, 0.01, 1)
        this.later(1, () => {
          this.dennis.keyTo = null
          for (const q of [this.left, this.right, this.mouse])
            if (q.held?.kind === 'fix' && q.held.on === 'key') q.held = null
        })
        break
      case 'bloom-spits':
      case 'bloom-sneezes':
        this.spray(at, PINK, 5, 1)
        break
      case 'mother-pats':
        if (!again) {
          this.gesture(
            1,
            1.5,
            (t) => add(this.eyes, [0.22, -0.28 + 0.05 * Math.sin(t * 9), 0.3]),
            add(this.eyes, [0, -0.6, 0]),
          )
          feel(0.9, 0.2, 1.4)
        }
        break
      case 'mother-hair':
        for (const e of m.eyes) e.wide = 1
        m.wobble.kick([0.6, 0.9, 0])
        feel(0.1, 0.8, 1)
        break
      case 'mother-kiss':
        m.wobble.kick(scale(away, -1.4))
        feel(0.7, 0.3, 1)
        break
      case 'mother-ripples':
        m.wobble.kick(scale(away, 1.6))
        feel(0.8, 0.5, 1)
        break
      case 'eats-sandwich':
        feel(1, 1, 1.6, 0.1)
        this.chew(3)
        break
      case 'eats-snack':
        feel(1, 1, 3, 0.15)
        this.chew(6)
        this.later(2, () => {
          this.applaud(3)
          m.aglow = 0.35
          this.later(4, () => {
            if (!s.done) m.aglow = 0
          })
        })
        break
      case 'eats-badge':
      case 'eats-keys':
      case 'eats-small':
        feel(-0.6, 0.9, 1.4, -0.2)
        break
      case 'snack-made':
        feel(1, 0.4, 2)
        this.spray(at, LIME, 10, 0.7)
        break
      case 'rung':
      case 'rung-again':
        d.loose = s.ladder
        fret(0.4 - s.ladder * 0.04, 0.4, 1.4, 0.4)
        break
      case 'rung-slips':
        d.loose = s.ladder
        fret(0.9, 0.5, 1.4)
        break
      case 'pouch-opens':
        d.loose = 8
        fret(0, 1, 3, 1)
        d.swell = 1.1
        this.spray(at, [1, 0.8, 0.4], 10, 0.8, 1, 0.01, 0.8)
        this.applaud(2)
        break
      case 'pouch-shut':
      case 'pouch-knocks':
      case 'pouch-clenches':
        if (!again) {
          d.wobble.kick(scale(away, 1.2))
          fret(0.9, 0.5)
          this.later(0.8, () => {
            if (!this.state.scale) this.sing('dennis', [1, 2, 3])
          })
        }
        break
      case 'egg-in':
      case 'egg-in-dry':
        d.holding = 1
        d.swell = 1.22
        this.items.egg.here = false
        fret(what === 'egg-in' ? 0.5 : 0.95, 0.7, 2.4)
        this.spray(at, LIME, 6, 0.6)
        break
      case 'pouch-filled':
        d.swell = 1.24
        fret(0.2, 0.6, 2, 0.5)
        this.spray(at, LIME, 10, 0.7)
        break
      case 'pouch-warms':
      case 'dennis-calms':
      case 'dennis-giggles':
        fret(0.1, 0.4 + 0.2 * Math.sin(this.time * 14), 1.2, 0.8)
        if (what === 'dennis-giggles') {
          this.dennisTickled = 1.2
          this.both()
        }
        if (!again) d.wobble.kick([0.3, 0.4, 0])
        break
      case 'pouch-kicks':
      case 'dennis-faints':
        d.crouch = what === 'pouch-kicks' ? 0.4 : 1
        this.later(what === 'pouch-kicks' ? 0.4 : 1.5, () => {
          d.crouch = 0
        })
        d.wobble.kick(scale(away, 2))
        fret(1, 0.9, 1.6)
        break
      case 'pouch-transforms':
        d.swell = 1.4
        this.later(1.5, () => {
          d.swell = 1
        })
        fret(1, 0.8, 2)
        break
      case 'ripe':
        d.swell = 1.42
        d.ripe = 1
        fret(0.7, 1, 2)
        this.later(1.1, () => {
          d.swell = 1
          d.holding = 0
          s.egg = 'out'
          const egg = this.items.egg
          egg.here = true
          egg.at = d.world([0, 1.02, -0.46])
          egg.vel = add(
            scale(unit(sub([0.05, 1.2, 0.2], egg.at)), 1.1),
            [0, 1.5, 0],
          )
          egg.spin = [3, 2, 1]
          egg.rest = 0
          this.spray(egg.at, LIME, 14, 1.2)
          this.say('pouch-spits', egg.at)
          this.changed = true
        })
        break
      case 'rib':
        d.strike(a.index ?? 0)
        this.tune((a.index ?? 0) + 1, at as Vec3, 'rib')
        fret(0.2, 0.3, 1.2, 0.7)
        break
      case 'honk':
      case 'honk-calls':
        d.honk.x = 0.5
        fret(0.5, 0.9, 1.2, 0.3)
        if (what === 'honk-calls')
          this.brood.summon(d.world([0.1, 0, -0.62]), 0.26, this.world())
        break
      case 'dennis-stripes':
        d.wobble.kick([0.9, 1.2, 0.4])
        fret(1, 1, 1.5)
        for (let i = 0; i < 8; i++) this.later(i * 0.07, () => d.strike(i))
        break
      case 'dennis-shakes':
        fret(0.1, 0.4, 1.5, 0.8)
        break
      case 'key-led':
      case 'key-curls':
        fret(0.5, 0.3, 1.5, 0.2)
        if (what === 'key-curls') d.keyTurn += 1
        break
      case 'egg-bounces': {
        const egg = this.items.egg
        if (!egg.by) {
          this.cupped = 0
          egg.vel = [
            this.dice.between(-1, 1),
            2.4,
            this.dice.between(-1.2, 0.2),
          ]
          egg.spin = [4, 2, 5]
          s.onTray = false
        }
        fret(1, 0.9, 1.4)
        feel(0.8, 0.5, 1)
        break
      }
      case 'egg-too-hard':
      case 'egg-punches-back':
        this.eggShake = 1
        this.eggTop.kick(1.2)
        if (what === 'egg-punches-back' && h) {
          h.lunge = -0.6
          this.buzz(h, 1)
        }
        feel(0.9, 0.6, 1)
        break
      case 'egg-sings':
        this.sing('egg', s.ripe >= 1 ? EGG_SONG : [3, 1])
        this.eggShake = 0.6
        break
      case 'egg-hums':
        if (!again) this.sing('egg', EGG_SONG)
        break
      case 'egg-wriggles':
      case 'egg-laughs':
      case 'egg-dizzy':
        this.eggShake = 0.8
        break
      case 'egg-hysterics':
        this.eggShake = 1.3
        feel(1, 0.7, 1)
        break
      case 'egg-cracks':
        this.eggShake = 1.4
        this.eggGlow = 1
        this.spray(at, [1, 0.9, 0.6], 10, 0.9, 1, 0.012, 0.6)
        feel(1, 0.8, 1.6)
        break
      case 'egg-turning':
        this.eggYaw = s.twisted * 2.4
        break
      case 'egg-uncapped':
        this.eggYaw = 2.4
        this.eggShake = 1
        feel(1, 0.5, 1)
        break
      case 'egg-shivers':
        this.eggShake = 0.7
        break
      case 'hatches':
        this.hatches(this.items.egg.at)
        fret(0, 1, 3, 1)
        break
      case 'thief-lured':
      case 'thief-blown': {
        const b = this.brood.all[0]!
        b.nerve = 0
        if (what === 'thief-blown') {
          b.where = 'loose'
          this.brood.drop(b, [-1.9, 2.0, -0.2])
          this.spray(at, [0.9, 0.9, 0.95], 8, 1)
        } else {
          const to: Vec3 = h
            ? mix3([h.at[0], 0, h.at[2]], [0.45, 0, 0.05], 0.4)
            : [0.45, 0, 0.05]
          this.brood.send(b, to, [0, 1, 0], 0.9)
          b.doing = 'come'
          b.timer = 7
        }
        break
      }
      case 'thief-giggles':
      case 'thief-knocks-back':
        if (!again) this.brood.all[0]!.wave = 1
        break
      case 'baby-in':
        if (a.with === 'baby') this.lid.to = 0
        if (!a.asleep) {
          const b = this.brood.all.find((q) => q.where === 'jar')
          if (b) b.wave = 1.5
        }
        feel(0.9, 0.4, 0.8)
        if (s.inJar === 1 && !s.called) this.callIn = 1.6
        break
      case 'lid-opens':
      case 'lid-shuts':
        break
      case 'baby-sleeps':
        feel(0.9, 0.5, 0.9, 0.08)
        fret(0.3, 0.4, 0.8, 0.4)
        break
      case 'baby-slips':
        feel(1, 0.6, 1)
        break
      case 'mother-glares':
        m.hit(scale(away, 0.5))
        this.feel = { smile: -1, talk: 0, tilt: 0, left: 1.9 }
        for (const e of m.eyes) {
          e.wide = 0.3
          e.look(this.eyes)
        }
        this.attend(this.eyes, 1.9)
        fret(1, 0, 1.8)
        break
      case 'gathered':
        for (const b of this.brood.all)
          if (b.where === 'jar') {
            b.asleep = true
            b.wave = 0
          }
        this.riot = false
        if (!s.mallet) {
          this.shift.arm()
          d.play[HOLDS] = null
          const t = this.tools[MALLET]!
          if (t.where === 'away') {
            t.at = d.world([0, 1.1, 0.3])
            t.where = 'loose'
          }
          this.home(t)
        }
        this.changed = true
        this.applaud(2.4)
        fret(0.2, 0.8, 2, 0.8)
        break
      case 'clutch':
        this.layClutch()
        break
      case 'mother-nods':
        feel(0.9, 0.2, 0.8)
        m.laugh(0.3)
        break
      case 'tile-falls':
        this.tiles[HOLLOW]!.kick(7)
        this.tileFell = 0.001
        this.tileV = scale(unit(sub([0, 1.2, 0], TILES[HOLLOW]!)), 1.1)
        this.items.fuse.here = true
        this.items.fuse.at = add(
          TILES[HOLLOW]!,
          scale(unit([-TILES[HOLLOW]![0], 0, -TILES[HOLLOW]![2]]), 0.05),
        )
        this.items.fuse.vel = add(
          scale(unit([-TILES[HOLLOW]![0], 0, -TILES[HOLLOW]![2]]), 0.75),
          [0, 0.5, 0],
        )
        this.items.fuse.rest = 0
        break
      case 'tile-solid':
      case 'tile-taps':
      case 'tile-open':
        this.tiles[a.index ?? 0]!.kick(what === 'tile-taps' ? 0.6 : 2.4)
        if (a.index === HOLLOW && !s.tile) this.say('tile-hollow', at)
        break
      case 'fuse-in':
        this.items.fuse.by = null
        fret(0.4, 0.5)
        feel(0.8, 0.3, 1)
        break
      case 'machine-wakes':
        this.spray(at, [0.7, 0.8, 1], 14, 1.2, 1, 0.008, 1)
        feel(1, 0.7, 2)
        fret(0.9, 0.8, 2)
        this.shiver = 1
        break
      case 'machine-tickled':
      case 'machine-snores':
      case 'machine-hiccups':
      case 'machine-dents':
      case 'machine-spits':
        this.shiver = 0.6
        break
      case 'machine-dead':
      case 'machine-empty':
        if (!again)
          this.point(s.fuse === 'in' ? SOCKET : TILES[HOLLOW]!, 1.2, 0)
        break
      case 'lever-down':
      case 'lever-clunks':
        this.shiver = 0.3
        break
      case 'blend-starts':
        fret(0.8, 1, 9, 0.6)
        feel(1, 0.6, 9)
        for (const b of this.brood.all) if (b.where === 'machine') b.wave = 9
        break
      case 'blend-done':
        for (const b of this.brood.all) b.where = 'gone'
        this.dennisLets()
        for (const t of this.tools) if (t.where === 'lever') this.home(t)
        feel(1, 0.5, 2)
        this.changed = true
        break
      case 'pouring':
        this.slosh = 1
        feel(1, 0.7, 0.6)
        m.aglow = s.poured * 0.6
        break
      case 'poured':
        this.emptyJug()
        m.bloom = 0
        this.groan = 0.9
        this.changed = true
        fret(0.9, 0.3, 3)
        this.later(0.9, () => this.say('mother-bloats', [0, 1.2, 1.0]))
        break
      case 'mother-burps':
        this.belches(at)
        break
      case 'horn-answers':
      case 'horn-sneezes':
        this.skronk.left = 3.5
        this.skronk.talk = 3.2
        break
      case 'window-ducks':
        this.staffDuck = 2.5
        break
      case 'chart-turns': {
        const ids = Object.keys(this.pages) as SheetId[]
        this.page = ids[(ids.indexOf(this.page) + 1) % ids.length]!
        this.pageHeld = 14
        break
      }
      case 'baby-bounces':
        if (h && a.with !== 'encourager') {
          const b = this.brood.all.find((q) => dist(q.at, at) < 0.2)
          if (b) this.bop(b)
        }
        break
      case 'leave':
        this.onLeave?.()
        break
      default:
        break
    }
  }
  private motherTickled = 0
  private dennisTickled = 0
  private shiver = 0
  /** Both at once: nobody has ever written down what happens. */
  private both() {
    if (
      this.motherTickled > 0 &&
      this.dennisTickled > 0 &&
      this.partyFor <= 0
    ) {
      this.motherTickled = this.dennisTickled = 0
      this.say('both-tickled', [-0.6, 1.5, 0.9])
      this.partyFor = 6
      this.mother.aglow = 0.3
      this.later(6, () => {
        if (!this.state.done) this.mother.aglow = 0
      })
      if (!this.state.found.includes('both')) this.state.found.push('both')
    }
  }
  private crank() {
    const t = this.tools[0]!
    t.works.crank += 1
    t.works.open = this.state.cranks / 3
  }
  private chew(n: number) {
    for (let i = 0; i < n; i++)
      this.later(0.2 + i * 0.35, () => {
        this.feel = { smile: 0.6, talk: i % 2 ? 0.1 : 0.7, tilt: 0, left: 0.4 }
        this.say('chew', [0, 1.85, 1.1], 0.7)
      })
  }
  private point(at: Readonly<Vec3>, seconds: number, arm = at[0] < 0 ? 0 : 1) {
    const from = this.mother.arms[arm]!.root
    this.gesture(
      arm,
      seconds,
      (t) =>
        add(
          add(
            from,
            scale(unit(sub(at, from)), Math.min(0.85, dist(at, from) * 0.72)),
          ),
          [0, 0.02 * Math.sin(t * 7), 0],
        ),
      add(at, [0, -0.4, 0]),
      sub(at, from),
    )
  }
  private layClutch() {
    this.feel = { smile: 1, talk: 1, tilt: 0, left: 4 }
    this.dFeel = { worry: 1, smile: 0.2, talk: 1, left: 5 }
    this.mother.hatch = 1.1
    for (let i = 0; i < 11; i++)
      this.later(0.5 + i * 0.26, () => {
        const a = (((i * 0.618) % 1) - 0.5) * 2.2
        this.clutch.push({
          at: [HATCH[0], HATCH[1], HATCH[2] - 0.08],
          vel: [
            Math.sin(a) * 1.7,
            1.4 + this.dice.next() * 1.3,
            -Math.cos(a) * (0.9 + this.dice.next() * 1.3),
          ],
          t: 1.2 + i * 0.35 + this.dice.next() * 1.6,
          id: i + 1,
          spin: this.dice.between(-9, 9),
          out: false,
        })
        this.say('pop', HATCH, 1)
        this.mother.wobble.kick([0, 0.6, -1.1])
        this.spray(HATCH, LIME, 4, 1.3)
      })
    this.later(3.8, () => {
      this.mother.hatch = 0
    })
  }
  private emptyJug() {
    const jug =
      this.mouse.held?.kind === 'item' && this.mouse.held.item === 'jug'
        ? this.mouse
        : this.left.held?.kind === 'item' && this.left.held.item === 'jug'
          ? this.left
          : this.right.held?.kind === 'item' && this.right.held.item === 'jug'
            ? this.right
            : null
    if (jug) {
      jug.held = null
      this.items.jug.by = null
      this.jugHome = 0.01
    }
  }
  /** It has been a long time coming. */
  private belches(at: Readonly<Vec3>) {
    const m = this.mother,
      mouth: Vec3 = [0, 1.76, 1.02]
    this.belch = 2.3
    this.bloat = 0.4
    this.changed = true
    this.feel = { smile: 0.2, talk: 1.25, tilt: 0, left: 1.7 }
    this.dFeel = { worry: 1, smile: -0.5, talk: 1, left: 2 }
    m.hit([0, 0.5, 1.4])
    for (const e of m.eyes) e.wide = 1
    this.dennis.wobble.kick([-1.4, 0.6, -0.4])
    this.gestures[0] = this.gestures[1] = null
    void at
    for (let i = 0; i < 9; i++)
      this.later(i * 0.13, () => {
        this.spray(mouth, i % 2 ? LIME : PINK, 3, 1.5, 0.7, 0.03, 0.3)
        m.wobble.kick([this.dice.between(-0.6, 0.6), 0.5, 0.4])
      })
    this.jolts.lamp.kick(2.6)
    this.jolts.screen.kick(2.5)
    this.jolts.doors.kick(4)
    this.jolts.rack.kick(2.4)
    this.staffDuck = 1.6
    for (const item of JUNK) {
      const b = this.items[item]
      if (b.here && !b.by) {
        b.vel = [this.dice.between(-0.6, 0.6), 2, -1.2]
        b.rest = 0
      }
    }
    this.later(1.2, () => {
      this.feel = { smile: 1, talk: 0.05, tilt: 0.08, left: 1.2 }
    })
    this.later(2.3, () => this.party())
  }
  private party() {
    const s = this.state
    s.done = true
    this.changed = true
    this.mother.aglow = 1
    this.mother.bloom = 0
    this.partyFor = 40
    this.confetti = 9
    this.applaud(5)
    this.dFeel = { worry: 0, smile: 1, talk: 0.8, left: 40 }
    this.skronk.left = 14
    this.skronk.talk = 5
    this.skronk.wave = 6
    this.say('party', [0, 1.5, 1])
    this.later(1, () => this.say('organs', HATCH))
  }
  private world() {
    const eyes = this.eyes,
      hands = [this.left, this.right, this.mouse]
        .filter((h) => h.seen > 0.5)
        .map((h) => h.at)
    return {
      dice: this.dice,
      eyes,
      hands,
      quiet: this.quiet,
      mood: this.shift.mood,
      tilt: this.tilt,
      jar: this.items.jar.at,
      jarTurn: this.items.jar.turn,
      machine: REMIXER.at,
      lid: this.state.lid,
      amok: this.amok,
      ahead: this.look,
      say: (what: string, at: Vec3, much?: number, who?: number) => {
        this.say(what, at, much, undefined, who)
        if (what === 'baby-smash') this.smash(at, much ?? 1)
      },
    }
  }

  // ---- Every frame

  update(dt: number, input: Input) {
    dt = Math.min(dt, 0.05)
    this.time += dt
    this.air.clear()
    this.eyes = [...input.eyes]
    this.look = unit(input.look)
    this.tilt = input.tilt ?? 0
    this.headset = !!input.hands
    for (const due of this.queue.filter((q) => q.at <= this.time)) {
      this.queue.splice(this.queue.indexOf(due), 1)
      due.do()
    }
    for (const what of this.shift.tick(dt))
      this.react(
        what,
        { verb: 'prod', on: 'machine' },
        what.startsWith('blend')
          ? REMIXER.at
          : what === 'ripe'
            ? this.dennis.world([0, 1, -0.3])
            : HATCH,
        null,
      )
    this.quiet += dt
    this.motherTickled = Math.max(0, this.motherTickled - dt)
    this.dennisTickled = Math.max(0, this.dennisTickled - dt)
    this.shiver = Math.max(0, this.shiver - dt * 1.5)
    this.slosh = Math.max(0, this.slosh - dt * 3)
    this.spotted = this.spots()
    for (const h of [this.left, this.right]) {
      const now = input.hands?.find((q) => q.id === h.id && !q.away)
      h.seen = now ? 1 : 0
      if (now) this.reach(h, now, dt)
      else if (h.held && input.hands) this.putBack(h)
    }
    if (input.pointer) this.pointer(input.pointer, dt)
    else {
      this.mouse.seen = 0
      if (this.mouse.held) this.putBack(this.mouse)
      this.mouse.near = null
    }
    this.carry(dt)
    this.bodies(dt)
    this.eggs(dt)
    this.machine(dt)
    this.outbreak(dt)
    this.minds(dt)
    this.brood.update(dt, this.world())
    this.mother.update(dt, () => this.dice.next())
    this.dennis.update(dt, () => this.dice.next())
    this.draw(dt)
  }

  // ---- Hands in a headset

  private reach(h: Hand, now: HandIn, dt: number) {
    const was = h.at,
      wasTurn = h.turn,
      vel = dt > 0 ? scale(sub(now.at, was), 1 / dt) : ([0, 0, 0] as Vec3)
    h.vel = mix3(h.vel, len(vel) > 12 ? [0, 0, 0] : vel, ease(30, dt))
    h.at = [...now.at]
    h.turn = [...now.turn]
    h.ahead = turn(now.turn, [0, 0, 1])
    h.up = turn(now.turn, [0, 1, 0])
    h.cool = Math.max(0, h.cool - dt)
    h.busy = Math.max(0, h.busy - dt)
    h.lunge *= 1 - ease(8, dt)
    const gripped = now.grip && !h.grip,
      opened = !now.grip && h.grip,
      pressed = now.trigger && !h.trigger
    h.grip = now.grip
    h.trigger = now.trigger
    const speed = len(h.vel),
      palm = add(h.at, scale(h.ahead, 0.06))
    if (h.held?.kind === 'tool') {
      this.wield(h, h.held.tool, pressed, now.trigger, dt)
      if (opened) this.let(h)
      return
    }
    if (h.held) {
      if (h.held.kind === 'fix') {
        this.lead(h, h.held, add(h.at, h.held.off), wasTurn, dt)
        if (opened && h.held) {
          const f = h.held
          h.held = null
          if (f.kind === 'fix') this.unfix(f, h)
        }
        return
      }
      if (h.held.kind === 'item' && h.held.item === 'jug') this.pour(h, dt)
      if (
        h.held?.kind === 'item' &&
        h.held.item === 'jar' &&
        this.state.gathered &&
        this.state.power &&
        dist(this.items.jar.at, REMIXER.at) < 0.62 &&
        this.hopIn <= 0 &&
        this.state.inMachine < BABIES
      )
        this.hopIn = 0.2
      if (opened) {
        const at = palm,
          spot = this.nearest(at, 0.14, (q) =>
            [
              'pouch',
              'tray',
              'jar',
              'jar-lid',
              'machine',
              'jug',
              'socket',
              'bloom',
              'mother',
              'hatch',
            ].includes(q.on),
          )
        this.place(h, spot, null, scale(h.vel, 1.15))
      }
      return
    }
    h.near = this.nearest(palm, 0.05, () => true)
    if (gripped) {
      const near =
        this.nearest(palm, 0.055, (q) => this.graspable(q)) ?? this.along(h)
      if (near && this.take(h, near)) return
    }
    const spot = this.nearest(palm, 0.02, (q) => !q.tool && !q.item)
    if (spot) {
      const local = sub(palm, was),
        slide = len(local)
      this.air.dent(palm, 0.11, scale(h.ahead, 0.035))
      if (now.grip && speed > 1.25 && h.cool <= 0) {
        h.cool = 0.4
        this.buzz(h, 1)
        if (spot.baby !== undefined) this.bop(this.brood.all[spot.baby]!)
        this.do_({ verb: 'punch', ...told(spot) }, spot, h)
        this.say('thwack', spot.at, clamp(speed / 3))
        return
      }
      if (!now.grip) {
        h.rub += slide
        if (speed > 0.12 && speed < 1.6 && h.rub > 0.05) {
          this.buzz(h, 0.12)
          this.do_({ verb: 'tickle', dt, ...told(spot) }, spot, h)
          if (spot.baby !== undefined)
            this.brood.tickle(this.brood.all[spot.baby]!, dt)
        }
        if (
          (h.still <= 0 &&
            (h.rub < 0.05 || spot.on === 'rib' || spot.on === 'jar-lid')) ||
          pressed
        ) {
          if (h.keyed !== key(spot) || pressed) {
            h.keyed = key(spot)
            this.do_(
              { verb: pressed ? 'squeeze' : 'prod', ...told(spot) },
              spot,
              h,
            )
            this.buzz(h, 0.3)
          }
          h.still = 0.25
        }
      }
      h.still = Math.max(0, h.still - dt)
    } else {
      h.rub = 0
      h.still = 0
      h.keyed = -1
    }
    // The other hand's fingertip on a bulb.
    this.bulbs(h, add(h.at, scale(h.ahead, 0.12)))
  }
  private bulbs(h: Hand, tip: Vec3) {
    const r = this.tools[6]!
    if (!r.by || r.by === h.id) return
    let on = -1
    for (let i = 0; i < 8; i++)
      if (dist(tip, within(r, KEYS[i]!)) < 0.03) on = i
    if (on >= 0 && h.pull !== on + 1) {
      this.tune(on + 1 + (h.trigger ? 0.5 : 0), r.at, 'bulb')
      this.buzz(h, 0.5)
    }
    h.pull = on + 1
  }
  private graspable(q: Spot) {
    return (
      !!q.tool ||
      !!q.item ||
      q.baby !== undefined ||
      q.on === 'gland' ||
      q.on === 'lever' ||
      q.on === 'key' ||
      q.on === 'dennis-hand' ||
      q.on === 'lobe' ||
      q.on === 'egg'
    )
  }
  private nearest(
    at: Readonly<Vec3>,
    slack: number,
    want: (q: Spot) => boolean,
  ): Spot | null {
    let best: Spot | null = null,
      least = Infinity
    for (const q of this.spotted) {
      const d = dist(at, q.at) - q.r
      if (d < slack && d + q.r * 0.6 < least && want(q)) {
        best = q
        least = d + q.r * 0.6
      }
    }
    return best
  }
  /** Nothing within reach: whatever the hand points at comes to it. */
  private along(h: Hand): Spot | null {
    let best: Spot | null = null,
      least = 0.1
    for (const q of this.spotted) {
      if (!q.tool && q.baby === undefined && (!q.item || q.item === 'jug'))
        continue
      if (q.tool && (q.tool.where === 'hatch' || q.tool.where === 'tray'))
        continue
      const off = sub(q.at, h.at),
        far = len(off),
        c = dot(off, h.ahead) / (far || 1)
      if (far > 3.6 || c < 0.9) continue
      const miss =
        Math.sqrt(Math.max(0, 1 - c * c)) - (q.r / Math.max(0.4, far)) * 0.5
      if (miss < least) {
        least = miss
        best = q
      }
    }
    return best
  }
  private wield(
    h: Hand,
    t: ToolBody,
    pressed: boolean,
    down: boolean,
    dt: number,
  ) {
    const w = t.works,
      tip = within(
        t,
        t.tool === 'grabulator'
          ? [0, 0.03, 0.1 + w.long]
          : t.tool === 'encourager'
            ? [0, 0.03, 0.12 + w.reach]
            : TIP[t.tool],
      ),
      reach = t.tool === 'tickle' || t.tool === 'encourager' ? 0.07 : 0.05,
      speed = len(h.vel)
    const spot = this.nearest(
      tip,
      reach,
      (q) =>
        q.tool !== t &&
        !(q.tool && q.tool.where !== 'hatch' && q.tool.where !== 'tray') &&
        (q.item !== 'jar' || t.tool === 'grabulator'),
    )
    h.near = spot
    if (t.tool === 'resonator') {
      // With one hand: the wrist chooses, the trigger blows.
      const roll = Math.atan2(
          dot(h.up, unit([h.ahead[2], 0, -h.ahead[0]])),
          h.up[1],
        ),
        n = clamp(Math.round(4.5 + roll * 3.2), 1, 8)
      w.keys.forEach((_, i) => {
        if (i === n - 1 && w.keys[i]! < 0.35) w.keys[i] = 0.35
      })
      if (pressed) {
        this.tune(n, t.at, 'bulb')
        this.buzz(h, 0.5)
      }
      return
    }
    if (t.tool === 'speculator') {
      if (spot && (spot.on === 'hatch' || spot.on === 'tray') && h.cool <= 0) {
        const tray = spot.on === 'tray'
        if (!tray || h.ahead[1] > 0.3 || pressed) {
          h.cool = 0.9
          this.use(t, h, spot, true, dt, 0)
        }
      } else if (pressed) this.switch_(h)
      return
    }
    if (t.tool === 'tickle') {
      if (spot && (speed > 0.06 || down))
        this.use(t, h, spot, h.busy <= 0, dt, 0)
      if (spot) {
        h.busy = 0.3
        this.air.dent(tip, 0.09, scale(h.ahead, 0.02))
        this.buzz(h, 0.06)
      }
      if (down) w.flutter = 1
      return
    }
    if (t.tool === 'encourager') {
      if ((pressed || (speed > 1.6 && spot)) && h.cool <= 0) {
        h.cool = 0.4
        if (spot) this.use(t, h, spot, true, dt, 0)
        else {
          t.spring.kick(5.2)
          this.say('boing', tip)
          this.buzz(h, 0.6)
          const far = this.nearest(
            add(tip, scale(h.ahead, 0.14)),
            0.05,
            (q) => !q.tool,
          )
          if (far) this.use(t, h, far, true, dt, 0)
        }
      }
      return
    }
    if (t.tool === 'lullaby') {
      // Swung at something, or let go at it: the neck gives as much as it has to.
      const c = within(t, TIP.lullaby),
        swift = dt > 0 && dist(c, t.was) < 0.6 ? dist(c, t.was) / dt : 0
      t.was = c
      if (h.cool > 0 || t.swing > 0.6) return
      if (swift > 0.95) {
        const b = this.near(c, 0.17, (q) => !q.asleep)
        if (b) {
          this.strike(
            h,
            t,
            add(b.at, scale(b.up, 0.06)),
            null,
            clamp(swift / 4, 0.3),
          )
          return
        }
      }
      const hit = this.nearest(c, 0.055, (q) => !q.tool)
      if (swift > 1.5 && (hit || c[1] < under(c) + 0.09)) {
        this.strike(
          h,
          t,
          hit && hit.baby === undefined ? c : (hit?.at ?? c),
          hit ?? { on: 'junk', at: c, r: 0.1 },
          clamp(swift / 4, 0.3),
        )
        return
      }
      if (pressed) {
        const b =
            this.near(c, 0.34, (q) => !q.asleep) ??
            this.toward(h.at, h.ahead, 2.8, 0.3, (q) => !q.asleep),
          at = b
            ? add(b.at, scale(b.up, 0.06))
            : (hit?.at ?? add(c, scale(h.ahead, 0.22)))
        this.strike(h, t, at, b ? null : hit, 0.7)
      }
      return
    }
    if (t.tool === 'extractoplasm' && this.hosed && down) {
      if (h.busy > 0) return
      const b =
        this.near(tip, 0.34, (q) => q.asleep) ??
        this.toward(h.at, h.ahead, 2.0, 0.34, (q) => q.asleep)
      if (b) {
        this.suck(h, t, b)
        return
      }
    }
    if (t.tool === 'grabulator') {
      w.claw = down ? 1 : 0
      if (t.carry >= 0 && !down) {
        const b = this.brood.all[t.carry]!,
          jar = this.nearest(
            tip,
            0.1,
            (q) => q.on === 'jar' || q.on === 'jar-lid',
          )
        if (jar) {
          this.use(t, h, jar, true, dt, 0)
        } else {
          t.carry = -1
          this.brood.drop(b, h.vel)
        }
        return
      }
      if (this.clawed) {
        if (!down) {
          this.clawed = false
          return
        }
        const back = Math.max(0, -dot(sub(h.at, t.from), h.ahead))
        t.from = [...h.at]
        this.use(
          t,
          h,
          { on: 'hatch', at: HATCH, r: 0.2 },
          false,
          dt,
          back * 3.6 + (back > 0.001 ? 0 : 0),
        )
        return
      }
      if (pressed) {
        t.from = [...h.at]
        if (spot) this.use(t, h, spot, true, dt, 0)
        else this.say('clack', tip, 0.5)
      }
      return
    }
    if (pressed || down) {
      if (spot) this.use(t, h, spot, pressed, dt, 0)
      else if (pressed) this.switch_(h)
    }
  }
  private let(h: Hand) {
    const held = h.held
    if (held?.kind !== 'tool') return
    const t = held.tool
    h.held = null
    t.by = null
    if (t.carry >= 0) {
      this.brood.drop(this.brood.all[t.carry]!, h.vel)
      t.carry = -1
    }
    if (dist(t.at, hook(t.index)) < 0.34) return this.home(t)
    t.where = 'loose'
    t.vel = scale(h.vel, 1.1)
    t.t = 0
  }
  /** A handle, a lever or somebody's finger, taken along. */
  private lead(
    h: Hand,
    f: Extract<Held, { kind: 'fix' }>,
    at: Vec3,
    wasTurn: Quat,
    dt: number,
  ) {
    const s = this.state,
      d = this.dennis
    if (f.on === 'gland') {
      if (!s.drum) {
        h.held = null
        this.mother.gland = null
        return
      }
      const off = sub(at, DRUM),
        l = Math.min(0.62, len(off))
      this.mother.gland = add(DRUM, scale(unit(off), l))
      if (dist(at, d.world([0, 1.35, -0.2])) < 0.5) {
        h.held = null
        this.shift.letGo(h.id)
        this.dennisTakes('gland', 0)
      }
    }
    if (f.on === 'dennis-hand') {
      const i = f.index as 0 | 1
      d.play[i] = { at }
      this.attend(at)
      const n = dist(at, this.leverAt[0]) < dist(at, this.leverAt[1]) ? 0 : 1
      if (dist(d.hand(i), this.leverAt[n]!) < 0.15 && !s.levers[n as 0 | 1]) {
        h.held = null
        d.play[i] = null
        this.dennisTakes('lever', n, i)
      } else if (s.drum && !s.gland && dist(d.hand(i), this.glandAt()) < 0.17) {
        h.held = null
        d.play[i] = null
        this.dennisTakes('gland', 0, i)
      }
    }
    if (f.on === 'key') {
      d.keyTo = at
      if (
        dist(d.keyAt, add(BLOOM, [-0.02, 0.08, -0.05])) < 0.2 &&
        s.unlocked < 1
      ) {
        d.keyTo = add(BLOOM, [-0.045, 0.09, -0.12])
        this.do_(
          { verb: 'turn', on: 'bloom', with: 'dennis', dt },
          { at: BLOOM },
          h,
        )
      } else d.keyTurn = Math.sin(this.time * 2) * 0.3
    }
    if (f.on === 'lobe')
      this.mother.lobeHeld = add(
        LOBE,
        scale(unit(sub(at, LOBE)), Math.min(0.3, dist(at, LOBE))),
      )
    if (f.on === 'egg') {
      const a = turnBetween(wasTurn, h.turn) + dist(at, h.at) * 0
      if (a > 0.002)
        this.do_(
          { verb: 'turn', on: 'egg', dt: a * 0.55 },
          { at: this.items.egg.at },
          h,
        )
    }
    void bezier
  }
  private pour(h: Hand, dt: number) {
    const s = this.state,
      jug = this.items.jug
    if (s.unlocked < 1 || s.poured >= 1) return
    const tipped = h.id === 'mouse' || turn(jug.turn, [0, 1, 0])[1] < 0.55,
      near =
        dist(
          add(jug.at, turn(jug.turn, [0, 0.3, 0])),
          add(BLOOM, [0, 0.16, 0]),
        ) < 0.42
    if (tipped && near) {
      this.pourFrom = add(jug.at, turn(jug.turn, [0, 0.35, 0]))
      this.do_({ verb: 'put', on: 'bloom', with: 'jug', dt }, { at: BLOOM }, h)
    }
  }

  // ---- A mouse, or a finger

  /** What a ray meets first of what can be touched. */
  aim(
    from: Readonly<Vec3>,
    ahead: Readonly<Vec3>,
    want: (q: Spot) => boolean = () => true,
  ): { spot: Spot | null; far: number } {
    let spot: Spot | null = null,
      far = Infinity,
      rank = Infinity
    const skins = new Map<string, number>()
    for (const q of this.spotted) {
      if (!want(q)) continue
      if (q.on === 'belly' || q.on === 'mother') {
        if (skins.has(q.on)) continue
        const t = this.skins[q.on].meets(this.mother.sheet.parts, from, ahead)
        skins.set(q.on, t)
        if (t < 9 && t + 0.42 < rank) {
          rank = t + 0.42
          far = t
          spot = q
        }
        continue
      }
      const big =
          q.on === 'dennis' ||
          q.on === 'chart' ||
          q.on === 'window' ||
          q.on === 'monitor' ||
          q.on === 'machine',
        t = meets(from, ahead, q.at, q.r)
      if (t === Infinity) continue
      const order =
        t +
        (big ? 0.42 : 0) +
        (q.item === 'egg' || q.item === 'fuse'
          ? -0.7
          : q.tool
            ? -0.35
            : q.baby !== undefined || q.item
              ? -0.25
              : 0)
      if (order < rank) {
        rank = order
        far = t
        spot = q
      }
    }
    return { spot, far }
  }
  private pointer(p: PointerIn, dt: number) {
    const h = this.mouse,
      pressed = p.down && !h.trigger,
      let_ = !p.down && h.trigger,
      held = h.held
    h.trigger = p.down
    h.seen = 1
    h.cool = Math.max(0, h.cool - dt)
    h.busy = Math.max(0, h.busy - dt)
    h.lunge *= 1 - ease(9, dt)
    const moved = dist(p.ahead, h.ahead) * 2
    h.ahead = unit(p.ahead)
    const right_ = unit([h.ahead[2], 0, -h.ahead[0]]),
      up = unit(sub([0, 1, 0], scale(h.ahead, h.ahead[1]))),
      at = (x: number, y: number, z: number): Vec3 =>
        add(p.from, add(scale(right_, x), add(scale(up, y), scale(h.ahead, z))))
    h.up = up
    if (held?.kind === 'fix') {
      this.lead(h, held, at(0, 0, held.far), h.turn, dt)
      this.glove(
        h,
        held.on === 'lever'
          ? this.leverAt[held.index as 0 | 1]
          : held.on === 'gland'
            ? this.glandAt()
            : held.on === 'key'
              ? this.dennis.keyAt
              : held.on === 'dennis-hand'
                ? this.dennis.hand(held.index as 0 | 1)
                : at(0, 0, held.far),
        dt,
        1,
      )
      if (let_ && h.held?.kind === 'fix') {
        const f = h.held
        h.held = null
        this.unfix(f, h)
      }
      return
    }
    if (held?.kind === 'tool')
      return this.pointTool(h, held.tool, p, pressed, moved, dt, at)
    const { spot, far } = this.aim(
      p.from,
      h.ahead,
      (q) => !(held && q.item === (held.kind === 'item' ? held.item : null)),
    )
    h.near = spot
    if (held) {
      // What is carried hangs a little low and to the side, out of the way of where it is going.
      const jug = held.kind === 'item' && held.item === 'jug',
        over = jug && spot?.on === 'bloom' && p.down && this.state.unlocked >= 1
      this.glove(
        h,
        over ? add(BLOOM, [-0.02, 0.36, -0.3]) : at(0.16, -0.2, 0.62),
        dt,
        1,
      )
      if (jug) {
        if (over) this.pour(h, dt)
        this.jugTip = over ? 1 : 0
      }
      if (
        pressed &&
        !(jug && spot?.on === 'bloom' && this.state.unlocked >= 1)
      ) {
        const target = spot ? spot.at : this.wallAt(p.from, h.ahead)
        this.place(h, spot, target, [0, 0, 0])
      }
      return
    }
    const fist = p.bare === 'punch',
      point = spot
        ? add(p.from, scale(h.ahead, Math.max(0.3, far - (fist ? 0.13 : 0.02))))
        : add(
            p.from,
            scale(
              h.ahead,
              Math.min(0.95, dist(p.from, this.wallAt(p.from, h.ahead)) - 0.15),
            ),
          )
    this.glove(
      h,
      add(point, scale(h.ahead, 0.14 * h.lunge)),
      dt,
      fist ? 1 : p.bare === 'pull' ? 0.45 : 0,
    )
    if (!spot) {
      h.keyed = -1
      return
    }
    const base = told(spot),
      turning =
        spot.on === 'egg' &&
        this.state.cradle &&
        this.state.onTray &&
        this.state.ripe >= 1
    if (pressed) {
      // Whatever can be held is taken, unless a fist or a feather is what was meant.
      const alive =
        spot.baby !== undefined ||
        spot.on === 'dennis-hand' ||
        spot.on === 'key' ||
        spot.on === 'gland' ||
        spot.on === 'lobe' ||
        spot.on === 'egg' ||
        spot.on === 'fuse'
      if (
        this.graspable(spot) &&
        !(spot.on === 'lobe' && p.bare !== 'pull') &&
        !turning &&
        !(alive && (p.bare === 'tickle' || p.bare === 'punch'))
      ) {
        if (spot.on === 'lobe') {
          h.held = {
            kind: 'fix',
            on: 'lobe',
            index: 0,
            far: dist(p.from, spot.at),
            off: [0, 0, 0],
            roll: 0,
          }
          this.say('lobe-stretches', spot.at)
          return
        }
        if (this.take(h, spot)) return
      }
      if (p.bare === 'punch') {
        h.lunge = 1
        this.air.dent(spot.at, 0.16, scale(h.ahead, 0.05))
        if (spot.baby !== undefined) this.bop(this.brood.all[spot.baby]!)
        this.do_({ ...base, verb: 'punch' }, spot, h)
        this.say('thwack', spot.at, 0.8)
      } else if (p.bare === 'stimulate') {
        h.lunge = 0.5
        this.do_({ ...base, verb: 'prod' }, spot, h)
      } else if (p.bare === 'pull' && !turning)
        this.do_({ ...base, verb: 'pull' }, spot, h)
    }
    if (p.down && p.bare === 'tickle') {
      this.do_({ ...base, verb: 'tickle', dt }, spot, h)
      if (spot.baby !== undefined)
        this.brood.tickle(this.brood.all[spot.baby]!, dt)
    }
    if (p.down && turning && (p.bare === 'pull' || p.bare === 'stimulate'))
      this.do_(
        {
          ...base,
          verb: 'turn',
          dt: Math.max(dt * 0.35, Math.min(dt * 2, moved * 0.9)),
        },
        spot,
        h,
      )
    if (p.down && spot)
      this.air.dent(add(p.from, scale(h.ahead, far)), 0.1, scale(h.ahead, 0.04))
  }
  private jugTip = 0
  private wallAt(from: Readonly<Vec3>, ahead: Readonly<Vec3>): Vec3 {
    let t = 6
    for (const [axis, low, high] of [
      [0, ROOM.left, ROOM.right],
      [1, 0, ROOM.high],
      [2, ROOM.back, ROOM.front],
    ] as const) {
      const a = ahead[axis]
      if (Math.abs(a) < 1e-5) continue
      const k = ((a > 0 ? high : low) - from[axis]) / a
      if (k > 0) t = Math.min(t, k)
    }
    return add(from, scale(ahead, Math.max(0.2, t - 0.05)))
  }
  /** The glove comes in from below, back of the hand to whoever it belongs to, with its fingertips on the place. */
  private glove(h: Hand, to: Vec3, dt: number, fist: number) {
    const k = ease(22, dt),
      was = h.at,
      side = unit([h.ahead[2], 0, -h.ahead[0]]),
      way = unit(
        fist > 0.7
          ? add(h.ahead, add(scale(h.up, 0.55), scale(side, -0.3)))
          : add(
              scale(h.ahead, 0.62),
              add(scale(h.up, 0.85), scale(side, -0.3)),
            ),
      ),
      at = add(
        to,
        scale(way, fist > 0.7 ? -0.075 : fist > 0.3 ? -0.115 : -0.135),
      )
    h.at = dist(h.at, at) > 3 ? at : mix3(h.at, at, k)
    h.vel = dt > 0 ? scale(sub(h.at, was), 1 / dt) : [0, 0, 0]
    h.turn = slerp(h.turn, facing(way, sub(h.up, scale(h.ahead, 1.4))), k)
    h.grip = fist > 0.7
    h.curl.forEach((c, i) => {
      h.curl[i] =
        c +
        ((h.trigger && fist === 0
          ? 0.35 + 0.35 * Math.sin(this.time * 22 + i * 1.7)
          : fist) -
          c) *
          ease(18, dt)
    })
  }
  private pointTool(
    h: Hand,
    t: ToolBody,
    p: PointerIn,
    pressed: boolean,
    moved: number,
    dt: number,
    at: (x: number, y: number, z: number) => Vec3,
  ) {
    const r = t.tool === 'resonator'
    if (r) {
      // Held up in front, where its bulbs can be played.
      const spot = at(0, 0, 0)
      void spot
      let on = -1,
        near = Infinity
      for (let i = 0; i < 8; i++) {
        const k = meets(p.from, h.ahead, within(t, KEYS[i]!), 0.026)
        if (k < near) {
          near = k
          on = i
        }
      }
      if (on >= 0) {
        h.near = null
        if (pressed) this.tune(on + 1, t.at, 'bulb')
        return
      }
    }
    const { spot, far } = this.aim(
      p.from,
      h.ahead,
      (q) => q.tool !== t && !(q.tool && q.tool.where === 'loose'),
    )
    h.near = spot
    if (
      pressed &&
      spot?.tool &&
      (spot.tool.where === 'hook' || spot.tool.where === 'home')
    ) {
      this.putBack(h)
      this.take(h, spot)
      return
    }
    if (t.tool === 'lullaby') {
      if (!pressed || h.cool > 0) return
      const b =
        spot?.asleep === false
          ? this.brood.all[spot.baby!]!
          : this.toward(p.from, h.ahead, 5, 0.09, (q) => !q.asleep)
      this.strike(
        h,
        t,
        b
          ? add(b.at, scale(b.up, 0.06))
          : spot
            ? add(p.from, scale(h.ahead, far))
            : this.wallAt(p.from, h.ahead),
        b
          ? null
          : (spot ?? { on: 'junk', at: this.wallAt(p.from, h.ahead), r: 0.1 }),
        0.8,
      )
      return
    }
    if (t.tool === 'extractoplasm' && this.hosed && p.down && !spot?.asleep) {
      const b = this.toward(p.from, h.ahead, 5, 0.07, (q) => q.asleep)
      if (b) {
        t.aim = add(b.at, [0, 0.06, 0])
        if (h.busy <= 0) this.suck(h, t, b)
        return
      }
    }
    if (spot && !(r && spot.tool)) {
      const reach = add(p.from, scale(h.ahead, Math.max(0.25, far)))
      t.aim = p.down || h.busy > 0 ? reach : null
      if (p.down) {
        this.use(
          t,
          h,
          spot,
          pressed,
          dt,
          t.tool === 'grabulator'
            ? Math.min(dt * 1.6, dt * 0.42 + moved * 0.5)
            : 0,
        )
        if (t.tool !== 'extractoplasm') h.busy = Math.max(h.busy, 0.22)
      }
      if (h.held?.kind !== 'tool') t.aim = null
    } else {
      t.aim = null
      if (!p.down) this.clawed = false
    }
    if (!p.down && t.tool === 'grabulator') {
      t.works.claw = t.carry >= 0 ? 1 : 0
      this.clawed = false
    }
    if (
      pressed &&
      t.tool === 'grabulator' &&
      t.carry >= 0 &&
      (!spot || !['jar', 'jar-lid'].includes(spot.on))
    ) {
      const b = this.brood.all[t.carry]!
      t.carry = -1
      this.brood.drop(b, scale(h.ahead, 1.2))
    }
  }

  // ---- What is held, hung up, thrown and lost

  private carry(dt: number) {
    const s_ = this.state
    for (const t of this.tools) {
      const w = t.works
      t.t += dt
      w.zap = Math.max(0, w.zap - dt * 2.5)
      w.flutter = Math.max(0, w.flutter - dt * 2)
      w.squeeze = Math.max(0, w.squeeze - dt * 2.6)
      w.reach = 0.07 + clamp(t.spring.step(dt, 0), -0.03, 0.3)
      w.sac += (this.state.sac - w.sac) * ease(6, dt)
      w.keys = w.keys.map((k) => Math.max(0, k - dt * 2.4))
      const h =
        t.by === 'left'
          ? this.left
          : t.by === 'right'
            ? this.right
            : t.by === 'mouse'
              ? this.mouse
              : null
      if (t.tool === 'lullaby') {
        // Slammed, held there a moment, and drawn back.
        t.swing = Math.max(0, t.swing - dt * 3.4)
        w.neck +=
          ((t.swing > 0.45 && h
            ? clamp(dist(t.at_, within(t, [0, 0.03, 0.08])) - 0.05, 0.1, 3.4)
            : t.where === 'hook' || t.where === 'home'
              ? 0.17
              : 0.24) -
            w.neck) *
          ease(t.swing > 0.45 ? 60 : 16, dt)
        w.flop += (clamp(t.swing * 1.4) - w.flop) * ease(12, dt)
      }
      if (h) {
        if (t.tool === 'lullaby') {
          const down_ = t.swing > 0.45,
            mouse = h.id === 'mouse',
            look = this.look,
            side = unit([look[2], 0, -look[0]]),
            up = unit(sub([0, 1, 0], scale(look, look[1])))
          t.at = mouse
            ? mix3(
                t.at,
                add(
                  this.eyes,
                  add(
                    scale(side, 0.25),
                    add(
                      scale(up, down_ ? -0.16 : -0.24),
                      scale(look, down_ ? 0.52 : 0.5),
                    ),
                  ),
                ),
                ease(20, dt),
              )
            : add(h.at, turn(h.turn, [0, 0.01, 0.02]))
          const way = facing(unit(sub(t.at_, within(t, [0, 0.03, 0])))),
            rest = mouse
              ? times(facing(look), euler(-0.62, -0.3, 0.22))
              : h.turn
          t.turn = down_
            ? slerp(t.turn, way, ease(60, dt))
            : slerp(
                t.turn,
                rest,
                mouse ? ease(11, dt) : t.swing > 0 ? ease(18, dt) : 1,
              )
          if (mouse) {
            h.at = [...t.at]
            h.turn = [...t.turn]
            h.curl = h.curl.map((c) => c + (1 - c) * ease(13, dt))
          }
          continue
        }
        if (h.id !== 'mouse') {
          t.at = add(h.at, turn(h.turn, [0, 0.01, 0.02]))
          t.turn = h.turn
          w.long += (0.27 - w.long) * ease(8, dt)
          continue
        }
        const eye = this.eyes,
          ahead = h.ahead,
          look = this.look,
          side = unit([look[2], 0, -look[0]]),
          up = unit(sub([0, 1, 0], scale(look, look[1]))),
          res = t.tool === 'resonator'
        const tip =
          t.tool === 'grabulator'
            ? ([0, 0.03, 0.1 + w.long] as Vec3)
            : TIP[t.tool]
        let to = add(
            eye,
            add(
              scale(side, res ? 0 : 0.2),
              add(scale(up, res ? -0.2 : -0.22), scale(look, res ? 0.5 : 0.5)),
            ),
          ),
          face = facing(
            res
              ? add(look, scale(up, 0.12))
              : unit(sub(add(eye, scale(ahead, 1.6)), to)),
          )
        if (t.aim && !res) {
          const way = unit(sub(t.aim, to))
          face = facing(way)
          if (t.tool === 'encourager') to = sub(t.aim, scale(way, 0.26))
          else if (t.tool === 'tickle')
            to = add(
              sub(t.aim, turn(face, tip)),
              scale(side, 0.02 * Math.sin(this.time * 26)),
            )
          else to = sub(t.aim, turn(face, tip))
          if (t.tool === 'grabulator' && this.clawed)
            to = add(to, scale(way, 0.12 - 0.1 * Math.sin(this.time * 9)))
        }
        const k = ease(t.aim ? 26 : 13, dt)
        t.at = mix3(t.at, to, k)
        t.turn = slerp(t.turn, face, k)
        h.at = [...t.at]
        h.turn = [...t.turn]
        h.curl = h.curl.map((c) => c + (1 - c) * k)
        continue
      }
      if (t.where === 'away') {
        t.at = [0, -9, 0]
        continue
      }
      if (t.where === 'hook') {
        t.at = hook(t.index)
        t.turn = times(
          hung(t.index),
          about([0, 0, 1], this.jolts.rack.x * 0.8 * (t.index % 2 ? 1 : -1)),
        )
        const near = [this.left, this.right, this.mouse].some(
          (q) => q.near?.tool === t,
        )
        if (near)
          t.turn = times(
            t.turn,
            about([1, 0, 0], 0.08 * Math.sin(this.time * 9)),
          )
        w.claw = 0
        w.open = 0
      } else if (t.where === 'home') {
        const k = smooth(t.t / 0.55),
          a = t.from,
          b = hook(t.index)
        t.at = add(mix3(a, b, k), [0, Math.sin(k * Math.PI) * 0.22, 0])
        t.turn = slerp(t.fromTurn, hung(t.index), k)
        w.claw = 0
        if (t.t > 0.55) {
          t.where = 'hook'
          this.say('hang', t.at, 0.5)
        }
      } else if (t.where === 'hatch') {
        const out = 0.13
        t.at = mix3(
          t.at,
          [HATCH[0], HATCH[1] - 0.03, HATCH[2] - out],
          ease(14, dt),
        )
        t.turn = slerp(
          t.turn,
          times(facing([0, 0, 1]), about([0, 0, 1], 0.5 + w.crank * 0.12)),
          ease(14, dt),
        )
        w.open += ((this.state.cranks / 3) * 0.9 - w.open) * ease(8, dt)
      } else if (t.where === 'tray') {
        t.at = mix3(
          t.at,
          [TRAY[0], TRAY[1] + 0.02, TRAY[2] + 0.03],
          ease(14, dt),
        )
        t.turn = slerp(t.turn, facing([0, 1, 0], [0.6, 0, 0.8]), ease(14, dt))
        w.open += (0.92 - w.open) * ease(8, dt)
      } else if (t.where === 'lever') {
        const at = this.leverAt[t.lever]!,
          way = unit(sub(at, [at[0] * 0.3, at[1] + 0.25, at[2] * 0.3]))
        t.turn = slerp(t.turn, facing(way), ease(12, dt))
        t.at = mix3(
          t.at,
          sub(at, turn(t.turn, [0, 0.03, 0.12 + w.long])),
          ease(12, dt),
        )
        w.claw = 1
      } else if (t.where === 'stolen') {
        const b = this.brood.all[0]!
        t.at = add(b.at, scale(b.up, 0.13))
        t.turn = euler(
          0.2 * Math.sin(this.time * 9),
          b.heading + Math.PI,
          0.25 * Math.sin(this.time * 11),
        )
      } else if (t.where === 'offered' && t.tool === 'lullaby' && !s_.mallet) {
        const d = this.dennis,
          k = smooth((t.t - 0.35) / 0.6),
          to = mix3(d.world([0.3, 1.12, 0.36]), OFFER, k)
        to[1] += 0.03 * Math.sin(this.time * 2.4) * k
        d.play[HOLDS] = { at: to, up: [0, 1, 0] }
        t.at = add(
          mix3(d.world([0.2, 1.1, 0.4]), d.hand(HOLDS), clamp(t.t / 0.25)),
          [-0.02, 0.0, -0.03],
        )
        t.turn = slerp(
          t.turn,
          facing(unit([0.34, 0.74, -0.42]), [0, 1, 0]),
          ease(8, dt),
        )
      } else if (t.where === 'offered') {
        const hand_ = this.mother.hand(1)
        t.at = add(hand_, [0, 0.06, -0.05])
        t.turn = slerp(
          t.turn,
          facing(unit([0.4, 0.5, -0.5]), [0, 1, 0]),
          ease(8, dt),
        )
        if (t.t > 14) this.home(t)
      } else {
        t.vel[1] -= GRAVITY * 1.3 * dt
        t.at = add(t.at, scale(t.vel, dt))
        t.turn = times(t.turn, about([1, 0.3, 0.2], len(t.vel) * dt * 1.5))
        const y = under(t.at) + 0.05
        if (t.at[1] < y) {
          t.at[1] = y
          if (t.vel[1] < -0.7) this.say('clatter', t.at, clamp(-t.vel[1] / 4))
          t.vel = [t.vel[0] * 0.4, -t.vel[1] * 0.28, t.vel[2] * 0.4]
        }
        this.walls(t.at, t.vel)
        // Nothing stays lost: somebody with arms to spare hangs it up again.
        if (t.t > 5) {
          this.gesture(t.at[0] < 0 ? 2 : 3, 0.9, () =>
            t.where === 'home' ? hook(t.index) : t.at,
          )
          this.home(t)
          this.say('mother-tuts', [0, 1.8, 1.1], 0.6)
        }
      }
      if (t.tool === 'grabulator')
        w.long += ((t.where === 'lever' ? 0.3 : 0.27) - w.long) * ease(8, dt)
    }
    const s = this.state
    for (const item of ITEMS) {
      const b = this.items[item],
        h =
          b.by === 'left'
            ? this.left
            : b.by === 'right'
              ? this.right
              : b.by === 'mouse'
                ? this.mouse
                : null
      if (!h) continue
      const drop: Vec3 =
          item === 'jar'
            ? [0, -0.36, 0.06]
            : item === 'jug'
              ? [-0.2, -0.22, 0.06]
              : item === 'egg'
                ? [0, 0.03, 0.12]
                : [0, 0.02, 0.09],
        mouse = h.id === 'mouse'
      if (item === 'jar' || item === 'jug') {
        const flat = facing([h.ahead[0], 0, h.ahead[2]]),
          tipped = item === 'jug' ? (mouse ? this.jugTip : 0) : 0,
          q = mouse
            ? times(flat, euler(1.75 * tipped, 0))
            : item === 'jug'
              ? times(h.turn, euler(0.0, 0))
              : flat
        b.turn = slerp(b.turn, q, ease(14, dt))
        b.at = mix3(
          b.at,
          add(
            h.at,
            turn(
              b.turn,
              mouse ? [0, item === 'jar' ? -0.26 : -0.18, 0.02] : drop,
            ),
          ),
          ease(30, dt),
        )
      } else {
        b.at = mix3(b.at, add(h.at, turn(h.turn, drop)), ease(30, dt))
        b.turn = slerp(
          b.turn,
          item === 'egg'
            ? times(
                facing([h.ahead[0], 0, h.ahead[2]]),
                euler(0, 0, 0.1 * Math.sin(this.time * 5)),
              )
            : h.turn,
          ease(20, dt),
        )
      }
      b.vel = [0, 0, 0]
      if (item === 'snack' && len(h.vel) > 1.4) this.spray(b.at, LIME, 1, 0.4)
    }
    for (const b of this.brood.all)
      if (b.where === 'held') {
        const h =
          b.by === 'left'
            ? this.left
            : b.by === 'right'
              ? this.right
              : b.by === 'mouse'
                ? this.mouse
                : null
        if (h) {
          b.at = mix3(
            b.at,
            add(h.at, turn(h.turn, [0, 0.02, 0.12])),
            ease(30, dt),
          )
          b.spin = times(
            facing(scale(h.ahead, 1)),
            about([0, 0, 1], 0.35 * Math.sin(this.time * 12 + b.id)),
          )
        } else if (b.by === 'claw') {
          const t = this.tools[4]!
          b.at = within(t, [0, -0.03, 0.16 + t.works.long])
          b.spin = times(
            facing([this.eyes[0] < b.at[0] ? 0.4 : -0.4, 0, 1]),
            about([0, 0, 1], 0.5 * Math.sin(this.time * 10)),
          )
          if (t.carry !== b.id) this.brood.drop(b, [0, 0, 0])
        }
      }
    if (s.thief === 'hiding' && this.tools[6]!.where === 'stolen') {
      const b = this.brood.all[0]!
      if (b.where === 'loose' && b.doing === 'sit') {
        b.at = mix3(b.at, add(CREVICE, [-0.04, -0.09, 0]), ease(3, dt))
        b.timer = 5
      }
    }
  }
  private walls(at: Vec3, vel: Vec3) {
    for (const [axis, low, high] of [
      [0, ROOM.left + 0.1, ROOM.right - 0.1],
      [2, ROOM.back + 0.1, ROOM.front - 0.1],
    ] as const) {
      if (at[axis] < low) {
        at[axis] = low
        vel[axis] = Math.abs(vel[axis]) * 0.6
      }
      if (at[axis] > high) {
        at[axis] = high
        vel[axis] = -Math.abs(vel[axis]) * 0.6
      }
    }
  }

  private bodies(dt: number) {
    const s = this.state
    for (const item of ITEMS) {
      const b = this.items[item]
      if (!b.here || b.by) continue
      if (item === 'jug') {
        const home = add(REMIXER.at, [0, 0.215, 0])
        b.at = mix3(b.at, home, ease(6, dt))
        b.turn = slerp(b.turn, still, ease(6, dt))
        this.jugHome = 0
        continue
      }
      if (item === 'jar') {
        b.at = mix3(b.at, TROLLEY, ease(this.hopIn > 0 ? 0 : 5, dt))
        b.turn = slerp(b.turn, still, ease(6, dt))
        continue
      }
      if (item === 'fuse' && s.fuse === 'in') {
        b.at = mix3(
          b.at,
          add(SOCKET, scale(unit([-SOCKET[0], 0, -SOCKET[2]]), 0.025)),
          ease(10, dt),
        )
        b.turn = slerp(
          b.turn,
          facing(unit([SOCKET[0], 0, SOCKET[2]])),
          ease(10, dt),
        )
        continue
      }
      if (item === 'egg') {
        if (s.egg === 'deep') {
          this.deep(b, dt)
          continue
        }
        if (s.egg !== 'out') continue
        if (this.cupped) {
          this.cupped += dt
          const got = this.cupped > 0.7,
            hold: Vec3 = [0.26, 0.98 + 0.012 * Math.sin(this.time * 2), 0.46]
          this.gesture(
            3,
            0.3,
            () => (got ? hold : add(b.at, [0, -0.08, 0])),
            got ? add(hold, [0, 3, 0]) : b.at,
            got ? [0, 0.1, -1] : [0, 1, 0],
          )
          if (got) {
            b.at = mix3(
              b.at,
              add(this.mother.hand(3), [0, 0.135, -0.02]),
              ease(this.cupped > 1.6 ? 24 : 7, dt),
            )
            b.vel = [0, 0, 0]
            b.turn = slerp(
              b.turn,
              euler(0, 0, 0.1 * Math.sin(this.time * 2.3)),
              ease(5, dt),
            )
            b.rest = 0
            continue
          }
        }
        if (s.onTray && s.cradle) {
          const rest: Vec3 = [TRAY[0], TRAY[1] + 0.275, TRAY[2] + 0.02]
          b.at = mix3(b.at, rest, ease(9, dt))
          b.turn = slerp(
            b.turn,
            euler(0, 0, 0.05 * Math.sin(this.time * 2.1)),
            ease(6, dt),
          )
          continue
        }
        if (s.onTray) {
          b.rest += dt
          if (b.rest > 0.2) {
            s.onTray = false
            b.vel = [-0.5, 0.3, -0.7]
            b.spin = [4, 0, 3]
            b.rest = 0
            this.say('egg-rolls', b.at)
          }
        }
      }
      // Legs, for a while, on something that has no business with them.
      if (b.legs > 0) {
        b.legs -= dt
        const a = this.time * 0.9 + ITEMS.indexOf(item)
        const to: Vec3 = [Math.sin(a) * 0.75, 0.13, Math.cos(a) * 0.55 - 0.1]
        b.at = mix3(b.at, to, ease(1.4, dt))
        b.at[1] =
          Math.max(0.13, b.at[1]) + 0.012 * Math.abs(Math.sin(this.time * 13))
        b.turn = slerp(
          b.turn,
          times(
            facing(unit(sub(to, b.at))),
            about([0, 0, 1], 0.15 * Math.sin(this.time * 13)),
          ),
          ease(8, dt),
        )
        if (
          !(Math.floor(this.time * 4) % 2) &&
          Math.floor((this.time - dt) * 4) % 2
        )
          this.say('patter', b.at, 0.3)
        continue
      }
      b.vel[1] -= (item === 'egg' ? 3.4 : GRAVITY) * dt
      b.at = add(b.at, scale(b.vel, dt))
      this.walls(b.at, b.vel)
      const floor = under(b.at) + (item === 'egg' ? 0.125 : 0.03),
        spin = len(b.spin)
      if (spin > 0.05) b.turn = times(about(b.spin, spin * dt), b.turn)
      if (b.at[1] < floor) {
        b.at[1] = floor
        const hard = -b.vel[1]
        if (hard > 0.5) {
          this.say(item === 'egg' ? 'egg-bonk' : 'plop', b.at, clamp(hard / 4))
          if (item === 'egg') this.eggShake = Math.max(this.eggShake, 0.4)
        }
        const keep = item === 'egg' ? 0.8 : 0.35
        b.vel = [
          b.vel[0] * 0.86,
          hard > 0.35 ? hard * keep : 0,
          b.vel[2] * 0.86,
        ]
        b.spin = scale(b.spin, 0.7)
      }
      if (len(b.vel) < 0.3) b.rest += dt
      else b.rest = Math.max(0, b.rest)
      if (item === 'egg' && b.rest > 0.4 && len(b.spin) < 0.6)
        b.turn = slerp(
          b.turn,
          times(still, about([0, 0, 1], 0.12 * Math.sin(this.time * 1.3))),
          ease(2, dt),
        )
      // Nobody has to go down on the floor for an egg: she has hands enough to pick it up and hold it out. A heart hops.
      if (item === 'egg' && b.rest > 2.2 && !s.onTray && !this.cupped) {
        this.cupped = 0.001
        this.say('mother-coos', [0, 1.8, 1.1], 0.7)
      }
      if (
        item !== 'egg' &&
        item !== 'fuse' &&
        b.rest > 3 &&
        Math.hypot(b.at[0], b.at[2]) > 1.45
      ) {
        b.vel = lob(b.at, [
          0.3 * Math.sin(this.time),
          0.1,
          0.3 * Math.cos(this.time) - 0.2,
        ])
        b.rest = 0
        this.say('plop', b.at, 0.5)
      }
      if (
        item === 'fuse' &&
        b.rest > 3.5 &&
        (b.at[1] < 0.6 || Math.hypot(b.at[0], b.at[2]) > 1.36) &&
        !this.hopping.has(item)
      ) {
        this.hopping.add(item)
        this.say('fuse-jumps', b.at, 0.6)
        b.vel = lob(b.at, ring(-122, 1.06, 1.0))
        b.rest = 0
        b.spin = [2, 1, 0]
        this.later(6, () => this.hopping.delete(item))
      }
      if (
        Math.abs(b.at[0]) > 3.4 ||
        Math.abs(b.at[2]) > 3.6 ||
        b.at[1] < -1 ||
        !Number.isFinite(b.at[0] + b.at[1] + b.at[2])
      ) {
        b.at = [0, 1.2, 0.4]
        b.vel = [0, 0, 0]
      }
    }
    // The tile that came off.
    if (this.tileFell > 0 && this.tileFell < 2) {
      this.tileFell += dt
      this.tileV[1] -= GRAVITY * dt
      this.tileAt = add(this.tileAt, scale(this.tileV, dt))
      if (this.tileAt[1] < 0.02) {
        this.tileAt[1] = 0.02
        this.tileV = [this.tileV[0] * 0.3, 0, this.tileV[2] * 0.3]
        if (this.tileFell < 1.7) {
          this.tileFell = 1.8
          this.say('clatter', this.tileAt)
        }
      }
    }
  }
  private readonly hopping = new Set<Item>()
  private cupped = 0
  /** The egg while it is still in there: asleep at the back, then up and shy. */
  private deep(b: Body, dt: number) {
    const s = this.state,
      held = s.gland && s.held,
      near = s.lit ? (held ? 0.52 : 0.72) : 1
    let depth = near
    if (this.clawed || (s.tugs > 0 && this.eggDepth < 1))
      depth = mix(0.12, 0.5, clamp(this.eggDepth))
    if (
      s.lit &&
      !held &&
      [this.left, this.right, this.mouse].some(
        (h) => h.seen && dist(h.at, HATCH) < 0.34,
      )
    )
      depth = 0.98
    const to: Vec3 = [
      0.03 * Math.sin(this.time * 1.4),
      HATCH[1] + 0.01 + 0.012 * Math.sin(this.time * 2.2),
      mix(HATCH[2] + 0.02, DEEP[2] - 0.06, depth),
    ]
    b.at = mix3(b.at, to, ease(4, dt))
    b.turn = euler(1.2, 0, 0.15 * Math.sin(this.time * 1.1))
    if (s.tugs > 0 && s.tugs < 1) {
      if (!this.clawed) s.tugs = Math.max(0, s.tugs - dt * 0.12)
      this.eggDepth = 1 - s.tugs
    } else this.eggDepth += (1 - this.eggDepth) * ease(1.5, dt)
  }
  private eggs(dt: number) {
    this.eggShake = Math.max(0, this.eggShake - dt * 1.4)
    this.eggTop.step(dt, 0)
    for (const e of this.clutch) {
      if (e.out) continue
      e.t -= dt
      e.vel[1] -= 4.4 * dt
      e.at = add(e.at, scale(e.vel, dt))
      this.walls(e.at, e.vel)
      const y = under(e.at) + 0.075
      if (e.at[1] < y) {
        e.at[1] = y
        if (e.vel[1] < -0.4) this.say('egg-bonk', e.at, clamp(-e.vel[1] / 5))
        e.vel = [
          e.vel[0] * 0.92,
          Math.max(1.1, -e.vel[1] * 0.82),
          e.vel[2] * 0.92,
        ]
      }
      if (e.t < 0) {
        e.out = true
        this.say('hatchling', e.at, 1, undefined, e.id)
        this.spray(e.at, LIME, 5, 1.3)
        this.brood.born(this.brood.all[e.id]!, e.at, [
          e.vel[0] * 0.5,
          1.8,
          e.vel[2] * 0.5,
        ])
      }
    }
    if (this.clutch.length === 11 && this.clutch.every((e) => e.out)) {
      this.clutch = []
      this.riot = true
      this.say('amok', [0, 1.4, 0])
      this.later(6, () => this.offer())
    }
  }
  private machine(dt: number) {
    const s = this.state
    for (const i of [0, 1] as const) {
      const down = this.levers[i]!.step(dt, s.levers[i] ? 1 : 0)
      this.leverAt[i] = add(LEVERS[i], [0, 0.1 - 0.24 * down, 0])
    }
    if (this.dennisHolds) {
      const { on, index, hand: k } = this.dennisHolds
      this.dennis.play[k] = {
        at:
          on === 'gland'
            ? (this.mother.gland ?? this.glandAt())
            : this.leverAt[index]!,
      }
      if (on === 'gland') {
        if (!s.drum || s.egg !== 'deep') this.dennisLets()
        else {
          const from = DRUM,
            way = unit(sub(this.dennis.world([0.1, 1.35, -0.35]), from))
          this.mother.gland = add(
            from,
            scale(way, 0.4 + 0.015 * Math.sin(this.time * 7)),
          )
        }
      } else if (s.blend >= 1 || !s.levers[index as 0 | 1]) this.dennisLets()
    }
    if (this.hopIn > 0) {
      this.hopIn -= dt
      if (this.hopIn <= 0) {
        const b = this.brood.all.find((q) => q.where === 'jar')
        if (b && this.shift.hop()) {
          b.where = 'hopping'
          b.from = [...b.at]
          b.to = add(REMIXER.at, [0, 0.46, 0])
          b.t = 0
          b.long = 0.62
          this.say('baby-whee', b.at, 1, undefined, b.id)
          this.lid.to = 0
          this.hopIn = 0.34
        }
        if (s.inMachine >= BABIES) {
          this.changed = true
          this.later(0.9, () => this.say('cap-on', REMIXER.at))
        }
      }
    }
    // A lid left open is an invitation.
    if (
      !s.lid &&
      !s.gathered &&
      s.thief === 'caught' &&
      s.inJar > 0 &&
      this.items.jar.by === null
    ) {
      const all = s.called && s.inJar >= BABIES
      this.escapeIn -= dt
      if (all && this.escapeIn < 4) {
        this.gesture(0, 1.1, () => add(this.items.jar.at, [0.1, 0.45, 0]))
        this.do_(
          { verb: 'prod', on: 'jar-lid' },
          { at: this.items.jar.at },
          null,
        )
      } else if (this.escapeIn <= 0) {
        this.escapeIn = 7
        const b = this.brood.all
          .filter((q) => q.where === 'jar' && !q.asleep)
          .at(-1)
        if (s.called && b && this.shift.escape()) {
          this.brood.drop(b, [this.dice.between(-0.8, 0.8), 2.4, -0.7])
          b.high = 0
          this.say('baby-escapes', b.at, 1, undefined, b.id)
        } else if (!s.called) {
          s.lid = true
          this.say('lid-shuts', this.items.jar.at)
        }
      }
    }
    this.lid.step(dt, s.lid ? 1 : 0)
    if (this.confetti > 0) {
      this.confetti -= dt
      if (this.dice.next() < dt * 26) {
        const c = [
          [1, 0.4, 0.5],
          [1, 0.85, 0.3],
          [0.4, 0.9, 0.8],
          [0.7, 0.5, 1],
        ] as const
        this.splash[this.nextDrop++ % DROPS] = {
          at: [this.dice.between(-1.6, 1.6), 2.7, this.dice.between(-0.8, 1.2)],
          vel: [
            this.dice.between(-0.3, 0.3),
            -0.4,
            this.dice.between(-0.3, 0.3),
          ],
          r: 0.022,
          age: 0,
          long: 3,
          color: [...c[this.dice.below(4)]!] as Vec3,
          glow: 0.5,
        }
      }
    }
    if (this.wake > 0) {
      this.wake -= dt
      if (this.wake <= 0) this.say('shutter', ring(100, 1.2, 1.3))
    } else if (s.hello) this.shutter = Math.min(1, this.shutter + dt * 0.8)
  }

  // ---- What everybody thinks

  private minds(dt: number) {
    const s = this.state,
      m = this.mother,
      d = this.dennis,
      step = this.shift.step
    this.feel.left -= dt
    this.dFeel.left -= dt
    this.attentionFor -= dt
    // They breathe to the music, or it plays to their breathing; without any they still have to breathe.
    const own = (this.time * 0.47) % 2,
      air = this.breath ?? {
        bars: null,
        mum: own < 1 ? Math.sin(own * Math.PI) : 0,
        dad: own < 1 ? 0 : Math.sin((own - 1) * Math.PI),
        mumPuff: 0,
        dadPuff: 0,
      }
    this.sway = air.bars === null ? this.sway + dt * SWAY : air.bars * Math.PI
    d.sway = this.sway
    m.lung = mix(air.mum, 1, this.bloat)
    m.puff = air.mumPuff
    d.lung = air.dad
    d.puff = air.dadPuff
    m.smile = this.feel.left > 0 ? this.feel.smile : this.merry ? 1 : 0.45
    m.talk = this.feel.left > 0 ? this.feel.talk : 0
    m.tilt = this.feel.left > 0 ? this.feel.tilt : 0
    d.worry =
      this.dFeel.left > 0
        ? this.dFeel.worry
        : this.merry
          ? 0
          : s.egg === 'pouch'
            ? 0.45
            : 0.55
    d.smile = this.dFeel.left > 0 ? this.dFeel.smile : -0.1
    d.talk =
      this.dFeel.left > 0
        ? Math.max(0, this.dFeel.talk * (0.5 + 0.5 * Math.sin(this.time * 17)))
        : 0
    d.dance =
      d.dance +
      ((this.partyFor > 0 || this.merry ? 1 : this.quiet < 1.2 ? 0.45 : 0) -
        d.dance) *
        ease(3, dt)
    this.partyFor = Math.max(0, this.partyFor - dt)
    if (this.partyFor > 0 || this.merry) {
      m.hue += dt * 3
      m.tilt = 0.14 * Math.sin(this.sway)
      if (Math.sin(this.sway * 2) > 0.97)
        m.wobble.kick([0.1 * Math.sin(this.sway), 0.18, 0])
    } else m.hue += dt * 1.2
    d.ripe = s.egg === 'pouch' ? s.ripe : 0
    d.holding = s.egg === 'pouch' ? 1 : 0
    if (s.scale) d.loose = 8
    m.goo = s.goo / 3
    m.lantern += ((s.lit ? 1 : 0.0) - m.lantern) * ease(4, dt)
    m.drumOut = s.drum ? 1 : 0
    if (s.unlocked >= 1) {
      m.lockGone = 1
      if (s.poured < 1) m.bloom = 1
    }
    if (s.loose > 0 && !s.pried)
      m.hatch = Math.max(m.hatch, 0.22 + 0.05 * Math.sin(this.time * 9))
    else if (!s.pried && m.hatch > 0.2 && m.hatch < 0.3) m.hatch = 0
    // Eyes: hers go three ways, his go together.
    const face = this.eyes,
      hands_ = [this.left, this.right, this.mouse].filter((h) => h.seen),
      busy = hands_[0]?.at ?? face,
      baby =
        this.brood.loose[
          Math.floor(this.time / 2.3) % Math.max(1, this.brood.loose.length)
        ],
      hint = this.hintSpot()
    const sight =
      this.attentionFor > 0 && this.attention ? this.attention : null
    m.eyes[0]!.look(
      sight ??
        (baby ? baby.at : Math.sin(this.time * 0.43) > 0.2 ? face : busy),
    )
    m.eyes[1]!.look(
      this.hinted >= 1 && hint && Math.sin(this.time * 1.6) > -0.4
        ? hint.at
        : sight && Math.sin(this.time * 0.9) > 0
          ? sight
          : face,
    )
    m.eyes[2]!.look(
      sight ??
        (Math.sin(this.time * 0.37 + 2) > 0.3
          ? d.nose
          : this.hinted >= 1 && hint
            ? hint.at
            : face),
    )
    const his =
      sight ??
      (baby && Math.sin(this.time * 0.6) > 0
        ? baby.at
        : Math.sin(this.time * 0.51) > 0.1
          ? face
          : ([0, 1.9, 1.4] as Vec3))
    for (const e of d.eyes) e.look(his)
    for (const e of m.eyes)
      if (e.wide > 0.72) e.wide += (0.72 - e.wide) * ease(0.8, dt)
    // Until somebody says hello, she waves, and waits.
    if (!s.hello)
      this.gesture(
        1,
        0.1,
        (t) => [0.42 + 0.1 * Math.sin(t * 5.4), 1.72, 0.8],
        face,
      )
    this.gestures.forEach((g, i) => {
      if (!g) {
        m.play[i] = null
        return
      }
      g.left -= dt
      m.play[i] = {
        at: g.at(this.time),
        ...(g.palm ? { palm: g.palm } : {}),
        ...(g.up ? { up: g.up } : {}),
      }
      if (g.left <= 0) this.gestures[i] = null
    })
    this.song(dt, step)
    this.hints(dt, step)
    this.pageHeld -= dt
    if (this.pageHeld <= 0) {
      const want = PAGE_OF[step]
      if (want !== this.page) {
        this.page = want
        this.say('chart-turns', CHART.at, 0.7)
      }
    }
    // Matron Skronk comes on to say something that sounds important.
    const k = this.skronk
    k.left -= dt
    k.talk = Math.max(0, k.talk - dt)
    k.wave = Math.max(0, k.wave - dt)
    k.show += ((k.left > 0 ? 1 : 0) - k.show) * ease(7, dt)
    if (k.left > 1.5 && k.talk <= 0 && this.dice.next() < dt * 1.6) {
      k.talk = 1.2 + this.dice.next() * 1.6
      this.say('skronk', MONITOR.at, 1)
      if (this.dice.next() < 0.5) k.wave = 1.6
    }
    if (k.left < -70 && !this.merry) {
      k.left = 6
    }
    this.staffDuck = Math.max(0, this.staffDuck - dt)
    this.staff = this.staff.map(
      (x, i) =>
        x +
        ((this.staffDuck > 0
          ? 0
          : this.merry ||
              Math.sin(this.time * 0.13 + i * 2.3) > (i === 1 ? -0.2 : 0.25)
            ? 1
            : 0) -
          x) *
          ease(2.2, dt),
    )
  }
  /** Whatever is waiting for its tune hums it, now and then, so that the clue is never only on paper. */
  private song(dt: number, step: string) {
    this.callIn -= dt
    if (!this.singing && this.callIn <= 0 && this.quiet > 3.2) {
      if (step === 'scale' && s0(this.state) > 2)
        this.sing('dennis', [1, 2, 3, 4, 5, 6, 7, 8])
      else if (step === 'tune') this.sing('egg', EGG_SONG)
      else if (step === 'call') this.sing('mother', CALL)
      this.callIn = step === 'scale' ? 11 : 8
    }
    const g = this.singing
    if (!g) return
    g.t -= dt
    if (g.t > 0) return
    const n = g.notes[g.i++]
    if (n === undefined) {
      this.singing = null
      return
    }
    g.t = g.who === 'dennis' ? 0.3 : 0.46
    if (g.who === 'dennis') {
      this.dennis.strike(n - 1, 0.6)
      this.dFeel = { worry: 0.4, smile: 0.2, talk: 0.7, left: 0.5 }
    } else if (g.who === 'mother') {
      this.feel = {
        smile: 0.7,
        talk: 0.3 + n * 0.08,
        tilt: (n - 5) * 0.03,
        left: 0.5,
      }
    } else {
      this.eggShake = 0.5
      this.eggNote = EGG_SONG.indexOf(n as 3)
    }
    this.say(
      'hum-' + g.who,
      g.who === 'dennis'
        ? this.dennis.nose
        : g.who === 'mother'
          ? [0, 1.85, 1.1]
          : this.items.egg.at,
      0.8,
      SCALE[n - 1]!,
    )
  }
  private eggNote = -1
  /** What would help just now: where, with what, and how. */
  hintSpot(): Hint | null {
    const s = this.state,
      egg = this.items.egg.at,
      jar = add(this.items.jar.at, [0, 0.4, 0])
    switch (this.shift.step) {
      case 'hello':
        return {
          at: add(this.mother.hand(1), [0, 0.08, 0]),
          tool: null,
          how: 'stimulate',
        }
      case 'open':
        return s.pried
          ? { at: HATCH, tool: null, how: 'stimulate' }
          : s.loose > 0
            ? { at: HATCH, tool: 'speculator', how: 'put' }
            : { at: LOBE, tool: 'tickle', how: 'tickle' }
      case 'drain':
        return { at: HATCH, tool: 'extractoplasm', how: 'put' }
      case 'wake':
        return { at: LANTERN, tool: 'stimulator', how: 'stimulate', setting: 1 }
      case 'hold':
        return s.drum
          ? {
              at: this.glandAt(),
              tool: null,
              how: 'pull',
              to: this.dennis.world([0.1, 1.35, -0.3]),
            }
          : { at: DRUM, tool: 'encourager', how: 'punch' }
      case 'egg':
        return { at: HATCH, tool: 'grabulator', how: 'pull' }
      case 'scale':
        return {
          at: this.dennis.rib(Math.min(7, s.ladder)),
          tool: 'resonator',
          how: 'play',
        }
      case 'brood':
        return s.egg !== 'pouch'
          ? {
              at: this.items.egg.by ? this.dennis.world([0, 1, -0.3]) : egg,
              tool: null,
              how: 'put',
            }
          : s.pouchGoo
            ? { at: this.dennis.world([0, 1, -0.3]), tool: null, how: 'tickle' }
            : s.sac < 1
              ? { at: HATCH, tool: 'extractoplasm', how: 'put' }
              : {
                  at: this.dennis.world([0, 1, -0.3]),
                  tool: 'extractoplasm',
                  how: 'put',
                }
      case 'cradle':
        return s.cradle
          ? { at: this.items.egg.by ? TRAY : egg, tool: null, how: 'put' }
          : { at: TRAY, tool: 'speculator', how: 'put' }
      case 'tune':
        return { at: egg, tool: 'resonator', how: 'play' }
      case 'twist':
        return { at: egg, tool: null, how: 'pull' }
      case 'tickle':
        return { at: egg, tool: 'tickle', how: 'tickle' }
      case 'punch':
        return { at: egg, tool: 'encourager', how: 'punch' }
      case 'thief':
        return s.thief === 'hiding'
          ? { at: CREVICE, tool: 'tickle', how: 'tickle' }
          : {
              at:
                this.brood.all[0]!.where === 'held'
                  ? jar
                  : this.brood.all[0]!.at,
              tool: null,
              how: 'put',
            }
      case 'call':
        return { at: [0, 1.85, 1.1], tool: 'resonator', how: 'play' }
      case 'mallet': {
        const t = this.tools[MALLET]!
        return t.where === 'away' || (t.where === 'offered' && t.t < 1)
          ? null
          : { at: t.at, tool: 'lullaby', how: 'punch' }
      }
      case 'bonk': {
        const b = this.pick()
        return b
          ? { at: add(b.at, scale(b.up, 0.06)), tool: 'lullaby', how: 'punch' }
          : null
      }
      case 'gather': {
        const b = this.brood.loose.find((q) => q.asleep)
        return this.brood.all.some((q) => q.where === 'held') ||
          s.inJar >= BABIES
          ? { at: jar, tool: null, how: 'put' }
          : b
            ? {
                at: add(b.at, scale(b.up, 0.05)),
                tool: 'extractoplasm',
                how: 'put',
              }
            : null
      }
      case 'heart':
        return s.fuse === 'wall'
          ? { at: TILES[HOLLOW]!, tool: 'encourager', how: 'punch' }
          : {
              at: this.items.fuse.by ? SOCKET : this.items.fuse.at,
              tool: null,
              how: 'put',
            }
      case 'spark':
        return { at: SOCKET, tool: 'stimulator', how: 'stimulate', setting: 3 }
      case 'load':
        return {
          at: this.items.jar.by
            ? add(REMIXER.at, [0, 0.4, 0])
            : this.items.jar.at,
          tool: null,
          how: 'put',
        }
      case 'levers':
        return s.levers[1]
          ? { at: this.leverAt[0], tool: null, how: 'pull' }
          : { at: this.leverAt[1], tool: 'grabulator', how: 'pull' }
      case 'key':
        return {
          at: this.dennis.keyTo ? BLOOM : this.dennis.keyAt,
          tool: null,
          how: 'pull',
          to: BLOOM,
        }
      case 'pour':
        return {
          at: this.items.jug.by ? BLOOM : add(this.items.jug.at, [0, 0.2, 0]),
          tool: null,
          how: 'put',
        }
      case 'burp':
        return { at: [0, 1.36, 0.98], tool: 'lullaby', how: 'punch' }
      default:
        return null
    }
  }
  /** Which one to go for: the same one until it is down, and nobody out of sight. */
  private pick(): Baby | null {
    const awake = this.brood.loose.filter((b) => !b.asleep),
      still_ = this.brood.all[this.quarry]
    if (
      still_ &&
      awake.includes(still_) &&
      PERCHES[still_.perch]?.kind !== 'hide'
    )
      return still_
    const best =
      awake
        .map((b) => ({
          b,
          far:
            dist(b.at, this.eyes) +
            (b.doing === 'go' ? 1.5 : b.doing === 'taunt' ? -1 : 0) +
            (PERCHES[b.perch]?.kind === 'hide' ? 4 : 0),
        }))
        .sort((x, y) => x.far - y.far)[0]?.b ?? null
    this.quarry = best?.id ?? -1
    return best
  }
  private hints(dt: number, step: string) {
    const since = this.state.since + this.hintAsked * 0,
      spot = this.hintSpot()
    let level =
      since > 105 ? 4 : since > 72 ? 3 : since > 44 ? 2 : since > 24 ? 1 : 0
    if (this.hintAsked > 0) {
      this.hintAsked = Math.max(0, this.hintAsked - dt / 14)
      level = Math.max(level, 3)
    }
    if (since < 0.1) {
      this.hintAsked = 0
      level = 0
    }
    this.hinted = level
    if (!spot || level < 2 || this.partyFor > 0) return
    this.hintBeat -= dt
    if (this.hintBeat > 0) return
    this.hintBeat = 5.5
    const inHand = spot.tool && this.holding(spot.tool),
      t = spot.tool ? this.tools[TOOLS.indexOf(spot.tool)]! : null
    this.say('mother-ahem', [0, 1.8, 1.1], 0.7)
    this.attend(spot.at, 2.4)
    // First the place; then the instrument, handed over; then how it is done, by somebody who has seen it done.
    if (level >= 3 && t && !inHand && t.where === 'hook') {
      this.feel = { smile: 0.6, talk: 0.3, tilt: 0.1, left: 2 }
      t.where = 'offered'
      t.t = 0
      this.offering = t
      this.gesture(1, 14, () => [0.36, 1.22, 0.52], [0, 2, 0], [0, 0.2, -1])
      return
    }
    if (level >= 3 && (inHand || !spot.tool)) {
      const at = spot.at,
        how = spot.how
      this.gesture(
        at[0] < -0.2 ? 0 : 1,
        2.6,
        (q) => {
          const base = add(at, scale(unit(sub(this.eyes, at)), 0.16))
          return how === 'punch'
            ? add(
                base,
                scale(unit(sub(at, base)), 0.12 * Math.max(0, Math.sin(q * 7))),
              )
            : how === 'tickle'
              ? add(base, [0.05 * Math.sin(q * 20), 0.02 * Math.cos(q * 23), 0])
              : how === 'pull'
                ? add(
                    base,
                    scale(
                      unit(sub(this.eyes, at)),
                      0.09 + 0.09 * Math.sin(q * 4),
                    ),
                  )
                : base
        },
        at,
        [0, 1, 0],
      )
      if (how === 'play' && !this.singing) this.callIn = 0.6
      return
    }
    this.point(spot.at, 2.4)
    void step
  }

  // ---- Where everything stands

  private draw(dt: number) {
    const s = this.state,
      r = this.room,
      g = this.stuff,
      t = this.time,
      beat = Math.sin(this.sway * 2),
      dance = this.partyFor > 0 || this.merry ? 1 : 0
    const jolt = this.jolts
    r.put(
      W.lamp,
      [0.0, 2.52 + 0.01 * Math.sin(t), 0.55],
      euler(
        0.04 * Math.sin(t * 0.7) + dance * 0.1 * beat + jolt.lamp.x,
        0,
        jolt.lamp.x * 0.7 + 0.05 * Math.sin(t * 0.9),
      ),
    )
    const k = this.skronk,
      mon = MONITOR.at,
      mq = facing(unit(sub(mon, [0, 1.55, -0.1]))),
      on = (p: Vec3): Vec3 => add(mon, turn(mq, p))
    r.put(
      W.monitor,
      mon,
      times(mq, about([0, 0, 1], 0.02 * Math.sin(t * 1.3) + jolt.screen.x)),
      0.92,
    )
    r.put(W.screen, on([0, 0, 0.045]), mq, [0.325, 0.225, 0.4]).tint(
      W.screen,
      this.merry ? [1.6, 1.2, 1.5] : [1, 1, 1],
      0.05 * Math.sin(t * 31),
    )
    const bob = 0.012 * Math.sin(t * 9) * (k.talk > 0 ? 1 : 0.2),
      y = -0.3 + 0.29 * k.show
    if (k.show > 0.03) {
      r.put(
        W.skronk,
        on([-0.02, y + bob, 0.0]),
        times(
          mq,
          about([0, 0, 1], 0.08 * Math.sin(t * 5.1) * (k.talk > 0 ? 1 : 0)),
        ),
        k.show,
      )
      r.put(W.skronkEye, on([-0.02, y + 0.045 + bob, -0.04]), mq, [
        k.show,
        k.show * (Math.sin(t * 2.3) > 0.97 ? 0.1 : 1),
        k.show,
      ])
      r.put(W.skronkJaw, on([-0.02, y - 0.078 + bob, -0.042]), mq, [
        k.show,
        k.show * (0.35 + (k.talk > 0 ? 0.8 * Math.abs(Math.sin(t * 13)) : 0)),
        1,
      ])
      r.put(
        W.skronkHand,
        on([
          0.17,
          y - 0.06 + (k.wave > 0 ? 0.05 : -0.08) + 0.01 * Math.sin(t * 8),
          -0.03,
        ]),
        times(mq, about([0, 0, 1], k.wave > 0 ? 0.6 * Math.sin(t * 11) : 0)),
        k.show,
      )
    } else
      for (const p of [W.skronk, W.skronkEye, W.skronkJaw, W.skronkHand])
        r.hide(p)
    if (k.show < 0.05)
      r.put(
        W.screenInk,
        on([0, 0, 0.01]),
        mq,
        0.8 + 0.12 * Math.sin(t * (this.merry ? 8 : 2.6)),
      )
    else r.hide(W.screenInk)
    const up = smooth(this.shutter)
    if (up < 0.99)
      r.put(W.shutter, [0, up * 0.92, 0], still, [1, 1 - up * 0.9, 1])
    else r.hide(W.shutter)
    TILES.forEach((at, i) => {
      const push = this.tiles[i]!.step(dt, 0),
        yaw = Math.atan2(at[0], at[2])
      if (i === HOLLOW && this.tileFell > 0)
        r.put(
          W.tile + i,
          this.tileAt,
          times(
            about([0, 1, 0], yaw),
            about([1, 0, 0], Math.min(Math.PI / 2, this.tileFell * 2.6)),
          ),
        )
      else
        r.put(
          W.tile + i,
          add(
            at,
            scale(unit([at[0], 0, at[2]]), clamp(push, -0.04, 0.04) + 0.02),
          ),
          about([0, 1, 0], yaw),
        )
    })
    r.put(W.door, [DOOR[0], 1.03, DOOR[2] + 0.045], [0, 0, 0, 1])
    this.staff.forEach((x, i) => {
      const w: Vec3 = [
        WINDOW[0] - 0.33 + i * 0.33,
        WINDOW[1] -
          0.5 +
          x * 0.4 +
          0.012 * Math.sin(t * 1.4 + i) +
          dance * 0.03 * Math.abs(Math.sin(this.sway * 2 + i)),
        WINDOW[2] - 0.02,
      ]
      if (x < 0.04) {
        r.hide(W.watcher + i)
        r.hide(W.watcherEyes + i)
        return
      }
      r.put(W.watcher + i, w, still, [x, x, 0.6])
      const look = clamp((this.eyes[0] - w[0]) * 0.012, -0.012, 0.012)
      r.put(
        W.watcherEyes + i,
        add(w, [
          look + 0.006 * Math.sin(t * 0.8 + i * 3),
          i === 0 ? 0.24 : 0.07,
          -0.045,
        ]),
        still,
        [x, x * (Math.sin(t * 1.1 + i * 2) > 0.96 ? 0.1 : 1), 0.6],
      )
    })
    r.put(
      W.horn,
      INTERCOM,
      times(
        facing(unit(sub([0, 1.5, 0], INTERCOM))),
        about([0, 0, 1], 0.05 * Math.sin(t * 2)),
      ),
      1 + 0.05 * Math.sin(t * 2.6) + (k.talk > 0 ? 0.05 * Math.sin(t * 40) : 0),
    )
    r.put(
      W.cupboard,
      [1.0, 1.62, ROOM.back + 0.33],
      about([0, 1, 0], -0.25 - Math.abs(jolt.doors.x) * 2),
    )
    r.put(
      W.cupboard + 1,
      [0.38, 1.62, ROOM.back + 0.33],
      about([0, 1, 0], -0.42 - 0.05 * Math.sin(t * 0.7) + jolt.doors.x * 1.5),
    )
    r.put(
      W.clock,
      [-1.5, 2.28, ROOM.front - 0.04],
      about([0, 0, 1], -Math.floor(t * 1.3) * 0.48),
    )
    if (this.merry) {
      const gl = this.headset ? this.left : null,
        at: Vec3 = gl?.seen
          ? within(gl, [0, 0.03, 0.02])
          : add(this.eyes, add(scale(this.look, 0.5), [0.17, -0.12, 0]))
      if (gl?.seen)
        r.put(W.sticker, at, times(gl.turn, euler(Math.PI / 2, 0)), 0.45)
      else r.hide(W.sticker)
    } else r.hide(W.sticker)
    for (const id of Object.keys(this.pages) as SheetId[])
      this.pages[id].shown = id === this.page

    // The egg.
    const egg = this.items.egg,
      shake = this.eggShake,
      wob: Vec3 = [
        0.006 * shake * Math.sin(t * 43),
        0.004 * shake * Math.sin(t * 51),
        0.006 * shake * Math.cos(t * 47),
      ],
      big = s.egg === 'deep' ? 0.92 : s.ripe >= 1 ? 1.28 : 1
    if (egg.here && s.egg !== 'hatched' && s.egg !== 'pouch') {
      const at = add(egg.at, wob),
        q = egg.turn,
        lift =
          s.twisted * 0.012 +
          s.tickled * 0.03 +
          Math.max(0, this.eggTop.x) * 0.02 +
          (s.tuned ? 0.006 + 0.004 * Math.sin(t * 7) * (1 + shake) : 0),
        glow =
          s.egg === 'deep'
            ? s.lit
              ? 0.25 + 0.1 * Math.sin(t * 4)
              : -0.25
            : s.ripe >= 1
              ? 0.05 + 0.04 * Math.sin(t * 3)
              : 0
      g.put(G.eggLow, at, q, big).tint(
        G.eggLow,
        s.ripe >= 1 ? [1.05, 0.9, 0.82] : WHITE,
        glow,
      )
      g.put(
        G.eggTop,
        add(at, turn(q, [0, lift * big, 0])),
        times(q, about([0, 1, 0], this.eggYaw)),
        big,
      ).tint(G.eggTop, s.ripe >= 1 ? [1.05, 0.9, 0.82] : WHITE, glow)
      g.put(G.eggIn, at, q, big * (0.94 + 0.03 * Math.sin(t * 5))).tint(
        G.eggIn,
        WHITE,
        0.2 + 0.2 * Math.sin(t * 6),
      )
      const got = s.tuned ? 3 : this.shift.progress(EGG_SONG)
      for (let i = 0; i < 3; i++) {
        if (s.ripe < 1) {
          g.hide(G.eggSong + i)
          continue
        }
        const lit =
          i < got || (this.singing?.who === 'egg' && this.eggNote === i)
            ? 0.95
            : 0
        g.put(
          G.eggSong + i,
          i ? add(at, turn(q, [0, i > 1 ? lift * big : 0, 0])) : at,
          i > 1 ? times(q, about([0, 1, 0], this.eggYaw)) : q,
          big * 1.004,
        ).tint(G.eggSong + i, lit ? [3, 1.4, 1.2] : WHITE, lit)
      }
    } else for (let i = 0; i < 6; i++) g.hide(i)
    for (let i = 0; i < 11; i++) {
      const e = this.clutch.find((c) => c.id === i + 1 && !c.out)
      if (e) g.put(G.clutch + i, e.at, euler(t * e.spin * 0.5, i, t * e.spin))
      else g.hide(G.clutch + i)
    }

    // The vessel, and how many are in it, in dots.
    const jar = this.items.jar,
      gone = s.inMachine >= BABIES && !s.inJar,
      rattle = s.inJar
        ? 0.004 * Math.sin(t * 31) * Math.max(0, Math.sin(t * 1.7))
        : 0
    g.put(G.jar, add(jar.at, [rattle, 0, 0]), jar.turn)
    this.clear.put(0, add(jar.at, [rattle, 0, 0]), jar.turn)
    const lid = clamp(this.lid.x, -0.05, 1.05)
    g.put(
      G.jarLid,
      add(
        jar.at,
        turn(jar.turn, [
          0.3 * (1 - lid),
          0.352 + 0.05 * Math.sin(clamp(lid) * Math.PI) - 0.16 * (1 - lid),
          0.05 * (1 - lid),
        ]),
      ),
      times(jar.turn, about([0, 0, 1], -1.25 * (1 - lid))),
    )
    void gone
    g.put(G.trolley, [TROLLEY[0], TROLLEY[1], TROLLEY[2]])
    g.put(
      G.tally,
      add(jar.at, turn(jar.turn, [0, 0.215, -0.172])),
      jar.turn,
    ).tint(
      G.tally,
      mix3([1, 1, 1], [2, 5, 3], s.inJar / BABIES),
      (s.inJar / BABIES) * 0.6,
    )

    // The machine.
    const q = about([0, 1, 0], inward(REMIXER.degrees) + Math.PI),
      run = s.blend > 0 && s.blend < 1,
      shiver = (this.shiver + (run ? 1.3 : 0)) * 0.006,
      jit: Vec3 = [
        shiver * Math.sin(t * 71),
        shiver * Math.abs(Math.sin(t * 57)),
        shiver * Math.cos(t * 67),
      ],
      base = add(REMIXER.at, jit),
      jug = this.items.jug,
      jq = jug.by ? jug.turn : times(q, jug.turn),
      jAt = jug.by ? jug.at : add(jug.at, jit)
    g.put(G.machine, base, q)
    g.put(
      G.socket,
      add(SOCKET, jit),
      facing(unit([SOCKET[0], 0, SOCKET[2]])),
      s.fuse === 'in'
        ? 1 + 0.05 * Math.sin(t * 7)
        : 0.96 + 0.06 * Math.sin(t * 2.2),
    )
    g.put(G.gauge, add(base, turn(q, [0.085, 0.145, -0.155])), q).tint(
      G.gauge,
      s.power ? [0.6, 1.2, 0.6] : [0.7, 0.4, 0.45],
      s.power ? 0.6 + 0.2 * Math.sin(t * 9) : 0,
    )
    g.put(G.jug, jAt, jq)
    this.clear.put(1, jAt, jq)
    this.spinning += dt * (run ? 38 : s.power ? 1.2 : 0)
    g.put(
      G.blade,
      add(jAt, turn(jq, [0, 0.02, 0])),
      times(jq, about([0, 1, 0], this.spinning)),
    )
    const full =
      s.blend >= 1
        ? 0.24 * (1 - s.poured)
        : run
          ? 0.1 + 0.15 * smooth(s.blend * 2)
          : 0
    if (full > 0.004)
      g.put(
        G.slurry,
        add(jAt, turn(jq, [0, 0.035, 0])),
        times(
          jq,
          euler(
            0.1 * Math.sin(t * 4) * (run ? 1.6 : 0.5),
            t * (run ? 14 : 0.4),
            0.1 * Math.cos(t * 3.4) * (run ? 1.6 : 0.5),
          ),
        ),
        [0.94 + full * 0.4, full, 0.94 + full * 0.4],
      ).tint(
        G.slurry,
        [
          1 + 0.35 * Math.sin(t * 2.2),
          1 + 0.35 * Math.sin(t * 2.2 + 2),
          1 + 0.35 * Math.sin(t * 2.2 + 4),
        ],
        0.12,
      )
    else g.hide(G.slurry)
    if (s.inMachine >= BABIES && s.blend < 1)
      g.put(
        G.cap,
        add(jAt, [
          0,
          0.352 + (run ? 0.012 * Math.abs(Math.sin(t * 49)) : 0),
          0,
        ]),
        q,
      )
    else g.put(G.cap, ring(-140, 1.18, 0.86), q)
    if (run) {
      for (const b of this.brood.all)
        if (b.where === 'machine') {
          const a = t * (6 + 14 * s.blend) + b.id * 0.52,
            rr = 0.085 * (1 - s.blend * 0.3)
          b.at = add(REMIXER.at, [
            Math.cos(a) * rr,
            0.3 + 0.2 * ((b.id * 0.37 + t * 1.4) % 1),
            Math.sin(a) * rr,
          ])
          b.size = Math.max(0.02, 1 - s.blend * 1.15)
        }
    }
    for (const i of [0, 1] as const) {
      const at = LEVERS[i],
        yaw = Math.atan2(at[0], at[2]),
        down = this.levers[i]!.x
      g.put(
        G.lever + i,
        add(at, turn(about([0, 1, 0], yaw), [0, 0, 0.185])),
        times(about([0, 1, 0], yaw), about([1, 0, 0], mix(0.55, -0.62, down))),
      )
      this.leverAt[i] = add(
        add(at, turn(about([0, 1, 0], yaw), [0, 0, 0.185])),
        turn(
          times(
            about([0, 1, 0], yaw),
            about([1, 0, 0], mix(0.55, -0.62, down)),
          ),
          [0, 0, -0.185],
        ),
      )
    }
    const heart = this.items.fuse,
      pulse =
        1 +
        (s.power ? 0.1 : 0.05) * Math.max(0, Math.sin(t * (s.power ? 9 : 4)))
    if (heart.here)
      g.put(G.fuse, heart.at, heart.turn, pulse).tint(
        G.fuse,
        WHITE,
        s.power ? 0.25 + 0.2 * Math.sin(t * 9) : 0,
      )
    else g.hide(G.fuse)
    let legs = 0
    for (const [item, part] of [
      ['badge', G.badge],
      ['keys', G.keys],
      ['small', G.small],
      ['sandwich', G.sandwich],
      ['snack', G.snack],
    ] as const) {
      const b = this.items[item]
      if (!b.here) {
        g.hide(part)
        continue
      }
      g.put(part, b.at, b.turn)
      if (b.legs > 0 && legs < 2) {
        g.put(
          G.legs + legs,
          add(b.at, [0, 0.0, 0]),
          times(b.turn, about([1, 0, 0], 0.5 * Math.sin(t * 13))),
        )
        legs++
      }
    }
    for (; legs < 2; legs++) g.hide(G.legs + legs)
    if (this.merry) {
      this.certAt = mix3(this.certAt, [0.4, 1.42, 0.78], ease(1.6, dt))
      g.put(G.cert, this.certAt, facing(unit(sub(this.certAt, this.eyes))), 1)
    } else g.hide(G.cert)

    for (const b of this.tools)
      if (b.where === 'away' || (b.where === 'hook' && this.shutter < 0.05))
        hideTool(this.kit, b.tool)
      else placeTool(this.kit, b.tool, b.at, b.turn, b.works, t)
    // The hose, with a lump in it for everybody on their way.
    if (this.hoseOut > 0.01) this.kit.bend(T.hose, this.hosePath())
    else this.kit.hide(T.hose)
    for (let i = 0; i < 2; i++) {
      const l = this.riders.filter((q) => q.t >= SWALLOW)[i]
      if (!l) {
        this.kit.hide(T.lump + i)
        continue
      }
      const k = clamp((l.t - SWALLOW) / TRAVEL)
      this.kit.put(
        T.lump + i,
        this.along_(k),
        still,
        1 + 0.18 * Math.sin(this.time * 31 + i),
      )
    }
    for (const [i, h] of [this.left, this.right].entries()) {
      const mouse = i === 1 && !this.headset
      this.drawHand(i, mouse ? this.mouse : h, dt)
    }
    this.splash.forEach((p, i) => {
      p.age += dt
      p.vel[1] -= (p.long > 2 ? 0.4 : 5) * dt
      p.at = add(p.at, scale(p.vel, dt))
      if (p.at[1] < 0.005) {
        p.at[1] = 0.005
        p.vel = [0, 0, 0]
      }
      const left = 1 - p.age / p.long,
        w = p.r * smooth(left * 3)
      if (left <= 0) this.wet.hide(i)
      else
        this.wet
          .put(
            i,
            p.at,
            still,
            p.vel[1] === 0
              ? [w * 1.7, w * 0.25, w * 1.7]
              : p.long > 2
                ? [w, w * 0.15, w * 0.7]
                : [w, w * 1.25, w],
          )
          .tint(i, p.color, p.glow)
    })
    for (let i = this.splash.length; i < DROPS; i++) this.wet.hide(i)
    this.wet.shown = this.splash.some((p) => p.age < p.long)
    if (this.pourFrom && this.slosh > 0) {
      const a = this.pourFrom,
        b = add(BLOOM, [0, 0.1, 0])
      for (let i = 0; i < 2; i++) {
        const f = this.dice.next()
        this.splash[this.nextDrop++ % DROPS] = {
          at: mix3(a, b, f),
          vel: [0, -0.8, 0],
          r: 0.026,
          age: 0,
          long: 0.35,
          color: PINK,
          glow: 0.3,
        }
      }
    }

    const air = this.air
    air.time = t
    air.lamp(
      0,
      [HATCH[0], HATCH[1], HATCH[2] - 0.12],
      0.3,
      [0.6, 1, 0.5],
      s.pried || m0(this.mother) ? 0.5 + (s.lit ? 0.4 : 0) : 0.0,
    )
    air.lamp(
      1,
      add(REMIXER.at, [0, 0.4, 0]),
      0.55,
      [1, 0.45, 0.75],
      run ? 1.1 + 0.4 * Math.sin(t * 30) : s.power ? 0.25 : 0,
    )
    air.lamp(
      2,
      s.lit ? LANTERN : egg.at,
      0.32,
      [1, 0.85, 0.5],
      this.merry ? 0.8 : s.lit ? 0.55 : 0.08,
    )
    const shade: [number, number, number, number][] = [
      [0, 1.42, 1.0, 0.6],
      [this.dennis.pose.at[0], this.dennis.pose.at[2], 0.52, 0.42],
      [TRAY[0], TRAY[2], 0.26, 0.4],
      [TROLLEY[0], TROLLEY[2], 0.27, 0.4],
      [ring(90, 1.45)[0], ring(90, 1.45)[2], 0.72, 0.55],
      [ring(128, 1.45)[0], ring(128, 1.45)[2], 0.7, 0.55],
      [ring(-108, 1.35)[0], ring(-108, 1.35)[2], 0.62, 0.5],
      [ring(-140, 1.35)[0], ring(-140, 1.35)[2], 0.6, 0.5],
      egg.here && s.egg === 'out'
        ? [egg.at[0], egg.at[2], 0.17, 0.45 * clamp(1.2 - egg.at[1])]
        : [0, 0, 0.001, 0],
    ]
    const low = this.brood.all.find(
      (b) => b.where === 'loose' && b.at[1] < 0.8 && b.up[1] > 0.8,
    )
    shade.push(low ? [low.at[0], low.at[2], 0.09, 0.4] : [0, 0, 0.001, 0])
    shade.forEach((x, i) => air.shade(i, ...x))
  }
  private spinning = 0
  private drawHand(i: number, h: Hand, dt: number) {
    const s = this.hands,
      p = i * H.each,
      flip = i ? -1 : 1
    if (h.seen < 0.5) {
      for (let k = 0; k < H.each; k++) s.hide(p + k)
      return
    }
    if (h.id !== 'mouse')
      h.curl.forEach((c, k) => {
        const want = h.held
          ? 0.92
          : h.grip
            ? 1
            : k === 6
              ? 0.2
              : h.trigger && (k === 2 || k === 3)
                ? 0.8
                : 0.08 + 0.05 * Math.sin(this.time * 2 + k)
        h.curl[k] = c + (want - c) * ease(20, dt)
      })
    const at = add(h.at, scale(h.ahead, 0.1 * Math.min(0, h.lunge))),
      q = h.turn,
      mouse = h.id === 'mouse',
      on = (v: Vec3): Vec3 => add(at, turn(q, v))
    s.put(p + H.palm, at, q).put(p + H.cuff, at, q)
    if (mouse) {
      const look = this.look,
        side = unit([look[2], 0, -look[0]]),
        out = unit(turn(q, [0, 0, -1])),
        wrist = on([0, 0, -0.085]),
        root = add(
          this.eyes,
          add(scale(side, 0.34), add([0, -0.62, 0], scale(look, 0.12))),
        ),
        far = dist(root, wrist)
      s.bend(p + H.sleeve, [
        wrist,
        add(wrist, scale(out, far * 0.35)),
        add(root, scale(add(look, [0, 0.35, 0]), far * 0.22)),
        root,
      ])
    } else s.hide(p + H.sleeve)
    FINGERS.forEach((f, k) => {
      const c = h.curl[k]!,
        lean = f.lean * flip * -1
      s.put(
        p + H.finger + k,
        on([f.at[0] * flip, f.at[1], f.at[2]]),
        times(
          q,
          times(
            about([0, 1, 0], -lean),
            about([1, 0, 0], c * (k === 6 ? 0.9 : 1.75)),
          ),
        ),
        [1, 1, 1 - c * 0.2],
      )
    })
  }
  /** For tests and pictures. */
  peek() {
    return {
      step: this.shift.step,
      since: this.state.since,
      tools: this.tools.map((t) => [t.tool, t.where] as const),
      babies: this.brood.all.map((b) => b.where),
      near: this.mouse.near?.on ?? null,
      held: this.mouse.held?.kind ?? null,
    }
  }
}
/** The last of them hangs the other way, with its head up, so as not to lie on its neighbour. */
const hung = (i: number): Quat =>
  i === MALLET
    ? times(
        about([0, 1, 0], (rackAt(i) * Math.PI) / 180),
        times(about([0, 1, 0], 0.95), about([1, 0, 0], -0.8)),
      )
    : times(
        about([0, 1, 0], (rackAt(i) * Math.PI) / 180),
        times(about([0, 1, 0], -1.25), about([1, 0, 0], -0.15)),
      )
/** What a touch says about where it was. */
const told = (q: Spot): Pick<Act, 'on' | 'index' | 'baby' | 'asleep'> => ({
  on: q.on,
  ...(q.index === undefined ? {} : { index: q.index }),
  ...(q.baby === undefined ? {} : { baby: q.baby, asleep: !!q.asleep }),
})
const key = (q: Spot) =>
  q.on.length * 100 +
  q.on.charCodeAt(0) +
  (q.index ?? 0) * 1000 +
  (q.baby ?? 0) * 7000
const hand = (id: HandId): Hand => ({
  id,
  at: [...FIRST],
  turn: [0, 0, 0, 1],
  ahead: [0, 0, 1],
  up: [0, 1, 0],
  vel: [0, 0, 0],
  grip: false,
  trigger: false,
  held: null,
  curl: [0, 0, 0, 0, 0, 0, 0],
  seen: 0,
  rub: 0,
  still: 0,
  cool: 0,
  near: null,
  pull: 0,
  keyed: -1,
  lunge: 0,
  busy: 0,
})
/** A throw that comes down there. */
const lob = (from: Readonly<Vec3>, to: Readonly<Vec3>, g = GRAVITY): Vec3 => {
  const far = Math.hypot(to[0] - from[0], to[2] - from[2]),
    t = clamp(far / 2.4, 0.35, 1.1)
  return [
    (to[0] - from[0]) / t,
    (to[1] - from[1]) / t + (g * t) / 2,
    (to[2] - from[2]) / t,
  ]
}
const turnBetween = (a: Readonly<Quat>, b: Readonly<Quat>) =>
  2 *
  Math.acos(
    clamp(Math.abs(a[0] * b[0] + a[1] * b[1] + a[2] * b[2] + a[3] * b[3])),
  )
const s0 = (s: State) => s.since
const m0 = (m: Moobleth) => m.hatch > 0.3
void into
void between
