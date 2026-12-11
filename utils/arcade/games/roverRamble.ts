// /utils/arcade/games/roverRamble.ts
//
// Rover Ramble -- the Kind Robots Arcade's Moon Patrol riff (conductor
// kr-arcade/t-009 game factory, batch 4; depth pass kr-arcade/t-098). A
// six-wheeled rover rolls the Five Moons Rally, a lettered course from A to Z
// with an end. Jump the craters, zap the boulders ahead, and shoot upward at
// the meteor sprites that swoop overhead dropping pebbles (a pebble that lands
// ahead of you digs a fresh crater). Checkpoint posts letter the route; reach
// each one for a bonus that grows the faster you got there, and the outpost at
// the end of each moon (E, J, O, T, Z) prints a time report with stamps.
//
// The route is authored data (roverRamble/course.ts): every section is a
// script of beats laid out with seeded variation. Big boulders take two zaps,
// rollers come at you, landmines must be jumped, tanks shoot back along the
// track, bomber saucers blast new craters where a target ring shows, zig
// saucers weave at bumper height, moon creepers must be zapped as buds,
// dust devils shove your speed and pursuers close in from behind (watch the
// rear-view). Ramps launch long jumps; landing on a boulder is a stunt.
//
// Right speeds up, left slows down, Up or B jumps, A zaps ahead and overhead.

import { mulberry32 } from '../curve'
import { drawText } from '../font'
import {
  GUARDIAN_HINTS,
  GUARDIAN_NAME,
  guardianForSection,
  hitGuardian,
  newGuardian,
  rallyMusic,
  terrainFor,
  thermalPhase,
  throttleGrip,
  type Guardian,
  type GuardianKind,
  type TerrainKind,
} from '../roverRamble/terrain'
import {
  GARAGE_ITEMS,
  POD_COST,
  POD_LIMIT,
  POD_TYPES,
  ROVER_COST,
  podPosition,
  readRallySave,
  recordTrail,
  resetTrail,
  type Pod,
  type RallySave,
} from '../roverRamble/train'
import {
  COURSE,
  LETTERS,
  MOONS,
  SECTION_COUNT,
  checkpointReport,
  championshipSection,
  moonRange,
  isOutpost,
  layoutSection,
  moonPar,
  routePar,
  sectionStart,
  type CueKind,
  type Report,
} from '../roverRamble/course'
import {
  INK,
  RAMPS,
  Sparkles,
  backdropRng,
  bandedGradient,
  bevel,
  cachedLayer,
  drawSprite,
  drawStars,
  dropShadow,
  gauge,
  glow,
  hudPanel,
  mix,
  pixelSprite,
  rgba,
  ridge,
  shadedOrb,
  starField,
  vignette,
  type Ramp,
} from '../snes'
import { drawPainted } from '../paintedArt'
import { drawPaintedBox, drawPaintedSprite, fittedSprite } from '../paintedFit'
import {
  PAINTED_BOULDER,
  PAINTED_GEM,
  PAINTED_ROVER,
  PAINTED_SAUCER,
  PAINTED_SKIES,
  PAINTED_TANK,
} from '../roverRamble/painted'
import type {
  ArcadeGameInstance,
  ArcadeGameModule,
  ArcadeGameOptions,
  InputFrame,
} from '../types'

const W = 320
const H = 240
const HUD_H = 24
const GROUND = 206
const BASE_SPEED = 1.6
const MIN_SPEED = 1
const MAX_SPEED = 2.6
const ACCEL = 0.03
const JUMP_V = 3.4
const GRAVITY = 0.16
const ROVER_HALF = 11
const SHOT_SPEED = 5
const SHOT_RANGE = 170
const MAX_UP_SHOTS = 3
const PEBBLE_SPEED = 1.4
const START_LIVES = 3
const CRASH_TICKS = 110
const EXTRA_AT = 10_000

const ROCK_POINTS = 50
const BIG_POINTS = 100
const JUMP_POINTS = 50
const SPRITE_POINTS = 150
const CHECKPOINT_POINTS = 500

const MINE_POINTS = 100
const TANK_POINTS = 300
const CREEPER_POINTS = 100
const ZIG_POINTS = 250
const PURSUER_POINTS = 150
const STOMP_POINTS = 200
const BIG_AIR_POINTS = 300
const CLOSE_SHAVE_POINTS = 100
const FINISH_POINTS = 5000
/** Tank: ticks between shells, the turret lift that warns of one, the shell's speed. */
const TANK_CYCLE = 170
const TANK_LIFT = 36
const SHELL_SPEED = 1.8
/** Creeper: the bud swells this long once the rover is near, then the vine is full grown. */
const CREEPER_GROW = 110
const VINE_H = 24
/** How much faster than the rover a pursuer closes. */
const PURSUER_CLOSE = 1.4
const BIG_AIR_SPEED = 2.4
const BOMB_FALL = 2
const ZIG_LOW = GROUND - 22
const ZIG_HIGH = GROUND - 52
/** How long a moon's time report stays up. */
const REPORT_TICKS = 330

type ObKind = TerrainKind
type Ob = {
  kind: ObKind
  x: number
  w: number
  hp: number
  passed: boolean
  gone: boolean
  /** A tank's or creeper's clock; a dust devil's push direction is `dir`. */
  t: number
  dir: number
}
type Shot = { x: number; y: number; ox: number; dir?: -1 | 1 }
type SpriteKind = 'sprite' | 'zig' | 'bomber' | 'prism'
type Sprite = {
  kind: SpriteKind
  x: number
  y: number
  baseY: number
  vx: number
  phase: number
  /** A bomber's target on the track and whether its bomb has dropped. */
  targetWx: number
  dropped: boolean
}
type Pebble = { x: number; y: number; vx: number }
type Shell = { x: number }
type Bomb = { wx: number; y: number }
type Pursuer = { x: number; passed: boolean; gone: boolean }
type Particle = {
  x: number
  y: number
  vx: number
  vy: number
  life: number
  color: string
}
type Floater = { x: number; y: number; text: string; life: number }

const rockR = (o: Ob) => (o.kind === 'big' ? 9 : 6)
/** Things a zap can hit on the ground (a creeper only while it is still a bud). */
const zappable = (o: Ob) =>
  o.kind === 'rock' ||
  o.kind === 'big' ||
  o.kind === 'roller' ||
  o.kind === 'tank' ||
  (o.kind === 'creeper' && o.t < CREEPER_GROW * 0.4)
const vineHeight = (o: Ob) => (o.t / CREEPER_GROW) * VINE_H
const newOb = (kind: ObKind, x: number, w: number): Ob => ({
  kind,
  x,
  w,
  hp: kind === 'big' ? 2 : kind === 'tank' ? 2 : 1,
  passed: false,
  gone: false,
  // A tank has half its cycle run by the time it rolls into view.
  t: kind === 'tank' ? TANK_CYCLE - 80 : 0,
  dir: 0,
})

// --- 16-bit art (utils/arcade/snes.ts) -------------------------------------------

/** Moon dust: cool lavender greys, lit from the upper left. */
const DUST: Ramp = ['#1e1830', '#3e3654', '#6c6482', '#a29cb4', '#ddd8ea']
/** Boulders: warm stone, so they stand off the cool dust. */
const STONE: Ramp = ['#2a2220', '#4e443e', '#7c726a', '#b0a69a', '#e8e0d4']
/** The rover's orange hull. */
const HULL: Ramp = ['#4a1a0a', '#9a3a12', '#ea6a1a', '#fb9a4b', '#ffd8a8']
/** Three ranges of moon mountains, each nearer one darker against the glowing horizon. */
const FAR_RAMP: Ramp = ['#1c1650', '#30287a', '#3e3490', '#5a4cae', '#8070d0']
const MID_RAMP: Ramp = ['#140f3a', '#221a5a', '#2e2470', '#463a94', '#6a5cbc']
const NEAR_RAMP: Ramp = ['#100c22', '#241e3a', '#383050', '#5a5272', '#8c84a8']

const SKY_BANDS = [
  '#05041a',
  RAMPS.night[1],
  RAMPS.night[2],
  '#2c2470',
  '#40308a',
  '#6a44a0',
]
const HORIZON_HAZE = '#6a44a0'

const PLANET = { x: 250, y: HUD_H + 42, r: 21 }

const STARS = starField(7, 70, W, GROUND - HUD_H - 40).map((s) => ({
  ...s,
  y: s.y + HUD_H,
}))

/** A parallax range: a wrapping ridge baked into a strip, scrolled at `rate` of the camera. */
type Range = {
  key: string
  heights: number[]
  step: number
  base: number
  top: number
  rate: number
  ramp: Ramp
  haze: number
  pits: number
}
const RANGES: readonly Range[] = [
  {
    key: 'far',
    heights: ridge(23, W, 54, 5),
    step: 5,
    base: 178,
    top: 120,
    rate: 0.08,
    ramp: FAR_RAMP,
    haze: 0.55,
    pits: 0,
  },
  {
    key: 'mid',
    heights: ridge(57, W, 30, 4),
    step: 4,
    base: 193,
    top: 158,
    rate: 0.2,
    ramp: MID_RAMP,
    haze: 0.35,
    pits: 6,
  },
  {
    key: 'near',
    heights: ridge(91, W, 16, 2),
    step: 2,
    base: 205,
    top: 186,
    rate: 0.42,
    ramp: NEAR_RAMP,
    haze: 0.2,
    pits: 8,
  },
]

/** The crater pit's colours, row by row from the lip down into the dark. */
const CRATER_ROWS = Array.from({ length: 14 }, (_, i) =>
  mix(DUST[1], INK, Math.min(1, i / 9)),
)

const ROVER_PALETTE = {
  O: HULL[4],
  Y: HULL[3],
  y: HULL[2],
  d: HULL[1],
  k: HULL[0],
  t: RAMPS.teal[3],
  H: RAMPS.steel[4],
  C: RAMPS.steel[3],
  c: RAMPS.steel[2],
  s: RAMPS.steel[2],
  g: RAMPS.steel[1],
  G: RAMPS.steel[3],
  w: RAMPS.sky[4],
  B: RAMPS.sky[2],
  b: RAMPS.sky[1],
}
const ROVER_BODY = [
  '.LRL....................',
  '.LLL....................',
  '..s.....................',
  '..s.....................',
  '..s....gG...............',
  '..s....gG...............',
  '..s...HHHHHHHHHc........',
  '..s...HCCwwBBBCc........',
  '..s...HCwBBBBBCc........',
  '..s...HCBBBBBbCc........',
  '..s...HCCCCCCCCc........',
  '..s..ccccccccccc........',
  'OOOOOOOOOOOOOOOOOOOOOy..',
  'OYYYYYYYYYYYYYYYYYYYYd..',
  'Oyttttttttttttttttttyd..',
  'Oyykkyyyykkyyyykkyyyyd..',
  'ddyyyyyyyyyyyyyyyyyyydgG',
  '.ddddddddddddddddddddd..',
]
/** The rover, its antenna beacon lit and dark: the two frames of its blink. */
const ROVER_SPRITES = [
  pixelSprite(ROVER_BODY, {
    ...ROVER_PALETTE,
    R: '#ffffff',
    L: RAMPS.ember[2],
  }),
  pixelSprite(ROVER_BODY, {
    ...ROVER_PALETTE,
    R: RAMPS.ember[1],
    L: RAMPS.ember[0],
  }),
] as const

const WHEEL_PALETTE = {
  U: RAMPS.steel[2],
  T: RAMPS.steel[1],
  d: RAMPS.steel[0],
  h: RAMPS.steel[3],
  H: RAMPS.steel[4],
  k: INK,
}
/** A wheel at two turns of its spokes (and tread), swapped as the rover rolls. */
const WHEEL_SPRITES = [
  pixelSprite(
    [
      '..UTU..',
      '.UTTTT.',
      'UThkhTT',
      'TTkHkTd',
      'UThkhTT',
      '.TTTTd.',
      '..dTd..',
    ],
    WHEEL_PALETTE,
  ),
  pixelSprite(
    [
      '..TUT..',
      '.UTTTT.',
      'TTkhkTd',
      'UThHhTT',
      'TTkhkTd',
      '.TTTTd.',
      '..TdT..',
    ],
    WHEEL_PALETTE,
  ),
] as const

const SAUCER_PALETTE = {
  W: '#ffffff',
  w: RAMPS.teal[4],
  B: RAMPS.teal[3],
  b: RAMPS.teal[1],
  p: RAMPS.purple[4],
  P: RAMPS.purple[3],
  q: RAMPS.purple[2],
  d: RAMPS.purple[1],
  L: RAMPS.gold[4],
  l: RAMPS.gold[1],
}
const SAUCER_TOP = [
  '......wWw......',
  '.....wBBBb.....',
  '....BBBBBBb....',
  '..pPPPPPPPPPq..',
  'pPPPPPPPPPPPPPq',
]
/** The meteor sprites' saucer, its rim lights chasing round in two frames. */
const SAUCER_SPRITES = [
  pixelSprite(
    [...SAUCER_TOP, 'qLqqlqqLqqlqqLq', '..qqqqqqqqqqd..', '....ddddddd....'],
    SAUCER_PALETTE,
  ),
  pixelSprite(
    [...SAUCER_TOP, 'qlqqLqqlqqLqqlq', '..qqqqqqqqqqd..', '....ddddddd....'],
    SAUCER_PALETTE,
  ),
] as const

const PEBBLE_SPRITE = pixelSprite(['.HG.', 'HGgd', 'Ggdd', '.dd.'], {
  H: STONE[4],
  G: STONE[3],
  g: STONE[2],
  d: STONE[1],
})

/** A spare rover for the lives box. */
const LIFE_SPRITE = pixelSprite(
  ['...CCC...', '...CBC...', 'OOOOOOOOO', 'yyyyyyyyd', '.kk.kk.kk'],
  {
    C: RAMPS.steel[3],
    B: RAMPS.sky[2],
    O: HULL[3],
    y: HULL[2],
    d: HULL[1],
    k: RAMPS.steel[1],
  },
)

/** A wrapped pit in the dust: shadowed far wall, lit near lip (light from the upper left). */
function paintPit(
  k: CanvasRenderingContext2D,
  x: number,
  y: number,
  rx: number,
  ry: number,
  ramp: Ramp,
) {
  for (const ox of [x - W, x, x + W]) {
    k.fillStyle = ramp[3]
    k.fillRect(ox - rx + 1, y - ry - 1, rx * 2 - 1, 1)
    for (let r = -ry; r <= ry; r++) {
      const half = Math.max(
        1,
        Math.round(rx * Math.sqrt(1 - (r * r) / ((ry + 0.6) * (ry + 0.6)))),
      )
      // The far wall is in shadow, the floor brightens toward the near wall.
      k.fillStyle = r < 0 ? ramp[0] : r === ry ? ramp[2] : ramp[1]
      k.fillRect(ox - half, y + r, half * 2 + 1, 1)
      if (r >= 0) {
        k.fillStyle = ramp[0]
        k.fillRect(ox - half, y + r, 2, 1)
      }
    }
    k.fillStyle = ramp[4]
    k.fillRect(ox - rx + 2, y + ry + 1, rx * 2 - 2, 1)
  }
}

/** A pebble half sunk in the dust, lit on top. */
function paintStone(
  k: CanvasRenderingContext2D,
  x: number,
  y: number,
  size: number,
) {
  for (const ox of [x - W, x, x + W]) {
    k.fillStyle = DUST[0]
    k.fillRect(ox - 1, y - 1, size + 2, size + 1)
    k.fillStyle = STONE[1]
    k.fillRect(ox, y, size, size)
    k.fillStyle = STONE[3]
    k.fillRect(ox, y, size - 1, Math.max(1, size - 1))
    k.fillStyle = STONE[4]
    k.fillRect(ox, y, Math.max(1, size - 2), 1)
  }
}

/**
 * A range of mountains baked into a strip: each column's crest lit when it faces the light (rising
 * to the right), dim when it falls away, and the foot fading into the horizon haze.
 */
function paintRange(k: CanvasRenderingContext2D, range: Range) {
  const { heights, step, ramp } = range
  const base = range.base - range.top
  const bottom = GROUND - range.top
  const n = heights.length
  for (let i = 0; i < n; i++) {
    const h = heights[i]!
    const rise = h - heights[(i + n - 1) % n]!
    const x = i * step
    const top = base - h
    k.fillStyle = ramp[1]
    k.fillRect(x, top, step, bottom - top)
    const [rim, cap, flank] =
      rise > 0
        ? [ramp[4], ramp[3], ramp[2]]
        : rise === 0
          ? [ramp[3], ramp[2], ramp[2]]
          : [ramp[2], ramp[1], ramp[0]]
    k.fillStyle = flank
    k.fillRect(x, top, step, 7)
    k.fillStyle = cap
    k.fillRect(x, top, step, 3)
    k.fillStyle = rim
    k.fillRect(x, top, step, 1)
  }
  // Craters on the slopes, only where there is mountain to hold them.
  k.save()
  k.globalCompositeOperation = 'source-atop'
  const rand = backdropRng(range.heights.length * 13 + range.base)
  for (let i = 0; i < range.pits; i++) {
    const x = Math.floor(rand() * W)
    const h = heights[Math.floor(x / step) % n]!
    const y = base - h + 6 + Math.floor(rand() * Math.max(1, h - 4))
    paintPit(k, x, y, 2 + Math.floor(rand() * 3), 1, ramp)
  }
  // The foot of the range sinks into the haze.
  const rows = bottom
  for (let y = 0; y < rows; y += 2) {
    k.globalAlpha = range.haze * Math.max(0, (y - rows * 0.35) / (rows * 0.65))
    k.fillStyle = HORIZON_HAZE
    k.fillRect(0, y, W, 2)
  }
  k.restore()
}

/** The dust right under the wheels: it scrolls with the course, craters and all. */
function paintTrack(k: CanvasRenderingContext2D) {
  const h = 16
  bandedGradient(
    k,
    0,
    0,
    W,
    h,
    [DUST[3], DUST[2], mix(DUST[2], DUST[1], 0.5)],
    2,
  )
  k.fillStyle = DUST[4]
  k.fillRect(0, 0, W, 1)
  k.fillStyle = DUST[3]
  k.fillRect(0, 1, W, 1)
  const rand = backdropRng(71)
  for (let i = 0; i < 8; i++) {
    const x = Math.floor(rand() * W)
    const y = 6 + Math.floor(rand() * 6)
    paintPit(k, x, y, 3 + Math.floor(rand() * 4), 1, DUST)
  }
  for (let i = 0; i < 10; i++) {
    const x = Math.floor(rand() * W)
    const y = 3 + Math.floor(rand() * 11)
    paintStone(k, x, y, rand() < 0.3 ? 2 : 1)
  }
  // Tyre-worn streaks along the track.
  k.fillStyle = rgba(DUST[4], 0.25)
  for (let i = 0; i < 12; i++) {
    const x = Math.floor(rand() * W)
    const y = 3 + Math.floor(rand() * 12)
    const len = 4 + Math.floor(rand() * 10)
    k.fillRect(x, y, len, 1)
    k.fillRect(x - W, y, len, 1)
  }
}

/** The foreground ledge below the track: bigger rocks, scrolling faster for depth. */
function paintForeground(k: CanvasRenderingContext2D) {
  const h = H - GROUND - 16
  bandedGradient(k, 0, 0, W, h, [DUST[2], DUST[1], DUST[0]], 3)
  k.fillStyle = INK
  k.fillRect(0, 0, W, 1)
  k.fillStyle = DUST[3]
  k.fillRect(0, 1, W, 1)
  const rand = backdropRng(83)
  for (let i = 0; i < 5; i++) {
    const x = Math.floor(rand() * W)
    const y = 7 + Math.floor(rand() * 6)
    paintPit(k, x, y, 5 + Math.floor(rand() * 5), 2, DUST)
  }
  for (let i = 0; i < 6; i++) {
    const x = Math.floor(rand() * W)
    const y = 4 + Math.floor(rand() * 12)
    paintStone(k, x, y, 2 + Math.floor(rand() * 3))
  }
}

const strips = new Map<string, HTMLCanvasElement | null>()

/** A screen-wide strip baked once, then scrolled sideways and wrapped (a parallax layer). */
function scrollStrip(
  g: CanvasRenderingContext2D,
  key: string,
  y: number,
  h: number,
  offset: number,
  paint: (k: CanvasRenderingContext2D) => void,
) {
  let canvas = strips.get(key)
  if (canvas === undefined) {
    canvas = null
    if (typeof document !== 'undefined') {
      const made = document.createElement('canvas')
      made.width = W
      made.height = h
      const k = made.getContext('2d')
      if (k) {
        paint(k)
        canvas = made
      }
    }
    strips.set(key, canvas)
  }
  const x = -Math.round(((offset % W) + W) % W)
  g.save()
  g.imageSmoothingEnabled = false
  for (const dx of [x, x + W]) {
    if (canvas) g.drawImage(canvas, dx, y)
    else {
      g.save()
      g.beginPath()
      g.rect(dx, y, W, h)
      g.clip()
      g.translate(dx, y)
      paint(g)
      g.restore()
    }
  }
  g.restore()
}

class RoverRamble implements ArcadeGameInstance {
  score = 0
  level = 1
  lives = START_LIVES
  over = false

  private rng: () => number
  private sound: ArcadeGameOptions['sound']
  private demo: boolean
  private hiScore: number
  private tandem: boolean
  private usedTandem: boolean

  private pods: Pod[] = []
  private trail = resetTrail(40)
  private goodwill = 0
  private tyres = false
  private paint = 0
  private scout = false
  private guardian: Guardian | null = null
  private route: 'ridge' | 'canyon' | undefined
  private gems = new Set<number>()
  private gemX: number | null = null
  private gemAlt = 0
  private flareTicks = 0
  private rallyCleared = false
  private championshipCleared = false
  private trueEnding = false
  private runMode: 'rally' | 'championship' | 'time' | 'endless' = 'rally'
  private modeMenu: number | null = null
  private moonPicker: number | null = null
  private medalPicker: number | null = null
  private endlessLap = 0
  private splits: Record<string, number> = {}
  private stamps: Record<string, number> = {}
  private splitTicks = 0
  private splitCrashes = 0
  private liftedPods: Pod[] = []
  private guardianCleared = false
  private crateX: number | null = null
  private airSpring = false
  private turretClock = 0
  private garage = false
  private garageChoice = 0
  private interactiveGarage: boolean
  private checkpointSave: RallySave | null = null
  private tick = 0
  private wx = 40
  private speed = BASE_SPEED
  private alt = 0
  private vy = 0
  private sectionStart = 0
  private sectionLen = 0
  private sectionTicks = 0
  private obstacles: Ob[] = []
  private cues: { kind: CueKind; x: number; done: boolean }[] = []
  private fwd: Shot | null = null
  private ups: Shot[] = []
  private sprites: Sprite[] = []
  private pebbles: Pebble[] = []
  private shells: Shell[] = []
  private bombs: Bomb[] = []
  private pursuers: Pursuer[] = []
  private crash = 0
  /** Ticks and rovers lost since the last outpost, for its report. */
  private moonTicks = 0
  private moonCrashes = 0
  /** Set when a ramp launched the rover at full speed: the landing pays. */
  private airBonus = false
  private report: { data: Report; ticks: number } | null = null
  private won = false
  private nextExtra = EXTRA_AT
  private particles: Particle[] = []
  private floaters: Floater[] = []
  private banner: { text: string; sub?: string; ticks: number } | null = null
  // Cosmetic sparkles roll their own dice, so the game's seeded rng is untouched.
  private fx = new Sparkles()
  private fxRng = backdropRng(41)

  constructor(options: ArcadeGameOptions) {
    this.rng = options.rng
    this.sound = options.sound
    this.demo = options.demo
    this.hiScore = options.hiScore
    this.tandem = !this.demo && options.players === 2
    this.usedTandem = this.tandem
    this.interactiveGarage = options.selectScreen === true
    const saved = this.demo ? null : readRallySave(options.resume)
    if (saved) {
      this.runMode = saved.championship ? 'championship' : 'rally'
      this.championshipCleared = saved.championshipCleared === true
      this.trueEnding = saved.trueEnding === true
      this.splits = { ...saved.splits }
      this.stamps = { ...saved.stamps }
      this.score = saved.score
      this.lives = saved.lives
      this.goodwill = saved.goodwill
      this.pods = saved.pods
      this.tyres = saved.tyres
      this.paint = saved.paint
      this.scout = saved.scout
      this.route = saved.route
      this.gems = new Set(saved.gems ?? [])
      this.rallyCleared = saved.rallyCleared === true
      this.usedTandem ||= saved.usedTandem === true
      this.nextExtra =
        EXTRA_AT +
        Math.max(0, Math.ceil((this.score - EXTRA_AT + 1) / (EXTRA_AT * 2))) *
          EXTRA_AT *
          2
    }
    this.startSection(saved?.section ?? 1)
    this.garage = this.interactiveGarage && saved?.garage === true
    this.saveCheckpoint()
    if (!this.demo && this.interactiveGarage && !this.garage) this.modeMenu = 0
  }

  get save(): RallySave | null | undefined {
    return this.demo ? undefined : this.checkpointSave
  }

  get scoreBoard(): string | null {
    return !this.usedTandem && this.runMode === 'endless'
      ? 'rover-ramble'
      : null
  }

  setPlayers(count: number) {
    if (this.demo) return
    this.tandem = count === 2
    this.usedTandem ||= this.tandem
    if (this.usedTandem && this.checkpointSave && this.campaignMode)
      this.checkpointSave = { ...this.checkpointSave, usedTandem: true }
  }

  private get moon(): number {
    return COURSE[this.level - 1]!.moon
  }

  get music() {
    return rallyMusic(this.moon, this.guardian !== null)
  }

  get musicScene(): 'boss' | 'level' | 'level-2' {
    return this.guardian ? 'boss' : this.moon > 0 ? 'level-2' : 'level'
  }

  get menuOpen(): boolean {
    return (
      this.garage ||
      this.modeMenu !== null ||
      this.moonPicker !== null ||
      this.medalPicker !== null
    )
  }

  private get campaignMode() {
    return this.runMode === 'rally' || this.runMode === 'championship'
  }

  private get modeItems() {
    return [
      'CONTINUE',
      'NEW RALLY',
      'CHAMPIONSHIP',
      'TIME ATTACK',
      'ENDLESS RAMBLE',
      'MEDAL BOARD',
    ]
  }

  private get activeSection() {
    const def = COURSE[this.level - 1]!
    return this.runMode === 'championship' || this.endlessLap > 0
      ? championshipSection(def, this.endlessLap)
      : def
  }

  private startMode(
    mode: 'rally' | 'championship' | 'time' | 'endless',
    moon = 0,
  ) {
    this.runMode = mode
    this.modeMenu = null
    this.moonPicker = null
    this.endlessLap = 0
    this.usedTandem = this.tandem
    this.score = 0
    this.lives = START_LIVES
    this.goodwill = 0
    this.pods =
      mode === 'time'
        ? [
            { kind: 'turret', cargo: false },
            { kind: 'shield', cargo: false },
            { kind: 'magnet', cargo: false },
          ]
        : mode === 'endless'
          ? [{ kind: 'turret', cargo: false }]
          : []
    this.liftedPods = []
    this.tyres = false
    this.scout = false
    this.paint = this.trueEnding ? 2 : 0
    this.route = mode === 'championship' ? 'ridge' : undefined
    this.crash = 0
    this.won = false
    this.over = false
    this.garage = false
    this.report = null
    this.moonTicks = 0
    this.moonCrashes = 0
    this.splitTicks = 0
    this.splitCrashes = 0
    this.nextExtra = EXTRA_AT
    this.tick = 0
    this.startSection(mode === 'time' ? moonRange(moon)[0] + 1 : 1)
    this.saveCheckpoint()
  }

  private updateModeMenu(input: InputFrame) {
    const items = this.modeItems
    if (input.pressed.up)
      this.modeMenu = (this.modeMenu! + items.length - 1) % items.length
    else if (input.pressed.down)
      this.modeMenu = (this.modeMenu! + 1) % items.length
    else if (input.pressed.a || input.pressed.start) {
      const item = items[this.modeMenu!]
      if (item === 'CONTINUE') this.modeMenu = null
      else if (item === 'NEW RALLY') this.startMode('rally')
      else if (item === 'CHAMPIONSHIP') {
        if (this.rallyCleared) this.startMode('championship')
        else this.sound.play('warn')
      } else if (item === 'TIME ATTACK') {
        this.modeMenu = null
        this.moonPicker = 0
      } else if (item === 'ENDLESS RAMBLE') this.startMode('endless')
      else if (item === 'MEDAL BOARD') {
        this.modeMenu = null
        this.medalPicker = 0
      }
    }
  }

  private recordSplit(par: number): number | undefined {
    if (this.demo || this.runMode === 'endless' || this.usedTandem) return
    const key = this.runMode + ':' + this.level
    const time = this.splitTicks
    const best = this.splits[key]
    if (time > 0 && time <= 360000 && (!best || time < best))
      this.splits[key] = time
    const mask =
      (time > 0 && time <= par ? 1 : 0) |
      (this.splitCrashes === 0 ? 2 : 0) |
      (this.pods.length === POD_LIMIT ? 4 : 0)
    if (mask) this.stamps[key] = (this.stamps[key] ?? 0) | mask
    if (this.checkpointSave)
      this.checkpointSave = {
        ...this.checkpointSave,
        splits: { ...this.splits },
        stamps: { ...this.stamps },
      }
    return best
  }

  private saveCheckpoint() {
    if (this.demo || !this.campaignMode) return
    this.checkpointSave = {
      v: 1,
      section: this.level,
      score: this.score,
      lives: Math.min(this.lives, 99),
      goodwill: this.goodwill,
      garage: this.garage,
      tyres: this.tyres,
      paint: this.paint,
      scout: this.scout,
      pods: this.pods.map((p) => ({ ...p })),
      ...(this.route ? { route: this.route } : {}),
      ...(this.gems.size ? { gems: [...this.gems] } : {}),
      ...(this.rallyCleared ? { rallyCleared: true } : {}),
      ...(this.usedTandem ? { usedTandem: true } : {}),
      ...(this.runMode === 'championship' ? { championship: true } : {}),
      ...(this.championshipCleared ? { championshipCleared: true } : {}),
      ...(this.trueEnding ? { trueEnding: true } : {}),
      ...(Object.keys(this.splits).length
        ? { splits: { ...this.splits } }
        : {}),
      ...(Object.keys(this.stamps).length
        ? { stamps: { ...this.stamps } }
        : {}),
    }
  }

  private departGarage() {
    this.garage = false
    this.report = null
    this.saveCheckpoint()
  }

  private updateGarage(input: InputFrame) {
    const count = GARAGE_ITEMS.length
    if (input.pressed.up || input.pressed.left)
      this.garageChoice = (this.garageChoice + count - 1) % count
    if (input.pressed.down || input.pressed.right)
      this.garageChoice = (this.garageChoice + 1) % count
    if (input.pressed.b || input.pressed.start) {
      this.departGarage()
      return
    }
    if (!input.pressed.a) return
    const kind = POD_TYPES[this.garageChoice]
    if (kind && this.pods.length < POD_LIMIT && this.goodwill >= POD_COST) {
      this.goodwill -= POD_COST
      this.pods.push({ kind, cargo: false })
      this.sound.play('extra')
    } else if (
      this.garageChoice === 5 &&
      this.goodwill >= ROVER_COST &&
      this.lives < 99
    ) {
      this.goodwill -= ROVER_COST
      this.lives++
      this.sound.play('extra')
    } else if (this.garageChoice === 6 && !this.tyres && this.goodwill >= 4) {
      this.goodwill -= 4
      this.tyres = true
      this.sound.play('extra')
    } else if (this.garageChoice === 7 && this.goodwill >= 2) {
      this.goodwill -= 2
      this.paint = (this.paint + 1) % 3
      this.sound.play('extra')
    } else if (this.garageChoice === 8 && !this.scout && this.goodwill >= 2) {
      this.goodwill -= 2
      this.scout = true
      this.sound.play('extra')
    } else if (this.garageChoice === 10 || this.garageChoice === 11) {
      this.route = this.garageChoice === 10 ? 'ridge' : 'canyon'
      this.startSection(this.level)
      this.sound.play('extra')
    } else if (this.garageChoice === 9) {
      this.departGarage()
      return
    } else {
      this.sound.play('warn')
    }
    this.saveCheckpoint()
  }

  private updateTrain(gunnerTurret = false) {
    recordTrail(this.trail, { x: this.wx, alt: this.alt })
    if (
      this.crateX !== null &&
      Math.abs(this.wx - this.crateX) <
        (this.pods.some((p) => p.kind === 'magnet') ? 55 : 13) &&
      this.alt < (this.pods.some((p) => p.kind === 'magnet') ? 42 : 12)
    ) {
      const empty = this.pods.find((p) => !p.cargo)
      if (empty) {
        empty.cargo = true
        this.crateX = null
        this.sound.play('extra')
        this.floaters.push({
          x: this.roverX,
          y: GROUND - 40,
          text: 'CARE CRATE',
          life: 60,
        })
      }
    }
    for (let i = 0; i < this.pods.length; i++) {
      const p = podPosition(this.trail, this.wx, i)
      if (
        p.alt < 5 &&
        this.obstacles.some(
          (o) =>
            o.kind === 'crater' &&
            !o.gone &&
            p.x > o.x + 4 &&
            p.x < o.x + o.w - 4,
        )
      ) {
        this.pods.splice(i)
        this.sparks(p.x - this.camera, GROUND - 5, '#fbbf24', 10)
        this.sound.play('warn')
        this.floaters.push({
          x: p.x - this.camera,
          y: GROUND - 22,
          text: 'POD LOST',
          life: 60,
        })
        break
      }
    }
    this.turretClock = Math.min(45, this.turretClock + 1)
    if (this.turretClock < 45 || (this.tandem && !gunnerTurret)) return
    if (!this.pods.some((p) => p.kind === 'turret')) return
    this.turretClock = 0
    if (this.guardian?.kind === 'grinder' && this.guardian.phase === 1) {
      this.damageGuardian()
      return
    }
    const pursuer = this.pursuers.find(
      (p) => !p.gone && p.x < this.wx && p.x > this.wx - 100,
    )
    if (pursuer) {
      pursuer.gone = true
      this.addScore(PURSUER_POINTS, pursuer.x - this.camera, GROUND - 24)
      this.sparks(pursuer.x - this.camera, GROUND - 8, '#c4b5fd', 12)
      this.sound.play('shoot')
      return
    }
    const sprite = this.sprites.find(
      (s) => s.y > HUD_H && Math.abs(s.x - this.roverX) < 36,
    )
    if (sprite) this.killSprite(sprite)
  }

  private get roverX(): number {
    return 60 + this.pods.length * 9 + (this.speed - MIN_SPEED) * 26
  }

  private get camera(): number {
    return this.wx - this.roverX
  }

  // --- the course ---------------------------------------------------------------

  /** Lays section `section` (1 is A) on the track; `rewind` puts the rover back at its start. */
  private startSection(section: number, rewind = true) {
    const start = sectionStart(section - 1)
    this.level = section
    const def = this.activeSection
    if (this.runMode === 'time') this.rng = mulberry32(31271 + section)
    this.guardian = null
    this.guardianCleared = false
    if (this.liftedPods.length) this.pods.push(...this.liftedPods)
    this.liftedPods = []
    this.flareTicks = 0
    this.gemX =
      this.campaignMode && section <= 25 && !this.gems.has(section)
        ? start + 195
        : null
    this.gemAlt = this.route === 'ridge' ? 38 : this.route === 'canyon' ? 4 : 22
    this.sectionStart = start
    this.sectionLen = def.len
    this.sectionTicks = 0
    if (rewind) {
      this.wx = start + 40
      this.speed = BASE_SPEED
      this.alt = 0
      this.vy = 0
      this.airBonus = false
      this.airSpring = false
      this.trail = resetTrail(this.wx)
    }
    this.crateX = start + 140
    this.fwd = null
    this.ups = []
    this.sprites = []
    this.pebbles = []
    this.shells = []
    this.bombs = []
    this.pursuers = []
    const layout = layoutSection(def, start, this.rng)
    this.obstacles = terrainFor(def.moon, layout.places).map((p) =>
      newOb(p.kind, p.x, p.w),
    )
    for (const o of this.obstacles)
      if (o.kind === 'devil') o.dir = o.x % 20 < 10 ? 1 : -1
    if (this.route === 'ridge') {
      const rocks = this.obstacles.filter(
        (o) => o.kind === 'rock' || o.kind === 'big',
      )
      for (const o of rocks.filter((_, i) => i % 3 === 0)) {
        o.gone = true
        layout.cues.push({ kind: 'zig', x: o.x - 120 })
      }
    } else if (this.route === 'canyon') {
      layout.cues = layout.cues.filter((_, i) => i % 3 !== 0)
      this.obstacles.push(newOb('mine', start + 230, 0))
      for (const cue of layout.cues
        .filter((c) => c.kind === 'bomber')
        .slice(0, 2)) {
        const x = cue.x + 140
        if (!this.obstacles.some((o) => Math.abs(o.x - x) < 55))
          this.obstacles.push(newOb('mine', x, 0))
      }
    }
    this.cues = layout.cues.map((c) => ({ ...c, done: false }))
    this.banner = {
      text: `SECTION ${def.letter}`,
      sub:
        this.scout && def.moon === 1
          ? 'SCOUT: ICE BRIDGES AND ARCHES'
          : this.scout && def.moon === 2
            ? 'SCOUT: VENTS AND GEYSERS'
            : `${MOONS[def.moon]} MOON  PAR ${routePar(def, this.route)} SECONDS`,
      ticks: 100,
    }
  }

  // --- update ------------------------------------------------------------------

  update(input: InputFrame, players?: InputFrame[]) {
    this.tick++
    this.updateEffects()
    if (this.banner && --this.banner.ticks <= 0) this.banner = null
    if (this.over) return
    if (this.modeMenu !== null) {
      this.updateModeMenu(input)
      return
    }
    if (this.moonPicker !== null) {
      if (input.pressed.b) {
        this.moonPicker = null
        this.modeMenu = 3
      } else if (input.pressed.a || input.pressed.start) {
        this.startMode('time', this.moonPicker)
      } else if (input.pressed.up) this.moonPicker = (this.moonPicker + 4) % 5
      else if (input.pressed.down) this.moonPicker = (this.moonPicker + 1) % 5
      return
    }
    if (this.medalPicker !== null) {
      if (input.pressed.b) {
        this.medalPicker = null
        this.modeMenu = 5
      } else if (input.pressed.left)
        this.medalPicker = (this.medalPicker + 14) % 15
      else if (input.pressed.right)
        this.medalPicker = (this.medalPicker + 1) % 15
      return
    }
    if (this.garage) {
      this.updateGarage(input)
      return
    }
    if (this.crash > 0) {
      this.splitTicks++
      this.moonTicks++
      if (--this.crash === 0) {
        if (this.lives <= 0) {
          this.over = true
          this.banner = {
            text: 'END OF THE ROAD',
            sub: 'GAME OVER',
            ticks: 9999,
          }
        } else this.startSection(this.level)
      }
      return
    }
    const controls = this.demo ? this.demoInput() : input
    this.sectionTicks++
    this.splitTicks++
    this.moonTicks++
    const gunner = this.tandem ? players?.[1] : undefined
    this.drive(controls)
    if (gunner?.pressed.a) {
      this.fire(gunner.held.up ? 'up' : gunner.held.left ? 'back' : 'forward')
    }
    this.updateObstacles()
    if (this.crash > 0) return
    this.updateTrain(gunner?.held.b || gunner?.pressed.b)
    this.updateGem()
    if (this.flareTicks > 0) this.flareTicks--
    this.updateCues()
    this.updateShots()
    this.updateSprites()
    this.updatePebbles()
    this.updateEnemies()
    if (this.crash > 0) return
    if (this.guardian) this.updateGuardian()
    else if (this.wx >= this.sectionStart + this.sectionLen) this.checkpoint()
  }

  private drive(input: InputFrame) {
    const grip = throttleGrip(this.moon, this.tyres)
    if (input.held.right)
      this.speed = Math.min(MAX_SPEED, this.speed + ACCEL * grip)
    else if (input.held.left)
      this.speed = Math.max(MIN_SPEED, this.speed - ACCEL * grip)
    else this.speed += (BASE_SPEED - this.speed) * 0.02 * grip
    if (this.guardian?.kind === 'grinder' && this.guardian.phase === 1)
      this.speed = 2.1
    this.wx += this.speed
    if (
      this.alt === 0 &&
      (input.pressed.up || input.pressed.b || input.held.up)
    ) {
      this.vy = JUMP_V
      this.alt = 0.01
      this.airSpring = false
      this.sound.play('blip')
    } else if (
      this.alt > 0 &&
      !this.airSpring &&
      (input.pressed.up || input.pressed.b) &&
      this.pods.some((p) => p.kind === 'spring')
    ) {
      this.airSpring = true
      this.vy = JUMP_V
      this.sound.play('blip')
    }
    if (this.alt > 0) {
      // Holding the jump button on the way up carries the rover a little higher.
      const held = input.held.up || input.held.b
      this.alt += this.vy
      this.vy -=
        GRAVITY *
        (this.moon === 3 ? 0.58 : 1) *
        (held && this.vy > 0 ? 0.88 : 1)
      if (this.alt <= 0) {
        this.alt = 0
        this.vy = 0
        this.airSpring = false
        this.land()
      }
    }
    if (!this.tandem && input.pressed.a) this.fire()
  }

  private land() {
    if (!this.airBonus) return
    this.airBonus = false
    this.addScore(BIG_AIR_POINTS, this.roverX, GROUND - 40)
    this.cheer(this.roverX, GROUND - 10, 14)
    this.sound.play('extra')
  }

  private fire(direction: 'both' | 'forward' | 'up' | 'back' = 'both') {
    let fired = false
    if (direction !== 'up' && !this.fwd) {
      const dir = direction === 'back' ? -1 : 1
      this.fwd = {
        x: this.wx + ROVER_HALF * dir,
        y: GROUND - 8 - this.alt,
        ox: this.wx,
        dir,
      }
      fired = true
    }
    if (
      (direction === 'both' || direction === 'up') &&
      this.ups.length < MAX_UP_SHOTS
    ) {
      this.ups.push({ x: this.wx - 4, y: GROUND - 14 - this.alt, ox: 0 })
      fired = true
    }
    if (fired) this.sound.play('shoot')
  }

  private updateObstacles() {
    for (const o of this.obstacles) {
      if (o.gone) continue
      const dx = o.x - this.wx
      switch (o.kind) {
        case 'floating':
          if (Math.abs(dx) < 17 && Math.abs(this.alt - 42) < 17) {
            this.crashRover('HIT A FLOATING ROCK')
            return
          }
          if (!o.passed && dx < -18) {
            o.passed = true
            if (this.guardian?.kind === 'geode' && this.guardian.phase === 2)
              this.damageGuardian()
          }
          break
        case 'well':
          if (Math.abs(dx) < 20 && !o.passed) {
            o.passed = true
            this.alt = Math.max(0.01, this.alt)
            this.vy = Math.max(this.vy, 3.8)
            this.sound.play('blip')
          }
          break
        case 'flare':
          if (Math.abs(dx) < 13 && this.alt < 15) {
            o.gone = true
            this.flareTicks = 360
            this.sound.play('pickup')
          }
          break
        case 'mimic':
          if (Math.abs(dx) < 13 && this.alt < 15) {
            o.gone = true
            if (this.pods.length) {
              this.pods.pop()
              this.sound.play('warn')
              this.floaters.push({
                x: this.roverX,
                y: GROUND - 30,
                text: 'MIMIC!',
                life: 60,
              })
            }
          }
          break
        case 'crystal':
          break
        case 'crater': {
          // On the ground with the rover's middle over the hole: in it goes.
          if (this.alt === 0 && this.wx > o.x + 4 && this.wx < o.x + o.w - 4) {
            this.crashRover('FELL IN A CRATER')
            return
          }
          if (!o.passed && this.wx - ROVER_HALF > o.x + o.w) {
            o.passed = true
            this.addScore(JUMP_POINTS, this.roverX, GROUND - 30)
            this.cheer(this.roverX, GROUND - 10 - this.alt, 6)
          }
          break
        }
        case 'bridge': {
          if (dx < 40 && dx + o.w > -10 && this.alt < 5) {
            if (this.speed < 1.75) o.t += 2
            if (o.t >= 14) {
              o.kind = 'crater'
              this.sound.play('warn')
            }
          }
          if (!o.passed && this.wx > o.x + o.w + ROVER_HALF) {
            o.passed = true
            this.addScore(JUMP_POINTS, this.roverX, GROUND - 30)
          }
          break
        }
        case 'icicle': {
          if (Math.abs(dx) < 12 && this.alt > 27) {
            this.crashRover('HIT AN ICE ARCH')
            return
          }
          break
        }
        case 'vent':
        case 'lava': {
          if (dx < 180) o.t++
          if (
            thermalPhase(o.t) === 'active' &&
            Math.abs(dx) < 15 &&
            this.alt < 24
          ) {
            this.crashRover(
              o.kind === 'vent' ? 'CAUGHT IN A LAVA VENT' : 'LAVA BUBBLE',
            )
            return
          }
          if (!o.passed && dx < -20) {
            o.passed = true
            this.addScore(JUMP_POINTS, this.roverX, GROUND - 30)
          }
          break
        }
        case 'geyser':
        case 'ramp': {
          // Leaving the top of a ramp on the ground throws the rover; speed sets how far.
          const end = o.x + o.w
          if (!o.passed && this.alt === 0 && this.wx >= end - 3) {
            o.passed = true
            this.vy =
              o.kind === 'geyser'
                ? 4.9
                : JUMP_V * 0.85 + (this.speed - MIN_SPEED)
            this.alt = 0.01
            this.airBonus = this.speed >= BIG_AIR_SPEED
            this.sound.play('blip')
            this.cheer(this.roverX, GROUND - 10, 6)
          } else if (!o.passed && this.wx > end + 12) o.passed = true
          break
        }
        case 'rock':
        case 'big':
        case 'roller': {
          if (o.kind === 'roller')
            o.x -=
              this.guardian?.kind === 'tumble' && this.guardian.phase === 2
                ? o.dir
                : 0.6
          const r = rockR(o)
          if (Math.abs(o.x - this.wx) < ROVER_HALF + r - 3) {
            // Coming down on top of a boulder is a stunt: the rover bounces off it.
            if (this.vy < 0 && this.alt >= r * 2 - 5 && this.alt < r * 2 + 3) {
              o.gone = true
              this.vy = JUMP_V * 0.8
              this.alt = r * 2 - 4
              const sx = o.x - this.camera
              this.addScore(STOMP_POINTS, sx, GROUND - 40)
              this.cheer(sx, GROUND - 14, 10)
              this.sparks(sx, GROUND - 8, '#a8a29e', 10)
              this.sound.play('pop')
              break
            }
            if (this.alt < r * 2 - 2) {
              this.crashRover(
                o.kind === 'roller'
                  ? 'A BOULDER ROLLED IN'
                  : 'BUMPED A BOULDER',
              )
              return
            }
          }
          if (!o.passed && o.x + r < this.wx - ROVER_HALF) {
            o.passed = true
            this.addScore(JUMP_POINTS, this.roverX, GROUND - 30)
            this.cheer(this.roverX, GROUND - 10 - this.alt, 6)
          }
          break
        }
        case 'mine': {
          if (Math.abs(dx) < ROVER_HALF + 1 && this.alt < 5) {
            this.crashRover('STEPPED ON A LANDMINE')
            return
          }
          if (!o.passed && o.x + 4 < this.wx - ROVER_HALF) {
            o.passed = true
            this.addScore(MINE_POINTS, this.roverX, GROUND - 30)
            this.cheer(this.roverX, GROUND - 10 - this.alt, 6)
          }
          break
        }
        case 'tank': {
          // A tank lifts its turret, then fires a slow shell along the track.
          const cycle =
            this.moon === 2 ? 130 : this.moon === 1 ? 150 : TANK_CYCLE
          if (dx < 240 && dx > 30 && ++o.t >= cycle) {
            o.t = 0
            this.shells.push({ x: o.x - 14 })
            this.sound.play('boom')
          }
          if (Math.abs(dx) < ROVER_HALF + 9 && this.alt < 14) {
            this.crashRover('ROLLED INTO A TANK')
            return
          }
          if (!o.passed && o.x + 12 < this.wx - ROVER_HALF) {
            o.passed = true
            this.addScore(JUMP_POINTS, this.roverX, GROUND - 30)
          }
          break
        }
        case 'creeper': {
          // The bud swells as the rover nears; a full vine is a wall to jump.
          if (dx < 170 && o.t < CREEPER_GROW) o.t++
          if (Math.abs(dx) < ROVER_HALF + 2 && this.alt < vineHeight(o) - 2) {
            this.crashRover('TANGLED IN A MOON CREEPER')
            return
          }
          if (!o.passed && o.x + 5 < this.wx - ROVER_HALF) {
            o.passed = true
            this.addScore(JUMP_POINTS, this.roverX, GROUND - 30)
          }
          break
        }
        case 'devil': {
          // A whirlwind crossing the track shoves the throttle, so the rover has to feather it.
          o.x -= 0.7
          o.t++
          if (Math.abs(o.x - this.wx) < 16)
            this.speed = Math.max(
              MIN_SPEED,
              Math.min(MAX_SPEED, this.speed + o.dir * 0.05),
            )
          if (o.x < this.wx - 60) o.gone = true
          break
        }
      }
    }
    this.obstacles = this.obstacles.filter(
      (o) => !o.gone && o.x + o.w > this.camera - 60,
    )
  }

  /** Scripted arrivals: sprite trios, zig and bomber saucers, pursuers. */
  private updateGem() {
    if (this.gemX === null) return
    const magnet = this.pods.some((p) => p.kind === 'magnet')
    if (
      Math.abs(this.wx - this.gemX) < (magnet ? 56 : 13) &&
      Math.abs(this.alt - this.gemAlt) < (magnet ? 52 : 14)
    ) {
      this.gems.add(this.level)
      this.gemX = null
      this.addScore(500, this.roverX, GROUND - this.alt - 20)
      this.sound.play('extra')
    }
  }

  private updateCues() {
    for (const c of this.cues) {
      if (c.done || this.wx < c.x) continue
      c.done = true
      if (c.kind === 'sprites') {
        const fromLeft = this.rng() < 0.5
        const baseY = HUD_H + 26 + this.rng() * 40
        for (let i = 0; i < 3; i++)
          this.sprites.push({
            kind: 'sprite',
            x: fromLeft ? -20 - i * 22 : W + 20 + i * 22,
            y: baseY,
            baseY,
            vx: fromLeft ? 1.3 : -1.3,
            phase: i * 0.9,
            targetWx: 0,
            dropped: true,
          })
        this.sound.play('warn')
      } else if (c.kind === 'zig') {
        this.sprites.push({
          kind: this.moon === 3 ? 'prism' : 'zig',
          x: W + 20,
          y: ZIG_LOW,
          baseY: ZIG_LOW,
          vx: -2.1,
          phase: this.rng() * 2,
          targetWx: 0,
          dropped: true,
        })
        this.sound.play('warn')
      } else if (c.kind === 'bomber') {
        this.sprites.push({
          kind: 'bomber',
          x: W + 24,
          y: HUD_H + 16,
          baseY: HUD_H + 16,
          vx: -2.4,
          phase: 0,
          targetWx: this.wx + 130 + this.rng() * 90,
          dropped: false,
        })
        this.sound.play('warn')
      } else {
        // A horn, and a blip on the rear-view: something is coming up behind.
        this.pursuers.push({
          x: this.camera - 40,
          passed: false,
          gone: false,
        })
        this.sound.play('warn')
        this.floaters.push({ x: 40, y: HUD_H + 26, text: 'HORN!', life: 60 })
      }
    }
  }

  private updateShots() {
    if (this.fwd) {
      const shot = this.fwd
      shot.x += SHOT_SPEED * (shot.dir ?? 1)
      const crystal = this.obstacles.find(
        (o) => o.kind === 'crystal' && !o.gone && Math.abs(o.x - shot.x) < 10,
      )
      if (crystal) {
        this.ups.push({ x: shot.x, y: shot.y, ox: 0 })
        this.fwd = null
        this.sound.play('blip')
      }
      const floating = this.obstacles.find(
        (o) =>
          o.kind === 'floating' &&
          !o.gone &&
          Math.abs(o.x - shot.x) < 12 &&
          Math.abs(shot.y - (GROUND - 50)) < 15,
      )
      if (floating) {
        floating.gone = true
        this.fwd = null
        this.addScore(100, floating.x - this.camera, GROUND - 50)
        if (this.guardian?.kind === 'geode' && this.guardian.phase === 2)
          this.damageGuardian()
      }
      const target = this.obstacles.find(
        (o) =>
          !o.gone &&
          zappable(o) &&
          Math.abs(o.x - shot.x) < (o.kind === 'tank' ? 12 : rockR(o) + 2) &&
          shot.y > GROUND - (o.kind === 'tank' ? 16 : rockR(o) * 2 + 2),
      )
      const sx = shot.x - this.camera
      const zig = this.sprites.find(
        (sp) =>
          (sp.kind === 'zig' || sp.kind === 'prism') &&
          Math.abs(sp.x - sx) < 9 &&
          Math.abs(sp.y - shot.y) < 9,
      )
      const chaser = this.pursuers.find(
        (p) =>
          (shot.dir === -1 ? !p.passed : p.passed) &&
          !p.gone &&
          Math.abs(p.x - shot.x) < 12,
      )
      if (target) {
        this.zapGround(target)
        this.fwd = null
      } else if (zig) {
        this.killSprite(zig)
        this.fwd = null
      } else if (chaser && shot.y > GROUND - 26) {
        chaser.gone = true
        this.addScore(PURSUER_POINTS, sx, GROUND - 24)
        this.sparks(sx, GROUND - 8, '#c4b5fd', 14)
        this.sound.play('boom')
        this.fwd = null
      } else if (Math.abs(shot.x - shot.ox) > SHOT_RANGE) this.fwd = null
    }
    for (const s of this.ups) {
      s.y -= SHOT_SPEED
      const sx = s.x - this.camera
      const arch = this.obstacles.find(
        (o) =>
          o.kind === 'icicle' &&
          !o.gone &&
          Math.abs(o.x - s.x) < 12 &&
          s.y < GROUND - 32,
      )
      if (arch) {
        arch.gone = true
        s.y = -99
        this.pebbles.push({ x: arch.x - this.camera, y: GROUND - 32, vx: 0 })
        this.sound.play('warn')
        continue
      }
      const hit = this.sprites.find(
        (sp) => Math.abs(sp.x - sx) < 9 && Math.abs(sp.y - s.y) < 7,
      )
      if (hit) {
        s.y = -99
        if (hit.kind !== 'prism') this.killSprite(hit)
        else this.sound.play('blip')
      }
      const pebble = this.pebbles.find(
        (p) => Math.abs(p.x - sx) < 5 && Math.abs(p.y - s.y) < 6,
      )
      if (pebble) {
        s.y = -99
        pebble.y = H + 99
        this.sparks(pebble.x, pebble.y, '#d6d3d1', 4)
      }
    }
    this.ups = this.ups.filter((s) => s.y > HUD_H)
    this.sprites = this.sprites.filter((sp) => sp.y > -900)
  }

  private killSprite(sp: Sprite) {
    this.cheer(sp.x, sp.y, 12)
    sp.y = -999
    this.addScore(
      sp.kind === 'zig' ? ZIG_POINTS : SPRITE_POINTS,
      sp.x,
      sp.baseY - 10,
    )
    this.sparks(sp.x, sp.baseY, '#c4b5fd', 12)
    this.sound.play('pop')
  }

  private zapGround(o: Ob) {
    const sx = o.x - this.camera
    if (o.kind === 'big' && o.hp > 1) {
      o.hp--
      o.kind = 'rock'
      this.cheer(sx, GROUND - 12, 6)
      this.addScore(BIG_POINTS, sx, GROUND - 26)
      this.sparks(sx, GROUND - 10, '#a8a29e', 10)
      this.sound.play('blip')
      return
    }
    if (o.kind === 'tank' && o.hp > 1) {
      o.hp--
      this.sparks(sx, GROUND - 10, '#fb923c', 8)
      this.sound.play('blip')
      return
    }
    o.gone = true
    this.cheer(sx, GROUND - 8, 10)
    const points =
      o.kind === 'tank'
        ? TANK_POINTS
        : o.kind === 'creeper'
          ? CREEPER_POINTS
          : o.kind === 'roller'
            ? BIG_POINTS
            : ROCK_POINTS
    this.addScore(points, sx, GROUND - 22)
    this.sparks(
      sx,
      GROUND - 6,
      o.kind === 'creeper' ? '#86efac' : '#a8a29e',
      14,
    )
    this.sound.play('boom')
  }

  private updateSprites() {
    const pebble = 0.006 + Math.min(this.level, 9) * 0.0015
    for (const sp of this.sprites) {
      if (sp.kind === 'sprite') {
        sp.x += sp.vx
        sp.y = sp.baseY + Math.sin(this.tick / 18 + sp.phase) * 14
        if (sp.x > 20 && sp.x < W - 20 && this.rng() < pebble)
          this.pebbles.push({ x: sp.x, y: sp.y + 6, vx: 0 })
      } else if (sp.kind === 'zig' || sp.kind === 'prism') {
        // Low at bumper height, then high, every second or so.
        sp.x += sp.vx
        const high = Math.floor((this.tick + sp.phase * 40) / 50) % 2 === 1
        const target =
          this.moon === 2
            ? GROUND - 55 + Math.sin((this.tick + sp.phase * 40) / 16) * 31
            : high
              ? ZIG_HIGH
              : ZIG_LOW
        sp.y +=
          ((sp.kind === 'prism'
            ? GROUND - 52 + Math.sin(this.tick / 24) * 12
            : target) -
            sp.y) *
          0.2
        sp.baseY = sp.y
        if (
          Math.abs(sp.x - this.roverX) < ROVER_HALF + 5 &&
          sp.y > GROUND - this.alt - 28 &&
          sp.y < GROUND - this.alt + 2
        ) {
          this.crashRover('SIDESWIPED BY A ZIG SAUCER')
          return
        }
      } else {
        // The bomber outruns the scenery, then lets one go over its ring on the track.
        sp.vx = -(this.speed + 1)
        sp.x += sp.vx
        if (!sp.dropped && sp.x <= sp.targetWx - this.camera + 4) {
          sp.dropped = true
          this.bombs.push({ wx: sp.targetWx, y: sp.y + 6 })
          this.sound.play('warn')
        }
      }
    }
    this.sprites = this.sprites.filter((sp) => sp.x > -90 && sp.x < W + 90)
  }

  private updateEnemies() {
    // Tank shells roll toward the rover along the ground.
    for (const s of this.shells) {
      s.x -= SHELL_SPEED
      if (Math.abs(s.x - this.wx) < ROVER_HALF + 2 && this.alt < 9) {
        this.crashRover('HIT BY A TANK SHELL')
        return
      }
    }
    this.shells = this.shells.filter((s) => s.x > this.camera - 30)
    // Bombs fall at the ring and blast a crater there.
    for (const b of this.bombs) {
      b.y += BOMB_FALL
      const sx = b.wx - this.camera
      if (
        Math.abs(sx - this.roverX) < ROVER_HALF &&
        b.y > GROUND - this.alt - 26 &&
        b.y < GROUND - this.alt
      ) {
        this.crashRover('BOMBED FROM ABOVE')
        return
      }
      if (b.y >= GROUND) {
        b.y = H + 99
        this.sparks(sx, GROUND, '#fb923c', 14)
        this.sound.play('boom')
        if (
          !this.obstacles.some(
            (o) => o.kind === 'crater' && Math.abs(o.x + o.w / 2 - b.wx) < 26,
          )
        )
          this.obstacles.push(newOb('crater', b.wx - 14, 28))
      }
    }
    this.bombs = this.bombs.filter((b) => b.y < H)
    // Pursuers close in from behind; jump as one passes under the rover.
    for (const p of this.pursuers) {
      if (p.gone) continue
      p.x +=
        this.speed +
        (this.moon === 1 ? 1.8 : this.moon === 4 ? 1.9 : PURSUER_CLOSE)
      const dx = p.x - this.wx
      if (!p.passed && Math.abs(dx) < ROVER_HALF + 7) {
        if (this.alt < 12) {
          this.crashRover('RUN DOWN FROM BEHIND')
          return
        }
      } else if (!p.passed && dx >= ROVER_HALF + 7) {
        p.passed = true
        if (this.alt > 0)
          this.addScore(CLOSE_SHAVE_POINTS, this.roverX, GROUND - 40)
      }
      if (p.x > this.camera + W + 40) p.gone = true
    }
    this.pursuers = this.pursuers.filter((p) => !p.gone)
  }

  private updatePebbles() {
    const rx = this.roverX
    for (const p of this.pebbles) {
      p.y += PEBBLE_SPEED * (this.moon === 3 ? 0.58 : 1)
      p.x -= this.speed * 0.15
      const top = GROUND - 14 - this.alt
      if (
        Math.abs(p.x - rx) < ROVER_HALF &&
        p.y > top &&
        p.y < GROUND - this.alt
      ) {
        const shield = this.pods.findIndex((pod) => pod.kind === 'shield')
        if (shield >= 0) {
          this.pods.splice(shield, 1)
          p.y = H + 99
          this.sound.play('warn')
          continue
        }
        this.crashRover('HIT BY A PEBBLE')
        return
      }
      if (p.y >= GROUND) {
        p.y = H + 99
        this.sparks(p.x, GROUND, '#a8a29e', 6)
        // A pebble landing well ahead digs a little crater.
        const wx = p.x + this.camera
        if (
          wx > this.wx + 40 &&
          !this.obstacles.some((o) => Math.abs(o.x - wx) < 50)
        )
          this.obstacles.push(newOb('crater', wx - 8, 16))
      }
    }
    this.pebbles = this.pebbles.filter((p) => p.y < H)
  }

  private beginGuardian(kind: GuardianKind) {
    this.guardian = newGuardian(kind)
    this.obstacles = []
    this.cues = []
    this.sprites = []
    this.pebbles = []
    this.shells = []
    this.bombs = []
    this.pursuers = []
    this.fwd = null
    this.ups = []
    this.crateX = null
    this.banner = {
      text: GUARDIAN_NAME[kind],
      sub: GUARDIAN_HINTS[kind][0],
      ticks: 120,
    }
    this.sound.play('warn')
  }

  private damageGuardian() {
    const b = this.guardian
    if (!b) return
    const phase = b.phase
    this.sound.play('pop')
    this.addScore(250, b.x, b.y)
    if (hitGuardian(b)) {
      this.guardian = null
      this.guardianCleared = true
      this.addScore(1800, this.roverX, GROUND - 45)
      this.checkpoint()
    } else if (b.phase !== phase) {
      this.obstacles = []
      this.shells = []
      this.pebbles = []
      this.banner = {
        text: GUARDIAN_NAME[b.kind],
        sub: GUARDIAN_HINTS[b.kind][b.phase - 1],
        ticks: 120,
      }
    }
  }

  private updateGuardian() {
    const b = this.guardian!
    b.ticks++
    const rx = this.roverX
    if (b.kind === 'tumble') {
      this.updateTumble(b)
      return
    }
    if (b.kind === 'geode' || b.kind === 'mischief') {
      this.updateLateGuardian(b)
      return
    }
    if (b.kind === 'grinder' && b.phase === 2) {
      b.x = rx - 42
      b.y = GROUND - 18
      if (b.gap === null) {
        b.gap = this.wx + 155
        this.obstacles.push(newOb('crater', b.gap, 38))
        this.sound.play('warn')
      } else if (this.wx > b.gap + 60 + this.pods.length * 19) {
        b.gap = null
        this.damageGuardian()
      }
      return
    }
    const headOn = b.phase === 3
    if (headOn) {
      b.x = rx + 75 + Math.sin(b.ticks / 22) * 18
      b.y = GROUND - 12
    } else if (b.kind === 'grinder') {
      b.x = rx - 24 + Math.sin(b.ticks / 26) * 30
      b.y = GROUND - 37
    } else {
      b.x = rx + Math.sin(b.ticks / (b.phase === 1 ? 32 : 19)) * 42
      b.y = GROUND - 65 - Math.cos(b.ticks / 25) * 30
    }
    const attackEvery = b.kind === 'grinder' ? 108 : 92
    if (b.ticks % attackEvery === attackEvery - 24) this.sound.play('warn')
    if (b.ticks % attackEvery === 0) {
      if (headOn) this.shells.push({ x: this.wx + 92 })
      else this.pebbles.push({ x: rx + 45, y: GROUND - 100, vx: 0 })
    }
    if (
      headOn &&
      this.fwd &&
      Math.abs(this.fwd.x - this.camera - b.x) < 13 &&
      Math.abs(this.fwd.y - b.y) < 12
    ) {
      this.fwd = null
      this.damageGuardian()
      return
    }
    if (!headOn) {
      const hit = this.ups.find(
        (s) =>
          Math.abs(s.x - this.camera - b.x) < 15 && Math.abs(s.y - b.y) < 12,
      )
      if (hit) {
        this.ups = this.ups.filter((s) => s !== hit)
        this.damageGuardian()
      }
    }
  }

  private updateTumble(b: Guardian) {
    const rx = this.roverX
    if (b.phase === 1) {
      const cycle = b.ticks % 132
      b.x = rx + Math.max(50, 115 - cycle * 1.7)
      b.y = GROUND - 16
      if (cycle === 52) this.sound.play('warn')
      if (cycle === 80) {
        this.pebbles.push({ x: rx + 43, y: GROUND - 96, vx: 0 })
        this.sound.play('boom')
      }
      if (
        cycle >= 40 &&
        this.fwd &&
        Math.abs(this.fwd.x - this.camera - b.x) < 16 &&
        Math.abs(this.fwd.y - b.y) < 13
      ) {
        this.fwd = null
        this.damageGuardian()
      }
      return
    }
    if (b.phase === 2) {
      b.x = rx + 100
      b.y = GROUND - 40
      if (b.gap === null) {
        b.gap = this.wx
        for (const [i, pace] of [0.35, 0.6, 0.9].entries()) {
          const roller = newOb('roller', this.wx + 105 + i * 100, 0)
          roller.dir = pace
          this.obstacles.push(roller)
        }
        this.sound.play('warn')
      } else if (this.obstacles.every((o) => o.gone || o.passed)) {
        this.obstacles = []
        b.gap = null
        this.damageGuardian()
      }
      return
    }
    // Each bounce has a high mid-arc and a low landing outside the rover lane.
    const travel = Math.min(1, b.ticks / 115)
    b.x = rx + 115 - travel * 165
    b.y = GROUND - 15 - Math.sin(travel * Math.PI) * 61
    if (b.ticks === 1) this.sound.play('warn')
    if (
      Math.abs(b.x - rx) < 17 &&
      Math.abs(b.y - (GROUND - 12 - this.alt)) < 25
    ) {
      this.crashRover('TUMBLE BOUNCE')
      return
    }
    if (travel === 1) {
      b.ticks = 0
      this.damageGuardian()
    }
  }

  private updateLateGuardian(b: Guardian) {
    const rx = this.roverX
    const forwardHit = () => {
      if (
        !this.fwd ||
        Math.abs(this.fwd.x - this.camera - b.x) >= 16 ||
        Math.abs(this.fwd.y - b.y) >= 16
      )
        return false
      this.fwd = null
      return true
    }
    b.x = rx + 88 + Math.sin(b.ticks / 30) * 14
    b.y = GROUND - 55
    if (b.kind === 'geode') {
      if (b.phase === 1) {
        if (forwardHit()) this.damageGuardian()
      } else if (b.phase === 2) {
        if (b.ticks % 100 === 1)
          this.obstacles.push(newOb('floating', this.wx + 150, 0))
      } else {
        if (b.ticks % 130 === 1) {
          this.obstacles.push(newOb('well', this.wx + 45, 0))
          this.obstacles.push(newOb('floating', this.wx + 135, 0))
        }
        if (forwardHit()) this.damageGuardian()
      }
      return
    }
    if (b.phase === 1) {
      b.y = GROUND - 105
      if (b.gap === null) {
        b.gap = this.wx + 190
        this.bombs.push({ wx: b.gap, y: b.y })
        this.sound.play('warn')
      } else if (this.wx > b.gap + 65 + this.pods.length * 19) {
        b.gap = null
        this.damageGuardian()
      }
    } else if (b.phase === 2) {
      b.x = rx + 35
      b.y = GROUND - 78
      if (b.ticks % 110 === 1 && this.pods.length && !this.liftedPods.length)
        this.liftedPods = this.pods.splice(0)
      const shot = this.ups.find(
        (s) =>
          Math.abs(s.x - this.camera - (rx - 15)) < 24 &&
          Math.abs(s.y - (b.y + 20)) < 15,
      )
      if (shot || forwardHit()) {
        if (shot) this.ups = this.ups.filter((s) => s !== shot)
        this.pods.push(...this.liftedPods)
        this.liftedPods = []
        this.damageGuardian()
      }
    } else {
      b.x = rx + 105
      b.y = GROUND - 12
      if (b.gap === null) {
        b.gap = this.wx + 170
        this.obstacles.push(newOb('ramp', b.gap, 34))
      } else if (this.wx > b.gap + 34) {
        if (this.alt > 16 && this.speed >= BIG_AIR_SPEED) {
          b.gap = null
          this.damageGuardian()
        } else if (this.wx > b.gap + 100) b.gap = null
      }
    }
  }

  private checkpoint() {
    const kind = guardianForSection(this.level)
    if (kind && !this.guardianCleared) {
      this.beginGuardian(kind)
      return
    }
    const guardianCleared = this.guardianCleared
    const def = this.activeSection
    const index = this.level - 1
    const par = routePar(def, this.route) * 60
    const best = this.recordSplit(par)
    const spare = Math.max(0, Math.round((par - this.splitTicks) / 60))
    const bonus = CHECKPOINT_POINTS * this.level + spare * 100
    this.addScore(bonus, W / 2, 120)
    this.cheer(this.roverX, GROUND - 20, 24)
    this.cheer(
      this.sectionStart + this.sectionLen - this.camera,
      GROUND - 40,
      16,
    )
    this.sound.play('level')
    const sub = best
      ? `TIME ${(this.splitTicks / 60).toFixed(1)}S / BEST ${(best / 60).toFixed(1)}S`
      : spare > 0
        ? `${spare} SECONDS UNDER PAR  +${bonus}`
        : `+${bonus}`
    if (isOutpost(index)) {
      const data = checkpointReport(
        def.moon,
        {
          ticks: this.moonTicks,
          crashes: this.moonCrashes,
        },
        this.route,
        this.runMode === 'championship' || this.endlessLap > 0,
      )
      this.addScore(data.bonus, W / 2, 140)
      this.report = { data, ticks: REPORT_TICKS }
      const delivered = this.pods.filter((p) => p.cargo).length
      this.goodwill = Math.min(999, this.goodwill + 3 + delivered * 2)
      for (const pod of this.pods) pod.cargo = false
      if (
        !this.pods.length &&
        (!this.interactiveGarage || this.runMode === 'endless') &&
        (this.level < SECTION_COUNT || this.runMode === 'endless')
      ) {
        this.pods.push({ kind: 'turret', cargo: false })
      }
      this.moonTicks = 0
      this.moonCrashes = 0
    }
    if (this.runMode === 'time' && isOutpost(index)) {
      this.over = true
      this.banner = {
        text: 'TIME ATTACK COMPLETE',
        sub: 'SPLITS SAVED TO MEDAL BOARD',
        ticks: 9999,
      }
      return
    }
    this.splitTicks = 0
    this.splitCrashes = 0
    if (this.runMode === 'endless' && this.level >= SECTION_COUNT) {
      this.endlessLap++
      this.startSection(1)
      this.banner = { text: 'LAP ' + (this.endlessLap + 1), ticks: 100 }
      return
    }
    if (this.level >= SECTION_COUNT) {
      this.won = true
      this.over = true
      this.rallyCleared = true
      if (this.runMode === 'championship') {
        this.championshipCleared = true
        this.trueEnding ||= this.gems.size === 25
        if (this.trueEnding) this.paint = 2
      }
      this.addScore(FINISH_POINTS, W / 2, 130)
      this.sound.play('extra')
      this.saveCheckpoint()
      if (this.checkpointSave)
        this.checkpointSave = {
          ...this.checkpointSave,
          section: 1,
          score: 0,
          lives: START_LIVES,
          goodwill: 0,
          garage: false,
          tyres: false,
          scout: false,
          pods: [],
          route: undefined,
          usedTandem: undefined,
          championship: undefined,
        }
      this.banner = {
        text: this.trueEnding
          ? 'GOLDEN ROVER!'
          : this.runMode === 'championship'
            ? 'CHAMPION!'
            : 'RALLY COMPLETE!',
        sub: `THE FIVE MOONS ARE YOURS  +${FINISH_POINTS}`,
        ticks: 9999,
      }
      return
    }
    this.startSection(this.level + 1, guardianCleared)
    if (isOutpost(index)) {
      this.garage = !this.demo && this.interactiveGarage && this.campaignMode
      this.garageChoice = 0
      this.saveCheckpoint()
    }
    this.banner = {
      text: `CHECKPOINT ${def.letter}!`,
      sub,
      ticks: 110,
    }
  }

  private crashRover(why: string) {
    if (this.crash > 0) return
    this.lives--
    this.moonCrashes++
    this.splitCrashes++
    this.crash = CRASH_TICKS
    this.sparks(this.roverX, GROUND - 8 - this.alt, '#fb923c', 20)
    this.sparks(this.roverX, GROUND - 8 - this.alt, '#e2e8f0', 10)
    this.sound.play('die')
    this.banner = {
      text: 'CRASH!',
      sub: this.lives > 0 ? `${why}  ${this.lives} LEFT` : why,
      ticks: CRASH_TICKS,
    }
  }

  // --- scoring and effects ----------------------------------------------------

  private addScore(points: number, x: number, y: number) {
    if (this.demo || points <= 0) return
    this.score += points
    this.floaters.push({ x, y, text: String(points), life: 45 })
    if (this.score >= this.nextExtra && this.runMode !== 'time') {
      this.nextExtra += EXTRA_AT * 2
      this.lives++
      this.cheer(this.roverX, GROUND - 16 - this.alt, 20)
      this.sound.play('extra')
    }
  }

  private sparks(x: number, y: number, color: string, count: number) {
    for (let i = 0; i < count; i++) {
      const a = this.fxRng() * Math.PI * 2
      const s = 0.4 + this.fxRng() * 1.6
      this.particles.push({
        x,
        y,
        vx: Math.cos(a) * s,
        vy: Math.sin(a) * s - 0.8,
        life: 22 + Math.floor(this.fxRng() * 14),
        color,
      })
    }
  }

  /** A cosmetic sparkle burst (its own rng: never the game's). */
  private cheer(x: number, y: number, count: number) {
    this.fx.burst(x, y, this.fxRng, { count })
  }

  private updateEffects() {
    this.fx.update()
    if (this.report && --this.report.ticks <= 0) this.report = null
    for (const p of this.particles) {
      p.x += p.vx
      p.y += p.vy
      p.vy += 0.05
      p.life--
    }
    this.particles = this.particles.filter((p) => p.life > 0)
    for (const f of this.floaters) {
      f.y -= 0.3
      f.life--
    }
    this.floaters = this.floaters.filter((f) => f.life > 0)
  }

  // --- attract-mode pilot -----------------------------------------------------

  /**
   * Zaps ahead and overhead whenever it can, jumps craters, mines and anything it cannot zap in
   * time, floors it on the way to a ramp, jumps shells, zig saucers and pursuers as they arrive,
   * and eases off when a pebble is about to land on it.
   */
  private demoInput(): InputFrame {
    const held = {
      up: false,
      down: false,
      left: false,
      right: false,
      a: false,
      b: false,
      start: false,
    }
    const frame: InputFrame = { held, pressed: { ...held } }
    const jump = () => {
      held.up = true
      frame.pressed.up = true
    }
    if (this.tick % 5 === 0) {
      held.a = true
      frame.pressed.a = true
    }
    if (
      this.guardian?.kind === 'geode' &&
      this.guardian.phase !== 2 &&
      this.alt === 0
    )
      jump()
    if (this.guardian?.kind === 'tumble' && this.guardian.phase === 3)
      return frame
    // A pebble coming down on the rover: change pace to slip out from under it.
    const rx = this.roverX
    const danger = this.pebbles.find(
      (p) => Math.abs(p.x - rx) < 22 && p.y > GROUND - 90 && p.y < GROUND - 10,
    )
    if (danger) {
      if (danger.x >= rx) held.left = true
      else held.right = true
    }
    const front = this.wx + ROVER_HALF
    // A ramp ahead wants full speed.
    const ramp = this.obstacles.find(
      (o) =>
        (o.kind === 'ramp' || o.kind === 'geyser') &&
        !o.passed &&
        o.x - front < 220,
    )
    if (
      (ramp ||
        this.obstacles.some(
          (o) =>
            o.kind === 'bridge' && o.x - front < 150 && o.x + o.w > this.wx,
        )) &&
      !danger
    )
      held.right = true
    if (this.alt > 0) return frame
    // Something coming up behind passes under the rover: jump as it arrives.
    for (const p of this.pursuers) {
      const behind = this.wx - p.x
      if (!p.passed && behind > 24 && behind < 36) return (jump(), frame)
    }
    for (const s of this.shells) {
      const dist = s.x - this.wx
      if (dist > 30 && dist < 52) return (jump(), frame)
    }
    for (const sp of this.sprites) {
      if (sp.kind !== 'zig') continue
      const dist = sp.x - rx
      if (dist > 14 && dist < 54 && sp.y > ZIG_LOW - 10) return (jump(), frame)
    }
    for (const o of this.obstacles) {
      if (o.gone || o.passed) continue
      if (o.kind === 'crater') {
        // The gap behind a ramp is cleared by the ramp's own launch.
        const launch = this.obstacles.some(
          (r) =>
            (r.kind === 'ramp' || r.kind === 'geyser') &&
            !r.passed &&
            Math.abs(r.x + r.w + 8 - o.x) < 1,
        )
        if (launch) continue
        const lead = this.speed * 6 + 4
        if (o.x - front < lead && o.x + o.w > this.wx - 4) {
          jump()
          break
        }
      } else if (o.kind === 'mine' || o.kind === 'vent' || o.kind === 'lava') {
        if (o.x - front < this.speed * 6 + 4 && o.x + 4 > this.wx - 4) {
          jump()
          break
        }
      } else if (o.kind === 'creeper') {
        // A full vine is a wall; a bud gets zapped.
        const dist = o.x - front
        if (o.t > CREEPER_GROW * 0.4 && dist > 0 && dist < this.speed * 9) {
          jump()
          break
        }
      } else if (o.kind === 'tank') {
        const dist = o.x - 12 - front
        if (dist > 0 && dist < 40 + this.speed * 6) {
          jump()
          break
        }
      } else if (o.kind === 'rock' || o.kind === 'big' || o.kind === 'roller') {
        const r = rockR(o)
        const dist = o.x - r - front
        // Too close to zap away in time (a big one needs two): jump it.
        const needed = (o.kind === 'big' ? 40 : 18) + this.speed * 6
        if (dist > 0 && dist < needed && (this.fwd || o.kind === 'big')) {
          jump()
          break
        }
      }
    }
    return frame
  }

  // --- render -------------------------------------------------------------------

  render(g: CanvasRenderingContext2D) {
    this.renderSky(g)
    if (
      this.modeMenu !== null ||
      this.moonPicker !== null ||
      this.medalPicker !== null
    ) {
      this.renderModeMenu(g)
      return
    }
    this.renderGround(g)
    for (const o of this.obstacles)
      if (!o.gone && o.kind !== 'crater') this.renderOb(g, o)
    this.renderPost(g)
    this.renderRings(g)
    for (const sh of this.shells) this.renderShell(g, sh)
    for (const p of this.pursuers) this.renderPursuer(g, p)
    for (const b of this.bombs) this.renderBomb(g, b)
    for (const sp of this.sprites) this.renderSprite(g, sp)
    for (const p of this.pebbles) {
      glow(g, p.x, p.y - 3, 7, RAMPS.ember[3], 0.45)
      g.fillStyle = rgba(RAMPS.ember[3], 0.5)
      g.fillRect(Math.round(p.x) - 1, Math.round(p.y) - 7, 2, 3)
      drawSprite(g, PEBBLE_SPRITE, p.x, p.y)
    }
    if (this.fwd) {
      const x = Math.round(this.fwd.x - this.camera)
      const y = Math.round(this.fwd.y)
      glow(g, x, y, 10, RAMPS.gold[3], 0.6)
      g.fillStyle = rgba(RAMPS.gold[2], 0.55)
      g.fillRect(this.fwd.dir === -1 ? x + 3 : x - 10, y - 1, 7, 2)
      g.fillStyle = RAMPS.gold[3]
      g.fillRect(x - 4, y - 1, 8, 3)
      g.fillStyle = '#ffffff'
      g.fillRect(x - 2, y, 5, 1)
    }
    for (const s of this.ups) {
      const x = Math.round(s.x - this.camera)
      const y = Math.round(s.y)
      glow(g, x, y, 8, RAMPS.teal[3], 0.55)
      g.fillStyle = rgba(RAMPS.teal[2], 0.5)
      g.fillRect(x - 1, y + 3, 2, 5)
      g.fillStyle = RAMPS.teal[3]
      g.fillRect(x - 1, y - 4, 3, 7)
      g.fillStyle = '#ffffff'
      g.fillRect(x, y - 3, 1, 5)
    }
    this.renderTrain(g)
    this.renderGuardian(g)
    if (this.crash === 0 || this.crash > CRASH_TICKS - 8) this.renderRover(g)
    if (this.crash > CRASH_TICKS - 40) {
      const t = (CRASH_TICKS - this.crash) / 40
      const y = GROUND - 8 - this.alt
      glow(g, this.roverX, y, 12 + t * 34, RAMPS.ember[3], 0.8 * (1 - t))
      glow(g, this.roverX, y, 6 + t * 12, '#ffffff', 0.6 * (1 - t))
    }
    for (const p of this.particles) {
      g.globalAlpha = Math.max(0, Math.min(1, p.life / 30))
      g.fillStyle = INK
      g.fillRect(Math.round(p.x) - 1, Math.round(p.y) - 1, 3, 3)
      g.fillStyle = p.color
      g.fillRect(Math.round(p.x) - 1, Math.round(p.y) - 1, 2, 2)
    }
    g.globalAlpha = 1
    this.fx.render(g)
    for (const f of this.floaters)
      drawText(g, f.text, f.x, f.y, {
        align: 'center',
        color: RAMPS.gold[3],
        outline: INK,
      })
    if (this.moon === 2 && Math.floor(this.tick / 240) % 2 === 1) {
      g.fillStyle = rgba(
        '#b7654d',
        this.pods.some((p) => p.kind === 'lamp') ? 0.09 : 0.3,
      )
      g.fillRect(0, HUD_H, W, GROUND - HUD_H)
    }
    vignette(g, W, H, 0.3)
    if (this.moon === 4 && this.flareTicks === 0 && !this.guardian && !this.won)
      this.renderDarkness(g)
    this.renderHud(g)
    if (this.garage) this.renderGarage(g)
    if (this.won) this.renderCredits(g)
  }

  private renderDarkness(g: CanvasRenderingContext2D) {
    const x = this.roverX
    const y = GROUND - this.alt - 10
    const reach = this.pods.some((p) => p.kind === 'lamp') ? 170 : 100
    // Draw a dark mask around the headlight wedge (no destructive compositing).
    g.save()
    g.fillStyle = 'rgba(3,5,18,0.91)'
    g.beginPath()
    g.rect(0, HUD_H, W, H - HUD_H)
    g.moveTo(x - 28, y - 25)
    g.lineTo(x + reach, y - 48)
    g.lineTo(x + reach, GROUND + 13)
    g.lineTo(x - 28, GROUND + 13)
    g.closePath()
    g.fill('evenodd')
    g.restore()
  }

  private renderCredits(g: CanvasRenderingContext2D) {
    hudPanel(g, 24, 43, 272, 160)
    drawText(g, 'THE FIVE MOONS RALLY', W / 2, 54, {
      scale: 2,
      align: 'center',
      color: RAMPS.gold[4],
      outline: INK,
    })
    for (let i = 0; i < 5; i++) {
      const x = 54 + i * 53
      shadedOrb(
        g,
        x,
        98,
        15,
        [RAMPS.steel, RAMPS.sky, RAMPS.ember, RAMPS.purple, RAMPS.night][i]!,
      )
      drawText(g, '*', x, 96, {
        align: 'center',
        color: RAMPS.gold[4],
        outline: INK,
      })
    }
    if (this.trueEnding) {
      for (let i = 0; i < 5; i++) {
        const x = 54 + i * 53
        const y = 118 + Math.sin(this.tick / 10 + i) * 4
        shadedOrb(g, x, y, 4, RAMPS.gold)
        glow(g, x, y, 9, RAMPS.gold[3], 0.5)
      }
    }
    drawText(g, 'THE SPRITES DELIVERED THE LAST CRATES', W / 2, 125, {
      align: 'center',
      color: RAMPS.cream[4],
      outline: INK,
    })
    drawText(
      g,
      `MOON GEMS ${this.gems.size}/25   SCORE ${this.score}`,
      W / 2,
      142,
      { align: 'center', color: RAMPS.gold[4], outline: INK },
    )
    drawText(g, 'A KIND ROBOTS ARCADE GAME', W / 2, 166, {
      align: 'center',
      color: RAMPS.teal[4],
      outline: INK,
    })
    drawText(
      g,
      this.trueEnding
        ? 'GOLDEN ROVER - ALL GEMS!'
        : this.championshipCleared
          ? 'CHAMPIONSHIP CLEARED'
          : 'RALLY CLEARED - CHAMPIONSHIP UNLOCKED',
      W / 2,
      184,
      {
        align: 'center',
        color: RAMPS.gold[4],
        outline: INK,
      },
    )
  }

  private renderGuardian(g: CanvasRenderingContext2D) {
    const b = this.guardian
    if (!b) return
    const ramp =
      b.kind === 'tumble'
        ? RAMPS.earth
        : b.kind === 'grinder'
          ? RAMPS.sky
          : b.kind === 'geode'
            ? RAMPS.purple
            : b.kind === 'mischief'
              ? RAMPS.teal
              : RAMPS.ember
    if (b.kind === 'kiln' && b.phase < 3) {
      const segments = b.phase === 1 ? 5 : 3
      for (let i = segments; i > 0; i--)
        shadedOrb(
          g,
          b.x + i * 11,
          b.y + Math.sin((b.ticks + i * 12) / 20) * 13,
          9,
          ramp,
        )
    }
    const attackEvery = b.kind === 'grinder' ? 108 : 92
    const warning = b.ticks % attackEvery >= attackEvery - 24
    glow(g, b.x, b.y, warning ? 30 : 22, warning ? RAMPS.gold[4] : ramp[3], 0.5)
    if (b.kind === 'tumble') {
      if (b.phase === 1) {
        shadedOrb(g, b.x, b.y - 18, 18, ramp)
        shadedOrb(g, b.x - 18, b.y - 9, 8, ramp)
        shadedOrb(g, b.x + 18, b.y - 9, 8, ramp)
        for (const dx of [-10, 10]) {
          shadedOrb(g, b.x + dx, b.y + 6, 8, ramp)
          glow(g, b.x + dx, b.y + 5, 9, RAMPS.gold[3], 0.65)
        }
      } else if (b.phase === 3) {
        shadedOrb(g, b.x, b.y, 19, ramp)
        const angle = b.ticks / 8
        shadedOrb(
          g,
          b.x + Math.cos(angle) * 9,
          b.y + Math.sin(angle) * 9,
          6,
          RAMPS.gold,
        )
      }
    } else {
      bevel(g, b.x - 15, b.y - 11, 30, 22, ramp, { depth: 2 })
      g.fillStyle = '#ffffff'
      g.fillRect(b.x - 8, b.y - 5, 5, 4)
      g.fillRect(b.x + 3, b.y - 5, 5, 4)
    }
    if (b.kind === 'geode') {
      for (const dx of [-20, 0, 20])
        shadedOrb(g, b.x + dx, b.y - 12, 8, RAMPS.purple)
    }
    if (b.kind === 'mischief' && b.phase === 2) {
      glow(g, this.roverX - 15, GROUND - 42, 38, RAMPS.teal[3], 0.5)
      for (let i = 0; i < this.liftedPods.length; i++)
        bevel(g, this.roverX - 20 - i * 12, b.y + 28, 11, 8, RAMPS.gold, {
          depth: 1,
        })
    }
    if (b.kind === 'grinder' && b.phase === 3)
      bevel(g, b.x - 24, b.y + 4, 12, 8, RAMPS.steel, { depth: 1 })
    if (warning && !(b.kind === 'grinder' && b.phase === 2)) {
      const targetX = b.phase === 3 ? this.roverX + 92 : this.roverX + 45
      glow(g, targetX, GROUND - 2, 12, RAMPS.gold[4], 0.55)
      drawText(g, '!', targetX, GROUND - 16, {
        align: 'center',
        color: RAMPS.gold[4],
        outline: INK,
      })
    }
    hudPanel(g, 82, 45, 156, 30)
    drawText(g, `${GUARDIAN_NAME[b.kind]} ${b.phase}/3`, W / 2, 50, {
      align: 'center',
      color: ramp[4],
      outline: INK,
    })
    gauge(
      g,
      100,
      64,
      120,
      4,
      b.health / (b.kind === 'kiln' && b.phase === 2 ? 4 : 3),
      ramp,
    )
  }

  private renderTrain(g: CanvasRenderingContext2D) {
    if (this.gemX !== null) {
      const x = this.gemX - this.camera
      if (x > -12 && x < W + 12) {
        glow(g, x, GROUND - this.gemAlt - 7, 12, RAMPS.purple[4], 0.6)
        drawPaintedBox(
          g,
          PAINTED_GEM,
          x - 6,
          GROUND - this.gemAlt - 13,
          12,
          12,
          () => shadedOrb(g, x, GROUND - this.gemAlt - 7, 5, RAMPS.purple),
          { align: 'center' },
        )
      }
    }
    if (this.crateX !== null) {
      const x = Math.round(this.crateX - this.camera)
      if (x > -12 && x < W + 12) {
        bevel(g, x - 5, GROUND - 11, 11, 10, RAMPS.gold, { depth: 1 })
        g.fillStyle = RAMPS.leaf[3]
        g.fillRect(x - 1, GROUND - 9, 2, 6)
        g.fillRect(x - 3, GROUND - 7, 6, 2)
      }
    }
    let lastX = this.roverX - 11
    let lastY = GROUND - this.alt - 7
    for (const [i, pod] of this.pods.entries()) {
      const point = podPosition(this.trail, this.wx, i)
      const x = Math.round(point.x - this.camera)
      const y = Math.round(GROUND - point.alt)
      g.strokeStyle = RAMPS.steel[3]
      g.beginPath()
      g.moveTo(lastX, lastY)
      g.lineTo(x + 7, y - 7)
      g.stroke()
      const ramp =
        pod.kind === 'turret'
          ? RAMPS.ember
          : pod.kind === 'shield'
            ? RAMPS.sky
            : pod.kind === 'lamp'
              ? RAMPS.gold
              : pod.kind === 'magnet'
                ? RAMPS.purple
                : RAMPS.leaf
      bevel(g, x - 8, y - 15, 16, 10, ramp, { depth: 1 })
      if (pod.kind === 'lamp') glow(g, x, y - 12, 36, RAMPS.gold[3], 0.35)
      if (pod.cargo) bevel(g, x - 5, y - 21, 10, 7, RAMPS.gold, { depth: 1 })
      drawSprite(g, WHEEL_SPRITES[0], x - 7, y - 7, { anchor: 'topleft' })
      drawSprite(g, WHEEL_SPRITES[1], x + 1, y - 7, { anchor: 'topleft' })
      lastX = x - 8
      lastY = y - 7
    }
  }

  private renderModeMenu(g: CanvasRenderingContext2D) {
    hudPanel(g, 22, 33, 276, 194)
    const text =
      this.medalPicker !== null
        ? 'MEDAL BOARD'
        : this.moonPicker !== null
          ? 'TIME ATTACK'
          : 'FIVE MOONS RALLY'
    drawText(g, text, W / 2, 44, {
      scale: 2,
      align: 'center',
      color: RAMPS.gold[4],
      outline: INK,
    })
    if (this.medalPicker !== null) {
      const mode = (['rally', 'championship', 'time'] as const)[
        Math.floor(this.medalPicker / 5)
      ]!
      const moon = this.medalPicker % 5
      const [first, last] = moonRange(moon)
      drawText(g, mode.toUpperCase() + ' / ' + MOONS[moon], W / 2, 65, {
        align: 'center',
        color: RAMPS.teal[4],
        outline: INK,
      })
      drawText(g, 'TIME      PAR  CLEAN  TRAIN', 91, 83, {
        color: RAMPS.cream[4],
        outline: INK,
      })
      for (let i = first; i <= last; i++) {
        const key = mode + ':' + (i + 1)
        const best = this.splits[key]
        const mask = this.stamps[key] ?? 0
        const y = 98 + (i - first) * 15
        drawText(g, LETTERS[i]!, 42, y, { color: RAMPS.teal[4], outline: INK })
        drawText(g, best ? (best / 60).toFixed(2) + 'S' : '--', 80, y, {
          color: '#ffffff',
          outline: INK,
        })
        for (let bit = 0; bit < 3; bit++)
          drawText(g, mask & (1 << bit) ? '*' : '-', 150 + bit * 43, y, {
            color: mask & (1 << bit) ? RAMPS.gold[4] : RAMPS.steel[3],
            outline: INK,
          })
      }
      drawText(g, 'LEFT / RIGHT PAGE   B BACK', W / 2, 211, {
        align: 'center',
        color: RAMPS.cream[4],
        outline: INK,
      })
      return
    }
    const items = this.moonPicker !== null ? MOONS : this.modeItems
    const choice = this.moonPicker ?? this.modeMenu
    items.forEach((item, i) => {
      const y = 71 + i * 21
      hudPanel(g, 49, y, W - 98, 19, choice === i ? RAMPS.gold : RAMPS.purple)
      drawText(
        g,
        item === 'CHAMPIONSHIP' && !this.rallyCleared
          ? 'CHAMPIONSHIP - LOCKED'
          : item,
        W / 2,
        y + 6,
        { align: 'center', color: '#ffffff', outline: INK },
      )
    })
    drawText(
      g,
      this.moonPicker !== null ? 'A RACE   B BACK' : 'UP / DOWN   A SELECT',
      W / 2,
      211,
      { align: 'center', color: RAMPS.teal[4], outline: INK },
    )
  }

  private renderGarage(g: CanvasRenderingContext2D) {
    hudPanel(g, 26, 39, 268, 178)
    drawText(g, 'OUTPOST GARAGE', W / 2, 51, {
      align: 'center',
      color: RAMPS.gold[4],
      scale: 2,
      outline: INK,
    })
    drawText(
      g,
      `GOODWILL ${this.goodwill}   PODS ${this.pods.length}/${POD_LIMIT}`,
      W / 2,
      71,
      { align: 'center', color: RAMPS.teal[4], outline: INK },
    )
    GARAGE_ITEMS.forEach((item, i) => {
      const selected = i === this.garageChoice
      const cost =
        i < 5 ? POD_COST : i === 5 ? ROVER_COST : i === 6 ? 4 : i < 9 ? 2 : 0
      const x = 34 + Math.floor(i / 6) * 130
      const y = 87 + (i % 6) * 16
      if (selected) {
        g.fillStyle = RAMPS.night[3]
        g.fillRect(x, y - 4, 122, 16)
      }
      drawText(g, `${selected ? '>' : ' '} ${item}`, x + 3, y, {
        color: selected ? '#ffffff' : RAMPS.steel[4],
        outline: INK,
      })
      if (cost)
        drawText(g, String(cost), x + 119, y, {
          align: 'right',
          color: this.goodwill >= cost ? RAMPS.gold[4] : RAMPS.ember[4],
          outline: INK,
        })
    })
    const preview =
      this.garageChoice === 10
        ? 'ridge'
        : this.garageChoice === 11
          ? 'canyon'
          : this.route
    const routeHint =
      preview === 'ridge'
        ? 'AIR THREATS / HIGH GEMS'
        : preview === 'canyon'
          ? 'GROUND THREATS / LOW GEMS'
          : 'CHOOSE A FORK'
    drawText(
      g,
      this.scout
        ? `${routeHint} / PAR ${moonPar(this.moon, preview, this.runMode === 'championship')}S`
        : `FORK PAR ${moonPar(this.moon, 'ridge', this.runMode === 'championship')}S / ${moonPar(this.moon, 'canyon', this.runMode === 'championship')}S`,
      W / 2,
      187,
      {
        align: 'center',
        color: RAMPS.gold[4],
        outline: INK,
      },
    )
    drawText(
      g,
      `A SELECT   B DEPART   ${(this.route ?? 'STANDARD').toUpperCase()}`,
      W / 2,
      199,
      {
        align: 'center',
        color: RAMPS.teal[4],
        outline: INK,
      },
    )
  }

  private renderSky(g: CanvasRenderingContext2D) {
    // The banded night, the galaxy, the horizon glow and the blue world: painted once.
    const moon = this.moon
    const sky =
      this.runMode === 'championship'
        ? ['#030313', '#11142e', '#26204a', '#49385e']
        : moon === 1
          ? ['#051928', '#14364a', '#2c617d', '#75b7ce', '#b2e4f2']
          : moon === 2
            ? ['#210c16', '#521726', '#8b2d2a', '#c55a38', '#f39b61']
            : moon === 3
              ? ['#160a35', '#4c2475', '#904ba0', '#4da1aa', '#b6e7dc']
              : moon === 4
                ? ['#030313', '#080c22', '#121a36', '#1f2750']
                : SKY_BANDS
    // A painted sky (kr-arcade t-192) for the first three moons' rally; the ranges still scroll over it.
    const painted =
      this.runMode === 'championship' ? undefined : PAINTED_SKIES[moon]
    const codeSky = () => {
      cachedLayer(
        g,
        `rover-ramble-sky-${moon}-${this.runMode === 'championship'}`,
        W,
        H,
        (k) => {
          bandedGradient(k, 0, 0, W, GROUND, sky, 6)
          for (let i = 0; i < 9; i++) {
            const t = i / 8
            glow(
              k,
              10 + t * 190,
              50 + t * 70,
              26 - Math.abs(t - 0.5) * 14,
              i % 2 ? RAMPS.pink[2] : RAMPS.purple[3],
              0.16,
            )
          }
          glow(k, 110, GROUND, 190, RAMPS.pink[2], 0.22)
          const { x, y, r } = PLANET
          glow(k, x, y, r + 16, RAMPS.sky[3], 0.4)
          k.save()
          k.beginPath()
          k.arc(x, y, r, 0, Math.PI * 2)
          k.clip()
          bandedGradient(
            k,
            x - r,
            y - r,
            r * 2,
            r * 2,
            [RAMPS.water[4], RAMPS.water[3], RAMPS.water[2], RAMPS.water[1]],
            3,
          )
          // Continents, lit along their upper edges.
          const lands: [number, number, number, number][] = [
            [-14, -10, 9, 5],
            [-10, -6, 6, 7],
            [3, -2, 10, 4],
            [6, 2, 6, 6],
            [-6, 8, 7, 4],
          ]
          for (const [dx, dy, w, h] of lands) {
            k.fillStyle = RAMPS.leaf[2]
            k.fillRect(x + dx, y + dy, w, h)
            k.fillStyle = RAMPS.leaf[3]
            k.fillRect(x + dx, y + dy, w - 1, 1)
          }
          k.fillStyle = rgba(RAMPS.cream[4], 0.7)
          k.fillRect(x - 16, y - 2, 12, 1)
          k.fillRect(x + 2, y - 12, 9, 1)
          k.fillRect(x - 4, y + 13, 14, 1)
          // The night side, in two steps.
          k.fillStyle = rgba(INK, 0.35)
          k.beginPath()
          k.arc(x + r * 0.35, y + r * 0.3, r, 0, Math.PI * 2)
          k.fill()
          k.fillStyle = rgba(INK, 0.45)
          k.beginPath()
          k.arc(x + r * 0.7, y + r * 0.6, r, 0, Math.PI * 2)
          k.fill()
          k.restore()
          k.strokeStyle = RAMPS.sky[4]
          k.lineWidth = 1
          k.beginPath()
          k.arc(x, y, r - 0.5, Math.PI * 0.95, Math.PI * 1.55)
          k.stroke()
          shadedOrb(k, 196, HUD_H + 20, 5, RAMPS.cream, { glint: false })
        },
      )
      // The stars creep by with the course; three ranges of mountains roll past faster.
      const drift = ((this.camera * 0.04) % W) + W
      g.save()
      g.translate(-Math.round(drift % W), 0)
      drawStars(g, STARS, this.tick, RAMPS.purple)
      g.translate(W, 0)
      drawStars(g, STARS, this.tick, RAMPS.purple)
      g.restore()
    }
    if (painted)
      drawPainted(g, painted, 0, 0, W, GROUND, codeSky, { fit: 'cover' })
    else codeSky()
    for (const range of RANGES)
      scrollStrip(
        g,
        `rover-ramble-range-${moon}-${range.key}`,
        range.top,
        GROUND - range.top,
        this.camera * range.rate,
        (k) =>
          paintRange(
            k,
            moon === 1
              ? { ...range, ramp: RAMPS.sky }
              : moon === 2
                ? { ...range, ramp: RAMPS.ember }
                : range,
          ),
      )
  }

  private renderGround(g: CanvasRenderingContext2D) {
    scrollStrip(g, 'rover-ramble-track', GROUND, 16, this.camera, paintTrack)
    scrollStrip(
      g,
      'rover-ramble-foreground',
      GROUND + 16,
      H - GROUND - 16,
      this.camera * 1.5,
      paintForeground,
    )
    if (this.moon === 1 || this.moon === 2) {
      g.fillStyle = rgba(this.moon === 1 ? '#85d6ff' : '#b54624', 0.35)
      g.fillRect(0, GROUND, W, H - GROUND)
    }
    for (const o of this.obstacles) {
      if (o.kind !== 'crater' || o.gone) continue
      const sx = Math.round(o.x - this.camera)
      const w = Math.round(o.w)
      // The pit: ink edge, shadowed left wall, lit right wall, dark floor.
      CRATER_ROWS.forEach((colour, row) => {
        const inset = Math.round((row * 4) / 14)
        const left = sx + inset
        const right = sx + w - inset
        g.fillStyle = INK
        g.fillRect(left - 1, GROUND + row, right - left + 2, 1)
        g.fillStyle = colour
        g.fillRect(left, GROUND + row, right - left, 1)
        g.fillStyle = row < 10 ? DUST[3] : DUST[2]
        g.fillRect(right - 2, GROUND + row, 2, 1)
        g.fillStyle = DUST[0]
        g.fillRect(left, GROUND + row, 1, 1)
      })
      g.fillStyle = INK
      g.fillRect(sx + 3, GROUND + 14, w - 6, 1)
      // Raised lips either side, lit on top.
      for (const lx of [sx - 4, sx + w]) {
        g.fillStyle = INK
        g.fillRect(lx, GROUND - 3, 5, 1)
        g.fillRect(lx - 1, GROUND - 2, 7, 2)
        g.fillStyle = DUST[3]
        g.fillRect(lx, GROUND - 2, 5, 2)
        g.fillStyle = DUST[4]
        g.fillRect(lx + 1, GROUND - 2, 3, 1)
      }
    }
  }

  private renderOb(g: CanvasRenderingContext2D, o: Ob) {
    const sx = Math.round(o.x - this.camera)
    if (sx < -70 || sx > W + 70) return
    switch (o.kind) {
      case 'floating':
        glow(g, sx, GROUND - 50, 15, RAMPS.purple[3], 0.5)
        shadedOrb(g, sx, GROUND - 50, 8, RAMPS.purple)
        break
      case 'well':
        for (let i = 1; i <= 3; i++)
          glow(g, sx, GROUND - i * 9, 9 + i * 5, RAMPS.teal[3], 0.35)
        break
      case 'crystal':
        for (const dx of [-12, 12]) {
          bevel(g, sx + dx, GROUND - 47, 5, 47, RAMPS.purple, { depth: 1 })
          shadedOrb(g, sx + dx, GROUND - 48, 7, RAMPS.teal)
        }
        bevel(g, sx - 12, GROUND - 50, 28, 5, RAMPS.purple, { depth: 1 })
        break
      case 'flare':
        glow(g, sx, GROUND - 8, 15, RAMPS.gold[4], 0.6)
        bevel(g, sx - 4, GROUND - 12, 8, 11, RAMPS.gold, { depth: 1 })
        break
      case 'mimic':
        bevel(g, sx - 5, GROUND - 11, 11, 10, RAMPS.gold, { depth: 1 })
        g.fillStyle = Math.floor(this.tick / 7) % 3 === 0 ? RAMPS.ember[4] : INK
        g.fillRect(sx - 3, GROUND - 8, 6, 2)
        break
      case 'bridge': {
        bevel(g, sx, GROUND - 3, Math.max(12, o.w), 9, RAMPS.sky, { depth: 1 })
        g.strokeStyle = INK
        for (let i = 0; i < Math.min(5, o.t); i++) {
          const x = sx + 4 + i * 5
          g.beginPath()
          g.moveTo(x, GROUND - 3)
          g.lineTo(x + 3, GROUND + 3)
          g.stroke()
        }
        break
      }
      case 'icicle': {
        g.fillStyle = RAMPS.sky[3]
        g.fillRect(sx - 16, GROUND - 50, 32, 7)
        g.fillRect(sx - 15, GROUND - 44, 4, 42)
        g.fillRect(sx + 11, GROUND - 44, 4, 42)
        for (let i = -8; i <= 8; i += 8) {
          g.fillStyle = RAMPS.sky[4]
          g.fillRect(sx + i, GROUND - 44, 3, 11)
        }
        break
      }
      case 'vent':
      case 'lava': {
        const phase = thermalPhase(o.t)
        bevel(g, sx - 9, GROUND - 5, 18, 5, RAMPS.ember, { depth: 1 })
        if (phase !== 'quiet') glow(g, sx, GROUND - 8, 14, RAMPS.ember[4], 0.65)
        if (phase === 'active') {
          for (let i = 0; i < 4; i++)
            shadedOrb(
              g,
              sx + Math.sin((this.tick + i * 9) / 9) * 7,
              GROUND - 8 - i * 7,
              5,
              RAMPS.ember,
            )
        }
        break
      }
      case 'geyser': {
        glow(g, sx + o.w / 2, GROUND - 8, 19, RAMPS.gold[3], 0.5)
        for (let i = 0; i < 5; i++)
          shadedOrb(
            g,
            sx + o.w / 2 + Math.sin((this.tick + i * 5) / 8) * 5,
            GROUND - 4 - i * 5,
            3,
            RAMPS.ember,
          )
        break
      }
      case 'mine': {
        dropShadow(g, sx + 1, GROUND, 7, 2, 0.4)
        g.fillStyle = INK
        g.fillRect(sx - 6, GROUND - 6, 12, 6)
        g.fillStyle = RAMPS.steel[2]
        g.fillRect(sx - 5, GROUND - 5, 10, 4)
        g.fillStyle = RAMPS.steel[4]
        g.fillRect(sx - 4, GROUND - 5, 6, 1)
        // The blinking sparkle on top is its tell.
        if (Math.floor(this.tick / 10) % 2 === 0) {
          glow(g, sx, GROUND - 9, 8, RAMPS.ember[3], 0.6)
          g.fillStyle = RAMPS.ember[4]
          g.fillRect(sx - 1, GROUND - 9, 2, 3)
        }
        break
      }
      case 'tank': {
        const cycle = this.moon === 2 ? 130 : this.moon === 1 ? 150 : TANK_CYCLE
        const lifting = o.t > cycle - TANK_LIFT && o.t < cycle
        dropShadow(g, sx, GROUND, 14, 2, 0.45)
        if (fittedSprite(PAINTED_TANK)) {
          // The painted tank noses up before a shell goes out, its muzzle glowing: the same tell.
          g.save()
          g.translate(sx + 14, GROUND)
          if (lifting) g.rotate(-0.12)
          drawPaintedBox(g, PAINTED_TANK, -34, -20, 34, 20, () => {})
          g.restore()
          if (lifting) glow(g, sx - 20, GROUND - 19, 7, RAMPS.ember[3], 0.6)
          break
        }
        g.fillStyle = INK
        g.fillRect(sx - 14, GROUND - 11, 28, 11)
        g.fillStyle = RAMPS.steel[1]
        g.fillRect(sx - 13, GROUND - 4, 26, 4)
        const tankRamp =
          this.moon === 1
            ? RAMPS.sky
            : this.moon === 2
              ? RAMPS.ember
              : RAMPS.purple
        g.fillStyle = tankRamp[2]
        g.fillRect(sx - 12, GROUND - 10, 24, 6)
        g.fillStyle = tankRamp[4]
        g.fillRect(sx - 12, GROUND - 10, 24, 1)
        for (let i = 0; i < 4; i++) {
          g.fillStyle = RAMPS.steel[3]
          g.fillRect(
            sx - 11 + i * 6 + (Math.floor(this.tick / 4) % 2),
            GROUND - 3,
            3,
            2,
          )
        }
        // The turret and its barrel, which lifts before a shell goes out.
        g.fillStyle = INK
        g.fillRect(sx - 6, GROUND - 17, 13, 7)
        g.fillStyle = tankRamp[3]
        g.fillRect(sx - 5, GROUND - 16, 11, 5)
        const lift = lifting ? 5 : 0
        g.fillStyle = INK
        g.fillRect(sx - 20, GROUND - 15 - lift, 15, 4)
        g.fillStyle = RAMPS.steel[3]
        g.fillRect(sx - 19, GROUND - 14 - lift, 13, 2)
        if (lifting)
          glow(g, sx - 20, GROUND - 15 - lift, 7, RAMPS.ember[3], 0.6)
        break
      }
      case 'creeper': {
        const h = vineHeight(o)
        dropShadow(g, sx, GROUND, 6, 2, 0.35)
        if (o.t < CREEPER_GROW * 0.4) {
          // A bud swelling at the root: the moment to zap it.
          const r = 3 + Math.floor(o.t / 8)
          shadedOrb(g, sx, GROUND - r, r, RAMPS.leaf)
          if (Math.floor(this.tick / 8) % 2 === 0)
            glow(g, sx, GROUND - r, r + 5, RAMPS.pink[3], 0.4)
        } else {
          g.fillStyle = INK
          g.fillRect(sx - 3, GROUND - h - 1, 6, h + 1)
          g.fillStyle = RAMPS.leaf[2]
          g.fillRect(sx - 2, GROUND - h, 4, h)
          g.fillStyle = RAMPS.leaf[4]
          g.fillRect(sx - 2, GROUND - h, 1, h)
          for (let y = 4; y < h; y += 6) {
            const side = (y / 6) % 2 ? 1 : -1
            g.fillStyle = RAMPS.leaf[3]
            g.fillRect(sx + (side > 0 ? 2 : -5), GROUND - y - 1, 3, 2)
          }
          g.fillStyle = RAMPS.pink[3]
          g.fillRect(sx - 2, GROUND - h - 2, 4, 3)
        }
        break
      }
      case 'devil': {
        for (let i = 0; i < 8; i++) {
          const y = GROUND - 3 - i * 4
          const sway = Math.round(
            Math.sin(this.tick / 4 + i * 0.9) * (2 + i * 0.4),
          )
          const w = 4 + i * 2
          g.fillStyle = rgba(DUST[3], 0.75)
          g.fillRect(sx - Math.floor(w / 2) + sway, y, w, 2)
          g.fillStyle = rgba(DUST[4], 0.8)
          g.fillRect(sx - Math.floor(w / 2) + sway, y, Math.max(1, w >> 2), 1)
        }
        break
      }
      case 'ramp': {
        dropShadow(g, sx + o.w / 2, GROUND, o.w / 2 + 2, 2, 0.35)
        for (let c = 0; c < o.w; c++) {
          const h = Math.max(1, Math.round((c / (o.w - 1)) * 10))
          g.fillStyle = INK
          g.fillRect(sx + c, GROUND - h - 1, 1, h + 1)
          g.fillStyle = STONE[2]
          g.fillRect(sx + c, GROUND - h, 1, h)
          g.fillStyle = STONE[4]
          g.fillRect(sx + c, GROUND - h, 1, 1)
        }
        g.fillStyle = HULL[3]
        for (let c = 6; c < o.w - 4; c += 8)
          g.fillRect(sx + c, GROUND - 3, 3, 1)
        break
      }
      default:
        this.renderRock(g, o)
    }
  }

  /** The target ring a bomber's bomb will land in, on the track ahead. */
  private renderRings(g: CanvasRenderingContext2D) {
    const rings = [
      ...this.sprites
        .filter((sp) => sp.kind === 'bomber' && !sp.dropped && sp.y > 0)
        .map((sp) => sp.targetWx),
      ...this.bombs.map((b) => b.wx),
    ]
    for (const wx of rings) {
      const sx = Math.round(wx - this.camera)
      if (sx < -20 || sx > W + 20) continue
      const pulse = Math.floor(this.tick / 6) % 2
      g.fillStyle = rgba(RAMPS.ember[3], pulse ? 0.9 : 0.5)
      g.fillRect(sx - 15, GROUND + 1, 30, 1)
      g.fillRect(sx - 12, GROUND + 3, 24, 1)
      g.fillRect(sx - 15, GROUND + 2, 2, 1)
      g.fillRect(sx + 13, GROUND + 2, 2, 1)
    }
  }

  private renderBomb(g: CanvasRenderingContext2D, b: Bomb) {
    const sx = Math.round(b.wx - this.camera)
    glow(g, sx, b.y, 8, RAMPS.ember[3], 0.4)
    g.fillStyle = INK
    g.fillRect(sx - 3, Math.round(b.y) - 3, 7, 7)
    g.fillStyle = RAMPS.steel[2]
    g.fillRect(sx - 2, Math.round(b.y) - 2, 5, 5)
    g.fillStyle = RAMPS.steel[4]
    g.fillRect(sx - 2, Math.round(b.y) - 2, 2, 2)
    g.fillStyle = RAMPS.gold[4]
    g.fillRect(sx, Math.round(b.y) - 5, 1, 2)
  }

  private renderShell(g: CanvasRenderingContext2D, s: Shell) {
    const sx = Math.round(s.x - this.camera)
    glow(g, sx, GROUND - 5, 8, RAMPS.ember[3], 0.5)
    g.fillStyle = INK
    g.fillRect(sx - 4, GROUND - 7, 9, 5)
    g.fillStyle = RAMPS.ember[3]
    g.fillRect(sx - 3, GROUND - 6, 7, 3)
    g.fillStyle = RAMPS.gold[4]
    g.fillRect(sx - 3, GROUND - 6, 3, 1)
  }

  /** A buggy coming up from behind: it faces right and passes under a jump. */
  private renderPursuer(g: CanvasRenderingContext2D, p: Pursuer) {
    const sx = Math.round(p.x - this.camera)
    if (sx < -30 || sx > W + 30) return
    dropShadow(g, sx, GROUND, 11, 2, 0.4)
    g.fillStyle = INK
    g.fillRect(sx - 12, GROUND - 11, 24, 8)
    g.fillStyle = RAMPS.purple[2]
    g.fillRect(sx - 11, GROUND - 10, 22, 6)
    g.fillStyle = RAMPS.purple[4]
    g.fillRect(sx - 11, GROUND - 10, 22, 1)
    g.fillStyle = INK
    g.fillRect(sx - 3, GROUND - 16, 10, 6)
    g.fillStyle = RAMPS.sky[3]
    g.fillRect(sx - 2, GROUND - 15, 8, 4)
    glow(g, sx + 14, GROUND - 7, 7, RAMPS.gold[3], 0.6)
    g.fillStyle = RAMPS.gold[4]
    g.fillRect(sx + 11, GROUND - 8, 3, 3)
    const spin = Math.floor(this.tick / 3) % 2
    for (const wx of [sx - 8, sx + 7]) {
      g.fillStyle = INK
      g.fillRect(wx - 3, GROUND - 6, 7, 7)
      g.fillStyle = spin ? RAMPS.steel[3] : RAMPS.steel[2]
      g.fillRect(wx - 2, GROUND - 5, 5, 5)
    }
  }

  /** The rear-view strip: a blip slides in as something closes from behind. */
  private renderRearView(g: CanvasRenderingContext2D) {
    hudPanel(g, 2, HUD_H + 3, 58, 13)
    drawText(g, 'REAR', 6, HUD_H + 6, { color: RAMPS.teal[4], outline: INK })
    g.fillStyle = INK
    g.fillRect(34, HUD_H + 8, 22, 3)
    g.fillStyle = RAMPS.night[3]
    g.fillRect(35, HUD_H + 9, 20, 1)
    g.fillStyle = HULL[3]
    g.fillRect(53, HUD_H + 7, 3, 5)
    for (const p of this.pursuers) {
      const behind = this.wx - p.x
      if (p.passed || behind > 330) continue
      const bx = 53 - Math.round(Math.max(0, behind / 330) * 18)
      if (behind > 120 || Math.floor(this.tick / 4) % 2 === 0) {
        glow(g, bx, HUD_H + 9.5, 6, RAMPS.pink[3], 0.7)
        g.fillStyle = RAMPS.pink[4]
        g.fillRect(bx - 1, HUD_H + 7, 3, 5)
      }
    }
  }

  /** The time board at an outpost: split against par and the stamps earned. */
  private renderReport(g: CanvasRenderingContext2D) {
    if (!this.report) return
    const r = this.report.data
    hudPanel(g, 60, 70, 200, 78)
    drawText(g, `${r.name} MOON OUTPOST`, W / 2, 76, {
      align: 'center',
      color: RAMPS.gold[4],
      outline: INK,
    })
    drawText(g, `TIME ${r.seconds} S   PAR ${r.par} S`, W / 2, 90, {
      align: 'center',
      color: r.underPar ? RAMPS.leaf[4] : RAMPS.ember[4],
      outline: INK,
    })
    const stamps: [string, boolean][] = [
      ['UNDER PAR', r.underPar],
      ['NO SCRAPE', r.noScrape],
    ]
    stamps.forEach(([label, earned], i) => {
      drawText(g, `${earned ? '*' : '-'} ${label}`, 78, 106 + i * 12, {
        color: earned ? RAMPS.gold[4] : RAMPS.night[4],
        outline: INK,
      })
    })
    drawText(g, `BONUS +${r.bonus}`, W / 2, 134, {
      align: 'center',
      color: '#ffffff',
      outline: INK,
    })
  }

  private renderRock(g: CanvasRenderingContext2D, o: Ob) {
    const sx = o.x - this.camera
    const r = rockR(o)
    const cy = GROUND - r
    const roller = o.kind === 'roller'
    const ramp = roller ? RAMPS.earth : STONE
    dropShadow(g, sx + 2, GROUND, r + 3, 2, 0.45)
    if (fittedSprite(PAINTED_BOULDER)) {
      // The painted boulder fills the stone's circle; a roller turns as it comes.
      if (roller)
        for (let i = 0; i < 3; i++) {
          const age = (this.tick / 3 + i) % 3
          g.fillStyle = rgba(DUST[4], 0.45 - age * 0.13)
          const s = 2 + Math.floor(age)
          g.fillRect(
            Math.round(sx + r + 2 + age * 4),
            GROUND - 2 - s - Math.round(age),
            s,
            s,
          )
        }
      g.save()
      g.translate(sx, cy)
      if (roller) g.rotate(-this.tick * 0.1)
      drawPaintedBox(
        g,
        PAINTED_BOULDER,
        -r - 1,
        -r - 1,
        r * 2 + 2,
        r * 2 + 2,
        () => {},
        {
          align: 'center',
        },
      )
      g.restore()
      return
    }
    if (roller) {
      // Dust kicked up behind a rolling boulder.
      for (let i = 0; i < 3; i++) {
        const age = (this.tick / 3 + i) % 3
        g.fillStyle = rgba(DUST[4], 0.45 - age * 0.13)
        const s = 2 + Math.floor(age)
        g.fillRect(
          Math.round(sx + r + 2 + age * 4),
          GROUND - 2 - s - Math.round(age),
          s,
          s,
        )
      }
    }
    shadedOrb(g, sx, cy, r, ramp)
    // Pits on the stone (they turn with a roller), each with a lit lower lip.
    const spin = roller ? -this.tick * 0.1 : 0.6
    for (let i = 0; i < 3; i++) {
      const a = spin + (i * Math.PI * 2) / 3
      const d = r * (i === 0 ? 0.25 : 0.55)
      const px = Math.round(sx + Math.cos(a) * d)
      const py = Math.round(cy + Math.sin(a) * d)
      g.fillStyle = ramp[0]
      g.fillRect(px, py, 2, 1)
      g.fillStyle = ramp[3]
      g.fillRect(px, py + 1, 2, 1)
    }
    // Rim light on the lit shoulder.
    g.strokeStyle = ramp[4]
    g.lineWidth = 1
    g.beginPath()
    g.arc(sx, cy, r - 0.5, Math.PI * 1.05, Math.PI * 1.45)
    g.stroke()
  }

  private renderPost(g: CanvasRenderingContext2D) {
    const sx = Math.round(this.sectionStart + this.sectionLen - this.camera)
    if (sx < -20 || sx > W + 20) return
    const letter = LETTERS[this.level - 1]!
    dropShadow(g, sx + 3, GROUND, 8, 2, 0.4)
    bevel(g, sx - 3, GROUND - 4, 8, 4, RAMPS.steel, { depth: 1 })
    bevel(g, sx, GROUND - 40, 3, 37, RAMPS.steel, { depth: 1 })
    // The pennant ripples a column at a time.
    for (let c = 0; c < 15; c++) {
      const dy = Math.round(Math.sin(this.tick / 7 - c * 0.5) * (c / 14) * 2)
      const x = sx + 3 + c
      const top = GROUND - 40 + dy
      g.fillStyle = INK
      g.fillRect(x, top - 1, 1, 14)
      if (c === 14) continue
      g.fillStyle = RAMPS.pink[2]
      g.fillRect(x, top, 1, 12)
      g.fillStyle = RAMPS.pink[3]
      g.fillRect(x, top, 1, 2)
      g.fillStyle = RAMPS.pink[4]
      g.fillRect(x, top, 1, 1)
      g.fillStyle = RAMPS.pink[1]
      g.fillRect(x, top + 10, 1, 2)
    }
    drawText(g, letter, sx + 10, GROUND - 37, {
      align: 'center',
      color: '#ffffff',
      outline: RAMPS.pink[0],
    })
    const pulse = 0.4 + 0.3 * Math.sin(this.tick / 8)
    glow(g, sx + 1, GROUND - 43, 12, RAMPS.gold[3], pulse)
    shadedOrb(g, sx + 1, GROUND - 43, 2.5, RAMPS.gold, { glint: false })
  }

  private renderSprite(g: CanvasRenderingContext2D, sp: Sprite) {
    const frame = Math.floor((this.tick + sp.phase * 10) / 6) % 2
    const tint =
      sp.kind === 'zig'
        ? RAMPS.ember[3]
        : sp.kind === 'bomber'
          ? RAMPS.gold[3]
          : RAMPS.purple[3]
    glow(g, sp.x, sp.y + 3, 14, tint, 0.35)
    // The painted saucer keeps one pose; its rim lights chase in the glow under it.
    drawPaintedSprite(
      g,
      PAINTED_SAUCER,
      frame ? SAUCER_SPRITES[1] : SAUCER_SPRITES[0],
      sp.x,
      sp.y,
      { flipX: sp.vx < 0 },
    )
  }

  private renderRover(g: CanvasRenderingContext2D) {
    const x = Math.round(this.roverX)
    const y = Math.round(GROUND - this.alt)
    const grounded = this.alt === 0
    const bounce = grounded ? Math.floor(this.tick / 5) % 2 : 0
    // Its shadow stays on the dust, shrinking as it jumps.
    const lift = Math.min(1, this.alt / 40)
    dropShadow(g, x + 1, GROUND, 13 - lift * 6, 2, 0.45 - lift * 0.2)
    if (grounded) {
      // Dust thrown up behind the back wheel.
      for (let i = 0; i < 3; i++) {
        const age = (this.tick / 4 + i) % 3
        const s = 1 + Math.floor(age)
        g.fillStyle = rgba(DUST[4], 0.5 - age * 0.15)
        g.fillRect(
          Math.round(x - 13 - age * 5),
          y - 2 - s - Math.round(age * 1.5),
          s + 1,
          s,
        )
      }
    }
    const beacon = Math.floor(this.tick / 12) % 2
    if (beacon === 0) glow(g, x - 9, y - 23 - bounce, 8, RAMPS.ember[2], 0.6)
    if (fittedSprite(PAINTED_ROVER)) {
      // The painted rover, wheels and all, in the box the body and wheels fill.
      drawPaintedBox(
        g,
        PAINTED_ROVER,
        x - 14,
        y - 26 - bounce,
        28,
        26,
        () => {},
      )
      if (this.paint || this.trueEnding) {
        g.fillStyle = this.trueEnding
          ? RAMPS.gold[3]
          : this.paint === 1
            ? RAMPS.teal[3]
            : RAMPS.pink[3]
        g.fillRect(x - 9, y - 12 - bounce, 18, 3)
      }
      return
    }
    drawSprite(g, ROVER_SPRITES[beacon]!, x - 12, y - 25 - bounce, {
      anchor: 'topleft',
    })
    if (this.paint || this.trueEnding) {
      g.fillStyle = this.trueEnding
        ? RAMPS.gold[3]
        : this.paint === 1
          ? RAMPS.teal[3]
          : RAMPS.pink[3]
      g.fillRect(x - 9, y - 12 - bounce, 18, 3)
    }
    const spin = Math.floor(this.wx / 4) % 2
    for (let i = 0; i < 3; i++) {
      const wx = x - 8 + i * 8
      const hop = grounded && (i + Math.floor(this.tick / 4)) % 3 === 0 ? 1 : 0
      drawSprite(g, WHEEL_SPRITES[spin]!, wx - 4, y - 7 - hop, {
        anchor: 'topleft',
      })
    }
  }

  private renderHud(g: CanvasRenderingContext2D) {
    // The console strip, with four boxes on it.
    bandedGradient(g, 0, 0, W, HUD_H, [RAMPS.night[2], RAMPS.night[0]], 2)
    g.fillStyle = INK
    g.fillRect(0, HUD_H - 1, W, 1)
    g.fillStyle = RAMPS.night[4]
    g.fillRect(0, HUD_H - 2, W, 1)
    hudPanel(g, 2, 2, 80, 19)
    drawText(g, String(this.score).padStart(6, '0'), 7, 5, {
      scale: 2,
      color: RAMPS.gold[3],
      shadow: INK,
    })
    // Time against par, and the course gauge from this checkpoint to the next.
    hudPanel(g, 86, 2, 104, 19)
    const secs = Math.floor(this.sectionTicks / 60)
    const par = routePar(this.activeSection, this.route)
    drawText(g, `TIME ${secs}  PAR ${par}`, 92, 4, {
      color: secs <= par ? RAMPS.leaf[4] : RAMPS.ember[4],
      outline: INK,
    })
    const letter = LETTERS[this.level - 1]!
    const next = LETTERS[this.level] ?? '*'
    const progress = Math.min(
      1,
      (this.wx - this.sectionStart) / this.sectionLen,
    )
    drawText(g, letter, 91, 13, { color: RAMPS.teal[4], outline: INK })
    gauge(g, 100, 14, 76, 4, progress, RAMPS.pink)
    const mx = 100 + Math.round(76 * progress)
    g.fillStyle = INK
    g.fillRect(mx - 2, 12, 4, 3)
    g.fillStyle = HULL[3]
    g.fillRect(mx - 1, 12, 2, 2)
    drawText(g, next, 180, 13, { color: RAMPS.pink[3], outline: INK })
    hudPanel(g, 194, 2, 56, 19)
    for (let i = 0; i < Math.min(this.lives - 1, 4); i++)
      drawSprite(g, LIFE_SPRITE, 199 + i * 12, 8, { anchor: 'topleft' })
    hudPanel(g, 254, 2, 64, 19)
    drawText(g, `HI ${Math.max(this.hiScore, this.score)}`, W - 6, 4, {
      align: 'right',
      color: RAMPS.pink[3],
      outline: INK,
    })
    drawText(g, `SECTION ${letter}`, W - 6, 13, {
      align: 'right',
      color: RAMPS.teal[4],
      outline: INK,
    })
    this.renderRearView(g)
    if (this.runMode === 'endless')
      drawText(g, 'LAP ' + (this.endlessLap + 1), 145, 42, {
        color: RAMPS.gold[4],
        outline: INK,
      })
    if (this.tandem)
      drawText(g, 'P1 DRIVE  P2 GUN', W / 2, H - 12, {
        align: 'center',
        color: RAMPS.teal[4],
        outline: INK,
      })
    if (this.route)
      drawText(g, this.route === 'ridge' ? '^ RIDGE' : 'V CANYON', 147, 30, {
        color: RAMPS.teal[4],
        outline: INK,
      })
    drawText(g, `GEMS ${this.gems.size}/25`, 65, 30, {
      color: RAMPS.purple[4],
      outline: INK,
    })
    drawText(g, `GW ${this.goodwill}  POD ${this.pods.length}`, W - 6, 30, {
      align: 'right',
      color: RAMPS.gold[4],
      outline: INK,
    })
    this.renderReport(g)
    if (this.banner) {
      drawText(g, this.banner.text, W / 2, this.report ? 42 : 84, {
        scale: 2,
        align: 'center',
        color: this.won ? RAMPS.gold[4] : '#ffffff',
        outline: INK,
        shadow: RAMPS.purple[1],
      })
      if (this.banner.sub)
        drawText(g, this.banner.sub, W / 2, this.report ? 58 : 104, {
          align: 'center',
          color: RAMPS.gold[3],
          outline: INK,
        })
    }
  }
}

const roverRamble: ArcadeGameModule = {
  create: (options) => new RoverRamble(options),
}

export const create = roverRamble.create
export default roverRamble
