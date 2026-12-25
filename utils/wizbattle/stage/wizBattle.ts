// WizBattle (projects/wizbattle in Conductor): Slime City's televised mutant
// combat sport, under Cube World. Each round goes on until one is left; whoever
// went out takes one of three mutations before the next, and they pile up until
// the match is over. The rules, the maze, the bots and the
// mutations are pure packages (packages/wizbattle); this file draws a match,
// passes input in, and never decides anything about it. A match against bots
// runs here and is the visitor's own; one among people runs on the room service,
// and a Mirror (packages/wizbattle/mirror.ts) stands in for it.
import {
  DynamicTexture,
  Mesh,
  MeshBuilder,
  Quaternion,
  Texture,
  TransformNode,
  Vector3,
  VertexData,
} from './babylon'
import type { Camera, Node, Scene, ShaderMaterial } from './babylon'
import { arenaOf } from '../rules/arena'
import type { Arena, Vec3 } from '../rules/arena'
import {
  BODY,
  DT,
  HOLE,
  HZ,
  Match,
  PACE,
  TRAP,
  budAt,
  everyPlant,
  partOf,
  slabWide,
  still,
} from '../rules/match'
import type { Fighter, Input, Planted, Shot, WizEvent } from '../rules/match'
import {
  CART,
  FAMILIES,
  PLANTABLE,
  comboOf,
  mutationOf,
} from '../rules/mutations'
import type { WeaponId } from '../rules/mutations'
import { BURROW, crouched, fuelOf, tongueEvery, wild } from '../rules/moves'
import { Mirror } from '../rules/mirror'
import { NAMES } from '../rules/names'
import type { TableSetup } from '../rules/wire'
import { ComfortVignette } from './comfortVignette'
import { WIZ_SPACE } from './spaceLayout'
import { AimHelp, lookRate, tiltLook } from './wizAim'
import type { Mark } from './wizAim'
import { BOX, boxSpot, castArena, lightAt, rgb } from './wizArena'
import type { Cast, Lamp, Poster, Rgb } from './wizArena'
import { WizAudio } from './wizAudio'
import {
  DRUM,
  coatOf,
  growBody,
  growCart,
  growCube,
  growDrum,
  growHeap,
  growOwnArm,
  growSlab,
  growTrap,
  growTurret,
  growWheels,
} from './wizBodies'
import type { Flesh } from './wizBodies'
import { WizFx } from './wizFx'
import type { Word } from './wizFx'
import {
  CARDS,
  CONSOLE,
  HUD,
  POSTER_SHEET,
  QUIT,
  SHOUT,
  TAG,
  TIP,
  WRIST,
  buttonAt,
  consoleButtons,
  keptTable,
  paintCards,
  paintFit,
  paintHall,
  paintHud,
  paintLobby,
  paintPosters,
  paintQuit,
  paintResult,
  paintSetup,
  paintShout,
  paintTag,
  paintTip,
  paintWrist,
  parseSetup,
} from './wizHud'
import type { Button, ConsolePage, FriendsLine, Setup, Status } from './wizHud'
import { WizLab, comboFound } from './wizLab'
import { WizLink } from './wizLink'
import { EARTH, WizMoves, dashing } from './wizMoves'
import { MAP, paintMap } from './wizMap'
import type { Dot } from './wizMap'
import {
  EDGES,
  LEAPS,
  OPTIONS_KEY,
  SIGHTS,
  SPOTS,
  TURNS,
  actionOf,
  keyName,
  lensOf,
  parseOptions,
  slimeStrength,
} from './wizOptions'
import type { Action, WizOptions } from './wizOptions'
import { WizPadReader, stepTo } from './wizPad'
import {
  BALLS,
  CYAN,
  EMBER,
  GOLD,
  LIME,
  LOADS,
  PINK,
  RED,
  VIOLET,
  WHITE,
  drawPuddle,
  drawShot,
} from './wizShots'
import {
  bodyMaterial,
  paperMaterial,
  solidMaterial,
  tableMaterial,
  veilMaterial,
} from './wizShaders'
import { Steady, shownAs } from './wizSteady'
import { WizStage, askToTilt, make } from './wizStage'
import type { View } from './wizStage'
import { WizTouch } from './wizTouch'
import {
  Follower,
  Sight,
  aimFrom,
  eyesBehind,
  glimpsed,
  viewIn,
} from './wizThird'
import type { Behind } from './wizThird'
import { REACH, TABLE, Table, aimAt, drawn, pointAt } from './wizTable'

/** What somebody has in their hands just now: keys and a mouse, a controller, a piece of glass, or a headset's two controllers. */
export type Hold = 'keys' | 'pad' | 'touch' | 'headset'
/** What to press for whatever does nothing by itself: said the first time somebody grows one. */
type Doing = Extract<Action, 'jump' | 'dash' | 'plant' | 'tongue' | 'weapon'>
const PRESS: Readonly<
  Record<Exclude<Hold, 'keys'>, Readonly<Record<Doing, string>>>
> = {
  headset: {
    jump: 'PRESS A',
    dash: 'SQUEEZE A GRIP',
    plant: 'PRESS X',
    tongue: 'PRESS B',
    weapon: 'CLICK THE TURNING STICK',
  },
  pad: {
    jump: 'PRESS A',
    dash: 'PRESS B',
    plant: 'PRESS X',
    tongue: 'PRESS LB',
    weapon: 'PRESS Y',
  },
  touch: {
    jump: 'TAP JUMP',
    dash: 'TAP DASH',
    plant: 'TAP PLANT',
    tongue: 'TAP TONGUE',
    weapon: 'TAP THE WEAPON',
  },
}
const HOW: Readonly<
  Record<string, readonly [doing: Doing, line: string, how?: 'twice' | 'hold']>
> = {
  'phase-jelly': ['dash', 'That is your dash, and nothing touches you in it'],
  afterburner: ['dash', 'That is your dash, and it leaves with a bang'],
  'frog-legs': [
    'jump',
    'Let go and you leap: off floors, walls and heads',
    'hold',
  ],
  'rocket-butt': [
    'jump',
    'In the air, and you fly. Whoever is under you burns',
    'hold',
  ],
  burrow: ['dash', 'You dig in. Let go, and you burst out', 'hold'],
  blink: ['dash', 'You are elsewhere, and what you left goes off'],
  'grapple-tongue': ['tongue', 'Walls pull you up, and people come to you'],
  'belly-flop': ['jump', 'Jump, and come down on somebody'],
  weapon: ['weapon', 'That swaps your weapons'],
  pushcart: [
    'weapon',
    'The gold ring is where it points. It gets to where you look in its own time',
  ],
}

/** One tracked hand this frame, in world metres. `busy` is a hand that holds or points at something of the Holodeck's own. */
export type WizHand = {
  side: 'left' | 'right'
  at: Vector3
  point: Vector3
  trigger: boolean
  squeeze: boolean
  busy: boolean
}
export type WizPad = {
  walk: { x: number; y: number }
  turn: { x: number; y: number }
  jump: boolean
  deploy: boolean
  tongue: boolean
  swap: boolean
}
export type WizHost = {
  /** Back out to Cube World. */
  leave(): void
  haptic(side: 'left' | 'right', strength: number): void
  /** Whoever asked the Holodeck to go easy on them gets fewer sparks, and closed corners when they run. */
  gentle(): boolean
  /** Puts the Holodeck's tablet away: a round has begun. */
  stow?(): void
  /** For whoever may ask friends to this room: what a match's lobby says about it. */
  friends?(): FriendsLine | null
  invite?(): void
}
const SETUP_KEY = 'wizbattle.v2',
  TABLE_KEY = 'wizbattle.table.v1'
const lerp = (a: number, b: number, k: number) => a + (b - a) * k
const lerp3 = (a: Vec3, b: Vec3, k: number): Vec3 => [
  lerp(a[0], b[0], k),
  lerp(a[1], b[1], k),
  lerp(a[2], b[2], k),
]
const turnTo = (a: number, b: number, k: number) =>
  a + Math.atan2(Math.sin(b - a), Math.cos(b - a)) * k
/** Which way somebody looks, up being up. */
const wayOf = (yaw: number, pitch: number): Vec3 => [
  Math.sin(yaw) * Math.cos(pitch),
  Math.sin(pitch),
  Math.cos(yaw) * Math.cos(pitch),
]

/** A body on show: its mesh, its ink, and what is happening to it. */
class Figure {
  readonly root: TransformNode
  private skin: Mesh | null = null
  private ink: Mesh | null = null
  readonly body: ShaderMaterial
  readonly line: ShaderMaterial
  private key = ''
  stride = 0
  step = 0
  yaw = 0
  hurt = 0
  squash = 1
  light: Rgb = [0.5, 0.5, 0.6]
  glimpse = 0
  /** `parent` is the arena, which can be a model of itself, or the room round it. */
  constructor(
    private readonly scene: Scene,
    private readonly parent: TransformNode,
    home: Vector3,
    private readonly name: string,
    ink = 0.02,
  ) {
    this.root = new TransformNode('wiz-' + name, scene)
    this.root.parent = parent
    this.body = bodyMaterial(scene, 0)
    this.line = bodyMaterial(scene, ink)
    for (const m of [this.body, this.line]) m.setVector3('home', home)
  }
  grow(key: string, make: () => Flesh) {
    if (key === this.key) return
    this.key = key
    this.skin?.dispose()
    this.ink?.dispose()
    this.skin = fleshMesh(this.scene, this.name, make())
    this.ink = this.skin.clone(this.name + '-ink')
    this.skin.material = this.body
    this.ink.material = this.line
    for (const m of [this.skin, this.ink]) {
      m.parent = this.root
      m.isPickable = false
      m.alwaysSelectAsActiveMesh = false
    }
  }
  paint(
    now: number,
    eye: Vector3,
    gait: number,
    pitch: number,
    own: number,
    state: [number, number, number, number],
    rim: Rgb,
    fx: WizFx,
  ) {
    const shrink = this.parent.name === 'wizbattle' ? this.parent.scaling.x : 1
    for (const m of [this.body, this.line]) {
      m.setFloat('shrink', shrink)
      m.setFloat('now', now)
      m.setVector3('eye', eye)
      m.setVector4('gait', {
        x: this.stride,
        y: gait,
        z: pitch,
        w: own,
      } as never)
      m.setVector4('squash', {
        x: 1 + (1 - this.squash) * 0.6,
        y: this.squash,
        z: 0,
        w: 0,
      } as never)
      m.setArray4('flashes', shrink < 1 ? fx.away : fx.flashes)
      m.setArray4('tones', fx.tones)
    }
    this.body.setVector3('light', {
      x: this.light[0],
      y: this.light[1],
      z: this.light[2],
    } as never)
    this.body.setVector4('state', {
      x: state[0],
      y: state[1],
      z: state[2],
      w: state[3],
    } as never)
    this.body.setVector3('rimTone', {
      x: rim[0],
      y: rim[1],
      z: rim[2],
    } as never)
  }
  show(on: boolean) {
    if (this.root.isEnabled(false) !== on) this.root.setEnabled(on)
  }
  dispose() {
    this.skin?.dispose()
    this.ink?.dispose()
    this.body.dispose()
    this.line.dispose()
    this.root.dispose()
  }
}
function fleshMesh(scene: Scene, name: string, flesh: Flesh) {
  const mesh = new Mesh(name, scene),
    data = new VertexData()
  data.positions = flesh.positions
  data.normals = flesh.normals
  data.colors = flesh.colors
  data.indices = flesh.indices
  data.applyToMesh(mesh)
  mesh.setVerticesData('limb', flesh.limbs, false, 4)
  mesh.hasVertexAlpha = false
  return mesh
}
function castMesh(
  scene: Scene,
  name: string,
  cast: Cast,
  material: ShaderMaterial,
  parent: Node,
) {
  const mesh = new Mesh('wiz-' + name, scene),
    data = new VertexData()
  data.positions = cast.positions
  data.normals = cast.normals
  data.colors = cast.colors
  data.indices = cast.indices
  data.applyToMesh(mesh)
  mesh.setVerticesData('lights', cast.lights, false, 4)
  mesh.setVerticesData('face', cast.faces, false, 4)
  mesh.setVerticesData('rim', cast.rims, false, 2)
  mesh.hasVertexAlpha = false
  mesh.material = material
  mesh.parent = parent
  mesh.isPickable = false
  mesh.checkCollisions = false
  mesh.freezeWorldMatrix()
  return mesh
}

type Mode = 'setup' | 'fight' | 'result'
export class WizBattle {
  /** The arena and all that is in it. In a headset's third person it is a model on a table (wizTable.ts), and `stand` is the room that never moves. */
  readonly root: TransformNode
  private readonly stand: TransformNode
  private readonly table_ = new Table()
  private top: Mesh | null = null
  private tabled = false
  /** Where the eyes are in the arena's own metres, and what the hand that shoots points at there. */
  private eyeIn: Vec3 = [0, 0, 0]
  private aimed: { from: Vec3; at: Vec3; body: boolean } | null = null
  /** Where everything on the picture stands: the maze, or the Laboratory's room. */
  arena = arenaOf('undergloop')
  readonly audio = new WizAudio()
  private readonly home = new Vector3(...WIZ_SPACE.origin)
  private readonly spot = boxSpot(this.arena)
  private fx!: WizFx
  private solid!: ShaderMaterial
  private work?: Generator<void>
  private built = false
  private lamps: Lamp[] = []
  private readonly still: Mesh[] = []
  /** The walls and posters for third person, which give way (wizThird.ts), and which of the two is on. */
  private paints!: Record<
    'whole' | 'giving',
    { solid: ShaderMaterial; paper: ShaderMaterial }
  >
  private model: ShaderMaterial | null = null
  private posters!: Mesh
  /** The Laboratory (wizLab.ts), once somebody has asked for it: its rack, its room, and the way there while that is being built. */
  private lab: WizLab | null = null
  private room: { arena: Arena; lamps: Lamp[]; still: Mesh[] } | null = null
  private mixing: Generator<void> | null = null
  private toLab = false
  /** The match on show: bots amuse themselves until somebody starts one of their own. */
  match!: Match
  private mode: Mode = 'setup'
  setup: Setup
  /** The line to matches among people, the one this visitor is in while they are, and what they last opened one with. */
  readonly link = new WizLink()
  private mirror: Mirror | null = null
  private table: TableSetup
  /** Which page of the console is up between matches. */
  private page: Exclude<ConsolePage, 'result'> = 'setup'
  /** A match somebody pressed Join for before they were here. */
  private sought: string | null = null
  private cut = false
  private readonly tags = new Map<number, Board>()
  private me = -1
  private before = new Map<number, { at: Vec3; yaw: number; size: number }>()
  private owed = 0
  private pace = 1
  private figures = new Map<number, Figure>()
  /** Mushrooms, cubes and mouths, by what they are and their number in the match. */
  private planted = new Map<
    string,
    { figure: Figure; seen: number; at: Vec3 }
  >()
  /** What this visitor has been told how to use, what they have planted themselves, and when they last pressed the button for nothing. */
  private readonly shown = new Set<string>()
  private readonly used = new Set<Planted>()
  private planting = false
  private asked = -99
  private said = ''
  private readonly choices: Figure[] = []
  private readonly arm: { node: TransformNode; figure: Figure }
  /** Third person: what the picture hangs from, who the body can see, and where the eyes are while it is on. */
  private readonly follower = new Follower()
  private readonly sight = new Sight()
  private behind: Behind | null = null
  private kick = 0
  /** What gets about without legs, and whoever would rather not see it from so close (wizSteady.ts): how such moves are shown, and where the picture stands that may be somewhere else than the body. */
  private readonly moves = new WizMoves(() => this.fx, this.audio)
  private readonly steady = new Steady()
  private stands: Vec3 = [0, 0, 0]
  private walked: [number, number] = [0, 0]
  private low = 0
  private get leaps() {
    return shownAs(this.options.leaps, this.softMotion, this.immersive)
  }
  private readonly reducedMotion = globalThis.matchMedia?.(
    '(prefers-reduced-motion: reduce)',
  )
  // What people see and press.
  private readonly cards: Board
  private readonly quit: Board
  private readonly console: Board
  private readonly score: Board
  private readonly self: Board
  private readonly shout: Board
  private pointed: string | null = null
  private shoutUntil = 0
  private readonly tip: Board
  private readonly map: Board
  private mapAt = 0
  /** Who was heard shooting not far off, and until when that shows on the map. */
  private readonly heard = new Map<number, number>()
  /** A headset's display, on the wrist that does not shoot. It opens for whoever looks at it. */
  private readonly wrist: TransformNode
  private readonly wristPaint: Board
  private readonly fit: Board
  private glance = false
  private worn = 0.85
  /** How somebody likes to see and handle things, on this device. */
  options: WizOptions
  private readonly stage: WizStage | null = null
  private readonly touch: WizTouch | null = null
  private readonly pads = new WizPadReader()
  private readonly help = new AimHelp()
  private hold_: Hold = 'keys'
  private tilted: [number, number] = [0, 0]
  /** The settings are open over the console, the comfort page is up in a headset, or the touch buttons are being moved. */
  private opened = false
  private fitting = false
  private arranging = false
  /** The button that keys or a controller are on. */
  private focus: string | null = null
  private filledAt = -1e9
  private turning = 0
  private readonly shouts: {
    text: string
    line: string
    color: string
    seconds: number
  }[] = []
  private feed: { text: string; you: boolean; until: number }[] = []
  private hudKey = ''
  private hudAt = 0
  private readonly veil: Mesh
  private readonly veilPaint: ShaderMaterial
  private carts = new Set<string>()
  private veiled = { close: 0, want: 0, tone: LIME }
  private readonly vignette: ComfortVignette
  // The visitor.
  private inside = false
  private inBox = true
  private immersive = false
  private yaw = 0
  private pitch = 0
  /** When they went out, until the picture has moved on from it. */
  private fallen = -1
  /** Who is on the picture while they sit a round out. */
  private watched = -1
  private wonAt = -9
  private endedAt = -1
  private seconds = 0
  private hits = 0
  private marked = { until: 0, fell: false }
  private readonly keys = new Set<string>()
  private mouse = { fire: false, plant: false, tongue: false, x: 0, y: 0 }
  private wheel = 0
  private wants: { pick: number | null; press: string | null } = {
    pick: null,
    press: null,
  }
  private input: Input = still()
  private once = { jump: false, dash: false, deploy: false, tongue: false }
  private nudged: [number, number] = [0, 0]
  private stepped: [number, number] = [0, 0]
  /** How high the wearer's eyes were when they came into the round, sitting or standing. */
  private stature = 0
  private headWas: { x: number; z: number } | null = null
  private hands: readonly WizHand[] = []
  private shooting: 'left' | 'right' = 'right'
  private triggers = { left: false, right: false }
  private pulling = false
  private boxedAt = 0
  private turned = false
  private swapped = false
  private locked = false
  private paused = false
  /** How wide the page saw before anybody came in here. */
  private lens: { camera: Camera; fov: number } | null = null
  /** Shown out on this frame: the eyes are somewhere else already. */
  private gone = false
  private told = ''
  private toldAt = 0

  constructor(
    private readonly scene: Scene,
    private readonly canvas: HTMLCanvasElement,
    private readonly host: WizHost,
  ) {
    this.root = new TransformNode('wizbattle', scene)
    this.root.position.copyFrom(this.home)
    this.stand = new TransformNode('wiz-stand', scene)
    this.stand.position.copyFrom(this.home)
    let saved: unknown = null,
      opened: unknown = null
    try {
      saved = JSON.parse(localStorage.getItem(SETUP_KEY) ?? 'null')
      opened = JSON.parse(localStorage.getItem(TABLE_KEY) ?? 'null')
    } catch {
      /* a private window starts with the usual */
    }
    this.setup = parseSetup(saved)
    this.table = keptTable(opened)
    let liked: unknown = null
    try {
      liked = JSON.parse(localStorage.getItem(OPTIONS_KEY) ?? 'null')
    } catch {
      /* the usual */
    }
    this.options = parseOptions(liked)
    this.link.onMatch = (match) => this.together(match)
    this.link.onSee = (seen) => this.mirror?.hear(seen)
    this.link.onGone = () => this.apart()
    const board = (
      name: string,
      size: { width: number; height: number },
      wide: number,
      front: boolean,
    ) => new Board(scene, name, size, wide, front)
    this.cards = board('cards', CARDS, 3.42, false)
    this.quit = board('quit', QUIT, 0.95, false)
    this.console = board('console', CONSOLE, 2.75, false)
    this.score = board('hud', HUD, 0.62, true)
    this.self = this.score.other()
    this.tip = board('tip', TIP, 0.17, true)
    this.shout = board('shout', SHOUT, 0.84, true)
    this.map = board('map', MAP, 0.24, true)
    this.wristPaint = board('wrist', WRIST, 0.17, true)
    this.fit = board('fit', QUIT, 0.95, false)
    this.fit.mesh.rotation.x = 0.45
    this.wrist = new TransformNode('wiz-wrist', scene)
    this.wristPaint.mesh.parent = this.wrist
    this.quit.mesh.position.set(0, BOX.floor + 0.4, this.spot[2] + 2.3)
    this.quit.mesh.rotation.x = 0.45
    for (const b of [this.cards, this.quit, this.fit, this.console])
      b.mesh.parent = this.stand
    this.cards.mesh.position.set(0, BOX.floor + 1.1, this.spot[2] + 2.35)
    this.console.mesh.position.set(0, BOX.floor + 1.68, this.spot[2] + 3.3)
    const arm = new TransformNode('wiz-arm', scene)
    this.arm = {
      node: arm,
      figure: new Figure(scene, arm, this.home, 'arm', 0.009),
    }
    this.veil = MeshBuilder.CreateSphere(
      'wiz-veil',
      { diameter: 0.5, segments: 10, sideOrientation: Mesh.DOUBLESIDE },
      scene,
    )
    this.veilPaint = veilMaterial(scene)
    this.veil.material = this.veilPaint
    this.veil.isPickable = false
    this.veil.renderingGroupId = 3
    this.veil.alwaysSelectAsActiveMesh = true
    this.vignette = new ComfortVignette(scene)
    this.showroom()
    if (typeof document !== 'undefined' && canvas.parentElement) {
      this.stage = new WizStage(
        canvas,
        {
          options: () => this.options,
          change: (next) => this.like(next),
          resume: () => this.resume(),
          end: () => {
            this.paused = false
            this.enough()
            this.canvas.focus()
          },
          leave: () => {
            this.paused = this.opened = false
            host.leave()
            canvas.focus()
          },
          arrange: (on) => {
            this.arranging = on
          },
        },
        () => {
          if (this.inPlay && !this.immersive) this.halt(true)
        },
      )
      const touch = (this.touch = new WizTouch(() => this.options, {
        spot: (button, at) =>
          this.like({
            ...this.options,
            spots: { ...this.options.spots, [button]: at },
          }),
        pause: () => this.halt(true),
        view: () => this.seeFrom(),
        press: () => this.stage?.fill(),
        done: () => {
          this.arranging = false
        },
        reset: () =>
          this.like({ ...this.options, spots: { ...SPOTS }, size: 1 }),
      }))
      this.stage.add(touch.root)
      this.stage.add(touch.pause)
      this.stage.add(touch.view)
      if (this.mutate) {
        this.mutate.hidden = true
        this.mutate.addEventListener('click', () => this.testing?.show(true))
        this.stage.add(this.mutate)
      }
      if (matchMedia('(pointer: coarse)').matches) this.hold_ = 'touch'
    }
    this.root.setEnabled(false)
    this.stand.setEnabled(false)
    this.hideOwn()
    this.listen()
  }
  /** Bots on their own, for whoever is looking through the glass. */
  private showroom() {
    this.offLab()
    this.mode = 'setup'
    this.me = -1
    this.mirror = null
    this.match = new Match({
      seed: (Math.random() * 2 ** 31) | 0,
      arena: 'undergloop',
      target: 0,
      countdown: 0,
      fighters: [0, 1, 2, 3, 4].map((i) => ({
        name: NAMES[i * 2]!,
        kind: 'bot' as const,
        skill: 'normal' as const,
        coat: i + 1,
      })),
    })
    this.fresh()
  }
  private fresh() {
    this.before.clear()
    this.owed = 0
    this.pace = 1
    this.feed = []
    this.hudKey = ''
    this.fx?.clear()
    this.moves.clear()
    this.steady.rest()
    for (const f of this.figures.values()) f.show(false)
    for (const t of this.tags.values()) t.mesh.setEnabled(false)
  }

  /** Builds the place a little every frame. Called from the doorstep, so that it is there on arrival. */
  prepare() {
    this.work ??= this.build()
  }
  get ready() {
    return this.built
  }
  /** A match is on, the choosing between its rounds included: both sticks are the tablet, and no button beside X is. */
  get inPlay() {
    return this.mode === 'fight'
  }
  /** Where somebody stands who has just come in, and which way they look. */
  arrival(): { position: Vec3; target: Vec3; floor: number } {
    this.prepare()
    const [x, y, z] = this.spot,
      o = WIZ_SPACE.origin
    return {
      position: [o[0] + x, o[1] + y + 1.65, o[2] + z],
      target: [o[0] + x, o[1] + y + 1.6, o[2] + z + 5],
      floor: o[1] + y,
    }
  }
  private *build(): Generator<void> {
    this.paints = {
      whole: {
        solid: solidMaterial(this.scene),
        paper: paperMaterial(this.scene, 'posters'),
      },
      giving: {
        solid: solidMaterial(this.scene, true),
        paper: paperMaterial(this.scene, 'posters-cut', true),
      },
    }
    this.solid = this.paints.whole.solid
    const cast = castArena(this.arena)
    let made = cast.next()
    while (!made.done) {
      yield
      made = cast.next()
    }
    const { maze, box, posters, lamps } = made.value
    this.lamps = lamps
    this.still.push(castMesh(this.scene, 'maze', maze, this.solid, this.root))
    yield
    this.still.push(
      castMesh(this.scene, 'box', box, this.solid, this.stand),
      this.hang(posters),
    )
    yield
    this.fx = new WizFx(this.scene, this.root)
    yield
    for (let i = 0; i < 3; i++) {
      const f = new Figure(this.scene, this.stand, this.home, 'choice-' + i)
      f.root.position.set((i - 1) * 1.55, BOX.floor + 0.66, this.spot[2] + 3.15)
      f.root.rotation.y = Math.PI
      f.light = [0.95, 0.85, 1]
      f.show(false)
      this.choices.push(f)
    }
    this.built = true
  }
  private hang(posters: readonly Poster[]) {
    const { width, height, columns, rows } = POSTER_SHEET,
      sheet = new DynamicTexture(
        'wiz-posters',
        { width, height },
        this.scene,
        true,
      ),
      positions: number[] = [],
      uvs: number[] = [],
      indices: number[] = []
    sheet.anisotropicFilteringLevel = 4
    sheet.wrapU = sheet.wrapV = Texture.CLAMP_ADDRESSMODE
    paintPosters(sheet.getContext() as CanvasRenderingContext2D)
    sheet.update(true)
    for (const { at, yaw, width: w, height: h, cell } of posters) {
      const base = positions.length / 3,
        rx = -Math.cos(yaw),
        rz = Math.sin(yaw),
        c = cell % columns,
        r = Math.floor(cell / columns) % rows
      for (const [a, b] of [
        [-1, -1],
        [1, -1],
        [1, 1],
        [-1, 1],
      ] as const) {
        positions.push(
          at[0] + (rx * a * w) / 2,
          at[1] + (b * h) / 2,
          at[2] + (rz * a * w) / 2,
        )
        uvs.push((c + (1 - a) / 2) / columns, 1 - (r + (1 - b) / 2) / rows)
      }
      indices.push(base, base + 1, base + 2, base, base + 2, base + 3)
    }
    const mesh = (this.posters = new Mesh('wiz-posters', this.scene)),
      data = new VertexData()
    data.positions = positions
    data.uvs = uvs
    data.indices = indices
    data.applyToMesh(mesh)
    for (const { paper } of Object.values(this.paints)) {
      paper.setTexture('picture', sheet)
      paper.setFloat('bright', 0.82)
    }
    mesh.material = this.paints.whole.paper
    mesh.parent = this.root
    mesh.isPickable = false
    mesh.alphaIndex = 0
    return mesh
  }

  // --- What people press -------------------------------------------------------
  private readonly undo: (() => void)[] = []
  private listen() {
    const on = <K extends keyof DocumentEventMap>(
      target: Document | HTMLElement | Window,
      type: K,
      act: (event: DocumentEventMap[K]) => void,
    ) => {
      target.addEventListener(type, act as EventListener)
      this.undo.push(() =>
        target.removeEventListener(type, act as EventListener),
      )
    }
    if (typeof document === 'undefined' || !this.canvas.addEventListener) return
    on(this.canvas, 'keydown', (event) => {
      if (!this.inside || this.immersive) return
      this.keys.add(event.code)
      this.by('keys')
      if (
        [
          'Space',
          'ArrowUp',
          'ArrowDown',
          'ArrowLeft',
          'ArrowRight',
          'Tab',
        ].includes(event.code)
      )
        event.preventDefault()
      if (event.repeat) return
      this.press(event.code)
    })
    on(window, 'keyup', (event) => this.keys.delete(event.code))
    on(window, 'devicemotion' as never, (event: DeviceMotionEvent) => {
      if (
        !this.options.tilt ||
        this.hold_ !== 'touch' ||
        !this.inside ||
        this.immersive
      )
        return
      const [x, y] = tiltLook(
        event.rotationRate,
        event.accelerationIncludingGravity,
        screen.orientation?.angle ?? 0,
        Math.min(0.05, (event.interval || 16) / 1000),
      )
      this.tilted[0] += x
      this.tilted[1] += y
    })
    on(this.canvas, 'pointerdown', (event) => {
      if (!this.inside || this.immersive) return
      this.by(event.pointerType === 'touch' ? 'touch' : 'keys')
      this.look(event)
      this.focus = null
      if (event.button === 2) {
        this.mouse.plant = true
        return
      }
      if (event.button === 1) {
        this.mouse.tongue = !this.inBox
        event.preventDefault()
        return
      }
      if (event.button !== 0) return
      if (this.paused || this.opened) {
        this.resume()
        return
      }
      if (this.inBox || this.testing?.open) this.pulling = true
      else if (this.watching) this.another()
      else if (this.hold_ === 'keys') this.mouse.fire = true
      if (!this.locked && !this.inBox && !this.testing?.open) this.grab()
    })
    on(window, 'pointerup', (event) => {
      if (event.button === 2) this.mouse.plant = false
      else if (event.button === 1) this.mouse.tongue = false
      else this.mouse.fire = false
      if (this.inside && !this.immersive && event.pointerType === 'touch') {
        this.stage?.fill()
        if (this.options.tilt && this.mode === 'fight' && !this.askedToTilt) {
          this.askedToTilt = true
          askToTilt()
        }
      }
    })
    on(window, 'pointermove', (event) => {
      if (
        !this.inside ||
        this.immersive ||
        (this.touch &&
          event.target instanceof HTMLElement &&
          this.touch.root.contains(event.target))
      )
        return
      if (event.movementX || event.movementY) this.focus = null
      this.look(event)
    })
    on(this.canvas, 'contextmenu', (event) => {
      if (this.inside) event.preventDefault()
    })
    on(this.canvas, 'wheel', (event) => {
      if (this.inside && !this.immersive) {
        this.wheel += Math.sign(event.deltaY)
        event.preventDefault()
      }
    })
    on(document, 'pointerlockchange', () => {
      const had = this.locked
      this.locked = document.pointerLockElement === this.canvas
      this.taken = this.locked
      // Letting go of the mouse in the middle of a fight stops the fight.
      if (
        had &&
        !this.locked &&
        this.inside &&
        !this.immersive &&
        this.mode === 'fight' &&
        !this.leaving
      ) {
        // Some browsers drop the mouse while the picture is growing to the whole display. That is not somebody letting go.
        if (
          !this.paused &&
          document.fullscreenElement &&
          performance.now() - this.filledAt < 1200
        )
          this.lock()
        else this.halt(true)
      }
      this.leaving = false
      // Granted a moment too late: the rack is up already, and wants a mouse.
      if (this.locked && this.testing?.open) {
        this.leaving = true
        document.exitPointerLock?.()
        return
      }
      // And granted after somebody has already stopped the fight, it is given back: it stays stopped until they say so.
      if (this.locked && this.paused) {
        this.leaving = true
        document.exitPointerLock?.()
      }
    })
    on(document, 'fullscreenchange', () => {
      if (!document.fullscreenElement) return
      this.filledAt = performance.now()
      if (this.inPlay && this.hold_ === 'keys' && !this.locked && !this.paused)
        this.lock()
    })
    on(document, 'visibilitychange', () => {
      if (
        document.hidden &&
        this.inside &&
        !this.immersive &&
        this.mode === 'fight'
      )
        this.halt(true)
    })
    on(window, 'blur' as never, () => {
      this.keys.clear()
      this.mouse.fire = this.mouse.plant = this.mouse.tongue = false
    })
  }
  private askedToTilt = false
  /** The mouse is being let go of here, and not by its owner. */
  private leaving = false
  /** It has only just been taken, and has not moved yet. */
  private taken = false
  private lock() {
    if (
      this.immersive ||
      this.paused ||
      this.hold_ !== 'keys' ||
      this.testing?.open
    )
      return
    try {
      void Promise.resolve(this.canvas.requestPointerLock?.()).catch(() => {})
    } catch {
      /* the mouse is dragged instead */
    }
  }
  /** The mouse, and the whole display: both can only be had right after a press, and the mouse has to be asked for first. */
  private grab() {
    if (this.immersive) return
    this.present()
    this.lock()
    this.stage?.fill()
  }
  /** Whatever was touched last is what somebody plays with. */
  private by(hold: Hold) {
    if (hold !== this.hold_) {
      this.hold_ = hold
      this.hudKey = ''
      this.cards.key = ''
      this.keys.clear()
      this.mouse.fire = this.mouse.plant = this.mouse.tongue = false
      if (hold === 'touch' && this.locked) {
        this.leaving = true
        document.exitPointerLock?.()
      }
    }
  }
  private get hold() {
    return this.immersive ? ('headset' as const) : this.hold_
  }
  /** Something about how this visitor likes it has changed. */
  like(next: WizOptions) {
    if (next.view !== this.options.view) {
      this.behind = null
      this.follower.rest()
      if (!this.inBox && !this.immersive)
        this.veiled = { close: 1, want: 0, tone: LIME }
    }
    this.options = next
    this.hudKey = ''
    this.keep(OPTIONS_KEY, next)
    this.touch?.place()
  }
  private seeFrom(
    view = this.options.view === 'third'
      ? ('first' as const)
      : ('third' as const),
  ) {
    this.audio.jar()
    this.like({ ...this.options, view })
  }
  private resume() {
    const was = this.paused
    this.opened = this.arranging = false
    this.halt(false)
    this.canvas.focus({ preventScroll: true })
    if (was && this.mode === 'fight') this.grab()
  }
  /** What of the page shows, what the pause says, and whether there are buttons for thumbs. */
  private present() {
    const { stage, touch } = this
    if (!stage || !touch) return
    const view: View =
      !this.inside || this.immersive
        ? 'off'
        : this.arranging
          ? 'arranging'
          : this.paused || this.opened
            ? 'paused'
            : this.mode === 'fight'
              ? 'battle'
              : 'between'
    stage.show(
      view,
      this.testing
        ? {
            title: 'Paused',
            line: 'The dummies do not mind.',
            end: 'Leave the Laboratory',
          }
        : this.mode !== 'fight'
          ? { title: 'Settings', line: 'Kept on this device.', end: '' }
          : this.mirror
            ? {
                title: 'It goes on',
                line: 'Nobody waits for you. Your body stands still until you are back.',
                end: this.boss ? 'End the match' : 'Leave the match',
              }
            : {
                title: 'Paused',
                line: 'The others are holding their breath.',
                end: 'End the match',
              },
    )
    const thumbs = view === 'battle' && this.hold_ === 'touch'
    touch.show(
      view === 'arranging' ||
        (thumbs &&
          !this.inBox &&
          !this.watching &&
          !this.testing?.open &&
          !!this.fighter?.alive),
      view === 'arranging',
    )
    touch.pause.hidden = touch.view.hidden = !thumbs
    touch.sees(this.options.view === 'third')
    if (this.mutate)
      this.mutate.hidden = !thumbs || !this.testing || this.testing.open
    if (view === 'arranging')
      touch.dress({
        jump: 1,
        dash: { label: 'Dash', ready: 1 },
        tongue: 1,
        plant: { label: 'Plant', ready: 1 },
        weapon: 'Weapon',
      })
  }
  private halt(on: boolean) {
    if (this.paused === on) return
    this.paused = on
    this.keys.clear()
    this.mouse.fire = this.mouse.plant = this.mouse.tongue = false
    this.touch?.drop()
    if (on && this.locked) document.exitPointerLock?.()
    this.present()
  }
  private look(event: MouseEvent) {
    const { canvas, mouse } = this,
      bounds = canvas.getBoundingClientRect()
    // Taking the mouse can put it somewhere else, and the first move after that says so: nobody's hand did it.
    const moved = event.type === 'pointermove' && !(this.locked && this.taken)
    if (event.type === 'pointermove') this.taken = false
    if (
      moved &&
      !this.testing?.open &&
      (this.locked || (event.buttons & 1 && !this.inBox))
    ) {
      const k = 0.0023 * this.options.mouse
      this.turnEyes(
        event.movementX * k,
        -event.movementY * k * (this.options.invert ? -1 : 1),
      )
    }
    mouse.x =
      ((event.clientX - bounds.left) / Math.max(1, bounds.width)) * 2 - 1
    mouse.y =
      1 - ((event.clientY - bounds.top) / Math.max(1, bounds.height)) * 2
  }
  private turnEyes(right: number, up: number) {
    this.yaw += right
    this.pitch = Math.max(-1.45, Math.min(1.45, this.pitch + up))
  }
  /** One key, on the page. */
  press(code: string) {
    const digit = /^(?:Digit|Numpad)([1-7])$/.exec(code),
      action = actionOf(this.options, code),
      arrow = (
        {
          ArrowLeft: [-1, 0],
          ArrowRight: [1, 0],
          ArrowUp: [0, -1],
          ArrowDown: [0, 1],
        } as Record<string, [number, number]>
      )[code]
    if (this.paused && code === 'KeyX') {
      this.halt(false)
      this.host.leave()
      return
    }
    if (code === 'Escape') {
      if (this.testing?.open && !this.paused) this.testing.show(false)
      else if (this.opened) this.resume()
      else if (this.mode === 'fight') this.halt(true)
      return
    }
    if (this.paused || this.opened) this.resume()
    if (action === 'view') {
      this.seeFrom()
      return
    }
    if (this.testing && this.labKey(this.testing, code, action, arrow)) return
    if (this.inBox) {
      if (action === 'end' && this.mode === 'fight') this.enough()
      if (digit && this.mode === 'fight') this.wants.pick = Number(digit[1]) - 1
      if (arrow) this.focus = stepTo(this.boxes(), this.chosen, arrow)
      if (code === 'Enter')
        this.wants.press = this.chosen
          ? this.chosen
          : this.mode === 'setup'
            ? this.page === 'hall'
              ? this.link.tables.length
                ? 'table-0'
                : 'open'
              : 'start'
            : this.mode === 'result'
              ? 'again'
              : ''
      if (code === 'KeyX' && this.mode !== 'fight') this.wants.press = 'leave'
      return
    }
    if (this.watching && action !== 'end') {
      if (action === 'jump' || action === 'weapon') this.another()
      return
    }
    if (action === 'jump') this.once.jump = true
    if (action === 'dash') this.once.dash = true
    if (action === 'plant') this.once.deploy = true
    if (action === 'tongue') this.once.tongue = true
    if (action === 'weapon') this.wheel++
    if (digit) {
      const weapon = this.weapons()[Number(digit[1]) - 1]
      if (weapon) this.input.weapon = weapon
    }
    if (action === 'end') this.enough()
  }
  private weapons(): WeaponId[] {
    const f = this.fighter
    return f ? this.match.build(f).weapons : []
  }
  private get fighter(): Fighter | undefined {
    return this.me < 0 ? undefined : this.match.fighter(this.me)
  }

  /** On the page: keys and mouse become this frame's input, and the eyes go where the body is. */
  desktop(seconds: number) {
    const { keys, input, options } = this
    this.immersive = false
    const doing = new Set([...keys].map((code) => actionOf(options, code))),
      on = (a: Action) => (doing.has(a) ? 1 : 0)
    const thumbs = this.touch?.read(),
      pad = this.padded()
    const tilted = this.tilted
    this.tilted = [0, 0]
    if (this.paused || this.opened || this.testing?.open) {
      input.move = [0, 0]
      input.fire = input.jump = input.dash = input.deploy = input.tongue = false
      this.once = { jump: false, dash: false, deploy: false, tongue: false }
      return
    }
    let ahead = on('ahead') - on('back'),
      side = on('right') - on('left')
    if (!this.inBox) {
      this.turnEyes(
        ((keys.has('ArrowRight') ? 1 : 0) - (keys.has('ArrowLeft') ? 1 : 0)) *
          seconds *
          2.6,
        ((keys.has('ArrowUp') ? 1 : 0) - (keys.has('ArrowDown') ? 1 : 0)) *
          seconds *
          1.6,
      )
      const [px, py] = pad ? lookRate(pad.look, options.pad * seconds) : [0, 0],
        up = options.invert ? -1 : 1
      let look: [number, number] = [
        px + (thumbs?.look[0] ?? 0) * options.touch,
        py * up + (thumbs?.look[1] ?? 0) * options.touch,
      ]
      const { fighter } = this,
        moving = !!(pad?.busy || thumbs?.busy)
      if (options.help && moving && fighter?.alive && this.mode === 'fight') {
        const { at, size } = fighter,
          eyes: Vec3 = [at[0], at[1] + BODY.eyes * size, at[2]]
        look = this.help.step(
          look,
          this.yaw,
          this.pitch,
          this.behind?.eyes ?? eyes,
          this.marks(eyes),
          moving,
          seconds,
        )
      } else this.help.rest()
      this.turnEyes(
        look[0] + tilted[0] * options.gyro,
        look[1] + tilted[1] * options.gyro,
      )
    }
    const s = Math.sin(this.yaw),
      c = Math.cos(this.yaw)
    if (thumbs && !ahead && !side) [side, ahead] = thumbs.move
    if (pad && !ahead && !side) [side, ahead] = pad.move
    const l = Math.max(1, Math.hypot(ahead, side))
    input.move = [(s * ahead + c * side) / l, (c * ahead - s * side) / l]
    if (thumbs?.weapon || pad?.weapon) this.wheel += pad?.weapon || 1
    // The button for the weapon before is the tongue's, for whoever has one.
    if (pad?.before && !this.licks) this.wheel--
    input.tongue =
      this.once.tongue ||
      this.mouse.tongue ||
      !!on('tongue') ||
      !!thumbs?.tongue ||
      !!pad?.tongue
    input.fire =
      this.mouse.fire || !!on('fire') || !!thumbs?.fire || !!pad?.fire
    input.jump = this.once.jump || !!on('jump') || !!thumbs?.jump || !!pad?.jump
    input.dash = this.once.dash || !!on('dash') || !!thumbs?.dash || !!pad?.dash
    input.deploy =
      this.once.deploy ||
      this.mouse.plant ||
      !!on('plant') ||
      !!thumbs?.plant ||
      !!pad?.plant
    if (this.inBox) input.fire = input.tongue = false
  }
  /** They have grown a tongue that does something. */
  get licks() {
    const f = this.fighter
    return !!f?.alive && this.match.build(f).tongue > 0
  }
  /** In third person just now: on the page, in the arena, and not only watching. */
  private get outside() {
    return (
      !this.immersive &&
      !this.inBox &&
      !!this.fighter &&
      !this.watching &&
      viewIn('casual', this.options.view) === 'third'
    )
  }
  /** Their mutant is seen from outside, on the page or on a table. */
  private get beside() {
    return !!this.behind || this.tabled
  }
  /** Which way they look, in the arena's own directions. */
  private get bearing() {
    return this.tabled ? this.yaw - this.table_.turn : this.yaw
  }
  /** Which way and how steeply their mutant points its gun at the table, where that is not the way they look. */
  private facing: [yaw: number, pitch: number] = [0, 0]
  /** What the hand that shoots points at on the table. */
  private point() {
    const hand =
        this.hands.find((h) => h.side === this.shooting) ?? this.hands[0],
      { fighter, table_ } = this
    if (!this.tabled || !hand || !fighter) {
      this.aimed = null
      return
    }
    const from = table_.in([hand.at.x, hand.at.y, hand.at.z]),
      eyes: Vec3 = [
        fighter.at[0],
        fighter.at[1] + BODY.eyes * fighter.size,
        fighter.at[2],
      ],
      hit = pointAt(
        this.arena,
        from,
        table_.way([hand.point.x, hand.point.y, hand.point.z]),
        this.targets(eyes).filter((f) => table_.holds(f.at)),
      )
    this.aimed = hit && { ...hit, from }
  }
  /** The arena on the table, or as large as it is again. */
  private layTable(on: boolean) {
    if (this.tabled === on) return
    this.tabled = on
    this.aimed = null
    const { root, home, top } = this,
      still = [this.still[0], this.posters, this.room?.still[0]]
    if (on) for (const m of still) m?.unfreezeWorldMatrix()
    else {
      root.position.copyFrom(home)
      root.rotation.y = 0
      root.scaling.setAll(1)
      root.computeWorldMatrix(true)
      for (const m of still) m?.freezeWorldMatrix(undefined, true)
      this.table_.rest()
    }
    if (this.posters) this.posters.isVisible = !on
    // The Laboratory's own box is somewhere else: the wearer stays in the one they stand in.
    if (this.testing) {
      this.still[1]!.setEnabled(on)
      this.room!.still[1]!.setEnabled(!on)
    }
    this.fx?.rim(0, 0, 0)
    if (on && !top) this.top = this.makeTop()
    this.top?.setEnabled(on)
  }
  private makeTop() {
    return MeshBuilder.CreatePlane(
      'wiz-table',
      { width: 1, height: 1 },
      this.scene,
    )
  }
  private targets(eyes: Vec3) {
    return this.match.state.fighters.filter(
      (f) =>
        f.alive && f.here && f.id !== this.me && glimpsed(this.arena, eyes, f),
    )
  }
  /** Whoever can be seen from here and could be shot at. */
  private marks(eyes: Vec3): Mark[] {
    return this.match.state.fighters
      .filter((f) => f.alive && f.here && f.id !== this.me)
      .map((f) => ({ id: f.id, at: partOf(f, 1), wide: 0.45 * f.size }))
      .filter((m) => this.arena.sees(eyes, m.at))
  }
  /** A controller, if there is one, with whatever it does to the buttons and the pause already done. */
  private padded() {
    let pads: readonly (Gamepad | null)[] = []
    try {
      pads = navigator.getGamepads?.() ?? []
    } catch {
      /* a page that may not see them */
    }
    const pad = this.pads.read(pads)
    if (!pad) return null
    if (pad.busy) this.by('pad')
    if (this.hold_ !== 'pad') return null
    if (this.paused || this.opened) {
      if (pad.pause || pad.yes) this.resume()
      return null
    }
    if (pad.pause) {
      if (this.mode === 'fight') this.halt(true)
      else this.opened = true
      return null
    }
    if (pad.view) this.seeFrom()
    const { testing } = this
    if (testing && pad.back) {
      testing.show(!testing.open)
      return null
    }
    if (testing?.open) {
      if (pad.step[0] || pad.step[1])
        this.focus = testing.step(this.chosen, [
          pad.step[0],
          pad.step[1] && !pad.step[0] ? pad.step[1] : 0,
        ])
      if (pad.yes && this.chosen) testing.press(this.chosen, false)
      if (pad.no) testing.show(false)
      return null
    }
    if (this.inBox) {
      if (this.mode === 'fight' && pad.card !== null) this.wants.pick = pad.card
      if (pad.step[0] || pad.step[1])
        this.focus = stepTo(this.boxes(), this.chosen, [
          pad.step[0],
          pad.step[1] && !pad.step[0] ? pad.step[1] : 0,
        ])
      if (pad.yes)
        this.wants.press =
          this.chosen ??
          (this.mode === 'setup' && this.page !== 'hall'
            ? 'start'
            : this.mode === 'result'
              ? 'again'
              : '')
      if (pad.no && this.mode === 'setup' && this.page !== 'setup')
        this.wants.press = this.page === 'lobby' ? 'out' : 'back'
    } else if (this.watching && pad.yes) this.another()
    return pad
  }
  /** The button that keys or a controller are on, if it is still there. */
  private get chosen() {
    return this.focus && this.boxes().some((b) => b.id === this.focus)
      ? this.focus
      : null
  }
  /** What the console's page has more or less of: open matches in the hall, and at a table the way to ask friends over. */
  private get rows() {
    return this.page === 'lobby' && this.mode === 'setup'
      ? this.host.friends?.()
        ? 1
        : 0
      : this.link.tables.length
  }
  /** Everything there is to press in the box, laid out as it is seen. */
  private boxes(): Button[] {
    if (this.testing?.open) return this.testing.boxes
    if (this.mode !== 'fight')
      return consoleButtons(
        this.mode === 'result' ? 'result' : this.page,
        this.rows,
      )
    return [
      ...(this.fighter?.offer ?? []).map((_, i) => ({
        id: 'card-' + i,
        x: i * 500,
        y: 0,
        w: 480,
        h: 400,
      })),
      { id: 'quit', x: 500, y: 450, w: 480, h: 100 },
    ]
  }
  /** In the headset: both hands, both sticks, and however far they really walked. */
  headset(
    head: Vector3,
    look: Vector3,
    hands: readonly WizHand[],
    pad: WizPad,
    turn: (radians: number) => void,
    seconds = 1 / 72,
  ) {
    const { input } = this
    this.immersive = true
    this.paused = this.opened = this.arranging = false
    this.focus = null
    this.hands = hands
    if (this.headWas && !this.tabled) {
      this.nudged[0] += head.x - this.headWas.x
      this.nudged[1] += head.z - this.headWas.z
      this.walked[0] += head.x - this.headWas.x
      this.walked[1] += head.z - this.headWas.z
    }
    this.yaw = Math.atan2(look.x, look.z)
    this.pitch = Math.asin(Math.max(-1, Math.min(1, look.y)))
    for (const side of ['left', 'right'] as const)
      if (!hands.some((h) => h.side === side && h.squeeze && !h.busy))
        this.gripped.delete(side)
    // Whichever hand pulled a trigger last is the one that shoots.
    for (const hand of hands) {
      const pulled = hand.trigger && !hand.busy
      if (
        pulled &&
        !this.triggers[hand.side] &&
        !(this.testing && this.labPull(this.testing, hand))
      ) {
        this.shooting = hand.side
        this.pulling = this.inBox
      }
      if (!pulled) this.spent.delete(hand.side)
      this.triggers[hand.side] = pulled
    }
    const { x, y } = pad.walk,
      push = Math.hypot(x, y),
      s = Math.sin(this.bearing),
      c = Math.cos(this.bearing)
    input.move = push < 0.18 ? [0, 0] : [s * -y + c * x, c * -y - s * x]
    input.fire =
      !this.inBox &&
      (['left', 'right'] as const).some(
        (side) => this.triggers[side] && !this.spent.has(side),
      )
    // A grip is a dash; over the shoulder it takes another weapon from the back, and down by the floor it sets something there. Each has its button too.
    let dash = false,
      plant = pad.deploy,
      swap = pad.swap
    for (const hand of hands)
      if (hand.squeeze && !hand.busy) {
        const place = this.tabled ? 'front' : this.reach(hand, head)
        if (place === 'back') swap = true
        else if (place === 'floor') plant = true
        else dash = true
      }
    input.jump = pad.jump
    input.dash = dash
    input.deploy = plant
    input.tongue = pad.tongue && !this.inBox
    if (swap && !this.swapped) this.wheel++
    this.swapped = swap
    // Turning is in steps, once for each push of the stick, unless its owner would rather have it smooth.
    const { turn: way } = this.options,
      tx = pad.turn.x,
      table = this.table_
    // The table is turned, and never whoever stands at it.
    if (this.tabled)
      turn = (radians) => {
        table.turn -= radians
      }
    this.point()
    this.turning = 0
    if (typeof way === 'number') {
      if (Math.abs(tx) > 0.6) {
        if (!this.turned) {
          this.turned = true
          turn((Math.sign(tx) * way * Math.PI) / 180)
        }
      } else if (Math.abs(tx) < 0.3) this.turned = false
    } else if (Math.abs(tx) > 0.2) {
      this.turning = (Math.abs(tx) - 0.2) / 0.8
      turn(
        Math.sign(tx) * this.turning * (way === 'slow' ? 1.3 : 2.6) * seconds,
      )
    }
  }

  /** Where a hand is on its owner. A grip that closed somewhere stays a grip there until it opens. */
  private reach(
    { side, at }: WizHand,
    head: Vector3,
  ): 'back' | 'floor' | 'front' {
    const known = this.gripped.get(side)
    if (known) return known
    const x = at.x - head.x,
      y = at.y - head.y,
      z = at.z - head.z,
      ahead = x * Math.sin(this.yaw) + z * Math.cos(this.yaw)
    const place =
      ahead < -0.03 && y > -0.28
        ? 'back'
        : y < -0.64 * (this.stature || BODY.eyes)
          ? 'floor'
          : 'front'
    this.gripped.set(side, place)
    return place
  }
  private readonly gripped = new Map<
    'left' | 'right',
    'back' | 'floor' | 'front'
  >()

  // --- A match -------------------------------------------------------------------
  /** Had enough: a match of one's own is over, and so is one this visitor opened; somebody else's goes on without them. */
  private enough() {
    if (this.testing) {
      this.outOfLab()
      return
    }
    if (!this.mirror) this.match.finish()
    else if (this.boss) this.link.say({ type: 'end' })
    else this.stepOut()
  }
  /** Whether the match among people is this visitor's to begin and end. */
  private get boss() {
    const { table } = this.link
    return !!table && table.host === table.you
  }
  private stepOut() {
    if (!this.link.say({ type: 'leave' })) this.apart()
  }
  /** A match among people begins, or this visitor comes to one under way, or is back in the one their line dropped out of. */
  private together(match: ConstructorParameters<typeof Mirror>[0]) {
    this.offLab()
    this.mirror = new Mirror(match)
    this.match = this.mirror.match
    this.fresh()
    this.mode = 'fight'
    this.me = match.me
    this.fallen = this.endedAt = -1
    this.paused = this.cut = false
    this.shouts.length = 0
    this.shoutUntil = 0
  }
  /** Not in any match among people any more. */
  private apart() {
    if (!this.mirror) {
      if (this.page === 'lobby') this.page = 'hall'
      return
    }
    this.shouts.length = 0
    this.shoutUntil = 0
    this.paused = false
    this.showroom()
    this.page = 'hall'
    if (this.inside) this.intoBox()
  }
  /** The first picture of a match, or the first after a gap: to wherever this visitor is in it. */
  private settle() {
    const f = this.fighter!,
      { state } = this.match
    if (f.alive) {
      if (!this.inBox) return
      this.fallen = -1
      this.intoArena()
      if (state.round === 1 && state.phase === 'count')
        this.say(
          'LAST ONE STANDING',
          state.target
            ? 'First to win ' + state.target + ' rounds'
            : 'Until somebody has had enough',
          '#c8ff3a',
          1.6,
        )
      this.grab()
    } else {
      if (!this.inBox) this.intoBox()
      if (!f.offer.length && state.phase !== 'over')
        this.say('NEXT ROUND IS YOURS', 'Watch who to avoid', '#c8ff3a', 2)
    }
  }
  /** To a match somebody was told about elsewhere: joined as soon as they stand here and the line is up. */
  seek(table: string) {
    this.sought = table
  }
  /** Straight to the matches among people. */
  toHall() {
    this.page = 'hall'
  }
  /** Whether those are what is on the console. */
  get amongPeople() {
    return (
      this.mode === 'setup' && (this.page === 'hall' || this.page === 'lobby')
    )
  }
  private get device() {
    return this.immersive ? ('headset' as const) : ('screen' as const)
  }
  private deviceAt = -9
  /** What the console does with the matches among people. */
  private online() {
    const { link } = this
    if (this.sought && link.state === 'on') {
      if (!link.table) {
        this.page = 'hall'
        link.say({
          type: 'join',
          table: this.sought,
          coat: this.setup.coat,
          device: this.device,
        })
      }
      this.sought = null
    }
    // A headset put on or taken off: a match may be open to only one kind.
    const seat = link.table?.people.find((p) => p.id === link.table!.you)
    if (
      seat &&
      link.state === 'on' &&
      seat.device !== this.device &&
      this.seconds - this.deviceAt > 1
    ) {
      this.deviceAt = this.seconds
      link.say({ type: 'device', device: this.device })
    }
    if (this.mode === 'setup') {
      if (link.table) this.page = 'lobby'
      else if (this.page === 'lobby') this.page = 'hall'
    }
    // The line is down: the picture stands still until this visitor is back in their body, or it is somebody else's for good.
    if (
      this.mirror &&
      this.mode === 'fight' &&
      (link.state !== 'on') !== this.cut
    ) {
      this.cut = !this.cut
      if (this.cut) {
        this.shouts.length = 0
        this.say(
          'LINE DROPPED',
          'A bot has your body. Calling back.',
          '#ffd23f',
          9999,
        )
        this.shoutUntil = 0
      } else this.shoutUntil = 0
    }
  }
  start() {
    const { setup } = this
    this.offLab()
    this.mirror = null
    this.keep(SETUP_KEY, setup)
    const names = [...NAMES].sort(() => Math.random() - 0.5)
    this.match = new Match({
      seed: (Math.random() * 2 ** 31) | 0,
      arena: 'undergloop',
      target: setup.target,
      countdown: 3.2,
      fighters: [
        { name: 'You', kind: 'human', coat: setup.coat },
        ...Array.from({ length: setup.bots }, (_, i) => ({
          name: names[i]!,
          kind: 'bot' as const,
          skill: setup.skill,
          coat: (setup.coat + 1 + i) % 8,
        })),
      ],
    })
    this.fresh()
    this.mode = 'fight'
    this.me = this.match.state.fighters[0]!.id
    this.fallen = this.endedAt = -1
    this.paused = false
    this.intoArena()
    this.say(
      'LAST ONE STANDING',
      setup.target
        ? 'First to win ' + setup.target + ' rounds'
        : this.immersive
          ? 'Until you have had enough'
          : this.hold === 'keys'
            ? 'Until you have had enough: ' +
              keyName(this.options.keys.end) +
              ' ends it'
            : 'Until you have had enough',
      '#c8ff3a',
      1.6,
    )
    this.grab()
  }
  /** For whoever turns the headset's world round when somebody is put somewhere else. */
  onTurn: ((yaw: number) => void) | null = null
  private intoArena() {
    this.inBox = false
    this.stature = 0
    this.fitting = false
    this.focus = null
    this.help.rest()
    if (this.immersive) this.host.stow?.()
    const f = this.fighter
    // At the table nobody is put anywhere: the arena is turned so that their mutant looks away from them, as they do.
    const table =
      this.immersive && viewIn('casual', this.options.view) === 'third'
    if (table) {
      this.table_.rest()
      this.table_.turn = -(f?.yaw ?? 0)
    } else if (f) {
      this.yaw = f.yaw
      this.pitch = 0
      this.onTurn?.(f.yaw)
    }
    if (!table) this.headWas = null
    this.nudged = [0, 0]
    this.stepped = [0, 0]
    this.veiled.close = 1
    this.veiled.want = 0
    this.wants = { pick: null, press: null }
    this.once = { jump: false, dash: false, deploy: false, tongue: false }
  }
  /** On the page, whoever is out and has chosen follows the rest of the round from over somebody's shoulder. In a headset that would turn stomachs: they watch through the glass. */
  private watch() {
    this.inBox = false
    this.pitch = -0.85
    this.wheel = 0
    this.followed = null
    this.veiled.close = 1
    this.veiled.want = 0
    this.wants = { pick: null, press: null }
  }
  /** Whoever is on the picture; the next one along when they go down, or when somebody clicks. */
  private get star(): Fighter | undefined {
    const up = this.match.state.fighters.filter((f) => f.alive),
      at = up.find((f) => f.id === this.watched) ?? up[0]
    if (at && at.id !== this.watched) {
      this.watched = at.id
      this.followed = null
    }
    return at
  }
  private another() {
    const up = this.match.state.fighters.filter((f) => f.alive)
    this.watched =
      up[(up.findIndex((f) => f.id === this.watched) + 1) % up.length]?.id ?? -1
    this.followed = null
    this.veiled.close = 0.6
  }
  /** On the page, out of the round and not at the buttons. */
  private get watching() {
    return this.out && !this.inBox && this.fallen < 0
  }
  private followed: Vec3 | null = null
  private get out() {
    const f = this.fighter
    return this.mode === 'fight' && !!f && !f.alive
  }
  private intoBox() {
    this.inBox = true
    this.stature = 0
    this.fitting = false
    this.focus = null
    if (!this.tabled) {
      this.yaw = 0
      this.pitch = -0.04
      this.onTurn?.(0)
      this.headWas = null
    }
    this.nudged = [0, 0]
    this.veiled.close = 1
    this.veiled.want = 0
    this.pulling = false
    this.boxedAt = this.seconds
    this.pointed = null
    this.cards.key = this.console.key = ''
    this.wants = { pick: null, press: null }
    this.mouse.fire = false
    this.input.fire = false
    if (this.locked && this.mode !== 'fight') {
      this.leaving = true
      document.exitPointerLock?.()
    }
  }
  /** Somebody came in from Cube World, or went. */
  private arrived() {
    this.root.setEnabled(true)
    this.stand.setEnabled(true)
    this.link.want(true)
    this.link.again()
    if (this.mode !== 'setup') this.showroom()
    this.eyes.set(
      this.home.x + this.spot[0],
      this.home.y + this.spot[1] + BODY.eyes,
      this.home.z + this.spot[2],
    )
    this.intoBox()
  }
  private left() {
    if (this.lens) this.lens.camera.fov = this.lens.fov
    this.lens = null
    this.layTable(false)
    this.root.setEnabled(false)
    this.stand.setEnabled(false)
    this.hideOwn()
    this.audio.quiet()
    this.keys.clear()
    this.hands = []
    this.paused = this.opened = this.arranging = false
    this.heard.clear()
    if (this.locked) {
      this.leaving = true
      document.exitPointerLock?.()
    }
    this.present()
    this.link.want(false)
    this.page = 'setup'
    this.sought = null
    if (this.mode !== 'setup') this.showroom()
    this.tell(true)
  }
  private hideOwn() {
    this.arm.node.setEnabled(false)
    this.arm.figure.show(false)
    this.veil.setEnabled(false)
    this.wrist.setEnabled(false)
    for (const b of [this.score, this.self, this.shout, this.tip, this.map])
      b.mesh.setEnabled(false)
  }
  private say(text: string, line: string, color: string, seconds: number) {
    this.shouts.push({ text, line, color, seconds })
    if (seconds > 100) this.shouts.splice(0, this.shouts.length - 1)
  }

  /** Every frame. `camera` is the eyes; in a headset their height over the floor is `tall`. */
  update(
    inside: boolean,
    camera: Camera | null,
    deltaMs: number,
    immersive: boolean,
    tall = 1.65,
  ) {
    // The first pieces are made while somebody is still at the door.
    if (this.work && !this.built) {
      const until = performance.now() + (inside ? 14 : 3)
      do {
        if (this.work.next().done) break
      } while (performance.now() < until)
    }
    if (inside !== this.inside) {
      this.inside = inside
      if (inside) this.arrived()
      else this.left()
    }
    this.present()
    if (!inside || !camera || !this.built) return
    const seconds = Math.min(deltaMs, 100) / 1000
    this.seconds += seconds
    this.immersive = immersive
    this.keepUp(deltaMs)
    this.fx.plenty = this.softMotion ? 0.4 : this.fewer ? 0.55 : 1
    this.fx.slimeAt(
      slimeStrength(this.options.slime, this.softMotion || this.immersive),
    )
    this.online()
    if (this.toLab) this.mix()
    this.answer()
    if (this.gone) {
      this.gone = false
      return
    }
    if (this.mirror) {
      if (!this.cut) this.follow(this.mirror, Math.min(deltaMs, 1000) / 1000)
    } else this.run(seconds)
    if (this.mode === 'fight') {
      if (
        this.fallen >= 0 &&
        this.seconds - this.fallen > 0.55 &&
        this.endedAt < 0 &&
        !this.testing
      ) {
        this.fallen = -1
        this.intoBox()
      }
      if (
        this.inBox &&
        !this.immersive &&
        this.out &&
        !this.fighter!.offer.length &&
        this.endedAt < 0 &&
        this.match.state.phase === 'live'
      )
        this.watch()
      if (this.endedAt >= 0 && this.seconds - this.endedAt > 2.1) {
        this.mode = 'result'
        this.pace = 1
        this.shouts.length = 0
        this.shoutUntil = 0
        this.intoBox()
      }
    }
    this.placeEyes(camera, tall, seconds)
    this.draw(camera, seconds)
    this.tell()
  }
  /** A headset that has missed its 72 frames a second for three seconds draws half the sparks from then on, and after three more plainer walls. */
  private fewer = false
  private late = 0
  private keepUp(deltaMs: number) {
    if (!this.immersive || deltaMs > 200) return
    this.late = Math.max(
      0,
      this.late + (deltaMs > 15.3 ? deltaMs : -deltaMs * 0.5),
    )
    if (this.late > 3000 && !this.fewer) {
      this.fewer = true
      this.late = 0
      this.canvas.dataset.wizbattleSparks = 'fewer'
    }
    if (this.late > 3000) {
      this.solid.setFloat('fine', 0)
      this.canvas.dataset.wizbattleWalls = 'plain'
      this.late = Number.NEGATIVE_INFINITY
    }
  }
  /** What was pointed at and pressed in the box. */
  private answer() {
    const { press } = this.wants
    this.wants.press = null
    // Whoever was still shooting when they fell has not chosen anything yet.
    if (
      !this.inBox ||
      press === null ||
      (this.mode === 'fight' && this.seconds - this.boxedAt < 0.5)
    )
      return
    if (press === 'fit') {
      this.audio.jar()
      if (this.immersive) {
        this.fitting = true
        this.console.key = ''
      } else this.opened = true
      return
    }
    if (this.fitting) {
      this.fitted(press)
      return
    }
    if (this.mode === 'fight') {
      if (press === 'quit') this.enough()
      else if (press.startsWith('card-'))
        this.wants.pick = Number(press.slice(5))
      return
    }
    const [kind, value] = press.split('-'),
      { setup, link } = this
    if (kind === 'view') {
      this.seeFrom(value === 'third' ? 'third' : 'first')
      return
    }
    if (press) this.audio.jar()
    if (this.mode === 'setup' && this.page !== 'setup') {
      this.arrange(press, kind!, value)
      return
    }
    if (this.mode === 'result' && link.table) {
      if (press === 'again') {
        if (this.boss) link.say({ type: 'start' })
      } else if (press === 'setup') {
        this.showroom()
        this.page = 'lobby'
        this.console.key = ''
      } else if (press === 'leave') {
        this.gone = true
        this.host.leave()
      }
      return
    }
    if (kind === 'target') setup.target = Number(value) as Setup['target']
    else if (kind === 'bots') setup.bots = Number(value)
    else if (kind === 'skill') setup.skill = value as Setup['skill']
    else if (kind === 'coat') setup.coat = Number(value)
    else if (press === 'people') {
      this.page = 'hall'
      if (link.state === 'on') {
        const { target, bots, skill, coat } = setup
        link.say({
          type: 'open',
          setup: { ...this.table, target, bots, skill },
          coat,
          device: this.device,
        })
      } else link.again()
    } else if (press === 'lab') this.toLab = true
    else if (press === 'start' || press === 'again') {
      this.start()
      return
    } else if (press === 'setup') {
      this.showroom()
      this.console.key = ''
    } else if (press === 'leave') {
      this.gone = true
      this.host.leave()
      return
    }
  }
  /** A button on the page of comfort. */
  private fitted(press: string) {
    const [kind, n] = press.split('-'),
      i = Number(n),
      o = this.options
    if (press) this.audio.jar()
    if (press === 'done') this.fitting = false
    else if (kind === 'sight') this.like({ ...o, view: SIGHTS[i] ?? o.view })
    else if (kind === 'turn') this.like({ ...o, turn: TURNS[i] ?? o.turn })
    else if (kind === 'edges') this.like({ ...o, edges: EDGES[i] ?? o.edges })
    else if (kind === 'leaps') this.like({ ...o, leaps: LEAPS[i] ?? o.leaps })
    else if (kind === 'calm') this.like({ ...o, calm: i === 1 })
    else if (kind === 'seated') {
      this.like({ ...o, seated: i === 1 })
      this.stature = 0
    } else if (kind === 'wrist')
      this.like({ ...o, wrist: i === 1 ? 'large' : 'regular' })
  }
  /** A button on the pages about matches among people. */
  private arrange(press: string, kind: string, value: string | undefined) {
    const { link, setup } = this,
      { coat } = setup
    if (press === 'leave') {
      this.gone = true
      this.host.leave()
    } else if (press === 'back') this.page = 'setup'
    else if (press === 'open')
      link.say({ type: 'open', setup: this.table, coat, device: this.device })
    else if (kind === 'table') {
      const card = link.tables[Number(value)]
      if (card)
        link.say({ type: 'join', table: card.id, coat, device: this.device })
    } else if (press === 'out') this.stepOut()
    else if (press === 'invite') this.host.invite?.()
    else if (press === 'start') {
      if (this.boss) link.say({ type: 'start' })
    } else if (kind === 'coat') {
      setup.coat = Number(value)
      link.say({ type: 'coat', coat: setup.coat })
      this.keep(SETUP_KEY, setup)
    } else if (this.boss && link.table) {
      const wish =
        kind === 'skill'
          ? { skill: value as TableSetup['skill'] }
          : kind === 'open'
            ? { open: value as TableSetup['open'] }
            : kind === 'target' || kind === 'bots' || kind === 'patience'
              ? { [kind]: Number(value) }
              : {}
      this.table = { ...link.table.setup, ...wish }
      link.say({ type: 'set', setup: this.table })
      this.keep(TABLE_KEY, this.table)
    }
  }
  private keep(key: string, value: unknown) {
    try {
      localStorage.setItem(key, JSON.stringify(value))
    } catch {
      /* kept for the visit */
    }
  }
  private run(seconds: number) {
    if (this.paused) return
    // Slow for the last blow of a round; quick once nobody at the buttons has anything left to do in it.
    const { match } = this,
      idle =
        !this.testing &&
        this.out &&
        this.fallen < 0 &&
        !this.fighter!.offer.length &&
        match.state.phase === 'live',
      slow =
        this.endedAt >= 0
          ? 0.3
          : this.seconds - this.wonAt < 0.6
            ? 0.35
            : idle
              ? 2.5
              : 1
    this.pace += (slow - this.pace) * Math.min(1, seconds * 6)
    // The match on the other side of a finished one's glass stands still.
    if (match.state.phase === 'over' && this.mode !== 'fight') return
    this.owed = Math.min(this.owed + seconds * this.pace, DT * (idle ? 18 : 7))
    while (this.owed >= DT) {
      this.owed -= DT
      for (const f of match.state.fighters) {
        const was = this.before.get(f.id)
        if (was) {
          was.at[0] = f.at[0]
          was.at[1] = f.at[1]
          was.at[2] = f.at[2]
          was.yaw = f.yaw
          was.size = f.size
        } else
          this.before.set(f.id, { at: [...f.at], yaw: f.yaw, size: f.size })
      }
      const inputs = new Map<number, Input>()
      if (this.me >= 0) inputs.set(this.me, this.ask())
      if (this.testing) {
        const events = this.testing.rules.step(inputs.get(this.me)!)
        for (const event of events) this.happened(event)
        this.testing.heard(events)
        if (this.match !== match) return
        continue
      }
      for (const event of match.step(inputs)) this.happened(event)
    }
  }
  /** A match that runs on the room service: what happened there, and what this visitor does in it. */
  private follow(mirror: Mirror, seconds: number) {
    this.pace = 1
    this.owed = 0
    for (const event of mirror.advance(seconds, () => this.ask()))
      this.happened(event)
    const steps = mirror.steps(),
      { fighter } = this
    if (steps) this.link.say(steps)
    if (this.wants.pick !== null) {
      if (fighter?.offer.length)
        this.link.say({
          type: 'pick',
          round: this.match.state.round,
          choice: this.wants.pick,
        })
      this.wants.pick = null
    }
    if (mirror.fresh && fighter) {
      mirror.fresh = false
      this.settle()
    }
    // Where everybody is has been worked out for this very moment already.
    for (const f of this.match.state.fighters)
      this.before.set(f.id, { at: [...f.at], yaw: f.yaw, size: f.size })
  }
  /** From there to that, unless that is too close to say. */
  private towards(from: Vec3, to: Vec3, other: Vec3): Vec3 {
    const x = to[0] - from[0],
      y = to[1] - from[1],
      z = to[2] - from[2],
      far = Math.hypot(x, y, z)
    return far > 1.2 ? [x / far, y / far, z / far] : other
  }
  /** The visitor's own input for one step. */
  private ask(): Input {
    const { input, fighter } = this
    if (!fighter) return input
    if (this.mirror && this.paused) return still(this.yaw)
    if (!this.mirror) {
      input.pick = this.wants.pick
      if (input.pick !== null) this.wants.pick = null
    }
    if (this.wheel && fighter.alive) {
      const all = this.weapons(),
        at = all.indexOf(fighter.weapon)
      if (all.length > 1)
        input.weapon =
          all[(at + (this.wheel > 0 ? 1 : all.length - 1)) % all.length]!
      this.wheel = 0
    }
    input.yaw = this.yaw
    input.pitch = this.pitch
    const tall = BODY.eyes * fighter.size,
      eyes: Vec3 = [fighter.at[0], fighter.at[1] + tall, fighter.at[2]],
      hand = this.immersive
        ? this.hands.find((h) => h.side === this.shooting)
        : undefined
    let { yaw, pitch } = this
    if (this.tabled) {
      const { aimed } = this,
        goal = aimed ? aimAt(aimed) : null,
        dx = goal ? goal[0] - eyes[0] : 0,
        dz = goal ? goal[2] - eyes[2] : 0,
        flat = Math.hypot(dx, dz)
      if (goal && flat > 0.5)
        this.facing = [
          Math.atan2(dx, dz),
          Math.max(
            -1.2,
            Math.min(1.2, Math.atan2(goal[1] - eyes[1] + 0.2, flat)),
          ),
        ]
      ;[yaw, pitch] = this.facing
      input.yaw = yaw
      input.pitch = pitch
    }
    let way = wayOf(yaw, pitch),
      muzzle: Vec3
    if (hand && !this.tabled) {
      way = [hand.point.x, hand.point.y, hand.point.z]
      // While the picture stays behind, the hand is as far from the body as it is from there, and points at the same thing.
      const base = this.steady.holds ? this.stands : fighter.at,
        held: Vec3 = [
          hand.at.x - this.home.x,
          hand.at.y - this.home.y,
          hand.at.z - this.home.z,
        ]
      muzzle = [
        held[0] - base[0] + way[0] * 0.4,
        held[1] - base[1] + way[1] * 0.4,
        held[2] - base[2] + way[2] * 0.4,
      ]
      if (this.steady.holds)
        way = this.towards(
          [
            fighter.at[0] + muzzle[0],
            fighter.at[1] + muzzle[1],
            fighter.at[2] + muzzle[2],
          ],
          this.arena.trace(held, way, 60).at,
          way,
        )
    } else {
      // The gun is beside the eyes, and shoots at what they look at.
      // In third person it is what the mark over their head lies on, seen from where the picture is.
      const goal = this.behind
          ? { at: aimFrom(this.arena, eyes, this.behind, this.targets(eyes)) }
          : this.tabled && this.aimed
            ? { at: aimAt(this.aimed) }
            : this.arena.trace(this.steady.holds ? this.eyeIn : eyes, way, 60),
        s = Math.sin(yaw),
        c = Math.cos(yaw)
      muzzle = [
        way[0] * 0.55 + c * 0.24,
        Math.max(0.2, tall - 0.2) + way[1] * 0.55,
        way[2] * 0.55 - s * 0.24,
      ]
      way = this.towards(
        [
          fighter.at[0] + muzzle[0],
          fighter.at[1] + muzzle[1],
          fighter.at[2] + muzzle[2],
        ],
        goal.at,
        way,
      )
    }
    input.aim = way
    input.muzzle = muzzle
    // The button with nothing behind it says so, rather than nothing at all.
    if (
      input.deploy &&
      !this.planting &&
      !this.match.plants(fighter) &&
      this.match.state.phase === 'live' &&
      this.seconds - this.asked > 6
    ) {
      this.asked = this.seconds
      this.say(
        'NOTHING TO PLANT YET',
        'Grow a turret, a cube, a trap or mines first',
        '#b4f02c',
        1.3,
      )
    }
    this.planting = input.deploy
    const walk = (i: 0 | 1) => {
      const n = Math.max(-0.1, Math.min(0.1, this.nudged[i]))
      this.nudged[i] -= n
      return n
    }
    input.nudge = this.stepped = [walk(0), walk(1)]
    const sent = { ...input }
    this.once = { jump: false, dash: false, deploy: false, tongue: false }
    input.weapon = null
    return sent
  }

  // --- The Laboratory ---------------------------------------------------------------
  private get testing() {
    return this.lab?.on ? this.lab : null
  }
  private readonly mutate =
    typeof document === 'undefined'
      ? null
      : make('button', 'wiz-touch__rack', 'Mutate')
  /** Triggers that pressed something and have not been let go of since: they do not shoot. */
  private readonly spent = new Set<'left' | 'right'>()
  /** Straight to it, for whoever came in by its own door. */
  intoLab() {
    this.toLab = true
  }
  /** The room is built the first time anybody wants in, a little every frame, behind closed eyes. */
  private mix() {
    this.veiled = { close: 1, want: 1, tone: LIME }
    if (!this.room) {
      this.mixing ??= this.mixRoom()
      const until = performance.now() + 12
      do {
        if (this.mixing.next().done) break
      } while (performance.now() < until)
      if (!this.room) return
    }
    this.toLab = false
    this.mixing = null
    this.lab ??= new WizLab(this.scene, this.stand, {
      board: (name, size, wide, front) =>
        new Board(this.scene, name, size, wide, front),
      figure: (name) => new Figure(this.scene, this.stand, this.home, name),
      arena: this.root,
      rack: (open) => this.racked(open),
      say: (text, line, color, seconds) => {
        this.shouts.length = 0
        this.shoutUntil = 0
        this.say(text, line, color, seconds)
      },
      click: (good) => {
        if (good) this.audio.jar()
        else this.audio.guard(null)
      },
      leave: () => this.outOfLab(),
      add: (node) => this.stage?.add(node),
    })
    this.mirror = null
    for (const m of this.still) m.setEnabled(false)
    for (const m of this.room.still) m.setEnabled(true)
    const under = { arena: this.arena, lamps: this.lamps }
    this.arena = this.room.arena
    this.lamps = this.room.lamps
    this.under = under
    this.lab.enter(this.setup.coat)
    this.match = this.lab.rules.match
    this.fresh()
    this.mode = 'fight'
    this.me = this.lab.rules.me.id
    this.fallen = this.endedAt = -1
    this.paused = this.opened = false
    this.shouts.length = 0
    this.shoutUntil = 0
    this.intoArena()
    this.present()
  }
  /** The maze and its lamps, while the Laboratory is in their place. */
  private under: { arena: Arena; lamps: Lamp[] } | null = null
  private *mixRoom(): Generator<void> {
    const arena = arenaOf('laboratory'),
      cast = castArena(arena)
    let made = cast.next()
    while (!made.done) {
      yield
      made = cast.next()
    }
    const still = [
      castMesh(this.scene, 'lab', made.value.maze, this.solid, this.root),
    ]
    still[0]!.setEnabled(false)
    yield
    still.push(
      castMesh(this.scene, 'lab-box', made.value.box, this.solid, this.stand),
    )
    still[1]!.setEnabled(false)
    this.room = { arena, lamps: made.value.lamps, still }
  }
  /** Out of it, whatever comes next: the maze is back. */
  private offLab() {
    this.toLab = false
    if (!this.testing || !this.under) return
    this.lab!.exit()
    for (const m of this.room!.still) m.setEnabled(false)
    for (const m of this.still) m.setEnabled(true)
    this.arena = this.under.arena
    this.lamps = this.under.lamps
    this.under = null
    this.spent.clear()
    this.focus = null
  }
  private outOfLab() {
    this.showroom()
    this.shouts.length = 0
    this.shoutUntil = 0
    this.paused = false
    this.page = 'setup'
    this.intoBox()
    this.present()
  }
  /** The rack goes up or away. On the page it wants a mouse; without it the mouse is for aiming again. */
  private racked(open: boolean) {
    this.focus = null
    this.mouse.fire = this.mouse.plant = this.mouse.tongue = false
    this.keys.clear()
    this.touch?.drop()
    if (this.immersive) return
    if (open) {
      this.pitch = 0
      if (this.locked) {
        this.leaving = true
        document.exitPointerLock?.()
      }
    } else {
      this.canvas.focus({ preventScroll: true })
      this.grab()
    }
    this.present()
  }
  /** Keys that only mean something in here. True if this was one of them. */
  private labKey(
    lab: WizLab,
    code: string,
    action: Action | null,
    arrow: [number, number] | undefined,
  ) {
    if (code === 'Tab' || (code === 'KeyB' && !action)) {
      lab.show(!lab.open)
      return true
    }
    if (code === 'KeyT' && !action) {
      lab.straight()
      return true
    }
    if (!lab.open) return false
    if (arrow) this.focus = lab.step(this.chosen, arrow)
    else if (code === 'Enter' && this.chosen) lab.press(this.chosen, false)
    else if (code === 'Backspace') lab.press('undo', false)
    else if (action === 'end') this.outOfLab()
    return true
  }
  /** A trigger pulled in here: at the rack, or at the wrist that calls it. True if it was for either. */
  private labPull(lab: WizLab, hand: WizHand) {
    const { home } = this,
      from: Vec3 = [hand.at.x - home.x, hand.at.y - home.y, hand.at.z - home.z],
      way: Vec3 = [hand.point.x, hand.point.y, hand.point.z],
      hit = lab.aim(from, way)
    if (hit) {
      this.shooting = hand.side
      if (hit.id) lab.press(hit.id, true)
    } else if (this.atWrist(hand)) lab.show(!lab.open)
    else return false
    this.spent.add(hand.side)
    this.host.haptic(hand.side, 0.3)
    return true
  }
  /** Whether a hand points at the display on the other one, from close by. */
  private atWrist(hand: WizHand) {
    const { position } = this.wrist,
      x = position.x - hand.at.x,
      y = position.y - hand.at.y,
      z = position.z - hand.at.z,
      along = x * hand.point.x + y * hand.point.y + z * hand.point.z
    return (
      this.wrist.isEnabled() &&
      hand !== this.hands.find((h) => h.side !== this.shooting) &&
      along > -0.05 &&
      along < 0.9 &&
      Math.hypot(
        x - hand.point.x * along,
        y - hand.point.y * along,
        z - hand.point.z * along,
      ) < 0.12
    )
  }
  private readonly words = (what: 'jump' | 'rack' | 'reset') => {
    const { hold } = this
    if (what === 'jump') return this.pressing('jump').toLowerCase()
    if (what === 'rack')
      return {
        keys: 'TAB',
        pad: 'the BACK button',
        touch: 'Mutate',
        headset: 'point at your wrist and pull',
      }[hold]
    return hold === 'keys' && !actionOf(this.options, 'KeyT')
      ? 'press T'
      : 'PUT ROOM STRAIGHT on the rack, ' +
          (hold === 'keys'
            ? 'under TAB'
            : hold === 'pad'
              ? 'under BACK'
              : hold === 'touch'
                ? 'under Mutate'
                : 'called at your wrist')
  }
  /** What the strip at the top says in here. */
  private meter(): Status['lab'] {
    const { testing } = this
    if (!testing) return null
    const { rules } = testing,
      rack = this.words('rack')
    return {
      rate: Math.round(rules.rate),
      best: Math.round(rules.best),
      line:
        testing.told(this.words) ??
        (this.hold === 'headset'
          ? 'Mutations: ' + rack
          : rack +
            ' for mutations' +
            (this.hold === 'keys' ? ', T puts the room straight' : '')),
    }
  }
  private drawLab(lab: WizLab, camera: Camera, eye: Vector3, seconds: number) {
    const { fighter, home } = this,
      line = this.pointing(eye),
      high = fighter
        ? fighter.at[1] +
          (this.immersive && this.softMotion
            ? 0
            : BODY.eyes * (fighter.size - 1))
        : 0
    lab.marks(this.fx, this.bearing, this.seconds)
    lab.draw(
      {
        eye: [eye.x - home.x, eye.y - home.y, eye.z - home.z],
        free: this.beside,
        yaw: this.yaw,
        base: this.tabled ? 0 : high,
        fov: camera.fov,
        aspect: this.scene.getEngine().getAspectRatio(camera),
        immersive: this.immersive,
        seconds,
        now: this.seconds,
        words: this.words,
      },
      line,
      this.chosen,
      (figure, gait, rim) =>
        (figure as Figure).paint(
          this.seconds,
          eye,
          gait,
          0,
          7,
          [0, 0, 0, 0],
          rim,
          this.fx,
        ),
    )
    // Beside the rack is a press for the room, and that is the way back into it.
    if (this.pulling) {
      this.pulling = false
      if (lab.open && !this.immersive) {
        if (lab.pointed) lab.press(lab.pointed, false)
        else if (!lab.aim(line.from, line.way)) lab.show(false)
      }
    }
  }

  // --- What happened ---------------------------------------------------------------
  private toneOf(by: number, kind: string, fire = false): Rgb {
    if (fire) return EMBER
    if (kind === 'rail' || kind === 'bud') return CYAN
    if (kind === 'boomer') return [1, 0.96, 0.82]
    if (kind === 'needle') return PINK
    const f = this.match.fighter(by)
    return f ? rgb(coatOf(f.coat).skin) : LIME
  }
  private name(id: number | null) {
    return id === null
      ? 'the drain'
      : id === this.me
        ? 'You'
        : (this.match.fighter(id)?.name ?? 'Somebody')
  }
  private happened(e: WizEvent) {
    const { fx, audio, me } = this
    switch (e.type) {
      case 'shot': {
        const tone = this.toneOf(e.by, e.kind, e.fire),
          mine = e.by === me
        if (e.kind === 'meteor') {
          audio.shot(e.at, 'meteor', true)
          break
        }
        const heavy =
          e.kind === 'bowl' || e.kind === 'glob' || e.kind === 'rail'
        if (mine && e.kind !== 'spore' && e.kind !== 'bud') {
          this.kick = heavy ? 1.6 : 1
          if (this.immersive)
            this.host.haptic(this.shooting, heavy ? 0.8 : 0.35)
        }
        fx.flash(e.at, [tone[0] * 1.5, tone[1] * 1.5, tone[2] * 1.5], 5, 0.12)
        if (!mine || e.kind === 'spore') fx.glow(e.at, tone, 0.5, 0.09)
        audio.shot(mine ? null : e.at, e.kind, e.fire)
        if (!mine && e.kind !== 'spore' && e.kind !== 'bud' && this.fighter) {
          const way = this.arena.apart(this.fighter.at, e.at)
          if (Math.hypot(way[0], way[2]) < 24)
            this.heard.set(e.by, this.seconds + 1.1)
        }
        if (e.kind === 'rail') fx.ring(e.at, CYAN, 0.7, 0.2, e.way)
        break
      }
      case 'bounce': {
        const tone = e.fire ? EMBER : BALLS[(e.by + e.bounced) % BALLS.length]!
        // Every bounce is worse than the last, and leaves its colour on the wall.
        const wide = Math.min(1.8, 0.45 + e.size * 1.3 + e.bounced * 0.07)
        fx.ring(e.at, tone, wide, 0.24, e.normal)
        fx.spray(
          'streak',
          e.at,
          3 + Math.min(6, e.bounced),
          tone,
          6 + e.bounced * 0.6,
          0.03 + e.size * 0.03,
          0.26,
          e.normal,
          { long: 0.05 },
        )
        if (e.size > 0.24 || e.bounced > 1) {
          fx.flash(e.at, tone, 3 + e.size * 4, 0.14)
          const back = e.size * 0.36
          fx.splat(
            [
              e.at[0] - e.normal[0] * back,
              e.at[1] - e.normal[1] * back,
              e.at[2] - e.normal[2] * back,
            ],
            e.normal,
            0.16 + e.size * 0.75,
            tone,
          )
        }
        if (e.kind === 'bowl') {
          fx.puff(e.at, [0.7, 0.66, 0.8], 0.4, 0.4)
          if (e.bounced % 3 === 1)
            fx.word('BOING!', [e.at[0], e.at[1] + 0.9, e.at[2]], 0.5)
        }
        audio.bounce(e.at, e.bounced, e.size)
        break
      }
      case 'splat': {
        const tone = this.toneOf(e.by, e.kind)
        fx.splat(e.at, e.normal, 0.28 + Math.min(1.1, e.size * 1.3), tone)
        fx.spray(
          'goo',
          e.at,
          4 + e.size * 8,
          tone,
          4.5 + e.size * 2,
          0.05 + e.size * 0.06,
          0.5,
          e.normal,
        )
        if (e.size > 0.5) fx.ring(e.at, tone, e.size * 2, 0.25, e.normal)
        audio.splat(e.at)
        break
      }
      case 'boom': {
        const floor: Vec3 = [
          e.at[0],
          this.arena.floor(e.at[0], e.at[2], 0.1, e.at[1]) + 0.01,
          e.at[2],
        ]
        if (e.cause === 'pop' && e.size < 2) {
          fx.ring(e.at, GOLD, e.size, 0.16, null)
          fx.spray('star', e.at, 3, this.toneOf(e.by, 'gel'), 5, 0.1, 0.25)
          fx.flash(e.at, GOLD, 4, 0.12)
          audio.burst(e.at)
          break
        }
        if (e.cause === 'flop') {
          const tone = this.toneOf(e.by, 'gel')
          fx.ring(floor, tone, e.size * 1.3, 0.3, [0, 1, 0], 0.35)
          fx.spray(
            'goo',
            [floor[0], floor[1] + 0.2, floor[2]],
            14,
            tone,
            6 + e.size,
            0.12,
            0.8,
            [0, 0.7, 0],
          )
          for (let i = 0; i < (fx.slime === 1 ? 3 : 0); i++) {
            const t = i * 0.9
            fx.puff(
              [
                floor[0] + Math.sin(t) * e.size * 0.5,
                floor[1] + 0.2,
                floor[2] + Math.cos(t) * e.size * 0.5,
              ],
              [0.62, 0.58, 0.7],
              0.35 + e.size * 0.08,
              0.5,
              [Math.sin(t) * 3, 0.6, Math.cos(t) * 3],
            )
          }
          fx.splat(floor, [0, 1, 0], e.size * 0.55, tone)
          if (e.size > 3.4)
            fx.word('STOMP!', [e.at[0], e.at[1] + 1.4, e.at[2]], 1)
          audio.tread(e.at)
          if (e.by === me && this.immersive)
            for (const side of ['left', 'right'] as const)
              this.host.haptic(side, 0.8)
          break
        }
        if (e.cause === 'burrow') {
          fx.ring(floor, EARTH, e.size * 1.5, 0.35, [0, 1, 0])
          fx.flash(e.at, GOLD, 5, 0.2)
          audio.tread(e.at)
          audio.boom(e.at, e.size * 0.6)
          break
        }
        const hot = e.of
            ? e.of === 'fire'
            : !['shot', 'mine', 'cube', 'leap', 'echo'].includes(e.cause),
          tone = e.of
            ? LOADS[e.of]
            : e.cause === 'mine'
              ? LIME
              : e.cause === 'echo'
                ? VIOLET
                : e.cause === 'cube' || e.cause === 'leap'
                  ? this.toneOf(e.by, 'gel')
                  : e.cause === 'pop'
                    ? PINK
                    : e.cause === 'hole'
                      ? CYAN
                      : EMBER
        fx.boom(e.at, e.size, tone, hot)
        audio.boom(e.at, e.size)
        const word: Word | null =
          e.cause === 'mine' || e.cause === 'cube'
            ? 'SPLORCH!'
            : e.cause === 'pop' || e.cause === 'hole'
              ? 'KA-BLAM!'
              : e.cause === 'meteor'
                ? 'FWOOSH!'
                : e.cause === 'echo'
                  ? 'POP!'
                  : null
        if (e.cause === 'cube') {
          fx.lumps(e.at, tone, [1, 1, 1], 1.5)
          fx.spray('goo', e.at, 26, tone, 11, 0.2, 1, [0, 0.4, 0])
        }
        if (word)
          fx.word(
            word,
            [e.at[0], e.at[1] + 0.9, e.at[2]],
            e.cause === 'meteor' ? 0.7 : 0.9,
          )
        if (e.size > 1.4)
          fx.splat(
            floor,
            [0, 1, 0],
            e.size * 0.7,
            word ? tone : [0.16, 0.1, 0.16],
          )
        break
      }
      case 'hit': {
        const f = this.match.fighter(e.who)!,
          tone = rgb(coatOf(f.coat).skin),
          figure = this.figures.get(e.who)
        if (figure) figure.hurt = 1
        if (
          e.cause !== 'fire' &&
          e.cause !== 'jet' &&
          e.cause !== 'flood' &&
          e.cause !== 'acid' &&
          e.cause !== 'gas'
        ) {
          if (e.cause !== 'chain') fx.smack(e.at, tone, e.amount)
          if (e.amount > 30 && e.cause !== 'trap' && e.cause !== 'cube')
            fx.word(
              e.amount > 90 ? 'STRIKE!' : e.amount > 55 ? 'SPLORCH!' : 'GLOOP!',
              [e.at[0], e.at[1] + 0.6, e.at[2]],
              Math.min(0.95, 0.45 + e.amount * 0.004),
            )
        }
        if (e.by === me && e.who !== me) {
          this.hits++
          this.marked = { until: this.seconds + 0.12, fell: false }
          audio.hit(true, e.amount)
        }
        if (e.who === me) {
          this.veiled.close = Math.max(
            this.veiled.close,
            Math.min(0.5, 0.16 + e.amount * 0.008),
          )
          this.veiled.tone =
            e.cause === 'fire' || e.cause === 'jet'
              ? EMBER
              : e.cause === 'flood' || e.cause === 'acid' || e.cause === 'gas'
                ? LIME
                : RED
          if (e.cause !== 'fire' && e.cause !== 'jet')
            audio.hit(false, e.amount)
          if (this.immersive)
            for (const side of ['left', 'right'] as const)
              this.host.haptic(side, 0.7)
        }
        break
      }
      case 'clang':
        fx.spray('streak', e.at, 4, GOLD, 9, 0.03, 0.22, null, { long: 0.06 })
        audio.clang(e.at)
        break
      case 'plates':
        fx.spray('streak', e.at, 5, [0.8, 0.85, 1], 7, 0.03, 0.25, null, {
          long: 0.05,
        })
        break
      case 'knock':
        fx.ring(e.at, RED, 1.7, 0.22, e.way)
        fx.spray('streak', e.at, 9, WHITE, 13, 0.05, 0.3, e.way, {
          long: 0.1,
          falls: 3,
        })
        audio.burst(e.at)
        if (this.immersive && (e.who === me || e.by === me))
          for (const side of ['left', 'right'] as const)
            this.host.haptic(side, e.who === me ? 1 : 0.3)
        break
      case 'slam':
        fx.word('KRAK!', [e.at[0], e.at[1] + 0.8, e.at[2]], 0.85)
        fx.ring(e.at, GOLD, 2.2, 0.25, null)
        fx.puff(e.at, [0.7, 0.66, 0.78], 0.6, 0.45)
        audio.tread(e.at)
        break
      case 'blind':
        fx.word('SPLORCH!', [e.at[0], e.at[1] + 0.7, e.at[2]], 0.6)
        fx.spray('goo', e.at, 12, GOLD, 5, 0.1, 0.6)
        audio.splat(e.at)
        break
      case 'warp': {
        const was = this.before.get(e.who),
          tall = this.match.fighter(e.who)?.size ?? 1
        if (was) was.at = [...e.to]
        for (const at of [e.from, e.to]) {
          const mid: Vec3 = [at[0], at[1] + tall, at[2]]
          fx.ring(mid, VIOLET, 2.4, 0.35, null)
          fx.ring([at[0], at[1] + 0.06, at[2]], CYAN, 2, 0.4)
          fx.spray('star', mid, 7, VIOLET, 5, 0.14, 0.45)
          fx.flash(mid, [1.6, 0.8, 2.4], 5, 0.3)
        }
        fx.word('YOINK!', [e.from[0], e.from[1] + 1.8 * tall, e.from[2]], 0.75)
        audio.drain(e.who === me ? e.to : e.from)
        // Shut before it moves and open after: nobody in a headset should see the maze slide.
        if (e.who === me) {
          if (!this.tabled) this.headWas = null
          this.veiled = {
            close: this.immersive ? 1 : 0.7,
            want: 0,
            tone: VIOLET,
          }
          this.say(
            'WHERE AM I',
            'Somewhere else. That was the idea.',
            '#c06cff',
            1.1,
          )
        }
        break
      }
      case 'hatch':
        fx.spray('goo', e.at, 5, GOLD, 4, 0.07, 0.4)
        fx.ring(e.at, GOLD, 0.8, 0.2, null)
        audio.burst(e.at)
        break
      case 'slab':
        fx.ring(
          [e.at[0], e.at[1] + 0.05, e.at[2]],
          this.toneOf(e.by, 'gel'),
          e.size * 1.6,
          0.35,
        )
        fx.spray(
          'goo',
          e.at,
          8,
          this.toneOf(e.by, 'gel'),
          5,
          0.1,
          0.55,
          [0, 0.7, 0],
        )
        audio.ooze(e.at, true)
        break
      case 'cloud':
        fx.puff(e.at, LOADS[e.of], e.size * 0.6, 0.5)
        break
      case 'guard':
        fx.ring(e.at, CYAN, 1.3, 0.35, null)
        fx.word('YOINK!', [e.at[0], e.at[1] + 0.5, e.at[2]], 0.5)
        audio.guard(e.at)
        break
      case 'shrunk': {
        const at: Vec3 = [e.at[0], e.at[1] + 0.7, e.at[2]]
        fx.word('SHRINK!', at, 0.7)
        for (let i = 0; i < 3; i++)
          fx.ring(
            [e.at[0], e.at[1] - 0.5 + i * 0.5, e.at[2]],
            [0.8, 0.45, 1],
            1.5 - i * 0.3,
            0.3 + i * 0.08,
          )
        fx.puff(e.at, [0.8, 0.55, 1], 0.6, 0.5)
        audio.shrunk(e.who === me ? null : e.at)
        if (e.who === me)
          this.veiled = {
            close: this.host.gentle() ? 0.9 : 0.45,
            want: 0,
            tone: [0.75, 0.4, 1],
          }
        break
      }
      case 'frozen':
        fx.word('KRAK!', [e.at[0], e.at[1] + 0.8, e.at[2]], 0.8)
        fx.spray('star', e.at, 9, [0.7, 0.93, 1], 5, 0.16, 0.6)
        fx.ring(e.at, [0.7, 0.93, 1], 1.8, 0.35, null)
        fx.flash(e.at, [0.9, 1.6, 2], 5, 0.3)
        audio.frozen(e.at)
        if (e.who === me)
          this.veiled = { close: 0.4, want: 0, tone: [0.6, 0.9, 1] }
        break
      case 'molt': {
        const tone = rgb(coatOf(this.match.fighter(e.who)!.coat).skin)
        fx.boom(e.at, 1.6, tone, false)
        fx.lumps(e.at, tone, WHITE, 0.9)
        fx.word('POP!', [e.at[0], e.at[1] + 1, e.at[2]], 1.1)
        audio.molt(e.who === me ? null : e.at)
        if (e.who === me) {
          this.veiled = { close: 0.95, want: 0, tone }
          this.say('STILL IN IT', 'A smaller you climbed out', '#b06cff', 1.4)
        } else if (e.by === me)
          this.news(this.name(e.who) + ' had a spare inside', true)
        break
      }
      case 'tread':
        fx.word('STOMP!', [e.at[0], e.at[1] + 1.2, e.at[2]], 0.8)
        fx.ring(
          [
            e.at[0],
            this.arena.floor(e.at[0], e.at[2], 0.1, e.at[1]) + 0.05,
            e.at[2],
          ],
          GOLD,
          2.4,
          0.3,
        )
        audio.tread(e.at)
        if (this.immersive && (e.by === me || e.who === me))
          for (const side of ['left', 'right'] as const)
            this.host.haptic(side, 1)
        break
      case 'hole':
        fx.ring(e.at, CYAN, 3, 0.4, null)
        fx.flash(e.at, [0.6, 1.8, 2], 7, 0.5)
        audio.hole(e.at)
        break
      case 'burst': {
        const tone = e.fire ? EMBER : BALLS[e.by % BALLS.length]!
        fx.ring(e.at, tone, 1.4, 0.22, null)
        fx.spray('star', e.at, 4, tone, 6, 0.12, 0.3)
        fx.flash(e.at, tone, 4, 0.15)
        audio.burst(e.at)
        break
      }
      case 'chain':
        fx.bolt(e.from, e.to, [0.7, 0.85, 1], 0.4)
        if (Math.random() < 0.25)
          fx.word('ZZAP!', [e.to[0], e.to[1] + 0.7, e.to[2]], 0.5)
        fx.spray('streak', e.to, 6, GOLD, 6, 0.03, 0.25, null, { long: 0.05 })
        audio.chain(e.to)
        break
      case 'fall':
        this.fell(e)
        break
      case 'offer':
        if (e.who === me) {
          this.cards.key = ''
          audio.offer()
        }
        break
      case 'grow': {
        const m = mutationOf(e.id),
          f = this.match.fighter(e.who)!
        if (e.who === me) {
          audio.grow()
          this.veiled = {
            close: 0,
            want: 0,
            tone: rgb(FAMILIES[m.family].color),
          }
          if (!m.id.startsWith('glow'))
            this.say(
              m.name.toUpperCase(),
              e.rank > 1 ? 'Rank ' + e.rank : m.line,
              FAMILIES[m.family].color,
              1.7,
            )
          this.explain(e.id)
        } else if (this.mode === 'fight')
          this.news(f.name + ' grew ' + m.name, false)
        break
      }
      case 'combo':
        if (e.who === me && this.testing) audio.combo()
        else if (e.who === me) {
          comboFound(e.id)
          const combo = comboOf(e.id)
          this.say(
            combo.name.toUpperCase(),
            'COMBO! ' + combo.line,
            '#ff3fa0',
            2.6,
          )
          audio.combo()
        }
        break
      case 'back': {
        const tone = this.toneOf(e.who, 'gel'),
          was = this.before.get(e.who),
          back = this.match.fighter(e.who)!
        if (was) {
          was.at = [...e.at]
          was.size = back.size
        }
        // Whoever has a combination comes in with all of its colours.
        if (this.match.build(back).combos.length)
          fx.pillar(
            e.at,
            [...new Set(back.taken.map((id) => mutationOf(id).family))]
              .slice(-4)
              .map((family) => rgb(FAMILIES[family].color)),
          )
        fx.ring([e.at[0], e.at[1] + 0.06, e.at[2]], tone, 2.6, 0.5)
        fx.spray(
          'goo',
          [e.at[0], e.at[1] + 0.8, e.at[2]],
          14,
          tone,
          6,
          0.09,
          0.7,
        )
        fx.flash([e.at[0], e.at[1] + 1, e.at[2]], tone, 7, 0.4)
        if (e.who === me && this.testing) {
          this.fallen = -1
          this.intoArena()
          break
        }
        if (e.who === me && this.mode === 'fight') {
          this.fallen = -1
          this.intoArena()
          this.say(
            'ROUND ' + this.match.state.round,
            this.match.state.fighters.filter((f) => f.here).length +
              ' go in, one comes out',
            '#c8ff3a',
            1.2,
          )
        }
        break
      }
      case 'mine':
        this.laid(e.by, 'mine')
        audio.plant(e.at)
        break
      case 'cube':
        this.laid(e.by, 'cube')
        fx.ring(
          [e.at[0], e.at[1] + 0.06, e.at[2]],
          this.toneOf(e.by, 'gel'),
          1.8,
          0.35,
        )
        fx.spray(
          'goo',
          [e.at[0], e.at[1] + 0.4, e.at[2]],
          12,
          this.toneOf(e.by, 'gel'),
          5,
          0.1,
          0.6,
          [0, 0.8, 0],
        )
        fx.word('BLORT!', [e.at[0], e.at[1] + 1.6, e.at[2]], 0.6)
        audio.ooze(e.at, true)
        break
      case 'trap':
        this.laid(e.by, 'trap')
        fx.ring(
          [
            e.at[0] + e.normal[0] * 0.08,
            e.at[1] + e.normal[1] * 0.08,
            e.at[2] + e.normal[2] * 0.08,
          ],
          this.toneOf(e.by, 'gel'),
          1.4,
          0.3,
          e.normal,
        )
        audio.plant(e.at)
        break
      case 'bite': {
        const {
            normal: [x, y, z],
          } = e,
          tone = this.toneOf(e.by, 'gel')
        fx.word('CHOMP!', [e.at[0], e.at[1] + 1.1, e.at[2]], 0.95)
        fx.ring(e.at, GOLD, 2, 0.25, null)
        fx.flash(e.at, tone, 6, 0.25)
        fx.spray('goo', e.at, 14, tone, 9, 0.11, 0.7, [x, y + 0.2, z])
        fx.spray('streak', e.at, 8, WHITE, 12, 0.05, 0.3, [x, y, z], {
          long: 0.08,
          falls: 3,
        })
        audio.bite(e.at)
        if (this.immersive && (e.who === me || e.by === me))
          for (const side of ['left', 'right'] as const)
            this.host.haptic(side, e.who === me ? 1 : 0.3)
        break
      }
      case 'armed':
        audio.armed(e.at)
        fx.glow([e.at[0], e.at[1] + 0.3, e.at[2]], RED, 1.6, 0.28)
        break
      case 'turret':
        this.laid(e.by, 'turret')
        fx.puff([e.at[0], e.at[1] + 0.3, e.at[2]], LIME, 0.5, 0.5)
        fx.word('POP!', [e.at[0], e.at[1] + 1.5, e.at[2]], 0.5)
        audio.plant(e.at)
        break
      case 'wilt':
        fx.puff([e.at[0], e.at[1] + 0.6, e.at[2]], [0.6, 0.55, 0.45], 0.5, 0.6)
        fx.spray(
          'goo',
          [e.at[0], e.at[1] + 0.6, e.at[2]],
          10,
          LIME,
          5,
          0.09,
          0.6,
        )
        audio.splat(e.at)
        break
      case 'jump':
        if (e.power) {
          fx.ring(
            [e.at[0], e.at[1] + 0.05, e.at[2]],
            e.power >= 1 ? GOLD : CYAN,
            1 + 1.6 * e.power,
            0.3,
          )
          fx.spray('streak', e.at, 6, CYAN, 7, 0.05, 0.3, [0, 1, 0], {
            long: 0.1,
            falls: 0,
          })
          audio.leap(e.who === me ? null : e.at, e.power)
          if (e.who === me) this.jolt(0.3 + 0.5 * e.power)
        } else {
          if (e.again) fx.ring(e.at, LIME, 0.9, 0.25)
          audio.jump(e.at)
        }
        break
      case 'bound':
      case 'stomp':
      case 'ignite':
      case 'dive':
      case 'surface':
      case 'unearth':
      case 'tongue':
      case 'lick':
      case 'blink': {
        const f = this.match.fighter(e.who),
          mine = e.who === me || ('by' in e && e.by === me)
        this.moves.happened(
          e,
          me,
          this.seconds,
          f?.size ?? 1,
          this.toneOf(e.who, 'gel'),
        )
        if (mine)
          this.jolt(e.type === 'tongue' || e.type === 'blink' ? 0.4 : 0.7)
        // Nobody is anywhere in between.
        if (e.type === 'blink') {
          const was = this.before.get(e.who)
          if (was) was.at = [...e.to]
          if (e.who === me) {
            if (!this.tabled) this.headWas = null
            this.shut(VIOLET, 0.45)
          }
        }
        if (e.who !== me) break
        if (e.type === 'dive' || e.type === 'surface') this.shut(EARTH, 0.6)
        if (e.type === 'unearth') {
          this.shut(EARTH, 0.6)
          this.say(
            'DUG UP',
            this.name(e.by) + ' hit the heap you were',
            '#ffd23f',
            1.2,
          )
        }
        if (e.type === 'lick')
          this.say(
            'SHLORP',
            this.name(e.by) + ' has you by the middle',
            '#ff7aa8',
            0.9,
          )
        break
      }
      case 'spring':
        fx.ring([e.at[0], e.at[1] + 0.3, e.at[2]], CYAN, 2, 0.35)
        fx.word('BOING!', [e.at[0], e.at[1] + 1.2, e.at[2]], 0.6)
        audio.spring(e.at)
        break
      case 'dash':
        fx.puff([e.at[0], e.at[1] + 0.3, e.at[2]], [0.8, 0.95, 0.9], 0.3, 0.35)
        for (let i = 0; i < 4; i++)
          fx.spray(
            'streak',
            [e.at[0], e.at[1] + 0.3 + i * 0.4, e.at[2]],
            2,
            this.toneOf(e.who, 'gel'),
            9,
            0.05,
            0.3,
            [e.way[0], 0, e.way[1]],
            { long: 0.12, falls: 0 },
          )
        audio.dash(e.at)
        break
      case 'drain': {
        const was = this.before.get(e.who)
        if (was) {
          was.at[0] += e.to[0] - e.from[0]
          was.at[2] += e.to[2] - e.from[2]
        }
        for (const at of [e.from, e.to]) {
          fx.ring([at[0], 1.4, at[2]], LIME, 2.6, 0.4, null)
          fx.spray('goo', [at[0], 1.2, at[2]], 8, LIME, 6, 0.08, 0.5)
        }
        audio.drain(e.who === me ? e.to : e.from)
        if (e.who === me) {
          if (!this.tabled) this.headWas = null
          this.veiled.close = Math.max(this.veiled.close, 0.35)
          this.veiled.tone = LIME
        }
        break
      }
      case 'jar':
        fx.ring([e.at[0], e.at[1] + 0.8, e.at[2]], PINK, 1.4, 0.4, null)
        fx.spray(
          'goo',
          [e.at[0], e.at[1] + 0.8, e.at[2]],
          8,
          PINK,
          3,
          0.06,
          0.5,
        )
        if (e.who === me) audio.jar()
        break
      case 'go':
        if (this.mode === 'fight' && !this.testing) {
          this.say('GO!', '', '#c8ff3a', 0.8)
          audio.go()
          // Once more where it can be tried, as long as they have not.
          const next = this.fighter?.alive && this.match.plants(this.fighter)
          if (next && !this.used.has(next.kind)) this.sayHow(next.kind)
        }
        break
      case 'round':
        if (this.mode === 'fight') {
          this.wonAt = this.seconds
          // The last round's words are the match's own.
          if (this.match.state.phase === 'over') break
          if (e.winner === me) {
            this.say(
              'ROUND WON',
              'You stay as you are. They do not.',
              '#c8ff3a',
              1.8,
            )
            audio.combo()
          } else
            this.say(
              this.name(e.winner).toUpperCase() + ' SURVIVES',
              this.fighter?.offer.length
                ? 'Pick one, and get back in there'
                : 'Everybody else grows',
              '#ff3fa0',
              1.6,
            )
        }
        break
      case 'flood':
        if (this.mode === 'fight') {
          this.say(
            'THE DRAINS BACK UP',
            'Finish it. It only gets worse.',
            '#b4f02c',
            2,
          )
          audio.go()
        }
        break
      case 'over':
        if (this.mode === 'fight') {
          this.endedAt = this.seconds
          const won = e.winner === me
          this.say(
            won
              ? 'YOU WIN!'
              : e.winner === null
                ? 'THAT IS THAT'
                : this.name(e.winner).toUpperCase() + ' WINS',
            won
              ? 'And they said you would never amount to a puddle'
              : 'Death was just your next mutation',
            won ? '#c8ff3a' : '#ff3fa0',
            2.2,
          )
          audio.over(won)
        }
        break
    }
  }
  /** Both hands feel it, in a headset. */
  private jolt(strength: number) {
    if (this.immersive)
      for (const side of ['left', 'right'] as const)
        this.host.haptic(side, strength)
  }
  /** A blink over something that the eyes would otherwise be dragged through; in a headset a whole one. */
  private shut(tone: Rgb, much: number) {
    this.veiled = {
      close:
        (this.immersive && !this.tabled) || this.leaps === 'steps' ? 1 : much,
      want: 0,
      tone,
    }
  }
  /** The first of anything that waits for a button comes with the button. */
  private explain(id: string) {
    const kind = PLANTABLE[id],
      how = mutationOf(id).weapon && !HOW[id] ? 'weapon' : id,
      told = this.shown.has(kind ?? how)
    if (told) return
    if (kind) {
      this.shown.add(kind)
      this.sayHow(kind)
      return
    }
    const words = HOW[how]
    if (words) {
      this.shown.add(how)
      const press = this.pressing(words[0])
      this.say(
        words[2] === 'hold'
          ? press.replace(/^\w+/, 'HOLD')
          : press + (words[2] ? ' TWICE' : ''),
        words[1],
        '#48ecf2',
        words[2] ? 2.6 : 2,
      )
    }
  }
  /** What to press for something, in the words of what they hold. */
  private pressing(doing: Doing) {
    const { hold } = this
    return hold === 'keys'
      ? 'PRESS ' + keyName(this.options.keys[doing])
      : PRESS[hold][doing]
  }
  private sayHow(kind: Planted) {
    const line =
        (this.hold === 'headset'
          ? 'Left hand. '
          : this.hold === 'keys'
            ? 'Or the right button. '
            : '') + 'Out comes your ',
      f = this.fighter,
      several =
        !!f &&
        new Set(f.taken.map((id) => PLANTABLE[id]).filter(Boolean)).size > 1
    this.say(
      this.pressing('plant'),
      line +
        { turret: 'turret', cube: 'cube', mine: 'mine', trap: 'trap' }[kind] +
        (kind === 'trap'
          ? ', on the wall you point at or the floor'
          : several
            ? '. Again for the next thing'
            : ''),
      '#b4f02c',
      kind === 'trap' ? 2.6 : 2,
    )
  }
  /** Something was planted; by this visitor, and they know how. */
  private laid(by: number, kind: Planted) {
    if (by !== this.me) return
    this.used.add(kind)
    this.shown.add(kind)
    if (this.immersive) this.host.haptic('left', 0.6)
  }
  private fell(e: Extract<WizEvent, { type: 'fall' }>) {
    const { fx, me } = this,
      f = this.match.fighter(e.who)!,
      tone = rgb(coatOf(f.coat).skin),
      trunks = rgb(coatOf(f.coat).trunks),
      big = f.size
    fx.boom(e.at, 1.5 * big, tone, false)
    fx.lumps(e.at, tone, trunks, big)
    fx.spray('goo', e.at, 26, tone, 9, 0.13 * big, 1.1)
    fx.spray('goo', e.at, 8, trunks, 8, 0.1, 1)
    const word: Word = (
      ['SPLAT!', 'SHLORP!', 'BLORT!', 'POP!', 'KRAK!'] as const
    )[f.falls % 5]!
    fx.word(word, [e.at[0], e.at[1] + 1.1 * big, e.at[2]], 0.9 + 0.4 * big)
    fx.splat(
      [
        e.at[0],
        this.arena.floor(e.at[0], e.at[2], 0.1, e.at[1]) + 0.01,
        e.at[2],
      ],
      [0, 1, 0],
      1.7 * big,
      tone,
    )
    for (let i = 0; i < 5; i++) {
      const turn = i * 1.26 + f.falls,
        way: Vec3 = [Math.sin(turn), 0.15, Math.cos(turn)],
        hit = this.arena.trace(e.at, way, 4.5)
      if (hit.hit) fx.splat(hit.at, hit.normal, 0.8, tone)
    }
    this.audio.fall(e.at, e.by === me && e.who !== me, e.who === me)
    if (this.mode !== 'fight') return
    if (e.who === this.watched) this.watched = e.by ?? -1
    this.news(
      e.by === null
        ? this.name(e.who) +
            (e.who === me ? ' did that to yourself' : ' did that alone')
        : `${this.name(e.by)} ${{ shot: 'splattered', blast: 'blew up', mine: 'out-mined', fire: 'cooked', chain: 'short-circuited', pop: 'popped', flop: 'landed on', tread: 'trod on', hole: 'flushed', meteor: 'dropped the ceiling on', flood: 'left the drain to', turret: 'out-gardened', bud: 'set a friend on', cube: 'jellied', trap: 'fed the wall', acid: 'dissolved', gas: 'breathed on', slam: 'introduced a wall to', jet: 'farted on', leap: 'bounced off', burrow: 'came up under', tongue: 'licked', echo: 'left something for' }[e.cause]} ${e.who === me ? 'you' : this.name(e.who)}`,
      e.by === me || e.who === me,
    )
    if (e.by === me && e.who !== me) {
      this.marked = { until: this.seconds + 0.35, fell: true }
      const { streak } = this.fighter!
      if (streak >= 3 && !this.testing)
        this.say(
          ['TRIPLE SPLAT', 'RAMPANT', 'UNINSURABLE', 'A PUBLIC HAZARD'][
            Math.min(3, streak - 3)
          ]!,
          streak + ' this round',
          '#ffd23f',
          1.3,
        )
    } else if (
      this.fighter?.alive &&
      this.match.lit &&
      this.match.state.fighters.filter((o) => o.alive).length === 2
    )
      this.say('TWO LEFT', 'The lights are on you both', '#ffd23f', 1.2)
    if (e.who === me) {
      this.fallen = this.seconds
      this.watched = e.by ?? -1
      this.veiled = { close: 0.3, want: 1, tone }
    }
  }
  private news(text: string, you: boolean) {
    this.feed.push({ text, you, until: this.seconds + 5 })
    if (this.feed.length > 4) this.feed.shift()
    this.hudKey = ''
  }

  // --- Where the eyes are ------------------------------------------------------------
  private placeEyes(camera: Camera, tall: number, seconds: number) {
    const { home, fighter } = this
    let at: Vec3 = [...this.spot],
      high = 0
    this.behind = null
    if (!this.inBox && fighter) {
      const was = this.before.get(fighter.id)?.at ?? fighter.at,
        k = this.mirror ? this.mirror.ownFraction : Math.min(1, this.owed / DT)
      // However big somebody is just now is how high their eyes are.
      high =
        BODY.eyes *
        (lerp(
          this.before.get(fighter.id)?.size ?? fighter.size,
          fighter.size,
          k,
        ) -
          1)
      at = this.mirror ? [...fighter.at] : lerp3(was, fighter.at, k)
      // What they really walked shows at once; the rules catch up a step later.
      if (this.immersive) {
        at[0] += this.stepped[0] * (1 - k) + this.nudged[0]
        at[2] += this.stepped[1] * (1 - k) + this.nudged[1]
      }
      // A mole's view of it, and a crouch that is felt; not for whoever would rather have the picture stay where it is.
      const still = this.leaps === 'steps',
        tabled =
          this.immersive && viewIn('casual', this.options.view) === 'third'
      this.low +=
        ((fighter.under && !still
          ? 1.12
          : crouched(fighter) * (still || this.softMotion ? 0 : 0.28)) -
          this.low) *
        (1 - Math.exp(-seconds * 22))
      if (!this.outside && !tabled) high -= this.low
      if (still && !tabled) {
        // From the first of it until there is a floor under them again.
        const held = this.steady.step(
          at,
          fighter.alive &&
            (wild(fighter) || (this.steady.holds && !fighter.grounded)),
          seconds,
          this.immersive ? this.walked : undefined,
        )
        at = held.at
        if (held.cut) {
          this.follower.rest()
          this.veiled = { close: 0.95, want: 0, tone: LIME }
        }
      } else this.steady.rest()
      this.stands = [...at]
    } else this.steady.rest()
    this.walked = [0, 0]
    const eyes = camera as Camera & {
      rotationQuaternion?: Quaternion | null
      rotation?: Vector3
    }
    this.layTable(
      this.immersive &&
        !this.inBox &&
        !!fighter &&
        viewIn('casual', this.options.view) === 'third',
    )
    if (this.tabled) {
      const table = this.table_,
        up = Math.max(
          0.45,
          (this.options.seated
            ? Math.max(BODY.eyes, this.stature || tall)
            : this.stature || tall) - TABLE.under,
        )
      if (table.step(at, this.arena, seconds) && this.veiled.close < 0.9)
        this.veiled = { close: 0.95, want: 0, tone: LIME }
      table.at = [
        home.x + this.spot[0],
        home.y + this.spot[1] + up,
        home.z + this.spot[2] + TABLE.ahead,
      ]
      this.root.scaling.setAll(TABLE.scale)
      this.root.rotation.y = table.turn
      this.root.position.set(...table.out([0, 0, 0]))
      this.top!.position.set(
        this.spot[0],
        this.spot[1] + up - 0.03,
        this.spot[2] + TABLE.ahead,
      )
      // From here on it is the room that they stand in, as between two rounds.
      at = [...this.spot]
      high = 0
    }
    if (this.immersive) {
      // In the box people stand where they like. In the arena their body is where the rules say.
      if (this.inBox || this.tabled) {
        if (!this.headWas) {
          eyes.position.x = home.x + at[0]
          eyes.position.z = home.z + at[2]
        }
        this.nudged = [0, 0]
      } else {
        eyes.position.x = home.x + at[0]
        eyes.position.z = home.z + at[2]
      }
      // Added to the wearer's own height and never multiplied with it: a nod stays a nod, however tall they are in here.
      // Nor does anybody shrink so far that their hands are under the floor.
      // Whoever sits is lifted to where standing eyes would be, and moves up and down from there as they really do.
      this.stature ||= tall
      const lift = this.options.seated
        ? Math.max(0, BODY.eyes - this.stature)
        : 0
      eyes.position.y =
        home.y +
        at[1] +
        tall +
        lift +
        (this.softMotion
          ? 0
          : Math.max(high, Math.min(0, 0.78 - this.stature - lift)))
      this.headWas = { x: eyes.position.x, z: eyes.position.z }
      return
    }
    const speed =
      fighter?.alive && !this.inBox
        ? Math.hypot(fighter.velocity[0], fighter.velocity[2])
        : 0

    // Thumbs need bigger buttons than a mouse does: the console fills a screen that is touched.
    if (this.inBox && this.mode !== 'fight')
      this.pitch = this.hold_ === 'touch' ? 0.024 : -0.04
    this.eyes.set(
      home.x + at[0],
      home.y + at[1] + BODY.eyes + high,
      home.z + at[2],
    )
    this.tilt = this.pitch
    if (this.outside) {
      // Somewhere else at once is a blink, never a flight across the maze.
      if (
        this.follower.step(
          at,
          fighter!.grounded || this.steady.holds,
          1 + high / BODY.eyes,
          seconds,
        ) &&
        this.veiled.close < 0.9
      )
        this.veiled = { close: 0.95, want: 0, tone: LIME }
      const {
        eyes: [x, y, z],
      } = (this.behind = eyesBehind(
        this.follower.at!,
        this.follower.size,
        this.yaw,
        this.pitch,
        this.options.back,
      ))
      this.eyes.set(home.x + x, home.y + y, home.z + z)
    } else if (!this.watching) this.follower.rest()
    const star = this.watching ? this.star : undefined
    if (star) {
      // From over the walls and under the ceiling, looking down at them, whichever way the mouse has turned.
      const goal = lerp3(
        this.before.get(star.id)?.at ?? star.at,
        star.at,
        Math.min(1, this.owed / DT),
      )
      this.followed = this.followed
        ? lerp3(
            this.followed,
            goal,
            this.options.view === 'third' || this.softMotion
              ? 1 - Math.exp(-seconds * 3.5)
              : 0.14,
          )
        : goal
      const [x, y, z] = this.followed,
        back = 3.2 + 4 * Math.cos(this.pitch) ** 2,
        up = Math.max(5.4, Math.min(8.4, y + 7.6 * Math.sin(-this.pitch)))
      this.eyes.set(
        home.x + x - Math.sin(this.yaw) * back,
        home.y + up,
        home.z + z - Math.cos(this.yaw) * back,
      )
      this.tilt = -Math.atan2(up - y - 1, back)
    }
    this.holdEyes(camera)
    // A maze wants more of the corners of the eyes than a room does, and speed more still.
    const aspect = this.scene.getEngine().getAspectRatio(camera),
      want = this.inBox
        ? 2 *
          Math.atan(
            this.mode === 'fight'
              ? Math.max(0.42279, 0.77 / aspect)
              : Math.max(
                  this.hold_ === 'touch' ? 0.29 : 0.42279,
                  0.43 / aspect,
                ),
          )
        : lensOf(this.options.fov, aspect) +
          (this.softMotion || this.behind
            ? 0
            : 0.1 * Math.min(1, Math.max(0, speed - PACE.run) / 8))
    this.lens ??= { camera, fov: camera.fov }
    camera.fov = this.inBox ? want : camera.fov + (want - camera.fov) * 0.2
  }

  private readonly eyes = Vector3.Zero()
  private tilt = 0
  /** On the page: the camera, exactly where the match has it. */
  holdEyes(camera: Camera) {
    const eyes = camera as Camera & {
      rotationQuaternion?: Quaternion | null
      rotation?: Vector3
    }
    eyes.position.copyFrom(this.eyes)
    if (eyes.rotationQuaternion) eyes.rotationQuaternion = null
    eyes.rotation?.set(-this.tilt, this.yaw, 0)
  }

  // --- Drawing -------------------------------------------------------------------------
  private readonly gaze = Vector3.Zero()
  private draw(camera: Camera, seconds: number) {
    const { fx, match, home } = this,
      eye = camera.position,
      k = this.mirror ? 1 : Math.min(1, this.owed / DT),
      now = this.seconds,
      paused = this.paused && !this.mirror
    camera.getDirectionToRef(Vector3.Forward(), this.gaze)
    const { table_, tabled } = this,
      look: Vec3 = [this.gaze.x, this.gaze.y, this.gaze.z]
    this.eyeIn = tabled
      ? table_.in([eye.x, eye.y, eye.z])
      : [eye.x - home.x, eye.y - home.y, eye.z - home.z]
    fx.most = this.immersive ? (this.fewer ? 2 : 4) : 14
    fx.look(this.eyeIn, tabled ? table_.way(look) : look)
    fx.begin(paused ? 0 : seconds * (0.4 + 0.6 * this.pace))
    if (tabled)
      fx.shift((at) => {
        const [x, y, z] = table_.out(at)
        return [x - home.x, y - home.y, z - home.z]
      }, TABLE.scale)
    this.giveWay()
    this.audio.listen(
      this.behind
        ? this.behind.over
        : tabled && this.fighter
          ? [
              this.fighter.at[0],
              this.fighter.at[1] + BODY.eyes,
              this.fighter.at[2],
            ]
          : this.eyeIn,
      [Math.cos(this.bearing), 0, -Math.sin(this.bearing)],
    )
    const top = match.standings()[0]
    this.audio.play(
      seconds,
      match.state.target && top ? top.score / match.state.target : 0.3,
      this.mode === 'fight' && !paused && this.endedAt < 0,
    )
    for (const f of match.state.fighters)
      this.drawFighter(f, k, eye, seconds, top)
    this.drawEchoes(eye)
    this.drawPlanted(eye, seconds)
    const busy = match.state.shots.length > (this.immersive ? 55 : 80)
    for (const s of match.state.shots)
      if (s.until > match.state.tick) {
        if (s.kind === 'meteor') this.drawMeteor(s, k)
        else
          drawShot(
            fx,
            s,
            k,
            match.state.tick,
            now,
            this.toneOf(s.owner, s.kind),
            s.owner === this.me,
            busy,
          )
      }
    this.drawPlaces(now)
    this.moves.drawTrails(now, (owner, at) => !this.lurks(owner, at, 0.2))
    this.drawOwn(camera, eye, seconds)
    this.drawBox(eye)
    if (this.testing) this.drawLab(this.testing, camera, eye, seconds)
    fx.end(eye)
    for (const m of tabled
      ? [this.solid, this.paints.whole.solid]
      : [this.solid]) {
      m.setFloat('now', now)
      m.setFloat('hype', 0.5 + 0.5 * Math.sin(now * 6))
      m.setArray4('flashes', fx.flashes)
      m.setArray4('tones', fx.tones)
    }
    this.drawSigns(camera, seconds)
    const { veiled } = this
    veiled.close +=
      (veiled.want - veiled.close) *
      (1 - Math.exp(-seconds / (veiled.want ? 0.22 : 0.16)))
    if (this.fallen < 0 || this.inBox) veiled.want = 0
    // Goo in the eyes runs down from the edges. The middle stays open: this is a nuisance, and never the dark.
    const self = this.fighter
    if (
      self?.alive &&
      self.under &&
      !this.inBox &&
      !this.beside &&
      this.arena.solid(this.stands[0], this.stands[1] + 0.4, this.stands[2])
    ) {
      veiled.want = 0.8
      veiled.tone = EARTH
    }
    if (self?.alive && !this.inBox && match.state.tick < self.blindUntil) {
      veiled.want = this.host.gentle() ? 0.42 : 0.62
      veiled.tone = GOLD
    }
    const on = veiled.close > 0.02
    this.veil.setEnabled(on)
    if (on) {
      this.veil.parent = camera
      this.veilPaint.setFloat('close', veiled.close)
      this.veilPaint.setFloat('now', now)
      this.veilPaint.setVector4('tone', {
        x: veiled.tone[0],
        y: veiled.tone[1],
        z: veiled.tone[2],
        w: 1,
      } as never)
    }
    // Running, falling, being thrown and turning are all motion that the wearer's own ears know nothing of.
    const fighter = this.fighter,
      v = fighter && !this.inBox && !this.tabled ? fighter.velocity : [0, 0, 0],
      thrown =
        !!fighter?.alive &&
        !this.inBox &&
        !this.tabled &&
        this.leaps === 'edges' &&
        wild(fighter),
      strength = Math.max(
        { off: 0, light: 0.55, strong: 0.95 }[this.options.edges],
        this.host.gentle() ? 0.85 : 0,
      )
    this.vignette.update(
      camera,
      thrown
        ? 1
        : this.immersive
          ? Math.min(
              1,
              Math.hypot(v[0]!, v[2]!) / PACE.run +
                Math.max(0, Math.abs(v[1]!) - 3) / 8 +
                (this.tabled ? 0 : this.turning * 0.8),
            ) * strength
          : 0,
      seconds,
    )
  }
  /** In third person whatever stands between the eyes and the body is left out. */
  private giveWay() {
    const { behind, paints, tabled } = this,
      { paper } = behind ? paints.giving : paints.whole,
      solid = tabled
        ? (this.model ??= tableMaterial(this.scene))
        : behind
          ? paints.giving.solid
          : paints.whole.solid
    if (tabled) {
      const [x, z] = this.table_.middle!
      solid.setFloat('low', TABLE.low)
      solid.setVector3('table', new Vector3(x, z, REACH))
      this.fx.rim(x, z, REACH)
    }
    if (this.solid !== solid) {
      solid.setFloat(
        'fine',
        this.canvas.dataset.wizbattleWalls === 'plain' ? 0 : 1,
      )
      this.solid = solid
      for (const m of [...this.still, ...(this.room?.still ?? [])])
        m.material =
          m === this.posters
            ? paper
            : tabled && (m === this.still[1] || m === this.room?.still[1])
              ? paints.whole.solid
              : solid
    }
    if (!behind) return
    const { eyes, middle, round } = behind
    for (const m of [solid, paper]) {
      m.setVector3('cutFrom', new Vector3(...eyes))
      m.setVector4('cutTo', {
        x: middle[0],
        y: middle[1],
        z: middle[2],
        w: round,
      } as never)
      m.setFloat('cutUp', this.follower.at![1] + 0.3)
    }
  }
  /** Whether something of somebody else's is where the body cannot see it, though the picture could show it. */
  private lurks(owner: number, at: Vec3, up: number) {
    const { fighter } = this
    if (this.tabled && !this.table_.holds(at, 0.3)) return true
    return (
      this.beside &&
      !!fighter &&
      owner !== this.me &&
      !this.arena.sees(
        [
          fighter.at[0],
          fighter.at[1] + BODY.eyes * fighter.size,
          fighter.at[2],
        ],
        [at[0], at[1] + up, at[2]],
      )
    )
  }
  private readonly own = Vector3.Zero()
  private drawFighter(
    f: Fighter,
    k: number,
    eye: Vector3,
    seconds: number,
    top: Fighter | undefined,
  ) {
    const { match, fx } = this,
      mine = f.id === this.me,
      build = match.build(f)
    let figure = this.figures.get(f.id)
    if (!figure)
      this.figures.set(
        f.id,
        (figure = new Figure(
          this.scene,
          this.root,
          this.home,
          'fighter-' + f.id,
        )),
      )
    const shown = f.alive && f.here
    const me = this.fighter,
      there =
        this.tabled && !this.table_.holds(f.at, 0.4 * f.size)
          ? 0
          : mine || !this.beside || !me
            ? 1
            : shown
              ? this.sight.of(
                  this.arena,
                  [me.at[0], me.at[1] + BODY.eyes * me.size, me.at[2]],
                  f.id,
                  f,
                  this.seconds,
                )
              : 0
    // Somebody right in front of those eyes, behind their owner's back, would be all there is to see.
    if (
      !mine &&
      this.behind &&
      Math.hypot(
        f.at[0] + this.home.x - eye.x,
        f.at[1] + this.home.y + (BODY.height * f.size) / 2 - eye.y,
        f.at[2] + this.home.z - eye.z,
      ) <
        0.6 + 0.6 * f.size
    ) {
      figure.show(false)
      this.tag(f, false, f.size)
      return
    }
    figure.show(
      shown && there > 0 && !f.under && !(mine && !this.inBox && !this.beside),
    )
    if (this.mirror)
      this.tag(
        f,
        shown && there > 0 && !f.under && !mine && f.kind === 'human',
        f.size,
      )
    if (!shown) return
    const was = this.before.get(f.id),
      at = was ? lerp3(was.at, f.at, k) : f.at,
      size = lerp(was?.size ?? f.size, f.size, k),
      { tick } = match.state
    // Whoever you have it in for cannot hide.
    if (!mine && this.fighter?.alive && match.foe(this.fighter) === f) {
      fx.draw('streak', [at[0], 8.7, at[2]], 0.5, RED, 0.8, [0, 0.02 - 8.7, 0])
      fx.draw(
        'mark',
        [at[0], at[1] + 0.05, at[2]],
        0.9 * size,
        RED,
        1,
        [0, 1, 0],
        true,
      )
    }
    if (!there) {
      // Their light still stands over the walls, as it does for everybody.
      if (match.lit && this.mode === 'fight')
        fx.draw('streak', [at[0], 8.7, at[2]], 1.15, GOLD, 0.5, [
          0,
          4.5 - 8.7,
          0,
        ])
      return
    }
    this.moves.tongue(
      match,
      f,
      this.mouth(f, at, size, mine && !this.inBox && !this.beside),
      this.seconds,
      mine && !this.inBox && !this.beside,
    )
    if (f.under) {
      this.moves.tunnel(
        match,
        f,
        at,
        this.seconds,
        mine && !this.inBox && !this.beside,
      )
      if (match.lit && this.mode === 'fight')
        fx.draw('streak', [at[0], 8.7, at[2]], 1.15, GOLD, 0.5, [
          0,
          0.02 - 8.7,
          0,
        ])
      if (!mine || this.inBox || this.beside) this.drawHeap(f, at, size, eye)
      if (mine && this.tabled)
        fx.draw(
          'ring',
          [at[0], drawn(this.arena, at[0], at[2]) + 0.06, at[2]],
          0.95 * size,
          LIME,
          0.9,
          [0, 1, 0],
          true,
          0,
          0.35,
        )
      return
    }
    this.moves.body(
      f,
      at,
      size,
      f.yaw,
      this.seconds,
      mine && !this.inBox && !this.beside,
    )
    // Buddies are nothing but balls with an eye. Your own are drawn small, or they would sit in front of whoever you shoot at.
    const near = mine && !this.inBox && !this.beside ? 0.42 : 1
    for (let i = 0; i < build.buds; i++) {
      const b = budAt(
          { at, id: f.id, size },
          i,
          build.buds,
          match.state.tick + (this.mirror ? this.mirror.fraction : k),
        ),
        flap = Math.sin(this.seconds * 30 + i),
        look = this.own
          .set(this.eyeIn[0] - b[0], this.eyeIn[1] - b[1], this.eyeIn[2] - b[2])
          .normalize(),
        skin = rgb(coatOf(f.coat).skin)
      for (const side of [-1, 1])
        fx.draw(
          'goo',
          [
            b[0] + side * 0.17 * near * Math.cos(f.yaw),
            b[1] + (0.09 + flap * 0.05) * near,
            b[2] - side * 0.17 * near * Math.sin(f.yaw),
          ],
          0.09 * near,
          [0.85, 1, 1],
          0.95,
        )
      fx.draw('ball', b, 0.16 * near, skin)
      fx.draw(
        'ball',
        [
          b[0] + look.x * 0.12 * near,
          b[1] + 0.04 * near + look.y * 0.12 * near,
          b[2] + look.z * 0.12 * near,
        ],
        0.075 * near,
        WHITE,
      )
      fx.draw(
        'ball',
        [
          b[0] + look.x * 0.17 * near,
          b[1] + 0.04 * near + look.y * 0.17 * near,
          b[2] + look.z * 0.17 * near,
        ],
        0.03 * near,
        [0.1, 0.05, 0.15],
      )
      if (match.state.tick >= f.guardAt && build.guard)
        fx.draw('ring', b, 0.27 * near, CYAN, 0.8, null, false, 0, 0.5)
    }
    if (f.cartYaw !== null) this.drawCart(f, at, size, eye, seconds)
    if (mine && !this.inBox && !this.beside) return
    // Which of the little ones is theirs, at a glance.
    if (mine && this.tabled)
      fx.draw(
        'ring',
        [at[0], drawn(this.arena, at[0], at[2]) + 0.06, at[2]],
        0.95 * size,
        LIME,
        0.9,
        [0, 1, 0],
        true,
        0,
        0.35,
      )
    // On a table nothing says how high somebody is but a line down to where they are.
    if (this.tabled) {
      const under = at[1] - drawn(this.arena, at[0], at[2])
      if (under > 0.7)
        fx.draw('streak', at, 0.07, mine ? LIME : WHITE, 0.6, [0, -under, 0])
    }
    figure.grow(
      (this.testing ? f.taken.join() : f.taken.length) + f.weapon + f.coat,
      () => growBody(f.taken, f.coat, f.weapon),
    )
    const speed = Math.hypot(f.velocity[0], f.velocity[2]),
      ahead = f.velocity[0] * Math.sin(f.yaw) + f.velocity[2] * Math.cos(f.yaw)
    figure.stride +=
      (seconds * Math.min(speed, 12) * 1.75 * (ahead < -1 ? -1 : 1)) /
      Math.sqrt(size)
    figure.yaw = was ? turnTo(was.yaw, f.yaw, k) : f.yaw
    figure.hurt = Math.max(0, figure.hurt - seconds * 7)
    figure.squash +=
      ((f.grounded
        ? 1 - 0.34 * crouched(f)
        : 1 + Math.max(-0.12, Math.min(0.16, f.velocity[1] * 0.02))) -
        figure.squash) *
      Math.min(1, seconds * 14)
    if (this.seconds >= figure.glimpse) {
      figure.glimpse = this.seconds + 0.12
      const l = lightAt(this.arena, this.lamps, [at[0], at[1] + 1, at[2]], null)
      figure.light = [l[0] + 0.28, l[1] + 0.28, l[2] + 0.34]
    }
    figure.root.position.set(at[0], at[1], at[2])
    figure.root.rotation.y = figure.yaw
    figure.root.scaling.setAll(size * there)
    // Something this big is heard coming, and seen to land each foot.
    const step = Math.floor(figure.stride / Math.PI)
    if (size > 1.45 && f.grounded && speed > 2 && step !== figure.step) {
      fx.ring([at[0], at[1] + 0.05, at[2]], [0.7, 0.66, 0.8], 0.8 * size, 0.25)
      fx.puff([at[0], at[1] + 0.12, at[2]], [0.6, 0.56, 0.7], 0.18 * size, 0.35)
      this.audio.footfall(at, size)
    }
    figure.step = step
    const burning = tick < f.burnUntil,
      safe = tick < f.safeUntil
    figure.paint(
      this.seconds,
      eye,
      Math.min(1, speed / 7),
      f.pitch,
      f.id * 2,
      [
        figure.hurt,
        tick < f.frozenUntil ? 1.2 : tick < f.chillUntil ? 1 : 0,
        burning ? 1 : 0,
        safe ? 1 : 0,
      ],
      rgb(coatOf(f.coat).trunks),
      fx,
    )
    if (burning && Math.random() < seconds * 26)
      fx.spray(
        'flame',
        [at[0], at[1] + 0.4 + Math.random(), at[2]],
        1,
        EMBER,
        1,
        0.2,
        0.4,
        [0, 1, 0],
        { falls: -3 },
      )
    if (tick < f.frozenUntil)
      for (let i = 0; i < 5; i++) {
        const t = i * 1.26 + f.id
        fx.draw(
          'star',
          [
            at[0] + Math.sin(t) * 0.5 * size,
            at[1] + (0.25 + i * 0.32) * size,
            at[2] + Math.cos(t) * 0.5 * size,
          ],
          0.22 * size,
          [0.72, 0.94, 1],
          0.95,
          null,
          false,
          t,
        )
      }
    if (tick < f.acidUntil && Math.random() < seconds * 14)
      fx.spray(
        'goo',
        [at[0], at[1] + (0.5 + Math.random()) * size, at[2]],
        1,
        LOADS.acid,
        1.4,
        0.09,
        0.5,
        [0, 0.6, 0],
      )
    if (tick < f.slimedUntil)
      fx.draw(
        'splat',
        [at[0], at[1] + 0.03, at[2]],
        0.75 * size,
        LOADS.slime,
        0.9,
        [0, 1, 0],
        true,
        f.id,
        0,
        0.3,
      )
    if (tick < f.blindUntil)
      for (let i = 0; i < 3; i++) {
        const t = f.yaw + (i - 1) * 0.55
        fx.draw(
          'goo',
          [
            at[0] + Math.sin(t) * 0.27 * size,
            at[1] + (1.55 + 0.05 * i) * size,
            at[2] + Math.cos(t) * 0.27 * size,
          ],
          (0.17 - 0.02 * i) * size,
          GOLD,
          1,
          null,
          false,
          i,
        )
      }
    if (f.swollen > 0.15)
      fx.draw(
        'glow',
        [at[0], at[1] + size, at[2]],
        1.5 * size,
        [0.7, 0.4, 1],
        Math.min(0.5, f.swollen * 0.5),
      )
    if (match.lit && this.mode === 'fight') {
      if (!mine || this.inBox)
        fx.draw('streak', [at[0], 8.7, at[2]], 1.15, GOLD, 0.5, [
          0,
          0.02 - 8.7,
          0,
        ])
      fx.draw(
        'ring',
        [at[0], at[1] + 0.05, at[2]],
        1.15,
        GOLD,
        0.8,
        [0, 1, 0],
        true,
        0,
        0.25,
      )
    }
    // A crown for whoever is ahead, so that everybody knows whom to blame.
    if (f === top && f.score > 0 && this.mode === 'fight') {
      const y = at[1] + 2.15 * size + 0.06 * Math.sin(this.seconds * 4)
      fx.draw(
        'star',
        [at[0], y, at[2]],
        0.2,
        GOLD,
        1,
        null,
        false,
        this.seconds * 1.4,
      )
    }
    if (build.guard && !build.buds) return
    if (build.plates && f.plates > 5)
      fx.draw(
        'ring',
        [at[0], at[1] + size, at[2]],
        0.95 * size,
        [0.7, 0.8, 1],
        (0.25 * f.plates) / build.plates,
        null,
        false,
        0,
        0.92,
      )
  }
  /** Where somebody's tongue comes out: for one's own, from just under the picture. */
  private mouth(f: Fighter, at: Vec3, size: number, own: boolean): Vec3 {
    if (own) {
      const {
        eyeIn,
        gaze: { x, y, z },
      } = this
      return [eyeIn[0] + x * 0.3, eyeIn[1] + y * 0.3 - 0.24, eyeIn[2] + z * 0.3]
    }
    return [
      at[0] + Math.sin(f.yaw) * 0.3 * size,
      at[1] + 1.42 * size,
      at[2] + Math.cos(f.yaw) * 0.3 * size,
    ]
  }
  /** What there is to see of somebody under the floor. */
  private drawHeap(f: Fighter, at: Vec3, size: number, eye: Vector3) {
    const { figure, seen } = this.plantedAs('heap', f.id, at, 0.3),
      now = this.seconds,
      up = Math.min(1, (now - seen) * 6),
      left = f.under - this.match.state.tick,
      speed = Math.hypot(f.velocity[0], f.velocity[2])
    this.carts.add('heap' + f.id)
    if (speed > 1)
      figure.yaw = turnTo(
        figure.yaw,
        Math.atan2(f.velocity[0], f.velocity[2]),
        0.25,
      )
    if (now >= figure.glimpse) {
      figure.glimpse = now + 0.12
      const l = lightAt(
        this.arena,
        this.lamps,
        [at[0], at[1] + 0.4, at[2]],
        null,
      )
      figure.light = [l[0] + 0.3, l[1] + 0.3, l[2] + 0.35]
    }
    // It shakes in the last half second, for whoever wants to be somewhere else by then.
    const shake = left < 30 ? 0.05 * Math.sin(now * 80) : 0,
      big = up * (0.75 + 0.35 * size)
    figure.show(true)
    figure.grow('heap' + f.coat, () => growHeap(f.coat))
    figure.stride = now * 9
    figure.root.position.set(at[0] + shake, at[1], at[2])
    figure.root.rotation.set(0, figure.yaw, 0)
    figure.root.scaling.set(big, big * (1 + 0.1 * Math.sin(now * 13)), big)
    figure.paint(
      now,
      eye,
      0.1,
      0,
      f.id,
      [left < 30 && Math.sin(now * 40) > 0 ? 0.6 : 0, 0, 0, 0],
      rgb(coatOf(f.coat).trunks),
      this.fx,
    )
  }
  /** Whoever was there a moment ago: they look like it, and go off. */
  private drawEchoes(eye: Vector3) {
    const { match, fx, seconds: now } = this
    for (const e of match.state.echoes) {
      const owner = match.fighter(e.owner)
      if (!owner) continue
      // One for each owner, so that a body is not grown again for every step they take.
      const kind = `echo${e.owner}-` as const,
        { figure } = this.plantedAs(kind, e.id, e.at, 1),
        left = Math.max(0, e.goesAt - match.state.tick) * DT,
        on = left > 0.15 || Math.sin(now * 90) > 0
      this.carts.add(kind + e.id)
      if (this.lurks(e.owner, e.at, 1)) {
        figure.show(false)
        continue
      }
      figure.show(
        on &&
          !(
            this.behind &&
            e.owner === this.me &&
            Math.hypot(e.at[0] - this.eyeIn[0], e.at[2] - this.eyeIn[2]) < 1
          ),
      )
      figure.grow(owner.taken.join() + owner.weapon + owner.coat, () =>
        growBody(owner.taken, owner.coat, owner.weapon),
      )
      figure.root.position.set(...e.at)
      figure.root.rotation.set(0, e.yaw, 0)
      figure.root.scaling.setAll(
        e.size * (1 + 0.18 * (1 - Math.min(1, left / 0.45))),
      )
      figure.paint(
        now,
        eye,
        0.1,
        0,
        e.id,
        [left < 0.15 ? 1 : 0, 0.6, 0, 1],
        VIOLET,
        fx,
      )
      fx.draw(
        'ring',
        [e.at[0], e.at[1] + 0.05, e.at[2]],
        0.5 + 3.4 * left,
        e.owner === this.me ? LIME : RED,
        0.9,
        [0, 1, 0],
        true,
        0,
        0.3,
      )
    }
  }
  /** A person's name over their head. A bot has none, and a wall hides it like the rest of them. */
  private tag(f: Fighter, on: boolean, scale: number) {
    let tag = this.tags.get(f.id)
    if (!tag && on) {
      tag = new Board(this.scene, 'tag-' + f.id, TAG, 1.1, false)
      tag.mesh.parent = this.root
      this.tags.set(f.id, tag)
    }
    tag?.mesh.setEnabled(on)
    if (!tag || !on) return
    tag.paint(f.name + f.coat, (c) => paintTag(c, f.name, f.coat))
    tag.mesh.position.set(f.at[0], f.at[1] + 2.1 * scale + 0.28, f.at[2])
    const { eyeIn } = this,
      dx = f.at[0] - eyeIn[0],
      dy = tag.mesh.position.y - eyeIn[1],
      dz = f.at[2] - eyeIn[2]
    tag.mesh.rotation.set(
      -Math.atan2(dy, Math.hypot(dx, dz)),
      Math.atan2(dx, dz),
      0,
    )
  }
  /** Somebody's pushcart, in front of them and on its own way round. Yours too: it is the one gun nobody holds. */
  private drawCart(
    f: Fighter,
    at: Vec3,
    size: number,
    eye: Vector3,
    seconds: number,
  ) {
    const now = this.seconds,
      big = 0.6 + 0.4 * size,
      yaw = f.cartYaw!,
      way: Vec3 = [Math.sin(yaw), 0, Math.cos(yaw)],
      cart = this.plantedAs('cart', f.id, at, 0.8),
      drum = this.plantedAs('drum', f.id, at, 0.8),
      wheels = this.plantedAs('wheels', f.id, at, 0.3),
      { tick } = this.match.state
    this.carts
      .add('cart' + f.id)
      .add('drum' + f.id)
      .add('wheels' + f.id)
    // Up against a wall it is pulled in as far as it takes.
    const out =
      Math.min(
        CART.reach * big,
        Math.max(
          1.1 * big,
          this.arena.trace(
            [at[0], at[1] + 0.8 * big, at[2]],
            way,
            CART.reach * big + 0.15,
          ).distance - 0.1,
        ),
      ) -
      0.5 * big
    const rolls = (f.velocity[0] * way[0] + f.velocity[2] * way[2]) * seconds,
      spin = Math.min(1, f.heldFor / 30),
      shake = spin * 0.006 * Math.sin(now * 90),
      spot: Vec3 = [
        at[0] + way[0] * out,
        at[1] + Math.abs(Math.sin(cart.figure.stride * 1.7)) * 0.015,
        at[2] + way[2] * out,
      ]
    cart.figure.stride += rolls
    drum.figure.stride += spin * 26 * seconds
    if (now >= cart.figure.glimpse) {
      cart.figure.glimpse = now + 0.12
      const l = lightAt(
        this.arena,
        this.lamps,
        [spot[0], spot[1] + 0.8, spot[2]],
        null,
      )
      cart.figure.light =
        drum.figure.light =
        wheels.figure.light =
          [l[0] + 0.3, l[1] + 0.3, l[2] + 0.35]
    }
    const tilt = Math.max(
        CART.tilt[0],
        Math.min(CART.tilt[1], Math.asin(Math.max(-1, Math.min(1, f.aim[1])))),
      ),
      state: [number, number, number, number] = [
        0,
        tick < f.frozenUntil ? 1.2 : 0,
        tick < f.burnUntil ? 1 : 0,
        tick < f.safeUntil ? 1 : 0,
      ],
      trunks = rgb(coatOf(f.coat).trunks)
    for (const { figure } of [cart, drum, wheels]) figure.show(true)
    cart.figure.grow('cart' + f.coat + f.taken.join(), () =>
      growCart(f.taken, f.coat),
    )
    drum.figure.grow('drum' + f.taken.join(), () => growDrum(f.taken))
    wheels.figure.grow('wheels' + f.coat, () => growWheels(f.coat))
    // It leans out of a turn, being top-heavy.
    cart.figure.root.position.set(spot[0], spot[1] + shake, spot[2])
    cart.figure.root.rotation.set(0, yaw, -f.cartTurn * 0.05)
    cart.figure.root.scaling.setAll(big)
    drum.figure.root.position.set(
      spot[0] + way[0] * DRUM.ahead * big,
      spot[1] + shake + DRUM.high * big,
      spot[2] + way[2] * DRUM.ahead * big,
    )
    drum.figure.root.rotation.set(-tilt, yaw, drum.figure.stride)
    drum.figure.root.scaling.setAll(big)
    wheels.figure.root.position.set(spot[0], spot[1] + 0.3 * big, spot[2])
    wheels.figure.root.rotation.set(cart.figure.stride / 0.3 / big, yaw, 0)
    wheels.figure.root.scaling.setAll(big)
    wheels.figure.paint(now, eye, 0, 0, f.id, state, trunks, this.fx)
    cart.figure.paint(now, eye, 0.1, 0, f.id, state, trunks, this.fx)
    drum.figure.paint(now, eye, 0, 0, f.id, state, trunks, this.fx)
    // Turned right round, it says so.
    if (Math.abs(f.cartTurn) > 1 && now > cart.figure.step) {
      cart.figure.step = now + 5 + Math.random() * 4
      this.audio.moo(f.id === this.me ? null : spot)
    }
  }
  /** The figure for something planted. One that is gone is grown again for the next. */
  private plantedAs(
    kind:
      Planted | 'slab' | 'cart' | 'drum' | 'wheels' | 'heap' | `echo${number}-`,
    id: number,
    at: Vec3,
    up: number,
  ) {
    const key = kind + id
    let known = this.planted.get(key)
    if (known) return known
    const spare = [...this.planted].find(
      ([old, { seen }]) => seen < 0 && old.startsWith(kind),
    )
    if (spare) {
      this.planted.delete(spare[0])
      known = spare[1]
    } else
      known = {
        figure: new Figure(
          this.scene,
          this.root,
          this.home,
          'planted-' + this.planted.size,
        ),
        seen: 0,
        at: [...at],
      }
    known.seen = this.seconds
    known.at = [...at]
    known.figure.squash = 1
    this.planted.set(key, known)
    const l = lightAt(this.arena, this.lamps, [at[0], at[1] + up, at[2]], null)
    known.figure.light = [l[0] + 0.3, l[1] + 0.3, l[2] + 0.35]
    return known
  }
  private drawPlanted(eye: Vector3, seconds: number) {
    const { match, fx, seconds: now } = this,
      { state } = match,
      there = this.carts
    this.carts = new Set()
    const yours = (at: Vec3, size: number) =>
      fx.draw(
        'mark',
        [at[0], at[1] + 0.03, at[2]],
        size,
        LIME,
        0.7,
        [0, 1, 0],
        true,
      )
    for (const t of state.turrets) {
      const owner = match.fighter(t.owner)!,
        known = this.plantedAs('turret', t.id, t.at, 0.8),
        { figure, seen } = known,
        up = Math.min(1, (now - seen) * 3)
      there.add('turret' + t.id)
      if (this.lurks(owner.id, t.at, 0.8)) {
        figure.show(false)
        continue
      }
      if (!up) figure.yaw = t.yaw
      figure.show(true)
      figure.grow('turret' + owner.coat, () => growTurret(owner.coat))
      figure.yaw = turnTo(figure.yaw, t.yaw, 0.25)
      figure.root.position.set(t.at[0], t.at[1], t.at[2])
      figure.root.rotation.set(0, figure.yaw, 0)
      figure.root.scaling.setAll(up * (1 + 0.25 * Math.sin(up * Math.PI)))
      figure.paint(
        now,
        eye,
        0.2,
        0,
        t.id,
        [0, 0, 0, 0],
        rgb(coatOf(owner.coat).trunks),
        fx,
      )
      if (owner.id === this.me) yours(t.at, 0.7)
    }
    for (const c of state.cubes) {
      const owner = match.fighter(c.owner)!,
        known = this.plantedAs('cube', c.id, c.at, 0.6),
        { figure, seen } = known,
        up = Math.min(1, (now - seen) * 2.5),
        tone = rgb(coatOf(owner.coat).skin)
      there.add('cube' + c.id)
      if (this.lurks(owner.id, c.at, 0.6)) {
        figure.show(false)
        known.at = [...c.at]
        continue
      }
      if (!up) figure.yaw = c.yaw
      figure.show(true)
      figure.grow('cube' + owner.coat, () => growCube(owner.coat))
      // It heaves itself along: long and flat, then up and short, and it leaves a trail.
      const beat = now * 5 + c.id,
        moves = state.tick >= c.armsAt && !c.goesAt ? 1 : 0,
        was = Math.floor(figure.stride / Math.PI)
      figure.stride = beat
      figure.squash =
        1 +
        moves * 0.13 * Math.sin(beat) +
        (c.goesAt ? 0.3 * Math.sin(now * 60) : 0)
      const k =
        Math.hypot(c.at[0] - known.at[0], c.at[2] - known.at[2]) > 3
          ? 1
          : 1 - Math.exp(-seconds * 14)
      known.at = lerp3(known.at, c.at, k)
      figure.yaw = turnTo(figure.yaw, c.yaw, 1 - Math.exp(-seconds * 5))
      const [x, y, z] = known.at
      if (moves && was !== Math.floor(beat / Math.PI)) {
        fx.splat([x, y, z], [0, 1, 0], 0.62, [
          tone[0] * 0.6,
          tone[1] * 0.6,
          tone[2] * 0.6,
        ])
        this.audio.ooze(known.at)
        const l = lightAt(this.arena, this.lamps, [x, y + 0.6, z], null)
        figure.light = [l[0] + 0.3, l[1] + 0.3, l[2] + 0.35]
      }
      figure.root.position.set(x, y, z)
      figure.root.rotation.set(0, figure.yaw, 0)
      figure.root.scaling.setAll(up * (1 + 0.3 * Math.sin(up * Math.PI)))
      figure.paint(
        now,
        eye,
        0,
        0,
        c.id,
        [c.goesAt ? 1 : 0, 0, 0, 0],
        c.owner === this.me ? LIME : [1, 0.35, 0.3],
        fx,
      )
      if (owner.id === this.me) yours(known.at, 1.05)
      else
        fx.draw(
          'glow',
          [x, y + 0.06, z],
          1.25,
          RED,
          0.3 + 0.15 * Math.sin(now * 6),
          [0, 1, 0],
          true,
        )
    }
    for (const t of state.traps) {
      const owner = match.fighter(t.owner)!,
        { figure, seen } = this.plantedAs('trap', t.id, t.at, 0.4),
        up = Math.min(1, (now - seen) * 3),
        [x, y, z] = t.normal,
        flat = y > 0
      there.add('trap' + t.id)
      if (
        this.lurks(
          owner.id,
          [t.at[0] + x * 0.3, t.at[1] + y * 0.3, t.at[2] + z * 0.3],
          0,
        )
      ) {
        figure.show(false)
        continue
      }
      figure.show(true)
      figure.grow('trap' + owner.coat, () => growTrap(owner.coat))
      // Shut the moment it bites, then it chews, and only a mouth that is wide open will bite again.
      const age = (state.tick - t.bitAt) * DT,
        shut =
          age < TRAP.chews
            ? age < 0.5
              ? 1
              : 0.55 + 0.25 * Math.sin(age * 16)
            : 0,
        open = age < TRAP.chews ? 0 : Math.min(1, (age - TRAP.chews) * 3),
        gape = 1 + 0.06 * Math.sin(now * 3 + t.id),
        wide =
          (flat ? 1.45 : 1.05) *
          (t.small ? 0.55 : 1) *
          up *
          lerp(0.62, gape, open)
      if (!flat) {
        figure.yaw = Math.atan2(x, z)
        figure.root.rotation.set(Math.PI / 2, figure.yaw, 0)
      } else if (now === seen) {
        figure.yaw = owner.yaw + Math.PI
        figure.root.rotation.set(0, figure.yaw, 0)
      }
      figure.root.position.set(t.at[0], t.at[1], t.at[2])
      figure.root.scaling.set(
        wide,
        up * (t.small ? 0.6 : 1) * (1 + 0.7 * shut) * (flat ? 1.3 : 1),
        wide * lerp(1, 0.45, shut),
      )
      figure.paint(
        now,
        eye,
        0.1,
        0,
        t.id,
        [age < 0.15 ? 1 : 0, 0, 0, 0],
        rgb(coatOf(owner.coat).trunks),
        fx,
      )
      const ready = state.tick >= t.armsAt && open >= 1
      // What it feels with: a thread right across the lane, or the edge of what it can reach.
      if (ready && !flat) {
        const wet = 0.35 + 0.12 * Math.sin(now * 5 + t.id),
          far = t.line - 0.02
        fx.draw(
          'streak',
          [t.at[0] + x * far, t.at[1], t.at[2] + z * far],
          0.035,
          owner.id === this.me ? LIME : PINK,
          wet + 0.2,
          [-x * far, 0, -z * far],
        )
        fx.draw(
          'glow',
          [t.at[0] + x * 0.12, t.at[1], t.at[2] + z * 0.12],
          0.4,
          PINK,
          wet,
        )
      }
      if (ready && flat)
        fx.draw(
          'ring',
          [t.at[0], t.at[1] + 0.04, t.at[2]],
          TRAP.gape,
          owner.id === this.me ? LIME : PINK,
          0.3,
          [0, 1, 0],
          true,
          0,
          0.5,
        )
      if (owner.id === this.me && !flat)
        fx.draw(
          'mark',
          [t.at[0] + x * 0.03, t.at[1], t.at[2] + z * 0.03],
          0.62,
          LIME,
          0.7,
          t.normal,
          true,
        )
    }
    for (const b of state.slabs) {
      const owner = match.fighter(b.owner)!,
        { figure, seen, at } = this.plantedAs('slab', b.id, b.at, 0.2),
        age = now - seen,
        wide = slabWide(
          b,
          state.tick + (this.mirror ? this.mirror.fraction : 1),
        )
      there.add('slab' + b.id)
      figure.show(true)
      figure.grow('slab' + owner.coat + b.spring, () =>
        growSlab(owner.coat, b.spring),
      )
      // It lands, wobbles, and rises when there is more of it.
      at[1] += (b.at[1] - at[1]) * (1 - Math.exp(-seconds * 9))
      const wobble = 1 + 0.3 * Math.exp(-age * 4) * Math.sin(age * 22),
        thick = Math.max(0.2, b.thick) * wobble
      figure.root.position.set(b.at[0], at[1], b.at[2])
      figure.root.rotation.set(0, b.id, 0)
      figure.root.scaling.set(
        wide / Math.sqrt(wobble),
        thick,
        wide / Math.sqrt(wobble),
      )
      figure.paint(
        now,
        eye,
        0.1,
        0,
        b.id,
        [0, 0, 0, 0],
        owner.id === this.me ? LIME : rgb(coatOf(owner.coat).trunks),
        fx,
      )
      if (b.slime && owner.id !== this.me)
        fx.draw(
          'ring',
          [b.at[0], at[1] + 0.05, b.at[2]],
          wide * 0.95,
          LOADS.slime,
          0.5,
          [0, 1, 0],
          true,
          0,
          0.6,
        )
      if (owner.id === this.me)
        yours([b.at[0], at[1] + 0.03, b.at[2]], Math.min(0.9, wide * 0.6))
    }
    for (const [key, known] of this.planted)
      if (!there.has(key) && known.seen >= 0) {
        known.figure.show(false)
        known.seen = -1
      }
    // Where a trap would go, while that is what the button plants next: this is how a wall gets one.
    const f = this.fighter,
      next =
        f?.alive &&
        !this.inBox &&
        this.mode === 'fight' &&
        state.phase === 'live'
          ? match.plants(f)
          : null
    if (f && next?.kind === 'trap' && state.tick >= next.at) {
      const { at, normal } = match.trapAt(f, this.input.muzzle)
      fx.draw(
        'ring',
        [
          at[0] + normal[0] * 0.04,
          at[1] + normal[1] * 0.04,
          at[2] + normal[2] * 0.04,
        ],
        0.36 + 0.04 * Math.sin(now * 8),
        LIME,
        0.55,
        normal,
        true,
        0,
        0.5,
      )
    }
  }
  /** Something on its way down from the ceiling, and a ring on the floor where that will be. */
  private drawMeteor(s: Shot, k: number) {
    const { fx } = this,
      back = (1 - k) * DT,
      at: Vec3 = [
        s.at[0] - s.velocity[0] * back,
        s.at[1] - s.velocity[1] * back,
        s.at[2] - s.velocity[2] * back,
      ],
      floor = this.arena.floor(at[0], at[2], 0.1, at[1]),
      left = Math.max(0, at[1] - floor) / 8,
      size = s.size * 0.53
    fx.draw(
      'streak',
      [at[0], at[1] + 3.2, at[2]],
      size * 1.5,
      EMBER,
      1,
      [0, -3.2, 0],
    )
    fx.draw('glow', at, size + 1, EMBER, 0.9)
    fx.draw(
      'flame',
      [at[0], at[1] + size * 0.5, at[2]],
      size * 1.9,
      EMBER,
      1,
      null,
      false,
      0,
      0.1,
      (s.id % 13) / 13,
    )
    fx.draw('ball', at, size, [0.5, 0.2, 0.16])
    fx.draw(
      'ring',
      [at[0], floor + 0.05, at[2]],
      0.5 + 1.7 * left,
      RED,
      1,
      [0, 1, 0],
      true,
      0,
      0.3,
    )
    fx.draw('mark', [at[0], floor + 0.04, at[2]], 0.6, RED, 1, [0, 1, 0], true)
  }
  /** What lies about: mines, fires, jars and springs. */
  private drawPlaces(now: number) {
    const {
      fx,
      match: { state },
    } = this
    for (const m of state.mines) {
      if (this.lurks(m.owner, m.at, 0.3)) continue
      const owner = this.match.fighter(m.owner)!,
        tone = rgb(coatOf(owner.coat).skin),
        armed = state.tick >= m.armsAt,
        blink = m.goesAt
          ? Math.sin(now * 60) > 0
          : Math.sin(now * 6 + m.id) > 0.55,
        [x, y, z] = m.at
      fx.draw(
        'splat',
        [x, y + 0.02, z],
        0.52,
        tone,
        1,
        [0, 1, 0],
        true,
        m.id,
        0,
        (m.id % 17) / 17,
      )
      fx.draw('ball', [x, y + 0.14, z], 0.19, [
        tone[0] * 0.7,
        tone[1] * 0.7,
        tone[2] * 0.7,
      ])
      fx.draw(
        'ball',
        [x, y + 0.3, z],
        0.07,
        armed && blink ? RED : [0.3, 0.1, 0.15],
      )
      if (armed && blink) fx.draw('glow', [x, y + 0.32, z], 0.55, RED, 0.8)
      // Whose it is should never be a question of colour alone: yours has a ring round it.
      if (m.owner === this.me)
        fx.draw('mark', [x, y + 0.03, z], 0.62, LIME, 0.9, [0, 1, 0], true)
    }
    for (const p of state.puddles)
      drawPuddle(fx, p, state.tick, now, this.immersive)
    for (const h of state.holes) {
      // It turns, it drinks, and it shuts just before it goes.
      const age = (state.tick - h.opened) * DT,
        wide =
          Math.min(1, age * 5) * Math.min(1, (h.until - state.tick) * DT * 5),
        [x, y, z] = h.at
      fx.draw('ball', h.at, 0.62 * wide, [0.05, 0.02, 0.09])
      fx.draw('glow', h.at, 2.6 * wide, CYAN, 0.8)
      for (let i = 0; i < 3; i++) {
        const k = (now * 1.4 + i / 3) % 1
        fx.draw(
          'ring',
          h.at,
          (0.5 + (1 - k) * HOLE.reach * 0.42) * wide,
          i % 2 ? CYAN : LIME,
          0.75 * k,
          null,
          false,
          now * 3 + i,
          0.55,
        )
      }
      for (let i = 0; i < 9; i++) {
        const k = (now * 0.9 + i * 0.117) % 1,
          t = i * 2.4 + k * 5,
          d = (1 - k) * 3.4 * wide
        fx.draw(
          'goo',
          [
            x + Math.sin(t) * d,
            y + Math.sin(i * 1.7) * d * 0.4,
            z + Math.cos(t) * d,
          ],
          0.05 + 0.1 * (1 - k),
          i % 3 ? CYAN : LIME,
        )
      }
    }
    this.arena.jars.forEach(([x, y, z], i) => {
      if (state.tick < state.jars[i]!) return
      const h = y + 0.62 + 0.07 * Math.sin(now * 2.4 + i)
      fx.draw('glow', [x, h, z], 0.9, PINK, 0.6)
      fx.draw('ball', [x, h, z], 0.24, PINK)
      fx.draw('goo', [x, h + 0.27, z], 0.1, [1, 0.9, 0.7])
    })
    this.arena.springs.forEach(([x, y, z], i) => {
      for (let n = 0; n < 2; n++) {
        const t = (now * 0.9 + n / 2 + i * 0.3) % 1
        fx.draw(
          'ring',
          [x, y + 0.3 + t * 1.3, z],
          0.62 * (1 - t * 0.4),
          CYAN,
          0.7 * (1 - t),
          [0, 1, 0],
          true,
          0,
          0.55,
        )
      }
    })
  }
  /** The arm that shoots, what it points at, and in a headset a line to it. */
  private get softMotion() {
    return (
      this.options.calm ||
      this.host.gentle() ||
      this.reducedMotion?.matches === true
    )
  }
  private drawOwn(camera: Camera, eye: Vector3, seconds: number) {
    const { fighter, fx, arm, home } = this,
      up =
        !!fighter?.alive &&
        !this.inBox &&
        this.mode === 'fight' &&
        !(this.testing?.open && !this.immersive),
      hand = this.immersive
        ? this.hands.find((h) => h.side === this.shooting)
        : undefined
    this.kick = Math.max(0, this.kick - seconds * 9)
    const kick = this.softMotion || this.immersive ? 0 : this.kick * 0.35
    const show = this.tabled
      ? false
      : fighter?.under && !this.inBox
        ? false
        : this.immersive
          ? !!hand && (up || this.inBox)
          : up && !this.behind
    arm.node.setEnabled(show)
    arm.figure.show(show)
    if (show) {
      const taken = fighter?.taken ?? [],
        weapon = fighter?.weapon ?? 'gel',
        coat = fighter?.coat ?? this.setup.coat
      arm.figure.grow(
        (this.testing ? taken.join() : taken.length) + weapon + coat,
        () => growOwnArm(taken, coat, weapon),
      )
      if (hand) {
        arm.node.parent = null
        arm.node.position
          .copyFrom(hand.at)
          .addInPlace(hand.point.scale(-0.02 - kick * 0.05))
        arm.node.rotationQuaternion = Quaternion.FromLookDirectionLH(
          hand.point,
          Vector3.Up(),
        )
        arm.node.scaling.setAll(
          0.8 *
            Math.max(
              0.55,
              Math.min(1.6, fighter && !this.inBox ? fighter.size : 1),
            ),
        )
      } else {
        arm.node.parent = camera
        arm.node.rotationQuaternion = null
        arm.node.position.set(0.27, -0.235, 0.5 - kick * 0.07)
        arm.node.rotation.set(-0.07 - kick * 0.16, -0.17, 0)
        arm.node.scaling.setAll(0.7)
      }
      if (this.seconds >= arm.figure.glimpse) {
        arm.figure.glimpse = this.seconds + 0.12
        const l = lightAt(
          this.arena,
          this.lamps,
          [eye.x - home.x, Math.min(8.5, eye.y - home.y), eye.z - home.z],
          null,
        )
        arm.figure.light = [l[0] + 0.4, l[1] + 0.4, l[2] + 0.45]
      }
      const { tick } = this.match.state
      arm.figure.paint(
        this.seconds,
        eye,
        0,
        0,
        1,
        [
          0,
          fighter && tick < fighter.frozenUntil
            ? 1.2
            : fighter && tick < fighter.chillUntil
              ? 1
              : 0,
          fighter && tick < fighter.burnUntil ? 1 : 0,
          fighter && tick < fighter.safeUntil && !this.inBox ? 1 : 0,
        ],
        rgb(coatOf(coat).trunks),
        fx,
      )
    }
    if (!up && !(this.inBox && hand)) return
    if (this.tabled) {
      // A line from the hand to what it points at, and the mark there.
      const { aimed } = this,
        on = this.seconds < this.marked.until
      if (!aimed || !hand) return
      const { from, at } = aimed,
        wide = 0.0025 / TABLE.scale,
        tone = on ? (this.marked.fell ? RED : GOLD) : aimed.body ? GOLD : LIME
      fx.draw(
        'streak',
        at,
        wide,
        this.triggers[hand.side] ? LIME : WHITE,
        0.5,
        [from[0] - at[0], from[1] - at[1], from[2] - at[2]],
      )
      fx.draw(
        'mark',
        [at[0], at[1] + 0.06, at[2]],
        on ? 0.75 : 0.5,
        tone,
        1,
        aimed.body ? null : [0, 1, 0],
        !aimed.body,
      )
      // Where a pushcart points by now, which is not where the hand does.
      if (up && fighter!.cartYaw !== null) {
        const cart = this.match.cartAim(fighter!, this.input.muzzle),
          hit = this.arena.trace(cart.from, cart.way, 24)
        fx.draw('ring', hit.at, 0.6, GOLD, 0.95, null, false, 0, 0.35)
      }
      return
    }
    const from: Vec3 = hand
        ? [hand.at.x - home.x, hand.at.y - home.y, hand.at.z - home.z]
        : [eye.x - home.x, eye.y - home.y, eye.z - home.z],
      way: Vec3 = hand
        ? [hand.point.x, hand.point.y, hand.point.z]
        : wayOf(this.yaw, this.pitch)
    const goal =
      this.behind && fighter
        ? aimFrom(
            this.arena,
            [
              fighter.at[0],
              fighter.at[1] + BODY.eyes * fighter.size,
              fighter.at[2],
            ],
            this.behind,
            this.targets([
              fighter.at[0],
              fighter.at[1] + BODY.eyes * fighter.size,
              fighter.at[2],
            ]),
            40,
          )
        : null
    const far = goal
        ? Math.hypot(goal[0] - from[0], goal[1] - from[1], goal[2] - from[2])
        : this.inBox
          ? this.pointFar(from, way)
          : this.arena.trace(from, way, 40).distance,
      off = hand
        ? far
        : Math.min(far, this.behind ? this.behind.back + 7 : 7) * 0.96,
      at: Vec3 = [
        from[0] + way[0] * off,
        from[1] + way[1] * off,
        from[2] + way[2] * off,
      ],
      size = hand ? 0.05 + far * 0.012 : off * 0.017
    if (hand)
      fx.draw(
        'streak',
        at,
        0.012,
        this.triggers[hand.side] ? LIME : WHITE,
        0.55,
        [from[0] - at[0], from[1] - at[1], from[2] - at[2]],
      )
    const marked = this.seconds < this.marked.until
    fx.draw(
      'mark',
      at,
      size * (marked ? 1.7 : 1),
      marked ? (this.marked.fell ? RED : GOLD) : LIME,
      1,
    )
    // A crouch, winding up: the ring is round the mark when there is no more of it to come.
    const wound = up ? crouched(fighter!) : 0
    if (wound)
      fx.draw(
        'ring',
        at,
        size * (4.2 - 2.6 * wound),
        wound < 1 ? CYAN : GOLD,
        0.5 + 0.5 * wound,
        null,
        false,
        0,
        0.35,
      )
    // The hand that shoots is not where the picture is: a red mark where a corner is in its way.
    if (goal && fighter && fighter.cartYaw === null) {
      const m = this.input.muzzle,
        hold: Vec3 = [
          fighter.at[0] + m[0],
          fighter.at[1] + m[1],
          fighter.at[2] + m[2],
        ],
        dx = goal[0] - hold[0],
        dy = goal[1] - hold[1],
        dz = goal[2] - hold[2],
        gap = Math.hypot(dx, dy, dz) || 1,
        stop = this.arena.trace(hold, [dx / gap, dy / gap, dz / gap], gap)
      if (stop.hit && stop.distance < gap - 1)
        fx.draw(
          'mark',
          [
            stop.at[0] + stop.normal[0] * 0.05,
            stop.at[1] + stop.normal[1] * 0.05,
            stop.at[2] + stop.normal[2] * 0.05,
          ],
          0.13,
          RED,
          1,
        )
    }
    // A pushcart has a mind of its own: this is where it points by now, and the gold closes in on the green.
    if (up && fighter!.cartYaw !== null) {
      const cart = this.match.cartAim(fighter!, this.input.muzzle),
        hit = this.arena.trace(cart.from, cart.way, 24),
        off = Math.hypot(
          hit.at[0] - eye.x + home.x,
          hit.at[1] - eye.y + home.y,
          hit.at[2] - eye.z + home.z,
        ),
        far = Math.min(
          off * 0.88,
          hand ? 99 : this.behind ? this.behind.back + 6 : 3,
        ),
        k = far / off,
        near: Vec3 = [eye.x - home.x, eye.y - home.y, eye.z - home.z].map(
          (v, i) => v + (hit.at[i]! - v) * k,
        ) as Vec3
      fx.draw(
        'ring',
        near,
        0.012 + far * 0.036,
        GOLD,
        0.95,
        null,
        false,
        0,
        0.35,
      )
    }
    if (marked)
      fx.draw(
        'star',
        at,
        size * (this.marked.fell ? 2 : 1.1),
        this.marked.fell ? RED : GOLD,
        0.9,
        null,
        false,
        this.seconds * 9,
      )
  }
  private pointFar(from: Vec3, way: Vec3) {
    const z = this.console.mesh.position.z
    return way[2] > 0.05
      ? Math.min(8, Math.max(0.3, (z - from[2]) / way[2]))
      : 3
  }

  /** The three who somebody could become, their cards, and the console. */
  private drawBox(eye: Vector3) {
    const { cards, console, fighter, spot } = this,
      fight = this.mode === 'fight' && !this.fitting,
      choosing = fight && this.inBox && !!fighter?.offer.length,
      page: ConsolePage = this.fitting
        ? 'fit'
        : this.mode === 'result'
          ? 'result'
          : this.page,
      { link } = this
    cards.mesh.setEnabled(choosing)
    this.quit.mesh.setEnabled(fight && this.inBox)
    this.fit.mesh.setEnabled(fight && this.inBox && this.immersive)
    console.mesh.setEnabled(this.inBox && !fight)
    // Comfort is a pull away in a headset between two rounds as well.
    const beside = this.immersive ? 0.5 : 0
    for (const [b, x] of [
      [this.quit, -beside],
      [this.fit, beside],
    ] as const)
      b.mesh.position.set(x, BOX.floor + 0.4, spot[2] + 2.3)
    this.choices.forEach((figure, i) => {
      const id = choosing ? fighter!.offer[i] : undefined
      figure.show(!!id)
      if (!id || !fighter) return
      const on = this.pointed === 'card-' + i,
        taken = [...fighter.taken, id],
        weapon = mutationOf(id).weapon ?? fighter.weapon
      figure.grow(taken.join() + weapon, () =>
        growBody(taken, fighter.coat, weapon),
      )
      figure.root.rotation.y =
        Math.PI +
        (on
          ? Math.sin(this.seconds * 3) * 0.5
          : Math.sin(this.seconds * 1.1 + i) * 0.25)
      figure.root.scaling.setAll(
        (1 +
          (this.match.build({ ...fighter, id: -10 - i, taken }).scale - 1) *
            0.45) *
          (on ? 1.05 : 1) *
          0.86,
      )
      figure.stride = this.seconds * 7
      figure.paint(
        this.seconds,
        eye,
        on ? 0.7 : 0.12,
        0,
        i,
        [0, 0, 0, 0],
        rgb(FAMILIES[mutationOf(id).family].color),
        this.fx,
      )
      const at: Vec3 = [(i - 1) * 1.57, BOX.floor + 1.4, spot[2] + 3.6]
      this.fx.draw(
        'glow',
        at,
        on ? 2.1 : 1.4,
        rgb(FAMILIES[mutationOf(id).family].color),
        on ? 0.8 : 0.4,
      )
    })
    if (!this.inBox) return
    // What a mouse, a key's owner or a hand points at.
    const { from, way, hand } = this.pointing(eye)
    let pointed: string | null = null
    if (fight) {
      const t = (cards.mesh.position.z - from[2]) / way[2],
        x = from[0] + way[0] * t,
        y = from[1] + way[1] * t
      if (
        choosing &&
        t > 0 &&
        Math.abs(x) < cards.wide / 2 &&
        y > BOX.floor + 0.62 &&
        y < BOX.floor + 3.1
      )
        pointed = 'card-' + Math.min(2, Math.floor((x / cards.wide + 0.5) * 3))
      else if (
        t > 0 &&
        Math.abs(x) < 0.5 + beside &&
        y > BOX.floor + 0.15 &&
        y < BOX.floor + 0.62
      )
        pointed = beside && x > 0 ? 'fit' : 'quit'
    } else if (console.mesh.isEnabled()) {
      const p = console.mesh.position,
        t = (p.z - from[2]) / way[2],
        x = (from[0] + way[0] * t - p.x) / console.wide + 0.5,
        y = 0.5 - (from[1] + way[1] * t - p.y) / console.tall
      if (t > 0)
        pointed = buttonAt(
          page,
          x * CONSOLE.width,
          y * CONSOLE.height,
          this.rows,
        )
    }
    pointed = this.chosen ?? pointed
    // Pressed is what is pointed at now, not what was a moment ago or by the other hand.
    if (this.pulling) {
      this.pulling = false
      this.wants.press = pointed ?? ''
    }
    if (pointed !== this.pointed) {
      this.pointed = pointed
      if (pointed && hand) this.host.haptic(hand.side, 0.15)
    }
    const plain = !this.immersive,
      enter = this.hold === 'keys'
    if (fight) {
      const label =
        this.mirror && !this.boss ? 'LEAVE THE MATCH' : 'END THE MATCH'
      this.quit.paint(label + (pointed === 'quit'), (c) =>
        paintQuit(c, pointed === 'quit', label),
      )
      if (!plain)
        this.fit.paint('fit' + (pointed === 'fit'), (c) =>
          paintQuit(c, pointed === 'fit', 'COMFORT'),
        )
      const left = this.match.hurry,
        key =
          (this.immersive
            ? 'POINT AND PULL'
            : this.hold === 'touch'
              ? 'TAP TO GROW'
              : 'PRESS #') +
          (left < 60 ? ' \u00b7 ' + Math.max(0, Math.ceil(left)) + ' S' : '')
      if (choosing)
        cards.paint(
          fighter!.offer.join() + fighter!.taken.length + this.pointed + key,
          (c) =>
            paintCards(
              c,
              fighter!.offer,
              fighter!.taken,
              this.pointed?.startsWith('card-')
                ? Number(this.pointed.slice(5))
                : null,
              key,
              this.hold === 'pad' ? ['X', 'Y', 'B'] : undefined,
            ),
        )
    } else if (page === 'fit')
      console.paint('fit' + JSON.stringify(this.options) + this.pointed, (c) =>
        paintFit(c, this.options, this.pointed),
      )
    else if (page === 'hall')
      console.paint(
        this.hold +
          'hall' +
          JSON.stringify(link.tables) +
          link.state +
          link.refusal +
          this.pointed +
          this.immersive,
        (c) =>
          paintHall(
            c,
            link.tables,
            link.state,
            link.refusal,
            this.pointed,
            plain,
            enter,
          ),
      )
    else if (page === 'lobby') {
      const { table } = link
      const friends = this.host.friends?.() ?? null
      if (table)
        console.paint(
          this.hold +
            this.options.view +
            'lobby' +
            JSON.stringify([table, friends]) +
            link.refusal +
            this.pointed +
            this.immersive,
          (c) =>
            paintLobby(
              c,
              table,
              link.refusal,
              this.options.view,
              this.pointed,
              plain,
              enter,
              friends,
            ),
        )
    } else if (page === 'setup')
      console.paint(
        this.hold +
          this.options.view +
          'setup' +
          JSON.stringify(this.setup) +
          this.pointed +
          this.immersive,
        (c) =>
          paintSetup(
            c,
            this.setup,
            this.options.view,
            this.pointed,
            plain,
            enter,
          ),
      )
    else {
      const { state } = this.match,
        rows = this.match.standings().map((f) => ({
          name: f.name,
          coat: f.coat,
          score: f.score,
          splats: f.splats,
          best: f.best,
          taken: f.taken,
          you: f.id === this.me,
        })),
        among = this.mirror ? (this.boss ? 'host' : 'guest') : null
      console.paint(
        this.hold +
          'result' +
          state.seed +
          this.pointed +
          this.immersive +
          among +
          rows.map((r) => r.score).join(),
        (c) =>
          paintResult(
            c,
            state.winner === this.me,
            state.winner === null ? null : this.name(state.winner),
            rows,
            this.match.seconds,
            this.pointed,
            plain,
            among,
            enter,
          ),
      )
    }
  }
  /** What a mouse, straight ahead or a hand points along. */
  private pointing(eye: Vector3) {
    const { home } = this,
      hand = this.immersive
        ? this.hands.find((h) => h.side === this.shooting)
        : undefined
    let from: Vec3 = [eye.x - home.x, eye.y - home.y, eye.z - home.z],
      way: Vec3
    if (hand) {
      from = [hand.at.x - home.x, hand.at.y - home.y, hand.at.z - home.z]
      way = [hand.point.x, hand.point.y, hand.point.z]
    } else if (this.locked) way = wayOf(this.yaw, this.pitch)
    else {
      const tall = Math.tan((this.scene.activeCamera?.fov ?? 0.8) / 2),
        wide =
          tall *
          this.scene.getEngine().getAspectRatio(this.scene.activeCamera!),
        f = wayOf(this.yaw, this.pitch),
        s = Math.sin(this.yaw),
        c = Math.cos(this.yaw),
        u: Vec3 = [-s * f[1], Math.cos(this.pitch), -c * f[1]],
        x = this.mouse.x * wide,
        y = this.mouse.y * tall
      way = [f[0] + c * x + u[0] * y, f[1] + u[1] * y, f[2] - s * x + u[2] * y]
    }
    return { from, way, hand }
  }
  private readonly face = Vector3.Zero()
  private drawSigns(camera: Camera, seconds: number) {
    const { score, self, shout, fighter, match, immersive } = this,
      eye = camera.position,
      tall = Math.tan((camera.fov || 0.8) / 2),
      wide = tall * this.scene.getEngine().getAspectRatio(camera),
      on = this.mode === 'fight' && !!fighter
    score.mesh.setEnabled(
      on &&
        !(this.testing?.open && !immersive) &&
        !(this.inBox && !!fighter.offer.length),
    )
    self.mesh.setEnabled(
      on && !this.inBox && fighter.alive && !(this.testing?.open && !immersive),
    )
    const { map, wrist, wristPaint, options } = this,
      off = immersive
        ? (this.hands.find((h) => h.side !== this.shooting) ?? this.hands[0])
        : undefined
    wrist.setEnabled(on && !!off && !this.testing?.open)
    this.map.mesh.setEnabled(false)
    let tip = false
    if (on) {
      this.feed = this.feed.filter((n) => n.until > this.seconds)
      const build = match.build(fighter),
        { tick } = match.state,
        ready = (at: number, every: number) =>
          Math.round(
            Math.max(0, Math.min(1, 1 - (at - tick) / (every * HZ))) * 12,
          ) / 12,
        all = match.standings(),
        leader = all.find((f) => f !== fighter) ?? null,
        { hold } = this,
        key = (a: Action) => keyName(options.keys[a])
      const press =
        hold === 'headset'
          ? { dash: 'GRIP', plant: 'X', tongue: 'B', look: '' }
          : hold === 'pad'
            ? { dash: 'B', plant: 'X', tongue: 'LB', look: 'A' }
            : hold === 'touch'
              ? { dash: '', plant: '', tongue: '', look: 'Tap' }
              : {
                  dash: key('dash'),
                  plant: key('plant'),
                  tongue: key('tongue'),
                  look: 'Click',
                }
      const dash = dashing(fighter, build, tick, {
        dash: ready(fighter.dashAt, PACE.dashEvery * build.dash),
        dig: ready(fighter.diveAt, BURROW.every),
        left:
          Math.round(
            Math.max(
              0,
              Math.min(
                1,
                (fighter.under - tick) /
                  HZ /
                  (BURROW.lasts + BURROW.more * (build.burrow - 1)),
              ),
            ) * 12,
          ) / 12,
      })
      const status: Status = {
        health: Math.ceil(fighter.health),
        most: match.full(fighter),
        plates: Math.ceil(fighter.plates),
        weapon: fighter.weapon,
        weapons: build.weapons,
        dash: dash.ready,
        dashes: dash.label,
        tongue: build.tongue
          ? ready(fighter.tongueAt, tongueEvery(build))
          : null,
        fuel: build.jet
          ? Math.round((fighter.fuel / fuelOf(build)) * 24) / 24
          : null,
        plant: this.planter(fighter, ready),
        press,
        bare: hold === 'touch',
        lab: this.meter(),
        guard: !!(build.guard && build.buds) && tick >= fighter.guardAt,
        round: match.state.round,
        left: match.state.fighters.filter((f) => f.alive).length,
        watching: this.watching ? this.name(this.watched) : null,
        waiting:
          this.mirror && match.state.phase === 'won' && !fighter.offer.length
            ? match.state.fighters
                .filter((f) => f.here && f.kind === 'human' && f.offer.length)
                .map((f) => f.name)
                .join(', ') || null
            : null,
        score: fighter.score,
        place: all.indexOf(fighter) + 1,
        of: all.length,
        leader: leader && {
          name: leader.name,
          score: leader.score,
          coat: leader.coat,
        },
        coat: fighter.coat,
        seconds: Math.floor(match.seconds),
        feed: this.feed,
        taken: fighter.taken,
      }
      this.touch?.dress({
        jump: fighter.charge
          ? 0.25 + 0.75 * crouched(fighter)
          : fighter.grounded || fighter.jumps < build.jumps
            ? 1
            : status.fuel
              ? Math.min(0.99, status.fuel)
              : 0.4,
        dash: {
          label: dash.label[0] + dash.label.slice(1).toLowerCase(),
          ready: dash.ready,
        },
        tongue: status.tongue,
        plant: status.plant && {
          label: { turret: 'Turret', cube: 'Cube', mine: 'Mine', trap: 'Trap' }[
            status.plant.kind
          ],
          ready: status.plant.ready,
        },
        weapon: build.weapons.length > 1 ? 'Swap' : null,
      })
      if (off) {
        // On the wrist, never in front of the face: small until its owner looks at it, and then with everything they have grown.
        const to = this.own.copyFrom(off.at).subtractInPlace(eye),
          straight = Vector3.Dot(to, this.gaze) / (to.length() || 1),
          seen = straight > (this.glance ? 0.87 : 0.93),
          large = options.wrist === 'large' ? 1.35 : 1
        if (seen !== this.glance) {
          this.glance = seen
          this.hudKey = ''
        }
        this.worn +=
          ((seen ? 1.2 : 0.85) * large - this.worn) * Math.min(1, seconds * 10)
        const told = JSON.stringify({
          ...status,
          feed: seen && this.feed.at(-1)?.text,
          seconds: 0,
        })
        if (told !== this.hudKey && this.seconds >= this.hudAt) {
          this.hudKey = told
          this.hudAt = this.seconds + 0.08
          wristPaint.paint(told + seen, (c) => paintWrist(c, status, seen))
        }
        wrist.position
          .copyFrom(off.at)
          .addInPlaceFromFloats(
            -off.point.x * 0.09,
            0.06 - off.point.y * 0.09,
            -off.point.z * 0.09,
          )
        wrist.scaling.setAll(this.worn)
        this.toward(wrist, eye)
        // The strip that is always there rests on the wrist, and the rest hangs under it.
        wristPaint.mesh.position.set(
          0,
          0.03 +
            (wristPaint.wide * WRIST.top) / WRIST.width -
            wristPaint.tall / 2,
          0,
        )
        score.mesh.setEnabled(false)
        self.mesh.setEnabled(false)
      } else if (!immersive) {
        const told = JSON.stringify(status)
        if (told !== this.hudKey && this.seconds >= this.hudAt) {
          this.hudKey = told
          this.hudAt = this.seconds + 0.08
          score.paint(told, (c) => paintHud(c, status))
        }
        // As big as on a desk, and on a small screen never too small to read.
        const { width, height } = this.stage?.size ?? {
            width: 1280,
            height: 720,
          },
          pixel = (2 * tall) / height,
          size = Math.max(
            Math.min(1, wide * 1.5),
            (Math.min(480, width * (width < height ? 0.95 : 0.58)) * pixel) /
              score.wide,
          )
        score.mesh.parent = self.mesh.parent = camera
        score.mesh.rotationQuaternion = self.mesh.rotationQuaternion = null
        score.mesh.rotation.setAll(0)
        self.mesh.rotation.setAll(0)
        score.mesh.scaling.setAll(size)
        self.mesh.scaling.setAll(size)
        score.mesh.position.set(0, tall - 0.085 * size, 1)
        self.mesh.position.set(
          status.bare ? 0 : -wide + 0.325 * size,
          -tall + 0.075 * size,
          1,
        )
        this.mapPlace = {
          at: Math.max(104, Math.min(220, height * 0.2)) * pixel,
          x: -wide + 10 * pixel,
          y: tall - 10 * pixel,
        }
      }
      if (
        options.map &&
        !this.tabled &&
        fighter.alive &&
        !this.inBox &&
        (off || !immersive) &&
        !this.testing?.open
      ) {
        map.mesh.setEnabled(true)
        if (this.seconds >= this.mapAt) {
          this.mapAt = this.seconds + 0.07
          map.paint('map' + this.seconds, (c) =>
            paintMap(
              c,
              this.arena,
              fighter.at,
              this.yaw,
              this.dots(fighter),
              coatOf(fighter.coat).skin,
            ),
          )
        }
        map.mesh.rotationQuaternion = null
        map.mesh.rotation.setAll(0)
        if (off) {
          const size = 0.11 / map.wide
          map.mesh.parent = wrist
          map.mesh.scaling.setAll(size)
          map.mesh.position.set(
            0,
            0.03 + (wristPaint.wide * WRIST.top) / WRIST.width + 0.055,
            0,
          )
        } else {
          const { at, x, y } = this.mapPlace,
            side =
              ((this.touch?.inset ?? 0) * 2 * tall) /
              (this.stage?.size.height ?? 720)
          map.mesh.parent = camera
          map.mesh.scaling.setAll(at / map.wide)
          map.mesh.position.set(x + at / 2 + side, y - at / 2, 1)
        }
      }
      // Over the hand with the button, or under the mark on the page, until they have done it once.
      const next = !this.inBox && fighter.alive ? match.plants(fighter) : null
      tip =
        !!next &&
        !this.used.has(next.kind) &&
        hold !== 'touch' &&
        !this.testing?.open
      if (tip && next) {
        const able = match.state.tick >= next.at,
          { mesh } = this.tip,
          left = this.hands.find((h) => h.side === 'left')
        this.tip.paint(next.kind + able + press.plant, (c) =>
          paintTip(c, press.plant, next.kind, able),
        )
        mesh.scaling.setAll(
          immersive ? 1 + 0.05 * Math.sin(this.seconds * 7) : 1.1,
        )
        if (!immersive) {
          mesh.parent = camera
          mesh.rotationQuaternion = null
          mesh.rotation.setAll(0)
          mesh.position.set(0, -tall * 0.36, 1)
        } else if (left) {
          mesh.parent = null
          mesh.position.set(
            left.at.x + left.point.x * 0.12,
            left.at.y + left.point.y * 0.12 + 0.03,
            left.at.z + left.point.z * 0.12,
          )
          this.toward(mesh, eye)
        }
      }
    }
    this.tip.mesh.setEnabled(tip)
    if (this.seconds >= this.shoutUntil) {
      const next = this.shouts.shift()
      if (next && immersive && !this.inBox && off)
        this.host.haptic(off.side, 0.4)
      if (next) {
        this.said = next.text
        this.shoutUntil = this.seconds + next.seconds
        shout.paint(next.text + next.line + this.seconds, (c) =>
          paintShout(c, next.text, next.line, next.color),
        )
      }
    }
    const loud =
      this.seconds < this.shoutUntil && !(this.testing?.open && !immersive)
    shout.mesh.setEnabled(loud)
    if (!loud) return
    if (immersive) {
      // Words belong to the place or to the wrist: nothing hangs in front of anybody's face.
      const { mesh } = shout
      mesh.rotationQuaternion = null
      if (this.inBox || !off) {
        mesh.parent = this.stand
        mesh.scaling.setAll(2)
        mesh.rotation.setAll(0)
        mesh.position.set(0, BOX.floor + 2.95, this.spot[2] + 3.3)
        mesh.setEnabled(this.inBox)
      } else {
        mesh.parent = wrist
        mesh.scaling.setAll(0.29)
        mesh.rotation.setAll(0)
        mesh.position.set(
          0,
          0.03 +
            (wristPaint.wide * WRIST.top) / WRIST.width +
            (options.map && !this.tabled && fighter?.alive ? 0.115 : 0) +
            0.032,
          0,
        )
      }
    } else {
      shout.mesh.parent = camera
      shout.mesh.rotationQuaternion = null
      shout.mesh.rotation.setAll(0)
      const { width, height } = this.stage?.size ?? {
          width: 1280,
          height: 720,
        },
        size = Math.max(
          Math.min(1, wide * 1.8),
          (Math.min(440, width * 0.6) * 2 * tall) / height / shout.wide,
        )
      shout.mesh.scaling.setAll(size)
      shout.mesh.position.set(
        0,
        this.inBox
          ? tall * 0.8
          : Math.min(tall * 0.42, tall * 0.42 - (size - 1) * 0.2),
        1,
      )
    }
  }
  /** What the next press plants. */
  private planter(f: Fighter, ready: (at: number, every: number) => number) {
    const next = this.match.plants(f),
      build = this.match.build(f)
    return (
      next && {
        kind: next.kind,
        ready: ready(next.at, everyPlant(next.kind, build)),
      }
    )
  }
  private mapPlace = { at: 0.24, x: 0, y: 0 }
  /** What the map shows beside the walls: only what anybody could know who was listening and looking up. */
  private dots(me: Fighter): Dot[] {
    const { match } = this,
      { state } = match,
      dots: Dot[] = [],
      tone = coatOf(me.coat).skin,
      foe = match.foe(me)
    this.arena.springs.forEach((at) =>
      dots.push({ at, tone: '#48ecf2', kind: 'spring' }),
    )
    this.arena.jars.forEach((at, i) => {
      if (state.tick >= state.jars[i]!)
        dots.push({ at, tone: '#ff7ad0', kind: 'jar' })
    })
    for (const list of [state.turrets, state.cubes, state.mines, state.traps])
      for (const { owner, at } of list)
        if (owner === me.id) dots.push({ at, tone, kind: 'plant' })
    for (const f of state.fighters)
      if (
        f !== me &&
        f.alive &&
        f.here &&
        (match.lit ||
          this.testing ||
          f === foe ||
          (!!me.under &&
            f.grounded &&
            Math.hypot(f.velocity[0], f.velocity[2]) > 1 &&
            Math.hypot(f.at[0] - me.at[0], f.at[2] - me.at[2]) < 9) ||
          (this.heard.get(f.id) ?? -1) > this.seconds)
      )
        dots.push({ at: f.at, tone: coatOf(f.coat).skin, kind: 'foe' })
    return dots
  }
  private toward(mesh: TransformNode, eye: Vector3) {
    mesh.position.subtractToRef(eye, this.face)
    mesh.rotationQuaternion = null
    mesh.rotation.set(
      -Math.atan2(this.face.y, Math.hypot(this.face.x, this.face.z)),
      Math.atan2(this.face.x, this.face.z),
      0,
    )
  }

  /** Says where things stand on the page, for support and the smoke test. */
  private tell(now = false) {
    if (!now && this.seconds - this.toldAt < 0.12) return
    this.toldAt = this.seconds
    const f = this.fighter,
      { state } = this.match
    const told = this.inside
      ? JSON.stringify({
          mode: this.mode,
          box: this.inBox,
          phase: state.phase,
          target: state.target,
          fighters: state.fighters.length,
          round: state.round,
          left: state.fighters.filter((o) => o.alive).length,
          watching: this.watching,
          score: f?.score ?? null,
          falls: f?.falls ?? null,
          hits: this.hits,
          health: f ? Math.ceil(f.health) : null,
          taken: f?.taken ?? [],
          offer: f?.offer ?? [],
          lab: this.testing && {
            open: this.testing.open,
            pointed: this.testing.pointed,
            page: this.testing.view.page,
            manner: this.testing.rules.manner,
            tough: this.testing.rules.tough,
            best: Math.round(this.testing.rules.best),
            splats: f?.splats ?? 0,
            lesson: this.testing.rules.lesson?.step?.id ?? null,
            found: this.testing.view.found.length,
            place: this.testing.place,
          },
          at: f ? f.at.map((v) => Math.round(v * 10) / 10) : null,
          pointed: this.pointed,
          said: this.said,
          hold: this.hold,
          third: this.beside,
          table: this.tabled,
          move: f && {
            jet: f.jet,
            under: f.under > 0,
            charge: Math.round(crouched(f) * 10) / 10,
            leap: f.leap,
            tongue: !!f.tongue,
            fuel: f.fuel,
            licks: this.licks,
            licked: f.tongueAt > state.tick,
          },
          echoes: state.echoes.length,
          leaps: this.leaps,
          held: this.steady.holds,
          sees: this.options.view,
          view: this.stage?.view ?? null,
          focus: this.focus,
          fov: Math.round(this.options.fov),
          yaw: Math.round(this.yaw * 100) / 100,
          plants: f ? (this.match.plants(f)?.kind ?? null) : null,
          paused: this.paused,
          setup: this.setup,
          page: this.page,
          line: this.link.state,
          tables: this.link.tables.length,
          people: this.link.table?.people.filter((p) => p.here).length ?? 0,
          among: !!this.mirror,
          seen: this.mirror
            ? state.fighters
                .filter((o) => o.kind === 'human' && o.id !== this.me && o.here)
                .map((o) => [
                  o.name,
                  ...o.at.map((v) => Math.round(v * 10) / 10),
                ])
            : [],
        })
      : ''
    if (told !== this.told) {
      this.told = told
      if (told) this.canvas.dataset.wizbattle = told
      else delete this.canvas.dataset.wizbattle
    }
  }
  dispose() {
    for (const undo of this.undo) undo()
    this.link.signOut()
    for (const t of this.tags.values()) t.dispose()
    for (const f of [
      ...this.figures.values(),
      ...this.choices,
      this.arm.figure,
      ...[...this.planted.values()].map((t) => t.figure),
    ])
      f.dispose()
    for (const b of [
      this.cards,
      this.quit,
      this.fit,
      this.console,
      this.score,
      this.shout,
      this.tip,
      this.map,
      this.wristPaint,
    ])
      b.dispose()
    this.wrist.dispose()
    this.touch?.dispose()
    this.stage?.dispose()
    for (const m of [...this.still, ...(this.room?.still ?? [])]) m.dispose()
    this.lab?.dispose()
    this.mutate?.remove()
    this.fx?.dispose()
    this.veil.dispose(false, true)
    this.vignette.dispose()
    this.audio.dispose()
    this.arm.node.dispose()
    this.top?.dispose(false, true)
    this.root.dispose()
    this.stand.dispose()
  }
}

/** A canvas that hangs in the air, or in front of the eyes. */
class Board {
  readonly mesh: Mesh
  readonly tall: number
  key = ''
  private readonly texture: DynamicTexture
  private readonly material: ShaderMaterial
  constructor(
    private readonly scene: Scene,
    private readonly name: string,
    size: { width: number; height: number },
    readonly wide: number,
    private readonly front: boolean,
    half: 0 | 1 | null = null,
    shared?: Board,
  ) {
    this.texture =
      shared?.texture ?? new DynamicTexture('wiz-' + name, size, scene, true)
    this.texture.hasAlpha = true
    this.texture.anisotropicFilteringLevel = 4
    // The hud's two strips are the two halves of one sheet.
    const part = half ?? (name === 'hud' ? 0 : null)
    this.tall = ((wide * size.height) / size.width) * (part === null ? 1 : 0.5)
    this.mesh = MeshBuilder.CreatePlane(
      'wiz-' + name,
      { width: wide, height: this.tall },
      scene,
    )
    if (part !== null) {
      const [low, high] = part === 0 ? [0.5, 1] : [0, 0.5]
      this.mesh.setVerticesData('uv', [0, low, 1, low, 1, high, 0, high])
    }
    this.material = shared?.material ?? paperMaterial(scene, name)
    this.material.setTexture('picture', this.texture)
    if (front) {
      this.mesh.renderingGroupId = 2
      this.mesh.alwaysSelectAsActiveMesh = true
    } else this.mesh.alphaIndex = 5
    this.mesh.material = this.material
    this.mesh.isPickable = false
  }
  other() {
    return new Board(
      this.scene,
      this.name + '-low',
      { width: HUD.width, height: HUD.height },
      this.wide,
      this.front,
      1,
      this,
    )
  }
  paint(key: string, paint: (c: CanvasRenderingContext2D) => void) {
    if (key === this.key) return
    this.key = key
    paint(this.texture.getContext() as CanvasRenderingContext2D)
    this.texture.update(true)
  }
  dispose() {
    this.mesh.dispose()
    this.material.dispose()
    this.texture.dispose()
  }
}
