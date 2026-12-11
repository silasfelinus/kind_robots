// /utils/arcade/games/quiltQuest.ts
//
// Quilt Quest -- the Kind Robots Arcade's Qix riff (conductor kr-arcade/t-009
// game factory, batch 3). A needle-bot runs along the edges of a blank quilt.
// Hold A and head into the open cloth to stitch a thread; bring it back to an
// edge and the side without the tangle sprite fills with a colourful patch.
// Hold B instead for a slow stitch: half the speed, double the points.
//
// The tangle sprite roams the open cloth; if it brushes a thread mid-stitch
// the thread snaps (a life). Stop moving while stitching and a fuse starts
// unpicking the thread from where it began. From level 2 sparks run along the
// edges; meet one and you're bonked. Claim the target share of the quilt (75%
// at first, rising) to finish it, with a bonus for every point over.
//
// Arrows move. A = stitch, B = slow stitch (double points).
//
// Depth slice 1, Pressure and pictures (conductor kr-arcade/t-127): every quilt hides an
// authored picture that each claimed patch reveals; the stitch clock empties into wildfire
// sparks that run up an unfinished thread; twin tangles split apart finish the quilt at once
// with x2 on the next; small tanglets boxed under 3% are wrapped in a bow; power-up buttons
// hide in the cloth; seam combos pay for big, square and picture-perfect patches; frames come
// in shapes with pre-sewn islands; and Endless Quilting meets a new foe every two quilts, then
// keeps heating up. The content lives in quiltQuestBlocks.ts.

import { levelCurve, mulberry32 } from '../curve'
import { dailyQuiltPlan, quiltMedals, QUILT_MEDALS } from './quiltQuestModes'
import { brickDailyDate, quiltDailyBoard } from '../leaderboard'
import { drawText, measureText } from '../font'
import { arcadeArt, drawPainted } from '../paintedArt'
import { drawPaintedInBox, drawPaintedSprite } from '../paintedPixelSprite'
import {
  INK,
  RAMPS,
  type Ramp,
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
  shadedOrb,
  starField,
  vignette,
} from '../snes'
import type {
  ArcadeGameInstance,
  ArcadeGameModule,
  ArcadeGameOptions,
  InputFrame,
} from '../types'
import {
  MAX_THIMBLES,
  POWER_UPS,
  type PowerUpKind,
  type QuiltBlock,
  SEAM_COMBOS,
  type Shade,
  TREADLE_SPEED,
  WRAP_POINTS,
  WRAP_SHARE,
  endlessBlock,
  insideFrame,
  islandCells,
  paintPicture,
  pickPowerUp,
  pictureInk,
} from './quiltQuestBlocks'

import {
  QUILT_CAMPAIGN_END,
  QUILT_CLEAR,
  QUILT_STORY_END,
  QUILT_CIRCLES,
  GRAND_FABRICS,
  quiltEnding,
  quiltNextCheckpoint,
  WORKROOM,
  emptyWorkroom,
  type QuiltCampaignSave,
  campaignBlock,
  newQuiltCheckpoint,
  readQuiltCampaignSave,
} from './quiltQuestCampaign'

const CELL = 4
const COLS = 61
const ROWS = 51
const OX = 6
const OY = 30
const W = OX * 2 + COLS * CELL
const H = OY + ROWS * CELL + 6
const START_LIVES = 3
const DEATH_TICKS = 100
const CLEAR_TICKS = 160
const FUSE_AFTER = 45
const EXTRA_EVERY = 25_000
/** Ticks a freshly sewn patch shimmers (cosmetic). */
const FLASH_TICKS = 26

/** Cell states. */
const OPEN = 0
const FILLED = 1
const EDGE = 2
const TRAIL = 3
/** Outside the frame's shape: wood, never cloth. */
const VOID = 4

/** Ticks a thimble-forgiven snap holds the needle (a real snap takes DEATH_TICKS). */
const SAVED_TICKS = 50
/** Ticks before a wildfire flare joins the edges once the stitch clock runs out. */
const FLARE_DELAY = 45
/** The clock's last quarter flashes: the wildfire's tell. */
const CLOCK_WARN = 0.25

export const QUILT_CURVES = {
  /** Share of the quilt to claim (percent). */
  target: { start: 75, step: 2, limit: 85 },
  /** Cells per tick the tangle sprite drifts. */
  tangleSpeed: { start: 0.35, step: 0.05, limit: 0.75 },
  /** Cells per tick a tanglet drifts: small and slow, so it can be boxed in. */
  tangletSpeed: { start: 0.18, step: 0.01, limit: 0.3 },
  sparks: { start: 0, step: 1, limit: 4 },
  /** Ticks per cell a spark runs. */
  sparkStep: { start: 6, step: -0.5, limit: 3 },
} as const

type Tangle = {
  x: number
  y: number
  vx: number
  vy: number
  trail: Array<{ x: number; y: number }>
  /** A tanglet: small enough to wrap, snags only what it touches. */
  small?: boolean
  /** One of the twin tangles: split them apart to finish the quilt at once. */
  twin?: boolean
  kind?:
    | 'bobbin'
    | 'pincushion'
    | 'wyrm'
    | 'beetle'
    | 'fluff'
    | 'moth'
    | 'serpent'
    | 'hole'
    | 'cocoon'
    | 'matriarch'
    | 'knot'
    | 'heart'
    | 'grand'
  colour?: number
  born?: number
}
type Spark = {
  c: number
  r: number
  pc: number
  pr: number
  hand: 1 | -1
  t: number
  /** Flared gold: it runs onto an unfinished thread instead of lighting the fuse. */
  wild?: boolean
  /** Born of an empty stitch clock; burns out when the clock refills. */
  flare?: boolean
  /** The wildfire spark foe: always gold. */
  ember?: boolean
  /** How far up the thread it has run (-1 while it runs the edges). */
  onThread?: number
}
type PowerButton = { c: number; r: number; kind: PowerUpKind }
type Bow = { c: number; r: number }
type Particle = {
  x: number
  y: number
  vx: number
  vy: number
  life: number
  color: string
}
type Floater = { x: number; y: number; text: string; life: number }

/** Right, down, left, up. */
const DIRS: Array<[number, number]> = [
  [1, 0],
  [0, 1],
  [-1, 0],
  [0, -1],
]

// --- 16-bit art (utils/arcade/snes.ts) -------------------------------------------

const FIELD_W = COLS * CELL
const FIELD_H = ROWS * CELL
/** Quilting blocks are this many cells square: the puffed pillows the stitching outlines. */
const BLOCK = 4

/**
 * The six fabrics the pictures are sewn in, in quiltQuestBlocks FABRIC_NAMES order (pink, gold,
 * teal, purple, leaf, rust): a ramp to shade each and a print to stamp on it.
 */
const FABRICS: readonly Ramp[] = [
  RAMPS.pink,
  RAMPS.gold,
  RAMPS.teal,
  RAMPS.purple,
  RAMPS.leaf,
  RAMPS.rust,
]

/** The blank cloth, a new colour every quilt: HDMA-style bands, a weave and the glitter. */
const CLOTHS: readonly {
  bands: readonly string[]
  weave: string
  glitter: Ramp
}[] = [
  {
    bands: [RAMPS.night[4], RAMPS.night[3], RAMPS.night[2], RAMPS.night[1]],
    weave: RAMPS.purple[3],
    glitter: RAMPS.purple,
  },
  {
    bands: [
      mix(RAMPS.sky[1], RAMPS.night[3], 0.4),
      mix(RAMPS.sky[0], RAMPS.night[3], 0.3),
      RAMPS.sky[0],
      RAMPS.night[1],
    ],
    weave: RAMPS.sky[3],
    glitter: RAMPS.sky,
  },
  {
    bands: [
      mix(RAMPS.teal[1], RAMPS.night[3], 0.45),
      mix(RAMPS.teal[0], RAMPS.night[3], 0.3),
      RAMPS.teal[0],
      RAMPS.night[1],
    ],
    weave: RAMPS.teal[3],
    glitter: RAMPS.teal,
  },
]

const GLITTER = starField(41, 70, FIELD_W, FIELD_H)

const NEEDLE_ROWS = [
  '....h....',
  '...hLm...',
  '...L.m...',
  '...hLm...',
  '...hLm...',
  '..hLLLm..',
  '.hLLLLLm.',
  'hLwkLwkmd',
  'hLkkLkkmd',
  '.LLLLLLd.',
  '..LLLmd..',
  '...Lmd...',
  '....d....',
]
const needleSprites = (ramp: Ramp) => {
  const palette = {
    h: ramp[4],
    L: ramp[3],
    m: ramp[2],
    d: ramp[1],
    k: INK,
    w: '#ffffff',
  }
  return [
    pixelSprite(NEEDLE_ROWS, palette),
    // A blink: the eyes close to a lid line.
    pixelSprite(
      NEEDLE_ROWS.map((row, i) => (i === 7 ? row.replace(/[wk]/g, 'L') : row)),
      palette,
    ),
  ] as const
}
/** The needle-bot: bright steel on the edge, gold while stitching, rose on a slow stitch. */
const NEEDLE = {
  idle: needleSprites([
    RAMPS.steel[1],
    RAMPS.steel[2],
    RAMPS.steel[3],
    '#e0f2fe',
    '#ffffff',
  ]),
  stitch: needleSprites(RAMPS.gold),
  slow: needleSprites(RAMPS.pink),
}

/** A spare needle-bot for the lives row. */
const SPARE_NEEDLE = pixelSprite(
  ['..h..', '.hLm.', 'hLLLm', 'LkLkm', '.LLm.', '..m..'],
  {
    h: '#ffffff',
    L: '#e0f2fe',
    m: RAMPS.steel[3],
    k: INK,
  },
)

/**
 * The tangle sprite: a ball of yarn lit from the upper left, wound in strands that curve round a
 * tilted axis and roll as it moves, with two beady eyes looking the way it drifts (flip it to
 * face left). `frame` of `frames` sets how far the strands have rolled.
 */
function tangleSprite(frame: number, frames: number, ramp: Ramp) {
  const r = 7
  const size = r * 2 + 1
  const rows: string[][] = []
  for (let y = 0; y < size; y++) {
    const row: string[] = []
    for (let x = 0; x < size; x++) {
      const nx = (x - r) / (r + 0.4)
      const ny = (y - r) / (r + 0.4)
      const d = nx * nx + ny * ny
      if (d > 1) {
        row.push('.')
        continue
      }
      const nz = Math.sqrt(1 - d)
      const light = -0.5 * nx - 0.6 * ny + 0.62 * nz
      let step = Math.max(0, Math.min(4, Math.round(light * 3 + 1.5)))
      // Strands: rings round an axis tipped toward the viewer, so they bow over the ball.
      const ty = nx * Math.sin(0.6) + ny * Math.cos(0.6)
      const lat = ty * Math.cos(0.8) - nz * Math.sin(0.8)
      const band = (((lat * 3.2 + frame / frames) % 1) + 1) % 1
      if (band < 0.22) step = Math.max(0, step - 2)
      else if (band < 0.4) step = Math.min(4, step + 1)
      row.push(String(step))
    }
    rows.push(row)
  }
  for (const [x, y, ch] of [
    [8, 5, 'w'],
    [9, 5, 'w'],
    [8, 6, 'w'],
    [9, 6, 'k'],
    [8, 7, 'w'],
    [9, 7, 'k'],
    [11, 5, 'w'],
    [12, 5, 'w'],
    [11, 6, 'w'],
    [12, 6, 'k'],
    [11, 7, 'w'],
    [12, 7, 'k'],
    [10, 10, 'k'],
    [11, 10, 'k'],
  ] as const)
    rows[y]![x] = ch
  return pixelSprite(
    rows.map((row) => row.join('')),
    {
      '0': ramp[0],
      '1': ramp[1],
      '2': ramp[2],
      '3': ramp[3],
      '4': ramp[4],
      k: INK,
      w: '#ffffff',
    },
  )
}
const TANGLE_RAMPS: readonly Ramp[] = [RAMPS.pink, RAMPS.teal, RAMPS.gold]
const TANGLES = TANGLE_RAMPS.map((ramp) =>
  [0, 1, 2, 3, 4, 5].map((f) => tangleSprite(f, 6, ramp)),
)
const YARN = [RAMPS.pink, RAMPS.teal, RAMPS.leaf, RAMPS.gold] as const

/** A spark running the edges: a crackling ember star, two frames. */
const SPARK_PALETTE = {
  y: RAMPS.ember[4],
  o: RAMPS.ember[3],
  r: RAMPS.ember[2],
  w: '#ffffff',
}
const SPARKS = [
  pixelSprite(
    [
      '...r...',
      '...o...',
      '..oyo..',
      'roywyor',
      '..oyo..',
      '...o...',
      '...r...',
    ],
    SPARK_PALETTE,
  ),
  pixelSprite(
    [
      'r.....r',
      '.o...o.',
      '..oyo..',
      '..ywy..',
      '..oyo..',
      '.o...o.',
      'r.....r',
    ],
    SPARK_PALETTE,
  ),
] as const
/** A wildfire spark: the same star, flared gold and white-hot. */
const WILD_SPARKS = SPARKS.map((s, i) =>
  pixelSprite(
    i === 0
      ? [
          '...o...',
          '..oyo..',
          '.oywyo.',
          'oywwwyo',
          '.oywyo.',
          '..oyo..',
          '...o...',
        ]
      : [
          'o..y..o',
          '.oyyyo.',
          '.ywwwy.',
          'yywwwyy',
          '.ywwwy.',
          '.oyyyo.',
          'o..y..o',
        ],
    {
      y: '#ffffff',
      o: RAMPS.gold[3],
      w: RAMPS.gold[4],
    },
  ),
)

/** A bow of golden thread, tied round a wrapped tanglet. */
const BOW = pixelSprite(
  ['pp...pp', 'pLp.pLp', 'pLLgLLp', 'pLp.pLp', 'pp.L.pp', '...L...'],
  { p: RAMPS.pink[2], L: RAMPS.pink[4], g: RAMPS.gold[3] },
)

/** Each power-up button's colour, and the letter stitched on it. */
const BUTTON_LOOK: Readonly<Record<PowerUpKind, { ramp: Ramp; mark: string }>> =
  {
    thimble: { ramp: RAMPS.steel, mark: 'T' },
    treadle: { ramp: RAMPS.gold, mark: 'R' },
    spool: { ramp: RAMPS.pink, mark: 'S' },
    pause: { ramp: RAMPS.teal, mark: 'P' },
    magnet: { ramp: RAMPS.ember, mark: 'M' },
  }

/**
 * Painted gameplay art (conductor kr-arcade t-192, ledger CABINET-PAINTED-A.yaml): a blank cloth
 * plate per cloth colour, the needle-bot, the tangle, and a picture of each power-up button's
 * notion. The code-drawn art stays as the fallback; the frame, sewn patches and threads stay
 * code-drawn.
 */
export const PAINTED_ART = {
  cloths: [
    arcadeArt('quilt-quest', 'cloth-midnight'),
    arcadeArt('quilt-quest', 'cloth-sky'),
    arcadeArt('quilt-quest', 'cloth-teal'),
  ],
  needle: arcadeArt('quilt-quest', 'needle-bot'),
  tangle: arcadeArt('quilt-quest', 'tangle'),
  powers: {
    thimble: arcadeArt('quilt-quest', 'thimble'),
    treadle: arcadeArt('quilt-quest', 'treadle'),
    spool: arcadeArt('quilt-quest', 'spool'),
    pause: arcadeArt('quilt-quest', 'pin'),
    magnet: arcadeArt('quilt-quest', 'magnet'),
  } satisfies Record<PowerUpKind, string>,
} as const

/** A canvas for state that changes now and then (null headless, where callers paint direct). */
function makeCanvas(w: number, h: number): HTMLCanvasElement | null {
  if (typeof document === 'undefined') return null
  const canvas = document.createElement('canvas')
  canvas.width = w
  canvas.height = h
  return canvas.getContext('2d') ? canvas : null
}

type NeedleState = {
  c: number
  r: number
  moveTimer: number
  drawing: boolean
  slow: boolean
  trail: Array<{ c: number; r: number }>
  still: number
  fuse: number
  clinging: boolean
}

class QuiltQuest implements ArcadeGameInstance {
  score = 0
  level = 1
  lives = START_LIVES
  over = false

  private rng: () => number
  private sound: ArcadeGameOptions['sound']
  private demo: boolean
  private hiScore: number

  private campaign = false
  private readonly seats: number
  private coop = false
  private war = false
  private warTicks = 0
  private warOwners = new Uint8Array(COLS * ROWS)
  private warCounts = [0, 0]
  private warWinner: 0 | 1 | 2 | null = null
  private partnerActive = false
  private partner: NeedleState | null = null
  private relays = 0
  private dailyDay: string | null = null
  private dailyBlock: QuiltBlock | null = null
  private medalPage = 0
  private earned = new Set<string>()
  private newGoals = new Set<string>()
  private doubleStitch = false
  private ending = false
  private credits = false
  private grandFabrics = new Uint8Array(COLS * ROWS)
  private menu: 'mode' | 'gallery' | 'workroom' | 'ending' | 'medals' | null =
    null
  private workroom = emptyWorkroom()
  private shopCursor = 0
  private shopNext = 0
  private clinging = false
  private blockTicks = 0
  private cursor = 0
  private saved: QuiltCampaignSave | null = null
  private bossPhase = 0
  private snapped = false
  private tick = 0
  private cells = new Uint8Array(COLS * ROWS)
  /** Which patch each filled cell was sewn in (its rim and hem follow the patch). */
  private colors = new Uint8Array(COLS * ROWS)
  private patchCount = 0
  /** This quilt's content: picture, frame and foe mix (quiltQuestBlocks.ts). */
  private block: QuiltBlock = endlessBlock(1)
  /** The picture under the cloth, cell by cell. */
  private picture: Uint8Array = paintPicture(this.block.picture)
  /** Cells that count toward the claimed share (open cloth at the start). */
  private cloth = new Uint8Array(COLS * ROWS)
  private clothTotal = 1
  /** Cells covered by a pre-sewn island. */
  private island = new Uint8Array(COLS * ROWS)
  /** The picture's marked feature: the cloth cells inside it. */
  private featureCells: number[] = []
  private tanglets: Tangle[] = []
  private buttons: PowerButton[] = []
  private bows: Bow[] = []
  /** The stitch clock: refilled by every claim; empty, and the sparks flare. */
  private clock = 0
  private clockMax = 1
  private wildfire = false
  private thimbles = 0
  private treadle = 0
  private pausePin = 0
  private magnet = 0
  /** This quilt's score multiplier, and the next one's (a split doubles it). */
  private mult = 1
  private nextMult = 1
  /** What happened this run, for the medal boards to come and the tests. */
  private tally = { wraps: 0, splits: 0, powerUps: 0, combos: [] as string[] }
  private c = 0
  private r = Math.floor(ROWS / 2)
  private moveTimer = 0
  private drawing = false
  private slow = false
  private trail: Array<{ c: number; r: number }> = []
  private still = 0
  private fuse = -1
  private tangles: Tangle[] = []
  private sparks: Spark[] = []
  private claimed = 0
  private dead = 0
  private clear = 0
  private nextExtra = EXTRA_EVERY
  private plan: number[] = []
  /** Ticks the attract pilot has waited on an edge for a safe box. */
  private demoWait = 0
  private particles: Particle[] = []
  private floaters: Floater[] = []
  private banner: {
    text: string
    sub?: string
    sub2?: string
    ticks: number
  } | null = null
  // Cosmetic only: sparkles roll their own dice, so the game's seeded rng is untouched.
  private fx = new Sparkles()
  private fxRng = backdropRng(53)
  /** The sewn quilt on its own canvas, repainted only when the claimed cloth changes. */
  private quilt: HTMLCanvasElement | null | undefined = undefined
  private quiltKey = ''
  /** What the cells looked like at the last claim, to find (and flash) a fresh patch. */
  private seenKey = ''
  private seenCells = new Uint8Array(COLS * ROWS)
  private fresh = new Uint8Array(COLS * ROWS)
  private flash = 0
  /** The whole picture on a canvas, faded in over the cloth when a quilt is finished. */
  private reveal: HTMLCanvasElement | null | undefined = undefined
  private revealKey = ''

  constructor(options: ArcadeGameOptions) {
    this.rng = options.rng
    this.sound = options.sound
    this.demo = options.demo
    this.hiScore = options.hiScore
    this.seats = options.demo
      ? 1
      : Math.min(2, Math.max(1, options.players ?? 1))
    this.saved = readQuiltCampaignSave(options.resume)
    this.earned = new Set(options.mastery ?? [])
    this.startLevel(1)
    if (!this.demo && options.selectScreen) {
      this.menu = 'mode'
      if (this.seats === 2) this.cursor = 5
    }
  }

  get save(): QuiltCampaignSave | undefined {
    return this.saved ?? undefined
  }

  get scoreBoard(): string | null {
    return this.campaign || this.coop
      ? null
      : this.dailyDay
        ? quiltDailyBoard(this.dailyDay)
        : 'quilt-quest'
  }

  get menuOpen(): boolean {
    return this.menu !== null
  }

  get mastered(): string[] {
    return [...this.newGoals]
  }

  private earn(id: string) {
    if (this.demo || this.earned.has(id)) return
    this.earned.add(id)
    this.newGoals.add(id)
  }

  private startDaily(day = brickDailyDate()) {
    this.war = false
    this.coop = false
    this.partner = null
    const plan = dailyQuiltPlan(day)
    this.dailyDay = day
    this.dailyBlock = plan.block
    this.campaign = false
    this.doubleStitch = false
    this.rng = mulberry32(plan.seed)
    this.score = 0
    this.lives = START_LIVES
    this.nextExtra = EXTRA_EVERY
    this.thimbles = 0
    this.nextMult = 1
    this.menu = null
    this.startLevel(1)
  }

  private updateMenu(input: InputFrame) {
    if (this.menu === 'workroom') {
      if (input.pressed.down) this.shopCursor = (this.shopCursor + 1) % 6
      else if (input.pressed.up) this.shopCursor = (this.shopCursor + 5) % 6
      else if (
        input.pressed.start ||
        input.pressed.b ||
        (input.pressed.a && this.shopCursor === 5)
      ) {
        this.menu = null
        this.startLevel(this.shopNext)
      } else if (input.pressed.a) this.buyWorkroom(this.shopCursor)
      return
    }
    if (this.menu === 'ending') {
      if (input.pressed.a || input.pressed.b || input.pressed.start) {
        if (!this.credits) this.credits = true
        else {
          this.menu = null
          this.over = true
        }
      }
      return
    }
    if (this.menu === 'gallery') {
      if (input.pressed.a || input.pressed.b || input.pressed.start)
        this.menu = 'mode'
      return
    }
    if (this.menu === 'medals') {
      if (input.pressed.b || input.pressed.a || input.pressed.start)
        this.menu = 'mode'
      else if (input.pressed.down || input.pressed.right)
        this.medalPage = (this.medalPage + 1) % 6
      else if (input.pressed.up || input.pressed.left)
        this.medalPage = (this.medalPage + 5) % 6
      return
    }
    const count = this.seats === 2 ? 7 : 5
    if (input.pressed.down || input.pressed.right)
      this.cursor = (this.cursor + 1) % count
    else if (input.pressed.up || input.pressed.left)
      this.cursor = (this.cursor + count - 1) % count
    else if (input.pressed.a || input.pressed.start) {
      if (this.cursor === 2) this.menu = 'gallery'
      else if (this.cursor === 3) this.startDaily()
      else if (this.cursor === 5 && this.seats === 2) this.startCoop()
      else if (this.cursor === 6 && this.seats === 2) this.startWar()
      else if (this.cursor === 4) {
        this.medalPage = 0
        this.menu = 'medals'
      } else {
        this.menu = null
        if (this.cursor === 1) this.startCampaign()
      }
    }
  }

  private buyWorkroom(index: number) {
    const item = WORKROOM[index]
    if (
      !item ||
      this.workroom.buttons < item.cost ||
      this.workroom.upgrades[index]! >= item.max
    )
      return
    this.workroom = {
      buttons: this.workroom.buttons - item.cost,
      upgrades: this.workroom.upgrades.map((n, i) => (i === index ? n + 1 : n)),
    }
    if (this.saved) this.saved = { ...this.saved, workroom: this.workroom }
    this.sound.play('pickup')
  }

  private startCampaign() {
    this.war = false
    this.coop = false
    this.partner = null
    this.campaign = true
    this.dailyDay = null
    this.dailyBlock = null
    const previous = this.saved
    const run =
      previous && previous.run.level !== QUILT_CLEAR
        ? previous.run
        : newQuiltCheckpoint()
    this.doubleStitch =
      previous?.doubleStitch === true || previous?.run.level === QUILT_CLEAR
    this.ending = false
    this.credits = false
    this.saved = {
      v: 1,
      ...(this.doubleStitch ? { doubleStitch: true } : {}),
      completed: previous?.completed ?? 0,
      golden: previous?.golden ?? 0,
      ...(previous?.medals ? { medals: [...previous.medals] } : {}),
      ...(previous?.workroom ? { workroom: previous.workroom } : {}),
      run,
    }
    this.workroom = previous?.workroom ?? emptyWorkroom()
    this.score = run.score
    this.lives = run.lives
    this.thimbles = run.thimbles
    this.nextMult = run.nextMult
    this.nextExtra = (Math.floor(this.score / EXTRA_EVERY) + 1) * EXTRA_EVERY
    this.startLevel(run.level)
  }

  private idx(c: number, r: number): number {
    return r * COLS + c
  }

  private cell(c: number, r: number): number {
    if (c < 0 || r < 0 || c >= COLS || r >= ROWS) return FILLED
    return this.cells[this.idx(c, r)]!
  }

  private get target(): number {
    return Math.min(
      90,
      levelCurve(this.level, QUILT_CURVES.target) + (this.doubleStitch ? 5 : 0),
    )
  }

  // --- levels --------------------------------------------------------------------

  private startLevel(level: number) {
    this.level = level
    const authored = this.campaign ? campaignBlock(level) : null
    this.block = authored ?? this.dailyBlock ?? endlessBlock(level)
    this.bossPhase = authored?.boss ? 1 : 0
    this.blockTicks = 0
    this.clinging = false
    this.snapped = false
    this.picture = paintPicture(this.block.picture)
    this.layCloth()
    this.claimed = 0
    this.mult = this.nextMult
    this.nextMult = 1
    this.clockMax =
      Math.round(this.block.clockTicks * (this.doubleStitch ? 0.8 : 1)) +
      (this.campaign ? 120 * this.workroom.upgrades[3]! : 0)
    if (this.campaign && (level - 1) % 6 === 0)
      this.thimbles = Math.max(this.thimbles, this.workroom.upgrades[0]!)
    this.clock = this.clockMax
    this.wildfire = false
    this.treadle = 0
    this.pausePin = 0
    this.magnet = 0
    this.bows = []
    this.tangles = []
    const speed =
      levelCurve(
        this.dailyBlock ? this.dailyBlock.quilt : level,
        QUILT_CURVES.tangleSpeed,
      ) *
      (this.doubleStitch ? 1.2 : 1) *
      (!this.campaign ? 1 + Math.min(0.5, this.block.heat * 0.03) : 1)
    for (let i = 0; i < this.block.tangles; i++) {
      const at = this.spawnPoint(20, 16)
      const a = this.rng() * Math.PI * 2
      this.tangles.push({
        ...at,
        vx: Math.cos(a) * speed,
        vy: Math.sin(a) * speed,
        trail: [],
        twin: this.block.twins && i < 2,
      })
    }
    this.tanglets = []
    const small =
      levelCurve(level, QUILT_CURVES.tangletSpeed) *
      (this.doubleStitch ? 1.2 : 1)
    for (let i = 0; i < this.block.tanglets; i++) {
      const at = this.spawnPoint(44, 34)
      const a = this.rng() * Math.PI * 2
      this.tanglets.push({
        ...at,
        vx: Math.cos(a) * small,
        vy: Math.sin(a) * small,
        trail: [],
        small: true,
      })
    }
    if (authored) {
      for (let i = 0; i < authored.bobbins; i++) this.spawnSmall('bobbin')
      for (let i = 0; i < authored.pincushions; i++)
        this.spawnSmall('pincushion')
      if (authored.boss === 'wyrm') this.spawnSmall('wyrm')
      for (let i = 0; i < authored.beetles; i++) this.spawnSmall('beetle')
      for (let i = 0; i < authored.fluff; i++) this.spawnSmall('fluff')
      for (let i = 0; i < authored.moths; i++) this.spawnSmall('moth')
      for (let i = 0; i < authored.serpents; i++) this.spawnSmall('serpent')
      if (authored.boss === 'baron') {
        for (const [x, y] of [
          [17, 15],
          [43, 15],
          [17, 35],
          [43, 35],
        ]) {
          const at =
            this.cell(x!, y!) === OPEN
              ? { x: x!, y: y! }
              : this.spawnPoint(44, 34)
          this.tanglets.push({
            ...at,
            vx: 0,
            vy: 0,
            trail: [],
            small: true,
            kind: 'hole',
          })
        }
      }
      if (authored.boss === 'matriarch') this.spawnSmall('cocoon')
      if (authored.boss === 'grand') {
        for (let colour = 0; colour < 5; colour++) {
          this.spawnSmall('grand')
          this.tanglets.at(-1)!.colour = colour
        }
      }
    }
    if (!authored)
      for (const kind of this.block.extraFoes ?? []) this.spawnSmall(kind)
    this.hideButtons()
    this.resetPlayer()
    const unlock = this.block.unlock
    this.banner = {
      text:
        authored?.boss === 'mama'
          ? 'MAMA TANGLE'
          : authored?.boss === 'wyrm'
            ? 'HOOP WYRM'
            : authored?.boss === 'baron'
              ? 'BUTTON BARON'
              : authored?.boss === 'matriarch'
                ? 'MOTH MATRIARCH'
                : authored?.boss === 'unravel'
                  ? 'THE UNRAVEL'
                  : authored?.boss === 'grand'
                    ? 'THE GRAND KNOT'
                    : authored
                      ? QUILT_CIRCLES[authored.circle]
                      : `QUILT ${level}`,
      sub: `CLAIM ${Math.round(this.target)} PERCENT${this.mult > 1 ? `  X${this.mult}` : ''}`,
      sub2:
        authored?.boss === 'wyrm'
          ? 'WRAP TAIL THEN HEAD'
          : authored?.boss === 'mama'
            ? 'UNWIND THEN SPLIT'
            : authored?.boss === 'baron'
              ? 'CLOSE FOUR GLOWING HOLES'
              : authored?.boss === 'matriarch'
                ? 'WRAP COCOONS THEN QUEEN'
                : authored?.boss === 'unravel'
                  ? 'THE FRAME SHRINKS'
                  : authored?.boss === 'grand'
                    ? 'WRAP ALL FIVE COLOURS'
                    : unlock
                      ? `NEW ${unlock.name}: ${unlock.tip}`
                      : this.block.frame.name,
      ticks: unlock ? 160 : 100,
    }
  }

  /**
   * Stretch the cloth in this quilt's frame: wood outside the shape, a live edge round it, and
   * the pre-sewn islands with an edge of their own to sew up against.
   */
  private layCloth() {
    const { frame, picture } = this.block
    this.colors.fill(0)
    this.grandFabrics.fill(0)
    this.island.fill(0)
    for (let r = 0; r < ROWS; r++)
      for (let c = 0; c < COLS; c++)
        this.cells[this.idx(c, r)] = insideFrame(frame.shape, c, r)
          ? OPEN
          : VOID
    const lace = this.campaign ? (campaignBlock(this.level)?.lace ?? []) : []
    for (const hole of lace)
      for (let r = hole.r - hole.radius; r <= hole.r + hole.radius; r++)
        for (let c = hole.c - hole.radius; c <= hole.c + hole.radius; c++)
          if ((c - hole.c) ** 2 + (r - hole.r) ** 2 <= hole.radius ** 2)
            this.cells[this.idx(c, r)] = VOID
    const raw = (c: number, r: number) =>
      c < 0 || r < 0 || c >= COLS || r >= ROWS
        ? VOID
        : this.cells[this.idx(c, r)]!
    const rim: number[] = []
    for (let r = 0; r < ROWS; r++)
      for (let c = 0; c < COLS; c++) {
        if (raw(c, r) !== OPEN) continue
        let out = false
        for (let dr = -1; dr <= 1 && !out; dr++)
          for (let dc = -1; dc <= 1 && !out; dc++)
            if (raw(c + dc, r + dr) === VOID) out = true
        if (out) rim.push(this.idx(c, r))
      }
    for (const i of rim) this.cells[i] = EDGE
    for (const isle of frame.islands)
      for (const [c, r] of islandCells(isle)) {
        if (raw(c, r) !== OPEN) continue
        this.cells[this.idx(c, r)] = EDGE
        this.island[this.idx(c, r)] = 1
      }
    // An edge with no open cloth beside it is no edge: frame corners become wood, island
    // middles are sewn in.
    for (let r = 0; r < ROWS; r++)
      for (let c = 0; c < COLS; c++) {
        const i = this.idx(c, r)
        if (this.cells[i] !== EDGE) continue
        let open = false
        for (let dr = -1; dr <= 1 && !open; dr++)
          for (let dc = -1; dc <= 1 && !open; dc++)
            if (raw(c + dc, r + dr) === OPEN) open = true
        if (!open) this.cells[i] = this.island[i] ? FILLED : VOID
      }
    this.clothTotal = 0
    for (let i = 0; i < this.cells.length; i++) {
      this.cloth[i] = this.cells[i] === OPEN ? 1 : 0
      this.clothTotal += this.cloth[i]!
    }
    this.clothTotal = Math.max(1, this.clothTotal)
    const f = picture.feature
    const inside: number[] = []
    for (let r = f.y; r < f.y + f.h; r++)
      for (let c = f.x; c < f.x + f.w; c++)
        if (this.cloth[this.idx(c, r)]) inside.push(this.idx(c, r))
    // A feature mostly off this frame's cloth can't be revealed whole.
    this.featureCells = inside.length >= f.w * f.h * 0.6 ? inside : []
  }

  /** An open spot near the middle (within ±w/2, ±h/2), clear of edges, for a foe to start. */
  private spawnPoint(w: number, h: number): { x: number; y: number } {
    for (let tries = 0; tries < 60; tries++) {
      const x = COLS / 2 + (this.rng() - 0.5) * w
      const y = ROWS / 2 + (this.rng() - 0.5) * h
      if (this.clearAround(Math.round(x), Math.round(y), 3)) return { x, y }
    }
    for (let d = 0; d < COLS; d++)
      for (let r = 0; r < ROWS; r++)
        for (let c = 0; c < COLS; c++)
          if (
            Math.abs(c - (COLS >> 1)) + Math.abs(r - (ROWS >> 1)) === d &&
            this.clearAround(c, r, 1)
          )
            return { x: c, y: r }
    // A nearly finished boss may have no 3x3 pocket left. Never spawn a
    // required segment on sewn cloth if any open cell remains.
    for (let r = 0; r < ROWS; r++)
      for (let c = 0; c < COLS; c++)
        if (this.cell(c, r) === OPEN) return { x: c, y: r }
    return { x: COLS / 2, y: ROWS / 2 }
  }

  private spawnSmall(kind: NonNullable<Tangle['kind']>) {
    const at = this.spawnPoint(44, 34)
    const angle = this.rng() * Math.PI * 2
    const speed = ['pincushion', 'hole', 'cocoon'].includes(kind)
      ? 0
      : kind === 'bobbin'
        ? 0.55
        : 0.35
    this.tanglets.push({
      ...at,
      vx: Math.cos(angle) * speed,
      vy: Math.sin(angle) * speed,
      trail: [],
      small: true,
      kind,
      born: this.blockTicks,
    })
  }

  private clearAround(c: number, r: number, k: number): boolean {
    for (let dr = -k; dr <= k; dr++)
      for (let dc = -k; dc <= k; dc++)
        if (this.cell(c + dc, r + dr) !== OPEN) return false
    return true
  }

  /** Sew this quilt's power-up buttons into the open cloth, away from the edges. */
  private hideButtons() {
    this.buttons = []
    for (let i = 0, tries = 0; i < this.block.buttons && tries < 200; tries++) {
      const c = 4 + Math.floor(this.rng() * (COLS - 8))
      const r = 4 + Math.floor(this.rng() * (ROWS - 8))
      if (!this.clearAround(c, r, 3)) continue
      if (this.buttons.some((b) => Math.abs(b.c - c) + Math.abs(b.r - r) < 10))
        continue
      this.buttons.push({ c, r, kind: pickPowerUp(this.rng()) })
      i++
    }
  }

  /**
   * A new quilt starts the needle on the left edge, pointing into the cloth;
   * after a snap it goes back to where its stitch began. Either way it lands
   * on a live edge (a spot sewn into a patch would leave it stuck).
   */
  /** Both needles use the same stitch rules and cloth, but own their motion and thread. */
  private swapNeedles() {
    const partner = this.partner!
    this.partner = {
      c: this.c,
      r: this.r,
      moveTimer: this.moveTimer,
      drawing: this.drawing,
      slow: this.slow,
      trail: this.trail,
      still: this.still,
      fuse: this.fuse,
      clinging: this.clinging,
    }
    this.c = partner.c
    this.r = partner.r
    this.moveTimer = partner.moveTimer
    this.drawing = partner.drawing
    this.slow = partner.slow
    this.trail = partner.trail
    this.still = partner.still
    this.fuse = partner.fuse
    this.clinging = partner.clinging
    this.partnerActive = !this.partnerActive
  }

  private withPartner(run: () => void) {
    if (!this.partner) return
    this.swapNeedles()
    try {
      run()
    } finally {
      this.swapNeedles()
    }
  }

  private resetPartner(fresh: boolean) {
    if (!this.coop) return
    const old = this.partner
    const at = this.nearestEdge(
      fresh ? COLS - 1 : (old?.c ?? COLS - 1),
      fresh ? Math.floor(ROWS / 2) : (old?.r ?? Math.floor(ROWS / 2)),
    )
    this.partner = {
      ...at,
      drawing: false,
      slow: false,
      moveTimer: 0,
      trail: [],
      still: 0,
      fuse: -1,
      clinging: false,
    }
  }

  private startWar() {
    if (this.seats !== 2) return
    this.startCoop()
    this.war = true
    this.warTicks = 120 * 60
    this.warCounts = [0, 0]
    this.warOwners.fill(0)
    this.warWinner = null
    // In War, tangles are the only opposing hazard; no shared power-ups or sparks.
    this.buttons = []
    this.sparks = []
    this.banner = {
      text: 'QUILT WAR',
      sub: 'MOST CLOTH WINS',
      sub2: 'HERD TANGLES, NOT NEEDLES',
      ticks: 120,
    }
  }

  private startCoop() {
    if (this.seats !== 2) return
    this.war = false
    this.coop = true
    this.campaign = false
    this.dailyDay = null
    this.dailyBlock = null
    this.doubleStitch = false
    this.score = 0
    this.lives = START_LIVES
    this.nextExtra = EXTRA_EVERY
    this.nextMult = 1
    this.thimbles = 0
    this.relays = 0
    this.dead = 0
    this.clear = 0
    this.menu = null
    this.startLevel(1)
  }

  private resetPlayer(fresh = true) {
    if (fresh) {
      this.c = 0
      this.r = Math.floor(ROWS / 2)
    }
    if (this.cell(this.c, this.r) !== EDGE) {
      const to = this.nearestEdge(this.c, this.r)
      this.c = to.c
      this.r = to.r
    }
    this.drawing = false
    this.clinging = false
    this.trail = []
    this.fuse = -1
    this.still = 0
    this.moveTimer = 0
    this.plan = []
    this.resetPartner(fresh)
    // A fresh needle gets a full stitch clock, and the flares burn out.
    this.clock = Math.max(this.clock, this.clockMax)
    this.wildfire = false
    this.sparks = []
    const sparks = Math.round(levelCurve(this.level, QUILT_CURVES.sparks))
    for (let i = 0; i < sparks + this.block.wildSparks; i++) {
      const ember = i >= sparks
      this.sparks.push(this.newSpark(i, ember ? 150 + 60 * i : 60 * (i + 1)))
      if (ember) this.sparks[i]!.ember = this.sparks[i]!.wild = true
    }
  }

  /** A spark entering at the top of the frame, its hand on the wall set by `i`. */
  private newSpark(i: number, delay: number): Spark {
    const at = this.nearestEdge(Math.floor(COLS / 2), 0)
    return {
      c: at.c,
      r: at.r,
      pc: at.c + (i % 2 ? 1 : -1),
      pr: at.r,
      hand: i % 2 ? 1 : -1,
      t: delay,
      onThread: -1,
    }
  }

  // --- update ------------------------------------------------------------------

  update(input: InputFrame, players?: InputFrame[]) {
    this.tick++
    this.updateEffects()
    this.updateCosmetics()
    if (this.banner && --this.banner.ticks <= 0) this.banner = null
    if (this.over) return
    if (this.menu) {
      this.updateMenu(input)
      return
    }
    const controls = this.demo ? this.demoInput() : input
    if (this.clear > 0) {
      if (--this.clear === 0) {
        if (this.dailyDay || this.war) {
          this.over = true
          return
        }
        if (this.campaign && this.saved?.run.level === QUILT_CLEAR) {
          this.ending = true
          this.menu = 'ending'
          this.banner = null
        } else if (this.campaign && this.level % 6 === 0) {
          this.menu = 'workroom'
          this.shopCursor = 0
          this.shopNext = this.level + 1
        } else this.startLevel(this.level + 1)
      }
      return
    }
    if (this.dead > 0) {
      if (--this.dead === 0) {
        if (this.lives <= 0) {
          this.over = true
          this.banner = { text: 'GAME OVER', ticks: 9999 }
        } else this.resetPlayer(false)
      }
      return
    }
    this.blockTicks++
    if (this.war && --this.warTicks <= 0) {
      this.finishWar()
      return
    }
    this.tickPowers()
    const second = () => {
      if (this.coop && players?.[1] && !this.dead && !this.clear)
        this.withPartner(() => this.movePlayer(players[1]!))
    }
    if (this.war && this.tick % 2 === 0) {
      second()
      if (!this.clear) this.movePlayer(controls)
    } else {
      this.movePlayer(controls)
      second()
    }
    if (
      this.campaign &&
      this.level === QUILT_STORY_END &&
      !this.drawing &&
      this.dead === 0 &&
      this.clear === 0
    ) {
      if (this.bossPhase === 1 && this.blockTicks % 240 === 0)
        this.shrinkFrame()
      if (
        this.bossPhase === 2 &&
        this.blockTicks % 24 === 0 &&
        this.pausePin === 0
      )
        this.conveyNeedle()
    }
    if (this.dead > 0 || this.clear > 0) return
    this.updateFuse()
    if (this.coop && !this.dead) this.withPartner(() => this.updateFuse())
    if (this.dead > 0) return
    if (!this.war) this.updateClock()
    // A Pause Pin holds every foe still.
    if (this.pausePin > 0) return
    this.updateKnot()
    const hazards = () => {
      this.moveTangles()
      if (!this.dead && !this.war) this.moveSparks()
    }
    if (this.coop && !this.drawing && this.partner?.drawing)
      this.withPartner(hazards)
    else hazards()
  }

  /** Power-ups run down; a magnet's pull ends with the sparks drifting back. */
  private tickPowers() {
    if (this.treadle > 0) this.treadle--
    if (this.pausePin > 0) this.pausePin--
    if (this.magnet > 0) this.magnet--
  }

  private movePlayer(input: InputFrame) {
    const dir = input.held.right
      ? 0
      : input.held.down
        ? 1
        : input.held.left
          ? 2
          : input.held.up
            ? 3
            : -1
    const stitch = input.held.a || input.held.b
    if (this.drawing) this.still = dir < 0 ? this.still + 1 : 0
    // The treadle winds the needle half as fast again; leftover time carries to the next cell.
    this.moveTimer -=
      (this.treadle > 0 ? TREADLE_SPEED : 1) *
      (this.campaign ? 1 + this.workroom.upgrades[2]! * 0.12 : 1) *
      (this.clinging ? 0.5 : 1)
    if (this.moveTimer > 0 || dir < 0) return
    const [dc, dr] = DIRS[dir]!
    const nc = this.c + dc
    const nr = this.r + dr
    const next = this.cell(nc, nr)
    if (!this.drawing) {
      if (next === EDGE) {
        this.c = nc
        this.r = nr
        this.windTimer(2)
      } else if (next === OPEN && stitch) {
        // Off the edge into open cloth: start a stitch.
        this.drawing = true
        this.slow = input.held.b && !input.held.a
        this.trail = [{ c: this.c, r: this.r }]
        this.fuse = -1
        this.stepInto(nc, nr)
      }
      return
    }
    if (next === OPEN) this.stepInto(nc, nr)
    else if (next === EDGE) this.closeStitch(nc, nr)
    else if (next === TRAIL && this.coop && !this.war) this.relay(nc, nr)
  }

  /** Joining the other needle's thread completes one continuous edge-to-edge seam. */
  private relay(c: number, r: number) {
    const other = this.partner
    if (!other?.drawing) return
    const join = other.trail.findIndex(
      (point, i) => i > 0 && point.c === c && point.r === r,
    )
    if (join < 1) return
    const start = other.trail[0]!
    if (this.cell(start.c, start.r) !== EDGE) return
    for (const point of other.trail.slice(join + 1))
      if (this.cell(point.c, point.r) === TRAIL)
        this.cells[this.idx(point.c, point.r)] = OPEN
    this.trail.push(...other.trail.slice(1, join + 1).reverse())
    other.trail = []
    other.drawing = false
    other.fuse = -1
    other.still = 0
    other.clinging = false
    other.c = c
    other.r = r
    this.closeStitch(start.c, start.r)
    this.relays++
    this.earn('relay-stitch')
    this.addScore(1000, OX + c * CELL, OY + r * CELL)
    if (!this.clear)
      this.banner = { text: 'RELAY STITCH!', sub: 'TEAM BONUS 1000', ticks: 90 }
  }

  private windTimer(ticks: number) {
    this.moveTimer =
      (this.treadle > 0 ? Math.max(-1, this.moveTimer) : 0) + ticks
  }

  private stepInto(c: number, r: number) {
    this.c = c
    this.r = r
    this.cells[this.idx(c, r)] = TRAIL
    this.trail.push({ c, r })
    this.windTimer(this.slow ? 4 : 2)
    // Every stitch pays a point (two on a slow stitch).
    this.addScore(this.slow ? 2 : 1, 0, 0)
    if (this.trail.length % 4 === 0) this.sound.play('blip')
  }

  /** Flood the open cloth from the given cells; `block` cells are walls. */
  private flood(seeds: number[], block?: Uint8Array): Uint8Array {
    const seen = new Uint8Array(COLS * ROWS)
    const stack: number[] = []
    for (const i of seeds) {
      if (this.cells[i] !== OPEN || seen[i] || block?.[i]) continue
      seen[i] = 1
      stack.push(i)
    }
    while (stack.length) {
      const i = stack.pop()!
      const x = i % COLS
      const y = (i - x) / COLS
      for (const [dc, dr] of DIRS) {
        const nx = x + dc
        const ny = y + dr
        if (this.cell(nx, ny) !== OPEN) continue
        const n = this.idx(nx, ny)
        if (seen[n] || block?.[n]) continue
        seen[n] = 1
        stack.push(n)
      }
    }
    return seen
  }

  /** The open cells a foe holds: where it is, or beside it if it sits on a fresh seam. */
  private foeSeeds(t: Tangle): number[] {
    const tc = Math.round(t.x)
    const tr = Math.round(t.y)
    if (this.cell(tc, tr) === OPEN) return [this.idx(tc, tr)]
    const seeds: number[] = []
    for (let dr = -2; dr <= 2; dr++)
      for (let dc = -2; dc <= 2; dc++)
        if (this.cell(tc + dc, tr + dr) === OPEN)
          seeds.push(this.idx(tc + dc, tr + dr))
    return seeds
  }

  /**
   * Back on an edge: fill the side without the tangle sprites. Twins split apart finish the
   * quilt; a tanglet boxed in small is wrapped in a bow; buttons sewn in are claimed; and the
   * patch is checked for seam combos.
   */
  private closeStitch(c: number, r: number) {
    this.c = c
    this.r = r
    this.drawing = false
    this.clinging = false
    this.fuse = -1
    // An unfinished partner thread is not a wall for this claim's flood fill.
    const unfinished = this.partner?.drawing ? this.partner.trail.slice(1) : []
    for (const point of unfinished)
      if (this.cell(point.c, point.r) === TRAIL)
        this.cells[this.idx(point.c, point.r)] = OPEN
    const unrevealed = (i: number) =>
      this.cells[i] === OPEN || this.cells[i] === TRAIL
    const featureHidden = this.featureCells.every(unrevealed)
    for (const t of this.trail) this.cells[this.idx(t.c, t.r)] = EDGE
    // Everything the big tangles can still reach stays open.
    const rivalSeeds = this.war
      ? unfinished.map((point) => this.idx(point.c, point.r))
      : []
    const reach = this.flood([
      ...this.tangles.flatMap((t) => this.foeSeeds(t)),
      ...rivalSeeds,
    ])
    const twins = this.tangles.filter((t) => t.twin)
    let split = false
    if (twins.length === 2) {
      const first = this.foeSeeds(twins[0]!)
      const second = this.foeSeeds(twins[1]!)
      const reachable = this.flood(first)
      // Both twins must occupy live cloth, and no seed of the second can
      // be reachable from any seed of the first.
      split =
        first.length > 0 &&
        second.length > 0 &&
        second.every((cell) => reachable[cell] === 0)
    }
    // A tanglet's pocket: under WRAP_SHARE of the cloth it's wrapped, otherwise it holds it open.
    const wrapped: Tangle[] = []
    for (const t of this.tanglets) {
      const seeds = this.foeSeeds(t)
      if (seeds.some((i) => reach[i])) continue
      const pocket = this.flood(seeds, reach)
      let size = 0
      for (let i = 0; i < pocket.length; i++) size += pocket[i]!
      if (
        t.kind === 'hole' ||
        (size * 100 < WRAP_SHARE * this.clothTotal &&
          (t.kind !== 'matriarch' || this.windStrength === 0))
      ) {
        wrapped.push(t)
        if (t.kind === 'grand') {
          const fabric = GRAND_FABRICS[t.colour ?? 0]! + 1
          for (let i = 0; i < pocket.length; i++)
            if (pocket[i]) this.grandFabrics[i] = fabric
        }
      } else for (let i = 0; i < pocket.length; i++) if (pocket[i]) reach[i] = 1
    }
    const patch = 1 + (this.patchCount++ % 254)
    let gained = 0
    let x0 = COLS
    let y0 = ROWS
    let x1 = -1
    let y1 = -1
    for (let i = 0; i < this.cells.length; i++) {
      if (this.cells[i] === OPEN && !reach[i]) {
        this.cells[i] = FILLED
        this.colors[i] = patch
        gained++
        const x = i % COLS
        const y = (i - x) / COLS
        x0 = Math.min(x0, x)
        x1 = Math.max(x1, x)
        y0 = Math.min(y0, y)
        y1 = Math.max(y1, y)
      }
    }
    const side = x1 - x0 + 1
    const squared =
      side >= SEAM_COMBOS.squareSeam.minSide &&
      side === y1 - y0 + 1 &&
      side * side === gained
    // Edges with no open cloth beside them are sewn in.
    for (let y = 0; y < ROWS; y++)
      for (let x = 0; x < COLS; x++) {
        if (this.cell(x, y) !== EDGE) continue
        let open = false
        for (let dy = -1; dy <= 1 && !open; dy++)
          for (let dx = -1; dx <= 1 && !open; dx++)
            if (this.cell(x + dx, y + dy) === OPEN) open = true
        if (!open) {
          this.cells[this.idx(x, y)] = FILLED
          this.colors[this.idx(x, y)] = patch
        }
      }
    const before = this.claimed
    if (this.war) {
      const owner = this.partnerActive ? 2 : 1
      for (let i = 0; i < this.cells.length; i++) {
        if (
          this.cloth[i] &&
          !this.warOwners[i] &&
          (this.cells[i] === FILLED || this.cells[i] === EDGE)
        ) {
          this.warOwners[i] = owner
          this.warCounts[owner - 1]!++
        }
      }
    }
    this.recount()
    const cx = OX + this.c * CELL
    const cy = OY + this.r * CELL
    this.addScore(
      Math.round(gained * (this.slow ? 2 : 1) * this.levelFactor),
      cx,
      cy - 8,
    )
    this.trail = []
    this.sound.play(gained > 200 ? 'extra' : 'pickup')
    for (const t of wrapped) this.wrap(t)
    this.claimButtons()
    const combos: string[] = []
    if (this.claimed - before >= SEAM_COMBOS.bigBlock.minShare)
      combos.push('bigBlock')
    if (squared) combos.push('squareSeam')
    if (
      featureHidden &&
      this.featureCells.length > 0 &&
      !this.featureCells.some((i) => this.cells[i] === OPEN)
    )
      combos.push('picturePerfect')
    combos.forEach((key, n) => this.combo(key as keyof typeof SEAM_COMBOS, n))
    // A claim refills the stitch clock, and the flares burn out.
    this.calmWildfire()
    const boss = this.campaign ? campaignBlock(this.level)?.boss : null
    if (boss === 'mama') {
      if (this.bossPhase === 1 && this.claimed >= 20) {
        this.bossPhase = 2
        this.spawnSmall('bobbin')
        this.spawnSmall('bobbin')
        this.banner = {
          text: 'MAMA UNWINDS',
          sub: 'TANGLETS ESCAPE',
          ticks: 100,
        }
      }
      if (this.bossPhase === 2 && this.claimed >= 40) {
        this.bossPhase = 3
        const first = this.tangles[0]!
        first.twin = true
        const at = this.spawnPoint(44, 34)
        this.tangles.push({
          ...at,
          vx: -first.vx,
          vy: -first.vy,
          twin: true,
          trail: [],
        })
        this.banner = {
          text: 'SPLIT MAMA!',
          sub: 'SEW BETWEEN THE HALVES',
          ticks: 100,
        }
      } else if (this.bossPhase === 3 && split) this.quiltDone(true)
    } else if (boss === 'wyrm') {
      if (wrapped.some((t) => t.kind === 'wyrm')) {
        if (this.bossPhase === 4) this.quiltDone(false)
        else {
          this.bossPhase++
          this.spawnSmall('wyrm')
          this.banner = {
            text: this.bossPhase === 4 ? 'WRAP THE HEAD' : 'TAIL WRAPPED',
            sub: 'WATCH THE LUNGE',
            ticks: 100,
          }
        }
      }
    } else if (boss === 'baron') {
      const remaining = this.tanglets.filter((t) => t.kind === 'hole').length
      this.bossPhase = 5 - remaining
      if (!remaining) this.quiltDone(false)
    } else if (boss === 'matriarch') {
      if (wrapped.some((t) => t.kind === 'matriarch')) this.quiltDone(false)
      else if (wrapped.some((t) => t.kind === 'cocoon')) {
        this.bossPhase++
        this.spawnSmall(this.bossPhase >= 4 ? 'matriarch' : 'cocoon')
        this.banner = {
          text:
            this.bossPhase >= 4
              ? 'WRAP THE QUEEN IN CALM WIND'
              : 'COCOON WRAPPED',
          ticks: 100,
        }
      }
    } else if (boss === 'unravel') {
      if (this.bossPhase === 1 && this.claimed >= 25) {
        this.bossPhase = 2
        this.banner = {
          text: 'MOVING SEAMS',
          sub: 'WATCH YOUR FOOTING',
          ticks: 100,
        }
      } else if (this.bossPhase === 2 && this.claimed >= 50) {
        this.bossPhase = 3
        this.spawnSmall('heart')
        for (const kind of [
          'bobbin',
          'pincushion',
          'beetle',
          'fluff',
          'moth',
          'serpent',
        ] as const)
          this.spawnSmall(kind)
        this.banner = {
          text: 'WRAP THE HEART',
          sub: 'A POCKET UNDER 3 PERCENT',
          ticks: 100,
        }
      } else if (
        this.bossPhase === 3 &&
        wrapped.some((t) => t.kind === 'heart')
      )
        this.quiltDone(false)
    } else if (boss === 'grand') {
      this.bossPhase =
        6 - this.tanglets.filter((t) => t.kind === 'grand').length
      if (this.bossPhase === 6) this.quiltDone(false)
    } else if (this.war) {
      if (this.claimed >= this.target) this.finishWar()
    } else if (split) this.quiltDone(true)
    else if (this.claimed >= this.target) this.quiltDone(false)
    else if (this.claimed - before >= 15)
      this.floaters.push({
        x: W / 2,
        y: OY + 30,
        text: `${this.claimed.toFixed(0)} PERCENT`,
        life: 50,
      })
    // Anyone left standing on a sewn-in cell goes to the nearest live edge.
    if (this.cell(this.c, this.r) !== EDGE) {
      const to = this.nearestEdge(this.c, this.r)
      this.c = to.c
      this.r = to.r
    }
    for (const s of this.sparks) {
      s.onThread = -1
      if (this.cell(s.c, s.r) !== EDGE) this.relocateSpark(s)
    }
    const other = this.partner
    if (other) {
      const start = other.trail[0]
      if (
        other.drawing &&
        !this.clear &&
        start &&
        this.cell(start.c, start.r) === EDGE &&
        unfinished.every((point) => this.cell(point.c, point.r) === OPEN)
      ) {
        for (const point of unfinished)
          this.cells[this.idx(point.c, point.r)] = TRAIL
      } else {
        // A teammate's completed patch may cover this thread; return safely without costing a life.
        const at = this.nearestEdge(other.c, other.r)
        Object.assign(other, at, {
          drawing: false,
          trail: [],
          fuse: -1,
          still: 0,
          clinging: false,
        })
      }
    }
  }

  /** Points for kindness and cleverness grow a quarter per quilt, and with the multiplier. */
  private get levelFactor(): number {
    return 1 + (this.level - 1) * 0.25
  }

  /** A tanglet boxed in small: tied up in a bow, it's out of the quilt. */
  private wrap(t: Tangle) {
    this.tanglets = this.tanglets.filter((o) => o !== t)
    const c = Math.round(t.x)
    const r = Math.round(t.y)
    this.bows.push({ c, r })
    this.tally.wraps++
    const x = OX + c * CELL + 2
    const y = OY + r * CELL + 2
    this.addScore(Math.round(WRAP_POINTS * this.levelFactor), x, y - 10)
    const fabric =
      t.kind === 'grand' ? FABRICS[GRAND_FABRICS[t.colour ?? 0]!]! : RAMPS.pink
    this.floaters.push({
      x,
      y: y - 18,
      text: t.kind === 'grand' ? 'COLOUR BOUND!' : 'BOW!',
      life: 60,
    })
    this.burst(x, y, 12, fabric[3])
    this.sound.play('extra')
  }

  /** Every power-up button now sewn into a patch is the needle's. */
  private claimButtons() {
    const keep: PowerButton[] = []
    let n = 0
    for (const b of this.buttons) {
      if (this.cell(b.c, b.r) === OPEN) {
        keep.push(b)
        continue
      }
      this.collect(b, n++)
    }
    this.buttons = keep
  }

  private collect(b: PowerButton, n: number) {
    const power = POWER_UPS[b.kind]
    this.tally.powerUps++
    if (this.campaign)
      this.workroom = {
        ...this.workroom,
        buttons: Math.min(999, this.workroom.buttons + 1),
      }
    if (b.kind === 'thimble')
      this.thimbles = Math.min(MAX_THIMBLES, this.thimbles + 1)
    else if (b.kind === 'treadle') this.treadle = power.ticks
    else if (b.kind === 'pause') this.pausePin = power.ticks
    else if (b.kind === 'magnet') {
      this.magnet = power.ticks
      // The sparks are pulled off the edge, and drift back in at the top when it lets go.
      this.sparks = this.sparks.filter((s) => !s.flare)
      this.sparks.forEach((s, i) => {
        const back = this.newSpark(i, power.ticks + 30 * i)
        Object.assign(s, { ...back, wild: s.wild, ember: s.ember })
      })
    }
    // The spool winds on twice the clock (a claim refills it to full on top of that).
    if (b.kind === 'spool') this.clock = this.clockMax * 2
    const x = OX + b.c * CELL + 2
    const y = OY + b.r * CELL + 2
    this.addScore(Math.round(250 * this.levelFactor), x, y)
    this.floaters.push({
      x: W / 2,
      y: OY + 48 + n * 22,
      text: power.name,
      life: 70,
    })
    this.floaters.push({
      x: W / 2,
      y: OY + 58 + n * 22,
      text: power.tip,
      life: 70,
    })
    this.burst(x, y, 10, BUTTON_LOOK[b.kind].ramp[3])
    this.sound.play('pickup')
  }

  private combo(key: keyof typeof SEAM_COMBOS, n: number) {
    const combo = SEAM_COMBOS[key]
    this.tally.combos.push(key)
    const y = OY + FIELD_H - 34 - n * 12
    this.addScore(Math.round(combo.points * this.levelFactor), W / 2, y + 10)
    this.floaters.push({ x: W / 2, y, text: `${combo.name}!`, life: 80 })
    this.fx.burst(W / 2, y, this.fxRng, {
      count: 14,
      colours: [RAMPS.gold[4], RAMPS.pink[3], RAMPS.teal[3]],
    })
  }

  private recount() {
    let filled = 0
    for (let i = 0; i < this.cells.length; i++)
      if (this.cloth[i] && this.cells[i] !== OPEN && this.cells[i] !== TRAIL)
        filled++
    this.claimed = (filled / this.clothTotal) * 100
  }

  /** The quilt is done: by reaching the target, or at once by splitting the twins apart. */
  private finishWar() {
    if (this.warWinner !== null) return
    this.warWinner =
      this.warCounts[0]! === this.warCounts[1]!
        ? 0
        : this.warCounts[0]! > this.warCounts[1]!
          ? 1
          : 2
    const clean = () => {
      for (const point of this.trail)
        if (this.cell(point.c, point.r) === TRAIL)
          this.cells[this.idx(point.c, point.r)] = OPEN
      const at = this.nearestEdge(this.c, this.r)
      this.c = at.c
      this.r = at.r
      this.drawing = false
      this.trail = []
      this.fuse = -1
    }
    clean()
    this.withPartner(clean)
    this.clear = CLEAR_TICKS
    this.banner = {
      text:
        this.warWinner === 0 ? 'DRAW!' : 'PLAYER ' + this.warWinner + ' WINS!',
      sub: 'P1 ' + this.warShare(0) + '%  P2 ' + this.warShare(1) + '%',
      ticks: CLEAR_TICKS,
    }
    this.earn('quilt-war')
    this.sound.play('level')
  }

  private warShare(seat: number) {
    return Math.floor((this.warCounts[seat]! * 100) / this.clothTotal)
  }

  private quiltDone(split: boolean) {
    const over = Math.max(0, Math.floor(this.claimed - this.target))
    const bonus = Math.round((1000 * this.level + over * 1000) * this.mult)
    this.addScore(bonus / this.mult, W / 2, H / 2)
    this.clear = CLEAR_TICKS
    if (split) {
      this.nextMult = 2
      this.tally.splits++
    }
    this.banner = {
      text: split ? 'SPLIT THE TWINS!' : 'QUILT FINISHED!',
      sub: split
        ? `BONUS ${bonus}  NEXT QUILT X2`
        : `${this.claimed.toFixed(0)} PERCENT  BONUS ${bonus}`,
      sub2: this.block.picture.name,
      ticks: CLEAR_TICKS,
    }
    this.sound.play('level')
    const medals = quiltMedals(
      this.claimed,
      this.snapped,
      this.blockTicks,
      this.clockMax,
    )
    this.earn('first-block')
    if (medals & QUILT_MEDALS.over90) this.earn('over-ninety')
    if (medals & QUILT_MEDALS.clean) this.earn('no-snap')
    if (medals & QUILT_MEDALS.swift) this.earn('swift-stitch')
    if (this.dailyDay) this.earn('daily-quilt')
    if (this.coop) this.earn('two-needles')
    if (!this.coop && !this.dailyDay && !this.campaign && this.level >= 10)
      this.earn('endless-ten')
    if (!this.coop && !this.dailyDay && !this.campaign && this.level >= 20)
      this.earn('endless-twenty')
    if (!this.coop && !this.dailyDay && !this.campaign && this.level >= 21)
      this.earn('full-roster')
    if (this.campaign && this.saved) {
      const completed = this.saved.completed | (1 << (this.level - 1))
      const circle = Math.floor((this.level - 1) / 6)
      const golden =
        this.saved.golden |
        (circle < 5 && this.claimed >= 90 && !this.snapped ? 1 << circle : 0)
      const next = quiltNextCheckpoint(this.level, golden)
      const records = [
        ...(this.saved.medals ?? Array<number>(QUILT_CAMPAIGN_END).fill(0)),
      ]
      records[this.level - 1] = (records[this.level - 1] ?? 0) | medals
      if (golden === 31) this.earn('all-gold')
      if (this.level >= QUILT_STORY_END) this.earn('heirloom')
      if (this.level === QUILT_CAMPAIGN_END) this.earn('grand-knot')
      if (records.every((bits) => bits === 7)) this.earn('all-medals')
      this.saved = {
        v: 1,
        ...(this.doubleStitch ? { doubleStitch: true } : {}),
        completed,
        golden,
        medals: records,
        workroom: this.workroom,
        run: next
          ? {
              level: next,
              score: this.score,
              lives: Math.max(1, this.lives),
              thimbles: this.thimbles,
              nextMult: this.nextMult,
            }
          : this.saved.run,
      }
    }
  }

  /** Standing still mid-stitch lights a fuse that unpicks the thread from its start. */
  private updateFuse() {
    if (!this.drawing) return
    if (
      this.fuse < 0 &&
      this.still >
        FUSE_AFTER + (this.campaign ? this.workroom.upgrades[1]! * 15 : 0)
    )
      this.fuse = 0
    if (this.fuse < 0) return
    if (this.tick % 3 === 0) this.fuse++
    if (this.fuse >= this.trail.length - 1) this.snap('THE FUSE CAUGHT UP')
  }

  /** The stitch clock runs down; empty, every spark flares gold and a wildfire flare joins. */
  private updateClock() {
    if (this.clock <= 0) return
    this.clock--
    if (this.clock === Math.floor(this.clockMax * CLOCK_WARN))
      this.sound.play('warn')
    if (this.clock > 0) return
    this.wildfire = true
    for (const s of this.sparks) s.wild = true
    const flare = this.newSpark(
      this.sparks.length,
      Math.max(FLARE_DELAY, this.magnet),
    )
    flare.wild = flare.flare = true
    this.sparks.push(flare)
    this.floaters.push({ x: W / 2, y: OY + 20, text: 'WILDFIRE!', life: 70 })
    this.sound.play('warn')
  }

  private calmWildfire() {
    this.clock = Math.max(this.clock, this.clockMax)
    if (!this.wildfire) return
    this.wildfire = false
    for (const s of this.sparks.filter((s) => s.flare && s.t <= 0))
      this.fx.burst(OX + s.c * CELL + 2, OY + s.r * CELL + 2, this.fxRng, {
        count: 6,
        colours: [RAMPS.gold[4], RAMPS.steel[3]],
      })
    this.sparks = this.sparks.filter((s) => !s.flare)
    for (const s of this.sparks) s.wild = !!s.ember
  }

  private get windStrength(): number {
    if (
      this.campaign
        ? !campaignBlock(this.level)?.wind
        : !this.block.extraFoes?.includes('moth')
    )
      return 0
    const cycle = this.blockTicks % 360
    return cycle < 120 ? 0.09 : cycle < 180 ? 0 : cycle < 300 ? -0.09 : 0
  }

  /** A shrinking outer rim takes space, never an active stitch or an occupied foe cell. */
  private shrinkFrame() {
    if (this.claimed >= 20) return
    const rim: number[] = []
    for (let r = 1; r < ROWS - 1; r++)
      for (let c = 1; c < COLS - 1; c++) {
        if (this.cell(c, r) !== OPEN) continue
        if (
          ![...DIRS].some(
            ([dx, dy]) =>
              this.cell(c + dx, r + dy) === EDGE &&
              this.cell(c + 2 * dx, r + 2 * dy) === VOID,
          )
        )
          continue
        if (
          [...this.tangles, ...this.tanglets].some(
            (t) => Math.hypot(t.x - c, t.y - r) < 3,
          )
        )
          continue
        rim.push(this.idx(c, r))
      }
    if (!rim.length) return
    for (const i of rim) this.cells[i] = EDGE
    const outer: number[] = []
    for (let r = 0; r < ROWS; r++)
      for (let c = 0; c < COLS; c++) {
        if (this.cell(c, r) !== EDGE || this.island[this.idx(c, r)]) continue
        const outside = DIRS.some(
          ([dx, dy]) => this.cell(c + dx, r + dy) === VOID,
        )
        const open = DIRS.some(([dx, dy]) => this.cell(c + dx, r + dy) === OPEN)
        if (outside && !open) outer.push(this.idx(c, r))
      }
    for (const i of outer) this.cells[i] = VOID
    if (this.cell(this.c, this.r) !== EDGE) {
      const edge = this.nearestEdge(this.c, this.r)
      this.c = edge.c
      this.r = edge.r
    }
    for (const spark of this.sparks)
      if (this.cell(spark.c, spark.r) !== EDGE) this.relocateSpark(spark)
    this.patchCount++
    this.recount()
  }

  /** Move a short section of a sewn seam across its cloth, retaining the two end joins.
   * No active stitch, island, foe or button is consumed by the moving belt. */
  private conveyNeedle() {
    const sign = Math.floor(this.blockTicks / 240) % 2 ? -1 : 1
    const destination = sign > 0 ? OPEN : FILLED
    const source = sign > 0 ? FILLED : OPEN
    const candidates: Array<{ c: number; r: number; dx: number; dy: number }> =
      []
    for (let r = 2; r < ROWS - 2; r++)
      for (let c = 2; c < COLS - 2; c++) {
        if (this.cell(c, r) !== EDGE) continue
        for (const [dx, dy] of DIRS) {
          const segment = [-1, 0, 1].every((i) => {
            const x = c - dy * i
            const y = r + dx * i
            return (
              this.cell(x, y) === EDGE &&
              this.cell(x + dx, y + dy) === destination &&
              this.cell(x - dx, y - dy) === source &&
              [0, 1, -1].every((j) => {
                const n = this.idx(x + dx * j, y + dy * j)
                return this.cloth[n] === 1 && !this.island[n]
              })
            )
          })
          if (!segment) continue
          const near = (x: number, y: number) => Math.hypot(x - c, y - r) < 4
          if (
            [...this.tangles, ...this.tanglets].some((foe) =>
              near(foe.x, foe.y),
            ) ||
            this.buttons.some((button) => near(button.c, button.r)) ||
            this.sparks.some((spark) => near(spark.c, spark.r))
          )
            continue
          candidates.push({ c, r, dx, dy })
        }
      }
    candidates.sort(
      (a, b) =>
        Math.hypot(a.c - this.c, a.r - this.r) -
        Math.hypot(b.c - this.c, b.r - this.r),
    )
    const belt = candidates[0]
    if (belt) {
      const { c, r, dx, dy } = belt
      const centre = this.idx(c, r)
      this.cells[centre] = source
      this.colors[centre] =
        source === FILLED ? this.colors[this.idx(c - dx, r - dy)]! : 0
      for (const i of [-1, 0, 1]) {
        const n = this.idx(c + dx - dy * i, r + dy + dx * i)
        this.cells[n] = EDGE
        this.colors[n] = 0
      }
      if (this.c === c && this.r === r) {
        this.c += dx
        this.r += dy
      }
      this.patchCount++
      this.recount()
    }
    // Between moving segments the binding still carries the needle along the edge.
    const directions = sign > 0 ? DIRS : [...DIRS].reverse()
    const step = directions.find(
      ([dx, dy]) => this.cell(this.c + dx, this.r + dy) === EDGE,
    )
    if (step) {
      this.c += step[0]
      this.r += step[1]
    }
  }

  /** The Starlight pair briefly becomes a wrappable Knot before bursting apart. */
  private updateKnot() {
    if (
      this.campaign
        ? this.level < 25 || this.level >= QUILT_STORY_END
        : !this.block.knot
    )
      return
    const knot = this.tanglets.find((t) => t.kind === 'knot')
    if (knot && this.blockTicks - (knot.born ?? 0) >= 150) {
      this.tanglets = this.tanglets.filter((t) => t !== knot)
      const speed = this.doubleStitch ? 0.9 : 0.75
      this.tangles.push(
        {
          x: knot.x,
          y: knot.y,
          vx: speed,
          vy: 0.1,
          trail: [],
          twin: !this.campaign && this.block.twins,
        },
        {
          x: knot.x,
          y: knot.y,
          vx: -speed,
          vy: -0.1,
          trail: [],
          twin: !this.campaign && this.block.twins,
        },
      )
    } else if (
      !knot &&
      this.tangles.length >= 2 &&
      this.blockTicks % 360 === 0
    ) {
      const first = this.tangles[0]!
      const second = this.tangles[1]!
      const reach = this.flood(this.foeSeeds(first))
      if (!this.foeSeeds(second).some((i) => reach[i])) return
      this.tangles.splice(0, 2)
      this.tanglets.push({
        x: first.x,
        y: first.y,
        vx: first.vx * 0.4,
        vy: first.vy * 0.4,
        trail: [],
        small: true,
        kind: 'knot',
        born: this.blockTicks,
      })
      this.banner = {
        text: 'THE KNOT',
        sub: 'WRAP BEFORE IT BURSTS',
        ticks: 100,
      }
    }
  }

  private moveTangles() {
    for (const t of [...this.tangles, ...this.tanglets]) {
      if (t.kind === 'hole') {
        const interval = Math.max(60, 150 - (this.bossPhase - 1) * 20)
        if (
          this.blockTicks % interval === 0 &&
          this.drawing &&
          this.trail.some(
            (p) => p.c === Math.round(t.x) || p.r === Math.round(t.y),
          )
        ) {
          this.snap('BUTTON BARON THREAD LINE')
          return
        }
        continue
      }
      if (t.kind === 'cocoon') {
        if (this.blockTicks - (t.born ?? 0) >= 600) {
          t.kind = 'moth'
          t.vx = 0.28
          t.vy = 0.17
          // A missed cocoon hatches a new threat, but earns no boss progress.
          this.spawnSmall('cocoon')
          this.banner = { text: 'COCOON HATCHED!', ticks: 90 }
        }
        continue
      }
      if (t.kind === 'beetle') {
        if (this.cell(Math.round(t.x), Math.round(t.y)) !== EDGE) {
          const edge = this.nearestEdge(Math.round(t.x), Math.round(t.y))
          t.x = edge.c
          t.y = edge.r
        }
        const c = Math.round(t.x),
          r = Math.round(t.y)
        if (
          this.drawing &&
          this.blockTicks % 90 === 0 &&
          this.trail.some((p) => Math.abs(p.c - c) + Math.abs(p.r - r) <= 2)
        ) {
          this.snap('BUTTON BEETLE HOP')
          return
        }
        if (this.blockTicks % 8 === 0) {
          const options = DIRS.filter(
            ([dc, dr]) => this.cell(c + dc, r + dr) === EDGE,
          )
          const d = options[Math.floor(this.rng() * options.length)]
          if (d) {
            t.x += d[0]
            t.y += d[1]
          }
        }
        continue
      }
      if (
        t.kind === 'fluff' &&
        this.drawing &&
        Math.hypot(t.x - this.c, t.y - this.r) < 3
      )
        this.clinging = true
      if (t.kind === 'moth' && this.blockTicks % 60 === 0) {
        const c = Math.round(t.x),
          r = Math.round(t.y)
        const bite = DIRS.map(([dx, dy]) => [c + dx, r + dy] as const).find(
          ([x, y]) => this.cell(x, y) === FILLED && this.cloth[this.idx(x, y)],
        )
        if (bite) {
          const [x, y] = bite
          // Reopen one claimed cell; retain its sewn rim so it is reachable.
          this.cells[this.idx(x, y)] = OPEN
          this.colors[this.idx(x, y)] = 0
          this.patchCount++
          this.recount()
        }
      }
      if (t.kind === 'matriarch' && this.windStrength === 0) continue
      if (t.kind === 'pincushion') {
        const beat = this.tick % 150
        if (
          this.drawing &&
          beat === 0 &&
          this.trail.some(
            (p) => p.c === Math.round(t.x) || p.r === Math.round(t.y),
          )
        ) {
          this.snap('PINCUSHION VOLLEY')
          return
        }
      }
      if (t.kind === 'wyrm' || t.kind === 'serpent') {
        const angle = Math.atan2(t.vy, t.vx)
        const speed = this.tick % 150 < 55 ? 0.14 : 0.5 + this.bossPhase * 0.08
        t.vx = Math.cos(angle) * speed
        t.vy = Math.sin(angle) * speed
      }
      // A needle near a tangle can herd it away, but touching a rival thread never attacks it.
      if (this.war && !t.small) {
        const needles = [
          { c: this.c, r: this.r },
          ...(this.partner ? [this.partner] : []),
        ]
        for (const needle of needles) {
          const dx = t.x - needle.c,
            dy = t.y - needle.r
          const distance = Math.hypot(dx, dy)
          if (distance > 0.1 && distance < 8) {
            const speed = Math.max(0.25, Math.hypot(t.vx, t.vy))
            const vx = t.vx + (dx / distance) * 0.12,
              vy = t.vy + (dy / distance) * 0.12
            const length = Math.hypot(vx, vy) || 1
            t.vx = (vx / length) * speed
            t.vy = (vy / length) * speed
          }
        }
      }
      // Wander a little (tanglets fidget more).
      if (this.rng() < (t.small ? 0.04 : 0.02)) {
        const a = Math.atan2(t.vy, t.vx) + (this.rng() - 0.5) * 1.2
        const s = Math.hypot(t.vx, t.vy)
        t.vx = Math.cos(a) * s
        t.vy = Math.sin(a) * s
      }
      const nx = t.x + t.vx
      const ny = t.y + t.vy
      if (
        this.cell(Math.round(nx), Math.round(t.y)) !== OPEN &&
        this.cell(Math.round(nx), Math.round(t.y)) !== TRAIL
      )
        t.vx = -t.vx
      if (
        this.cell(Math.round(t.x), Math.round(ny)) !== OPEN &&
        this.cell(Math.round(t.x), Math.round(ny)) !== TRAIL
      )
        t.vy = -t.vy
      const mx = t.x + t.vx + this.windStrength
      const my = t.y + t.vy
      const here = this.cell(Math.round(mx), Math.round(my))
      if (here === OPEN || here === TRAIL) {
        t.x = mx
        t.y = my
      }
      t.trail.unshift({ x: t.x, y: t.y })
      if (t.trail.length > (t.kind === 'serpent' ? 38 : t.small ? 12 : 30))
        t.trail.pop()
      if (t.kind === 'fluff') continue
      if (
        t.kind === 'serpent' &&
        this.drawing &&
        t.trail.some(
          (p) => this.cell(Math.round(p.x), Math.round(p.y)) === TRAIL,
        )
      ) {
        this.snap('YARN SERPENT SWEEP')
        return
      }
      // In War, only the touched needle loses its thread, never the rival's.
      if (this.war) {
        const touches = (points: ReadonlyArray<{ c: number; r: number }>) =>
          points
            .slice(1)
            .some(
              (point) =>
                Math.abs(point.c - t.x) <= (t.small ? 1 : 2) &&
                Math.abs(point.r - t.y) <= (t.small ? 1 : 2),
            )
        if (this.drawing && touches(this.trail))
          this.snap('TANGLE SNAGGED THREAD')
        if (this.partner?.drawing && touches(this.partner.trail))
          this.withPartner(() => this.snap('TANGLE SNAGGED THREAD'))
        continue
      }
      // Brushing the thread snaps it (a tanglet has to touch it).
      if (this.drawing) {
        const k = t.small ? 1 : 2
        for (let dy = -k; dy <= k; dy++)
          for (let dx = -k; dx <= k; dx++)
            if (
              this.cell(Math.round(t.x) + dx, Math.round(t.y) + dy) === TRAIL
            ) {
              this.snap(
                t.small
                  ? 'A TANGLET NIBBLED THE THREAD'
                  : 'THE TANGLE SNAGGED THE THREAD',
              )
              return
            }
      }
    }
  }

  private nearestEdge(c: number, r: number): { c: number; r: number } {
    let best = { c, r, d: Infinity }
    for (let y = 0; y < ROWS; y++)
      for (let x = 0; x < COLS; x++)
        if (this.cell(x, y) === EDGE) {
          const d = Math.abs(x - c) + Math.abs(y - r)
          if (d < best.d) best = { c: x, r: y, d }
        }
    return best
  }

  private relocateSpark(s: Spark) {
    const to = this.nearestEdge(s.c, s.r)
    s.c = to.c
    s.r = to.r
    s.pc = to.c
    s.pr = to.r
  }

  private moveSparks() {
    const base = Math.round(levelCurve(this.level, QUILT_CURVES.sparkStep))
    for (const s of this.sparks) {
      if (s.t > 0) {
        s.t--
        continue
      }
      // Wildfire runs faster.
      const every = s.wild ? Math.max(2, base - 2) : base
      if (this.tick % every !== 0) continue
      if ((s.onThread ?? -1) >= 0) {
        // Up the unfinished thread toward the needle.
        if (!this.drawing) {
          s.onThread = -1
          this.relocateSpark(s)
          continue
        }
        s.onThread = s.onThread! + 1
        const at = this.trail[s.onThread]
        if (!at || s.onThread >= this.trail.length - 1) {
          this.snap('WILDFIRE RAN UP THE THREAD')
          return
        }
        s.c = at.c
        s.r = at.r
        continue
      }
      // Follow the edge, keeping a hand on the wall: prefer turning one way.
      const heading = DIRS.findIndex(
        ([dc, dr]) => dc === s.c - s.pc && dr === s.r - s.pr,
      )
      const order =
        heading < 0
          ? [0, 1, 2, 3]
          : [heading + s.hand, heading, heading - s.hand, heading + 2].map(
              (d) => (d + 4) % 4,
            )
      for (const d of order) {
        const [dc, dr] = DIRS[d]!
        if (this.cell(s.c + dc, s.r + dr) !== EDGE) continue
        s.pc = s.c
        s.pr = s.r
        s.c += dc
        s.r += dr
        break
      }
      if (
        (!this.drawing && s.c === this.c && s.r === this.r) ||
        (this.partner &&
          !this.partner.drawing &&
          s.c === this.partner.c &&
          s.r === this.partner.r)
      ) {
        this.snap('BONKED BY A SPARK')
        return
      }
      // Reaching where the thread began: a spark lights the fuse, wildfire climbs on.
      const start = this.trail[0]
      if (this.drawing && start && s.c === start.c && s.r === start.r) {
        if (s.wild && !this.coop) s.onThread = 0
        else if (this.fuse < 0) this.fuse = 0
      }
      const other = this.partner
      const otherStart = other?.trail[0]
      if (
        other?.drawing &&
        otherStart &&
        s.c === otherStart.c &&
        s.r === otherStart.r &&
        other.fuse < 0
      )
        other.fuse = 0
    }
  }

  private snap(why: string) {
    this.snapped = true
    if (this.war) {
      const start = this.trail[0]
      for (const point of this.trail)
        if (this.cell(point.c, point.r) === TRAIL)
          this.cells[this.idx(point.c, point.r)] = OPEN
      const at = this.nearestEdge(start?.c ?? this.c, start?.r ?? this.r)
      this.c = at.c
      this.r = at.r
      this.trail = []
      this.drawing = false
      this.clinging = false
      this.fuse = -1
      this.still = 0
      this.moveTimer = 90
      this.banner = {
        text: 'P' + (this.partnerActive ? '2' : '1') + ' THREAD SNAPPED',
        sub: why,
        ticks: 60,
      }
      this.sound.play('die')
      return
    }
    // A thimble forgives the snap: the thread is lost, the needle isn't.
    const saved = this.thimbles > 0
    if (saved) this.thimbles--
    else this.lives--
    this.dead = saved ? SAVED_TICKS : DEATH_TICKS
    for (const t of this.trail)
      if (this.cell(t.c, t.r) === TRAIL) this.cells[this.idx(t.c, t.r)] = OPEN
    // The needle goes back to where the stitch began.
    if (this.trail[0]) {
      this.c = this.trail[0].c
      this.r = this.trail[0].r
    }
    this.trail = []
    this.drawing = false
    const other = this.partner
    if (other) {
      for (const point of other.trail)
        if (this.cell(point.c, point.r) === TRAIL)
          this.cells[this.idx(point.c, point.r)] = OPEN
      if (other.trail[0]) {
        other.c = other.trail[0].c
        other.r = other.trail[0].r
      }
      other.trail = []
      other.drawing = false
      other.fuse = -1
      other.clinging = false
    }
    this.burst(OX + this.c * CELL, OY + this.r * CELL, 16, '#f9a8d4')
    this.sound.play(saved ? 'pop' : 'die')
    this.banner = saved
      ? { text: 'THIMBLE!', sub: 'THAT SNAP IS FORGIVEN', ticks: SAVED_TICKS }
      : { text: 'SNAP!', sub: why, ticks: DEATH_TICKS }
  }

  // --- scoring and effects ----------------------------------------------------

  private addScore(points: number, x: number, y: number) {
    if (this.demo || points <= 0) return
    points = Math.round(points * this.mult)
    this.score += points
    if (points >= 50)
      this.floaters.push({ x, y, text: String(points), life: 40 })
    if (this.score >= this.nextExtra) {
      this.nextExtra += EXTRA_EVERY
      this.lives++
      this.banner = { text: 'EXTRA NEEDLE!', ticks: 80 }
      this.sound.play('extra')
    }
  }

  private burst(x: number, y: number, count: number, color: string) {
    for (let i = 0; i < count; i++) {
      const a = this.rng() * Math.PI * 2
      const s = 0.4 + this.rng() * 1.4
      this.particles.push({
        x,
        y,
        vx: Math.cos(a) * s,
        vy: Math.sin(a) * s,
        life: 16 + Math.floor(this.rng() * 14),
        color,
      })
    }
  }

  private updateEffects() {
    for (const p of this.particles) {
      p.x += p.vx
      p.y += p.vy
      p.life--
    }
    this.particles = this.particles.filter((p) => p.life > 0)
    for (const f of this.floaters) {
      f.y -= 0.4
      f.life--
    }
    this.floaters = this.floaters.filter((f) => f.life > 0)
  }

  /**
   * Cosmetic only (reads state, never writes it): sparkles and a flash over each freshly sewn
   * patch, fireworks over a finished quilt, embers off a burning fuse.
   */
  private updateCosmetics() {
    this.fx.update()
    if (this.flash > 0) this.flash--
    const key = `${this.level}:${this.patchCount}`
    if (key !== this.seenKey) {
      let count = 0
      for (let i = 0; i < this.cells.length; i++) {
        const sewn = this.cells[i] === FILLED && this.seenCells[i] !== FILLED
        this.fresh[i] = sewn ? 1 : 0
        if (sewn) count++
      }
      this.seenCells.set(this.cells)
      if (this.seenKey && count > 0) {
        this.flash = FLASH_TICKS
        const bursts = Math.min(7, 1 + Math.floor(count / 50))
        for (let b = 0, tries = 0; b < bursts && tries < 400; tries++) {
          const i = Math.floor(this.fxRng() * this.cells.length)
          if (!this.fresh[i]) continue
          b++
          const ramp =
            FABRICS[pictureInk(this.picture[i]!)?.fabric ?? 1] ?? RAMPS.gold
          this.fx.burst(
            OX + (i % COLS) * CELL + 2,
            OY + Math.floor(i / COLS) * CELL + 2,
            this.fxRng,
            { count: 9, colours: [ramp[4], ramp[3], RAMPS.gold[4]] },
          )
        }
      }
      this.seenKey = key
    }
    if (this.clear > 0 && this.clear % 14 === 0)
      this.fx.burst(
        OX + 20 + this.fxRng() * (FIELD_W - 40),
        OY + 20 + this.fxRng() * (FIELD_H - 40),
        this.fxRng,
        { count: 18, speed: 2.6 },
      )
    if (this.drawing && this.fuse >= 0 && this.tick % 5 === 0) {
      const f = this.trail[Math.min(this.fuse, this.trail.length - 1)]
      if (f)
        this.fx.burst(OX + f.c * CELL + 2, OY + f.r * CELL + 2, this.fxRng, {
          count: 2,
          speed: 0.9,
          colours: [RAMPS.ember[4], RAMPS.ember[3]],
        })
    }
  }

  // --- attract-mode pilot -----------------------------------------------------

  /**
   * Stitches small boxes in from the edge, well away from the tangle: in a few
   * cells, across, and back out to the nearest edge.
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
    const keys: Array<keyof typeof held> = ['right', 'down', 'left', 'up']
    const away = (ts: Tangle[]) =>
      Math.min(
        Infinity,
        ...ts.map((t) => Math.hypot(t.x - this.c, t.y - this.r)),
      )
    const nearestTangle = away(this.tangles)
    const nearestSmall = away(this.tanglets)
    // With the stitch clock low, box small and get home before the wildfire.
    const hurry = this.wildfire || this.clock < this.clockMax * CLOCK_WARN
    if (!this.drawing) {
      if (this.plan.length === 0) {
        // Find an inward direction from here, and plan a box if the tangles are far.
        const inward = DIRS.findIndex(
          ([dc, dr]) => this.cell(this.c + dc, this.r + dr) === OPEN,
        )
        // Kept waiting on an edge too long (an island ring, say), it dares a closer box.
        const nerve = this.demoWait > 600 ? 8 : 20
        this.demoWait++
        if (inward >= 0 && nearestTangle > nerve && nearestSmall > 8) {
          this.demoWait = 0
          const along = (inward + (this.rng() < 0.5 ? 1 : 3)) % 4
          const deep = (hurry ? 3 : 6) + Math.floor(this.rng() * 10)
          const wide = (hurry ? 4 : 10) + Math.floor(this.rng() * 18)
          this.plan = [...Array(deep).fill(inward), ...Array(wide).fill(along)]
          held.a = true
          held[keys[inward]!] = true
          return frame
        }
        // Otherwise wander along the edge.
        const ways = DIRS.map((_, d) => d).filter(
          (d) => this.cell(this.c + DIRS[d]![0], this.r + DIRS[d]![1]) === EDGE,
        )
        const pick =
          ways[
            (Math.floor(this.tick / 40) + ways.length) %
              Math.max(1, ways.length)
          ]
        if (pick !== undefined) held[keys[pick]!] = true
        return frame
      }
    }
    held.a = true
    // A tangle's coming, or the wildfire is out: give up the box and head for the nearest edge.
    if (
      nearestTangle < 12 ||
      nearestSmall < 5 ||
      (this.wildfire && this.trail.length > 6)
    )
      this.plan = []
    if (this.plan.length) {
      const d = this.plan[0]!
      const [dc, dr] = DIRS[d]!
      const next = this.cell(this.c + dc, this.r + dr)
      if (next === OPEN || next === EDGE) {
        if (this.moveTimer <= 1) this.plan.shift()
        held[keys[d]!] = true
        return frame
      }
      this.plan = []
    }
    // Head back out to the nearest edge, breadth-first through open cloth.
    const step = this.pathToEdge()
    if (step >= 0) held[keys[step]!] = true
    return frame
  }

  private pathToEdge(): number {
    const seen = new Int8Array(COLS * ROWS).fill(-1)
    const queue: number[] = []
    for (let d = 0; d < 4; d++) {
      const [dc, dr] = DIRS[d]!
      const nc = this.c + dc
      const nr = this.r + dr
      const v = this.cell(nc, nr)
      if (v === EDGE) return d
      if (v === OPEN && seen[this.idx(nc, nr)] === -1) {
        seen[this.idx(nc, nr)] = d
        queue.push(nc, nr)
      }
    }
    while (queue.length) {
      const c = queue.shift()!
      const r = queue.shift()!
      for (const [dc, dr] of DIRS) {
        const nc = c + dc
        const nr = r + dr
        const v = this.cell(nc, nr)
        if (v === EDGE) return seen[this.idx(c, r)]!
        if (v !== OPEN || seen[this.idx(nc, nr)] !== -1) continue
        seen[this.idx(nc, nr)] = seen[this.idx(c, r)]!
        queue.push(nc, nr)
      }
    }
    return -1
  }

  // --- render -------------------------------------------------------------------

  render(g: CanvasRenderingContext2D) {
    const theme = (this.level - 1) % CLOTHS.length
    this.renderBackdrop(g, theme)
    // Glitter woven into the blank cloth, twinkling; the sewn quilt covers it.
    g.save()
    g.translate(OX, OY)
    drawStars(g, GLITTER, this.tick, CLOTHS[theme]!.glitter)
    g.restore()
    if (this.campaign && this.level >= 25 && this.level <= QUILT_STORY_END) {
      g.fillStyle = RAMPS.night[0]
      g.fillRect(OX, OY, FIELD_W, FIELD_H)
    }
    this.renderQuilt(g)
    if (this.campaign && this.workroom.upgrades[4]) {
      g.save()
      g.globalAlpha = 0.15
      this.paintOpenPicture(g)
      g.restore()
    }
    this.renderReveal(g)
    this.renderFlash(g)
    this.renderButtons(g)
    this.renderBows(g)
    this.renderThread(g)
    if (this.coop) this.withPartner(() => this.renderThread(g))
    this.renderTwinLink(g)
    this.tanglets.forEach((t, i) => this.renderTanglet(g, t, i))
    this.tangles.forEach((t, i) => this.renderTangle(g, t, i))
    for (const s of this.sparks) if (s.t <= 0) this.renderSpark(g, s)
    if (this.dead === 0) {
      this.renderNeedle(g)
      if (this.coop) this.withPartner(() => this.renderNeedle(g))
    }
    for (const p of this.particles) {
      const x = Math.round(p.x)
      const y = Math.round(p.y)
      g.globalAlpha = Math.max(0, p.life / 30)
      g.fillStyle = INK
      g.fillRect(x - 2, y - 2, 4, 4)
      g.fillStyle = p.color
      g.fillRect(x - 1, y - 1, 2, 2)
      g.fillStyle = '#ffffff'
      g.fillRect(x - 1, y - 1, 1, 1)
    }
    g.globalAlpha = 1
    this.fx.render(g)
    for (const f of this.floaters)
      drawText(g, f.text, f.x, f.y, {
        align: 'center',
        color: RAMPS.gold[3],
        outline: INK,
      })
    vignette(g, W, H, 0.25)
    this.renderHud(g)
    if (this.menu) this.renderMenu(g)
  }

  private renderMenu(g: CanvasRenderingContext2D) {
    g.fillStyle = INK
    g.fillRect(0, 0, W, H)
    if (this.menu === 'workroom') {
      drawText(g, 'THE WORKROOM', W / 2, 12, {
        scale: 2,
        align: 'center',
        color: RAMPS.gold[4],
      })
      drawText(g, `${this.workroom.buttons} BUTTONS`, W / 2, 35, {
        align: 'center',
        color: RAMPS.teal[4],
      })
      WORKROOM.forEach((item, i) => {
        const y = 50 + i * 25
        hudPanel(g, 12, y, W - 24, 21)
        drawText(
          g,
          (i === this.shopCursor ? '> ' : '') + item.name,
          18,
          y + 3,
          { color: RAMPS.gold[4] },
        )
        drawText(
          g,
          this.workroom.upgrades[i]! >= item.max ? 'MAX' : String(item.cost),
          W - 18,
          y + 3,
          { align: 'right', color: RAMPS.teal[4] },
        )
      })
      drawText(
        g,
        (this.shopCursor === 5 ? '> ' : '') + 'NEXT CIRCLE',
        W / 2,
        184,
        { align: 'center', color: RAMPS.gold[4] },
      )
      drawText(g, 'A BUY  START CONTINUE', W / 2, H - 15, {
        align: 'center',
        color: RAMPS.teal[4],
      })
      return
    }
    if (this.menu === 'ending' && this.credits) {
      const truth = quiltEnding(this.saved?.completed ?? 0) === 'true'
      drawText(g, truth ? 'THE ARCADE HALL' : 'THE SEWING CIRCLES', W / 2, 20, {
        align: 'center',
        scale: 2,
        color: RAMPS.gold[4],
        outline: INK,
      })
      const lines = truth
        ? [
            'THIRTY ONE PICTURES',
            'FIVE GOLDEN THIMBLES',
            'ONE HEIRLOOM',
            'THE ROBOTS HANG YOUR QUILT',
            'TRUE ENDING',
          ]
        : [
            'FIVE CIRCLES COMPLETE',
            'THE HEIRLOOM AWAITS ITS STAR',
            'EARN ALL FIVE GOLD THIMBLES',
            'TO OPEN THE SECRET FRAME',
          ]
      lines.forEach((line, i) =>
        drawText(g, line, W / 2, 58 + i * 19, {
          align: 'center',
          color: i === lines.length - 1 ? RAMPS.gold[4] : RAMPS.cream[3],
        }),
      )
      drawText(g, 'DOUBLE STITCH UNLOCKED', W / 2, H - 42, {
        align: 'center',
        color: RAMPS.teal[4],
      })
      drawText(g, 'A FINISH', W / 2, H - 18, {
        align: 'center',
        color: RAMPS.gold[4],
      })
      return
    }
    if (this.menu === 'gallery' || this.menu === 'ending') {
      const truth = quiltEnding(this.saved?.completed ?? 0) === 'true'
      drawText(
        g,
        this.ending
          ? truth
            ? 'TRUE HEIRLOOM'
            : 'QUILT COMPLETE'
          : 'HEIRLOOM GALLERY',
        W / 2,
        9,
        {
          scale: 2,
          align: 'center',
          color: RAMPS.gold[4],
          outline: INK,
        },
      )
      for (let i = 0; i < QUILT_CAMPAIGN_END; i++) {
        const centre = i === QUILT_STORY_END
        const x = centre ? W / 2 - 15 : 18 + (i % 6) * 38
        const y = centre ? 200 : 27 + Math.floor(i / 6) * 34
        const block = campaignBlock(i + 1)!
        const earned = ((this.saved?.completed ?? 0) & (1 << i)) !== 0
        hudPanel(g, x - 2, y - 2, 34, 30)
        if (earned) {
          const picture = paintPicture(block.picture)
          for (let row = 0; row < ROWS; row += 2)
            for (let col = 0; col < COLS; col += 2) {
              const ink = pictureInk(picture[this.idx(col, row)]!)
              g.fillStyle = ink ? FABRICS[ink.fabric]![ink.shade] : INK
              g.fillRect(x + col / 2, y + row / 2, 1, 1)
            }
        } else {
          drawText(g, centre ? 'LOCK' : '?', x + 15, y + 8, {
            scale: 2,
            align: 'center',
            color: RAMPS.steel[3],
          })
        }
        drawText(g, centre ? 'STAR' : String(i + 1), x + 15, y + 26, {
          align: 'center',
          color: earned ? RAMPS.gold[4] : RAMPS.steel[3],
        })
      }
      for (let i = 0; i < 5; i++) {
        if (((this.saved?.golden ?? 0) & (1 << i)) !== 0)
          drawText(g, '*', 8, 35 + i * 34, { color: RAMPS.gold[4] })
      }
      drawText(g, this.ending ? 'A: CREDITS' : 'A/B BACK', W / 2, H - 8, {
        align: 'center',
        color: RAMPS.teal[4],
      })
      return
    }
    if (this.menu === 'medals') {
      drawText(g, 'MEDAL BOARD', W / 2, 12, {
        scale: 2,
        align: 'center',
        color: RAMPS.gold[4],
      })
      drawText(g, QUILT_CIRCLES[this.medalPage]!, W / 2, 34, {
        align: 'center',
        color: RAMPS.teal[4],
      })
      const first = this.medalPage * 6 + 1
      for (
        let level = first;
        level <= Math.min(first + 5, QUILT_CAMPAIGN_END);
        level++
      ) {
        const y = 54 + (level - first) * 24
        const bits = this.saved?.medals?.[level - 1] ?? 0
        hudPanel(g, 8, y, W - 16, 22)
        drawText(g, campaignBlock(level)!.picture.name, 13, y + 3, {
          color: RAMPS.cream[4],
        })
        for (const [i, label] of ['90%', 'CLEAN', 'SWIFT'].entries())
          drawText(g, label, 19 + i * 81, y + 13, {
            color: bits & (1 << i) ? RAMPS.gold[4] : RAMPS.steel[2],
          })
      }
      drawText(g, 'ARROWS PAGE  A/B BACK', W / 2, H - 14, {
        align: 'center',
        color: RAMPS.teal[4],
      })
      return
    }
    drawText(g, 'QUILT QUEST', W / 2, 14, {
      scale: 2,
      align: 'center',
      color: RAMPS.gold[4],
      outline: INK,
    })
    const entries = [
      'ENDLESS QUILTING',
      'THE HEIRLOOM QUILT',
      'HEIRLOOM GALLERY',
      'DAILY QUILT',
      'MEDAL BOARD',
      ...(this.seats === 2 ? ['TWO NEEDLES CO-OP', 'QUILT WAR'] : []),
    ]
    entries.forEach((name, i) => {
      const y = 34 + i * (this.seats === 2 ? 26 : 35)
      hudPanel(g, 12, y, W - 24, this.seats === 2 ? 24 : 31)
      drawText(g, (i === this.cursor ? '> ' : '') + name, W / 2, y + 5, {
        align: 'center',
        color: i === this.cursor ? RAMPS.gold[4] : RAMPS.steel[3],
      })
      const detail =
        i === 0
          ? 'RANKED ENDLESS'
          : i === 1
            ? this.saved && this.saved.run.level <= QUILT_CAMPAIGN_END
              ? QUILT_CIRCLES[Math.floor((this.saved.run.level - 1) / 6)]!
              : this.saved?.run.level === QUILT_CLEAR
                ? 'DOUBLE STITCH'
                : 'START PATCHWORK PARLOUR'
            : i === 2
              ? 'VIEW FINISHED BLOCKS'
              : i === 3
                ? brickDailyDate() + ' UTC'
                : i === 4
                  ? '90% / CLEAN / SWIFT'
                  : i === 5
                    ? 'JOIN THREADS FOR A BONUS'
                    : 'MOST CLOTH WINS'
      drawText(g, detail, W / 2, y + 15, {
        align: 'center',
        color: RAMPS.teal[3],
      })
    })
    drawText(g, 'UP/DOWN  A SELECT', W / 2, H - 16, {
      align: 'center',
      color: RAMPS.teal[4],
    })
  }

  /** As a quilt is finished, its whole picture fades in over the cloth still open. */
  private renderReveal(g: CanvasRenderingContext2D) {
    if (this.clear <= 0) return
    const amount = Math.min(1, (CLEAR_TICKS - this.clear) / 60)
    if (this.reveal === undefined) this.reveal = makeCanvas(W, H)
    g.save()
    g.globalAlpha = amount * 0.9
    if (this.reveal) {
      const key = `${this.level}:${this.block.picture.id}`
      if (key !== this.revealKey) {
        const k = this.reveal.getContext('2d')!
        k.clearRect(0, 0, W, H)
        this.paintOpenPicture(k)
        this.revealKey = key
      }
      g.imageSmoothingEnabled = false
      g.drawImage(this.reveal, 0, 0)
    } else this.paintOpenPicture(g)
    g.restore()
  }

  /** The block's picture on every cloth cell not yet sewn into a patch. */
  private paintOpenPicture(k: CanvasRenderingContext2D) {
    for (let i = 0; i < this.cells.length; i++) {
      if (!this.cloth[i] || this.cells[i] === FILLED) continue
      const ink = pictureInk(this.picture[i]!)
      k.fillStyle = ink ? FABRICS[ink.fabric]![ink.shade] : INK
      k.fillRect(
        OX + (i % COLS) * CELL,
        OY + Math.floor(i / COLS) * CELL,
        CELL,
        CELL,
      )
    }
  }

  /** The power-up buttons sewn on the open cloth, each with its letter, twinkling now and then. */
  private renderButtons(g: CanvasRenderingContext2D) {
    for (const b of this.buttons) {
      const look = BUTTON_LOOK[b.kind]
      const x = OX + b.c * CELL + 2
      const y = OY + b.r * CELL + 2
      const pulse = Math.sin((this.tick + b.c * 7) / 9)
      glow(g, x, y, 9 + pulse * 2, look.ramp[3], 0.35)
      dropShadow(g, x + 1, y + 5, 4, 1.5, 0.4)
      const pictured = drawPaintedInBox(g, PAINTED_ART.powers[b.kind], {
        x: x - 7,
        y: y - 7,
        w: 14,
        h: 14,
      })
      if (!pictured) {
        shadedOrb(g, x, y, 5, look.ramp, { glint: false })
        drawText(g, look.mark, x, y - 3, {
          align: 'center',
          color: look.ramp[4],
          outline: INK,
        })
      }
      if ((this.tick + b.r * 11) % 90 < 8) {
        g.fillStyle = '#ffffff'
        g.fillRect(x - 4, y - 5, 1, 1)
        g.fillRect(x - 5, y - 4, 3, 1)
      }
    }
  }

  /** Bows where tanglets were wrapped. */
  private renderBows(g: CanvasRenderingContext2D) {
    for (const b of this.bows) {
      const bob = Math.round(Math.sin((this.tick + b.c * 5) / 14))
      drawSprite(g, BOW, OX + b.c * CELL + 2, OY + b.r * CELL + 2 + bob)
    }
  }

  /** The twins share a strand of yarn: the tell that splitting them pays. */
  private renderTwinLink(g: CanvasRenderingContext2D) {
    const twins = this.tangles.filter((t) => t.twin)
    if (twins.length !== 2) return
    const [a, b] = twins as [Tangle, Tangle]
    const ax = OX + a.x * CELL + 2
    const ay = OY + a.y * CELL + 2
    const bx = OX + b.x * CELL + 2
    const by = OY + b.y * CELL + 2
    const len = Math.hypot(bx - ax, by - ay)
    const steps = Math.floor(len / 5)
    const shift = (this.tick / 4) % 1
    for (let i = 1; i < steps; i++) {
      const t = (i + shift) / steps
      const x = Math.round(ax + (bx - ax) * t)
      const y = Math.round(ay + (by - ay) * t + Math.sin(t * Math.PI) * 6)
      g.fillStyle = rgba(INK, 0.5)
      g.fillRect(x - 1, y - 1, 3, 3)
      g.fillStyle = rgba(RAMPS.pink[3], 0.7)
      g.fillRect(x, y, 1, 1)
    }
  }

  /** A tanglet: a little ball of yarn with two dot eyes and a short loose end. */
  private renderTanglet(g: CanvasRenderingContext2D, t: Tangle, n: number) {
    const ramp =
      t.kind === 'grand'
        ? [RAMPS.pink, RAMPS.gold, RAMPS.teal, RAMPS.leaf, RAMPS.rust][
            t.colour ?? 0
          ]!
        : t.kind === 'pincushion'
          ? RAMPS.rust
          : t.kind === 'bobbin'
            ? RAMPS.gold
            : t.kind === 'wyrm'
              ? RAMPS.leaf
              : YARN[(n + 2) % YARN.length]!
    const x = OX + t.x * CELL + 2
    const y = OY + t.y * CELL + 2
    if (
      t.kind === 'beetle' ||
      t.kind === 'fluff' ||
      t.kind === 'moth' ||
      t.kind === 'cocoon' ||
      t.kind === 'matriarch' ||
      t.kind === 'hole' ||
      t.kind === 'knot' ||
      t.kind === 'heart' ||
      t.kind === 'grand'
    ) {
      const special =
        t.kind === 'grand'
          ? ramp
          : t.kind === 'heart'
            ? RAMPS.pink
            : t.kind === 'knot'
              ? RAMPS.purple
              : t.kind === 'beetle'
                ? RAMPS.gold
                : t.kind === 'fluff'
                  ? RAMPS.steel
                  : t.kind === 'hole'
                    ? RAMPS.rust
                    : RAMPS.pink
      shadedOrb(
        g,
        x,
        y,
        t.kind === 'matriarch' || t.kind === 'knot' ? 7 : 4,
        special,
      )
      if (t.kind === 'knot')
        glow(g, x, y, 10, special[4], 0.35 + 0.25 * Math.sin(this.tick / 8))
      if (t.kind === 'moth' || t.kind === 'matriarch') {
        shadedOrb(g, x - 5, y, 3, special)
        shadedOrb(g, x + 5, y, 3, special)
      }
      if (t.kind === 'hole') {
        const interval = Math.max(60, 150 - (this.bossPhase - 1) * 20)
        if (this.blockTicks % interval >= interval - 24) {
          g.fillStyle = rgba(RAMPS.gold[4], 0.65)
          g.fillRect(OX, y, FIELD_W, 1)
          g.fillRect(x, OY, 1, FIELD_H)
        }
      }
      if (t.kind === 'beetle' && this.blockTicks % 90 >= 66)
        glow(g, x, y, 8, RAMPS.gold[4], 0.65)
      if (t.kind === 'cocoon')
        gauge(
          g,
          x - 5,
          y - 8,
          10,
          2,
          Math.max(0, 1 - (this.blockTicks - (t.born ?? 0)) / 600),
          RAMPS.pink,
        )
      return
    }
    if (t.kind === 'pincushion' && this.tick % 150 >= 120) {
      g.fillStyle = rgba(RAMPS.rust[4], 0.55)
      g.fillRect(OX, y, FIELD_W, 1)
      g.fillRect(x, OY, 1, FIELD_H)
    }
    if (t.kind === 'wyrm' || t.kind === 'serpent') {
      for (let i = t.trail.length - 1; i >= 0; i -= 2) {
        const p = t.trail[i]!
        shadedOrb(g, OX + p.x * CELL + 2, OY + p.y * CELL + 2, 3, ramp)
      }
    }
    g.save()
    g.lineCap = 'round'
    g.strokeStyle = ramp[2]
    g.lineWidth = 1.2
    g.beginPath()
    g.moveTo(x, y)
    for (let i = 3; i < t.trail.length; i += 3) {
      const p = t.trail[i]!
      g.lineTo(
        OX + p.x * CELL + 2 + Math.sin((this.tick + i) / 3),
        OY + p.y * CELL + 2,
      )
    }
    g.stroke()
    g.restore()
    dropShadow(g, x + 1, y + 4, 3, 1, 0.4)
    shadedOrb(g, x, y + Math.round(Math.sin(this.tick / 5 + n)), 3.5, ramp)
    g.fillStyle = INK
    const look = t.vx < 0 ? -1 : 1
    g.fillRect(Math.round(x + look), Math.round(y - 1), 1, 1)
    g.fillRect(
      Math.round(x + look * 2 + (look > 0 ? 1 : -1)),
      Math.round(y - 1),
      1,
      1,
    )
  }

  /**
   * The quilting frame and the blank cloth stretched in it, painted once per cloth colour: a
   * banded backdrop, a bevelled wooden frame with brass tacks, the cloth in HDMA-style bands
   * with a fine weave, and the quilting blocks marked out in dashed chalk.
   */
  private renderBackdrop(g: CanvasRenderingContext2D, theme: number) {
    // The quilting frame (the same for every cloth): a banded backdrop and bevelled wood.
    cachedLayer(g, 'quilt-quest-frame', W, H, (k) => {
      bandedGradient(
        k,
        0,
        0,
        W,
        H,
        [RAMPS.night[2], RAMPS.night[1], RAMPS.night[0]],
        4,
      )
      bevel(k, OX - 4, OY - 4, FIELD_W + 8, FIELD_H + 8, RAMPS.earth, {
        depth: 2,
      })
      // Wood grain along the frame.
      k.fillStyle = RAMPS.earth[1]
      for (let x = OX + 3; x < OX + FIELD_W - 4; x += 13) {
        k.fillRect(x, OY - 3, 6, 1)
        k.fillRect(x + 5, OY + FIELD_H + 2, 6, 1)
      }
      for (let y = OY + 5; y < OY + FIELD_H - 4; y += 15) {
        k.fillRect(OX - 3, y, 1, 7)
        k.fillRect(OX + FIELD_W + 2, y + 6, 1, 7)
      }
      for (const [tx, ty] of [
        [OX - 2, OY - 2],
        [OX + FIELD_W + 1, OY - 2],
        [OX - 2, OY + FIELD_H + 1],
        [OX + FIELD_W + 1, OY + FIELD_H + 1],
        [OX + FIELD_W / 2, OY - 2],
        [OX + FIELD_W / 2, OY + FIELD_H + 1],
      ] as const)
        shadedOrb(k, tx, ty, 1.6, RAMPS.gold, { outline: null })
      k.fillStyle = INK
      k.fillRect(OX - 1, OY - 1, FIELD_W + 2, FIELD_H + 2)
    })
    const plate = PAINTED_ART.cloths[theme % PAINTED_ART.cloths.length]!
    drawPainted(
      g,
      plate,
      OX,
      OY,
      FIELD_W,
      FIELD_H,
      () => this.paintCloth(g, theme),
      { fit: 'cover' },
    )
    this.paintChalk(g)
  }

  /** The blank cloth, code-drawn: HDMA-style bands with a fine weave. */
  private paintCloth(g: CanvasRenderingContext2D, theme: number) {
    cachedLayer(g, `quilt-quest-weave-${theme}`, W, H, (k) => {
      const cloth = CLOTHS[theme]!
      bandedGradient(k, OX, OY, FIELD_W, FIELD_H, cloth.bands, 4)
      // The weave: faint threads both ways.
      k.fillStyle = rgba(cloth.weave, 0.07)
      for (let y = OY; y < OY + FIELD_H; y += 2) k.fillRect(OX, y, FIELD_W, 1)
      k.fillStyle = rgba(INK, 0.12)
      for (let x = OX + 1; x < OX + FIELD_W; x += 2)
        k.fillRect(x, OY, 1, FIELD_H)
    })
  }

  /** Chalk marks where the quilting blocks will be sewn, over painted or code-drawn cloth. */
  private paintChalk(g: CanvasRenderingContext2D) {
    cachedLayer(g, 'quilt-quest-chalk', W, H, (k) => {
      k.fillStyle = rgba(RAMPS.cream[3], 0.18)
      const span = BLOCK * CELL
      for (let x = OX + span; x < OX + FIELD_W; x += span)
        for (let y = OY; y < OY + FIELD_H; y += 4) k.fillRect(x, y, 1, 2)
      for (let y = OY + span; y < OY + FIELD_H; y += span)
        for (let x = OX; x < OX + FIELD_W; x += 4) k.fillRect(x, y, 2, 1)
    })
  }

  /** The sewn quilt lives on its own canvas, repainted only when the claimed cloth changes. */
  private renderQuilt(g: CanvasRenderingContext2D) {
    if (this.quilt === undefined) this.quilt = makeCanvas(W, H)
    const canvas = this.quilt
    if (!canvas) {
      this.paintQuilt(g)
      return
    }
    const key = `${this.level}:${this.patchCount}:${this.claimed}`
    if (key !== this.quiltKey) {
      const k = canvas.getContext('2d')!
      k.clearRect(0, 0, W, H)
      this.paintQuilt(k)
      this.quiltKey = key
    }
    g.save()
    g.imageSmoothingEnabled = false
    g.drawImage(canvas, 0, 0)
    g.restore()
  }

  private paintQuilt(k: CanvasRenderingContext2D) {
    for (let y = 0; y < ROWS; y++)
      for (let x = 0; x < COLS; x++) {
        const v = this.cell(x, y)
        const px = OX + x * CELL
        const py = OY + y * CELL
        if (v === VOID) this.paintWood(k, x, y, px, py)
        else if (v === FILLED) this.paintPatch(k, x, y, px, py)
        else if (v === EDGE) this.paintCord(k, x, y, px, py)
        else {
          // Open cloth: the raised patches and cord cast a shadow down and right onto it.
          const up = this.cell(x, y - 1)
          const left = this.cell(x - 1, y)
          k.fillStyle = rgba(INK, 0.45)
          if (up !== OPEN && up !== TRAIL) k.fillRect(px, py, CELL, 2)
          if (left !== OPEN && left !== TRAIL) k.fillRect(px, py, 2, CELL)
        }
      }
    for (const isle of this.block.frame.islands) this.paintIsland(k, isle)
  }

  /** Outside a shaped frame: the frame's wood, grained, inked where it meets the cloth. */
  private paintWood(
    k: CanvasRenderingContext2D,
    x: number,
    y: number,
    px: number,
    py: number,
  ) {
    const ramp = RAMPS.earth
    k.fillStyle = ramp[(x * 7 + y * 3) % 11 === 0 ? 1 : 2]
    k.fillRect(px, py, CELL, CELL)
    if ((y + (x >> 2)) % 3 === 0) {
      k.fillStyle = ramp[3]
      k.fillRect(px, py + 1, CELL - 1, 1)
    }
    const cloth = (dx: number, dy: number) => {
      const v = this.cell(x + dx, y + dy)
      return (
        v !== VOID &&
        !(x + dx < 0 || y + dy < 0 || x + dx >= COLS || y + dy >= ROWS)
      )
    }
    k.fillStyle = INK
    if (cloth(0, -1)) k.fillRect(px, py, CELL, 1)
    if (cloth(0, 1)) k.fillRect(px, py + CELL - 1, CELL, 1)
    if (cloth(-1, 0)) k.fillRect(px, py, 1, CELL)
    if (cloth(1, 0)) k.fillRect(px + CELL - 1, py, 1, CELL)
  }

  /** A pre-sewn island: a big button, a pin, or an appliqué heart with running stitches. */
  private paintIsland(
    k: CanvasRenderingContext2D,
    isle: QuiltBlock['frame']['islands'][number],
  ) {
    const x = OX + isle.c * CELL + 2
    const y = OY + isle.r * CELL + 2
    if (isle.kind === 'button') {
      const r = isle.size * CELL - 1
      shadedOrb(k, x, y, r, RAMPS.purple)
      k.fillStyle = rgba(INK, 0.35)
      k.beginPath()
      k.arc(x, y, r * 0.72, 0, Math.PI * 2)
      k.fill()
      shadedOrb(k, x, y, r * 0.66, RAMPS.purple, { outline: null })
      k.fillStyle = INK
      for (const [dx, dy] of [
        [-1, -1],
        [1, -1],
        [-1, 1],
        [1, 1],
      ] as const)
        k.fillRect(x + dx * 3 - 1, y + dy * 3 - 1, 2, 2)
      return
    }
    if (isle.kind === 'pin') {
      k.fillStyle = INK
      k.fillRect(x - 1, y - 1, 3, 9)
      k.fillStyle = RAMPS.steel[3]
      k.fillRect(x, y, 1, 7)
      shadedOrb(k, x, y - 1, 3, RAMPS.ember)
      return
    }
    for (const [c, r] of islandCells(isle)) {
      if (this.cell(c, r) !== FILLED) continue
      const px = OX + c * CELL
      const py = OY + r * CELL
      const ny = (r - isle.r + isle.size) / (isle.size * 2 + 1)
      k.fillStyle = RAMPS.pink[ny < 0.3 ? 3 : ny < 0.7 ? 2 : 1]
      k.fillRect(px, py, CELL, CELL)
      if ((c + r) % 2 === 0) {
        k.fillStyle = RAMPS.pink[4]
        k.fillRect(px + 1, py + 1, 2, 1)
      }
    }
  }

  /**
   * One cell of a sewn patch: the hidden picture's colour in its fabric, that fabric's print
   * stamped faintly over it, the quilting seams between blocks, and a lit rim and shadowed hem
   * where the patch ends, so the patchwork still reads over the picture.
   */
  private paintPatch(
    k: CanvasRenderingContext2D,
    x: number,
    y: number,
    px: number,
    py: number,
  ) {
    const i = this.idx(x, y)
    if (this.island[i]) {
      k.fillStyle = RAMPS.cream[1]
      k.fillRect(px, py, CELL, CELL)
      return
    }
    const patch = this.colors[i]!
    const picture = pictureInk(this.picture[i]!)
    const grand = this.grandFabrics[i]!
    const owner = this.war ? this.warOwners[i] : 0
    if (owner) {
      const ramp = owner === 1 ? RAMPS.gold : RAMPS.teal
      k.fillStyle = ramp[picture?.shade ?? 2]
      k.fillRect(px, py, CELL, CELL)
      k.fillStyle = ramp[4]
      if (owner === 1 ? (x + y) % 2 === 0 : x % 2 === 0)
        k.fillRect(px + 1, py + 1, 2, 1)
      return
    }
    const ink = grand
      ? { fabric: grand - 1, shade: picture?.shade ?? 2 }
      : picture
    const same = (dx: number, dy: number) => {
      const nx = x + dx
      const ny = y + dy
      if (nx < 0 || ny < 0 || nx >= COLS || ny >= ROWS) return false
      const n = this.idx(nx, ny)
      return this.cells[n] === FILLED && this.colors[n] === patch
    }
    if (!ink) {
      k.fillStyle = INK
      k.fillRect(px, py, CELL, CELL)
    } else {
      const ramp = FABRICS[ink.fabric]!
      k.fillStyle = ramp[ink.shade]
      k.fillRect(px, py, CELL, CELL)
      k.fillStyle = rgba(ramp[Math.min(4, ink.shade + 1) as Shade], 0.6)
      switch (ink.fabric) {
        case 0: // polka dots
          if (y % 2 === 0 && (x + y / 2) % 2 === 0)
            k.fillRect(px + 1, py + 1, 2, 2)
          break
        case 1: // gingham
          k.fillStyle = rgba(ramp[0], 0.12)
          if (x % 2 === 0) k.fillRect(px, py, CELL, CELL)
          if (y % 2 === 0) k.fillRect(px, py, CELL, CELL)
          break
        case 2: // diagonal stripes
          if ((x - y) % 2 === 0)
            for (let n = 0; n < CELL; n++) k.fillRect(px + n, py + n, 1, 1)
          break
        case 3: // sprigged flowers
          if (x % 3 === 1 && y % 3 === 1) {
            k.fillRect(px + 2, py + 1, 1, 3)
            k.fillRect(px + 1, py + 2, 3, 1)
          }
          break
        case 4: // pinstripes
          if (x % 2 === 0) k.fillRect(px + 1, py, 1, CELL)
          break
        default: // plaid
          if (y % 3 === 0) k.fillRect(px, py + 1, CELL, 1)
          k.fillStyle = rgba(ramp[0], 0.2)
          if (x % 3 === 0) k.fillRect(px + 1, py, 1, CELL)
      }
    }
    // Quilting: thread dashes over a pressed seam round every block.
    if (x % BLOCK === 0) {
      k.fillStyle = rgba(INK, 0.2)
      k.fillRect(px, py, 1, CELL)
      k.fillStyle = rgba('#ffffff', 0.35)
      k.fillRect(px, py + 1, 1, 2)
    }
    if (y % BLOCK === 0) {
      k.fillStyle = rgba(INK, 0.2)
      k.fillRect(px, py, CELL, 1)
      k.fillStyle = rgba('#ffffff', 0.35)
      k.fillRect(px + 1, py, 2, 1)
    }
    // The patch's edge: a lit rim top and left, a shadowed hem bottom and right.
    if (!same(0, -1)) {
      k.fillStyle = rgba('#ffffff', 0.5)
      k.fillRect(px, py, CELL, 1)
    }
    if (!same(-1, 0)) {
      k.fillStyle = rgba('#ffffff', 0.32)
      k.fillRect(px, py, 1, CELL)
    }
    if (!same(0, 1)) {
      k.fillStyle = rgba(INK, 0.55)
      k.fillRect(px, py + CELL - 1, CELL, 1)
    }
    if (!same(1, 0)) {
      k.fillStyle = rgba(INK, 0.4)
      k.fillRect(px + CELL - 1, py, 1, CELL)
    }
  }

  /** One cell of the live edge: a cream binding cord, running-stitched, inked against the cloth. */
  private paintCord(
    k: CanvasRenderingContext2D,
    x: number,
    y: number,
    px: number,
    py: number,
  ) {
    const ramp = RAMPS.cream
    const cord = (dx: number, dy: number) => this.cell(x + dx, y + dy) === EDGE
    const open = (dx: number, dy: number) => {
      const v = this.cell(x + dx, y + dy)
      return v === OPEN || v === TRAIL
    }
    k.fillStyle = ramp[2]
    k.fillRect(px, py, CELL, CELL)
    k.fillStyle = ramp[4]
    if (!cord(0, -1)) k.fillRect(px, py, CELL, 1)
    k.fillStyle = ramp[3]
    if (!cord(-1, 0)) k.fillRect(px, py, 1, CELL)
    k.fillStyle = ramp[1]
    if (!cord(0, 1)) k.fillRect(px, py + CELL - 1, CELL, 1)
    if (!cord(1, 0)) k.fillRect(px + CELL - 1, py, 1, CELL)
    if ((x + y) % 2 === 0) {
      k.fillStyle = RAMPS.pink[2]
      k.fillRect(px + 1, py + 1, 2, 2)
      k.fillStyle = RAMPS.pink[4]
      k.fillRect(px + 1, py + 1, 1, 1)
    }
    k.fillStyle = INK
    if (open(0, -1)) k.fillRect(px, py, CELL, 1)
    if (open(0, 1)) k.fillRect(px, py + CELL - 1, CELL, 1)
    if (open(-1, 0)) k.fillRect(px, py, 1, CELL)
    if (open(1, 0)) k.fillRect(px + CELL - 1, py, 1, CELL)
  }

  /** A freshly sewn patch shimmers: an additive flash with a bright band sweeping across it. */
  private renderFlash(g: CanvasRenderingContext2D) {
    if (this.flash <= 0) return
    const t = this.flash / FLASH_TICKS
    const sweep = (1 - t) * (COLS + ROWS) * 1.2 - 6
    g.save()
    g.globalCompositeOperation = 'lighter'
    for (let y = 0; y < ROWS; y++)
      for (let x = 0; x < COLS; x++) {
        const i = this.idx(x, y)
        if (!this.fresh[i] || this.cells[i] !== FILLED) continue
        const band = Math.abs(x + y - sweep) < 4
        g.fillStyle = rgba('#ffffff', (band ? 0.75 : 0.32) * t)
        g.fillRect(OX + x * CELL, OY + y * CELL, CELL, CELL)
      }
    g.restore()
  }

  /** The thread being stitched: an inked, glowing cord with stitches marching along it. */
  private renderThread(g: CanvasRenderingContext2D) {
    if (!this.drawing || this.trail.length < 2) return
    const ramp = this.partnerActive
      ? RAMPS.teal
      : this.slow
        ? RAMPS.pink
        : RAMPS.gold
    const pts = this.trail.map((t) => ({
      x: OX + t.c * CELL + 2,
      y: OY + t.r * CELL + 2,
    }))
    const burnt = this.fuse >= 0 ? Math.min(this.fuse, pts.length - 1) : -1
    const seg = (i: number, pad: number, colour: string) => {
      const a = pts[i - 1]!
      const b = pts[i]!
      g.fillStyle = colour
      g.fillRect(
        Math.min(a.x, b.x) - pad,
        Math.min(a.y, b.y) - pad,
        Math.abs(a.x - b.x) + pad * 2,
        Math.abs(a.y - b.y) + pad * 2,
      )
    }
    for (let i = 1; i < pts.length; i++) seg(i, 2, INK)
    for (let i = 1; i < pts.length; i++)
      seg(i, 1, i <= burnt ? RAMPS.steel[1] : ramp[2])
    // The lit top-left side of the thread.
    for (let i = 1; i < pts.length; i++) {
      const a = pts[i - 1]!
      const b = pts[i]!
      g.fillStyle = i <= burnt ? RAMPS.steel[2] : ramp[4]
      g.fillRect(
        Math.min(a.x, b.x) - 1,
        Math.min(a.y, b.y) - 1,
        Math.abs(a.x - b.x) + 1,
        Math.abs(a.y - b.y) + 1,
      )
    }
    // Stitches marching toward the needle, and the thread's glow.
    const march = Math.floor(this.tick / 3)
    g.fillStyle = ramp[1]
    for (let i = burnt + 1; i < pts.length; i++)
      if ((i - march) % 3 === 0) {
        const p = pts[i]!
        g.fillRect(p.x, p.y, 1, 1)
      }
    for (let i = Math.max(1, burnt + 1); i < pts.length; i += 2) {
      const p = pts[i]!
      glow(g, p.x, p.y, 7, ramp[3], 0.22)
    }
    // The fuse: an ember eating the thread from where it began.
    if (burnt >= 0) {
      const f = pts[burnt]!
      const flicker = Math.floor(this.tick / 3) % 2
      glow(g, f.x, f.y, 12 + flicker * 3, RAMPS.ember[3], 0.65)
      shadedOrb(g, f.x, f.y, 2.5 + flicker * 0.5, RAMPS.ember)
    }
  }

  /** A ball of yarn with eyes, rolling, trailing a loose strand behind it. */
  private renderTangle(g: CanvasRenderingContext2D, t: Tangle, n: number) {
    const ramp = TANGLE_RAMPS[n % TANGLE_RAMPS.length]!
    const frames = TANGLES[n % TANGLES.length]!
    const pts: Array<{ x: number; y: number }> = []
    for (let i = 0; i < t.trail.length; i += 3) {
      const p = t.trail[i]!
      const wob = Math.sin((this.tick + i) / 4) * 3
      pts.push({ x: OX + p.x * CELL + 2 + wob, y: OY + p.y * CELL + 2 - wob })
    }
    g.save()
    g.lineCap = 'round'
    g.lineJoin = 'round'
    for (let i = pts.length - 1; i > 0; i--) {
      const a = pts[i - 1]!
      const b = pts[i]!
      const yarn = YARN[(i + n) % YARN.length]!
      g.globalAlpha = 1 - (i / pts.length) * 0.7
      const stroke = (colour: string, width: number, off: number) => {
        g.strokeStyle = colour
        g.lineWidth = width
        g.beginPath()
        g.moveTo(a.x + off, a.y + off)
        g.lineTo(b.x + off, b.y + off)
        g.stroke()
      }
      stroke(INK, 3.5, 0)
      stroke(yarn[2], 2, 0)
      stroke(yarn[4], 0.8, -0.5)
    }
    g.restore()
    const x = OX + t.x * CELL + 2
    const y = OY + t.y * CELL + 2
    dropShadow(g, x + 2, y + 8, 6, 2, 0.4)
    glow(g, x, y, 14, ramp[3], 0.3)
    const roll = Math.floor(this.tick / 5) % frames.length
    const bob = Math.round(Math.sin(this.tick / 6 + n * 2))
    drawPaintedSprite(g, PAINTED_ART.tangle, frames[roll]!, x, y + bob, {
      flipX: t.vx < 0,
    })
  }

  private renderSpark(g: CanvasRenderingContext2D, s: Spark) {
    const x = OX + s.c * CELL + 2
    const y = OY + s.r * CELL + 2
    const frame = Math.floor(this.tick / 3) % SPARKS.length
    if (s.wild) {
      glow(g, x, y, 14 + frame * 2, RAMPS.gold[3], 0.75)
      drawSprite(g, WILD_SPARKS[frame]!, x, y)
      return
    }
    glow(g, x, y, 11, RAMPS.ember[3], 0.6)
    drawSprite(g, SPARKS[frame]!, x, y)
  }

  private renderNeedle(g: CanvasRenderingContext2D) {
    const x = OX + this.c * CELL + 2
    const y = OY + this.r * CELL + 2
    const frames = this.drawing
      ? this.slow
        ? NEEDLE.slow
        : NEEDLE.stitch
      : NEEDLE.idle
    const blink = this.tick % 110 < 6 ? 1 : 0
    const bob = this.drawing ? 0 : Math.round(Math.sin(this.tick / 10))
    if (this.drawing)
      glow(g, x, y, 13, this.slow ? RAMPS.pink[3] : RAMPS.gold[3], 0.45)
    if (this.treadle > 0) glow(g, x, y, 10, RAMPS.gold[4], 0.3)
    dropShadow(g, x + 2, y + 8, 4, 1.5, 0.4)
    drawPaintedSprite(g, PAINTED_ART.needle, frames[blink]!, x, y + bob)
    if (this.coop)
      drawText(g, this.partnerActive ? '2' : '1', x, y - 15, {
        align: 'center',
        color: this.partnerActive ? RAMPS.teal[4] : RAMPS.gold[4],
        outline: INK,
      })
  }

  private renderHud(g: CanvasRenderingContext2D) {
    hudPanel(g, 3, 2, 80, 22)
    drawText(
      g,
      this.war
        ? 'P1 ' + this.warShare(0) + '%'
        : String(this.score).padStart(6, '0'),
      8,
      6,
      {
        scale: 2,
        color: RAMPS.gold[3],
        shadow: INK,
      },
    )
    // Progress toward the target share: a gauge with the target notched in gold.
    hudPanel(g, 87, 2, 82, 22)
    const barX = 93
    const barW = 70
    const share = Math.min(100, this.claimed)
    gauge(
      g,
      barX,
      5,
      barW,
      4,
      share / 100,
      share >= this.target ? RAMPS.gold : RAMPS.leaf,
    )
    const mark = barX + Math.round((barW * this.target) / 100)
    g.fillStyle = INK
    g.fillRect(mark - 1, 3, 3, 8)
    g.fillStyle = RAMPS.gold[3]
    g.fillRect(mark, 4, 1, 6)
    // The stitch clock: teal, then flashing ember in its last quarter, then the wildfire.
    const left = this.clock / this.clockMax
    const flashing = this.tick % 16 < 8
    const clockRamp = this.wildfire
      ? flashing
        ? RAMPS.gold
        : RAMPS.ember
      : left < CLOCK_WARN
        ? flashing
          ? RAMPS.ember
          : RAMPS.rust
        : left > 1
          ? RAMPS.pink
          : RAMPS.teal
    gauge(
      g,
      barX,
      11,
      barW,
      2,
      this.wildfire ? 1 : Math.min(1, left),
      clockRamp,
    )
    drawText(
      g,
      this.wildfire && flashing
        ? 'WILDFIRE'
        : `${Math.floor(this.claimed)} OF ${Math.round(this.target)}`,
      128,
      15,
      {
        align: 'center',
        color: this.wildfire ? RAMPS.gold[4] : RAMPS.teal[4],
        outline: INK,
      },
    )
    hudPanel(g, 173, 2, 80, 22)
    drawText(
      g,
      this.war
        ? 'P2 ' + this.warShare(1) + '%'
        : `HI ${Math.max(this.hiScore, this.score)}`,
      W - 8,
      5,
      {
        align: 'right',
        color: RAMPS.pink[3],
        outline: INK,
      },
    )
    drawText(
      g,
      this.war
        ? Math.ceil(this.warTicks / 60) + 'S LEFT'
        : this.dailyDay
          ? 'DAILY'
          : `QUILT ${this.level}`,
      178,
      15,
      {
        color: RAMPS.teal[3],
        outline: INK,
      },
    )
    for (let i = 0; !this.war && i < Math.min(this.lives - 1, 4); i++)
      drawPaintedSprite(
        g,
        PAINTED_ART.needle,
        SPARE_NEEDLE,
        W - 14 - i * 7,
        14,
        {
          anchor: 'topleft',
        },
      )
    this.renderStatus(g)
    if (this.banner) {
      const { text, sub, sub2 } = this.banner
      const w =
        Math.max(
          measureText(text, 2),
          sub ? measureText(sub) : 0,
          sub2 ? measureText(sub2) : 0,
        ) + 20
      const h = sub2 ? 50 : sub ? 38 : 26
      hudPanel(g, Math.round(W / 2 - w / 2), H / 2 - 22, w, h)
      drawText(g, text, W / 2, H / 2 - 16, {
        scale: 2,
        align: 'center',
        color: '#ffffff',
        outline: INK,
        shadow: RAMPS.purple[1],
      })
      if (sub)
        drawText(g, sub, W / 2, H / 2 + 4, {
          align: 'center',
          color: RAMPS.gold[3],
          outline: INK,
        })
      if (sub2)
        drawText(g, sub2, W / 2, H / 2 + 16, {
          align: 'center',
          color: RAMPS.teal[3],
          outline: INK,
        })
    }
  }

  /** Chips along the bottom of the cloth: the multiplier, thimbles and running power-ups. */
  private renderStatus(g: CanvasRenderingContext2D) {
    const chips: Array<{ text: string; ramp: Ramp }> = []
    if (this.war) chips.push({ text: 'QUILT WAR', ramp: RAMPS.teal })
    else if (this.coop)
      chips.push({ text: 'CO-OP R' + this.relays, ramp: RAMPS.teal })
    if (
      this.campaign
        ? campaignBlock(this.level)?.wind
        : this.block.extraFoes?.includes('moth')
    )
      chips.push({
        text:
          this.windStrength === 0
            ? 'CALM'
            : this.windStrength > 0
              ? 'WIND >'
              : '< WIND',
        ramp: RAMPS.teal,
      })
    if (this.campaign && this.level === QUILT_STORY_END && this.bossPhase === 2)
      chips.push({
        text: Math.floor(this.blockTicks / 240) % 2 ? '< SEAMS' : 'SEAMS >',
        ramp: RAMPS.teal,
      })
    if (this.doubleStitch) chips.push({ text: 'DOUBLE', ramp: RAMPS.gold })
    if (this.clinging) chips.push({ text: 'STATIC', ramp: RAMPS.steel })
    if (this.bossPhase > 0)
      chips.push({
        text: `PHASE ${this.bossPhase}`,
        ramp: RAMPS.rust,
      })
    if (this.mult > 1) chips.push({ text: `X${this.mult}`, ramp: RAMPS.gold })
    if (this.thimbles > 0)
      chips.push({
        text: `THIMBLE${this.thimbles > 1 ? ` X${this.thimbles}` : ''}`,
        ramp: RAMPS.steel,
      })
    const timed: Array<[number, PowerUpKind]> = [
      [this.treadle, 'treadle'],
      [this.pausePin, 'pause'],
      [this.magnet, 'magnet'],
    ]
    for (const [ticks, kind] of timed)
      if (ticks > 0)
        chips.push({
          text: `${POWER_UPS[kind].name} ${Math.ceil(ticks / 60)}`,
          ramp: BUTTON_LOOK[kind].ramp,
        })
    let x = OX + 3
    const y = OY + FIELD_H - 12
    for (const chip of chips) {
      const w = measureText(chip.text) + 8
      hudPanel(g, x, y, w, 10, chip.ramp)
      drawText(g, chip.text, x + 4, y + 2, { color: '#ffffff', outline: INK })
      x += w + 4
    }
  }
}
const quiltQuest: ArcadeGameModule = {
  create: (options) => new QuiltQuest(options),
}

export const create = quiltQuest.create
export default quiltQuest
