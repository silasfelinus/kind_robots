// /utils/arcade/games/rainCatcher.ts
//
// Rain Catcher -- the Kind Robots Arcade's Missile Command riff (conductor
// kr-arcade/t-009 game factory, batch 3). Storm clouds drop hailstones toward
// six seedling beds. Steer the sight and pop rainbow umbrella bursts from the
// three sprout launchers: a burst blooms where the sight was and catches any
// hail that drifts into it. Hail that gets through makes a bed droop, and a
// second hit wilts it (or it soaks a launcher until the next wave).
//
// Each wave brings more and faster hail; from wave 2 hail can split in two
// and a grumpy thunder-goose flies across dropping more; from wave 5 zippy
// lightning sprites swerve around blooms. Unused umbrellas and saved beds pay
// a bonus between waves, and every 10,000 points a wilted bed grows back. The
// game ends when every bed has wilted.
//
// Arrows move the sight (it speeds up while held); A or B fires from the
// nearest launcher that still has umbrellas.

import { levelCurve } from '../curve'
import {
  DAILY_WAVES,
  RAIN_MEDALS,
  dailyForecast,
  forecastDate,
  readRainRecords,
  type RainChoice,
  type RainMode,
} from '../rainCatcher/modes'
import {
  GREENHOUSE_UPGRADES,
  readGreenhouse,
  type GardenUpgrade,
  type GreenhouseSave,
  type Harvest,
} from '../rainCatcher/greenhouse'
import {
  RAIN_CATCHER_MUSIC,
  TERRACE_MUSIC,
  SPIRIT_MUSIC,
} from '../rainCatcher/music'
import {
  SPIRITS,
  newSpirit,
  nextSpiritPhase,
  onThunderBeat,
  lateSpiritVolley,
  spiritForWave,
  type Spirit,
} from '../rainCatcher/spirits'
import {
  LATE_GARDEN_SKIES,
  classicStormWave,
  friendlyWeather,
  rainWaveForLevel,
  rainbowGardenWave,
  weatherDrift,
  weatherForVolley,
  weatherSpeed,
} from '../rainCatcher/waves'
import type { RainWave, RainWeather } from '../rainCatcher/waves'
import type { MusicLoop } from '../sound'
import { drawText, measureText } from '../font'
import {
  INK,
  RAMPS,
  Sparkles,
  backdropRng,
  bandedGradient,
  bevel,
  cachedLayer,
  drawCloud,
  drawRidge,
  drawSprite,
  drawStars,
  dropShadow,
  glow,
  hudPanel,
  pixelSprite,
  rgba,
  ridge,
  shadedOrb,
  starField,
  vignette,
} from '../snes'
import type { Ramp } from '../snes'
import { arcadeArt, drawPainted } from '../paintedArt'
import { drawSpriteOrPainted } from '../paintedSpriteBox'
import type {
  ArcadeGameInstance,
  ArcadeGameModule,
  ArcadeGameOptions,
  InputFrame,
} from '../types'

const W = 320
const H = 240
const GROUND = 214
const SKY_TOP = 16
const SIGHT_MIN_Y = 26
const SIGHT_MAX_Y = 196
const AMMO = 10
const SHOT_SPEED = 5
const BLOOM_GROW = 18
const BLOOM_HOLD = 10
const BLOOM_FADE = 14
const BLOOM_RADIUS = 16
const WAVE_CLEAR_TICKS = 170
const WAVE_READY_TICKS = 80
const END_TICKS = 200
const BONUS_BED_EVERY = 10_000
/** Hits a bed takes: the first makes it droop, the second wilts it. */
const BED_HEALTH = 2
const MAX_BED_STAGE = 5
const BARRELS = [138, 182] as const
const BARREL_CAPACITY = 3

const HAIL_POINTS = 25
const GOOSE_POINTS = 100
const SPRITE_POINTS = 125
const AMMO_BONUS = 5
const BED_BONUS = 100

/** Launchers left, middle, right; beds in the two gaps between them. */
const LAUNCHERS = [22, 160, 298]
const BEDS = [54, 86, 118, 202, 234, 266]

type TourEnding = 'normal' | 'true'
const ALL_CANS = 63
const SECRET_WAVE = 31
const RAINBOW_NAMES = ['RED', 'ORANGE', 'YELLOW', 'GREEN', 'BLUE', 'VIOLET']

type RainCheckpoint = {
  v: 1
  wave: number
  score: number
  beds: number[]
  bonusBeds: number
  greenhouse?: GreenhouseSave
  golden?: number
  season?: 2
  ending?: TourEnding
  unlocked?: true
}

function readCheckpoint(raw: unknown): RainCheckpoint | null {
  if (!raw || typeof raw !== 'object') return null
  const {
    v,
    wave,
    score,
    beds,
    bonusBeds,
    greenhouse: savedGreenhouse,
    golden,
    season,
    ending,
    unlocked,
  } = raw as RainCheckpoint
  if (
    v !== 1 ||
    !Number.isSafeInteger(wave) ||
    (wave < 6 && !(wave === 1 && season === 2)) ||
    (wave !== 32 && (wave - 1) % 5 !== 0) ||
    (golden !== undefined &&
      (!Number.isInteger(golden) || golden < 0 || golden > ALL_CANS)) ||
    (season !== undefined && season !== 2) ||
    (ending !== undefined && ending !== 'normal' && ending !== 'true') ||
    (unlocked !== undefined && unlocked !== true) ||
    (ending === 'true' && (wave !== 32 || golden !== ALL_CANS)) ||
    (ending === 'normal' && wave !== SECRET_WAVE) ||
    (wave === 32 && ending !== 'true') ||
    (season === 2 && unlocked !== true) ||
    (wave === SECRET_WAVE &&
      !ending &&
      golden !== ALL_CANS &&
      golden !== undefined) ||
    !Number.isSafeInteger(score) ||
    score < 0 ||
    !Array.isArray(beds) ||
    beds.length !== BEDS.length ||
    !Array.from(beds).every(
      (stage) =>
        Number.isInteger(stage) && stage >= 0 && stage <= MAX_BED_STAGE,
    ) ||
    !beds.some((stage) => stage > 0) ||
    !Number.isSafeInteger(bonusBeds) ||
    bonusBeds < 0 ||
    bonusBeds > Math.floor(score / BONUS_BED_EVERY)
  ) {
    return null
  }
  const greenhouse = readGreenhouse(savedGreenhouse)
  return {
    v,
    wave,
    score,
    beds: [...beds],
    bonusBeds,
    ...(greenhouse && { greenhouse }),
    ...(golden && { golden }),
    ...(season && { season }),
    ...(ending && { ending }),
    ...(unlocked && { unlocked }),
  }
}

/** Both a tour checkpoint and records-only saves must survive account sync. */
export function readRainCloudSave(raw: unknown) {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return null
  const record = raw as Record<string, unknown>
  const checkpoint = readCheckpoint(raw)
  if (!checkpoint && record.v !== 2) return null
  const { medals, dailyDate, dailyBest } = readRainRecords(raw)
  const records = {
    ...(medals.some(Boolean) ? { medals } : {}),
    ...(dailyDate ? { dailyDate, dailyBest } : {}),
  }
  return checkpoint
    ? { ...checkpoint, ...records }
    : Object.keys(records).length
      ? { v: 2, ...records }
      : null
}

export const RAIN_CURVES = {
  /** Hailstones per wave (not counting splits or the goose's drops). */
  hail: { start: 10, step: 3, limit: 40 },
  /** Pixels per tick a hailstone falls (along its path). */
  speed: { start: 0.3, step: 0.06, limit: 1.1 },
  /** Hail in the air at once before the clouds hold back. */
  inFlight: { start: 4, step: 1, limit: 10 },
  /** Ticks between volleys. */
  volleyEvery: { start: 120, step: -8, limit: 50 },
  splitChance: { start: 0, step: 0.06, limit: 0.35 },
  geese: { start: 0, step: 1, limit: 3 },
  sprites: { start: -3, step: 1, limit: 4 },
} as const

type Hail = {
  x0: number
  y0: number
  x: number
  y: number
  tx: number
  ty: number
  vx: number
  vy: number
  /** A lightning sprite: swerves around blooms. */
  sprite: boolean
  split: boolean
  kind: RainWeather
  hits: number
  skidTicks: number
  hitCooldown: number
  age: number
  lastHitBloom?: Bloom
}
type Shot = {
  x: number
  y: number
  tx: number
  ty: number
  vx: number
  vy: number
  from: number
  drift?: number
  colour?: number
}
type Bloom = {
  x: number
  y: number
  t: number
  petal?: boolean
  colour?: number
}
type Goose = { x: number; y: number; vx: number; dropTimer: number }
type Particle = {
  x: number
  y: number
  vx: number
  vy: number
  life: number
  color: string
}
type Floater = { x: number; y: number; text: string; life: number }

// --- 16-bit art (utils/arcade/snes.ts) -------------------------------------------

/** Stormy dusk: deep indigo overhead, warming to a violet-rose horizon behind the hills. */
const SKY_BANDS = [
  '#0a0820',
  RAMPS.night[1],
  RAMPS.night[2],
  '#2c2866',
  '#46357a',
  '#6a3f7e',
  '#8a4c7c',
]
const STORM: Ramp = ['#100e26', '#2a284f', '#3e3e6e', '#5f6092', '#9093c2']
const STORM_FAR: Ramp = ['#0c0a20', '#1a183c', '#262452', '#36346c', '#4c4c88']
const ICE: Ramp = ['#24406e', '#4a7fb8', '#9cd0f0', '#dff4ff', '#ffffff']
const DROOP: Ramp = ['#2f3a12', '#5c6b1e', '#8f9a3a', '#c4c86a', '#eef0b8']
/** The six umbrella colours, red to violet, as shading ramps. */
const RAINBOW_RAMPS: readonly Ramp[] = [
  ['#4a0d1a', '#a3172f', '#e8383d', '#f87171', '#fecaca'],
  RAMPS.rust,
  RAMPS.gold,
  RAMPS.leaf,
  RAMPS.sky,
  RAMPS.purple,
]

function rampPalette(ramp: Ramp): Record<string, string> {
  return {
    '0': ramp[0],
    '1': ramp[1],
    '2': ramp[2],
    '3': ramp[3],
    '4': ramp[4],
  }
}

/**
 * A sphere (or the part of one inside the w x h box) as shade digits '0'..'4', lit from the upper
 * left the way 16-bit sprite artists shaded a ball.
 */
function sphereRows(
  w: number,
  h: number,
  cx: number,
  cy: number,
  r: number,
): string[] {
  const rows: string[] = []
  for (let y = 0; y < h; y++) {
    let row = ''
    for (let x = 0; x < w; x++) {
      const nx = (x + 0.5 - cx) / r
      const ny = (y + 0.5 - cy) / r
      const d2 = nx * nx + ny * ny
      if (d2 > 1) {
        row += '.'
        continue
      }
      const light = -0.45 * nx - 0.55 * ny + 0.7 * Math.sqrt(1 - d2)
      row +=
        light > 0.9
          ? '4'
          : light > 0.62
            ? '3'
            : light > 0.3
              ? '2'
              : light > 0
                ? '1'
                : '0'
    }
    rows.push(row)
  }
  return rows
}

/**
 * Painted art (conductor kr-arcade t-192, CABINET-PAINTED-B.yaml): three garden skies and the
 * hail, bolt sprite, goose, launcher pot and seedling bed. Each draws where its code-drawn
 * version would, which stays as the fallback (headless, loading, or missing).
 */
const PAINTED = {
  hail: arcadeArt('rain-catcher', 'hail'),
  goose: arcadeArt('rain-catcher', 'goose'),
  launcher: arcadeArt('rain-catcher', 'launcher'),
  bed: arcadeArt('rain-catcher', 'bed'),
  bolt: arcadeArt('rain-catcher', 'sprite'),
} as const
const PAINTED_SKIES: Readonly<Record<string, string>> = {
  'Orchard Hills': arcadeArt('rain-catcher', 'sky-orchard'),
  'Terrace Paddies': arcadeArt('rain-catcher', 'sky-paddies'),
  'Desert Oasis': arcadeArt('rain-catcher', 'sky-oasis'),
}

/** Hailstones: an icy ball, with a frost glint that winks as it tumbles. */
const HAIL_BODY = sphereRows(9, 9, 4.5, 4.5, 4.6)
const HAIL_SPRITES = [
  pixelSprite(HAIL_BODY, rampPalette(ICE)),
  pixelSprite(
    HAIL_BODY.map((row, y) =>
      y === 4 ? row.slice(0, 4) + '4' + row.slice(5) : row,
    ),
    rampPalette(ICE),
  ),
] as const
const RAIN_DROP = pixelSprite(
  [
    '....3....',
    '...333...',
    '..33333..',
    '.3333333.',
    '.3333333.',
    '333333333',
    '333333333',
    '.3333333.',
    '..33333..',
  ],
  { '3': RAMPS.water[3] },
)
const MOTH_SPRITE = pixelSprite(
  [
    '4...4...4',
    '44.444.44',
    '.4444444.',
    '..44444..',
    '...333...',
    '..3...3..',
  ],
  { '4': RAMPS.purple[4], '3': RAMPS.gold[3] },
)
const SLEET_SPRITE = pixelSprite(
  [
    '..444....',
    '.43334...',
    '4333334..',
    '.43334...',
    '..444....',
    '....44...',
    '.....44..',
  ],
  { '4': RAMPS.sky[4], '3': RAMPS.steel[3] },
)

/** A zippy lightning sprite, flickering between two charges. */
const BOLT_ROWS = [
  '...hhY.',
  '..hYYy.',
  '.hYxYx.',
  'hYYYYYy',
  '..YYYy.',
  '..hYy..',
  '.hYy...',
  '.Yy....',
  'y......',
]
const BOLT_SPRITES = [
  pixelSprite(BOLT_ROWS, {
    h: RAMPS.gold[4],
    Y: RAMPS.gold[3],
    y: RAMPS.gold[2],
    x: INK,
  }),
  pixelSprite(BOLT_ROWS, {
    h: '#ffffff',
    Y: RAMPS.gold[3],
    y: RAMPS.rust[3],
    x: INK,
  }),
] as const

/** The grumpy thunder-goose, facing right: wings up, wings down. */
const GOOSE_PALETTE = {
  W: RAMPS.cream[3],
  w: RAMPS.cream[2],
  g: RAMPS.steel[3],
  G: RAMPS.steel[2],
  d: RAMPS.steel[1],
  n: '#2a3048',
  N: RAMPS.steel[1],
  e: '#ffffff',
  x: INK,
  o: RAMPS.rust[3],
  O: RAMPS.rust[2],
  f: RAMPS.rust[2],
}
const GOOSE_SPRITES = [
  pixelSprite(
    [
      '.....WW...........',
      '....WWwg......nn..',
      '....Wwwg.....nxxn.',
      '.....wgG.....nNeNo',
      '..wWWWwwwwwwwnNNoO',
      'wWWWWWWWWWWwwwn...',
      '.gwwwwwwwwwwwwg...',
      '..ggGGGGGGGGGg....',
      '....GGdddddG......',
      '.....f...f........',
    ],
    GOOSE_PALETTE,
  ),
  pixelSprite(
    [
      '..................',
      '..............nn..',
      '.............nxxn.',
      '.............nNeNo',
      '..wWWWwwwwwwwnNNoO',
      'wWWWWgGGWWWwwwn...',
      '.gwwwgGGdwwwwwg...',
      '..ggGGgGdGGGGg....',
      '....GGGddddG......',
      '.....fGd.f........',
    ],
    GOOSE_PALETTE,
  ),
] as const

/** The three seedlings of a bed, composited into one sprite, the top rows nudged to sway. */
function bedRows(
  seedlings: readonly (readonly string[])[],
  shifts: readonly number[],
): string[] {
  const h = Math.max(...seedlings.map((s) => s.length))
  const grid = Array.from({ length: h }, () => new Array<string>(21).fill('.'))
  seedlings.forEach((rows, i) => {
    const pad = h - rows.length
    rows.forEach((row, r) => {
      const shift = r < 3 ? shifts[i]! : 0
      for (let c = 0; c < row.length; c++) {
        const ch = row[c]!
        if (ch !== '.') grid[r + pad]![i * 7 + 1 + c + shift] = ch
      }
    })
  })
  return grid.map((row) => row.join(''))
}

const SPROUT = ['HL.Ll', 'LlsLd', '.dsd.', '..s..', '..S..', '..S..']
const BUD_SPROUT = [
  '..P..',
  'HLpLl',
  'LlsLd',
  '.dsd.',
  '..s..',
  '..S..',
  '..S..',
]
const SPROUT_PALETTE = {
  H: RAMPS.leaf[4],
  L: RAMPS.leaf[3],
  l: RAMPS.leaf[2],
  d: RAMPS.leaf[1],
  s: RAMPS.leaf[2],
  S: RAMPS.leaf[1],
  P: RAMPS.pink[3],
  p: RAMPS.pink[2],
}
/** BED_SPRITES[sway frame]: a growing bed's seedlings. */
const BED_SPRITES = [
  pixelSprite(bedRows([SPROUT, BUD_SPROUT, SPROUT], [0, 1, 0]), SPROUT_PALETTE),
  pixelSprite(bedRows([SPROUT, BUD_SPROUT, SPROUT], [1, 0, 1]), SPROUT_PALETTE),
] as const
const WILTING = ['.....', '.sss.', 'Yy..s', 'yY..s', '.d..S', '....S']
const DROOP_SPRITE = pixelSprite(
  bedRows([WILTING, WILTING, WILTING], [0, 0, 0]),
  {
    Y: DROOP[3],
    y: DROOP[2],
    s: DROOP[2],
    S: DROOP[1],
    d: DROOP[1],
  },
)
const WILTED_SPRITE = pixelSprite(
  ['.gGGg...gGGg...gGg.', 'dddgg..ddggd..ddgd.'],
  { g: RAMPS.steel[2], G: RAMPS.steel[3], d: RAMPS.steel[1] },
)

/** A sprout launcher: a smiling terracotta pot under a leafy dome (the barrel is drawn apart). */
const LAUNCHER_ROWS = [
  ...sphereRows(18, 6, 9, 6.5, 6),
  'eddddddddddddddddc',
  'cccccccccccccccccb',
  '.dccccccccccccccb.',
  '.dcccckcccckccccb.',
  '..dccpckcckcpccb..',
  '..dccccckkcccccb..',
  '...bbbbbbbbbbbb...',
]
const LAUNCHER_SPRITE = pixelSprite(LAUNCHER_ROWS, {
  ...rampPalette(RAMPS.leaf),
  b: RAMPS.rust[1],
  c: RAMPS.rust[2],
  d: RAMPS.rust[3],
  e: RAMPS.rust[4],
  k: INK,
  p: RAMPS.pink[3],
})
const SOAKED_SPRITE = pixelSprite(LAUNCHER_ROWS, {
  ...rampPalette(RAMPS.steel),
  b: RAMPS.water[0],
  c: RAMPS.water[1],
  d: RAMPS.water[2],
  e: RAMPS.water[3],
  k: INK,
  p: RAMPS.water[3],
})

const FAR_HILLS = ridge(17, W, 26, 4)
const NEAR_HILLS = ridge(43, W, 12, 4)
const STARS = starField(97, 40, W, 140)
const DRIZZLE = (() => {
  const rand = backdropRng(83)
  return Array.from({ length: 44 }, () => ({
    x: rand() * W,
    y: rand() * GROUND,
    speed: 1.4 + rand() * 1.2,
    len: 2 + Math.floor(rand() * 3),
  }))
})()
/** Where the storm's lightning lights the cloud deck from inside, in turn. */
const FLASHES = (() => {
  const rand = backdropRng(71)
  return Array.from({ length: 7 }, () => 30 + rand() * (W - 60))
})()
const FLASH_EVERY = 260

/** Clouds for one wrapping strip of the storm deck. */
function deckClouds(
  seed: number,
  count: number,
  y: number,
  size: number,
): { x: number; y: number; size: number }[] {
  const rand = backdropRng(seed)
  return Array.from({ length: count }, (_, i) => ({
    x: (W / count) * i + rand() * 14,
    y: y + rand() * 5,
    size: size + rand() * 3,
  }))
}
const DECKS = [
  {
    key: 'rain-catcher-deck-far',
    h: 38,
    speed: 0.05,
    ramp: STORM_FAR,
    top: 8,
    clouds: deckClouds(61, 8, 10, 10),
  },
  {
    key: 'rain-catcher-deck-near',
    h: 42,
    speed: 0.13,
    ramp: STORM,
    top: 0,
    clouds: deckClouds(67, 9, 19, 7.5),
  },
] as const

/** A canvas painted once (null headless, where the caller paints straight onto the screen). */
function bakeCanvas(
  w: number,
  h: number,
  paint: (k: CanvasRenderingContext2D) => void,
): HTMLCanvasElement | null {
  if (typeof document === 'undefined') return null
  const canvas = document.createElement('canvas')
  canvas.width = w
  canvas.height = h
  const k = canvas.getContext('2d')
  if (!k) return null
  paint(k)
  return canvas
}

const strips = new Map<string, HTMLCanvasElement | null>()

/** A screen-wide strip baked once, then scrolled sideways and wrapped (a parallax layer). */
function scrollStrip(
  g: CanvasRenderingContext2D,
  key: string,
  h: number,
  offset: number,
  paint: (k: CanvasRenderingContext2D) => void,
) {
  let canvas = strips.get(key)
  if (canvas === undefined) {
    canvas = bakeCanvas(W, h, paint)
    strips.set(key, canvas)
  }
  const x = -Math.round(((offset % W) + W) % W)
  g.save()
  g.imageSmoothingEnabled = false
  for (const dx of [x, x + W]) {
    if (canvas) {
      g.drawImage(canvas, dx, 0)
    } else {
      g.save()
      g.translate(dx, 0)
      paint(g)
      g.restore()
    }
  }
  g.restore()
}

class RainCatcher implements ArcadeGameInstance {
  score = 0
  level = 1
  over = false

  private rng: () => number
  private sound: ArcadeGameOptions['sound']
  private demo: boolean
  private hiScore: number
  private checkpoint: RainCheckpoint | null
  private selection: RainChoice | null = null
  private mode: RainMode = 'tour'
  private medalBoard = false
  private medals = Array<number>(6).fill(0)
  private day = forecastDate()
  private dailyDate = ''
  private dailyBest = 0
  private gardenDamaged = false
  private gardenMaxChain = 0
  private seats = 1
  private partner = { x: 246, y: 110, held: 0 }
  private activeSeat = 0
  private originalRng: () => number
  private golden = 0
  private season: 1 | 2 = 1
  private unlocked = false
  private tourEnding: TourEnding | null = null
  private rainbowProgress = 0
  private colours = LAUNCHERS.map(() => 0)
  private interactive: boolean
  private seeds = 0
  private gardenSeeds = 0
  private upgrades = new Set<GardenUpgrade>()
  private harvest: Harvest | null = null
  private greenhouseCursor = 0
  private sunflowerReadyAt = 0
  private netBed = -1

  private tick = 0
  private sightX = W / 2
  private sightY = 110
  private held = 0
  /** Each bed's health: BED_HEALTH growing, 1 drooping, 0 wilted. */
  private beds: number[] = BEDS.map(() => BED_HEALTH)
  private barrelSites: readonly number[] = BARRELS
  private filledBarrels = new Set<number>()
  private rainIndex = 0
  private barrels = BARRELS.map(() => 0)
  private chain = 0
  private forecast: RainWave = rainWaveForLevel(1)
  private spirit: Spirit | null = null
  private ammo: number[] = LAUNCHERS.map(() => AMMO)
  private soaked: boolean[] = LAUNCHERS.map(() => false)
  private iced: boolean[] = LAUNCHERS.map(() => false)
  private landedRain = 0
  private missedHail = 0
  private caughtKites = 0
  private caughtFestival = 0
  private launcherSoaked = false
  private cleanLauncherWaves = 0
  private hail: Hail[] = []
  private shots: Shot[] = []
  private blooms: Bloom[] = []
  private geese: Goose[] = []
  private toRelease = 0
  private geeseLeft = 0
  private spritesLeft = 0
  private volleyTimer = 0
  private ready = WAVE_READY_TICKS
  private clear = 0
  private ending = 0
  private nextBonusBed = BONUS_BED_EVERY
  private bonusBeds = 0
  private particles: Particle[] = []
  private floaters: Floater[] = []
  private banner: { text: string; sub?: string; ticks: number } | null = null
  // Cosmetic sparkles roll their own dice, so the game's seeded rng is untouched.
  private fx = new Sparkles()
  private fxRng = backdropRng(37)

  get music(): MusicLoop | null {
    if (this.over) return null
    if (this.spirit) return SPIRIT_MUSIC
    return this.forecast.garden === 'Terrace Paddies'
      ? TERRACE_MUSIC
      : RAIN_CATCHER_MUSIC
  }

  constructor(options: ArcadeGameOptions) {
    this.rng = options.rng
    this.originalRng = options.rng
    this.seats = options.players === 2 ? 2 : 1
    this.sound = options.sound
    this.demo = options.demo
    this.hiScore = options.hiScore
    this.interactive = !!options.selectScreen && !this.demo
    this.checkpoint = this.demo ? null : readCheckpoint(options.resume)
    if (!this.demo) {
      const records = readRainRecords(options.resume)
      this.medals = records.medals
      this.dailyDate = records.dailyDate
      this.dailyBest = records.dailyBest
    }
    if (this.interactive) this.selection = this.checkpoint ? 'continue' : 'new'
    else if (this.checkpoint) this.resumeGarden(this.checkpoint)
    else this.startWave(1)
  }

  get save() {
    if (this.demo) return undefined
    const records = {
      ...(this.medals.some(Boolean) ? { medals: [...this.medals] } : {}),
      ...(this.dailyDate
        ? { dailyDate: this.dailyDate, dailyBest: this.dailyBest }
        : {}),
    }
    if (this.checkpoint) return { ...this.checkpoint, ...records }
    return Object.keys(records).length ? { v: 2, ...records } : null
  }

  get scoreBoard(): string | null {
    return this.mode === 'classic' && this.seats === 1 ? 'rain-catcher' : null
  }

  setPlayers(count: number) {
    this.seats = count === 2 && this.mode !== 'daily' ? 2 : 1
  }

  private withPartner(fn: () => void) {
    const first = { x: this.sightX, y: this.sightY, held: this.held }
    this.sightX = this.partner.x
    this.sightY = this.partner.y
    this.held = this.partner.held
    this.activeSeat = 1
    try {
      fn()
    } finally {
      this.partner = { x: this.sightX, y: this.sightY, held: this.held }
      this.sightX = first.x
      this.sightY = first.y
      this.held = first.held
      this.activeSeat = 0
    }
  }

  get menuOpen() {
    return (
      this.selection !== null ||
      this.medalBoard ||
      this.tourEnding !== null ||
      (this.harvest !== null && this.clear === 0)
    )
  }

  private resumeGarden(checkpoint: RainCheckpoint) {
    this.score = checkpoint.score
    this.golden = checkpoint.golden ?? 0
    this.season = checkpoint.season ?? 1
    this.unlocked = checkpoint.unlocked === true || !!checkpoint.ending
    this.beds = [...checkpoint.beds]
    this.bonusBeds = checkpoint.bonusBeds
    this.seeds = checkpoint.greenhouse?.seeds ?? 0
    this.upgrades = new Set(checkpoint.greenhouse?.upgrades)
    const harvest = checkpoint.greenhouse?.harvest
    this.harvest = this.interactive && harvest ? { ...harvest } : null
    this.nextBonusBed =
      (Math.floor(this.score / BONUS_BED_EVERY) + 1) * BONUS_BED_EVERY
    if (checkpoint.ending) {
      this.startWave(checkpoint.ending === 'true' ? SECRET_WAVE : 30)
      this.tourEnding = checkpoint.ending
      return
    }
    // Old endless saves could pass wave 30 before the tour had an ending.
    const wave =
      checkpoint.wave >= SECRET_WAVE && this.golden !== ALL_CANS
        ? 1 + ((checkpoint.wave - 1) % 30)
        : checkpoint.wave
    this.startWave(this.harvest ? Math.max(1, wave - 1) : wave)
  }

  private choices(): RainChoice[] {
    return [
      ...(this.checkpoint ? ['continue' as const] : []),
      'new',
      'classic',
      'daily',
      'medals',
    ]
  }

  private updateSelection(input: InputFrame) {
    const choices = this.choices()
    if (input.pressed.up || input.pressed.down) {
      const index = choices.indexOf(this.selection!)
      this.selection =
        choices[
          (index + (input.pressed.up ? -1 : 1) + choices.length) %
            choices.length
        ]!
      return
    }
    if (!input.pressed.a && !input.pressed.start) return
    const choice = this.selection
    if (choice === 'medals') {
      this.medalBoard = true
      return
    }
    if (choice === 'daily' && this.dailyDate === this.day) {
      this.sound.play('warn')
      return
    }
    this.selection = null
    if (choice === 'continue' && this.checkpoint) {
      this.resumeGarden(this.checkpoint)
      return
    }
    this.mode = choice === 'classic' || choice === 'daily' ? choice : 'tour'
    this.rng =
      this.mode === 'daily' ? dailyForecast(this.day) : this.originalRng
    if (this.mode === 'daily') {
      this.dailyDate = this.day
      this.seats = 1
    }
    if (this.mode === 'tour') this.checkpoint = null
    this.beds = BEDS.map(() => BED_HEALTH)
    this.score = 0
    this.golden = 0
    this.season = 1
    this.upgrades.clear()
    this.seeds = 0
    this.bonusBeds = 0
    this.nextBonusBed = BONUS_BED_EVERY
    this.startWave(1)
  }

  private saveGarden(wave: number) {
    this.checkpoint = {
      v: 1,
      wave,
      score: this.score,
      beds: [...this.beds],
      bonusBeds: this.bonusBeds,
      ...(this.golden ? { golden: this.golden } : {}),
      ...(this.season === 2 ? { season: 2 as const } : {}),
      ...(this.unlocked ? { unlocked: true as const } : {}),
      ...(this.tourEnding ? { ending: this.tourEnding } : {}),
      greenhouse: {
        seeds: this.seeds,
        upgrades: [...this.upgrades],
        ...(this.harvest ? { harvest: { ...this.harvest } } : {}),
      },
    }
  }

  private finishTour(ending: TourEnding) {
    this.tourEnding = ending
    this.unlocked = true
    this.harvest = null
    this.clear = 0
    this.banner = null
    this.addScore(ending === 'true' ? 20000 : 10000, W / 2, 120)
    if (!this.demo) this.saveGarden(ending === 'true' ? 32 : SECRET_WAVE)
    this.sound.play('extra')
  }

  private advanceTour() {
    if (this.mode === 'daily' && this.level >= DAILY_WAVES) {
      this.dailyBest = Math.max(this.dailyBest, this.score)
      this.over = true
      return
    }
    if (this.mode === 'classic' || this.mode === 'daily') {
      this.startWave(this.level + 1)
      return
    }
    if (this.level === SECRET_WAVE) {
      this.finishTour('true')
    } else if (this.level === 30 && this.golden !== ALL_CANS) {
      this.finishTour('normal')
    } else {
      this.startWave(this.level + 1)
    }
  }

  private updateCredits(input: InputFrame) {
    if (
      input.pressed.b ||
      (this.season === 2 && (input.pressed.a || input.pressed.start))
    ) {
      this.over = true
      return
    }
    if (!input.pressed.a && !input.pressed.start) return
    this.season = 2
    this.golden = 0
    this.tourEnding = null
    this.beds = BEDS.map(() => MAX_BED_STAGE)
    this.harvest = null
    this.gardenSeeds = 0
    this.startWave(1)
    if (!this.demo) this.saveGarden(1)
  }

  private updateHarvest(input: InputFrame, harvest: Harvest) {
    const next = this.level + 1
    const last = GREENHOUSE_UPGRADES.length
    if (harvest.screen === 'harvest') {
      if (input.pressed.a || input.pressed.start) {
        this.harvest = null
        this.saveGarden(next)
        this.startWave(next)
      }
      return
    }
    if (input.pressed.up)
      this.greenhouseCursor = (this.greenhouseCursor + last) % (last + 1)
    else if (input.pressed.down)
      this.greenhouseCursor = (this.greenhouseCursor + 1) % (last + 1)
    else if (
      input.pressed.b ||
      input.pressed.start ||
      (input.pressed.a && this.greenhouseCursor === last)
    ) {
      harvest.screen = 'harvest'
      this.saveGarden(next)
    } else if (input.pressed.a) {
      const upgrade = GREENHOUSE_UPGRADES[this.greenhouseCursor]!
      if (this.upgrades.has(upgrade.id) || this.seeds < upgrade.cost) {
        this.sound.play('blip')
        return
      }
      this.seeds -= upgrade.cost
      this.upgrades.add(upgrade.id)
      this.saveGarden(next)
      this.sound.play('pickup')
    }
  }

  private get baseAmmo(): number {
    return AMMO + (this.upgrades.has('pockets') ? 3 : 0)
  }

  private get bloomSize(): number {
    return BLOOM_RADIUS * (this.upgrades.has('wide') ? 1.25 : 1)
  }

  /** Beds still growing (the cabinet shows these as lives). */
  get lives(): number {
    return this.beds.filter((b) => b > 0).length
  }

  private get multiplier(): number {
    return Math.min(6, 1 + Math.floor((this.level - 1) / 2))
  }

  // --- waves -------------------------------------------------------------------

  private startWave(wave: number) {
    this.level = wave
    this.forecast =
      this.mode === 'classic'
        ? classicStormWave(wave)
        : wave === SECRET_WAVE
          ? rainbowGardenWave()
          : rainWaveForLevel(wave)
    if (this.season === 2)
      this.forecast = {
        ...this.forecast,
        hailCount: this.forecast.hailCount + 5,
        wind: -this.forecast.wind,
      }
    this.rainbowProgress = 0
    this.colours = LAUNCHERS.map(() => 0)
    this.chain = 0
    this.landedRain = 0
    this.missedHail = 0
    this.caughtKites = 0
    this.caughtFestival = 0
    this.launcherSoaked = false
    if (this.forecast.localWave === 1) {
      this.cleanLauncherWaves = 0
      this.gardenDamaged = false
      this.gardenMaxChain = 0
    }
    this.barrelSites =
      this.forecast.garden === 'Terrace Paddies' ? [70, 140, 250] : BARRELS
    this.filledBarrels.clear()
    this.rainIndex = 0
    this.barrels = this.barrelSites.map(() => 0)
    this.ammo = LAUNCHERS.map((x) => {
      const fruit = BEDS.some(
        (bed, index) =>
          Math.abs(x - bed) < 75 && this.beds[index] === MAX_BED_STAGE,
      )
      return this.baseAmmo + (fruit && this.mode !== 'classic' ? 1 : 0)
    })
    this.netBed = this.upgrades.has('net')
      ? this.beds.indexOf(Math.min(...this.beds.filter((stage) => stage > 0)))
      : -1
    this.soaked = LAUNCHERS.map(() => false)
    this.iced = LAUNCHERS.map(() => false)
    this.hail = []
    this.shots = []
    this.blooms = []
    this.geese = []
    this.toRelease = this.forecast.hailCount
    this.geeseLeft = Math.round(levelCurve(wave, RAIN_CURVES.geese))
    this.spritesLeft = Math.max(
      0,
      Math.round(levelCurve(wave, RAIN_CURVES.sprites)),
    )
    this.volleyTimer = 30
    const kind =
      wave === SECRET_WAVE || this.mode === 'classic'
        ? null
        : spiritForWave(wave)
    this.spirit = kind ? newSpirit(kind) : null
    if (this.spirit) {
      this.toRelease = 0
      this.geeseLeft = 0
      this.spritesLeft = 0
    }
    this.ready = WAVE_READY_TICKS
    this.banner = {
      text: this.forecast.localWave === 3 ? this.forecast.name : `WAVE ${wave}`,
      sub:
        this.forecast.name === 'FIRST BLOOM'
          ? 'GROW SIX BEDS TO BUD'
          : this.forecast.name === 'FILL THE PADDIES'
            ? 'FILL EACH OF THREE BARRELS'
            : this.forecast.name === 'EVERY DROP'
              ? '30 RAINDROPS • CATCH ALL HAIL'
              : this.forecast.name === 'TEA HARVEST'
                ? 'THREE WAVES • NO SOAKED LAUNCHERS'
                : this.forecast.name === 'KITE FESTIVAL'
                  ? '20 STORM KITES • SPARE FESTIVAL KITES'
                  : this.multiplier > 1
                    ? `${this.multiplier}X POINTS • LET RAIN FALL`
                    : 'CATCH HAIL • LET RAIN FALL',
      ticks: WAVE_READY_TICKS,
    }
    if (this.spirit) this.announceSpirit()
  }

  private announceSpirit() {
    const spirit = this.spirit!
    const def = SPIRITS[spirit.kind]
    this.banner = {
      text: def.name + ' ' + spirit.phase + '/3',
      sub: def.hints[spirit.phase - 1],
      ticks: 120,
    }
    this.sound.play('warn')
  }

  private get wind() {
    const spirit = this.spirit
    if (spirit?.kind === 'nimbus' && spirit.phase === 2)
      return Math.floor(spirit.ticks / 120) % 2 === 0 ? 0.25 : -0.25
    if (spirit?.kind === 'dust-bunny' && spirit.phase === 3)
      return Math.floor(spirit.ticks / 100) % 2 === 0 ? 0.55 : -0.55
    return this.forecast.wind
  }

  /** Something on the ground for a hailstone to aim at: a growing bed or a launcher. */
  private pickTarget(): { x: number; y: number } {
    const targets: number[] = []
    BEDS.forEach((x, i) => {
      if (this.beds[i]! > 0) targets.push(x)
    })
    LAUNCHERS.forEach((x, i) => {
      if (!this.soaked[i]) targets.push(x)
    })
    if (!targets.length) targets.push(...BEDS)
    const x = targets[Math.floor(this.rng() * targets.length)]!
    return { x: x + (this.rng() - 0.5) * 6, y: GROUND - 4 }
  }

  /** A hailstone (or lightning sprite) falling from (x0, y0) at something on the ground. */
  private terraceHeight(x: number) {
    if (this.forecast.garden !== 'Terrace Paddies') return 0
    const index = BEDS.findIndex((bed) => Math.abs(x - bed) < 14)
    return index < 0 ? 0 : (1 + Math.floor(index / 2)) * 5
  }

  private rainTarget() {
    if (
      this.forecast.name === 'FIRST BLOOM' ||
      this.forecast.name === 'EVERY DROP' ||
      this.spirit?.kind === 'nimbus'
    )
      return BEDS[this.rainIndex++ % BEDS.length]!
    if (this.forecast.name === 'FILL THE PADDIES')
      return this.barrelSites[this.rainIndex++ % this.barrelSites.length]!
    return BEDS[Math.floor(this.rng() * BEDS.length)]!
  }

  private makeHail(
    x0: number,
    y0: number,
    sprite = false,
    kind: RainWeather = 'hail',
  ): Hail {
    const t =
      kind === 'rain'
        ? { x: this.rainTarget(), y: GROUND - 4 }
        : this.pickTarget()
    t.y -= this.terraceHeight(t.x)
    const speed =
      levelCurve(this.level, RAIN_CURVES.speed) *
      (sprite ? 1.25 : 1) *
      weatherSpeed(kind) *
      (this.season === 2 ? 1.12 : 1)
    const dx = t.x - x0
    const dy = t.y - y0
    const d = Math.hypot(dx, dy) || 1
    return {
      x0,
      y0,
      x: x0,
      y: y0,
      tx: t.x,
      ty: t.y,
      vx: (dx / d) * speed,
      vy: (dy / d) * speed,
      sprite,
      split: false,
      kind,
      hits: kind === 'snowball' ? 2 : 1,
      skidTicks: 0,
      hitCooldown: 0,
      age: 0,
    }
  }

  private launchHail(
    x0: number,
    y0: number,
    sprite = false,
    kind: RainWeather = 'hail',
  ) {
    this.hail.push(this.makeHail(x0, y0, sprite, kind))
  }

  private release() {
    const cap = Math.round(levelCurve(this.level, RAIN_CURVES.inFlight))
    if (--this.volleyTimer > 0) return
    this.volleyTimer = Math.round(
      levelCurve(this.level, RAIN_CURVES.volleyEvery),
    )
    let volley = 1 + Math.floor(this.rng() * 3)
    while (volley-- > 0 && this.toRelease > 0 && this.hail.length < cap) {
      const sequence = this.forecast.hailCount - this.toRelease
      const kind = weatherForVolley(this.forecast, sequence)
      this.toRelease--
      const x = 8 + this.rng() * (W - 16)
      if (kind === 'sea-spray')
        this.launchHail(sequence % 2 ? W - 8 : 8, 150, false, kind)
      else this.launchHail(x, SKY_TOP + 2, false, kind)
      if (kind === 'moth') {
        for (let i = 0; i < 7; i++) {
          const child = this.makeHail(
            Math.max(8, Math.min(W - 8, x + ((i % 4) - 1.5) * 7)),
            SKY_TOP + 2 + Math.floor(i / 4) * 6,
            false,
            'moth',
          )
          this.hail.push(child)
        }
      }
    }
    if (this.spritesLeft > 0 && this.rng() < 0.35) {
      this.spritesLeft--
      this.launchHail(8 + this.rng() * (W - 16), SKY_TOP + 2, true)
    }
    if (this.geeseLeft > 0 && !this.geese.length && this.rng() < 0.3) {
      this.geeseLeft--
      const fromLeft = this.rng() < 0.5
      this.geese.push({
        x: fromLeft ? -12 : W + 12,
        y: 48 + this.rng() * 40,
        vx: (fromLeft ? 1 : -1) * (0.45 + this.level * 0.04),
        dropTimer: 60,
      })
      this.sound.play('warn')
    }
  }

  // --- update ------------------------------------------------------------------

  update(input: InputFrame, players?: InputFrame[]) {
    this.tick++
    this.updateEffects()
    if (this.banner && --this.banner.ticks <= 0) this.banner = null
    if (this.over) return
    if (this.medalBoard) {
      if (input.pressed.a || input.pressed.b || input.pressed.start)
        this.medalBoard = false
      return
    }
    if (this.selection) {
      this.updateSelection(input)
      return
    }
    if (this.tourEnding) {
      if (this.demo) {
        this.over = true
        return
      }
      this.updateCredits(input)
      return
    }
    if (this.harvest && this.clear === 0) {
      this.updateHarvest(input, this.harvest)
      return
    }
    if (this.ending > 0) {
      if (--this.ending === 0) {
        if (this.mode === 'daily')
          this.dailyBest = Math.max(this.dailyBest, this.score)
        this.over = true
      }
      return
    }
    const controls = this.demo ? this.demoInput() : (players?.[0] ?? input)
    const second = !this.demo && this.seats === 2 ? players?.[1] : undefined
    this.moveSight(controls)
    if (second) this.withPartner(() => this.moveSight(second))
    if (this.clear > 0) {
      if (--this.clear === 0 && !this.harvest) this.advanceTour()
      return
    }
    if (this.ready > 0) {
      this.ready--
      return
    }
    if (controls.pressed.a || controls.pressed.b) this.fire()
    if (second && (second.pressed.a || second.pressed.b))
      this.withPartner(() => this.fire())
    if (this.spirit) this.updateSpirit()
    else this.release()
    this.updateGeese()
    this.updateShots()
    this.updateBlooms()
    this.updateHail()
    if (!this.beds.some((b) => b > 0)) {
      this.ending = END_TICKS
      this.banner = {
        text: 'THE GARDEN IS SOAKED',
        sub: 'GAME OVER',
        ticks: 9999,
      }
      this.sound.play('die')
      return
    }
    const quiet =
      !this.toRelease &&
      !this.hail.length &&
      !this.geese.length &&
      !this.geeseLeft &&
      !this.spritesLeft &&
      !this.shots.length &&
      !this.blooms.length
    if (quiet && !this.spirit) this.waveClear()
  }

  private updateSpirit() {
    const spirit = this.spirit!
    const def = SPIRITS[spirit.kind]
    spirit.ticks++
    if (spirit.lightning) {
      const bolt = spirit.lightning
      if (--bolt.ticks <= 0) {
        const x = LAUNCHERS[bolt.launcher]!
        const protectedLauncher = this.blooms.some(
          (b) =>
            Math.hypot(b.x - x, b.y - SIGHT_MAX_Y) <= this.bloomRadius(b) + 4,
        )
        if (protectedLauncher) {
          this.addScore(250 * this.multiplier, x, SIGHT_MAX_Y - 14)
          this.floaters.push({
            x,
            y: SIGHT_MAX_Y - 20,
            text: 'GROUNDED!',
            life: 60,
          })
        } else if (spirit.kind === 'frost-owl') {
          this.iced[bolt.launcher] = true
        } else {
          this.soaked[bolt.launcher] = true
          this.launcherSoaked = true
          this.ammo[bolt.launcher] = 0
        }
        this.fx.burst(x, SIGHT_MAX_Y, this.fxRng, {
          count: 18,
          colours: RAMPS.gold,
        })
        this.sound.play(protectedLauncher ? 'extra' : 'boom')
        spirit.lightning = null
      }
    }
    if (spirit.volley >= def.volleys[spirit.phase - 1]!) {
      if (this.hail.length || spirit.lightning) return
      if (
        spirit.kind === 'great-storm' &&
        spirit.phase === 3 &&
        this.rainbowProgress < 6
      ) {
        // A player who spent every umbrella on the comets still has a way
        // to complete the colour puzzle, but must aim and fire each colour.
        if (
          this.ammo.every((a, i) => a === 0 || this.soaked[i] || this.iced[i])
        ) {
          this.soaked[1] = false
          this.iced[1] = false
          this.ammo[1] = 6
          this.sound.play('pickup')
        }
        return
      }
      if (nextSpiritPhase(spirit)) {
        this.spirit = null
        if (spirit.kind === 'great-storm') this.golden |= 32
        const waterBonus = spirit.kind === 'nimbus' ? spirit.watered * 100 : 0
        this.addScore(2000 * this.multiplier + waterBonus, W / 2, 100)
        this.banner = {
          text: def.name + ' CHEERS!',
          sub: 'THE GARDEN IS SAFE',
          ticks: 100,
        }
        this.sound.play('extra')
      } else {
        // Refill a modest reserve between phases, including a soaked launcher.
        // No player can become stuck with a live Spirit and no way to defend.
        for (let i = 0; i < LAUNCHERS.length; i++) {
          this.soaked[i] = false
          this.iced[i] = false
          this.ammo[i] = Math.max(this.ammo[i]!, 4)
        }
        if (spirit.kind === 'great-storm' && spirit.phase === 3) {
          this.colours = LAUNCHERS.map(() => 0)
          this.ammo[1] = Math.max(this.ammo[1]!, 6)
        }
        this.announceSpirit()
      }
      return
    }
    if (--spirit.cooldown > 0 || spirit.lightning) return
    const volley = spirit.volley++
    spirit.cooldown = def.intervals[spirit.phase - 1]!
    if (spirit.kind === 'nimbus') {
      if (spirit.phase === 3) {
        for (let i = 0; i < 4; i++)
          this.launchHail(62 + i * 65, 48, false, 'rain')
      } else {
        for (let i = 0; i < 4; i++) {
          const pattern = volley % 3
          const x =
            pattern === 2 ? 160 + Math.cos((i * Math.PI) / 2) * 45 : 64 + i * 64
          const y =
            pattern === 0
              ? 50
              : pattern === 1
                ? 42 + Math.abs(1.5 - i) * 12
                : 50 + Math.sin((i * Math.PI) / 2) * 18
          this.launchHail(x, y)
        }
        if (spirit.phase === 2) this.sound.play('warn')
      }
    } else if (spirit.kind === 'drummer') {
      if (spirit.phase === 1) {
        spirit.lightning = { launcher: volley % LAUNCHERS.length, ticks: 80 }
        this.sound.play('warn')
      } else if (spirit.phase === 2) {
        for (const x of [76, 244]) this.launchHail(x, 48, false, 'snowball')
        this.sound.play('boom')
      } else {
        for (const x of [82, 160, 238]) this.launchHail(x, 52)
        this.sound.play('boom')
      }
    } else if (spirit.kind === 'frost-owl' && spirit.phase === 2) {
      spirit.lightning = { launcher: volley % LAUNCHERS.length, ticks: 70 }
      this.sound.play('warn')
    } else {
      for (const attack of lateSpiritVolley(spirit.kind, spirit.phase, volley))
        this.launchHail(attack.x, attack.y, false, attack.kind)
      this.sound.play('warn')
    }
  }

  private moveSight(input: InputFrame) {
    const dx = (input.held.right ? 1 : 0) - (input.held.left ? 1 : 0)
    const dy = (input.held.down ? 1 : 0) - (input.held.up ? 1 : 0)
    if (!dx && !dy) {
      this.held = 0
      return
    }
    // Held longer, the sight glides faster.
    this.held++
    const speed = Math.min(4.5, 1.6 + this.held * 0.09)
    const len = Math.hypot(dx, dy)
    this.sightX = Math.max(6, Math.min(W - 6, this.sightX + (dx / len) * speed))
    this.sightY = Math.max(
      SIGHT_MIN_Y,
      Math.min(SIGHT_MAX_Y, this.sightY + (dy / len) * speed),
    )
  }

  private fire() {
    const frozen = LAUNCHERS.findIndex(
      (x, i) =>
        this.iced[i] &&
        Math.abs(x - this.sightX) <= 18 &&
        this.sightY >= SIGHT_MAX_Y - 18,
    )
    if (frozen >= 0) {
      this.iced[frozen] = false
      this.sound.play('pickup')
      return
    }
    // The nearest launcher that still has an umbrella.
    let best = -1
    for (let i = 0; i < LAUNCHERS.length; i++) {
      if (this.soaked[i] || this.iced[i] || this.ammo[i]! <= 0) continue
      if (
        best < 0 ||
        Math.abs(LAUNCHERS[i]! - this.sightX) <
          Math.abs(LAUNCHERS[best]! - this.sightX)
      )
        best = i
    }
    if (best < 0) {
      this.sound.play('blip')
      return
    }
    this.ammo[best]!--
    const colour = this.colours[best]!
    this.colours[best] = (colour + 1) % RAINBOW_RAMPS.length
    const x = LAUNCHERS[best]!
    const y = GROUND - 10
    const dx = this.sightX - x
    const dy = this.sightY - y
    const d = Math.hypot(dx, dy) || 1
    const speed =
      (SHOT_SPEED + (best === 1 ? 1.5 : 0)) *
      (this.upgrades.has('quick') ? 1.25 : 1)
    this.shots.push({
      x,
      y,
      tx: this.sightX,
      ty: this.sightY,
      vx: (dx / d) * speed,
      vy: (dy / d) * speed,
      from: best,
      colour,
    })
    this.sound.play('shoot')
  }

  private updateShots() {
    for (const s of this.shots) {
      const late = this.forecast.garden in LATE_GARDEN_SKIES
      const ribbon =
        this.forecast.garden === 'Aurora Greenhouse' && s.y >= 65 && s.y <= 115
          ? Math.sin(s.y / 9) * 0.55
          : 0
      const bend = this.wind + ribbon
      s.x += s.vx + bend
      s.y += s.vy
      if (late) s.drift = (s.drift ?? 0) + bend
      if ((s.tx - s.x) * s.vx + (s.ty - s.y) * s.vy <= 0) {
        const x = late
          ? Math.max(6, Math.min(W - 6, s.tx + (s.drift ?? 0)))
          : s.tx
        this.blooms.push({ x, y: s.ty, t: 0, colour: s.colour })
        if (
          this.spirit?.kind === 'great-storm' &&
          this.spirit.phase === 3 &&
          Math.hypot(x - W / 2, s.ty - 85) < 42 &&
          s.colour === this.rainbowProgress
        ) {
          this.rainbowProgress++
          this.sound.play('extra')
          this.addScore(500 * this.multiplier, x, s.ty)
        }
        this.fx.burst(x, s.ty, this.fxRng, { count: 5, speed: 1.2 })
        s.vx = 0
        s.vy = 0
      }
    }
    this.shots = this.shots.filter((s) => s.vx !== 0 || s.vy !== 0)
  }

  private bloomRadius(b: Bloom): number {
    const size = b.petal ? this.bloomSize * 0.7 : this.bloomSize
    if (b.t < BLOOM_GROW) return (size * b.t) / BLOOM_GROW
    if (b.t < BLOOM_GROW + BLOOM_HOLD) return size
    return (size * (BLOOM_GROW + BLOOM_HOLD + BLOOM_FADE - b.t)) / BLOOM_FADE
  }

  private updateBlooms() {
    for (const b of this.blooms) {
      b.t++
      if (this.spirit?.kind === 'great-storm' && this.spirit.phase === 2) {
        b.x += (W / 2 - b.x) * 0.018
        b.y += (100 - b.y) * 0.018
      }
    }
    this.blooms = this.blooms.filter(
      (b) => b.t < BLOOM_GROW + BLOOM_HOLD + BLOOM_FADE,
    )
    for (const b of this.blooms) {
      const r = this.bloomRadius(b)
      for (const h of this.hail) {
        if (Math.hypot(h.x - b.x, h.y - b.y) > r) continue
        this.catchHail(h, b)
      }
      for (const goose of this.geese) {
        if (Math.hypot(goose.x - b.x, goose.y - b.y) > r + 6) continue
        goose.vx = 0
        this.addScore(GOOSE_POINTS * this.multiplier, goose.x, goose.y - 10)
        this.burst(goose.x, goose.y, 14, '#e5e7eb')
        this.fx.burst(goose.x, goose.y, this.fxRng, { count: 16, speed: 2.2 })
        this.sound.play('pop')
      }
      this.geese = this.geese.filter((goose) => goose.vx !== 0)
    }
    this.hail = this.hail.filter((h) => h.vy !== 0 || h.vx !== 0)
  }

  private catchHail(h: Hail, bloom: Bloom) {
    if (h.vx === 0 && h.vy === 0) return
    if (h.hitCooldown > 0 || h.lastHitBloom === bloom) return

    if (h.kind === 'festival-kite' || h.kind === 'rainbow-sprite') {
      h.vx = 0
      h.vy = 0
      if (h.kind === 'festival-kite') this.caughtFestival++
      else {
        const closest = LAUNCHERS.reduce(
          (best, x, i) =>
            Math.abs(x - h.x) < Math.abs(LAUNCHERS[best]! - h.x) ? i : best,
          0,
        )
        this.ammo[closest] = Math.min(
          this.baseAmmo + 3,
          this.ammo[closest]! + 5,
        )
        this.soaked[closest] = false
        this.iced[closest] = false
        this.sound.play('extra')
      }
      return
    }
    if (h.kind === 'rain') {
      h.vx = 0
      h.vy = 0
      const barrel = this.barrelSites.findIndex(
        (x) => Math.abs(x - bloom.x) < 18 && bloom.y > GROUND - 55,
      )
      if (barrel >= 0) {
        this.barrels[barrel]!++
        this.floaters.push({
          x: this.barrelSites[barrel]!,
          y: GROUND - 25,
          text: 'BARREL +1',
          life: 50,
        })
        if (
          this.barrels[barrel]! >=
          BARREL_CAPACITY - Number(this.upgrades.has('pump'))
        ) {
          this.barrels[barrel] = 0
          if (this.spirit?.kind === 'nimbus') this.spirit.watered++
          this.filledBarrels.add(barrel)
          const launcher =
            this.barrelSites.length === 3 ? barrel : barrel === 0 ? 0 : 2
          this.ammo[launcher] = Math.min(
            this.baseAmmo + 3,
            this.ammo[launcher]! + 5,
          )
          this.soaked[launcher] = false
          this.sound.play('extra')
        }
      }
      return
    }

    if (h.hits > 1) {
      h.hits--
      h.lastHitBloom = bloom
      h.hitCooldown = 18
      this.burst(h.x, h.y, 7, '#ffffff')
      this.sound.play('warn')
      return
    }

    h.vx = 0
    h.vy = 0
    if (h.kind === 'storm-kite') this.caughtKites++
    this.chain = bloom.petal ? Math.min(this.chain + 1, 12) : 1
    this.gardenMaxChain = Math.max(this.gardenMaxChain, this.chain)
    const points =
      (h.sprite ? SPRITE_POINTS : HAIL_POINTS) *
      this.multiplier *
      Math.min(6, this.chain) *
      (onThunderBeat(this.spirit) ? 2 : 1)
    this.addScore(points, h.x, h.y - 8)
    if (this.chain > 1) {
      this.floaters.push({
        x: h.x,
        y: h.y - 22,
        text: this.chain + ' PETAL CHAIN!',
        life: 45,
      })
    }
    if (this.mode !== 'classic')
      this.blooms.push({ x: h.x, y: h.y, t: 6, petal: true })
    this.burst(h.x, h.y, 6, h.sprite ? '#fde047' : '#e0f2fe')
    this.fx.burst(h.x, h.y, this.fxRng, {
      count: h.sprite ? 12 : 6,
      colours: h.sprite
        ? [RAMPS.gold[4], RAMPS.gold[3], '#ffffff']
        : [ICE[3], RAMPS.teal[3], RAMPS.gold[4]],
    })
    this.sound.play('pop')
  }

  private updateGeese() {
    for (const goose of this.geese) {
      goose.x += goose.vx
      if (--goose.dropTimer <= 0 && goose.x > 20 && goose.x < W - 20) {
        goose.dropTimer = 70 + Math.floor(this.rng() * 50)
        this.launchHail(goose.x, goose.y + 6)
      }
    }
    this.geese = this.geese.filter((goose) => goose.x > -20 && goose.x < W + 20)
  }

  private updateHail() {
    const splitChance = levelCurve(this.level, RAIN_CURVES.splitChance)
    const born: Hail[] = []
    for (const h of this.hail) {
      h.age++
      if (h.hitCooldown > 0) h.hitCooldown--
      if (h.skidTicks > 0) {
        h.x += h.vx
        const reachedBed = BEDS.some((x) => Math.abs(x - h.x) <= 3)
        if (--h.skidTicks === 0 || reachedBed) this.land(h)
        continue
      }
      if (h.sprite) this.swerve(h)
      const spiral = this.hail.reduce((sum, devil) => {
        if (
          devil === h ||
          devil.kind !== 'dust-devil' ||
          friendlyWeather(h.kind)
        )
          return sum
        return Math.hypot(h.x - devil.x, h.y - devil.y) < 28
          ? sum + Math.sin(devil.age / 8) * 0.3
          : sum
      }, 0)
      h.x +=
        h.vx +
        (h.kind === 'rain' ? 0 : this.wind) +
        weatherDrift(h.kind, h.age) +
        spiral
      if (this.forecast.garden in LATE_GARDEN_SKIES)
        h.x = Math.max(4, Math.min(W - 4, h.x))
      h.y += h.vy
      const dropEvery =
        h.kind === 'ice-crow' ? 90 : h.kind === 'storm-kite' ? 120 : 0
      if (dropEvery && h.age % dropEvery === 0 && h.y < 135)
        born.push(this.makeHail(h.x, h.y + 4))
      // Midway down, a stone may split in two (once).
      if (
        !h.split &&
        !h.sprite &&
        h.kind === 'hail' &&
        h.y > 70 &&
        h.y < 130 &&
        this.rng() < splitChance / 60
      ) {
        h.split = true
        const child = this.makeHail(h.x, h.y)
        child.split = true
        born.push(child)
      }
      if (h.y >= h.ty) {
        if (h.kind === 'sleet' && h.skidTicks === 0) {
          h.skidTicks = 25
          h.y = h.ty - 1
          const nearest = BEDS.reduce((left, right) =>
            Math.abs(left - h.x) < Math.abs(right - h.x) ? left : right,
          )
          h.vx = nearest >= h.x ? 1.2 : -1.2
          h.vy = 0
        } else {
          this.land(h)
        }
      }
    }
    this.hail = [...this.hail, ...born].filter((h) => h.vx !== 0 || h.vy !== 0)
  }

  /** A lightning sprite sidesteps a bloom in its way. */
  private swerve(h: Hail) {
    const near = this.blooms.find(
      (b) => Math.hypot(h.x - b.x, h.y + 10 - b.y) < this.bloomSize + 14,
    )
    if (!near) return
    const away = Math.sign(h.x - near.x) || 1
    h.x += away * 1.2
    // Re-aim at the target from the new spot.
    const dx = h.tx - h.x
    const dy = h.ty - h.y
    const d = Math.hypot(dx, dy) || 1
    const speed = Math.hypot(h.vx, h.vy)
    h.vx = (dx / d) * speed
    h.vy = (dy / d) * speed
  }

  private land(h: Hail) {
    h.vx = 0
    h.vy = 0
    const bed = BEDS.findIndex((x) => Math.abs(x - h.x) < 13)
    const launcher = LAUNCHERS.findIndex((x) => Math.abs(x - h.x) < 12)

    if (h.kind === 'festival-kite' || h.kind === 'rainbow-sprite') return
    if (h.kind === 'rain') {
      if (bed >= 0) this.landedRain++
      if (bed >= 0 && this.beds[bed]! > 0) {
        this.beds[bed] = Math.min(MAX_BED_STAGE, this.beds[bed]! + 1)
        if (this.spirit?.kind === 'nimbus') this.spirit.watered++
        this.floaters.push({
          x: BEDS[bed]!,
          y: GROUND - 25,
          text: 'WATERED!',
          life: 55,
        })
        this.fx.burst(BEDS[bed]!, GROUND - 6, this.fxRng, {
          count: 6,
          colours: [RAMPS.leaf[4], RAMPS.water[3]],
        })
        this.sound.play('pickup')
      }
      return
    }

    this.missedHail++
    if (bed >= 0 && this.beds[bed]! > 0) {
      if (this.netBed === bed) {
        this.netBed = -1
        this.protectBed(bed, 'VINE NET')
        return
      }
      if (
        this.upgrades.has('sunflower') &&
        this.tick >= this.sunflowerReadyAt
      ) {
        this.sunflowerReadyAt = this.tick + 300
        this.protectBed(bed, 'SUNFLOWER')
        return
      }
      this.beds[bed]!--
      this.gardenDamaged = true
      this.burst(h.x, GROUND - 4, 14, '#93c5fd')
      this.sound.play(this.beds[bed] ? 'warn' : 'boom')
    } else if (launcher >= 0 && !this.soaked[launcher]) {
      this.soaked[launcher] = true
      this.launcherSoaked = true
      this.ammo[launcher] = 0
      this.burst(h.x, GROUND - 6, 12, '#93c5fd')
      this.sound.play('boom')
    } else {
      this.burst(h.x, GROUND - 2, 4, '#bfdbfe')
    }
  }

  private protectBed(bed: number, text: string) {
    const x = BEDS[bed]!
    const y = GROUND - this.terraceHeight(x) - 20
    this.floaters.push({ x, y, text, life: 50 })
    this.fx.burst(x, y, this.fxRng, { count: 10, colours: RAMPS.gold })
    this.sound.play('extra')
  }

  private waveClear() {
    const umbrellas = this.ammo.reduce((sum, a) => sum + a, 0)
    const beds = this.lives
    if (!this.launcherSoaked) this.cleanLauncherWaves++
    const specialClear =
      (this.forecast.name === 'FIRST BLOOM' &&
        this.beds.every((stage) => stage >= 3)) ||
      (this.forecast.name === 'FILL THE PADDIES' &&
        this.filledBarrels.size === 3) ||
      (this.forecast.name === 'EVERY DROP' &&
        this.landedRain >= 30 &&
        this.missedHail === 0) ||
      (this.forecast.name === 'TEA HARVEST' && this.cleanLauncherWaves === 3) ||
      (this.forecast.name === 'KITE FESTIVAL' &&
        this.caughtKites >= 20 &&
        this.caughtFestival === 0)
    if (specialClear && this.mode === 'tour' && this.level <= 30)
      this.golden |= 1 << Math.floor((this.level - 1) / 5)
    const gardenBonus = specialClear ? 1000 : 0
    const bonus =
      gardenBonus +
      (umbrellas * AMMO_BONUS + beds * BED_BONUS) * this.multiplier
    this.addScore(bonus, W / 2, 120)
    // Growth persists across waves; only earned bonus beds regrow wilted beds.
    let regrown = 0
    while (this.bonusBeds > 0) {
      const wilted = this.beds.findIndex((b) => b === 0)
      if (wilted < 0) break
      this.beds[wilted] = 1
      this.fx.burst(BEDS[wilted]!, GROUND - 8, this.fxRng, {
        count: 16,
        colours: [RAMPS.leaf[3], RAMPS.leaf[4], RAMPS.pink[3]],
      })
      this.bonusBeds--
      regrown++
    }
    BEDS.forEach((x, i) => {
      if (this.beds[i]! > 0)
        this.fx.burst(x, GROUND - 8, this.fxRng, {
          count: 5,
          speed: 1.1,
          colours: [RAMPS.leaf[4], RAMPS.gold[4], RAMPS.pink[3]],
        })
    })
    if (this.mode === 'classic') {
      this.beds = this.beds.map((stage) => (stage > 0 ? BED_HEALTH : 0))
    }
    if (!this.demo && this.mode === 'tour') {
      if (this.forecast.localWave === 5 && this.level <= 30) {
        const i = Math.floor((this.level - 1) / 5)
        const mask =
          (!this.gardenDamaged ? RAIN_MEDALS.clean : 0) |
          (this.gardenMaxChain >= 6 ? RAIN_MEDALS.chain : 0) |
          (this.beds.every((stage) => stage >= 4) ? RAIN_MEDALS.bloom : 0)
        this.medals[i] = this.medals[i]! | mask
      }
      const earned =
        1 + this.beds.filter((stage) => stage === MAX_BED_STAGE).length
      this.seeds += earned
      this.gardenSeeds += earned
      if (this.level === 30 && this.golden === ALL_CANS) {
        this.saveGarden(SECRET_WAVE)
      } else if (this.forecast.localWave === 5 && this.level < 30) {
        if (this.interactive) {
          this.harvest = { earned: this.gardenSeeds, screen: 'greenhouse' }
          this.greenhouseCursor = 0
        }
        this.saveGarden(this.level + 1)
        this.gardenSeeds = 0
      }
    }
    this.clear = WAVE_CLEAR_TICKS
    this.banner = {
      text: specialClear ? this.forecast.name + ' CLEAR!' : 'WAVE CLEAR!',
      sub: specialClear
        ? 'GOLDEN WATERING CAN!'
        : regrown
          ? `BONUS ${bonus}  A BED GROWS BACK`
          : `BONUS ${bonus}`,
      ticks: WAVE_CLEAR_TICKS,
    }
    this.sound.play(regrown ? 'extra' : 'level')
  }

  // --- scoring and effects ----------------------------------------------------

  private addScore(points: number, x: number, y: number) {
    if (this.demo) return
    this.score = Math.min(3_000_000, this.score + points)
    this.floaters.push({ x, y, text: String(points), life: 40 })
    while (this.score >= this.nextBonusBed) {
      this.nextBonusBed += BONUS_BED_EVERY
      this.bonusBeds++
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
        vy: Math.sin(a) * s - 0.3,
        life: 16 + Math.floor(this.rng() * 14),
        color,
      })
    }
  }

  private updateEffects() {
    this.fx.update()
    for (const p of this.particles) {
      p.x += p.vx
      p.y += p.vy
      p.vy += 0.04
      p.life--
    }
    this.particles = this.particles.filter((p) => p.life > 0)
    for (const f of this.floaters) {
      f.y -= 0.4
      f.life--
    }
    this.floaters = this.floaters.filter((f) => f.life > 0)
  }

  // --- attract-mode pilot -----------------------------------------------------

  /** Aims ahead of the most urgent hailstone and fires once the sight is on it. */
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
    if (this.selection) {
      frame.pressed.a = true
      return frame
    }
    if (this.harvest && this.clear === 0) {
      // Buy each useful upgrade through the same menu inputs as a player.
      const next = GREENHOUSE_UPGRADES[this.greenhouseCursor]
      if (this.harvest.screen === 'harvest') frame.pressed.a = true
      else if (next && !this.upgrades.has(next.id) && this.seeds >= next.cost)
        frame.pressed.a = true
      else if (this.greenhouseCursor < GREENHOUSE_UPGRADES.length)
        frame.pressed.down = true
      else frame.pressed.b = true
      return frame
    }
    if (this.tourEnding) {
      frame.pressed.a = true
      return frame
    }
    const covered = (x: number, y: number) =>
      this.blooms.some(
        (b) =>
          b.t < BLOOM_GROW + BLOOM_HOLD && Math.hypot(b.x - x, b.y - y) < 14,
      ) || this.shots.some((s) => Math.hypot(s.tx - x, s.ty - y) < 14)
    const icyLauncher = this.iced.findIndex(Boolean)
    if (icyLauncher >= 0) {
      const dx = LAUNCHERS[icyLauncher]! - this.sightX
      const dy = SIGHT_MAX_Y - this.sightY
      held.left = dx < -2
      held.right = dx > 2
      held.up = dy < -2
      held.down = dy > 2
      if (Math.abs(dx) <= 12 && Math.abs(dy) <= 12) frame.pressed.a = true
      return frame
    }
    const bolt = this.spirit?.lightning
    if (bolt) {
      const x = LAUNCHERS[bolt.launcher]!
      const dx = x - this.sightX
      const dy = SIGHT_MAX_Y - this.sightY
      held.left = dx < -2
      held.right = dx > 2
      held.up = dy < -2
      held.down = dy > 2
      if (
        Math.abs(dx) < 5 &&
        Math.abs(dy) < 5 &&
        bolt.ticks <= 22 &&
        bolt.ticks >= 12 &&
        !covered(x, SIGHT_MAX_Y)
      )
        frame.pressed.a = true
      return frame
    }
    if (
      this.spirit?.kind === 'great-storm' &&
      this.spirit.phase === 3 &&
      this.rainbowProgress < 6 &&
      this.shots.length === 0
    ) {
      const dx = W / 2 - this.sightX
      const dy = 85 - this.sightY
      held.left = dx < -2
      held.right = dx > 2
      held.up = dy < -2
      held.down = dy > 2
      if (Math.abs(dx) < 6 && Math.abs(dy) < 6 && this.tick % 6 === 0)
        frame.pressed.a = true
      return frame
    }
    // Follow each stone's real path (wind, drift) to where it lands, and
    // spend umbrellas only on stones that would hurt a bed or a launcher.
    const late = this.forecast.garden in LATE_GARDEN_SKIES
    const wind = this.wind
    const path = (h: Hail, ticks: number) => {
      let x = h.x
      let y = h.y
      if (h.skidTicks > 0)
        return {
          x: x + h.vx * Math.min(ticks, h.skidTicks),
          y,
          eta: h.skidTicks,
        }
      for (let i = 1; i <= ticks; i++) {
        x +=
          h.vx +
          (h.kind === 'rain' ? 0 : wind) +
          weatherDrift(h.kind, h.age + i)
        if (late) x = Math.max(4, Math.min(W - 4, x))
        y += h.vy
        if (y >= h.ty) return { x, y, eta: i }
      }
      return { x, y, eta: Infinity }
    }
    const harmful = (h: Hail, x: number) => {
      // Sleet skids into a bed; crows and kites keep dropping fresh hail.
      if (
        h.kind === 'sleet' ||
        ((h.kind === 'ice-crow' || h.kind === 'storm-kite') && h.y < 135)
      )
        return true
      const bed = BEDS.findIndex((b) => Math.abs(b - x) < 13)
      if (bed >= 0 && this.beds[bed]! > 0) return true
      const launcher = LAUNCHERS.findIndex((l) => Math.abs(l - x) < 12)
      return launcher >= 0 && !this.soaked[launcher] && this.ammo[launcher]! > 0
    }
    const ready = LAUNCHERS.map(
      (_, i) => !this.soaked[i] && !this.iced[i] && this.ammo[i]! > 0,
    )
    const quick = this.upgrades.has('quick') ? 1.25 : 1
    const threats = this.hail
      .filter(
        (h) =>
          !friendlyWeather(h.kind) ||
          (h.kind === 'rainbow-sprite' && this.ammo.some((a) => a < 3)),
      )
      .map((h) => {
        const landing = path(h, 400)
        return { h, eta: landing.eta, landX: landing.x }
      })
      .filter(({ h, landX }) => friendlyWeather(h.kind) || harmful(h, landX))
      .sort((a, b) => a.eta - b.eta)
    // Aim at the most urgent stone, unless a nearby swarm can share one bloom.
    const reach = this.bloomSize * 0.85
    let best: { aimX: number; py: number; score: number } | null = null
    const horizon = (threats[0]?.eta ?? 0) + 90
    for (const { h, eta } of threats) {
      if (best && eta > horizon) break
      // Lead the stone by the time a burst would take to get there and bloom.
      let px = h.x
      let py = h.y
      let aimX = px
      let t = 0
      for (let i = 0; i < 4; i++) {
        let launcher = -1
        for (let l = 0; l < LAUNCHERS.length; l++) {
          if (!ready[l]) continue
          if (
            launcher < 0 ||
            Math.abs(LAUNCHERS[l]! - aimX) <
              Math.abs(LAUNCHERS[launcher]! - aimX)
          )
            launcher = l
        }
        if (launcher < 0) launcher = 1
        const speed = (SHOT_SPEED + (launcher === 1 ? 1.5 : 0)) * quick
        const travel =
          Math.hypot(aimX - LAUNCHERS[launcher]!, py - (GROUND - 10)) / speed
        const move = Math.hypot(aimX - this.sightX, py - this.sightY) / 4.5
        t = Math.round(travel + move * 0.5 + BLOOM_GROW * 0.6)
        const at = path(h, Math.min(t, eta))
        px = at.x
        py = Math.min(at.y, h.ty - 2)
        // In the late gardens a burst drifts with the wind while it flies.
        aimX = late ? px - wind * travel : px
      }
      if (py > SIGHT_MAX_Y || py < SIGHT_MIN_Y + 10 || covered(px, py)) continue
      let score = 0
      for (const other of threats) {
        const at = path(other.h, Math.min(t, other.eta))
        if (Math.hypot(at.x - px, at.y - py) < reach)
          score += other.h.kind === 'ice-crow' && other.h.y < 135 ? 3 : 1
      }
      if (!best || score > best.score) best = { aimX, py, score }
    }
    if (!best) return frame
    const dx = best.aimX - this.sightX
    const dy = best.py - this.sightY
    if (dx < -2) held.left = true
    if (dx > 2) held.right = true
    if (dy < -2) held.up = true
    if (dy > 2) held.down = true
    if (Math.abs(dx) < 5 && Math.abs(dy) < 5) frame.pressed.a = true
    return frame
  }

  // --- render -------------------------------------------------------------------

  render(g: CanvasRenderingContext2D) {
    this.renderSky(g)
    this.renderGround(g)
    if (this.spirit) this.renderSpirit(g, this.spirit)
    for (const goose of this.geese) this.renderGoose(g, goose)
    this.hail.forEach((h, i) => this.renderHail(g, h, i))
    for (const s of this.shots) this.renderShot(g, s)
    for (const b of this.blooms) this.renderBloom(g, b)
    for (const p of this.particles) {
      g.globalAlpha = Math.max(0, Math.min(1, p.life / 30))
      g.fillStyle = INK
      g.fillRect(Math.round(p.x) - 1, Math.round(p.y) - 1, 3, 3)
      g.fillStyle = p.color
      g.fillRect(Math.round(p.x) - 1, Math.round(p.y) - 1, 2, 2)
    }
    g.globalAlpha = 1
    this.fx.render(g)
    for (const f of this.floaters) {
      drawText(g, f.text, f.x, f.y, {
        align: 'center',
        color: RAMPS.gold[3],
        outline: INK,
      })
    }
    if (!this.over && this.ending === 0) {
      this.renderSight(g)
      if (this.seats === 2) this.withPartner(() => this.renderSight(g))
    }
    vignette(g, W, H, 0.3)
    this.renderHud(g)
    if (this.medalBoard) this.renderMedals(g)
    else if (this.selection) this.renderSelection(g)
    else if (this.tourEnding) this.renderCredits(g)
    else if (this.harvest && this.clear === 0)
      this.renderHarvest(g, this.harvest)
  }

  private renderSpirit(g: CanvasRenderingContext2D, spirit: Spirit) {
    const x = W / 2 + Math.sin(spirit.ticks / 45) * 28
    const y = 55 + Math.sin(spirit.ticks / 18) * 3
    const drummer = spirit.kind === 'drummer'
    const ramp =
      spirit.kind === 'dust-bunny'
        ? RAMPS.earth
        : spirit.kind === 'frost-owl'
          ? RAMPS.sky
          : spirit.kind === 'squall-whale'
            ? RAMPS.water
            : drummer || spirit.kind === 'great-storm'
              ? RAMPS.purple
              : RAMPS.sky
    glow(g, x, y, 35, ramp[3], 0.4)
    for (const [dx, dy, radius] of [
      [-22, 0, 16],
      [-9, -12, 19],
      [13, -11, 20],
      [25, 0, 14],
    ] as const)
      shadedOrb(g, x + dx, y + dy, radius, ramp)
    if (spirit.kind === 'dust-bunny') {
      shadedOrb(g, x - 14, y - 29, 8, ramp)
      shadedOrb(g, x + 14, y - 29, 8, ramp)
    } else if (spirit.kind === 'frost-owl') {
      for (const dx of [-31, 31]) shadedOrb(g, x + dx, y + 7, 15, ramp)
      shadedOrb(g, x, y + 4, 5, RAMPS.gold)
    } else if (spirit.kind === 'squall-whale') {
      shadedOrb(g, x + 38, y - 7, 11, ramp)
      shadedOrb(g, x + 49, y - 14, 8, ramp)
      shadedOrb(g, x - 11, y - 24, 6, RAMPS.water)
    } else if (spirit.kind === 'great-storm') {
      glow(g, x, y, 29, RAMPS.pink[3], 0.7)
      shadedOrb(g, x, y, 14, RAMPS.purple)
      shadedOrb(g, x, y, 7, RAMPS.gold)
    }
    g.fillStyle = INK
    g.fillRect(x - 12, y - 3, 4, 6)
    g.fillRect(x + 8, y - 3, 4, 6)
    if (spirit.phase === 3 && !drummer) {
      g.fillRect(x - 6, y + 9, 12, 2)
      for (const dx of [-14, 14])
        shadedOrb(g, x + dx, y + 14 + (spirit.ticks % 15), 3, RAMPS.water)
    } else g.fillRect(x - 5, y + 10, 10, 2)
    if (drummer) {
      for (const dx of [-24, 24]) {
        const hit =
          onThunderBeat(spirit) ||
          (spirit.lightning && spirit.lightning.ticks < 30)
        bevel(g, x + dx - 9, y + 18, 18, 11, hit ? RAMPS.gold : RAMPS.earth)
        const stick = Math.sin(spirit.ticks / 8 + dx) * 7
        g.fillStyle = RAMPS.gold[4]
        g.fillRect(x + dx - 1, y + 3 + stick, 3, 14)
      }
      if (spirit.lightning) {
        const boltX = LAUNCHERS[spirit.lightning.launcher]!
        glow(g, boltX, SIGHT_MAX_Y, 21, RAMPS.gold[4], 0.65)
        g.strokeStyle = RAMPS.gold[4]
        g.beginPath()
        g.moveTo(boltX, SIGHT_MAX_Y - 22)
        g.lineTo(boltX, SIGHT_MAX_Y + 3)
        g.stroke()
        drawText(g, 'BLOOM!', boltX, SIGHT_MAX_Y - 27, {
          align: 'center',
          color: RAMPS.gold[4],
          outline: INK,
        })
      }
    } else if (spirit.kind === 'frost-owl' && spirit.lightning) {
      const boltX = LAUNCHERS[spirit.lightning.launcher]!
      glow(g, boltX, SIGHT_MAX_Y, 21, ICE[3], 0.6)
      drawText(g, 'FREEZE!', boltX, SIGHT_MAX_Y - 23, {
        align: 'center',
        color: ICE[3],
        outline: INK,
      })
    } else if (spirit.phase === 2) {
      for (let i = 0; i < 7; i++) {
        const wx = (spirit.ticks * this.wind * 4 + i * 49 + W * 10) % W
        g.fillStyle = rgba(RAMPS.cream[4], 0.5)
        g.fillRect(wx, 80 + i * 13, 14, 1)
      }
    }
  }

  private renderHarvest(g: CanvasRenderingContext2D, harvest: Harvest) {
    g.fillStyle = 'rgba(9, 17, 35, 0.92)'
    g.fillRect(0, 0, W, H)
    const center = (text: string, y: number, scale = 1) =>
      drawText(g, text, W / 2, y, {
        align: 'center',
        scale,
        color: RAMPS.cream[4],
        outline: INK,
      })
    if (harvest.screen === 'harvest') {
      const fruit = this.beds.filter((stage) => stage === MAX_BED_STAGE).length
      const growth = this.beds.reduce((sum, stage) => sum + stage, 0)
      center('HARVEST', 40, 3)
      center(this.forecast.garden.toUpperCase(), 71)
      hudPanel(g, 40, 90, W - 80, 91, RAMPS.leaf)
      center(`BEDS GROWING  ${this.lives}/${BEDS.length}`, 102, 2)
      center(
        `GROWTH ${growth}/${BEDS.length * MAX_BED_STAGE}   FRUIT ${fruit}`,
        128,
      )
      center(`SEEDS EARNED  ${harvest.earned}`, 150, 2)
      center('A  NEXT GARDEN', 203, 2)
      return
    }
    center('GREENHOUSE', 14, 2)
    center(`SEEDS  ${this.seeds}`, 34)
    GREENHOUSE_UPGRADES.forEach((upgrade, index) => {
      const y = 46 + index * 24
      const selected = this.greenhouseCursor === index
      const owned = this.upgrades.has(upgrade.id)
      hudPanel(g, 29, y, W - 58, 22, selected ? RAMPS.leaf : RAMPS.steel)
      drawText(g, upgrade.label, 39, y + 4, { color: '#ffffff', outline: INK })
      drawText(g, upgrade.effect, 39, y + 13, {
        color: RAMPS.cream[4],
        outline: INK,
      })
      drawText(g, owned ? 'OWNED' : `${upgrade.cost} SEEDS`, W - 39, y + 4, {
        align: 'right',
        color:
          owned || this.seeds >= upgrade.cost ? RAMPS.gold[4] : RAMPS.steel[4],
        outline: INK,
      })
    })
    hudPanel(
      g,
      29,
      192,
      W - 58,
      22,
      this.greenhouseCursor === GREENHOUSE_UPGRADES.length
        ? RAMPS.leaf
        : RAMPS.steel,
    )
    center('CONTINUE TO HARVEST', 199)
    center('UP / DOWN   A SELECT   B HARVEST', 224)
  }

  private renderCredits(g: CanvasRenderingContext2D) {
    g.fillStyle = 'rgba(9, 17, 35, 0.92)'
    g.fillRect(0, 0, W, H)
    const center = (text: string, y: number, scale = 1) =>
      drawText(g, text, W / 2, y, {
        align: 'center',
        scale,
        color: RAMPS.cream[4],
        outline: INK,
      })
    center(
      this.tourEnding === 'true'
        ? 'RAINBOW RESTORED!'
        : 'THE GARDENS ARE SAFE!',
      24,
      2,
    )
    for (let i = 0; i < 6; i++) {
      const x = 50 + i * 44
      shadedOrb(g, x, 97, 13, RAINBOW_RAMPS[i]!)
      if (this.golden & (1 << i)) shadedOrb(g, x, 114, 5, RAMPS.gold)
      if (this.tourEnding === 'true') {
        g.strokeStyle = RAINBOW_RAMPS[i]![3]
        g.lineWidth = 3
        g.beginPath()
        g.arc(W / 2, 103, 31 + i * 6, Math.PI, Math.PI * 2)
        g.stroke()
      }
    }
    g.lineWidth = 1
    center(
      `GOLDEN CANS ${this.golden.toString(2).replace(/0/g, '').length}/6`,
      132,
    )
    center('GARDENS OF THE WORLD', 151, 2)
    center('A KIND ROBOTS ARCADE CABINET', 171)
    center(
      this.season === 1 ? 'A SECOND SEASON   B FINISH' : 'A / B  FINISH',
      204,
      1,
    )
  }

  private renderMedals(g: CanvasRenderingContext2D) {
    g.fillStyle = 'rgba(9, 17, 35, 0.94)'
    g.fillRect(0, 0, W, H)
    drawText(g, 'GARDEN MEDALS', W / 2, 15, {
      align: 'center',
      scale: 2,
      color: RAMPS.gold[4],
    })
    drawText(g, 'CLEAN  /  CHAIN  /  BLOOM', 308, 39, {
      align: 'right',
      color: RAMPS.cream[4],
    })
    for (let i = 0; i < 6; i++) {
      const y = 58 + i * 23
      hudPanel(g, 12, y - 4, 296, 20)
      drawText(g, rainWaveForLevel(i * 5 + 1).garden.toUpperCase(), 20, y, {
        color: RAMPS.cream[4],
      })
      for (let bit = 0; bit < 3; bit++)
        shadedOrb(
          g,
          236 + bit * 30,
          y + 4,
          5,
          this.medals[i]! & (1 << bit) ? RAMPS.gold : RAMPS.steel,
        )
    }
    drawText(g, 'A / B  BACK', W / 2, 214, {
      align: 'center',
      color: RAMPS.cream[4],
    })
  }

  private renderSelection(g: CanvasRenderingContext2D) {
    g.fillStyle = 'rgba(9, 17, 35, 0.88)'
    g.fillRect(0, 0, W, H)
    drawText(g, 'GARDENS OF THE WORLD', W / 2, 17, {
      align: 'center',
      scale: 2,
      color: RAMPS.leaf[4],
      outline: INK,
    })
    const labels: Record<RainChoice, string> = {
      continue: 'CONTINUE GARDEN',
      new: 'NEW TOUR',
      classic: 'CLASSIC STORM',
      daily:
        this.dailyDate === this.day
          ? 'DAILY FORECAST - PLAYED'
          : 'DAILY FORECAST',
      medals: 'GARDEN MEDALS',
    }
    this.choices().forEach((id, index) => {
      const y = 43 + index * 31
      hudPanel(
        g,
        30,
        y,
        W - 60,
        26,
        this.selection === id ? RAMPS.leaf : RAMPS.steel,
      )
      drawText(g, labels[id], W / 2, y + 9, {
        align: 'center',
        color: RAMPS.cream[4],
        outline: INK,
      })
    })
    drawText(g, 'UP / DOWN  A SELECT', W / 2, 207, {
      align: 'center',
      color: RAMPS.cream[4],
    })
    drawText(g, 'CLASSIC: RANKED  DAILY: ' + this.day, W / 2, 222, {
      align: 'center',
      color: RAMPS.gold[4],
    })
  }

  private renderSky(g: CanvasRenderingContext2D) {
    // The banded dusk, the rosy horizon and the moon: painted once.
    const garden = this.forecast.garden
    const paintSky = () =>
      cachedLayer(g, 'rain-catcher-sky-' + garden, W, H, (k) => {
        bandedGradient(
          k,
          0,
          0,
          W,
          GROUND,
          LATE_GARDEN_SKIES[garden] ?? SKY_BANDS,
          6,
        )
        glow(k, W / 2, GROUND - 16, 170, RAMPS.pink[2], 0.2)
        glow(k, 262, 58, 30, RAMPS.cream[3], 0.35)
        shadedOrb(k, 262, 58, 9, RAMPS.cream, { outline: null, glint: false })
        k.fillStyle = RAMPS.cream[2]
        k.fillRect(264, 60, 2, 2)
        k.fillRect(259, 56, 1, 1)
        k.fillRect(266, 54, 1, 1)
      })
    // A painted garden sky replaces the banded dusk, the stars and the hills.
    const plate = PAINTED_SKIES[garden]
    const painted = plate
      ? drawPainted(g, plate, 0, 0, W, GROUND, paintSky, { fit: 'cover' })
      : (paintSky(), false)
    const skyTints = [
      RAMPS.pink[2],
      RAMPS.sky[2],
      RAMPS.gold[2],
      RAMPS.water[2],
      RAMPS.purple[2],
      RAMPS.teal[2],
    ]
    g.fillStyle = rgba(skyTints[this.forecast.skyBand]!, 0.13)
    g.fillRect(0, 0, W, GROUND)
    if (!painted) drawStars(g, STARS, this.tick, RAMPS.purple)
    if (garden === 'Aurora Greenhouse' || garden === 'Rainbow Garden') {
      for (let i = 0; i < 4; i++) {
        g.strokeStyle = rgba(i % 2 ? RAMPS.pink[3] : RAMPS.teal[3], 0.4)
        g.lineWidth = 5
        g.beginPath()
        for (let x = 0; x <= W; x += 8) {
          const y = 66 + i * 13 + Math.sin(x / 48 + this.tick / 90) * 9
          if (x === 0) g.moveTo(x, y)
          else g.lineTo(x, y)
        }
        g.stroke()
      }
      g.lineWidth = 1
    }
    if (
      garden === 'Mountain Tea Garden' ||
      (this.spirit?.kind === 'dust-bunny' && this.spirit.phase === 3)
    ) {
      g.fillStyle = rgba(
        garden === 'Mountain Tea Garden' ? ICE[3] : RAMPS.earth[3],
        0.24,
      )
      g.fillRect(0, 35, W, 75)
    }
    // The storm deck: a far bank of cloud, lightning flickering inside it, a nearer bank.
    const [far, near] = DECKS
    this.renderDeck(g, far)
    const phase = this.tick % FLASH_EVERY
    if (phase < 12 && phase % 6 < 3) {
      const x = FLASHES[Math.floor(this.tick / FLASH_EVERY) % FLASHES.length]!
      glow(g, x, 16, 50, RAMPS.purple[4], 0.55)
      glow(g, x, 18, 18, '#ffffff', 0.4)
    }
    this.renderDeck(g, near)
    // A soft drizzle falls everywhere the umbrellas are not.
    g.fillStyle = rgba(ICE[3], 0.22)
    for (const d of DRIZZLE) {
      const y = ((d.y + this.tick * d.speed) % (GROUND - 30)) + 26
      const x = (((d.x - this.tick * d.speed * 0.2) % W) + W) % W
      g.fillRect(Math.round(x), Math.round(y), 1, d.len)
    }
    if (this.forecast.wind !== 0) {
      g.fillStyle = rgba(RAMPS.leaf[4], 0.24)
      for (let i = 0; i < 12; i++) {
        const offset = this.tick * this.forecast.wind * 14 + i * 43
        const x = ((offset % W) + W) % W
        g.fillRect(Math.round(x), 40 + ((i * 17) % 120), 8, 1)
      }
    }
    // Hills behind the garden, the far ones drifting slower.
    if (painted) return
    drawRidge(g, FAR_HILLS, {
      base: GROUND - 22,
      bottom: GROUND,
      width: W,
      offset: this.tick * 0.03,
      fill: '#2a2458',
      rim: '#4a3f86',
    })
    drawRidge(g, NEAR_HILLS, {
      base: GROUND - 3,
      bottom: GROUND,
      width: W,
      offset: this.tick * 0.08,
      fill: '#173a3c',
      rim: '#2f6158',
    })
  }

  private renderDeck(
    g: CanvasRenderingContext2D,
    deck: (typeof DECKS)[number],
  ) {
    scrollStrip(g, deck.key, deck.h, this.tick * deck.speed, (k) => {
      if (deck.top)
        bandedGradient(k, 0, 0, W, deck.top, [deck.ramp[0], deck.ramp[1]], 2)
      for (const c of deck.clouds) {
        // Each cloud also paints a screen-width away, so the strip wraps seamlessly.
        for (const dx of [-W, 0, W])
          drawCloud(k, c.x + dx, c.y, c.size, deck.ramp)
      }
    })
  }

  private renderGround(g: CanvasRenderingContext2D) {
    cachedLayer(g, 'rain-catcher-ground', W, H, (k) => {
      bandedGradient(
        k,
        0,
        GROUND,
        W,
        H - GROUND,
        [RAMPS.earth[2], RAMPS.earth[1], RAMPS.earth[0]],
        3,
      )
      k.fillStyle = INK
      k.fillRect(0, GROUND - 1, W, 1)
      k.fillStyle = RAMPS.leaf[1]
      k.fillRect(0, GROUND, W, 4)
      k.fillStyle = RAMPS.leaf[2]
      k.fillRect(0, GROUND, W, 2)
      k.fillStyle = RAMPS.leaf[3]
      k.fillRect(0, GROUND, W, 1)
      const rand = backdropRng(53)
      for (let x = 0; x < W; x += 3) {
        const tall = rand()
        k.fillStyle = RAMPS.leaf[2]
        if (tall > 0.45) k.fillRect(x, GROUND - 2, 1, 2)
        k.fillStyle = RAMPS.leaf[3]
        if (tall > 0.8) k.fillRect(x + 1, GROUND - 3, 1, 3)
        k.fillStyle = RAMPS.leaf[0]
        k.fillRect(x + 1, GROUND + 4, 1, 1)
        k.fillStyle = rand() < 0.5 ? RAMPS.earth[3] : RAMPS.earth[0]
        k.fillRect(
          x + Math.floor(rand() * 3),
          GROUND + 6 + Math.floor(rand() * 18),
          1,
          1,
        )
      }
      // Stepping stones on the paths between the beds and launchers.
      for (const x of [38, 70, 102, 134, 186, 218, 250, 282]) {
        bevel(k, x - 3, GROUND + 15, 7, 4, RAMPS.steel, { depth: 1 })
      }
    })
    BEDS.forEach((x, i) => {
      const height = this.terraceHeight(x)
      if (height > 0) {
        g.fillStyle = RAMPS.earth[2]
        g.fillRect(x - 15, GROUND - height, 30, height)
        g.fillStyle = RAMPS.water[3]
        g.fillRect(x - 15, GROUND - height, 30, 2)
      }
      g.save()
      g.translate(0, -height)
      this.renderBed(g, x, i)
      g.restore()
    })
    this.barrelSites.forEach((x, i) => this.renderBarrel(g, x, i))
    LAUNCHERS.forEach((x, i) => this.renderLauncher(g, x, i))
    if (this.upgrades.has('sunflower')) {
      const x = 102
      const y = GROUND - 11
      g.fillStyle = RAMPS.leaf[3]
      g.fillRect(x - 1, y, 3, 11)
      shadedOrb(
        g,
        x,
        y,
        5,
        this.tick >= this.sunflowerReadyAt ? RAMPS.gold : RAMPS.earth,
        {
          outline: INK,
        },
      )
    }
    if (this.netBed >= 0) {
      const x = BEDS[this.netBed]!
      const y = GROUND - this.terraceHeight(x) - 13
      g.fillStyle = RAMPS.leaf[4]
      for (let i = -9; i <= 9; i += 3) g.fillRect(x + i, y, 1, 5)
      g.fillRect(x - 9, y + 2, 19, 1)
    }
  }

  private renderBarrel(g: CanvasRenderingContext2D, x: number, i: number) {
    bevel(g, x - 6, GROUND - 7, 12, 9, RAMPS.earth, {
      depth: 1,
    })
    g.fillStyle = RAMPS.water[3]
    for (let fill = 0; fill < this.barrels[i]!; fill++) {
      g.fillRect(x - 4, GROUND - 1 - fill * 2, 8, 2)
    }
    drawText(g, String(this.barrels[i]), x, GROUND - 16, {
      align: 'center',
      color: RAMPS.water[4],
      outline: INK,
    })
  }

  private renderBed(g: CanvasRenderingContext2D, x: number, i: number) {
    const health = this.beds[i]!
    // A raised planter of lit boards with dark soil on top.
    dropShadow(g, x + 2, GROUND + 3, 13, 2, 0.4)
    const planter = () => {
      bevel(g, x - 11, GROUND - 4, 22, 6, RAMPS.earth, { depth: 1 })
      g.fillStyle = RAMPS.earth[0]
      g.fillRect(x - 10, GROUND - 4, 20, 2)
      g.fillStyle = RAMPS.earth[1]
      g.fillRect(x - 10, GROUND - 1, 20, 1)
      g.fillRect(x - 6, GROUND - 3, 1, 1)
      g.fillRect(x + 4, GROUND - 3, 1, 1)
    }
    if (health < BED_HEALTH) planter()
    if (health === 0) {
      // Wilted: flattened grey stalks in a puddle.
      g.fillStyle = rgba(RAMPS.water[2], 0.8)
      g.fillRect(x - 12, GROUND - 5, 24, 2)
      g.fillStyle = RAMPS.water[3]
      g.fillRect(
        x - 10 + (Math.floor(this.tick / 30) % 3) * 3,
        GROUND - 5,
        6,
        1,
      )
      g.fillStyle = '#ffffff'
      g.fillRect(x + 6, GROUND - 5, 2, 1)
      drawSprite(g, WILTED_SPRITE, x, GROUND - 3, { anchor: 'feet' })
      return
    }
    // Seedlings sway (each bed on its own beat); drooping ones bow and go pale.
    if (health < BED_HEALTH)
      drawSprite(g, DROOP_SPRITE, x, GROUND - 2, { anchor: 'feet' })
    else {
      // A healthy bed: the painted planter of seedlings, or the boards and the swaying sprite.
      const sprite = BED_SPRITES[(Math.floor(this.tick / 24) + i) % 2]!
      drawPainted(
        g,
        PAINTED.bed,
        x - 14,
        GROUND - 16,
        28,
        18,
        () => {
          planter()
          drawSprite(g, sprite, x, GROUND - 2, { anchor: 'feet' })
        },
        { sprite: true, fit: 'contain' },
      )
    }
    if (health >= 3) {
      for (let petal = -1; petal <= 1; petal++) {
        const px = x + petal * 6
        const py = GROUND - 15 - (petal === 0 ? 4 : 0)
        shadedOrb(
          g,
          px,
          py,
          health >= 4 ? 4 : 2,
          health === 5 ? RAMPS.gold : RAMPS.pink,
          { glint: health === 5 },
        )
      }
    }
  }

  private renderLauncher(g: CanvasRenderingContext2D, x: number, i: number) {
    const soaked = this.soaked[i]
    const ammo = this.ammo[i]!
    dropShadow(g, x + 2, GROUND + 1, 12, 2, 0.45)
    // The leafy barrel tracks the sight: a shaded vector stalk (pixel sprites never rotate).
    const px = x
    const py = GROUND - 9
    const a = Math.atan2(this.sightY - py, this.sightX - px)
    const tx = px + Math.cos(a) * 11
    const ty = py + Math.sin(a) * 11
    const ramp = soaked ? RAMPS.steel : RAMPS.leaf
    g.lineCap = 'round'
    for (const [width, colour, off] of [
      [5, INK, 0],
      [3, ramp[1], 0],
      [1, ramp[3], -0.6],
    ] as const) {
      g.lineWidth = width
      g.strokeStyle = colour
      g.beginPath()
      g.moveTo(px + off, py + off)
      g.lineTo(tx + off, ty + off)
      g.stroke()
    }
    g.lineCap = 'butt'
    g.lineWidth = 1
    if (!soaked && ammo > 0) {
      glow(g, tx, ty, 7, RAMPS.gold[3], 0.35)
      shadedOrb(g, tx, ty, 2, RAINBOW_RAMPS[this.colours[i]!]!)
    }
    if (soaked) drawSprite(g, SOAKED_SPRITE, x, GROUND + 1, { anchor: 'feet' })
    else
      drawSpriteOrPainted(g, PAINTED.launcher, LAUNCHER_SPRITE, x, GROUND + 1, {
        anchor: 'feet',
        grow: 1.4,
      })
    // Umbrellas left, in a recessed tray in the soil.
    g.fillStyle = INK
    g.fillRect(x - 11, GROUND + 2, 22, 11)
    g.fillStyle = RAMPS.earth[0]
    g.fillRect(x - 10, GROUND + 3, 20, 9)
    for (let k = 0; k < ammo; k++) {
      const pr = RAINBOW_RAMPS[k % RAINBOW_RAMPS.length]!
      const bx = x - 9 + (k % 5) * 4
      const by = GROUND + 4 + Math.floor(k / 5) * 4
      g.fillStyle = pr[1]
      g.fillRect(bx, by, 3, 3)
      g.fillStyle = pr[2]
      g.fillRect(bx, by, 2, 2)
      g.fillStyle = pr[4]
      g.fillRect(bx, by, 1, 1)
    }
    if (this.iced[i]) {
      glow(g, x, GROUND - 12, 15, ICE[3], 0.7)
      g.strokeStyle = ICE[3]
      g.strokeRect(x - 11, GROUND - 23, 22, 25)
      drawText(g, 'THAW', x, GROUND - 32, {
        align: 'center',
        color: ICE[3],
        outline: INK,
      })
    }
    if (soaked) {
      // Drips run off the soaked pot.
      for (let d = 0; d < 2; d++) {
        const fall = (this.tick + d * 17 + i * 11) % 34
        g.fillStyle = RAMPS.water[3]
        g.fillRect(x - 6 + d * 11, GROUND - 6 + Math.floor(fall / 4), 1, 2)
      }
      if (Math.floor(this.tick / 20) % 2 === 0)
        drawText(g, 'SOAKED', x, GROUND - 32, {
          align: 'center',
          color: RAMPS.water[3],
          outline: INK,
        })
    }
  }

  private renderGoose(g: CanvasRenderingContext2D, goose: Goose) {
    const flap = Math.floor(this.tick / 8) % 2
    const dir = Math.sign(goose.vx) || 1
    // A little storm cloud trails it, drizzling.
    const cx = goose.x - dir * 13
    const cy = goose.y + 6
    g.fillStyle = rgba(ICE[3], 0.6)
    for (let d = 0; d < 3; d++) {
      const fall = (this.tick + d * 5) % 12
      g.fillRect(Math.round(cx - 3 + d * 3), Math.round(cy + 3 + fall), 1, 2)
    }
    drawCloud(g, cx, cy, 3.5, STORM)
    drawSpriteOrPainted(
      g,
      PAINTED.goose,
      GOOSE_SPRITES[flap]!,
      goose.x,
      goose.y - 1,
      {
        flipX: dir < 0,
        grow: 1.4,
      },
    )
  }

  private renderHail(g: CanvasRenderingContext2D, h: Hail, i: number) {
    // The streak it leaves (the classic trail), brightening toward the stone.
    const colour =
      h.kind === 'rain'
        ? RAMPS.water[4]
        : h.kind === 'moth'
          ? RAMPS.purple[4]
          : h.sprite
            ? RAMPS.gold[3]
            : ICE[3]
    const trail = g.createLinearGradient(h.x0, h.y0, h.x, h.y)
    trail.addColorStop(0, rgba(colour, 0))
    trail.addColorStop(1, rgba(colour, 0.55))
    g.save()
    g.globalCompositeOperation = 'lighter'
    g.strokeStyle = trail
    g.lineWidth = 2
    g.beginPath()
    g.moveTo(h.x0, h.y0)
    g.lineTo(h.x, h.y)
    g.stroke()
    g.restore()
    const frame = (Math.floor(this.tick / 5) + i) % 2
    if (h.sprite) {
      glow(g, h.x, h.y, 12, RAMPS.gold[2], 0.4)
      drawSpriteOrPainted(g, PAINTED.bolt, BOLT_SPRITES[frame]!, h.x, h.y, {
        flipX: h.vx < 0,
        grow: 1.4,
      })
      return
    }
    if (h.kind === 'rain') {
      glow(g, h.x, h.y, 7, RAMPS.water[3], 0.6)
      drawSprite(g, RAIN_DROP, h.x, h.y)
      return
    }
    if (h.kind === 'moth') {
      glow(g, h.x, h.y, 8, RAMPS.purple[3], 0.4)
      drawSprite(g, MOTH_SPRITE, h.x, h.y)
      return
    }
    if (h.kind === 'sleet') {
      glow(g, h.x, h.y, 8, RAMPS.sky[3], 0.4)
      drawSprite(g, SLEET_SPRITE, h.x, h.y)
      return
    }
    if (h.kind === 'dust-devil') {
      glow(g, h.x, h.y, 14, RAMPS.earth[3], 0.6)
      for (let i = 0; i < 3; i++) {
        g.fillStyle = RAMPS.gold[2 + (i % 2)]!
        const dx = Math.sin(h.age / 6 + i) * 4
        g.fillRect(h.x - 5 + i + dx, h.y - 5 + i * 4, 10 - i * 2, 2)
      }
      return
    }
    if (h.kind === 'ice-crow') {
      drawSprite(g, MOTH_SPRITE, h.x - 3, h.y)
      drawSprite(g, MOTH_SPRITE, h.x + 3, h.y, { flipX: true })
      shadedOrb(g, h.x, h.y, 3, ICE)
      return
    }
    if (h.kind === 'storm-kite' || h.kind === 'festival-kite') {
      const ramp = h.kind === 'festival-kite' ? RAMPS.gold : RAMPS.purple
      g.fillStyle = ramp[3]
      g.beginPath()
      g.moveTo(h.x, h.y - 7)
      g.lineTo(h.x + 6, h.y)
      g.lineTo(h.x, h.y + 7)
      g.lineTo(h.x - 6, h.y)
      g.closePath()
      g.fill()
      g.strokeStyle = ramp[4]
      g.stroke()
      g.fillRect(h.x, h.y + 7, 1, 5)
      return
    }
    if (h.kind === 'sea-spray') {
      for (let i = 0; i < 3; i++)
        shadedOrb(g, h.x - 5 + i * 5, h.y - i, 3, RAMPS.water)
      return
    }
    if (h.kind === 'rainbow-sprite') {
      RAINBOW_RAMPS.forEach((ramp, i) =>
        shadedOrb(g, h.x - 6 + i * 2, h.y, 2, ramp),
      )
      return
    }
    if (h.kind === 'comet') {
      glow(g, h.x, h.y, 15, RAMPS.gold[3], 0.6)
      shadedOrb(g, h.x, h.y, 5, RAMPS.gold)
      return
    }
    glow(g, h.x, h.y, 9, ICE[3], 0.35)
    if (h.kind === 'snowball') {
      shadedOrb(g, h.x, h.y, h.hits === 2 ? 6 : 4, ICE, {
        glint: true,
      })
      return
    }
    drawSpriteOrPainted(g, PAINTED.hail, HAIL_SPRITES[frame]!, h.x, h.y, {
      grow: 1.5,
    })
  }

  private renderShot(g: CanvasRenderingContext2D, s: Shot) {
    // A glowing seed arcing up from its launcher, its target winking where it will bloom.
    const fx = LAUNCHERS[s.from]!
    const fy = GROUND - 10
    const trail = g.createLinearGradient(fx, fy, s.x, s.y)
    trail.addColorStop(0, rgba(RAMPS.pink[2], 0))
    trail.addColorStop(1, rgba(RAMPS.gold[3], 0.7))
    g.save()
    g.globalCompositeOperation = 'lighter'
    g.strokeStyle = trail
    g.lineWidth = 2
    g.beginPath()
    g.moveTo(fx, fy)
    g.lineTo(s.x, s.y)
    g.stroke()
    g.restore()
    if (Math.floor(this.tick / 4) % 2 === 0) {
      const mx = Math.round(s.tx)
      const my = Math.round(s.ty)
      g.fillStyle = INK
      for (let d = -2; d <= 2; d++) {
        g.fillRect(mx + d - 1, my + d - 1, 3, 3)
        g.fillRect(mx + d - 1, my - d - 1, 3, 3)
      }
      g.fillStyle = RAMPS.pink[3]
      for (let d = -2; d <= 2; d++) {
        g.fillRect(mx + d, my + d, 1, 1)
        g.fillRect(mx + d, my - d, 1, 1)
      }
    }
    glow(g, s.x, s.y, 8, RAMPS.gold[3], 0.6)
    shadedOrb(g, s.x, s.y, 2.5, RAINBOW_RAMPS[s.colour ?? 2]!)
  }

  private renderBloom(g: CanvasRenderingContext2D, b: Bloom) {
    const r = this.bloomRadius(b)
    if (r <= 0.5) return
    // A rainbow umbrella popping open, seen from below: six shaded panels around a knob,
    // spinning slowly, with a flash of colour-math light as it blooms.
    glow(g, b.x, b.y, r * 2, RAMPS.pink[3], 0.32)
    if (b.t < 8) glow(g, b.x, b.y, r * 1.4, '#ffffff', 0.6 * (1 - b.t / 8))
    const disc = (radius: number) => {
      g.beginPath()
      g.arc(b.x, b.y, radius, 0, Math.PI * 2)
      g.fill()
    }
    g.fillStyle = INK
    disc(r + 1)
    const spin = b.t * 0.06 + (b.x + b.y) * 0.1
    const step = (Math.PI * 2) / RAINBOW_RAMPS.length
    RAINBOW_RAMPS.forEach((ramp, i) => {
      const a0 = spin + i * step
      const mid = a0 + step / 2
      // Panels facing the light (upper left) are lit; the far side falls into shadow.
      const lit = -0.7 * Math.cos(mid) - 0.7 * Math.sin(mid)
      const shade = lit > 0.35 ? 3 : lit > -0.35 ? 2 : 1
      const bands: [number, string][] = [
        [r, ramp[shade - 1]!],
        [r - 1.5, ramp[shade]!],
        [r * 0.55, ramp[shade + 1]!],
      ]
      for (const [radius, colour] of bands) {
        if (radius <= 0) continue
        g.fillStyle = colour
        g.beginPath()
        g.moveTo(b.x, b.y)
        g.arc(b.x, b.y, radius, a0, a0 + step)
        g.closePath()
        g.fill()
      }
    })
    // Ribs between the panels.
    g.strokeStyle = rgba(INK, 0.7)
    g.lineWidth = 1
    g.beginPath()
    for (let i = 0; i < RAINBOW_RAMPS.length; i++) {
      const a = spin + i * step
      g.moveTo(b.x, b.y)
      g.lineTo(b.x + Math.cos(a) * r, b.y + Math.sin(a) * r)
    }
    g.stroke()
    if (r >= 4)
      shadedOrb(g, b.x, b.y, 2.5, RAINBOW_RAMPS[b.colour ?? 2]!, {
        glint: false,
      })
  }

  private renderSight(g: CanvasRenderingContext2D) {
    const x = Math.round(this.sightX)
    const y = Math.round(this.sightY)
    const k = 5 + (Math.floor(this.tick / 10) % 2)
    const ramp = this.activeSeat === 1 ? RAMPS.teal : RAMPS.gold
    glow(g, x, y, 10, ramp[3], 0.2)
    // Corner brackets and cross ticks, ink-outlined.
    const marks: [number, number, number, number][] = [
      [-k, -k, 3, 1],
      [-k, -k, 1, 3],
      [k - 2, -k, 3, 1],
      [k, -k, 1, 3],
      [-k, k, 3, 1],
      [-k, k - 2, 1, 3],
      [k - 2, k, 3, 1],
      [k, k - 2, 1, 3],
      [-10, 0, 4, 1],
      [7, 0, 4, 1],
      [0, -10, 1, 4],
      [0, 7, 1, 4],
    ]
    g.fillStyle = INK
    for (const [dx, dy, w, h] of marks)
      g.fillRect(x + dx - 1, y + dy - 1, w + 2, h + 2)
    g.fillStyle = ramp[3]
    for (const [dx, dy, w, h] of marks) g.fillRect(x + dx, y + dy, w, h)
    g.fillStyle = INK
    g.fillRect(x - 1, y - 1, 3, 3)
    g.fillStyle = ramp[4]
    g.fillRect(x, y, 1, 1)
    if (this.seats === 2)
      drawText(g, 'P' + (this.activeSeat + 1), x, y - 17, {
        align: 'center',
        color: ramp[4],
        outline: INK,
      })
  }

  private renderHud(g: CanvasRenderingContext2D) {
    // Score (and the multiplier beside it) top left; high score and wave top right.
    const score = String(this.score).padStart(6, '0')
    const scoreW = measureText(score, 2) + 10
    hudPanel(g, 4, 3, scoreW, 20)
    drawText(g, score, 9, 6, {
      scale: 2,
      color: RAMPS.gold[3],
      shadow: INK,
    })
    if (this.multiplier > 1) {
      const mult = `${this.multiplier}X`
      hudPanel(g, scoreW + 8, 3, measureText(mult) + 10, 13, RAMPS.rust)
      drawText(g, mult, scoreW + 13, 6, {
        color: RAMPS.gold[4],
        outline: INK,
      })
    }
    const hi = `HI ${Math.max(this.hiScore, this.score)}`
    const wave = `WAVE ${this.level}`
    const sideW = Math.max(measureText(hi), measureText(wave)) + 12
    hudPanel(g, W - 4 - sideW, 3, sideW, 22)
    drawText(g, hi, W - 10, 6, {
      align: 'right',
      color: RAMPS.pink[3],
      outline: INK,
    })
    drawText(g, wave, W - 10, 15, {
      align: 'right',
      color: RAMPS.teal[3],
      outline: INK,
    })
    const spirit = this.spirit
    if (spirit)
      hudPanel(
        g,
        88,
        24,
        144,
        16,
        spirit.kind === 'drummer' ? RAMPS.purple : RAMPS.sky,
      )
    const title = spirit
      ? `${SPIRITS[spirit.kind].name} ${spirit.phase}/3`
      : this.mode === 'daily'
        ? 'DAILY FORECAST'
        : this.forecast.garden.toUpperCase()
    drawText(g, title, W / 2, 29, {
      align: 'center',
      color: spirit ? '#ffffff' : RAMPS.gold[4],
      outline: INK,
    })
    if (spirit?.kind === 'great-storm' && spirit.phase === 3) {
      for (let i = 0; i < 6; i++) {
        const x = W / 2 - 30 + i * 12
        shadedOrb(
          g,
          x,
          49,
          4,
          i < this.rainbowProgress ? RAINBOW_RAMPS[i]! : RAMPS.steel,
        )
      }
      drawText(
        g,
        this.rainbowProgress === 6
          ? 'RAINBOW COMPLETE'
          : 'NEXT: ' + RAINBOW_NAMES[this.rainbowProgress],
        W / 2,
        61,
        {
          align: 'center',
          color: RAMPS.cream[4],
          outline: INK,
        },
      )
      g.strokeStyle = rgba(RAMPS.gold[3], 0.65)
      g.beginPath()
      g.arc(W / 2, 85, 40, 0, Math.PI * 2)
      g.stroke()
    } else if (this.chain > 1) {
      drawText(g, this.chain + ' PETAL CHAIN', W / 2, 40, {
        align: 'center',
        color: RAMPS.pink[4],
        outline: INK,
      })
    }
    drawText(
      g,
      `S${this.season} CANS ${this.golden.toString(2).replace(/0/g, '').length}/6`,
      7,
      29,
      {
        color: RAMPS.gold[4],
        outline: INK,
      },
    )
    if (this.banner) {
      drawText(g, this.banner.text, W / 2, 92, {
        scale: 2,
        align: 'center',
        color: '#ffffff',
        outline: INK,
        shadow: RAMPS.purple[1],
      })
      if (this.banner.sub)
        drawText(g, this.banner.sub, W / 2, 112, {
          align: 'center',
          color: RAMPS.gold[3],
          outline: INK,
        })
    }
  }
}

const rainCatcher: ArcadeGameModule = {
  create: (options) => new RainCatcher(options),
}

export const create = rainCatcher.create
export default rainCatcher
