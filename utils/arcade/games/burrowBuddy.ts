// /utils/arcade/games/burrowBuddy.ts
//
// Burrow Buddy -- the Kind Robots Arcade's Dig Dug riff (conductor kr-arcade/
// t-009 game factory). Buddy, a little robot mole, tunnels through the layers
// of a garden's soil. Grumpy grubs (and, from the second garden, fire-breathing
// beetles) crawl through the tunnels; puff bubbles at them until they swell up
// and float gently away, or dig under a turnip and drop it on a whole group for
// a bonus. Two dropped turnips bring out a veggie bonus at the middle.
//
// Grubs get bored and drift through the soil as ghosts to find Buddy (ghosts
// are harmless until they settle back into a tunnel). The last grub left runs
// for the surface; let it go and the garden is still safe, but pop it for the
// points. Arrows dig, A puffs bubbles (tap or hold to keep puffing).
//
// Depth pass slice 1, "soil that moves" (conductor kr-arcade/t-106): every garden
// is a plan (utils/arcade/burrowBuddy/gardens.ts) with stones, cracked stones that
// hold bubble tools, and slump blocks: cut a block free on both sides and
// undercut it, and it slides down as one piece, carrying its turnips and stones,
// squashing the grumps under it and the ones riding on top, and setting off any
// block it frees for a chain. Grumps show their mood (calm, restless, ghost); the
// pill bug curls up when faced, the mole cricket digs its own tunnels and the
// mimic turnip bites. Two turnips bring out the next veggie on a twelve-rung
// ladder, and a five-grump crush brings out the Golden Beet. B runs the sprinkler.

import { levelCurve } from '../curve'
import { arcadeArt, drawPainted, paintedPlate } from '../paintedArt'
import { flowWater } from '../burrowBuddy/water'
import { WarmDeep } from '../burrowBuddy/finale'
import { DeepDig } from '../burrowBuddy/deepDig'
import {
  readBurrowRecords,
  type BurrowRecords,
  PATCHES_PER_SEASON,
  SEASON_NAMES,
  SHED_ITEMS,
  isSeasonStart,
  readBurrowSave,
  seasonIndex,
  shedPrice,
  type BurrowSave,
  type ShedItem,
} from '../burrowBuddy/progression'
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
  dropShadow,
  glow,
  hudPanel,
  mix,
  pixelSprite,
  rgba,
  ridge,
  shadedOrb,
  vignette,
} from '../snes'
import type { PixelSprite, Ramp } from '../snes'
import type {
  ArcadeGameInstance,
  ArcadeGameModule,
  ArcadeGameOptions,
  InputFrame,
} from '../types'
import {
  BOULDER_SPRITE,
  CRACKED_SPRITES,
  CRICKET_SPRITES,
  PILLBUG_BALL_SPRITE,
  PILLBUG_SPRITES,
  TOOL_COLOURS,
  TOOL_ICONS,
  VEGGIE_SPRITES,
  happySprite,
} from '../burrowBuddy/art'
import {
  BURROW_CURVES,
  COLS,
  GRUMP_KINDS,
  ROWS,
  TOOL_KINDS,
  cellKey,
  gardenFor,
  inPatch,
  parseGarden,
} from '../burrowBuddy/gardens'
import type {
  Cell,
  GardenPlan,
  GrumpKind,
  ToolKind,
} from '../burrowBuddy/gardens'
import {
  CHAIN_WINDOW,
  CRACK_PUSH,
  CREAK_TICKS,
  CRICKET_DIG,
  CURL_RANGE,
  CURL_REST,
  CURL_TICKS,
  GOLDEN_BEET,
  GOLDEN_BEET_CRUSH,
  GRUMPS,
  HEADLAMP_RADIUS,
  LAMP_RADIUS,
  MIMIC_AWAKE,
  MIMIC_BLINK,
  MIMIC_BLINK_EVERY,
  MIMIC_POINTS,
  MIMIC_RANGE,
  SLUMP_FALL,
  SPRAY_TICKS,
  SPRINKLER_REACH,
  TOOLS,
  VEGGIE_LADDER,
  crushBonus,
  leadingCells,
  moodFor,
  popAt,
  puffStats,
  slumpBonus,
  slumpFree,
  topCells,
  undercut,
  veggieForGarden,
} from '../burrowBuddy/rules'
import type { Mood, SlumpWorld, Veggie } from '../burrowBuddy/rules'
import {
  BOSS_HINTS,
  BOSS_NAMES,
  bossArena,
  bossForGarden,
  kettleCharge,
  kettleSteam,
  newSeasonBoss,
  queenSurfaced,
  type SeasonBoss,
  type SeasonBossKind,
} from '../burrowBuddy/bosses'

export { BURROW_CURVES, VEGGIE_LADDER, veggieForGarden }

const T = 16
const FY = 20
const W = COLS * T
const H = FY + ROWS * T + 18

const WALK_SPEED = 1 / 9
const DIG_SPEED = 1 / 15
const PUMP_REPEAT = 12
const DEFLATE_TICKS = 50
const GHOST_MIN = 70
const START_LIVES = 3
const DEATH_TICKS = 100
const LEVEL_CLEAR_TICKS = 140
const EXTRA_EVERY = 20_000
const DIG_POINTS = 10

type Dir = 0 | 1 | 2 | 3
const DX = [0, 1, 0, -1]
const DY = [-1, 0, 1, 0]

type Mover = { tx: number; ty: number; nx: number; ny: number; p: number }
type Enemy = {
  kind: GrumpKind
  m: Mover
  spawn: { tx: number; ty: number }
  facing: Dir
  ghost: boolean
  gx: number
  gy: number
  ghostTicks: number
  ghostTimer: number
  inflate: number
  deflate: number
  fleeing: boolean
  fireCooldown: number
  fireWarn: number
  fire: number
  /** Pill bug: ticks left curled up, then ticks before it can curl again. */
  curl: number
  curlRest: number
  /** Mole cricket: the dirt-spray tell, then the cells it still means to dig. */
  spray: number
  digLeft: number
  /** Mimic turnip: ticks left awake (0 while it pretends to be a turnip). */
  awake: number
  winterClock: number
  surfacing: Cell | null
  segments: number
  trail: Cell[]
  crew: number | null
  queen: boolean
  chewTarget: Cell | null
}
type Stone = { cracked: ToolKind | null; push: number }
type Slump = {
  cells: Cell[]
  state: 'held' | 'creak' | 'fall'
  t: number
  drop: number
  chain: number
  crushed: number
  riders: { kind: GrumpKind; x: number; y: number }[]
}
type Turnip = {
  tx: number
  ty: number
  state: 'idle' | 'wobble' | 'fall' | 'broken'
  t: number
  drop: number
  crushed: number
}
type Floater = { x: number; y: number; text: string; life: number }
type Particle = {
  x: number
  y: number
  vx: number
  vy: number
  life: number
  color: string
}
type Floating = { x: number; y: number; life: number; kind: GrumpKind }

function centre(tx: number, ty: number) {
  return { x: tx * T + T / 2, y: FY + ty * T + T / 2 }
}

function at(m: Mover) {
  return {
    x: (m.tx + (m.nx - m.tx) * m.p) * T + T / 2,
    y: FY + (m.ty + (m.ny - m.ty) * m.p) * T + T / 2,
  }
}

function moving(m: Mover): boolean {
  return m.nx !== m.tx || m.ny !== m.ty
}

function depthPoints(row: number): number {
  if (row <= 3) return 200
  if (row <= 6) return 300
  if (row <= 9) return 400
  return 500
}

// --- 16-bit art (utils/arcade/snes.ts) -------------------------------------------

/** The soil's four strata start on the rows where a pop's depth points step up. */
const BAND_ROWS = [1, 4, 7, 10] as const
const SURFACE_Y = FY + T
const FIELD_BOTTOM = FY + ROWS * T

type SoilSet = readonly [Ramp, Ramp, Ramp, Ramp]

const TOPSOIL: Ramp = [
  RAMPS.earth[1],
  RAMPS.earth[2],
  mix(RAMPS.earth[3], RAMPS.gold[2], 0.3),
  mix(RAMPS.earth[4], RAMPS.gold[3], 0.45),
  RAMPS.gold[4],
]
const CLAY: Ramp = [
  RAMPS.rust[0],
  RAMPS.rust[1],
  mix(RAMPS.rust[2], RAMPS.earth[2], 0.35),
  RAMPS.rust[3],
  RAMPS.rust[4],
]
const BEDROCK: Ramp = [
  RAMPS.night[1],
  mix(RAMPS.purple[0], RAMPS.earth[0], 0.3),
  mix(RAMPS.purple[1], RAMPS.earth[1], 0.35),
  mix(RAMPS.purple[2], RAMPS.earth[3], 0.3),
  RAMPS.purple[3],
]
const SAND: Ramp = [
  RAMPS.cream[0],
  mix(RAMPS.cream[0], RAMPS.cream[1], 0.5),
  RAMPS.cream[1],
  mix(RAMPS.cream[1], RAMPS.cream[2], 0.6),
  RAMPS.cream[3],
]
const DEEP_TEAL: Ramp = [
  RAMPS.night[1],
  RAMPS.teal[0],
  mix(RAMPS.teal[0], RAMPS.teal[1], 0.6),
  RAMPS.teal[1],
  RAMPS.teal[2],
]

/** Each garden digs through a different patch: the soil sets cycle by level. */
const SOIL_SETS: readonly SoilSet[] = [
  [TOPSOIL, RAMPS.earth, CLAY, BEDROCK],
  [SAND, CLAY, RAMPS.earth, DEEP_TEAL],
  [TOPSOIL, CLAY, BEDROCK, DEEP_TEAL],
  [RAMPS.earth, RAMPS.ember, TOPSOIL, BEDROCK],
  [RAMPS.sky, RAMPS.water, DEEP_TEAL, BEDROCK],
]

/** Shades a tunnel wears in each stratum: dark channels with lit lips. */
type TunnelTones = {
  ceil: string
  mid: string
  floor: string
  wall: string
  lip: string
  rim: string
}
const TUNNEL_TONES: readonly (readonly TunnelTones[])[] = SOIL_SETS.map((set) =>
  set.map((r) => ({
    ceil: mix(INK, r[0], 0.25),
    mid: mix(INK, r[0], 0.6),
    floor: mix(r[0], r[1], 0.6),
    wall: r[0],
    lip: r[3],
    rim: mix(INK, r[0], 0.4),
  })),
)

/** Wavy seams between strata, a few pixels either side of the band row. */
const SEAMS = [1, 2, 3].map((i) => ridge(70 + i, W, 5, 1).map((h) => h - 2))
const STRATA = ridge(91, W, 6, 1)

function bandAt(x: number, y: number): number {
  let band = 0
  for (let i = 1; i < 4; i++) {
    if (y >= FY + BAND_ROWS[i]! * T + SEAMS[i - 1]![x]!) band = i
  }
  return band
}

function bandTop(band: number, x: number): number {
  return band === 0
    ? SURFACE_Y
    : FY + BAND_ROWS[band]! * T + SEAMS[band - 1]![x]!
}

function bandBottom(band: number, x: number): number {
  return band === 3 ? FIELD_BOTTOM : bandTop(band + 1, x)
}

function soilHash(x: number, y: number): number {
  const n = Math.sin(x * 127.1 + y * 311.7) * 43758.5453
  return n - Math.floor(n)
}

function soilColour(set: SoilSet, x: number, y: number): string {
  const band = bandAt(x, y)
  const r = set[band]!
  const d = y - bandTop(band, x)
  const u = bandBottom(band, x) - 1 - y
  const checker = (x + y) & 1
  if (band > 0 && d === 0) return r[3]
  if (band > 0 && d === 1) return checker ? r[3] : r[2]
  if (band === 0 && d < 2) return r[1]
  if (band === 0 && d === 2) return checker ? r[1] : r[2]
  if (u === 0) return r[1]
  if (u === 1) return checker ? r[1] : r[2]
  const s = (y + STRATA[x]! + band * 3) % 10
  if (s === 0) return checker ? r[1] : r[2]
  if (s === 1) return r[1]
  if (s === 2) return checker ? r[3] : r[2]
  const n = soilHash(x, y)
  if (n < 0.05) return r[1]
  if (n > 0.95) return r[3]
  return r[2]
}

/** Paint a row of pixels from `colourAt` as runs of fillRect (null leaves the pixel alone). */
function paintRow(
  g: CanvasRenderingContext2D,
  y: number,
  colourAt: (x: number) => string | null,
) {
  let x = 0
  while (x < W) {
    const colour = colourAt(x)
    let run = 1
    while (x + run < W && colourAt(x + run) === colour) run++
    if (colour) {
      g.fillStyle = colour
      g.fillRect(x, y, run, 1)
    }
    x += run
  }
}

/** A canvas for state that changes now and then (null headless, where callers paint direct). */
function makeCanvas(w: number, h: number): HTMLCanvasElement | null {
  if (typeof document === 'undefined') return null
  const canvas = document.createElement('canvas')
  canvas.width = w
  canvas.height = h
  return canvas.getContext('2d') ? canvas : null
}

/**
 * Rows for a shaded pixel sphere of radius r, lit from the upper left: palette letters '0' (deep
 * shadow) to '4' (highlight). The puffed-up grubs and beetles are drawn from these.
 */
function orbRows(r: number): string[][] {
  const size = r * 2 + 1
  const lx = -0.45
  const ly = -0.6
  const lz = 0.66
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
      const l = nx * lx + ny * ly + Math.sqrt(1 - d) * lz
      row.push(
        l > 0.92 ? '4' : l > 0.68 ? '3' : l > 0.3 ? '2' : l > -0.05 ? '1' : '0',
      )
    }
    rows.push(row)
  }
  return rows
}

function stamp(grid: string[][], x: number, y: number, art: readonly string[]) {
  art.forEach((line, dy) => {
    for (let dx = 0; dx < line.length; dx++) {
      const ch = line[dx]!
      const row = grid[y + dy]
      if (ch !== ' ' && row && x + dx >= 0 && x + dx < row.length)
        row[x + dx] = ch
    }
  })
}

const BUDDY_PALETTE = {
  h: RAMPS.teal[4],
  L: RAMPS.teal[3],
  T: RAMPS.teal[2],
  t: RAMPS.teal[1],
  d: RAMPS.teal[0],
  G: RAMPS.gold[3],
  g: RAMPS.gold[2],
  o: RAMPS.gold[1],
  n: RAMPS.pink[3],
  N: RAMPS.pink[2],
  w: '#ffffff',
  k: INK,
  c: RAMPS.cream[3],
  C: RAMPS.cream[1],
  s: RAMPS.steel[2],
  S: RAMPS.steel[3],
}
const BUDDY_SIDE = [
  '...LL..LL....',
  '..LhhLLhhL...',
  '.GLhLLLLLLT..',
  'GgLhLLLLwwkT.',
  'GgLLLLLLwkkTT',
  'ogTLLLLLTTTnN',
  '.tTLLLLTTTtNN',
  '.tTTTTTTTTtt.',
  '..tTTTTTTtcc.',
  '..dtttttdcCc.',
]
const BUDDY_FRONT = [
  '.LL......LL.',
  'LhhLGGGGLLLT',
  'GhLLLLLLLLTG',
  'GgLwwLLwwLtg',
  'GgLkkLLkkLtg',
  'ogLLLnNLLTto',
  '.tTLLNNLLTt.',
  '.tTTTTTTTTt.',
  'cCtTTTTTTtCc',
  '.cdttttttdc.',
]
const BUDDY_BACK = [
  '.LL......LL.',
  'LhhLGGGGLLLT',
  'GhLLLLLLLLTG',
  'GgLhLLLLLLtg',
  'GgLLLsSsLTtg',
  'ogLLLSssLTto',
  '.tTLLLLLLTt.',
  '.tTTTTTTTTt.',
  'cCtTTTTTTtCc',
  '.cdttttttdc.',
]
const BUDDY_SIDE_LEGS = [
  ['..dd....dd...', '.sS....sS....'],
  ['...dd..dd....', '...sS.sS.....'],
] as const
const BUDDY_FRONT_LEGS = [
  ['..dd....dd..', '..sS....sS..'],
  ['..dd....dd..', '.sS......sS.'],
] as const
const buddyFrames = (
  body: readonly string[],
  legs: readonly (readonly string[])[],
) =>
  [
    pixelSprite([...body, ...legs[0]!], BUDDY_PALETTE),
    pixelSprite([...body, ...legs[1]!], BUDDY_PALETTE),
  ] as const
const BUDDY_SPRITES = {
  side: buddyFrames(BUDDY_SIDE, BUDDY_SIDE_LEGS),
  front: buddyFrames(BUDDY_FRONT, BUDDY_FRONT_LEGS),
  back: buddyFrames(BUDDY_BACK, BUDDY_FRONT_LEGS),
}
const LIFE_SPRITE = pixelSprite(
  ['.L....L.', 'LhLLLLLT', 'GLwkLwkG', 'oLLnNLTo', '.tTNNTt.', '..tttt..'],
  BUDDY_PALETTE,
)

const GRUB_PALETTE = {
  h: RAMPS.pink[4],
  H: RAMPS.pink[3],
  P: RAMPS.pink[2],
  p: RAMPS.pink[1],
  d: RAMPS.pink[0],
  Y: RAMPS.gold[3],
  y: RAMPS.gold[2],
  w: '#ffffff',
  k: INK,
}
const GRUB_BODY = [
  '....HHHPp...',
  '..HhhHPPPPp.',
  '.HhHPPPPPPPp',
  '.HHPPYYYYYYp',
  'pPPPYwwYwwYp',
  'pPPPYwkYwkYp',
  'pPPPPyYYyYYp',
  'dpPPPPPPPPpd',
  '.dpPPPPPPpd.',
  '..ddppppdd..',
]
const grubFrames = (palette: Record<string, string>) =>
  [
    pixelSprite([...GRUB_BODY, '..dd...dd...'], palette),
    pixelSprite([...GRUB_BODY, '...dd.dd....'], palette),
  ] as const
const GRUB_SPRITES = grubFrames(GRUB_PALETTE)
/** A restless grub flushes ember-red: it is about to ghost through the soil. */
const GRUB_RESTLESS_SPRITES = grubFrames({
  ...GRUB_PALETTE,
  h: RAMPS.ember[4],
  H: RAMPS.ember[3],
  P: RAMPS.ember[2],
  p: RAMPS.ember[1],
  d: RAMPS.ember[0],
})

const beetlePalette = (shell: Ramp) => ({
  h: shell[4],
  L: shell[3],
  M: shell[2],
  m: shell[1],
  d: shell[0],
  G: RAMPS.purple[2],
  g: RAMPS.purple[1],
  e: RAMPS.gold[4],
  a: RAMPS.cream[2],
  l: RAMPS.purple[0],
  k: INK,
})
const BEETLE_BODY = [
  '....hhLL......',
  '..hhLLLLMm....',
  '.hLLhLMMMMm...',
  'hLLLMMMMMMmGG.',
  'LLMMMMhMMMmGeG',
  'MMMMMMMMMmGGGa',
  'mMMMMMMMmmGGa.',
  'dmmmmmmmmdgg..',
]
const BEETLE_LEGS = [
  ['.l..l..l......', 'l..l..l.......'],
  ['..l..l..l.....', '...l..l..l....'],
] as const
const beetleFrames = (shell: Ramp) =>
  [
    pixelSprite([...BEETLE_BODY, ...BEETLE_LEGS[0]], beetlePalette(shell)),
    pixelSprite([...BEETLE_BODY, ...BEETLE_LEGS[1]], beetlePalette(shell)),
  ] as const
const BEETLE_SPRITES = beetleFrames(RAMPS.leaf)
const BEETLE_RESTLESS_SPRITES = beetleFrames(RAMPS.gold)
const BEETLE_HOT_SPRITES = beetleFrames(RAMPS.ember)

const snailFrames = (shell: Ramp) => [
  pixelSprite(
    [
      '..HHH......',
      '.HMMMH.....',
      'HMLLMH...e.',
      'HMLMMH..ek.',
      '.HMMHLLLLe.',
      '..LLLLLLLL.',
    ],
    { H: shell[3], M: shell[2], L: RAMPS.teal[3], e: RAMPS.gold[4], k: INK },
  ),
  pixelSprite(
    [
      '..HHH......',
      '.HMMMH...e.',
      'HMLLMH..ek.',
      'HMLMMH...e.',
      '.HMMHLLLLL.',
      '..LLLLLLL..',
    ],
    { H: shell[3], M: shell[2], L: RAMPS.teal[3], e: RAMPS.gold[4], k: INK },
  ),
]
const fireflyFrames = (abdomen: string) => [
  pixelSprite(
    [
      '.ww...ww.',
      'wwW...Www',
      '.Ww.e.wW.',
      '...kkk...',
      '..kLLLk..',
      '...LLL...',
    ],
    {
      w: RAMPS.water[2],
      W: RAMPS.water[4],
      e: RAMPS.cream[4],
      k: INK,
      L: abdomen,
    },
  ),
  pixelSprite(
    [
      '.........',
      '..ww.ww..',
      '.wwWeWww.',
      '...kkk...',
      '..kLLLk..',
      '...LLL...',
    ],
    {
      w: RAMPS.water[2],
      W: RAMPS.water[4],
      e: RAMPS.cream[4],
      k: INK,
      L: abdomen,
    },
  ),
]

/** Each grump's walk frames in its calm and restless colours. */
const frostSpiderFrames = (ramp: Ramp) =>
  ['..d.d.d..dC..', '.d.d.d...d.C.'].map((legs) =>
    pixelSprite(
      [
        '..h.....h....',
        '.d.h...h.d...',
        '..hHHHHHh....',
        'dhHhHHhHhd...',
        '.hHwhHwhHh...',
        'd.hHHHHHh.d..',
        '..dhhhhd.....',
        legs,
      ],
      { d: ramp[1], h: ramp[2], H: ramp[4], w: '#ffffff', C: INK },
    ),
  )
const snowVoleFrames = (ramp: Ramp) =>
  ['..d..d...d...', '...d...d..d..'].map((feet) =>
    pixelSprite(
      [
        '....hh.hh....',
        '...hHHhHHh...',
        '..hHHHHHHHh..',
        '.hHHwHHwHHhd.',
        'dhHHHdHdHHhd.',
        '.hHHHHHHHhd..',
        '..dhhhhhh....',
        feet,
      ],
      { d: ramp[1], h: ramp[2], H: ramp[4], w: '#ffffff' },
    ),
  )

const termiteFrames = (ramp: Ramp) =>
  ['.d.d.d...', '..d.d.d..'].map((feet) =>
    pixelSprite(
      ['..d...d..', '.dhhhd...', 'dhHHhHhd.', '.hHkHHhd.', '..dhhhd..', feet],
      { d: ramp[1], h: ramp[2], H: ramp[4], k: INK },
    ),
  )

const MOOD_SPRITES: Record<
  Exclude<GrumpKind, 'mimic'>,
  { calm: readonly PixelSprite[]; restless: readonly PixelSprite[] }
> = {
  grub: { calm: GRUB_SPRITES, restless: GRUB_RESTLESS_SPRITES },
  beetle: { calm: BEETLE_SPRITES, restless: BEETLE_RESTLESS_SPRITES },
  pillbug: PILLBUG_SPRITES,
  cricket: CRICKET_SPRITES,
  snail: { calm: snailFrames(RAMPS.earth), restless: snailFrames(RAMPS.ember) },
  firefly: {
    calm: fireflyFrames(RAMPS.gold[3]),
    restless: fireflyFrames(RAMPS.gold[4]),
  },
  spider: {
    calm: frostSpiderFrames(RAMPS.sky),
    restless: frostSpiderFrames(RAMPS.purple),
  },
  vole: {
    calm: snowVoleFrames(RAMPS.steel),
    restless: snowVoleFrames(RAMPS.water),
  },
  rootworm: { calm: GRUB_SPRITES, restless: GRUB_RESTLESS_SPRITES },
  termite: {
    calm: termiteFrames(RAMPS.earth),
    restless: termiteFrames(RAMPS.gold),
  },
}

const PUFF_SHELLS: Record<GrumpKind, Ramp> = {
  grub: RAMPS.pink,
  beetle: RAMPS.leaf,
  pillbug: RAMPS.steel,
  cricket: RAMPS.earth,
  mimic: RAMPS.purple,
  snail: RAMPS.earth,
  firefly: RAMPS.gold,
  spider: RAMPS.sky,
  vole: RAMPS.steel,
  rootworm: RAMPS.leaf,
  termite: RAMPS.earth,
}

/** A grump pumped up to stage 1..3: a shaded sphere with a face that worries more. */
function puffedSprite(kind: GrumpKind, stage: number): PixelSprite {
  const r = Math.round(6 + stage * 2.2)
  const grid = orbRows(r)
  const ex = Math.round(r * 0.42)
  const ey = r - Math.round(r * 0.25)
  if (kind !== 'beetle') {
    const goggle =
      stage < 3
        ? ['YYY', 'YkY', 'YYY']
        : ['.YYY.', 'YwwwY', 'YwkwY', 'YwwwY', '.YYY.']
    const o = Math.floor(goggle.length / 2)
    stamp(grid, r - ex - o, ey - o, goggle)
    stamp(grid, r + ex - o, ey - o, goggle)
    stamp(grid, r - 1, r + Math.round(r * 0.4), ['.k.', 'k.k', '.k.'])
    if (kind === 'pillbug')
      for (let x = 3; x < r * 2 - 2; x += 3) stamp(grid, x, 2, ['k', 'k'])
    if (kind === 'mimic') stamp(grid, r - 2, 0, ['h.h.h', '.hhh.'])
  } else {
    stamp(grid, r + ex - 1, ey - 1, ['GGG', 'GeG', 'GGG'])
    for (let y = 2; y < r; y += 2) stamp(grid, r - 1, y, ['h'])
    stamp(grid, r * 2 - 1, r, ['a', 'a'])
  }
  const ramp = PUFF_SHELLS[kind]
  const shell = [ramp[1], ramp[2], ramp[3], ramp[4], '#ffffff'] as const
  return pixelSprite(
    grid.map((row) => row.join('')),
    {
      '0': shell[0],
      '1': shell[1],
      '2': shell[2],
      '3': shell[3],
      '4': shell[4],
      Y: RAMPS.gold[3],
      w: '#ffffff',
      k: INK,
      G: RAMPS.purple[1],
      e: RAMPS.gold[4],
      h: RAMPS.leaf[0],
      a: RAMPS.cream[2],
    },
  )
}
const PUFFED_SPRITES = Object.fromEntries(
  GRUMP_KINDS.map((kind) => [
    kind,
    [1, 2, 3].map((s) => puffedSprite(kind, s)),
  ]),
) as Record<GrumpKind, PixelSprite[]>

const GHOST_SPRITE = pixelSprite(
  ['.YYY.YYY.', 'YwwkYwwkY', 'YwwkYwwkY', '.YYY.YYY.'],
  { Y: RAMPS.purple[3], w: '#ffffff', k: INK },
)

const HAPPY_SPRITES: Record<GrumpKind, PixelSprite> = {
  grub: pixelSprite(
    ['.HHPp.', 'HhPPPp', 'PkPPkp', 'PPPPPp', 'pkkkpd', '.pppd.'],
    GRUB_PALETTE,
  ),
  beetle: pixelSprite(
    ['.hLLM.', 'hLMMMm', 'MkMMkm', 'MMMMMm', 'mkkkmd', '.mmmd.'],
    beetlePalette(RAMPS.leaf),
  ),
  pillbug: happySprite(RAMPS.steel),
  cricket: happySprite(RAMPS.earth),
  mimic: happySprite(RAMPS.purple),
  snail: happySprite(RAMPS.teal),
  firefly: happySprite(RAMPS.gold),
  spider: happySprite(RAMPS.sky),
  vole: happySprite(RAMPS.steel),
  rootworm: happySprite(RAMPS.leaf),
  termite: happySprite(RAMPS.earth),
}

const TURNIP_ROWS = [
  '...l..L..l..',
  '..lL.LLL.Ll.',
  '...lLLLLLl..',
  '....dLLd....',
  '...qPPPPq...',
  '.qPhPPPPPPq.',
  'pPhPPPPPPPPq',
  'pPPPPPPPPPpq',
  'cWwppppppwwc',
  'WwwwwwwwwwwC',
  '.Wwwwwwwwwc.',
  '..cwwwwwcC..',
  '...ccwwcC...',
  '.....cC.....',
  '.....C......',
]
const TURNIP_PALETTE = {
  l: RAMPS.leaf[2],
  L: RAMPS.leaf[3],
  d: RAMPS.leaf[1],
  h: RAMPS.purple[4],
  P: RAMPS.purple[3],
  p: RAMPS.purple[2],
  q: RAMPS.purple[1],
  W: RAMPS.cream[4],
  w: RAMPS.cream[3],
  c: RAMPS.cream[2],
  C: RAMPS.cream[1],
}
const TURNIP_SPRITE = pixelSprite(TURNIP_ROWS, TURNIP_PALETTE)

/** Painted gameplay art (kr-arcade t-192); every draw falls back to the code-drawn art. */
export const BURROW_BUDDY_PAINTED = {
  soilSpring: arcadeArt('burrow-buddy', 'soil-spring'),
  soilAutumn: arcadeArt('burrow-buddy', 'soil-autumn'),
  soilWinter: arcadeArt('burrow-buddy', 'soil-winter'),
  buddy: arcadeArt('burrow-buddy', 'buddy'),
  grub: arcadeArt('burrow-buddy', 'grub'),
  beetle: arcadeArt('burrow-buddy', 'beetle'),
  turnip: arcadeArt('burrow-buddy', 'turnip'),
} as const
const PAINTED = BURROW_BUDDY_PAINTED
/** Painted sprites carry a margin round the subject; their box is this much wider than one tile. */
const PAINTED_BOX = 16 * 1.45
const SPRITE = { sprite: true, fit: 'contain' } as const
/** The share of a painted soil plate above its soil: the strip of sky and garden. */
const SOIL_ART_SKY = 0.24
const TURNIP_BROKEN = pixelSprite(
  TURNIP_ROWS.map((row) => `${row.slice(0, 6)}...${row.slice(6)}`),
  TURNIP_PALETTE,
)

/** The mimic turnip: a turnip until its eyes open (the tell), then a toothy grin when awake. */
const mimicRows = (eyes: boolean, grin: boolean) =>
  TURNIP_ROWS.map((row, y) => {
    if (eyes && y === 6) return 'pPhEkPPEkPPq'
    if (grin && y === 5) return '.qPkPPPPkPq.'
    if (grin && y === 9) return 'WwkEkEkEkEwC'
    return row
  })
const MIMIC_PALETTE = { ...TURNIP_PALETTE, E: '#ffffff', k: INK }
const MIMIC_SPRITES = {
  blink: pixelSprite(mimicRows(true, false), MIMIC_PALETTE),
  awake: pixelSprite(mimicRows(true, true), MIMIC_PALETTE),
}

const BUBBLE_SPRITES = [
  pixelSprite(
    ['wW.', 'WWB', '.BB'],
    {
      w: '#ffffff',
      W: RAMPS.water[3],
      B: RAMPS.water[2],
    },
    { outline: RAMPS.water[0] },
  ),
  pixelSprite(
    ['.wWW.', 'wWWWB', 'WWWBB', 'WWBBb', '.Bbb.'],
    {
      w: '#ffffff',
      W: RAMPS.water[3],
      B: RAMPS.water[2],
      b: RAMPS.water[1],
    },
    { outline: RAMPS.water[0] },
  ),
] as const

const flowerSprite = (petal: Ramp) =>
  pixelSprite(['.H.h.', 'HhYhp', '.hpp.', '..l..', '.Ll..', '..l..'], {
    H: petal[4],
    h: petal[3],
    p: petal[2],
    Y: RAMPS.gold[4],
    l: RAMPS.leaf[2],
    L: RAMPS.leaf[3],
  })
const FLOWER_SPRITES = [
  flowerSprite(RAMPS.pink),
  flowerSprite(RAMPS.gold),
  flowerSprite(RAMPS.purple),
  flowerSprite(RAMPS.teal),
] as const

const STONE_PALETTE = {
  h: RAMPS.steel[4],
  L: RAMPS.steel[3],
  M: RAMPS.steel[2],
  m: RAMPS.steel[1],
}
const STONE_SPRITES = [
  pixelSprite(['hL.', 'LMm', '.mm'], STONE_PALETTE),
  pixelSprite(['.hLL.', 'hLMMm', 'LMMmm', '.mmm.'], STONE_PALETTE),
  pixelSprite(['hLM', 'Mmm'], STONE_PALETTE),
] as const
const BONE_SPRITE = pixelSprite(['W..W', '.WwC', 'CwW.', 'C..C'], {
  W: RAMPS.cream[4],
  w: RAMPS.cream[3],
  C: RAMPS.cream[2],
})
const GEM_SPRITE = pixelSprite(['.h.', 'hLM', '.m.'], {
  h: '#ffffff',
  L: RAMPS.teal[3],
  M: RAMPS.teal[2],
  m: RAMPS.teal[1],
})

const CLOUDS = [
  { x: 92, y: 9, size: 4.5, speed: 0.05 },
  { x: 168, y: 6, size: 3.5, speed: 0.035 },
  { x: 250, y: 11, size: 5, speed: 0.06 },
] as const
const HILLS = ridge(57, W, 9, 4)
const HEDGE = ridge(58, W, 5, 2)

class BurrowBuddy implements ArcadeGameInstance {
  score = 0
  level = 1
  lives = START_LIVES
  over = false

  private rng: () => number
  private sound: ArcadeGameOptions['sound']
  private demo: boolean
  private hiScore: number

  private tick = 0
  private levelTick = 0
  private dug = new Uint8Array(COLS * ROWS)
  private links = new Set<number>()
  /** Bumped on every change to the soil, so the cached ground knows to repaint. */
  private soilVersion = 0
  private plan!: GardenPlan
  private remainingTargets: Cell[] = []
  private carryingSeed = false
  private litLanterns = new Set<number>()
  private slime = new Map<number, number>()
  private iceWebs = new Map<number, number>()
  private worm: Cell | null = null
  private escorting = false
  private lastEscortTile: Cell | null = null
  private start = { tx: 7, ty: 6 }
  private stones = new Map<number, Stone>()
  private slumps: Slump[] = []
  private slumpAt = new Map<number, Slump>()
  /** The last slump to move, for a short while: a block it frees joins its chain. */
  private slumpEcho = { ticks: 0, chain: 0 }
  /** What the last slump to land squashed and paid. */
  lastSlump: { crushed: number; chain: number; bonus: number } | null = null
  /** Ticks left on each timed bubble tool (the headlamp lasts the garden, at -1). */
  private tools: Record<ToolKind, number> = {
    wide: 0,
    long: 0,
    quick: 0,
    drill: 0,
    headlamp: 0,
    sprinkler: 0,
  }
  private spray: {
    x0: number
    y0: number
    x1: number
    y1: number
    t: number
  } | null = null
  private player: Mover = { tx: 7, ty: 6, nx: 7, ny: 6, p: 0 }
  private facing: Dir = 2
  private pumpTarget: Enemy | null = null
  /** With Wide Puff, the second grump in the line puffs up along with the first. */
  private pumpExtra: Enemy | null = null
  private pumpCooldown = 0
  private seats = 1
  private activeSeat = 0
  private resetSeatsAfterSwap = false
  private partner: ReturnType<BurrowBuddy['seatState']> | null = null
  private stream: {
    x0: number
    y0: number
    x1: number
    y1: number
    t: number
  } | null = null
  private enemies: Enemy[] = []
  private turnips: Turnip[] = []
  private dropped = 0
  private veggie: { ticks: number; prize: Veggie } | null = null
  private dead = 0
  private levelClear = 0
  private boss: SeasonBoss | null = null
  private bossDefeated = false
  private deep: WarmDeep | null = null
  private deepRoute: WarmDeep | null = null
  private golden = 0
  private year = 1
  private ending: 'normal' | 'true' | null = null
  private cleanDig = true
  private greenhouseVeggies: Array<{ at: Cell; prize: Veggie }> = []
  private bossTurnips = new WeakSet<Turnip>()
  private seeds = 0
  private restored = 0
  private gloves = 0
  private startingTool = false
  private extraTurnip = false
  private mapHint = false
  private shed = false
  private shedChoice = 0
  private interactiveShed: boolean
  private checkpointSave?: BurrowSave
  private records: BurrowRecords = readBurrowRecords(null)
  private mode: 'year' | 'deep' | 'trial' = 'year'
  private modeMenu = false
  private modeChoice = 0
  private recordsMenu: 'trial' | 'medals' | null = null
  private gardenChoice = 1
  private deepDig: DeepDig | null = null
  private trialTicks = 0
  private bigCrush = false
  private nextExtra = EXTRA_EVERY
  private floating: Floating[] = []
  private floaters: Floater[] = []
  private particles: Particle[] = []
  private banner: { text: string; sub?: string; ticks: number } | null = null
  // Cosmetic sparkles roll their own dice, so the game's seeded rng is untouched.
  private fx = new Sparkles()
  private fxRng = backdropRng(67)
  /** The soil with every tunnel dug so far, repainted only when the dig changes. */
  private ground: HTMLCanvasElement | null | undefined = undefined
  private groundKey = ''
  private mask = new Uint8Array(W * H)
  private lastFlip = new WeakMap<Enemy, boolean>()

  constructor(options: ArcadeGameOptions) {
    this.rng = options.rng
    this.sound = options.sound
    this.demo = options.demo
    this.seats = options.players === 2 && !options.demo ? 2 : 1
    this.hiScore = options.hiScore
    this.interactiveShed = !options.demo && options.selectScreen === true
    const saved = this.demo ? null : readBurrowSave(options.resume)
    this.records = readBurrowRecords(
      !this.demo && options.resume && typeof options.resume === 'object'
        ? (options.resume as BurrowSave).records
        : null,
      saved ? Math.min(24, saved.garden - 1) : 0,
    )
    if (saved) {
      this.score = saved.score
      this.lives = saved.lives
      this.seeds = saved.seeds
      this.restored = saved.garden - 1
      this.gloves = saved.gloves
      this.mapHint = saved.hint
      this.golden = saved.golden ?? 0
      this.year = saved.year ?? 1
      this.nextExtra = (Math.floor(this.score / EXTRA_EVERY) + 1) * EXTRA_EVERY
    }
    this.startLevel(saved?.garden ?? 1)
    this.startingTool = saved?.tool ?? false
    this.extraTurnip = saved?.turnip ?? false
    this.shed = this.interactiveShed && saved?.shed === true
    this.saveCheckpoint()
    if (!this.shed) this.applyShedSupplies()
    if (saved?.ending) {
      this.ending = saved.ending
      this.deep = null
      this.shed = false
      this.checkpointSave = saved
    }
    this.modeMenu = this.interactiveShed && !this.shed && !this.ending
  }

  get save(): BurrowSave | undefined {
    if (this.demo || !this.checkpointSave) return undefined
    return {
      ...this.checkpointSave,
      ...(this.records.cleared ||
      this.records.medals.some(Boolean) ||
      this.records.times.some(Boolean)
        ? {
            records: {
              cleared: this.records.cleared,
              medals: [...this.records.medals],
              times: [...this.records.times],
            },
          }
        : {}),
    }
  }

  get scoreBoard(): string | null {
    return this.mode === 'deep' ? 'burrow-buddy' : null
  }

  private startDeepDig() {
    this.mode = 'deep'
    this.modeMenu = false
    this.recordsMenu = null
    this.setPlayers(1)
    this.deepDig = new DeepDig(this.rng)
    this.score = 0
    this.lives = 1
    this.level = 1
  }

  private startTrial(garden: number) {
    if (garden < 1 || garden > this.records.cleared) return
    this.mode = 'trial'
    this.modeMenu = false
    this.recordsMenu = null
    this.setPlayers(1)
    this.score = 0
    this.lives = START_LIVES
    this.seeds = 0
    this.golden = 0
    this.year = 1
    this.gloves = 0
    this.mapHint = false
    this.shed = false
    this.startingTool = false
    this.extraTurnip = false
    for (const tool of TOOL_KINDS) this.tools[tool] = 0
    this.nextExtra = EXTRA_EVERY
    this.trialTicks = 0
    this.startLevel(garden)
  }

  private updateModeMenu(input: InputFrame) {
    if (this.recordsMenu) {
      if (input.pressed.b) {
        this.recordsMenu = null
        return
      }
      if (input.pressed.up || input.pressed.down) {
        this.gardenChoice =
          ((this.gardenChoice - 1 + (input.pressed.up ? 23 : 1)) % 24) + 1
      }
      if (
        this.recordsMenu === 'trial' &&
        (input.pressed.a || input.pressed.start)
      )
        this.startTrial(this.gardenChoice)
      else if (this.recordsMenu === 'medals' && input.pressed.a)
        this.recordsMenu = null
      return
    }
    if (input.pressed.up || input.pressed.down)
      this.modeChoice = (this.modeChoice + (input.pressed.up ? 3 : 1)) % 4
    if (!input.pressed.a && !input.pressed.start) return
    if (this.modeChoice === 0) this.modeMenu = false
    else if (this.modeChoice === 1) this.startDeepDig()
    else {
      this.recordsMenu = this.modeChoice === 2 ? 'trial' : 'medals'
      this.gardenChoice = 1
    }
  }

  get menuOpen(): boolean {
    return this.shed || this.modeMenu
  }

  get touchActions() {
    return this.shed ? { a: 'BUY', b: 'LEAVE' } : undefined
  }

  private saveCheckpoint() {
    if (this.demo || this.mode !== 'year' || !isSeasonStart(this.level)) return
    this.checkpointSave = {
      v: 1,
      garden: this.level,
      score: Math.min(5_000_000, this.score),
      lives: Math.max(1, Math.min(99, this.lives)),
      seeds: this.seeds,
      gloves: this.gloves,
      tool: this.startingTool,
      turnip: this.extraTurnip,
      hint: this.mapHint,
      shed: this.shed,
      golden: this.golden,
      year: this.year,
      ...(this.ending ? { ending: this.ending } : {}),
    }
  }

  private canBuy(item: ShedItem) {
    if (this.seeds < shedPrice(item, this.level)) return false
    if (item === 'buddy') return this.lives < 99
    if (item === 'tool') return !this.startingTool
    if (item === 'turnip') return !this.extraTurnip
    if (item === 'dig') return this.gloves < 3
    return !this.mapHint
  }

  private buySupply(item: ShedItem) {
    if (!this.canBuy(item)) {
      this.sound.play('warn')
      return
    }
    this.seeds -= shedPrice(item, this.level)
    if (item === 'buddy') this.lives++
    else if (item === 'tool') this.startingTool = true
    else if (item === 'turnip') this.extraTurnip = true
    else if (item === 'dig') this.gloves++
    else this.mapHint = true
    this.saveCheckpoint()
    this.sound.play('pickup')
  }

  private applyShedSupplies() {
    if (this.startingTool) this.tools.long = TOOLS.long.ticks
    if (this.extraTurnip) {
      // Put the spare in undug soil, away from existing props and objectives.
      outer: for (let y = 2; y < ROWS - 2; y++) {
        for (let x = 1; x < COLS - 1; x++) {
          if (
            this.isDug(x, y) ||
            this.solidAt(x, y) ||
            this.turnipAt(x, y) ||
            this.isDug(x, y + 1) ||
            this.solidAt(x, y + 1) ||
            this.plan.targets.some((c) => c.x === x && c.y === y)
          )
            continue
          this.turnips.push({
            tx: x,
            ty: y,
            state: 'idle',
            t: 0,
            drop: 0,
            crushed: 0,
          })
          break outer
        }
      }
    }
    this.startingTool = false
    this.extraTurnip = false
  }

  private updateShed(input: InputFrame) {
    const count = SHED_ITEMS.length + 1
    if (input.pressed.up || input.pressed.left)
      this.shedChoice = (this.shedChoice + count - 1) % count
    if (input.pressed.down || input.pressed.right)
      this.shedChoice = (this.shedChoice + 1) % count
    if (
      input.pressed.b ||
      input.pressed.start ||
      (input.pressed.a && this.shedChoice === SHED_ITEMS.length)
    ) {
      this.shed = false
      // Save the purchased supplies BEFORE consuming them. A season retry
      // restores the same loadout, never charges a player a second time.
      this.saveCheckpoint()
      this.applyShedSupplies()
      return
    }
    if (input.pressed.a) {
      const item = SHED_ITEMS[this.shedChoice]
      if (item) this.buySupply(item.id)
    }
  }

  private nextGarden() {
    if (this.level === 26) {
      this.finishYear('true')
      return
    }
    this.startLevel(this.level + 1)
    if (!isSeasonStart(this.level)) return
    this.mapHint = false
    this.shed = this.interactiveShed && this.level < 25
    this.shedChoice = 0
    this.saveCheckpoint()
  }

  // --- the garden -------------------------------------------------------------------

  private key(tx: number, ty: number): number {
    return ty * COLS + tx
  }

  private isDug(tx: number, ty: number): boolean {
    if (tx < 0 || ty < 0 || tx >= COLS || ty >= ROWS) return false
    return ty === 0 || this.dug[this.key(tx, ty)] === 1
  }

  private linkKey(ax: number, ay: number, bx: number, by: number): number {
    const a = this.key(ax, ay)
    const b = this.key(bx, by)
    return Math.min(a, b) * 1000 + Math.max(a, b)
  }

  private linked(ax: number, ay: number, bx: number, by: number): boolean {
    if (ay === 0 && by === 0) return true
    return this.links.has(this.linkKey(ax, ay, bx, by))
  }

  private dig(tx: number, ty: number, fromX: number, fromY: number) {
    if (ty > 0 && !this.dug[this.key(tx, ty)]) {
      this.dug[this.key(tx, ty)] = 1
      this.addScore(DIG_POINTS)
    }
    this.links.add(this.linkKey(fromX, fromY, tx, ty))
    this.soilVersion++
  }

  /** Join a dug cell to every dug neighbour (authored tunnels, and the gap a slump leaves). */
  private linkAround(tx: number, ty: number) {
    for (let d = 0; d < 4; d++) {
      const nx = tx + DX[d]!
      const ny = ty + DY[d]!
      if (this.isDug(nx, ny) && !this.solidAt(nx, ny))
        this.links.add(this.linkKey(tx, ty, nx, ny))
    }
  }

  private inField(tx: number, ty: number): boolean {
    return tx >= 0 && ty >= 0 && tx < COLS && ty < ROWS
  }

  private stoneAt(tx: number, ty: number): Stone | undefined {
    return this.inField(tx, ty) ? this.stones.get(cellKey(tx, ty)) : undefined
  }

  private blockAt(tx: number, ty: number): Slump | undefined {
    return this.inField(tx, ty) ? this.slumpAt.get(cellKey(tx, ty)) : undefined
  }

  /** Stones and slump blocks: Buddy can't dig them and nothing crawls through them. */
  private solidAt(tx: number, ty: number): boolean {
    return (
      !!this.stoneAt(tx, ty) ||
      !!this.blockAt(tx, ty) ||
      (this.inField(tx, ty) && this.roots.has(cellKey(tx, ty)))
    )
  }

  private indexSlumps() {
    this.slumpAt.clear()
    for (const s of this.slumps)
      for (const c of s.cells) this.slumpAt.set(cellKey(c.x, c.y), s)
  }

  private readonly slumpWorld: SlumpWorld = {
    cut: (x, y) => !this.inField(x, y) || this.dug[cellKey(x, y)] === 1,
    open: (x, y) =>
      this.inField(x, y) &&
      y >= 1 &&
      (this.roots.has(cellKey(x, y)) ||
        (this.dug[cellKey(x, y)] === 1 && !this.solidAt(x, y))) &&
      !this.turnipAt(x, y) &&
      !this.isClay(x, y),
  }

  private toolOn(tool: ToolKind): boolean {
    return this.tools[tool] !== 0
  }

  /** How Buddy's mood-reading grumps feel: calm, restless (about to act), or a ghost. */
  grumpMood(e: Enemy): Mood {
    if (e.kind === 'cricket')
      return e.spray > 0 || e.digLeft > 0 ? 'restless' : 'calm'
    if (e.kind === 'mimic') return e.awake > 0 ? 'restless' : 'calm'
    if (e.kind === 'termite' && e.chewTarget) return 'restless'
    return moodFor(e.ghost, e.ghostTimer)
  }

  private turnipAt(tx: number, ty: number): Turnip | undefined {
    return this.turnips.find(
      (t) =>
        (t.state === 'idle' || t.state === 'wobble') &&
        t.tx === tx &&
        t.ty === ty,
    )
  }

  private startLevel(level: number) {
    this.modeMenu = false
    this.bigCrush = false
    this.level = level
    this.deep =
      level === 25 ? new WarmDeep(false, undefined, this.seats === 2) : null
    this.deepRoute = null
    this.cleanDig = true
    this.greenhouseVeggies = []
    this.boss = null
    this.bossDefeated = false
    this.levelTick = 0
    // Second Year remixes ordinary patches but preserves special/boss gates.
    const order = [2, 1, 3, 5, 4, 6]
    const authoredLevel =
      this.year === 2 && level <= 24
        ? Math.floor((level - 1) / 6) * 6 + order[(level - 1) % 6]!
        : level
    if (level === 26) this.openGreenhouse()
    else this.loadGarden(gardenFor(authoredLevel, this.rng))
    this.dropped = 0
    this.veggie = null
    this.tools.headlamp = 0
    this.resetPlayer()
    const authored = this.plan.name !== `GARDEN ${level}`
    this.banner = {
      text: `GARDEN ${level}`,
      sub: authored ? this.plan.name : 'PUFF THE GRUMPS AWAY',
      ticks: 90,
    }
  }

  /** Lay a garden plan out on the field: the one loader every garden runs through. */
  private roots = new Set<number>()
  private thawed = new Set<number>()
  private water = new Set<number>()
  private moleDeadline = 0
  private icicleWarnings = new Map<number, number>()

  private loadGarden(plan: GardenPlan) {
    this.plan = plan
    this.roots = new Set((plan.roots ?? []).map((c) => cellKey(c.x, c.y)))
    this.thawed.clear()
    this.water.clear()
    this.icicleWarnings.clear()
    this.moleDeadline = plan.par * 60
    this.remainingTargets = plan.targets.map((c) => ({ ...c }))
    this.carryingSeed = false
    this.litLanterns.clear()
    this.slime.clear()
    this.iceWebs.clear()
    this.worm =
      plan.objective === 'worm-escort' ? { ...plan.targets[0]! } : null
    this.escorting = false
    this.lastEscortTile = null
    this.start = { tx: plan.start.x, ty: plan.start.y }
    this.dug.fill(0)
    this.links.clear()
    this.soilVersion++
    this.stones.clear()
    for (const c of plan.stones)
      this.stones.set(cellKey(c.x, c.y), { cracked: null, push: 0 })
    for (const { at, tool } of plan.cracked)
      this.stones.set(cellKey(at.x, at.y), { cracked: tool, push: 0 })
    this.slumps = plan.slumps.map((cells) => ({
      cells: cells.map((c) => ({ ...c })),
      state: 'held',
      t: 0,
      drop: 0,
      chain: 0,
      crushed: 0,
      riders: [],
    }))
    this.indexSlumps()
    this.slumpEcho = { ticks: 0, chain: 0 }
    for (const c of plan.tunnels) this.dug[cellKey(c.x, c.y)] = 1
    for (const c of plan.tunnels) this.linkAround(c.x, c.y)
    this.turnips = plan.turnips.map((c) => ({
      tx: c.x,
      ty: c.y,
      state: 'idle',
      t: 0,
      drop: 0,
      crushed: 0,
    }))
    this.enemies = plan.burrows.flatMap((b) => {
      const enemy = this.newEnemy(b.kind, b.at, b.across)
      if (b.kind !== 'termite') return [enemy]
      enemy.crew = cellKey(b.at.x, b.at.y)
      enemy.queen = true
      const workers = [-1, 1].map((dx) => {
        const x = b.at.x + dx
        const y = b.at.y
        const spawn = this.isDug(x, y) && !this.solidAt(x, y) ? { x, y } : b.at
        const worker = this.newEnemy('termite', spawn, true)
        worker.crew = enemy.crew
        return worker
      })
      return [enemy, ...workers]
    })
  }

  private newEnemy(kind: GrumpKind, at: Cell, across: boolean): Enemy {
    return {
      kind,
      m: { tx: at.x, ty: at.y, nx: at.x, ny: at.y, p: 0 },
      spawn: { tx: at.x, ty: at.y },
      facing: across ? 1 : 2,
      ghost: false,
      gx: 0,
      gy: 0,
      ghostTicks: 0,
      ghostTimer: this.ghostDelay(),
      inflate: 0,
      deflate: 0,
      fleeing: false,
      fireCooldown: 200 + Math.floor(this.rng() * 200),
      fireWarn: 0,
      fire: 0,
      curl: 0,
      curlRest: 0,
      spray: 0,
      digLeft: 0,
      awake: 0,
      winterClock: 180,
      surfacing: null,
      segments: kind === 'rootworm' ? 3 : 1,
      trail: [],
      crew: null,
      queen: false,
      chewTarget: null,
    }
  }

  private ghostDelay(): number {
    const base = levelCurve(this.level, BURROW_CURVES.ghostEvery)
    return Math.round(base * (0.7 + this.rng() * 0.6))
  }

  setPlayers(count: number) {
    this.seats = !this.demo && count === 2 ? 2 : 1
    if (this.seats === 2 && !this.partner) this.resetPartner()
    if (this.seats === 1) this.partner = null
    this.deep?.setPlayers(this.seats)
  }

  private seatState() {
    return {
      player: this.player,
      facing: this.facing,
      pumpTarget: this.pumpTarget,
      pumpExtra: this.pumpExtra,
      pumpCooldown: this.pumpCooldown,
      stream: this.stream,
      spray: this.spray,
      carryingSeed: this.carryingSeed,
    }
  }

  private resetPartner() {
    const { tx, ty } = this.start
    const x =
      [tx + 1, tx - 1].find(
        (x) =>
          this.inField(x, ty) &&
          this.isDug(x, ty) &&
          !this.solidAt(x, ty) &&
          !this.turnipAt(x, ty),
      ) ?? tx
    this.partner = {
      player: { tx: x, ty, nx: x, ny: ty, p: 0 },
      facing: 2,
      pumpTarget: null,
      pumpExtra: null,
      pumpCooldown: 0,
      stream: null,
      spray: null,
      carryingSeed: false,
    }
  }

  // Only controller-local state is exchanged. Terrain, enemies, tools,
  // score, spare lives and the simulation clock advance exactly once.
  private withPartner(fn: () => void) {
    if (!this.partner || this.activeSeat !== 0) return
    const first = this.seatState()
    Object.assign(this, this.partner)
    this.activeSeat = 1
    try {
      fn()
    } finally {
      this.partner = this.seatState()
      Object.assign(this, first)
      if (this.pumpTarget && !this.enemies.includes(this.pumpTarget)) {
        this.pumpTarget = null
        this.pumpExtra = null
      }
      if (this.pumpExtra && !this.enemies.includes(this.pumpExtra))
        this.pumpExtra = null
      this.activeSeat = 0
      if (this.resetSeatsAfterSwap) {
        this.resetSeatsAfterSwap = false
        this.resetPlayer()
      }
    }
  }

  private occupied(tx: number, ty: number) {
    const p = this.playerTile()
    if (p.tx === tx && p.ty === ty) return true
    const m = this.partner?.player
    if (!m) return false
    return (m.p < 0.5 ? m.tx : m.nx) === tx && (m.p < 0.5 ? m.ty : m.ny) === ty
  }

  private resetPlayer() {
    const { tx, ty } = this.start
    this.player = { tx, ty, nx: tx, ny: ty, p: 0 }
    this.facing = 2
    this.pumpTarget = null
    this.pumpExtra = null
    this.stream = null
    if (this.activeSeat === 1) this.resetSeatsAfterSwap = true
    else if (this.seats === 2) this.resetPartner()
  }

  private openGreenhouse() {
    const rows = [
      '................',
      '..#g#.....#b#...',
      '................',
      '...#p#...#c#....',
      '................',
      '..#m#.....#n#...',
      '.......@........',
      '..#f#.....#i#...',
      '................',
      '..#v#.....#w#...',
      '................',
      '.......#q#......',
      '................',
    ]
    this.loadGarden(
      parseGarden({
        id: 'moonlit-greenhouse',
        name: 'MOONLIT GREENHOUSE',
        season: 'winter',
        par: 180,
        objective: 'veggie-ladder',
        targets: VEGGIE_LADDER.map((_, i) => ({
          x: 2 + (i % 6) * 2,
          y: i < 6 ? 5 : 9,
        })),
        escapeAfter: 1000000,
        rows,
      }),
    )
    this.greenhouseVeggies = VEGGIE_LADDER.map((prize, i) => ({
      at: { x: 2 + (i % 6) * 2, y: i < 6 ? 5 : 9 },
      prize,
    }))
    this.remainingTargets = this.greenhouseVeggies.map((v) => v.at)
    this.resetPlayer()
  }

  private finishYear(ending: 'normal' | 'true') {
    if (this.ending) return
    this.deep = null
    this.ending = ending
    this.shed = false
    this.level = 25
    this.boss = null
    this.addScore(ending === 'true' ? 20000 : 10000)
    this.saveCheckpoint()
    this.sound.play('level')
  }

  private updateDeep(input: InputFrame, second?: InputFrame) {
    const deep = this.deep!
    deep.update(input, second)
    if (deep.failed) {
      this.lives--
      this.sound.play('die')
      if (this.lives <= 0) this.over = true
      else
        this.deep = new WarmDeep(
          true,
          this.deepRoute ?? undefined,
          this.seats === 2,
        )
    } else if (deep.done) {
      this.deep = null
      if (!deep.escape) {
        this.deepRoute = deep
        this.beginBoss('wiggleworth')
      } else if (this.golden === 15) this.startLevel(26)
      else this.finishYear('normal')
    }
  }

  // --- update ------------------------------------------------------------------

  update(input: InputFrame, players?: InputFrame[]) {
    if (this.modeMenu) {
      this.updateModeMenu(players?.[0] ?? input)
      return
    }
    if (this.deepDig) {
      this.deepDig.update(players?.[0] ?? input)
      this.score = this.deepDig.score
      this.level = this.deepDig.level
      this.over = this.deepDig.over
      if (this.over) this.lives = 0
      return
    }
    if (this.mode === 'trial' && !this.over && this.levelClear === 0)
      this.trialTicks++
    this.tick++
    this.updateEffects()
    if (this.banner && --this.banner.ticks <= 0) this.banner = null
    if (this.over) return
    const controls = this.demo ? this.demoInput() : (players?.[0] ?? input)
    const second = !this.demo && this.seats === 2 ? players?.[1] : undefined
    if (this.ending) {
      if (controls.pressed.a || controls.pressed.start) {
        if (this.year === 2) this.over = true
        else {
          this.ending = null
          this.year = 2
          this.golden = 0
          this.restored = 0
          this.lives = START_LIVES
          this.startLevel(1)
          this.saveCheckpoint()
        }
      }
      return
    }
    if (this.deep) {
      this.updateDeep(controls, second)
      return
    }
    if (this.shed) {
      this.updateShed(controls)
      return
    }

    if (this.dead > 0) {
      if (--this.dead === 0) {
        if (this.lives <= 0) {
          this.over = true
          this.banner = { text: 'GAME OVER', ticks: 9999 }
        } else {
          this.resetPlayer()
          for (const e of this.enemies) this.sendHome(e)
        }
      }
      return
    }

    if (this.levelClear > 0) {
      this.updateTurnips()
      if (--this.levelClear === 0) {
        if (this.mode === 'trial') this.over = true
        else this.nextGarden()
      }
      return
    }
    if (!this.boss && this.enemies.length === 0 && this.objectiveComplete()) {
      // Let a falling turnip or slump land (and pay its bonus) before the garden clears.
      this.updateTurnips()
      this.updateSlumps()
      const settling =
        this.turnips.some((t) => t.state === 'fall') ||
        this.slumps.some((s) => s.state === 'fall')
      if (!settling) {
        const kind = bossForGarden(this.level)
        if (kind && !this.bossDefeated) this.beginBoss(kind)
        else this.clearLevel()
      }
      return
    }
    this.levelTick++
    this.updateTools()
    this.updatePlayer(controls)
    if (second && this.dead === 0)
      this.withPartner(() => {
        this.updatePlayer(second)
        if (this.spray && --this.spray.t <= 0) this.spray = null
        if (
          this.plan.objective !== 'worm-escort' &&
          this.plan.objective !== 'water-roots'
        )
          this.updateObjective()
      })
    this.updateLateTerrain()
    this.updateObjective()
    for (const e of [...this.enemies]) this.updateEnemy(e)
    this.updateTurnips()
    this.updateSlumps()
    this.updateBoss()
    this.checkWormDanger()
    this.updateVeggie()
  }

  private beginBoss(kind: SeasonBossKind) {
    this.boss = newSeasonBoss(kind)
    this.bossTurnips = new WeakSet()
    this.loadGarden(bossArena(kind))
    this.veggie = null
    this.resetPlayer()
    this.announceBoss()
  }

  private announceBoss() {
    const b = this.boss!
    this.banner = {
      text: BOSS_NAMES[b.kind],
      sub: BOSS_HINTS[b.kind][b.phase - 1],
      ticks: 120,
    }
    this.sound.play('warn')
  }

  private advanceBoss() {
    const b = this.boss!
    if (b.phase === 3) {
      const p = centre(b.x, b.y)
      this.addScore(3500, p.x, p.y)
      this.fx.burst(p.x, p.y, this.fxRng, { count: 40, speed: 3 })
      this.boss = null
      this.bossDefeated = true
      if (b.kind === 'wiggleworth') {
        this.deep = new WarmDeep(
          true,
          this.deepRoute ?? undefined,
          this.seats === 2,
        )
        this.enemies = []
      }
      this.sound.play('level')
      return
    }
    b.phase = b.phase === 1 ? 2 : 3
    b.ticks = 0
    b.lastPuff = 0
    b.x = 8
    b.y = 7
    if (b.kind === 'thimble' && b.phase === 2) {
      b.hp = 4
      this.enemies = [
        { x: 3, y: 7 },
        { x: 12, y: 7 },
        { x: 8, y: 10 },
      ].map((c) => this.newEnemy('grub', c, true))
    } else if (b.kind === 'thimble') {
      b.hp = 1
      // Restore the uncut block for the finale even if it fell earlier.
      this.loadGarden(bossArena(b.kind))
      this.resetPlayer()
    } else if (b.kind === 'tangle') {
      if (b.phase === 2) {
        b.hp = 1
        b.y = 10
        this.loadGarden(bossArena(b.kind))
        this.resetPlayer()
      } else {
        b.hp = 1
        this.enemies = [
          this.newEnemy('rootworm', { x: 3, y: 7 }, true),
          this.newEnemy('beetle', { x: 12, y: 7 }, true),
          this.newEnemy('grub', { x: 6, y: 10 }, true),
        ]
      }
    } else if (b.kind === 'wiggleworth') {
      b.hp = b.phase === 2 ? 1 : 8
      if (b.phase === 2) {
        this.loadGarden(bossArena(b.kind))
        this.resetPlayer()
        this.enemies = [
          this.newEnemy('grub', { x: 2, y: 7 }, true),
          this.newEnemy('firefly', { x: 5, y: 7 }, true),
          this.newEnemy('rootworm', { x: 11, y: 7 }, true),
          this.newEnemy('spider', { x: 13, y: 9 }, true),
        ]
      }
    } else if (b.kind === 'glacier') {
      b.hp = b.phase === 2 ? 6 : 1
      this.loadGarden(bossArena(b.kind))
      this.resetPlayer()
    } else if (b.phase === 2) {
      b.hp = 2
      b.x = 4
      // The two shell plates each have their own drop shaft.
      this.loadGarden(bossArena(b.kind))
      this.resetPlayer()
      this.bossTurnips = new WeakSet()
    } else {
      b.hp = 6
      b.x = 2
    }
    this.announceBoss()
  }

  private anyBuddy(test: (m: Mover) => boolean) {
    return (
      test(this.player) || (this.partner !== null && test(this.partner.player))
    )
  }

  private buddyRow(row: number) {
    return this.anyBuddy((m) => (m.p < 0.5 ? m.ty : m.ny) === row)
  }

  private buddyColumn(col: number) {
    return this.anyBuddy((m) => (m.p < 0.5 ? m.tx : m.nx) === col)
  }

  private updateBoss() {
    const b = this.boss
    if (!b || this.dead > 0) return
    b.ticks++
    if (b.kind === 'wiggleworth') {
      if (b.phase === 2) {
        if (!this.enemies.length) this.advanceBoss()
      } else if (b.phase === 1) {
        const cycle = b.ticks % 180
        if (cycle === 1) {
          b.steamRow = this.playerTile().ty
          this.sound.play('warn')
        }
        if (cycle >= 80 && cycle < 110 && this.buddyRow(b.steamRow))
          this.die('WIGGLEWORTH RUMBLE!')
      }
      return
    }
    if (b.kind === 'tangle') {
      if (b.phase === 1) {
        // A root traces Buddy's column before breaking into the chamber.
        const tick = b.ticks % 240
        if (tick === 1) {
          b.strikeCol = this.playerTile().tx
          this.sound.play('warn')
        }
        if (tick >= 100 && tick < 135 && this.buddyColumn(b.strikeCol))
          this.die('TENDRIL STRIKE!')
      } else if (b.phase === 2) {
        if (this.water.has(cellKey(b.x, b.y))) this.advanceBoss()
      } else if (this.enemies.length === 0) this.advanceBoss()
      return
    }
    if (b.kind === 'glacier') {
      if (b.phase === 1) {
        const tick = b.ticks % 240
        if (tick === 1) {
          b.steamRow = this.playerTile().ty
          this.sound.play('warn')
        }
        if (tick === 100) {
          for (let x = 1; x < COLS - 1; x++)
            if (this.isDug(x, b.steamRow))
              this.iceWebs.set(cellKey(x, b.steamRow), this.tick + 160)
          if (this.buddyRow(b.steamRow)) this.die('FREEZE WAVE!')
        }
      } else if (b.phase === 2) {
        // The existing ice shafts fall on a readable warning, and the
        // roaming mole adds a third shaft aimed at Buddy.
        const tick = b.ticks % 200
        if (tick === 1) {
          b.strikeCol = this.playerTile().tx
          this.sound.play('warn')
        }
        if (tick >= 100 && tick < 135 && this.buddyColumn(b.strikeCol))
          this.die('ICICLE RAIN!')
      } else {
        const step = b.ticks % 240
        b.x = step < 70 ? 2 : step < 170 ? 2 + (step - 70) * 0.06 : 8
        if (
          step >= 70 &&
          step < 170 &&
          this.anyBuddy((m) => {
            const p = at(m)
            return (
              Math.abs(p.x - centre(b.x, b.y).x) < 18 &&
              Math.abs(p.y - centre(0, b.y).y) < 12
            )
          })
        )
          this.die('GLACIER ROLL!')
      }
      return
    }
    if (b.kind === 'thimble') {
      if (b.phase === 1) {
        // A visible ripple traces the next burrow, then she surfaces.
        const cycle = Math.floor(b.ticks / 240)
        b.x = [8, 5, 11][cycle % 3]!
        if (b.hp < 12 && b.ticks - b.lastPuff > 48) {
          b.hp++
          b.lastPuff = b.ticks
        }
      }
      if (b.phase !== 3 && queenSurfaced(b)) {
        const q = centre(b.x, b.y)
        if (
          this.anyBuddy((m) => {
            const p = at(m)
            return Math.hypot(p.x - q.x, p.y - q.y) < 19
          })
        )
          this.die('THIMBLE BUMP!')
      }
      return
    }
    if (b.phase === 1) {
      if (b.ticks % 180 === 1) {
        b.steamRow = Math.max(1, this.playerTile().ty)
        this.sound.play('warn')
      }
      if (
        kettleSteam(b) === 'active' &&
        this.anyBuddy((m) => Math.abs(at(m).y - centre(0, b.steamRow).y) < 7)
      )
        this.die('STEAMED!')
    } else if (b.phase === 2) {
      // A missed turnip is replaced; an already-dug shaft remains useful.
      if (!this.turnips.some((t) => t.tx === b.x && t.state !== 'broken'))
        this.turnips.push({
          tx: b.x,
          ty: 3,
          state: 'idle',
          t: 0,
          drop: 0,
          crushed: 0,
        })
    } else {
      const cycle = Math.floor(b.ticks / 240)
      const from = cycle % 2 === 0 ? 2 : 13
      const to = 15 - from
      const step = b.ticks % 240
      b.x =
        step < 65
          ? from
          : step < 100
            ? from + (to - from) * ((step - 65) / 35)
            : to
      if (
        kettleCharge(b) === 'charge' &&
        this.anyBuddy((m) => {
          const p = at(m)
          return (
            Math.abs(p.y - centre(0, b.y).y) < 12 &&
            Math.abs(p.x - centre(b.x, b.y).x) < 22
          )
        })
      )
        this.die('KETTLE CHARGE!')
    }
  }

  /** Normal bubble lines hit a boss only in the appropriate phase/window. */
  private puffBoss(tx: number, ty: number, from: { tx: number; ty: number }) {
    const b = this.boss
    if (!b || Math.abs(tx - b.x) > 0.75 || ty !== b.y) return false
    if (b.kind === 'wiggleworth') {
      if (b.phase === 2) return false
      if (b.phase === 3 || b.ticks % 180 >= 110) {
        b.hp--
        this.sound.play(b.phase === 3 ? 'pickup' : 'blip')
        if (b.hp <= 0) this.advanceBoss()
        else if (b.phase === 1) b.x = [4, 6, 8, 10, 12][b.hp - 1]!
      }
      return true
    }
    const vulnerable =
      b.kind === 'tangle'
        ? false
        : b.kind === 'glacier'
          ? b.phase < 3
          : b.kind === 'thimble'
            ? b.phase !== 3 &&
              queenSurfaced(b) &&
              (b.phase === 1 || this.enemies.length === 0)
            : b.phase === 1 ||
              (b.phase === 3 &&
                kettleCharge(b) === 'stunned' &&
                this.facing === 0 &&
                from.ty > b.y)
    if (vulnerable) {
      b.hp--
      b.lastPuff = b.ticks
      this.sound.play('blip')
      if (b.hp <= 0) this.advanceBoss()
    } else this.sound.play('shoot')
    return true
  }

  private bossDrop(t: Turnip, x: number, top: number) {
    const b = this.boss
    if (!b || b.kind !== 'kettle' || b.phase !== 2 || this.bossTurnips.has(t))
      return
    const q = centre(b.x, b.y)
    if (Math.abs(q.x - x) >= 12 || q.y <= top + 4 || q.y >= top + T + 6) return
    this.bossTurnips.add(t)
    b.hp--
    this.sound.play('boom')
    if (b.hp === 0) this.advanceBoss()
    else b.x = 11
  }

  private isClay(x: number, y: number): boolean {
    return this.plan.clay.some((p) => inPatch(p, x, y))
  }

  private frozen(x: number, y: number) {
    return (
      (this.plan.frost ?? []).some((p) => inPatch(p, x, y)) &&
      !this.thawed.has(cellKey(x, y)) &&
      !this.isDug(x, y)
    )
  }
  private icy(x: number, y: number) {
    return (this.plan.ice ?? []).some((c) => c.x === x && c.y === y)
  }
  private updateLateTerrain() {
    for (const [key, expires] of this.iceWebs)
      if (expires <= this.tick) this.iceWebs.delete(key)
    if (this.levelTick % 8 === 0 && this.plan.springs?.length) {
      this.water = flowWater(this.water, this.plan.springs, {
        open: (x, y) =>
          this.isDug(x, y) && !this.solidAt(x, y) && !this.turnipAt(x, y),
        linked: (ax, ay, bx, by) => this.linked(ax, ay, bx, by),
      })
      for (const e of this.enemies) {
        const c = this.enemyTile(e)
        if (!this.water.has(cellKey(c.tx, c.ty))) continue
        e.fire = 0
        e.fireWarn = 0
        if (
          !e.ghost &&
          !moving(e.m) &&
          this.water.has(cellKey(c.tx, c.ty + 1)) &&
          this.linked(c.tx, c.ty, c.tx, c.ty + 1)
        ) {
          e.m.nx = c.tx
          e.m.ny = c.ty + 1
        }
      }
    }
    if (
      this.plan.objective === 'rescue-moles' &&
      this.remainingTargets.length &&
      --this.moleDeadline <= 0
    ) {
      this.remainingTargets = this.plan.targets.map((c) => ({ ...c }))
      this.moleDeadline = this.plan.par * 60
      this.die('FROST SEALED THE MOLES!')
    }
    for (const c of this.plan.icicles ?? []) {
      const k = cellKey(c.x, c.y)
      const cycle = (this.levelTick + c.y * 13 + c.x * 17) % 240
      if (cycle === 160) {
        this.icicleWarnings.set(k, 80)
        this.sound.play('warn')
      }
      const remaining = this.icicleWarnings.get(k)
      if (remaining === undefined) continue
      if (remaining <= 0) {
        this.icicleWarnings.delete(k)
        continue
      }
      this.icicleWarnings.set(k, remaining - 1)
      if (remaining > 35) continue
      const y = c.y + Math.floor((35 - remaining) / 4)
      if (!this.isDug(c.x, y) || this.solidAt(c.x, y)) {
        this.icicleWarnings.delete(k)
        continue
      }
      if (this.occupied(c.x, y)) this.die('FALLING ICICLE!')
    }
  }
  private objectiveComplete(): boolean {
    return this.remainingTargets.length === 0
  }

  private updateObjective() {
    if (this.plan.objective === 'veggie-ladder') {
      if (moving(this.player)) return
      const { tx, ty } = this.player
      const found = this.greenhouseVeggies.find(
        (v) => v.at.x === tx && v.at.y === ty,
      )
      if (found) {
        this.addScore(found.prize.points)
        this.sound.play('pickup')
        this.greenhouseVeggies = this.greenhouseVeggies.filter(
          (v) => v !== found,
        )
        this.remainingTargets = this.greenhouseVeggies.map((v) => v.at)
      }
      return
    }
    if (this.objectiveComplete()) return
    if (this.plan.objective === 'water-roots') {
      const before = this.remainingTargets.length
      this.remainingTargets = this.remainingTargets.filter(
        (c) => !this.water.has(cellKey(c.x, c.y)),
      )
      if (before !== this.remainingTargets.length) {
        this.addScore((before - this.remainingTargets.length) * 500)
        this.sound.play('pickup')
      }
      return
    }
    if (moving(this.player)) return
    const { tx: x, ty: y } = this.player
    if (this.plan.objective === 'worm-escort') {
      this.updateWorm(x, y)
      return
    }
    if (this.plan.objective === 'plant-seeds' && y === 0)
      this.carryingSeed = true
    const matches = (c: Cell) => c.x === x && c.y === y
    if (!this.remainingTargets.some(matches) || this.solidAt(x, y)) return
    if (this.plan.objective === 'plant-seeds' && !this.carryingSeed) return
    this.remainingTargets = this.remainingTargets.filter((c) => !matches(c))
    this.carryingSeed = false
    this.sound.play('pickup')
    const p = centre(x, y)
    this.addScore(500, p.x, p.y)
  }

  private updateWorm(x: number, y: number) {
    if (!this.worm) return
    const here = { x, y }
    if (!this.escorting && this.worm.x === x && this.worm.y === y) {
      this.escorting = true
      this.sound.play('pickup')
    }
    const prev = this.lastEscortTile
    if (
      this.escorting &&
      prev &&
      Math.abs(prev.x - x) + Math.abs(prev.y - y) === 1 &&
      Math.abs(prev.x - this.worm.x) + Math.abs(prev.y - this.worm.y) <= 1 &&
      this.isDug(prev.x, prev.y) &&
      !this.solidAt(prev.x, prev.y) &&
      !this.turnipAt(prev.x, prev.y)
    ) {
      this.worm = { ...prev }
    }
    if (
      this.escorting &&
      y === 0 &&
      this.worm.y <= 1 &&
      Math.abs(this.worm.x - x) + this.worm.y <= 1
    ) {
      this.worm = null
      this.escorting = false
      this.remainingTargets = []
      this.addScore(1500)
      this.sound.play('pickup')
    }
    this.lastEscortTile = here
  }

  private resetWorm() {
    if (!this.escorting || !this.worm) return
    this.worm = { ...this.plan.targets[0]! }
    this.escorting = false
    this.lastEscortTile = null
    this.banner = {
      text: 'WORM HIDES!',
      sub: 'BACK TO ITS BURROW',
      ticks: 90,
    }
    this.sound.play('warn')
  }

  private checkWormDanger() {
    if (!this.escorting || !this.worm) return
    const p = centre(this.worm.x, this.worm.y)
    if (
      this.solidAt(this.worm.x, this.worm.y) ||
      this.turnipAt(this.worm.x, this.worm.y) ||
      this.enemies.some(
        (e) =>
          e.kind !== 'firefly' &&
          !e.ghost &&
          e.inflate === 0 &&
          e.curl === 0 &&
          this.near(e, p),
      )
    )
      this.resetWorm()
  }

  private grumpGoal() {
    return this.escorting && this.worm
      ? centre(this.worm.x, this.worm.y)
      : at(this.player)
  }

  private updateTools() {
    for (const tool of TOOL_KINDS) {
      if (TOOLS[tool].ticks > 0 && this.tools[tool] > 0) this.tools[tool]--
    }
    if (this.spray && --this.spray.t <= 0) this.spray = null
  }

  private grantTool(tool: ToolKind, x: number, y: number) {
    const rules = TOOLS[tool]
    this.tools[tool] = rules.charges
      ? this.tools[tool] + rules.charges
      : rules.ticks || -1
    this.banner = {
      text: `${rules.name}!`,
      sub: 'OUT OF A CRACKED STONE',
      ticks: 80,
    }
    this.fx.burst(x, y, this.fxRng, {
      count: 16,
      colours: [TOOL_COLOURS[tool][3], TOOL_COLOURS[tool][4], '#ffffff'],
    })
    this.sound.play('pickup')
  }

  private updatePlayer(input: InputFrame) {
    if (this.pumpCooldown > 0) this.pumpCooldown--
    if (this.stream && --this.stream.t <= 0) this.stream = null
    const want = this.wanted(input)
    const m = this.player

    if (input.pressed.b && this.tools.sprinkler > 0 && !this.pumpTarget) {
      this.sprinkle()
    }

    if (this.pumpTarget) {
      if (want !== null || !this.enemies.includes(this.pumpTarget)) {
        this.pumpTarget = null
        this.pumpExtra = null
      } else {
        if (input.pressed.a || (input.held.a && this.pumpCooldown === 0)) {
          this.pumpCooldown = PUMP_REPEAT
          const extra = this.pumpExtra
          this.puff(this.pumpTarget)
          if (extra && this.enemies.includes(extra)) this.puff(extra)
        }
        return
      }
    }

    const firing = input.pressed.a || (input.held.a && this.pumpCooldown === 0)
    if (moving(m)) {
      if (want !== null && want === this.reverseOf(m)) {
        ;[m.tx, m.nx] = [m.nx, m.tx]
        ;[m.ty, m.ny] = [m.ny, m.ty]
        m.p = 1 - m.p
        this.facing = want
      }
      if (this.solidAt(m.nx, m.ny)) {
        // A slump slid into the cell Buddy was heading for: back off.
        m.nx = m.tx
        m.ny = m.ty
        m.p = 0
        return
      }
      const drill = this.toolOn('drill')
      const pace =
        drill || (this.isDug(m.nx, m.ny) && this.linked(m.tx, m.ty, m.nx, m.ny))
          ? WALK_SPEED
          : DIG_SPEED *
            (1 + this.gloves * 0.15) *
            (this.isClay(m.nx, m.ny) ? 0.5 : 1)
      const slippery =
        (this.slime.get(cellKey(m.nx, m.ny)) ?? 0) > this.tick ||
        this.water.has(cellKey(m.nx, m.ny)) ||
        this.iceWebs.has(cellKey(m.nx, m.ny))
      m.p += pace * (slippery ? 0.55 : this.icy(m.nx, m.ny) ? 1.5 : 1)
      if (m.p >= 1) {
        this.dig(m.nx, m.ny, m.tx, m.ty)
        const ax = m.nx + (m.nx - m.tx)
        const ay = m.ny + (m.ny - m.ty)
        m.tx = m.nx
        m.ty = m.ny
        m.p = 0
        if (
          this.icy(m.tx, m.ty) &&
          this.icy(ax, ay) &&
          this.linked(m.tx, m.ty, ax, ay) &&
          !this.solidAt(ax, ay) &&
          !this.turnipAt(ax, ay)
        ) {
          const exits = DX.filter(
            (dx, i) =>
              this.inField(m.tx + dx, m.ty + DY[i]!) &&
              this.linked(m.tx, m.ty, m.tx + dx, m.ty + DY[i]!),
          ).length
          if (exits <= 2) {
            m.nx = ax
            m.ny = ay
          }
        }
        // Digging right up to a tunnel breaks through the last thin wall.
        if (ay >= 1 && this.isDug(ax, ay) && !this.turnipAt(ax, ay)) {
          this.links.add(this.linkKey(m.tx, m.ty, ax, ay))
        }
      }
    } else if (want !== null && firing) {
      this.facing = want
    } else if (want !== null) {
      this.facing = want
      const nx = m.tx + DX[want]!
      const ny = m.ty + DY[want]!
      const inside = nx >= 0 && ny >= 0 && nx < COLS && ny < ROWS
      const stone = this.stoneAt(nx, ny)
      if (stone?.cracked) this.pushStone(stone, nx, ny)
      if (
        inside &&
        !this.turnipAt(nx, ny) &&
        !this.solidAt(nx, ny) &&
        !this.frozen(nx, ny)
      ) {
        m.nx = nx
        m.ny = ny
        m.p = 0
      }
    }

    if (firing) {
      this.pumpCooldown = PUMP_REPEAT
      this.shoot()
    }
  }

  private wanted(input: InputFrame): Dir | null {
    const order: Array<[keyof InputFrame['held'], Dir]> = [
      ['up', 0],
      ['right', 1],
      ['down', 2],
      ['left', 3],
    ]
    for (const [button, dir] of order) if (input.pressed[button]) return dir
    for (const [button, dir] of order) if (input.held[button]) return dir
    return null
  }

  private reverseOf(m: Mover): Dir {
    const dx = m.nx - m.tx
    const dy = m.ny - m.ty
    if (dx > 0) return 3
    if (dx < 0) return 1
    return dy > 0 ? 0 : 2
  }

  /** The tile Buddy is mostly standing on. */
  private playerTile(): { tx: number; ty: number } {
    const m = this.player
    return m.p < 0.5 ? { tx: m.tx, ty: m.ty } : { tx: m.nx, ty: m.ny }
  }

  private enemyPos(e: Enemy) {
    return e.ghost ? { x: e.gx, y: e.gy } : at(e.m)
  }

  // --- bubbles -------------------------------------------------------------------

  private puffable(e: Enemy): boolean {
    return !e.surfacing && !(e.inflate === 0 && e.ghost && !e.fleeing)
  }

  /** A calm snail facing a puff fired in direction `d`: its shell bounces it back. */
  private shellFacing(e: Enemy, d: Dir): boolean {
    return e.kind === 'snail' && e.inflate === 0 && (d + 2) % 4 === e.facing
  }

  private near(e: Enemy, c: { x: number; y: number }, r = 10): boolean {
    const p = this.enemyPos(e)
    return Math.abs(p.x - c.x) < r && Math.abs(p.y - c.y) < r
  }

  /** The tile a crawling grump is mostly on. */
  private enemyTile(e: Enemy): { tx: number; ty: number } {
    if (e.ghost) {
      return {
        tx: Math.round((e.gx - T / 2) / T),
        ty: Math.round((e.gy - FY - T / 2) / T),
      }
    }
    return e.m.p < 0.5 ? { tx: e.m.tx, ty: e.m.ty } : { tx: e.m.nx, ty: e.m.ny }
  }

  private shoot() {
    const stats = puffStats((tool) => this.toolOn(tool))
    const from = this.playerTile()
    const start = at(this.player)
    let tx = from.tx
    let ty = from.ty
    let end = { x: start.x, y: start.y }
    const hits: Enemy[] = []
    let hitEnd = end
    for (let step = 0; step < stats.reach; step++) {
      const nx = tx + DX[this.facing]!
      const ny = ty + DY[this.facing]!
      if (this.frozen(nx, ny)) {
        this.thawed.add(cellKey(nx, ny))
        end = centre(nx, ny)
        this.fx.burst(end.x, end.y, this.fxRng, { count: 6 })
        this.sound.play('blip')
        break
      }
      if (!this.isDug(nx, ny) || !this.linked(tx, ty, nx, ny)) break
      tx = nx
      ty = ny
      end = centre(tx, ty)
      const here = end
      if (this.iceWebs.delete(cellKey(tx, ty))) {
        this.fx.burst(here.x, here.y, this.fxRng, { count: 8 })
        this.sound.play('blip')
        break
      }
      const lantern = this.plan.lanterns.find((c) => c.x === tx && c.y === ty)
      if (lantern && !this.litLanterns.has(cellKey(tx, ty))) {
        this.litLanterns.add(cellKey(tx, ty))
        this.sound.play('pickup')
        this.fx.burst(here.x, here.y, this.fxRng, { count: 8 })
      }
      if (!hits.length && this.puffBoss(tx, ty, from)) {
        this.stream = { x0: start.x, y0: start.y, x1: end.x, y1: end.y, t: 8 }
        return
      }
      const target = this.enemies.find(
        (e) => !hits.includes(e) && this.puffable(e) && this.near(e, here),
      )
      if (!target) continue
      if (
        target.curl > 0 ||
        (target.kind === 'snail' &&
          target.inflate === 0 &&
          (this.facing + 2) % 4 === target.facing)
      ) {
        // A curled pill bug bounces the bubbles straight back.
        this.bounce(target, start, end)
        if (!hits.length) return
        break
      }
      hits.push(target)
      hitEnd = end
      if (!stats.wide || hits.length === 2) break
    }
    if (hits.length) {
      this.stream = {
        x0: start.x,
        y0: start.y,
        x1: hitEnd.x,
        y1: hitEnd.y,
        t: 10,
      }
      this.pumpTarget = hits[0]!
      this.pumpExtra = hits[1] ?? null
      for (const e of hits) this.puff(e)
      return
    }
    this.stream = { x0: start.x, y0: start.y, x1: end.x, y1: end.y, t: 8 }
    this.sound.play('shoot')
  }

  private bounce(
    e: Enemy,
    start: { x: number; y: number },
    end: { x: number; y: number },
  ) {
    this.stream = { x0: start.x, y0: start.y, x1: end.x, y1: end.y, t: 6 }
    const p = this.enemyPos(e)
    this.floaters.push({ x: p.x, y: p.y - 10, text: 'BOING', life: 30 })
    this.fx.burst(p.x, p.y, this.fxRng, {
      count: 6,
      colours: [RAMPS.water[3], RAMPS.steel[4]],
    })
    this.sound.play('shoot')
  }

  private puff(e: Enemy) {
    e.inflate++
    e.surfacing = null
    e.chewTarget = null
    e.winterClock = 180
    e.deflate = DEFLATE_TICKS
    e.fireWarn = 0
    e.fire = 0
    e.spray = 0
    e.digLeft = 0
    this.sound.play('blip')
    if (e.inflate >= popAt(e.kind, this.toolOn('quick'))) {
      if (e.kind === 'rootworm' && e.segments > 1) {
        e.segments--
        e.inflate = 0
        e.trail = []
        const p = this.enemyPos(e)
        this.fx.burst(p.x, p.y, this.fxRng, { count: 8 })
        this.sound.play('pop')
        return
      }
      if (e.kind === 'mimic') this.unmask(e)
      else if (e.kind === 'firefly') {
        const c = this.enemyTile(e)
        this.litLanterns.add(cellKey(c.tx, c.ty))
        this.pop(e)
      } else this.pop(e)
    }
  }

  private pop(e: Enemy) {
    const p = this.enemyPos(e)
    const row = Math.max(1, Math.round((p.y - FY - T / 2) / T))
    let points = Math.round(depthPoints(row) * GRUMPS[e.kind].worth)
    // A beetle puffed from the side is worth double, as in the classic.
    if (e.kind === 'beetle' && (this.facing === 1 || this.facing === 3)) {
      points *= 2
    }
    this.addScore(points, p.x, p.y - 10)
    this.fx.burst(p.x, p.y, this.fxRng, { count: 10 })
    this.floating.push({ x: p.x, y: p.y, life: 70, kind: e.kind })
    this.removeEnemy(e)
    if (e.kind === 'termite' && e.queen) {
      for (const worker of [...this.enemies]) {
        if (worker.kind !== 'termite' || worker.crew !== e.crew) continue
        const p = this.enemyPos(worker)
        this.floating.push({ x: p.x, y: p.y, life: 70, kind: worker.kind })
        this.removeEnemy(worker)
      }
    }
    this.sound.play('pop')
  }

  /** Two puffs and a mimic turns back into a real turnip, right where it sat. */
  private unmask(e: Enemy) {
    const { tx, ty } = this.enemyTile(e)
    this.removeEnemy(e)
    const c = centre(tx, ty)
    this.addScore(MIMIC_POINTS, c.x, c.y - 10)
    this.fx.burst(c.x, c.y, this.fxRng, {
      count: 12,
      colours: [RAMPS.purple[3], RAMPS.cream[4], RAMPS.leaf[3]],
    })
    this.sound.play('pop')
    const m = this.player
    const buddyThere =
      (m.tx === tx && m.ty === ty) || (m.nx === tx && m.ny === ty)
    if (ty < 1 || buddyThere || this.solidAt(tx, ty) || this.turnipAt(tx, ty))
      return
    this.dug[cellKey(tx, ty)] = 0
    for (let d = 0; d < 4; d++)
      this.links.delete(this.linkKey(tx, ty, tx + DX[d]!, ty + DY[d]!))
    this.soilVersion++
    this.turnips.push({ tx, ty, state: 'idle', t: 0, drop: 0, crushed: 0 })
    this.floaters.push({ x: c.x, y: c.y - 20, text: 'TURNIP!', life: 40 })
  }

  private removeEnemy(e: Enemy) {
    this.enemies = this.enemies.filter((other) => other !== e)
    if (this.pumpTarget === e) {
      this.pumpTarget = this.pumpExtra
      this.pumpExtra = null
    }
    if (this.pumpExtra === e) this.pumpExtra = null
    if (this.partner && this.activeSeat === 0) {
      if (this.partner.pumpTarget === e) {
        this.partner.pumpTarget = this.partner.pumpExtra
        this.partner.pumpExtra = null
      }
      if (this.partner.pumpExtra === e) this.partner.pumpExtra = null
    }
  }

  /** Crack a cracked stone open by pushing into it, for the bubble tool inside. */
  private pushStone(stone: Stone, tx: number, ty: number) {
    stone.push++
    const c = centre(tx, ty)
    if (stone.push % 10 === 0) {
      this.burst(c.x, c.y, 3, RAMPS.steel[3])
      this.sound.play('blip')
    }
    if (stone.push < CRACK_PUSH || !stone.cracked) return
    this.stones.delete(cellKey(tx, ty))
    this.soilVersion++
    this.burst(c.x, c.y, 12, RAMPS.steel[3])
    this.grantTool(stone.cracked, c.x, c.y)
  }

  /** The sprinkler washes the tunnel ahead clear: every grump in it goes home, fires out. */
  private sprinkle() {
    this.tools.sprinkler--
    const from = this.playerTile()
    const start = at(this.player)
    let tx = from.tx
    let ty = from.ty
    let end = { x: start.x, y: start.y }
    let washed = 0
    for (let step = 0; step < SPRINKLER_REACH; step++) {
      const nx = tx + DX[this.facing]!
      const ny = ty + DY[this.facing]!
      if (!this.isDug(nx, ny) || !this.linked(tx, ty, nx, ny)) break
      tx = nx
      ty = ny
      end = centre(tx, ty)
      const here = end
      for (const e of this.enemies) {
        if (e.ghost && !e.fleeing) continue
        if (!this.near(e, here, 12)) continue
        if (this.pumpTarget === e) this.pumpTarget = null
        if (this.pumpExtra === e) this.pumpExtra = null
        this.sendHome(e)
        washed++
      }
    }
    this.spray = { x0: start.x, y0: start.y, x1: end.x, y1: end.y, t: 24 }
    if (washed) {
      this.floaters.push({ x: end.x, y: end.y - 10, text: 'WASHED!', life: 40 })
    }
    this.sound.play('shoot')
  }

  // --- grubs and beetles ----------------------------------------------------------

  private sendHome(e: Enemy) {
    e.m = {
      tx: e.spawn.tx,
      ty: e.spawn.ty,
      nx: e.spawn.tx,
      ny: e.spawn.ty,
      p: 0,
    }
    e.ghost = false
    e.inflate = 0
    e.fire = 0
    e.fireWarn = 0
    e.curl = 0
    e.curlRest = 0
    e.spray = 0
    e.digLeft = 0
    e.awake = 0
    e.winterClock = 180
    e.surfacing = null
    e.chewTarget = null
    e.trail = []
    e.ghostTimer = this.ghostDelay()
    // A slump may have buried its burrow: then it drifts out as a ghost.
    if (!this.isDug(e.spawn.tx, e.spawn.ty)) this.becomeGhost(e)
  }

  private updateEnemy(e: Enemy) {
    const pumped = this.pumpTarget === e || this.partner?.pumpTarget === e
    if (e.kind === 'rootworm' && e.segments < 3 && pumped) return
    if (e.inflate > 0) {
      if (!pumped && --e.deflate <= 0) {
        e.inflate--
        e.deflate = 40
      }
      return
    }
    // The last grump left makes a run for the surface.
    if (
      this.enemies.length === 1 &&
      (!this.escorting || e.kind === 'firefly') &&
      this.levelTick > this.plan.escapeAfter &&
      !e.fleeing
    ) {
      e.fleeing = true
      e.curl = 0
      e.spray = 0
      e.digLeft = 0
      e.awake = 0
      e.surfacing = null
      e.chewTarget = null
      this.becomeGhost(e)
    }
    const lit = this.fireflyNearBuddy()
    const speed =
      levelCurve(this.level, BURROW_CURVES.speed) *
      GRUMPS[e.kind].pace *
      (lit && e.kind !== 'firefly' ? 1.2 : 1) *
      (this.year === 2 || this.level === 26 ? 1.2 : 1)
    if (!e.ghost) {
      if (e.kind === 'vole' && this.updateVole(e)) return
      if (e.kind === 'termite' && this.updateTermite(e)) return
      if (e.kind === 'pillbug' && this.curled(e)) return
      if (e.kind === 'mimic' && !this.mimicAwake(e)) {
        if (this.dead === 0) this.touchPlayer(e)
        return
      }
      if (GRUMPS[e.kind].ghosts || e.kind === 'cricket') e.ghostTimer--
    }
    if (e.ghost) {
      this.drift(e, speed)
    } else if (e.kind === 'cricket') {
      this.burrow(e, speed)
    } else {
      const old = cellKey(e.m.tx, e.m.ty)
      const previous = { x: e.m.tx, y: e.m.ty }
      const flutter =
        e.kind === 'firefly' && (this.tick + e.spawn.tx * 19) % 100 < 25
      this.crawl(e, speed * (flutter ? 1.6 : 1))
      if (e.kind === 'rootworm' && old !== cellKey(e.m.tx, e.m.ty)) {
        e.trail = [previous, ...e.trail].slice(0, e.segments - 1)
      }
      if (e.kind === 'snail' && old !== cellKey(e.m.tx, e.m.ty))
        this.slime.set(old, this.tick + 240)
      if (
        e.kind === 'spider' &&
        --e.winterClock <= 0 &&
        (old !== cellKey(e.m.tx, e.m.ty) || !moving(e.m))
      ) {
        this.iceWebs.set(cellKey(e.m.tx, e.m.ty), this.tick + 360)
        e.winterClock = 150
        this.sound.play('warn')
      }
      if (e.kind === 'beetle') this.breathe(e)
    }
    if (this.dead === 0) this.touchPlayer(e)
  }

  private updateTermite(e: Enemy): boolean {
    if (e.chewTarget) {
      if (--e.winterClock > 0) return true
      const { x, y } = e.chewTarget
      e.chewTarget = null
      e.winterClock = 90
      if (!this.solidAt(x, y) && !this.turnipAt(x, y)) {
        this.openCell(x, y, e.m.tx, e.m.ty)
        this.linkAround(x, y)
        this.sound.play('blip')
      }
      return true
    }
    if (--e.winterClock > 0 || moving(e.m)) return false
    const target = DX.map((dx, i) => ({
      x: e.m.tx + dx,
      y: e.m.ty + DY[i]!,
    })).find(
      ({ x, y }) =>
        y >= 1 &&
        this.inField(x, y) &&
        !this.isDug(x, y) &&
        !this.solidAt(x, y) &&
        !this.turnipAt(x, y) &&
        this.slumps.some(
          (block) =>
            block.state === 'held' &&
            block.cells.some(
              (cell) =>
                (cell.x === x && cell.y === y - 1) ||
                (cell.y === y && Math.abs(cell.x - x) === 1),
            ),
        ),
    )
    if (!target) {
      e.winterClock = 20
      return false
    }
    e.chewTarget = target
    e.winterClock = 45
    this.sound.play('warn')
    return true
  }

  private updateVole(e: Enemy): boolean {
    if (e.surfacing) {
      if (--e.winterClock > 0) return true
      const { x, y } = e.surfacing
      e.surfacing = null
      e.winterClock = 240
      if (this.isDug(x, y) && !this.solidAt(x, y) && !this.turnipAt(x, y)) {
        e.m = { tx: x, ty: y, nx: x, ny: y, p: 0 }
        this.sound.play('blip')
      }
      return true
    }
    if (--e.winterClock > 0 || moving(e.m)) return false
    const p = this.playerTile()
    const choices = DX.map((dx, i) => ({
      x: p.tx + dx * 2,
      y: p.ty + DY[i]! * 2,
    })).filter(
      ({ x, y }) =>
        y >= 1 &&
        this.inField(x, y) &&
        this.isDug(x, y) &&
        !this.solidAt(x, y) &&
        !this.turnipAt(x, y) &&
        !this.enemies.some(
          (other) =>
            other !== e &&
            this.enemyTile(other).tx === x &&
            this.enemyTile(other).ty === y,
        ),
    )
    const target = choices[Math.floor(this.rng() * choices.length)]
    if (!target) {
      e.winterClock = 60
      return false
    }
    e.surfacing = target
    e.winterClock = 48
    this.sound.play('warn')
    return true
  }

  private fireflyNearBuddy(): boolean {
    const p = at(this.player)
    return this.enemies.some(
      (e) => e.kind === 'firefly' && !e.ghost && this.near(e, p, 3 * T),
    )
  }

  /** Is Buddy lined up on a grump and facing it, within a few tiles? */
  private faced(e: Enemy, range: number): boolean {
    const p = this.playerTile()
    const q = this.enemyTile(e)
    const dx = q.tx - p.tx
    const dy = q.ty - p.ty
    if (dx !== 0 && dy !== 0) return false
    const dist = Math.abs(dx) + Math.abs(dy)
    if (dist === 0 || dist > range) return false
    const dir: Dir = dx > 0 ? 1 : dx < 0 ? 3 : dy > 0 ? 2 : 0
    return this.facing === dir
  }

  /** A pill bug curls into a ball when Buddy faces it, then must rest before it can again. */
  private curled(e: Enemy): boolean {
    if (e.curl > 0) {
      if (--e.curl === 0) e.curlRest = CURL_REST
      return true
    }
    if (e.curlRest > 0) {
      e.curlRest--
      return false
    }
    if (!this.faced(e, CURL_RANGE)) return false
    e.curl = CURL_TICKS
    this.sound.play('blip')
    return true
  }

  /** A mimic pretends to be a turnip until Buddy comes close, then hops after it. */
  private mimicAwake(e: Enemy): boolean {
    if (e.awake > 0) {
      e.awake--
      return true
    }
    const p = this.playerTile()
    const q = this.enemyTile(e)
    if (Math.abs(p.tx - q.tx) + Math.abs(p.ty - q.ty) > MIMIC_RANGE)
      return false
    e.awake = MIMIC_AWAKE
    this.sound.play('warn')
    return true
  }

  /** Open a cell for a grump that digs (no points: only Buddy's digging scores). */
  private openCell(tx: number, ty: number, fromX: number, fromY: number) {
    this.dug[cellKey(tx, ty)] = 1
    this.links.add(this.linkKey(fromX, fromY, tx, ty))
    this.soilVersion++
  }

  /** The next cell a mole cricket would dig toward Buddy, or null when it is boxed in. */
  private cricketStep(e: Enemy): Dir | null {
    const m = e.m
    const p =
      this.escorting && this.worm
        ? { tx: this.worm.x, ty: this.worm.y }
        : this.playerTile()
    const dx = p.tx - m.tx
    const dy = p.ty - m.ty
    const across: Dir = dx > 0 ? 1 : 3
    const down: Dir = dy > 0 ? 2 : 0
    const order: Dir[] =
      Math.abs(dx) >= Math.abs(dy) ? [across, down] : [down, across]
    for (const d of order) {
      if ((d === 1 || d === 3) && dx === 0) continue
      if ((d === 0 || d === 2) && dy === 0) continue
      const nx = m.tx + DX[d]!
      const ny = m.ty + DY[d]!
      if (!this.inField(nx, ny) || ny < 1) continue
      if (this.solidAt(nx, ny) || this.turnipAt(nx, ny)) continue
      return d
    }
    return null
  }

  /** A mole cricket crawls like a grub, but when restless it digs new tunnels toward Buddy. */
  private burrow(e: Enemy, speed: number) {
    const m = e.m
    if (moving(m)) {
      if (this.solidAt(m.nx, m.ny)) {
        m.nx = m.tx
        m.ny = m.ty
        m.p = 0
        return
      }
      const digging = !this.isDug(m.nx, m.ny)
      m.p += digging ? speed * 0.6 : speed
      if (m.p < 1) return
      if (digging || !this.linked(m.tx, m.ty, m.nx, m.ny))
        this.openCell(m.nx, m.ny, m.tx, m.ty)
      m.tx = m.nx
      m.ty = m.ny
      m.p = 0
    }
    if (e.spray > 0) {
      if (--e.spray > 0) return
      const d = this.cricketStep(e)
      if (d === null) {
        e.digLeft = 0
        return
      }
      e.facing = d
      m.nx = m.tx + DX[d]!
      m.ny = m.ty + DY[d]!
      e.digLeft--
      return
    }
    if (e.digLeft > 0) {
      if (this.cricketStep(e) === null) e.digLeft = 0
      else e.spray = e.digLeft === CRICKET_DIG ? SPRAY_TICKS : 10
      return
    }
    if (e.ghostTimer <= 0) {
      e.ghostTimer = this.ghostDelay()
      e.digLeft = CRICKET_DIG
      return
    }
    this.crawl(e, speed)
  }

  private becomeGhost(e: Enemy) {
    const p = at(e.m)
    e.ghost = true
    e.gx = p.x
    e.gy = p.y
    e.ghostTicks = 0
  }

  private drift(e: Enemy, speed: number) {
    e.ghostTicks++
    const goal = e.fleeing ? centre(0, 0) : this.grumpGoal()
    const dx = goal.x - e.gx
    const dy = goal.y - e.gy
    const d = Math.hypot(dx, dy) || 1
    const v = speed * T * (e.fleeing ? 1.2 : 0.8)
    e.gx += (dx / d) * v
    e.gy += (dy / d) * v
    if (e.fleeing) {
      if (d < 2) {
        this.removeEnemy(e)
        this.banner = {
          text: 'ONE GOT AWAY',
          sub: 'THE GARDEN IS STILL SAFE',
          ticks: 100,
        }
      }
      return
    }
    // Settle back into a tunnel once the ghost has drifted a while.
    if (e.ghostTicks < GHOST_MIN) return
    const tx = Math.round((e.gx - T / 2) / T)
    const ty = Math.round((e.gy - FY - T / 2) / T)
    const c = centre(tx, ty)
    if (
      ty >= 1 &&
      this.isDug(tx, ty) &&
      Math.hypot(c.x - e.gx, c.y - e.gy) < 3
    ) {
      e.ghost = false
      e.m = { tx, ty, nx: tx, ny: ty, p: 0 }
      e.ghostTimer = this.ghostDelay()
    }
  }

  private crawl(e: Enemy, speed: number) {
    const m = e.m
    if (moving(m) && this.solidAt(m.nx, m.ny)) {
      m.nx = m.tx
      m.ny = m.ty
      m.p = 0
    }
    if (moving(m)) {
      m.p += speed
      if (m.p >= 1) {
        m.tx = m.nx
        m.ty = m.ny
        m.p = 0
      } else {
        return
      }
    }
    if (e.fireWarn > 0 || e.fire > 0) return
    if (e.ghostTimer <= 0) {
      this.becomeGhost(e)
      return
    }
    const goal = this.grumpGoal()
    const options: Dir[] = []
    for (let d = 0 as Dir; d < 4; d = (d + 1) as Dir) {
      const nx = m.tx + DX[d]!
      const ny = m.ty + DY[d]!
      if (ny < 1 || !this.isDug(nx, ny) || this.turnipAt(nx, ny)) continue
      if (!this.linked(m.tx, m.ty, nx, ny)) continue
      options.push(d)
    }
    if (!options.length) return
    const back = ((e.facing + 2) % 4) as Dir
    const forward =
      options.length > 1 ? options.filter((d) => d !== back) : options
    let choice = forward[0]!
    if (this.rng() < 0.3) {
      choice = forward[Math.floor(this.rng() * forward.length)]!
    } else {
      let best = Infinity
      for (const d of forward) {
        const c = centre(m.tx + DX[d]!, m.ty + DY[d]!)
        const dist = Math.hypot(c.x - goal.x, c.y - goal.y)
        if (dist < best) {
          best = dist
          choice = d
        }
      }
    }
    e.facing = choice
    m.nx = m.tx + DX[choice]!
    m.ny = m.ty + DY[choice]!
  }

  /** Beetles stop, glow, then breathe a short flame along their row. */
  private breathe(e: Enemy) {
    const c = this.enemyTile(e)
    if (this.water.has(cellKey(c.tx, c.ty))) {
      e.fire = 0
      e.fireWarn = 0
      return
    }
    if (e.fire > 0) {
      e.fire--
      return
    }
    if (e.fireWarn > 0) {
      if (--e.fireWarn === 0) {
        e.fire = 30
        this.sound.play('boom')
      }
      return
    }
    if (moving(e.m) || --e.fireCooldown > 0) return
    e.fireCooldown = 240 + Math.floor(this.rng() * 200)
    const p = this.playerTile()
    if (p.ty === e.m.ty && Math.abs(p.tx - e.m.tx) <= 4) {
      e.facing = p.tx > e.m.tx ? 1 : 3
    } else if (e.facing !== 1 && e.facing !== 3) {
      return
    }
    e.fireWarn = 40
    this.sound.play('warn')
  }

  private flameSpan(e: Enemy) {
    const c = at(e.m)
    const dir = e.facing === 1 ? 1 : -1
    const x0 = dir > 0 ? c.x + 6 : c.x - 6 - T * 2
    return { x0, x1: x0 + T * 2, y: c.y }
  }

  private touchPlayer(e: Enemy) {
    this.touchActivePlayer(e)
    if (this.dead === 0 && this.partner)
      this.withPartner(() => this.touchActivePlayer(e))
  }

  private touchActivePlayer(e: Enemy) {
    if (e.kind === 'firefly') return
    const p = at(this.player)
    if (e.fire > 0) {
      const f = this.flameSpan(e)
      if (p.x > f.x0 && p.x < f.x1 && Math.abs(p.y - f.y) < 8) {
        this.die('TOASTED!')
        return
      }
    }
    if (e.ghost || e.curl > 0 || e.surfacing) return
    const q = at(e.m)
    const tailHit =
      e.kind === 'rootworm' &&
      e.inflate === 0 &&
      e.trail.some(({ x, y }) => {
        if (this.solidAt(x, y)) return false
        const tail = centre(x, y)
        return Math.hypot(p.x - tail.x, p.y - tail.y) < 9
      })
    if (tailHit || Math.hypot(p.x - q.x, p.y - q.y) < 11)
      this.die(e.kind === 'mimic' ? 'CHOMPED BY A MIMIC!' : 'CAUGHT!')
  }

  private die(text: string) {
    if (this.dead > 0) return
    this.cleanDig = false
    this.resetWorm()
    this.lives--
    this.dead = DEATH_TICKS
    this.pumpTarget = null
    const p = at(this.player)
    this.burst(p.x, p.y, 16, '#5eead4')
    this.sound.play('die')
    if (this.lives > 0) this.banner = { text, ticks: 80 }
  }

  // --- turnips -------------------------------------------------------------------

  private updateTurnips() {
    for (const t of this.turnips) {
      // A turnip set in a slump block rides with the block, never on its own.
      if (t.state === 'idle' && this.blockAt(t.tx, t.ty)) continue
      if (t.state === 'idle') {
        const under = this.occupied(t.tx, t.ty + 1)
        if (this.isDug(t.tx, t.ty + 1) && !under) {
          t.state = 'wobble'
          t.t = 40
        }
      } else if (t.state === 'wobble') {
        if (--t.t <= 0) {
          t.state = 'fall'
          this.sound.play('warn')
        }
      } else if (t.state === 'fall') {
        t.drop += 2
        this.crushUnder(t)
        if (t.drop % T === 0) {
          const row = t.ty + t.drop / T
          if (row + 1 >= ROWS || !this.isDug(t.tx, row + 1)) this.land(t)
        }
      } else if (t.state === 'broken' && t.t > 0) {
        t.t--
      }
    }
    this.turnips = this.turnips.filter((t) => t.state !== 'broken' || t.t > 0)
  }

  private crushUnder(t: Turnip) {
    const x = t.tx * T + T / 2
    const top = FY + t.ty * T + t.drop
    this.bossDrop(t, x, top)
    for (const e of [...this.enemies]) {
      const p = this.enemyPos(e)
      if (e.ghost && !e.fleeing) continue
      if (Math.abs(p.x - x) < 10 && p.y > top + 4 && p.y < top + T + 6) {
        t.crushed++
        this.floating.push({ x: p.x, y: p.y, life: 50, kind: e.kind })
        this.removeEnemy(e)
        this.sound.play('pop')
      }
    }
    const hit = () => {
      const p = at(this.player)
      if (
        this.dead === 0 &&
        Math.abs(p.x - x) < 10 &&
        p.y > top + 6 &&
        p.y < top + T + 4
      )
        this.die('BONKED BY A TURNIP')
    }
    hit()
    if (this.dead === 0 && this.partner) this.withPartner(hit)
  }

  private land(t: Turnip) {
    t.state = 'broken'
    t.t = 30
    const x = t.tx * T + T / 2
    const y = FY + t.ty * T + t.drop + T / 2
    this.burst(x, y, 10, '#e9d5ff')
    this.sound.play('boom')
    const bonus = crushBonus(t.crushed)
    if (bonus) {
      this.addScore(bonus, x, y - 12)
      this.fx.burst(x, y, this.fxRng, { count: 18, speed: 2.2 })
    }
    this.dropped++
    if (this.dropped === 2) this.offerVeggie(veggieForGarden(this.level))
    this.checkGoldenBeet(t.crushed)
  }

  private offerVeggie(prize: Veggie) {
    // The Golden Beet outranks any veggie already waiting.
    if (this.veggie?.prize === GOLDEN_BEET) return
    this.veggie = { ticks: 600, prize }
    this.banner = {
      text: `${prize.name}!`,
      sub: 'GRAB IT WHERE BUDDY STARTED',
      ticks: 90,
    }
  }

  private checkGoldenBeet(crushed: number) {
    if (crushed >= 3) this.bigCrush = true
    if (crushed >= GOLDEN_BEET_CRUSH) this.offerVeggie(GOLDEN_BEET)
  }

  private updateVeggie() {
    if (!this.veggie) return
    if (--this.veggie.ticks <= 0) {
      this.veggie = null
      return
    }
    if (this.occupied(this.start.tx, this.start.ty)) {
      const c = centre(this.start.tx, this.start.ty)
      this.addScore(this.veggie.prize.points, c.x, c.y - 12)
      this.fx.burst(c.x, c.y, this.fxRng, {
        count: 14,
        colours: [RAMPS.gold[4], RAMPS.rust[3], RAMPS.leaf[3]],
      })
      this.veggie = null
      this.sound.play('pickup')
    }
  }

  // --- slumps ------------------------------------------------------------------

  /** Slump blocks: held, then a creaking tell once cut free, then a fall as one piece. */
  private updateSlumps() {
    if (this.slumpEcho.ticks > 0) this.slumpEcho.ticks--
    for (const s of this.slumps) {
      if (s.state === 'held') {
        if (!slumpFree(s.cells, this.slumpWorld)) continue
        // Like a turnip, a block waits while Buddy stands right under it.
        if (leadingCells(s.cells).some((c) => this.occupied(c.x, c.y))) continue
        s.state = 'creak'
        s.t = CREAK_TICKS
        s.chain = this.slumpEcho.ticks > 0 ? this.slumpEcho.chain + 1 : 1
        s.crushed = 0
        this.sound.play('warn')
      } else if (s.state === 'creak') {
        if (!slumpFree(s.cells, this.slumpWorld)) {
          s.state = 'held'
          continue
        }
        if (
          this.partner &&
          leadingCells(s.cells).some((c) => this.occupied(c.x, c.y))
        ) {
          s.t = CREAK_TICKS
          continue
        }
        if (--s.t > 0) continue
        s.state = 'fall'
        s.drop = 0
        this.boardRiders(s)
      } else {
        s.drop += SLUMP_FALL
        this.crushUnderSlump(s)
        if (!this.slumps.includes(s)) return
        if (s.drop < T) continue
        this.shiftSlump(s)
        s.drop = 0
        this.slumpEcho = { ticks: CHAIN_WINDOW, chain: s.chain }
        // Once sliding it keeps going until something solid is under it.
        if (!undercut(s.cells, this.slumpWorld)) this.landSlump(s)
        if (!this.slumps.includes(s)) return
      }
    }
  }

  /** Grumps standing on top of a block when it lets go ride all the way down with it. */
  private boardRiders(s: Slump) {
    for (const c of topCells(s.cells)) {
      for (const e of [...this.enemies]) {
        if (e.ghost || e.inflate > 0) continue
        const q = this.enemyTile(e)
        if (q.tx !== c.x || q.ty !== c.y) continue
        const p = this.enemyPos(e)
        s.riders.push({ kind: e.kind, x: p.x, y: p.y })
        this.removeEnemy(e)
      }
    }
  }

  /** The block's bottom edge sweeps down through the row under it, squashing what it meets. */
  private crushUnderSlump(s: Slump) {
    for (const c of leadingCells(s.cells)) {
      const x = c.x * T + T / 2
      const top = FY + c.y * T
      const edge = top + s.drop
      const b = this.boss
      if (
        b &&
        ((b.kind === 'thimble' && b.phase === 3) ||
          (b.kind === 'tangle' && b.phase === 1) ||
          (b.kind === 'glacier' && b.phase === 3))
      ) {
        const q = centre(b.x, b.y)
        if (Math.abs(q.x - x) < 20 && q.y >= top - 4 && q.y <= edge + 6) {
          if (b.kind === 'tangle' && b.hp === 2) {
            b.hp = 1
            b.x = 11
            this.sound.play('boom')
          } else {
            this.advanceBoss()
            if (!this.slumps.includes(s)) return
          }
        }
      }
      for (const e of [...this.enemies]) {
        if (e.ghost && !e.fleeing) continue
        const p = this.enemyPos(e)
        if (Math.abs(p.x - x) >= 10 || p.y < top - 4 || p.y > edge + 6) continue
        s.crushed++
        this.floating.push({ x: p.x, y: p.y, life: 50, kind: e.kind })
        this.removeEnemy(e)
        this.sound.play('pop')
      }
      const hit = () => {
        const p = at(this.player)
        if (
          this.dead === 0 &&
          Math.abs(p.x - x) < 10 &&
          p.y > top - 4 &&
          p.y < edge + 4
        )
          this.die('BONKED BY A SLUMP')
      }
      hit()
      if (this.dead === 0 && this.partner) this.withPartner(hit)
    }
  }

  /** Move a block down one row: the gap it leaves is open tunnel, the row it fills is solid. */
  private shiftSlump(s: Slump) {
    const before = new Set(s.cells.map((c) => cellKey(c.x, c.y)))
    const moved = s.cells.map((c) => ({ x: c.x, y: c.y + 1 }))
    const after = new Set(moved.map((c) => cellKey(c.x, c.y)))
    for (const c of moved) {
      this.roots.delete(cellKey(c.x, c.y))
      if (before.has(cellKey(c.x, c.y))) continue
      this.dug[cellKey(c.x, c.y)] = 0
      for (let d = 0; d < 4; d++)
        this.links.delete(this.linkKey(c.x, c.y, c.x + DX[d]!, c.y + DY[d]!))
    }
    const vacated = s.cells.filter((c) => !after.has(cellKey(c.x, c.y)))
    for (const c of vacated) this.dug[cellKey(c.x, c.y)] = 1
    // Stones and turnips set in the block come down with it, lowest first.
    const carried = [...this.stones.entries()]
      .filter(([k]) => before.has(k))
      .sort(([a], [b]) => b - a)
    for (const [k, stone] of carried) {
      this.stones.delete(k)
      this.stones.set(k + COLS, stone)
    }
    for (const t of this.turnips) {
      if (t.state === 'idle' && before.has(cellKey(t.tx, t.ty))) t.ty++
    }
    s.cells = moved
    this.indexSlumps()
    for (const c of vacated) this.linkAround(c.x, c.y)
    for (const r of s.riders) r.y += T
    this.soilVersion++
    this.sound.play('boom')
  }

  private landSlump(s: Slump) {
    s.state = 'held'
    const crushed = s.crushed + s.riders.length
    const lead = leadingCells(s.cells)
    const xs = lead.map((c) => c.x)
    const x = ((Math.min(...xs) + Math.max(...xs) + 1) * T) / 2
    const y = FY + lead[0]!.y * T
    for (const r of s.riders) {
      this.floating.push({ x: r.x, y: r.y, life: 60, kind: r.kind })
    }
    s.riders = []
    this.burst(x, y, 16, RAMPS.earth[3])
    this.sound.play('boom')
    const bonus = slumpBonus(crushed, s.chain)
    if (bonus) {
      this.addScore(bonus, x, y - 16)
      this.fx.burst(x, y, this.fxRng, { count: 24, speed: 2.4 })
    }
    if (s.chain > 1) {
      this.banner = {
        text: `SLUMP CHAIN X${s.chain}!`,
        sub: crushed ? `${crushed} GRUMPS SQUASHED` : undefined,
        ticks: 80,
      }
    }
    this.lastSlump = { crushed, chain: s.chain, bonus }
    this.checkGoldenBeet(crushed)
    s.crushed = 0
    if (
      this.boss &&
      ((this.boss.kind === 'glacier' && this.boss.phase === 3) ||
        (this.boss.kind === 'tangle' && this.boss.phase === 1))
    ) {
      // Rebuild spent blocks without restoring a defeated tendril. A missed
      // drop must never make the encounter impossible to finish.
      this.loadGarden(bossArena(this.boss.kind))
      this.resetPlayer()
      this.boss.ticks = 0
      this.announceBoss()
    }
  }

  private clearLevel() {
    this.levelClear = LEVEL_CLEAR_TICKS
    if (!this.demo && this.level <= 24) {
      const i = this.level - 1
      this.records.medals[i] =
        this.records.medals[i]! |
        (this.cleanDig ? 1 : 0) |
        (this.bigCrush ? 2 : 0) |
        (this.levelTick <= this.plan.par * 60 ? 4 : 0)
      if (this.mode === 'trial') {
        const best = this.records.times[i]!
        this.records.times[i] = best
          ? Math.min(best, this.trialTicks)
          : this.trialTicks
      } else this.records.cleared = Math.max(this.records.cleared, this.level)
    }
    if (this.mode === 'trial') {
      this.banner = {
        text: 'TRIAL COMPLETE!',
        sub: Math.ceil(this.trialTicks / 60) + ' SECONDS',
        ticks: LEVEL_CLEAR_TICKS,
      }
      this.sound.play('level')
      return
    }
    const seed = 1 << seasonIndex(this.level)
    const earnsSeed =
      [3, 9, 15, 21].includes(this.level) &&
      this.cleanDig &&
      this.levelTick <= this.plan.par * 60 &&
      !(this.golden & seed)
    if (earnsSeed) {
      this.golden |= seed
      this.sound.play('extra')
    }
    if (this.level <= 24 && this.level > this.restored) {
      this.restored = this.level
      if (!this.demo)
        this.seeds = Math.min(999, this.seeds + (this.bossDefeated ? 4 : 2))
    }
    this.pumpTarget = null
    const p = at(this.player)
    this.fx.burst(p.x, p.y, this.fxRng, { count: 20, speed: 2.4 })
    this.banner = {
      text: earnsSeed ? 'GOLDEN SEED!' : 'GARDEN SAFE!',
      sub: earnsSeed ? 'CLEAN DIG + UNDER PAR' : 'ON TO THE NEXT PATCH',
      ticks: LEVEL_CLEAR_TICKS,
    }
    this.sound.play('level')
  }

  // --- scoring and effects ----------------------------------------------------

  private addScore(points: number, x?: number, y?: number) {
    if (this.demo) return
    this.score += points
    if (x !== undefined && y !== undefined) {
      this.floaters.push({ x, y, text: String(points), life: 40 })
    }
    if (this.score >= this.nextExtra) {
      this.lives++
      this.nextExtra += EXTRA_EVERY
      this.banner = { text: 'EXTRA BUDDY!', ticks: 90 }
      const p = at(this.player)
      this.fx.burst(p.x, p.y, this.fxRng, {
        count: 16,
        colours: [RAMPS.teal[3], RAMPS.teal[4], RAMPS.gold[4]],
      })
      this.sound.play('extra')
    }
  }

  private burst(x: number, y: number, count: number, color: string) {
    for (let i = 0; i < count; i++) {
      const a = this.rng() * Math.PI * 2
      const s = 0.5 + this.rng() * 1.5
      this.particles.push({
        x,
        y,
        vx: Math.cos(a) * s,
        vy: Math.sin(a) * s,
        life: 18 + Math.floor(this.rng() * 14),
        color,
      })
    }
  }

  private updateEffects() {
    this.fx.update()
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
    for (const f of this.floating) {
      f.y -= 0.8
      f.life--
    }
    this.floating = this.floating.filter((f) => f.life > 0)
  }

  // --- attract-mode pilot -----------------------------------------------------

  private demoInput(): InputFrame {
    if (this.deepDig) return this.deepDig.pilot()
    if (this.modeMenu) {
      return {
        held: {
          up: false,
          down: false,
          left: false,
          right: false,
          a: false,
          b: false,
          start: false,
        },
        pressed: {
          up: false,
          down: false,
          left: false,
          right: false,
          a: true,
          b: false,
          start: false,
        },
      }
    }
    const frame = this.pilotInput()
    if (this.level < 13 || this.deep || this.shed || moving(this.player))
      return frame
    const me = this.playerTile()
    const names = ['up', 'right', 'down', 'left'] as const
    for (let d = 0; d < 4; d++) {
      if (!frame.held[names[d]!]) continue
      if (this.frozen(me.tx + DX[d]!, me.ty + DY[d]!)) frame.pressed.a = true
      break
    }
    return frame
  }

  private pilotInput(): InputFrame {
    if (this.deep) return this.deep.pilot()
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
    if (this.shed) {
      if (this.canBuy('buddy') && this.shedChoice === 0)
        frame.pressed.a = this.tick % 2 === 0
      else frame.pressed.b = true
      return frame
    }
    if (this.ending) {
      frame.pressed.a = true
      return frame
    }
    const names = ['up', 'right', 'down', 'left'] as const
    if (this.pumpTarget) {
      held.a = true
      return frame
    }
    const me = this.playerTile()
    const { reach } = puffStats((tool) => this.toolOn(tool))
    // A grump lined up in a tunnel within reach: face it and puff (or, close up, sprinkle it).
    for (let d = 0 as Dir; d < 4; d = (d + 1) as Dir) {
      let tx = me.tx
      let ty = me.ty
      for (let step = 0; step < reach; step++) {
        const nx = tx + DX[d]!
        const ny = ty + DY[d]!
        if (!this.isDug(nx, ny) || !this.linked(tx, ty, nx, ny)) break
        tx = nx
        ty = ny
        const c = centre(tx, ty)
        const hit = this.enemies.some(
          (e) =>
            this.puffable(e) &&
            e.curl === 0 &&
            !this.shellFacing(e, d) &&
            this.near(e, c),
        )
        if (hit) {
          held[names[d]] = true
          if (step === 0 && this.tools.sprinkler > 0 && this.facing === d)
            frame.pressed.b = true
          else frame.pressed.a = true
          return frame
        }
      }
    }
    if (moving(this.player)) return frame
    if (this.boss && !this.enemies.length) {
      const b = this.boss
      let target: Cell = { x: Math.round(b.x), y: b.y + 2 }
      if (
        b.kind === 'wiggleworth' &&
        b.phase === 1 &&
        b.ticks % 180 > 0 &&
        b.ticks % 180 < 110
      ) {
        // Stay off the warned row for the entire rumble. Returning to the
        // firing position as soon as Buddy leaves it causes a fatal oscillation.
        if (me.ty === b.steamRow) {
          target = { x: me.tx, y: me.ty === ROWS - 1 ? me.ty - 1 : me.ty + 1 }
        } else {
          return frame
        }
      } else if (b.kind === 'tangle' && b.phase === 2) {
        // The heart needs a continuous linked water channel, not merely
        // a column of dug tiles. Use the same gravity-fed route as gardens.
        return this.pilotWater(frame, { x: b.x, y: b.y })
      } else if (
        (b.kind === 'thimble' && b.phase === 3) ||
        (b.kind === 'tangle' && b.phase === 1) ||
        (b.kind === 'glacier' && b.phase === 3)
      ) {
        const block =
          b.kind === 'tangle' && b.hp === 1 ? this.slumps[1] : this.slumps[0]
        // Glacier rolls beneath the block late in each 240-tick cycle.
        // Finish the side cuts first, leaving a support below Buddy to
        // control the release. Wait beneath the freed block until its
        // 45-tick warning plus fall time aligns with the rolling boss.
        if (b.kind === 'glacier' && block) {
          if (
            block.state === 'held' &&
            slumpFree(block.cells, this.slumpWorld) &&
            leadingCells(block.cells).some(
              (c) => c.x === me.tx && c.y === me.ty,
            )
          ) {
            const phase = b.ticks % 240
            if (phase >= 115 && phase <= 145) held.down = true
            return frame
          }
          if (block.state !== 'held') {
            if (
              leadingCells(block.cells).some(
                (c) => c.x === me.tx && c.y >= me.ty,
              )
            )
              held.left = true
            return frame
          }
        }
        const cut = (
          b.kind === 'glacier' && block
            ? [
                ...block.cells.flatMap((c) => [
                  { x: c.x - 1, y: c.y },
                  { x: c.x + 1, y: c.y },
                ]),
                ...leadingCells(block.cells),
              ]
            : (block?.cells ?? []).flatMap((c) => [
                { x: c.x - 1, y: c.y },
                { x: c.x + 1, y: c.y },
                { x: c.x, y: c.y + 1 },
              ])
        ).find(
          (c) =>
            this.inField(c.x, c.y) &&
            !this.solidAt(c.x, c.y) &&
            !this.isDug(c.x, c.y),
        )
        target = cut ?? { x: 5, y: 8 }
      } else if (b.kind === 'kettle' && b.phase === 2) {
        const missing = [4, 5, 6, 7].find((y) => !this.isDug(b.x, y))
        target =
          missing === undefined ? { x: b.x - 2, y: 8 } : { x: b.x, y: missing }
      } else {
        if (b.kind === 'kettle' && b.phase === 1 && b.steamRow === target.y)
          target.y++
        if (me.tx === target.x && me.ty === target.y) {
          if (this.pumpCooldown === 0) held.up = true
          held.a = true
          return frame
        }
      }
      const todo = [{ x: me.tx, y: me.ty, dir: null as Dir | null }]
      const seen = new Set([cellKey(me.tx, me.ty)])
      for (let i = 0; i < todo.length; i++) {
        const c = todo[i]!
        if (c.x === target.x && c.y === target.y) {
          if (c.dir !== null) held[names[c.dir]] = true
          return frame
        }
        for (let d = 0 as Dir; d < 4; d = (d + 1) as Dir) {
          const x = c.x + DX[d]!
          const y = c.y + DY[d]!
          const key = cellKey(x, y)
          if (
            !this.inField(x, y) ||
            seen.has(key) ||
            this.solidAt(x, y) ||
            this.turnipAt(x, y)
          )
            continue
          seen.add(key)
          todo.push({ x, y, dir: c.dir ?? d })
        }
      }
      return frame
    }
    if (!this.enemies.length && !this.objectiveComplete()) {
      if (this.plan.objective === 'water-roots') return this.pilotWater(frame)
      let target =
        this.plan.objective === 'plant-seeds' && !this.carryingSeed
          ? { x: me.tx, y: 0 }
          : this.escorting
            ? { x: me.tx, y: 0 }
            : (this.worm ?? this.remainingTargets[0]!)
      // The first two Keepsakes lie in the top row of actual slump blocks.
      // Cut their supports instead of trying to walk through solid soil.
      const block = this.blockAt(target.x, target.y)
      if (block) {
        const cut = block.cells
          .flatMap((c) => [
            { x: c.x - 1, y: c.y },
            { x: c.x + 1, y: c.y },
            { x: c.x, y: c.y + 1 },
          ])
          .find(
            (c) =>
              this.inField(c.x, c.y) &&
              !this.solidAt(c.x, c.y) &&
              !this.isDug(c.x, c.y),
          )
        target = cut ?? { x: this.start.tx, y: this.start.ty }
      }
      const todo = [{ x: me.tx, y: me.ty, dir: null as Dir | null }]
      const seen = new Set([cellKey(me.tx, me.ty)])
      for (let i = 0; i < todo.length; i++) {
        const c = todo[i]!
        if (c.x === target.x && c.y === target.y) {
          if (c.dir !== null) held[names[c.dir]] = true
          return frame
        }
        for (let d = 0 as Dir; d < 4; d = (d + 1) as Dir) {
          const x = c.x + DX[d]!
          const y = c.y + DY[d]!
          const key = cellKey(x, y)
          if (!this.inField(x, y) || seen.has(key)) continue
          if (this.solidAt(x, y) || this.turnipAt(x, y)) continue
          seen.add(key)
          todo.push({ x, y, dir: c.dir ?? d })
        }
      }
      return frame
    }
    const sealed = this.pilotSealed(frame, me, reach)
    if (sealed) return sealed
    // Otherwise line up with the nearest grub two or three tiles out, then
    // dig toward it to break into its tunnel (and puff next frame).
    const away = (c: { tx: number; ty: number }) =>
      Math.abs(c.tx - me.tx) + Math.abs(c.ty - me.ty)
    const grumpEnemy = this.enemies
      .filter((e) => !e.ghost)
      .sort((a, b) => away(a.m) - away(b.m))[0]
    const grump = grumpEnemy?.m
    // A puff into a calm snail's face bounces off its shell: flank it instead.
    const shelled = (d: Dir) =>
      !forStone && !!grumpEnemy && this.shellFacing(grumpEnemy, d)
    // With no grump close by, a cracked stone nearby is worth pushing open for its tool.
    const cracked = [...this.stones]
      .filter(([, s]) => s.cracked)
      .map(([k]) => ({ tx: k % COLS, ty: Math.floor(k / COLS) }))
      .sort((a, b) => away(a) - away(b))[0]
    const forStone =
      !!cracked && away(cracked) <= 5 && (!grump || away(grump) > 4)
    const target = forStone ? cracked : grump
    if (!target) return frame
    const dx = target.tx - me.tx
    const dy = target.ty - me.ty
    const dist = Math.abs(dx) + Math.abs(dy)
    if (forStone && dist === 1) {
      held[names[dx === 0 ? (dy > 0 ? 2 : 0) : dx > 0 ? 1 : 3]] = true
      return frame
    }
    const blocked = (x: number, y: number) =>
      !this.inField(x, y) || this.turnipAt(x, y) || this.solidAt(x, y)
    const queue = [{ x: me.tx, y: me.ty, dir: null as Dir | null, dist: 0 }]
    const seen = new Set([cellKey(me.tx, me.ty)])
    let best: { dir: Dir; cost: number } | null = null
    for (let i = 0; i < queue.length; i++) {
      const c = queue[i]!
      const distance = Math.abs(c.x - target.tx) + Math.abs(c.y - target.ty)
      const aligned = c.x === target.tx || c.y === target.ty
      let firingLane = aligned && distance >= 2 && distance <= reach
      if (firingLane) {
        const sx = Math.sign(target.tx - c.x)
        const sy = Math.sign(target.ty - c.y)
        for (let n = 1; n < distance; n++)
          if (blocked(c.x + sx * n, c.y + sy * n)) firingLane = false
        const lane: Dir = sx === 0 ? (sy > 0 ? 2 : 0) : sx > 0 ? 1 : 3
        if (shelled(lane)) firingLane = false
      }
      const dangerous = this.enemies.some((e) => {
        if (e.ghost || e.inflate > 0 || e.kind === 'firefly') return false
        const q = this.enemyTile(e)
        return Math.abs(q.tx - c.x) + Math.abs(q.ty - c.y) <= 1
      })
      if (c.dir !== null && !dangerous) {
        const cost =
          c.dist +
          (forStone
            ? Math.abs(distance - 1) * 4
            : firingLane
              ? 0
              : Math.abs(distance - 2) * 3 + 6)
        if (!best || cost < best.cost) best = { dir: c.dir, cost }
      }
      if (c.dist >= 14 || (dangerous && c.dir !== null)) continue
      for (let d = 0 as Dir; d < 4; d = (d + 1) as Dir) {
        const x = c.x + DX[d]!
        const y = c.y + DY[d]!
        const k = cellKey(x, y)
        if (y < 1 || blocked(x, y) || seen.has(k)) continue
        seen.add(k)
        queue.push({ x, y, dir: c.dir ?? d, dist: c.dist + 1 })
      }
    }
    const toward: Dir = dx === 0 ? (dy > 0 ? 2 : 0) : dx > 0 ? 1 : 3
    if (
      !forStone &&
      (dx === 0 || dy === 0) &&
      dist > 1 &&
      !shelled(toward) &&
      !blocked(me.tx + DX[toward]!, me.ty + DY[toward]!)
    ) {
      held[names[toward]] = true
    } else if (best) held[names[best.dir]] = true
    else if (dist <= 1) {
      for (const d of [((this.facing + 2) % 4) as Dir, 0, 1, 2, 3] as Dir[]) {
        if (!blocked(me.tx + DX[d]!, me.ty + DY[d]!)) {
          held[names[d]] = true
          break
        }
      }
    }
    return frame
  }

  /**
   * Grumps that never ghost can pace a closed pocket forever. Chasing them
   * from outside mirrors their steps. Instead wait beside a pocket end with a
   * long straight run, step in once every grump there has paced far enough
   * away, and let the lined-up puff check fire on arrival.
   */
  private pilotSealed(
    frame: InputFrame,
    me: { tx: number; ty: number },
    reach: number,
  ): InputFrame | null {
    const names = ['up', 'right', 'down', 'left'] as const
    if (
      !this.enemies.length ||
      this.enemies.some(
        (e) => e.ghost || e.surfacing || e.inflate > 0 || GRUMPS[e.kind].ghosts,
      )
    )
      return null
    const pocketOf = (x: number, y: number) => {
      const found = new Set([cellKey(x, y)])
      const todo = [{ x, y }]
      for (let i = 0; i < todo.length; i++) {
        const c = todo[i]!
        for (let d = 0; d < 4; d++) {
          const nx = c.x + DX[d]!
          const ny = c.y + DY[d]!
          const key = cellKey(nx, ny)
          if (found.has(key) || ny < 1 || !this.inField(nx, ny)) continue
          if (!this.isDug(nx, ny) || this.turnipAt(nx, ny)) continue
          if (!this.linked(c.x, c.y, nx, ny)) continue
          found.add(key)
          todo.push({ x: nx, y: ny })
        }
        if (found.size > 16) break
      }
      return found
    }
    const mine = pocketOf(me.tx, me.ty)
    const closed = new Set<number>()
    for (const e of this.enemies) {
      const q = this.enemyTile(e)
      if (mine.has(cellKey(q.tx, q.ty))) return null
      for (const key of pocketOf(q.tx, q.ty)) closed.add(key)
    }
    const away = (e: { m: { tx: number; ty: number } }) =>
      Math.abs(e.m.tx - me.tx) + Math.abs(e.m.ty - me.ty)
    const target =
      this.enemies.find((e) => e.queen) ??
      [...this.enemies].sort((a, b) => away(a) - away(b))[0]!
    const t = this.enemyTile(target)
    const pocket = pocketOf(t.tx, t.ty)
    if (pocket.size > 16) return null
    const inside = this.enemies.filter((e) =>
      pocket.has(cellKey(this.enemyTile(e).tx, this.enemyTile(e).ty)),
    )
    const blocked = (x: number, y: number) =>
      y < 1 || !this.inField(x, y) || this.solidAt(x, y) || this.turnipAt(x, y)
    // Every entry: Buddy waits on N and steps in direction d onto pocket tile P.
    const entries: Array<{ n: Cell; p: Cell; d: Dir; run: number }> = []
    for (const key of pocket) {
      const p = { x: key % COLS, y: Math.floor(key / COLS) }
      for (let d = 0 as Dir; d < 4; d = (d + 1) as Dir) {
        const n = { x: p.x - DX[d]!, y: p.y - DY[d]! }
        if (blocked(n.x, n.y) || closed.has(cellKey(n.x, n.y))) continue
        let run = 1
        let x = p.x
        let y = p.y
        while (run <= reach) {
          const nx = x + DX[d]!
          const ny = y + DY[d]!
          if (!pocket.has(cellKey(nx, ny)) || !this.linked(x, y, nx, ny)) break
          x = nx
          y = ny
          run++
        }
        if (run >= 3) entries.push({ n, p, d, run })
      }
    }
    if (!entries.length) return null
    // Walk (digging as needed) to the nearest good entry without opening any pocket.
    const todo = [{ x: me.tx, y: me.ty, dir: null as Dir | null, dist: 0 }]
    const seen = new Set([cellKey(me.tx, me.ty)])
    for (let i = 0; i < todo.length; i++) {
      const c = todo[i]!
      const entry = entries
        .filter((e) => e.n.x === c.x && e.n.y === c.y)
        .sort((a, b) => b.run - a.run)[0]
      if (entry) {
        if (c.dir !== null) {
          frame.held[names[c.dir]] = true
          return frame
        }
        // At the entry: step in only when no grump inside is on P or
        // heading onto a tile beside it, and the target sits on the puff line.
        const gap = (x: number, y: number) =>
          Math.abs(x - entry.p.x) + Math.abs(y - entry.p.y)
        const clear = inside.every((e) => {
          const now = gap(e.m.tx, e.m.ty)
          const next = gap(e.m.nx, e.m.ny)
          return now >= 1 && next >= 1 && (next >= now || next >= 2)
        })
        const onLine = [target].some((e) => {
          const q = this.enemyTile(e)
          const along =
            DX[entry.d] === 0 ? q.tx === entry.p.x : q.ty === entry.p.y
          return along && gap(q.tx, q.ty) >= 1 && gap(q.tx, q.ty) < entry.run
        })
        // A crew packed into a pocket as long as itself always has a grump at
        // its end. Then accept the bump: stepping in links the pocket to
        // Buddy's tunnels, and the crew can finally come out to be puffed.
        if (onLine && (clear || this.levelTick % 600 === 0))
          frame.held[names[entry.d]] = true
        return frame
      }
      if (c.dist >= 30) continue
      for (let d = 0 as Dir; d < 4; d = (d + 1) as Dir) {
        const x = c.x + DX[d]!
        const y = c.y + DY[d]!
        const key = cellKey(x, y)
        if (seen.has(key) || blocked(x, y) || closed.has(key)) continue
        seen.add(key)
        todo.push({ x, y, dir: c.dir ?? d, dist: c.dist + 1 })
      }
    }
    return null
  }

  /** Plan a gravity-fed channel, then dig its first missing edge via controls. */
  private pilotWater(
    frame: InputFrame,
    target = this.remainingTargets[0],
  ): InputFrame {
    const names = ['up', 'right', 'down', 'left'] as const
    const me = this.playerTile()
    if (!target) return frame
    const springs = this.plan.springs ?? []
    const cells = springs.map((c) => ({ ...c, parent: -1 }))
    const seen = new Set(cells.map((c) => cellKey(c.x, c.y)))
    const blocked = (x: number, y: number) =>
      !this.inField(x, y) || y < 1 || this.solidAt(x, y) || this.turnipAt(x, y)
    let end = -1
    for (let i = 0; i < cells.length; i++) {
      const c = cells[i]!
      if (c.x === target.x && c.y === target.y) {
        end = i
        break
      }
      for (const d of [2, 1, 3]) {
        const x = c.x + DX[d]!,
          y = c.y + DY[d]!
        const key = cellKey(x, y)
        if (blocked(x, y) || seen.has(key)) continue
        seen.add(key)
        cells.push({ x, y, parent: i })
      }
    }
    if (end < 0) return frame
    const path = [] as Cell[]
    for (let i = end; i >= 0; i = cells[i]!.parent) path.unshift(cells[i]!)
    const edge = path.findIndex(
      (c, i) =>
        i > 0 &&
        (!this.isDug(c.x, c.y) ||
          !this.linked(path[i - 1]!.x, path[i - 1]!.y, c.x, c.y)),
    )
    if (edge < 1) return frame // already connected: let water propagate
    const from = path[edge - 1]!,
      to = path[edge]!
    if (me.tx === from.x && me.ty === from.y) {
      const d = DX.findIndex(
        (x, i) => x === to.x - from.x && DY[i] === to.y - from.y,
      )
      if (d >= 0) frame.held[names[d]!] = true
      return frame
    }
    const queue = [{ x: me.tx, y: me.ty, dir: -1 }]
    const walked = new Set([cellKey(me.tx, me.ty)])
    for (let i = 0; i < queue.length; i++) {
      const c = queue[i]!
      if (c.x === from.x && c.y === from.y) {
        if (c.dir >= 0) frame.held[names[c.dir]!] = true
        return frame
      }
      for (let d = 0; d < 4; d++) {
        const x = c.x + DX[d]!,
          y = c.y + DY[d]!
        const key = cellKey(x, y)
        if (blocked(x, y) || walked.has(key)) continue
        walked.add(key)
        queue.push({ x, y, dir: c.dir < 0 ? d : c.dir })
      }
    }
    return frame
  }

  // --- render -------------------------------------------------------------------

  render(g: CanvasRenderingContext2D) {
    if (this.modeMenu) {
      this.renderModeMenu(g)
      return
    }
    if (this.deepDig) {
      this.deepDig.render(g)
      return
    }
    if (this.ending) {
      this.renderSurface(g)
      hudPanel(g, 8, 192, W - 16, 62, RAMPS.purple)
      drawText(
        g,
        this.ending === 'true' ? 'MOONLIT BLOOM!' : 'THE GARDEN IS SAFE!',
        W / 2,
        198,
        { align: 'center', color: RAMPS.gold[4] },
      )
      drawText(g, 'THE YEAR UNDER THE GARDEN', W / 2, 211, {
        align: 'center',
        color: RAMPS.cream[4],
      })
      drawText(g, 'A KIND ROBOTS ARCADE GAME', W / 2, 221, {
        align: 'center',
        color: RAMPS.cream[4],
      })
      drawText(
        g,
        this.year === 1 ? 'A: SECOND YEAR' : 'A: FINISH',
        W / 2,
        239,
        { align: 'center', color: RAMPS.gold[4] },
      )
      return
    }
    if (this.deep) {
      this.deep.render(g)
      return
    }
    if (this.shed || (this.levelClear > 0 && this.level <= 24)) {
      this.renderSurface(g)
      return
    }
    const set =
      this.plan.season === 'spring'
        ? 0
        : this.plan.season === 'summer'
          ? 1
          : this.plan.season === 'autumn'
            ? 3
            : this.plan.season === 'winter'
              ? 4
              : (this.level - 1) % 3
    this.renderGarden(g, set)
    if (this.level === 26) {
      // Glass soil: reveal the twelve prizes and silhouettes through uncut cells.
      g.fillStyle = rgba(RAMPS.sky[3], 0.22)
      g.fillRect(0, FY, W, ROWS * T)
    }
    for (const [k, until] of this.slime) {
      if (until <= this.tick) continue
      const p = centre(k % COLS, Math.floor(k / COLS))
      g.fillStyle = rgba(RAMPS.teal[3], 0.7)
      g.fillRect(p.x - 6, p.y + 5, 12, 2)
    }
    for (const s of this.slumps) this.renderSlump(g, s, set)
    for (const [k, stone] of this.stones) this.renderStone(g, k, stone)
    for (const t of this.turnips) this.renderTurnip(g, t)
    if (this.veggie) this.renderVeggie(g)
    for (const v of this.greenhouseVeggies) {
      const p = centre(v.at.x, v.at.y)
      glow(g, p.x, p.y, 10, RAMPS.gold[4], 0.4)
      drawSprite(g, VEGGIE_SPRITES[v.prize.name]!, p.x, p.y)
    }
    for (const e of this.enemies) if (e.fleeing) this.renderEscapePath(g, e)
    for (const e of this.enemies) this.renderEnemy(g, e)
    for (const e of this.enemies) {
      if (!e.ghost && (e.fire > 0 || e.fireWarn > 0)) this.renderFire(g, e)
      if (!e.ghost && e.spray > 0) this.renderDirtSpray(g, e)
    }
    if (this.stream) this.renderStream(g)
    if (this.spray) this.renderSprinkler(g)
    if (this.toolOn('headlamp') && this.dead === 0) {
      const p = at(this.player)
      glow(g, p.x, p.y, this.lightRadius() * T, RAMPS.cream[4], 0.18)
    }
    if (this.dead === 0 && !this.over) {
      this.renderBuddy(g)
      if (this.partner)
        this.withPartner(() => {
          if (this.stream) this.renderStream(g)
          if (this.spray) this.renderSprinkler(g)
          this.renderBuddy(g)
        })
    }
    for (const f of this.floating) this.renderFloating(g, f)
    for (const p of this.particles) {
      const x = Math.round(p.x)
      const y = Math.round(p.y)
      g.globalAlpha = Math.max(0, p.life / 30)
      g.fillStyle = INK
      g.fillRect(x - 1, y - 1, 3, 3)
      g.fillStyle = p.color
      g.fillRect(x - 1, y - 1, 2, 2)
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
    this.renderSeasonFeatures(g)
    this.renderBoss(g)
    vignette(g, W, H, 0.25)
    this.renderHud(g)
  }

  private renderModeMenu(g: CanvasRenderingContext2D) {
    bandedGradient(
      g,
      0,
      0,
      W,
      H,
      [RAMPS.night[1], RAMPS.earth[2], RAMPS.leaf[1]],
      10,
    )
    const center = (text: string, y: number, scale = 1) =>
      drawText(g, text, W / 2, y, {
        align: 'center',
        scale,
        color: RAMPS.cream[4],
        outline: INK,
      })
    if (this.recordsMenu) {
      center(
        this.recordsMenu === 'trial' ? 'GARDEN TIME TRIAL' : 'GARDEN MEDALS',
        14,
        2,
      )
      center('CLEAN / CRUSH / PAR', 34)
      const page = Math.floor((this.gardenChoice - 1) / 8)
      for (let n = page * 8; n < page * 8 + 8; n++) {
        const y = 52 + (n % 8) * 21
        hudPanel(
          g,
          10,
          y,
          W - 20,
          19,
          n + 1 === this.gardenChoice ? RAMPS.teal : RAMPS.steel,
        )
        drawText(g, 'PATCH ' + (n + 1), 16, y + 6, { color: RAMPS.cream[4] })
        if (n < this.records.cleared) {
          for (let bit = 0; bit < 3; bit++)
            shadedOrb(
              g,
              94 + bit * 15,
              y + 9,
              4,
              this.records.medals[n]! & (1 << bit) ? RAMPS.gold : RAMPS.steel,
            )
          const time = this.records.times[n]!
          drawText(
            g,
            time ? (time / 60).toFixed(1) + 'S' : 'NO TIME',
            238,
            y + 6,
            { align: 'right', color: RAMPS.cream[4] },
          )
        } else
          drawText(g, 'LOCKED', 238, y + 6, {
            align: 'right',
            color: RAMPS.gold[4],
          })
      }
      center('UP / DOWN  SELECT  B BACK', 239)
      return
    }
    center('THE YEAR UNDER', 17, 2)
    center('THE GARDEN', 35, 2)
    const labels = [
      this.level === 1 ? 'THE YEAR' : 'CONTINUE THE YEAR',
      'DEEP DIG',
      'GARDEN TIME TRIAL',
      'GARDEN MEDALS',
    ]
    labels.forEach((label, i) => {
      const y = 67 + i * 37
      hudPanel(
        g,
        19,
        y,
        W - 38,
        31,
        this.modeChoice === i ? RAMPS.teal : RAMPS.steel,
      )
      center(label, y + 12)
    })
    center('UP / DOWN   A SELECT', 230)
    center('DEEP DIG IS RANKED', 244)
  }

  private renderSurface(g: CanvasRenderingContext2D) {
    bandedGradient(
      g,
      0,
      0,
      W,
      H,
      this.ending === 'true'
        ? [RAMPS.night[0], RAMPS.night[2], RAMPS.purple[2], RAMPS.leaf[1]]
        : [RAMPS.sky[1], RAMPS.sky[3], RAMPS.leaf[2], RAMPS.earth[1]],
      12,
    )
    glow(g, W - 35, 23, 25, RAMPS.gold[3], 0.65)
    shadedOrb(g, W - 35, 23, 9, RAMPS.gold, { outline: INK })
    for (const c of CLOUDS) drawCloud(g, c.x, c.y, c.size)
    hudPanel(g, 12, 7, W - 24, 27, RAMPS.leaf)
    drawText(g, this.shed ? 'POTTING SHED' : 'SURFACE GARDEN', W / 2, 11, {
      scale: 2,
      align: 'center',
      color: RAMPS.cream[4],
      outline: INK,
    })
    drawText(
      g,
      `${this.restored}/24 PATCHES   ${this.seeds} SEEDS`,
      W / 2,
      25,
      {
        align: 'center',
        color: RAMPS.gold[4],
        outline: INK,
      },
    )
    for (let season = 0; season < 4; season++) {
      const y = 42 + season * (this.shed ? 24 : 44)
      const ramp = [RAMPS.leaf, RAMPS.gold, RAMPS.rust, RAMPS.sky][season]!
      drawText(g, SEASON_NAMES[season]!, 10, y + 5, {
        color: ramp[4],
        outline: INK,
      })
      for (let patch = 0; patch < PATCHES_PER_SEASON; patch++) {
        const garden = season * PATCHES_PER_SEASON + patch + 1
        const x = 65 + patch * 30
        const done = garden <= this.restored
        const current = garden === this.restored + 1
        bevel(g, x, y, 26, this.shed ? 20 : 35, done ? ramp : RAMPS.earth, {
          depth: 2,
        })
        if (done) {
          drawSprite(
            g,
            FLOWER_SPRITES[season]!,
            x + 13,
            y + (this.shed ? 12 : 20),
          )
        } else {
          drawText(g, String(garden), x + 13, y + 5, {
            align: 'center',
            color: RAMPS.cream[3],
            outline: INK,
          })
        }
        if (current) {
          g.strokeStyle = RAMPS.cream[4]
          g.strokeRect(x - 1, y - 1, 28, this.shed ? 22 : 37)
        }
        if (
          patch === 2 &&
          (this.golden & (1 << season) ||
            (this.mapHint && season === seasonIndex(this.level)))
        )
          shadedOrb(g, x + 22, y + 4, 3, RAMPS.gold, { outline: INK })
      }
    }
    if (!this.shed) {
      hudPanel(g, 18, 225, W - 36, 24, RAMPS.leaf)
      drawText(
        g,
        this.ending
          ? 'ALL SEASONS RESTORED'
          : this.bossDefeated
            ? 'SEASON RESTORED!'
            : 'A NEW PATCH BLOOMS!',
        W / 2,
        233,
        {
          align: 'center',
          color: RAMPS.cream[4],
          outline: INK,
        },
      )
      return
    }
    hudPanel(g, 7, 141, W - 14, 114, RAMPS.earth)
    SHED_ITEMS.forEach((item, i) => {
      const y = 147 + i * 16
      const selected = this.shedChoice === i
      if (selected) bevel(g, 11, y - 2, W - 22, 15, RAMPS.leaf, { depth: 1 })
      const icon =
        item.id === 'buddy'
          ? LIFE_SPRITE
          : item.id === 'tool'
            ? TOOL_ICONS.long
            : item.id === 'dig'
              ? TOOL_ICONS.drill
              : item.id === 'turnip'
                ? TURNIP_SPRITE
                : FLOWER_SPRITES[1]
      if (icon) drawSprite(g, icon, 23, y + 5)
      drawText(g, item.label, 36, y + 2, {
        color: this.canBuy(item.id) ? RAMPS.cream[4] : RAMPS.steel[3],
        outline: INK,
      })
      drawText(
        g,
        String(shedPrice(item.id, this.level)) + ' SEEDS',
        W - 19,
        y + 2,
        {
          align: 'right',
          color: RAMPS.gold[4],
          outline: INK,
        },
      )
    })
    const leaving = this.shedChoice === SHED_ITEMS.length
    if (leaving) bevel(g, 11, 225, W - 22, 13, RAMPS.leaf, { depth: 1 })
    drawText(g, 'CONTINUE TO GARDEN ' + this.level, W / 2, 228, {
      align: 'center',
      color: RAMPS.cream[4],
      outline: INK,
    })
    drawText(
      g,
      leaving ? 'A LEAVE' : SHED_ITEMS[this.shedChoice]!.detail,
      W / 2,
      244,
      {
        align: 'center',
        color: RAMPS.gold[4],
        outline: INK,
      },
    )
  }

  private renderBoss(g: CanvasRenderingContext2D) {
    const b = this.boss
    if (!b) return
    const q = centre(b.x, b.y)
    const queen = b.kind === 'thimble'
    if (b.kind === 'wiggleworth') {
      for (let i = 0; i < 6; i++) {
        const x = 40 + i * 32
        shadedOrb(
          g,
          x,
          q.y + Math.sin(this.tick / 12 + i) * 5,
          13,
          RAMPS.rust,
          { outline: INK },
        )
      }
      glow(g, q.x, q.y, 24, RAMPS.gold[4], 0.6)
      shadedOrb(g, q.x, q.y, 11, b.phase === 3 ? RAMPS.pink : RAMPS.gold, {
        outline: INK,
      })
      hudPanel(g, 42, FY + 2, 172, 21, RAMPS.rust)
      drawText(g, 'WIGGLEWORTH ' + b.phase + '/3', W / 2, FY + 5, {
        align: 'center',
        color: RAMPS.cream[4],
      })
      drawText(g, BOSS_HINTS.wiggleworth[b.phase - 1]!, W / 2, FY + 14, {
        align: 'center',
        color: RAMPS.gold[4],
      })
      if (b.phase === 1 && b.ticks % 180 < 110) {
        g.fillStyle = rgba(RAMPS.rust[4], 0.3)
        g.fillRect(0, centre(0, b.steamRow).y - 6, W, 12)
      }
      return
    }
    if (b.kind === 'tangle' || b.kind === 'glacier') {
      const root = b.kind === 'tangle'
      const ramp = root ? RAMPS.leaf : RAMPS.sky
      const phaseTick = b.ticks % (b.phase === 2 && !root ? 200 : 240)
      if ((root && b.phase === 1) || (!root && b.phase === 2)) {
        g.fillStyle =
          phaseTick >= 100 && phaseTick < 135
            ? rgba(ramp[4], 0.75)
            : rgba(ramp[3], 0.22)
        if (phaseTick < 135) g.fillRect(b.strikeCol * T, FY, T, H - FY)
      } else if (!root && b.phase === 1 && phaseTick < 100) {
        g.fillStyle = rgba(ramp[3], 0.35)
        g.fillRect(0, centre(0, b.steamRow).y - 7, W, 14)
      } else if (!root && b.phase === 3 && phaseTick < 170) {
        g.fillStyle = rgba(ramp[3], 0.25)
        g.fillRect(0, q.y - 10, W, 20)
      }
      glow(g, q.x, q.y, 28, ramp[4], 0.5)
      shadedOrb(g, q.x, q.y, 20, ramp, { outline: INK })
      for (let i = -2; i <= 2; i++)
        shadedOrb(
          g,
          q.x + i * 8,
          q.y + 12 + Math.sin(this.tick / 8 + i) * 4,
          6,
          ramp,
          { outline: INK },
        )
      if (root && b.phase === 3)
        for (let i = -1; i <= 1; i++)
          shadedOrb(g, q.x + i * 10, q.y - 17, 7, RAMPS.pink, { outline: INK })
      hudPanel(g, 50, FY + 2, 156, 21, ramp)
      drawText(g, BOSS_NAMES[b.kind] + ' ' + b.phase + '/3', W / 2, FY + 5, {
        align: 'center',
        color: RAMPS.cream[4],
        outline: INK,
      })
      drawText(g, BOSS_HINTS[b.kind][b.phase - 1]!, W / 2, FY + 14, {
        align: 'center',
        color: RAMPS.cream[4],
        outline: INK,
      })
      return
    }
    if (!queen && b.phase === 1 && kettleSteam(b) !== 'quiet') {
      const hot = kettleSteam(b) === 'active'
      const y = centre(0, b.steamRow).y
      g.fillStyle = hot ? 'rgba(255,230,210,0.72)' : 'rgba(255,160,50,0.32)'
      g.fillRect(0, y - 7, W, 14)
      if (hot)
        for (let x = 0; x < W; x += 18) glow(g, x, y, 11, RAMPS.cream[4], 0.5)
    }
    if (!queen && b.phase === 3 && kettleCharge(b) !== 'stunned') {
      g.fillStyle = 'rgba(255,115,45,0.28)'
      g.fillRect(0, q.y - 9, W, 18)
    }
    if (queen && (b.phase === 3 || !queenSurfaced(b))) {
      glow(g, q.x, q.y, 25, RAMPS.purple[4], 0.55)
      for (let i = 0; i < 4; i++)
        shadedOrb(
          g,
          q.x - 15 + i * 10,
          q.y + Math.sin(this.tick / 8 + i) * 4,
          6,
          RAMPS.purple,
          { outline: INK },
        )
    } else {
      glow(g, q.x, q.y, 29, queen ? RAMPS.pink[3] : RAMPS.ember[3], 0.4)
      shadedOrb(g, q.x, q.y, 20, queen ? RAMPS.pink : RAMPS.steel, {
        outline: INK,
      })
      shadedOrb(g, q.x - 9, q.y - 4, 5, RAMPS.cream, { outline: INK })
      shadedOrb(g, q.x + 9, q.y - 4, 5, RAMPS.cream, { outline: INK })
      g.fillStyle = INK
      g.fillRect(q.x - 10, q.y - 4, 3, 3)
      g.fillRect(q.x + 8, q.y - 4, 3, 3)
      if (queen) {
        for (let i = -1; i <= 1; i++)
          shadedOrb(g, q.x + i * 9, q.y - 18, 5, RAMPS.gold, { outline: INK })
      } else if (b.phase === 2) {
        bevel(g, q.x - 18, q.y - 15, 36, 9, RAMPS.steel, { depth: 2 })
      } else if (b.phase === 3 && kettleCharge(b) === 'stunned') {
        glow(g, q.x, q.y + 15, 12, RAMPS.gold[4], 0.65)
      }
    }
    hudPanel(g, 68, FY + 2, 120, 21, queen ? RAMPS.pink : RAMPS.ember)
    drawText(g, BOSS_NAMES[b.kind] + ' ' + b.phase + '/3', W / 2, FY + 5, {
      align: 'center',
      color: RAMPS.cream[4],
      outline: INK,
    })
    const max = queen ? [12, 4, 1][b.phase - 1]! : [6, 2, 6][b.phase - 1]!
    g.fillStyle = INK
    g.fillRect(79, FY + 14, 98, 5)
    g.fillStyle = queen ? RAMPS.pink[3] : RAMPS.ember[3]
    g.fillRect(80, FY + 15, (96 * b.hp) / max, 3)
  }

  private renderSeasonFeatures(g: CanvasRenderingContext2D) {
    for (const k of this.iceWebs.keys()) {
      const p = centre(k % COLS, Math.floor(k / COLS))
      g.strokeStyle = RAMPS.sky[4]
      g.lineWidth = 1
      g.beginPath()
      g.moveTo(p.x - 6, p.y - 6)
      g.lineTo(p.x + 6, p.y + 6)
      g.moveTo(p.x + 6, p.y - 6)
      g.lineTo(p.x - 6, p.y + 6)
      g.moveTo(p.x - 7, p.y)
      g.lineTo(p.x + 7, p.y)
      g.stroke()
    }
    for (const k of this.roots) {
      const p = centre(k % COLS, Math.floor(k / COLS))
      bevel(g, p.x - 7, p.y - 7, 14, 14, RAMPS.earth, { depth: 2 })
      g.fillStyle = RAMPS.leaf[3]
      g.fillRect(p.x - 5, p.y - 2, 10, 3)
    }
    for (const k of this.water) {
      const p = centre(k % COLS, Math.floor(k / COLS))
      g.fillStyle = rgba(RAMPS.water[3], 0.65)
      g.fillRect(p.x - 7, p.y + 2, 14, 5)
      g.fillStyle = RAMPS.sky[4]
      g.fillRect(p.x - 5 + (this.tick % 4), p.y + 2, 5, 1)
    }
    for (const c of this.plan.springs ?? []) {
      const p = centre(c.x, c.y)
      glow(g, p.x, p.y, 12, RAMPS.sky[3], 0.65)
      shadedOrb(g, p.x, p.y, 4, RAMPS.water)
    }
    for (const c of this.plan.ice ?? []) {
      const p = centre(c.x, c.y)
      g.fillStyle = RAMPS.sky[3]
      g.fillRect(p.x - 6, p.y + 5, 12, 2)
    }
    for (const patch of this.plan.frost ?? [])
      for (let y = patch.y; y < patch.y + patch.height; y++)
        for (let x = patch.x; x < patch.x + patch.width; x++) {
          if (!this.frozen(x, y)) continue
          const p = centre(x, y)
          g.fillStyle = rgba(RAMPS.sky[4], 0.45)
          g.fillRect(p.x - 5, p.y - 5, 10, 1)
          g.fillRect(p.x, p.y - 5, 1, 10)
        }
    for (const [k, remaining] of this.icicleWarnings) {
      const x = k % COLS,
        y = Math.floor(k / COLS)
      const p = centre(
        x,
        y + (remaining > 35 ? 0 : Math.floor((35 - remaining) / 4)),
      )
      glow(g, p.x, p.y, 11, RAMPS.sky[4], 0.6)
      g.fillStyle = RAMPS.sky[4]
      g.fillRect(p.x - 2, p.y - 6, 4, 8)
      g.fillRect(p.x - 1, p.y + 2, 2, 5)
    }
    const lanterns = [
      ...this.plan.lanterns,
      ...[...this.litLanterns]
        .map((k) => ({
          x: k % COLS,
          y: Math.floor(k / COLS),
        }))
        .filter(
          (c) => !this.plan.lanterns.some((l) => l.x === c.x && l.y === c.y),
        ),
    ]
    for (const c of lanterns) {
      const p = centre(c.x, c.y)
      const lit = this.litLanterns.has(cellKey(c.x, c.y))
      if (lit) glow(g, p.x, p.y, 4 * T, RAMPS.gold[3], 0.25)
      g.fillStyle = lit ? RAMPS.gold[4] : RAMPS.teal[2]
      g.fillRect(p.x - 2, p.y - 4, 4, 8)
      g.fillStyle = INK
      g.fillRect(p.x - 3, p.y - 5, 6, 2)
    }
    const targets =
      this.plan.objective === 'worm-escort'
        ? this.worm
          ? [this.worm]
          : []
        : this.remainingTargets
    for (const c of targets) {
      const p = centre(c.x, c.y)
      const colour =
        this.plan.objective === 'plant-seeds'
          ? RAMPS.leaf[4]
          : this.plan.objective === 'worm-escort'
            ? RAMPS.pink[3]
            : RAMPS.gold[3]
      glow(g, p.x, p.y, 10, colour, 0.4)
      g.fillStyle = colour
      if (this.plan.objective === 'worm-escort') {
        for (let i = 0; i < 4; i++)
          shadedOrb(g, p.x - 5 + i * 3, p.y + (i % 2), 3, RAMPS.pink, {
            outline: INK,
          })
        g.fillStyle = INK
        g.fillRect(p.x + 4, p.y - 1, 1, 1)
      } else {
        g.fillRect(p.x - 3, p.y - 3, 6, 6)
        g.fillStyle = RAMPS.cream[4]
        g.fillRect(p.x - 1, p.y - 1, 2, 2)
      }
    }
    const p = at(this.player)
    if (this.carryingSeed) {
      g.fillStyle = RAMPS.leaf[4]
      g.fillRect(p.x - 2, p.y - 12, 4, 4)
    }
    for (let y = 1; y < ROWS; y++) {
      for (let x = 0; x < COLS; x++) {
        if (!this.plan.dark.some((patch) => inPatch(patch, x, y))) continue
        const c = centre(x, y)
        const radius = this.lightRadius() + (this.fireflyNearBuddy() ? 1 : 0)
        if (Math.hypot(c.x - p.x, c.y - p.y) <= radius * T) continue
        if (
          lanterns.some(
            (l) =>
              this.litLanterns.has(cellKey(l.x, l.y)) &&
              Math.hypot(l.x - x, l.y - y) <= 4,
          )
        )
          continue
        g.fillStyle = 'rgba(6, 9, 23, 0.88)'
        g.fillRect(x * T, FY + y * T, T, T)
      }
    }
  }

  private renderGarden(g: CanvasRenderingContext2D, set: number) {
    // The soil only changes when Buddy digs, so the dug garden lives on its own canvas and is
    // repainted (soil layer plus shaded tunnels) only when the dig state moves on.
    const key = `${this.level}:${this.soilVersion}`
    if (this.ground === undefined) this.ground = makeCanvas(W, H)
    const canvas = this.ground
    const soilArt = paintedPlate(
      set === 3
        ? PAINTED.soilAutumn
        : set === 4
          ? PAINTED.soilWinter
          : PAINTED.soilSpring,
    )
    const look = soilArt ? 'painted' : 'drawn'
    if (!canvas || `${key}:${look}` !== this.groundKey) {
      const k = canvas ? canvas.getContext('2d')! : g
      cachedLayer(k, `burrow-buddy-soil-${set}-${look}`, W, H, (s) =>
        paintSoil(s, SOIL_SETS[set]!, soilArt),
      )
      this.paintTunnels(k, set)
      this.groundKey = `${key}:${look}`
    }
    if (canvas) {
      g.save()
      g.imageSmoothingEnabled = false
      g.drawImage(canvas, 0, 0)
      g.restore()
    }
    for (const c of CLOUDS) {
      const x = ((c.x + this.tick * c.speed) % (W + 40)) - 20
      drawCloud(g, x, c.y, c.size)
    }
    this.renderDigFront(g, set)
  }

  /** Every dug tile and passage as one shaded channel: dark walls, a lit lip on the floor. */
  private paintTunnels(k: CanvasRenderingContext2D, set: number) {
    const mask = this.mask
    mask.fill(0)
    const top = SURFACE_Y - 2
    const open = (x0: number, y0: number, w: number, h: number) => {
      const y1 = Math.min(FIELD_BOTTOM, y0 + h)
      for (let y = Math.max(top, y0); y < y1; y++)
        mask.fill(1, y * W + x0, y * W + x0 + w)
    }
    for (let ty = 1; ty < ROWS; ty++) {
      for (let tx = 0; tx < COLS; tx++) {
        if (!this.isDug(tx, ty)) continue
        const x = tx * T
        const y = FY + ty * T
        open(x + 2, y + 2, T - 4, T - 4)
        if (tx + 1 < COLS && this.linked(tx, ty, tx + 1, ty)) {
          open(x + T - 2, y + 2, 4, T - 4)
        }
        if (this.linked(tx, ty, tx, ty - 1)) open(x + 2, y - 2, T - 4, 4)
      }
    }
    const maskAt = (x: number, y: number) =>
      x >= 0 && x < W && y >= top && y < FIELD_BOTTOM && mask[y * W + x] === 1
    // Above the grass is open sky, so a shaft breaks out of the ground with no ceiling.
    const openAt = (x: number, y: number) => y < top || maskAt(x, y)
    // Round the outer corners off, two pixels deep.
    for (let pass = 0; pass < 2; pass++) {
      const cut: number[] = []
      for (let y = top; y < FIELD_BOTTOM; y++) {
        for (let x = 0; x < W; x++) {
          if (mask[y * W + x] !== 1) continue
          const vertical = !openAt(x, y - 1) || !openAt(x, y + 1)
          const horizontal = !openAt(x - 1, y) || !openAt(x + 1, y)
          if (vertical && horizontal) cut.push(y * W + x)
        }
      }
      for (const i of cut) mask[i] = 0
    }
    const tones = TUNNEL_TONES[set]!
    for (let y = top; y < FIELD_BOTTOM; y++) {
      paintRow(k, y, (x) => {
        if (maskAt(x, y)) {
          const t = tones[bandAt(x, y)]!
          if (!openAt(x, y - 1) || !openAt(x, y - 2) || !openAt(x - 1, y))
            return t.ceil
          if (!openAt(x, y + 1)) return t.floor
          if (!openAt(x + 1, y)) return t.wall
          if (!openAt(x, y + 2)) return (x + y) & 1 ? t.floor : t.mid
          return t.mid
        }
        if (maskAt(x, y - 1) || maskAt(x - 1, y))
          return tones[bandAt(x, y)]!.lip
        if (maskAt(x, y + 1) || maskAt(x + 1, y))
          return tones[bandAt(x, y)]!.rim
        return null
      })
    }
  }

  /** The tunnel Buddy is digging right now, with soil crumbling at the face. */
  private renderDigFront(g: CanvasRenderingContext2D, set: number) {
    const m = this.player
    if (!moving(m) || this.linked(m.tx, m.ty, m.nx, m.ny) || m.ny <= 0) return
    const a = centre(m.tx, m.ty)
    const b = at(m)
    const dx = Math.sign(m.nx - m.tx)
    const dy = Math.sign(m.ny - m.ty)
    // Start at the edge of the tile Buddy left when it is already open.
    const back = this.isDug(m.tx, m.ty) ? 6 : -6
    const sx = a.x + dx * back
    const sy = a.y + dy * back
    const ex = b.x + dx * 6
    const ey = b.y + dy * 6
    const x0 = dx !== 0 ? Math.round(Math.min(sx, ex)) : a.x - 6
    const y0 = dy !== 0 ? Math.round(Math.min(sy, ey)) : a.y - 6
    const w = dx !== 0 ? Math.round(Math.abs(ex - sx)) : 12
    const h = dy !== 0 ? Math.round(Math.abs(ey - sy)) : 12
    if (w <= 0 || h <= 0) return
    const band = bandAt(
      Math.max(0, Math.min(W - 1, Math.round(b.x))),
      Math.round(b.y),
    )
    const t = TUNNEL_TONES[set]![band]!
    g.fillStyle = t.mid
    g.fillRect(x0, y0, w, h)
    if (dx !== 0) {
      g.fillStyle = t.rim
      g.fillRect(x0, y0 - 1, w, 1)
      g.fillStyle = t.ceil
      g.fillRect(x0, y0, w, 2)
      g.fillStyle = t.floor
      g.fillRect(x0, y0 + h - 1, w, 1)
      g.fillStyle = t.lip
      g.fillRect(x0, y0 + h, w, 1)
      g.fillStyle = dx > 0 ? t.lip : t.rim
      g.fillRect(dx > 0 ? x0 + w : x0 - 1, y0, 1, h)
    } else {
      g.fillStyle = t.rim
      g.fillRect(x0 - 1, y0, 1, h)
      g.fillStyle = t.lip
      g.fillRect(x0 + w, y0, 1, h)
      g.fillStyle = t.ceil
      g.fillRect(x0, y0, 1, h)
      g.fillStyle = t.wall
      g.fillRect(x0 + w - 1, y0, 1, h)
      if (dy > 0) {
        g.fillStyle = t.floor
        g.fillRect(x0, y0 + h - 1, w, 1)
        g.fillStyle = t.lip
        g.fillRect(x0, y0 + h, w, 1)
      } else {
        g.fillStyle = t.rim
        g.fillRect(x0, y0 - 1, w, 1)
        g.fillStyle = t.ceil
        g.fillRect(x0, y0, w, 2)
      }
    }
    // Crumbs tumbling off the dig face.
    const soil = SOIL_SETS[set]![band]!
    const faceX = dx > 0 ? x0 + w : dx < 0 ? x0 : a.x
    const faceY = dy > 0 ? y0 + h : dy < 0 ? y0 : a.y
    for (let i = 0; i < 4; i++) {
      const k = (this.tick * 3 + i * 7) % 9
      const along = 1 + (k % 3)
      const across = k - 4
      const cx = faceX - dx * along + (dx === 0 ? across : 0)
      const cy = faceY - dy * along + (dy === 0 ? across : 0)
      g.fillStyle = i % 2 ? soil[3] : soil[1]
      g.fillRect(Math.round(cx), Math.round(cy), i === 0 ? 2 : 1, 1)
    }
  }

  private renderTurnip(g: CanvasRenderingContext2D, t: Turnip) {
    const wobble =
      t.state === 'wobble' ? Math.round(Math.sin(this.tick) * 1.5) : 0
    const x = t.tx * T + T / 2 + wobble
    const y = FY + t.ty * T + t.drop + T / 2 + this.slumpOffset(t.tx, t.ty)
    if (t.state === 'broken') {
      drawSprite(g, TURNIP_BROKEN, x, y, { alpha: t.t / 30 })
      return
    }
    if (t.state === 'fall') {
      // A puff of loose soil trailing the drop.
      g.fillStyle = rgba(RAMPS.cream[2], 0.6)
      const k = Math.floor(this.tick / 2) % 3
      g.fillRect(x - 5 + k, y - 12, 1, 1)
      g.fillRect(x + 3 - k, y - 14, 1, 1)
      g.fillRect(x - 1, y - 16 + k, 1, 1)
    }
    drawPainted(
      g,
      PAINTED.turnip,
      x - PAINTED_BOX / 2,
      y + 8 - PAINTED_BOX,
      PAINTED_BOX,
      PAINTED_BOX,
      () => drawSprite(g, TURNIP_SPRITE, x, y - 1),
      SPRITE,
    )
  }

  private renderVeggie(g: CanvasRenderingContext2D) {
    const c = centre(this.start.tx, this.start.ty)
    const veggie = this.veggie!
    if (veggie.ticks < 120 && Math.floor(this.tick / 6) % 2) return
    const golden = veggie.prize === GOLDEN_BEET
    glow(g, c.x, c.y, 14 + Math.sin(this.tick / 8) * 2, RAMPS.gold[3], 0.5)
    if (golden) glow(g, c.x, c.y, 22, RAMPS.gold[4], 0.35)
    dropShadow(g, c.x, c.y + 6, 4, 1.2)
    drawSprite(
      g,
      VEGGIE_SPRITES[veggie.prize.name]!,
      c.x,
      c.y + Math.round(Math.sin(this.tick / 10)),
    )
    const twinkle = Math.floor(this.tick / 8) % 4
    if (twinkle < 2) {
      const sx = c.x + (twinkle ? -6 : 6)
      const sy = c.y + (twinkle ? -5 : 2)
      g.fillStyle = RAMPS.gold[4]
      g.fillRect(sx - 1, sy, 3, 1)
      g.fillRect(sx, sy - 1, 1, 3)
    }
  }

  private renderEnemy(g: CanvasRenderingContext2D, e: Enemy) {
    if (e.surfacing) {
      const p = centre(e.surfacing.x, e.surfacing.y)
      glow(g, p.x, p.y, 12, RAMPS.sky[4], 0.7)
      shadedOrb(g, p.x, p.y + 4, 6, RAMPS.steel)
      return
    }
    const p = this.enemyPos(e)
    // Pixel sprites flip to face the way they last headed across, never rotate.
    let flip = this.lastFlip.get(e) ?? false
    if (e.facing === 1) flip = false
    else if (e.facing === 3) flip = true
    this.lastFlip.set(e, flip)
    if (e.ghost) {
      // A ghost is just goggles drifting through the soil, its body a faint shimmer.
      const body =
        e.kind === 'mimic' ? TURNIP_SPRITE : MOOD_SPRITES[e.kind].calm[0]!
      const shimmer = Math.floor(this.tick / 3) % 2
      drawSprite(g, body, p.x, p.y, {
        flipX: flip,
        alpha: 0.2 + shimmer * 0.08,
      })
      glow(g, p.x, p.y, 12, RAMPS.purple[3], 0.3)
      drawSprite(g, GHOST_SPRITE, p.x, p.y - 1)
      return
    }
    if (e.kind === 'rootworm' && !e.ghost) {
      for (let i = e.segments - 2; i >= 0; i--) {
        const cell = e.inflate === 0 ? e.trail[i] : undefined
        if (cell && this.solidAt(cell.x, cell.y)) continue
        const q = cell
          ? centre(cell.x, cell.y)
          : { x: p.x + (i + 1) * 4, y: p.y + 4 }
        shadedOrb(g, q.x, q.y, 6, RAMPS.leaf)
      }
    }
    if (e.chewTarget) {
      const q = centre(e.chewTarget.x, e.chewTarget.y)
      glow(g, q.x, q.y, 10, RAMPS.gold[3], 0.45)
      for (let i = 0; i < 5; i++) {
        g.fillStyle = RAMPS.earth[3]
        g.fillRect(q.x - 5 + i * 2, q.y - ((this.tick + i * 3) % 9), 2, 2)
      }
    }
    if (e.inflate > 0) {
      const sprite = PUFFED_SPRITES[e.kind][Math.min(3, e.inflate) - 1]!
      dropShadow(g, p.x, p.y + 6, sprite.width * 0.35, 1.5)
      drawSprite(g, sprite, p.x, p.y, { flipX: flip })
      return
    }
    const frame = moving(e.m) ? Math.floor(this.tick / 8) % 2 : 0
    if (e.kind === 'mimic') {
      // Just a turnip... except it sits in a tunnel, and now and then it blinks.
      const awake = e.awake > 0
      const blink =
        this.toolOn('headlamp') ||
        (this.tick + e.spawn.tx * 37) % MIMIC_BLINK_EVERY < MIMIC_BLINK
      const sprite = awake
        ? MIMIC_SPRITES.awake
        : blink
          ? MIMIC_SPRITES.blink
          : TURNIP_SPRITE
      const hop =
        awake && moving(e.m)
          ? -Math.abs(Math.round(Math.sin(this.tick / 4) * 3))
          : 0
      drawSprite(g, sprite, p.x, p.y - 1 + hop, { flipX: flip })
      return
    }
    dropShadow(g, p.x, p.y + 7, 5, 1.5, 0.4)
    if (e.kind === 'pillbug' && e.curl > 0) {
      const rock = Math.floor(this.tick / 10) % 2
      drawSprite(g, PILLBUG_BALL_SPRITE, p.x + rock, p.y + 1)
      return
    }
    if (e.kind === 'firefly') glow(g, p.x, p.y, 14, RAMPS.gold[4], 0.45)
    const mood = this.grumpMood(e)
    const hot = e.fireWarn > 0 && Math.floor(this.tick / 4) % 2 === 0
    const sprites = hot
      ? BEETLE_HOT_SPRITES
      : MOOD_SPRITES[e.kind][mood === 'restless' ? 'restless' : 'calm']
    const pixel = () =>
      drawSprite(g, sprites[frame]!, p.x, p.y, { flipX: flip })
    const painted =
      hot || e.queen
        ? undefined
        : e.kind === 'grub'
          ? PAINTED.grub
          : e.kind === 'beetle'
            ? PAINTED.beetle
            : undefined
    if (painted)
      drawPainted(
        g,
        painted,
        p.x - PAINTED_BOX / 2,
        p.y + 8 - PAINTED_BOX - frame,
        PAINTED_BOX,
        PAINTED_BOX,
        pixel,
        { ...SPRITE, flipX: flip },
      )
    else pixel()
    if (e.kind === 'termite' && e.queen) {
      g.fillStyle = RAMPS.gold[4]
      g.fillRect(p.x - 3, p.y - 8, 7, 2)
      g.fillRect(p.x - 3, p.y - 10, 2, 2)
      g.fillRect(p.x + 2, p.y - 10, 2, 2)
    }
    if (mood === 'restless') {
      // Grumbling: a little puff of steam over its head.
      const k = Math.floor(this.tick / 6) % 3
      g.fillStyle = rgba(RAMPS.cream[4], 0.8)
      g.fillRect(Math.round(p.x) - 3 + k, Math.round(p.y) - 11 - k, 2, 2)
      g.fillRect(Math.round(p.x) + 2 - k, Math.round(p.y) - 13 + k, 1, 1)
    }
  }

  /** How far a slump block carrying this cell has slid into its next row. */
  private slumpOffset(tx: number, ty: number): number {
    const s = this.blockAt(tx, ty)
    return s?.state === 'fall' ? s.drop : 0
  }

  /** The light round Buddy: the headlamp widens it (dark pockets arrive with the Seasons). */
  lightRadius(): number {
    return this.toolOn('headlamp') ? HEADLAMP_RADIUS : LAMP_RADIUS
  }

  /** A slump block: a chunk of the soil set apart by its fault lines, creaking before it slides. */
  private renderSlump(g: CanvasRenderingContext2D, s: Slump, set: number) {
    const shake =
      s.state === 'creak' ? (Math.floor(this.tick / 3) % 2 ? 1 : -1) : 0
    const dy = s.state === 'fall' ? s.drop : 0
    const inBlock = (x: number, y: number) =>
      s.cells.some((c) => c.x === x && c.y === y)
    const tones = TUNNEL_TONES[set]!
    s.cells.forEach((c, i) => {
      const cx = c.x * T + T / 2
      const band = bandAt(cx, FY + c.y * T + T / 2)
      const ramp = SOIL_SETS[set]![band]!
      const x = c.x * T + shake
      const y = FY + c.y * T + dy
      if (dy > 0 && !inBlock(c.x, c.y - 1)) {
        g.fillStyle = tones[band]!.mid
        g.fillRect(c.x * T, FY + c.y * T, T, dy)
      }
      g.fillStyle = ramp[2]
      g.fillRect(x, y, T, T)
      g.fillStyle = ramp[1]
      for (let k = 0; k < 5; k++) {
        const px = Math.floor(soilHash(i * 5 + k, 3) * (T - 2)) + 1
        const py = Math.floor(soilHash(i * 5 + k, 9) * (T - 2)) + 1
        g.fillRect(x + px, y + py, 1, 1)
      }
      g.fillStyle = ramp[3]
      if (!inBlock(c.x, c.y - 1)) g.fillRect(x, y, T, 2)
      if (!inBlock(c.x - 1, c.y)) g.fillRect(x, y, 1, T)
      g.fillStyle = ramp[0]
      if (!inBlock(c.x, c.y + 1)) g.fillRect(x, y + T - 2, T, 2)
      if (!inBlock(c.x + 1, c.y)) g.fillRect(x + T - 1, y, 1, T)
      // The fault line round the block, and a crack through every chunk.
      g.fillStyle = INK
      if (!inBlock(c.x, c.y - 1)) g.fillRect(x, y - 1, T, 1)
      if (!inBlock(c.x, c.y + 1)) g.fillRect(x, y + T, T, 1)
      if (!inBlock(c.x - 1, c.y)) g.fillRect(x - 1, y, 1, T)
      if (!inBlock(c.x + 1, c.y)) g.fillRect(x + T, y, 1, T)
      g.fillStyle = mix(INK, ramp[0], 0.5)
      const h = soilHash(i, 17)
      let ky = y + 4 + Math.floor(h * 8)
      for (let kx = 1; kx < T - 1; kx += 2) {
        ky += soilHash(i * 13 + kx, 5) > 0.5 ? 1 : -1
        ky = Math.max(y + 3, Math.min(y + T - 4, ky))
        g.fillRect(x + kx, ky, 2, 1)
      }
    })
    if (s.state === 'creak') {
      // Crumbs trickle off the bottom edge: the tell that it is about to go.
      g.fillStyle = RAMPS.cream[2]
      for (const c of leadingCells(s.cells)) {
        const k = (this.tick + c.x * 5) % 12
        g.fillRect(c.x * T + 4 + ((c.x * 7) % 8), FY + c.y * T + k, 1, 2)
      }
    }
    for (const r of s.riders) {
      const sprite =
        r.kind === 'mimic' ? TURNIP_SPRITE : MOOD_SPRITES[r.kind].restless[0]!
      drawSprite(g, sprite, r.x, r.y + dy)
    }
  }

  private renderStone(g: CanvasRenderingContext2D, k: number, stone: Stone) {
    const tx = k % COLS
    const ty = Math.floor(k / COLS)
    const c = centre(tx, ty)
    const y = c.y + this.slumpOffset(tx, ty)
    if (!stone.cracked) {
      drawSprite(g, BOULDER_SPRITE, c.x, y)
      return
    }
    const jiggle = stone.push > 0 && this.tick % 4 < 2 ? 1 : 0
    const colour = TOOL_COLOURS[stone.cracked]
    glow(g, c.x, y, 9 + Math.sin(this.tick / 9) * 2, colour[3], 0.35)
    drawSprite(g, CRACKED_SPRITES[stone.cracked], c.x + jiggle, y)
    if (Math.floor(this.tick / 10) % 6 === 0) {
      g.fillStyle = colour[4]
      g.fillRect(c.x + 3, y - 4, 1, 3)
      g.fillRect(c.x + 2, y - 3, 3, 1)
    }
  }

  /** The escaping last grump shows the way it is going: a dotted trail to the corner. */
  private renderEscapePath(g: CanvasRenderingContext2D, e: Enemy) {
    const goal = centre(0, 0)
    const dx = goal.x - e.gx
    const dy = goal.y - e.gy
    const steps = Math.floor(Math.hypot(dx, dy) / 7)
    for (let i = 1; i < steps; i++) {
      if ((i + Math.floor(this.tick / 5)) % 3 === 0) continue
      const x = Math.round(e.gx + (dx * i) / steps)
      const y = Math.round(e.gy + (dy * i) / steps)
      g.fillStyle = INK
      g.fillRect(x - 1, y - 1, 3, 3)
      g.fillStyle = RAMPS.gold[4]
      g.fillRect(x, y, 1, 1)
    }
    g.fillStyle = INK
    g.fillRect(goal.x - 4, goal.y - 10, 1, 12)
    g.fillStyle = RAMPS.ember[3]
    g.fillRect(goal.x - 3, goal.y - 10, 5, 2)
    g.fillRect(goal.x - 3, goal.y - 8, 3, 2)
  }

  /** A mole cricket's tell: dirt spraying from the face it is about to dig. */
  private renderDirtSpray(g: CanvasRenderingContext2D, e: Enemy) {
    const d = this.cricketStep(e)
    if (d === null) return
    const p = at(e.m)
    const fx = p.x + DX[d]! * 9
    const fy = p.y + DY[d]! * 9
    for (let i = 0; i < 6; i++) {
      const k = (this.tick * 2 + i * 5) % 10
      const sx = fx + DX[d]! * (k / 2) + (DY[d] ? (i - 3) * 2 : 0)
      const sy = fy + DY[d]! * (k / 2) + (DX[d] ? (i - 3) * 2 : 0) - (k % 3)
      g.fillStyle = i % 2 ? RAMPS.earth[3] : RAMPS.earth[1]
      g.fillRect(Math.round(sx), Math.round(sy), 2, 1)
    }
  }

  private renderSprinkler(g: CanvasRenderingContext2D) {
    const s = this.spray!
    const dx = s.x1 - s.x0
    const dy = s.y1 - s.y0
    const len = Math.max(1, Math.hypot(dx, dy))
    g.globalAlpha = Math.min(1, s.t / 12)
    for (let i = 0; i < len; i += 3) {
      const f = i / len
      const wob = ((i + this.tick * 2) % 5) - 2
      const x = s.x0 + dx * f + (dy ? wob : 0)
      const y = s.y0 + dy * f + (dx ? wob : 0)
      g.fillStyle = i % 2 ? RAMPS.sky[3] : RAMPS.water[4]
      g.fillRect(Math.round(x), Math.round(y), 2, 2)
    }
    g.globalAlpha = 1
    glow(g, s.x1, s.y1, 10, RAMPS.sky[3], 0.4)
  }

  /** A beetle's warning glow and its breath of fire, lit with colour math. */
  private renderFire(g: CanvasRenderingContext2D, e: Enemy) {
    const c = at(e.m)
    const dir = e.facing === 1 ? 1 : -1
    if (e.fireWarn > 0) {
      const charge = 1 - e.fireWarn / 40
      glow(g, c.x, c.y, 12 + charge * 6, RAMPS.ember[3], 0.25 + charge * 0.3)
      glow(g, c.x + dir * 8, c.y, 4 + charge * 4, RAMPS.gold[4], 0.7)
      return
    }
    const f = this.flameSpan(e)
    const mouth = dir > 0 ? f.x0 : f.x1
    glow(g, (f.x0 + f.x1) / 2, f.y, 26, RAMPS.ember[3], 0.55)
    glow(g, mouth, f.y, 12, RAMPS.gold[4], 0.6)
    const len = f.x1 - f.x0
    const layers = [
      [RAMPS.ember[0], 1.25],
      [RAMPS.ember[2], 1],
      [RAMPS.ember[3], 0.65],
      [RAMPS.ember[4], 0.35],
    ] as const
    for (const [colour, k] of layers) {
      g.fillStyle = colour
      for (let i = 0; i < len; i += 2) {
        const t = i / len
        const flick = ((i * 7 + this.tick * 3) % 5) - 2
        const h = Math.round(
          (3 + Math.sin(t * Math.PI * 0.85) * 7 + flick * 0.5) * k,
        )
        if (h <= 0 || (k < 0.5 && t > 0.75)) continue
        const x = dir > 0 ? f.x0 + i : f.x1 - i - 2
        g.fillRect(x, Math.round(f.y - h / 2), 2, h)
      }
    }
    g.fillStyle = RAMPS.gold[4]
    for (let i = 0; i < 3; i++) {
      const k = (this.tick * 5 + i * 11) % len
      const x = dir > 0 ? f.x0 + k : f.x1 - k
      g.fillRect(x, Math.round(f.y - 6 + ((k * 3 + i * 5) % 12)), 1, 1)
    }
  }

  private renderFloating(g: CanvasRenderingContext2D, f: Floating) {
    const x = Math.round(f.x + Math.sin(f.life / 6) * 1.5)
    const y = Math.round(f.y)
    g.save()
    g.globalAlpha *= Math.min(1, f.life / 30)
    g.fillStyle = rgba(RAMPS.water[3], 0.25)
    g.beginPath()
    g.arc(x, y, 9, 0, Math.PI * 2)
    g.fill()
    drawSprite(g, HAPPY_SPRITES[f.kind], x, y + 1)
    g.lineWidth = 1
    g.strokeStyle = INK
    g.beginPath()
    g.arc(x, y, 9.5, 0, Math.PI * 2)
    g.stroke()
    g.strokeStyle = rgba(RAMPS.water[4], 0.9)
    g.beginPath()
    g.arc(x, y, 8, Math.PI * 1.05, Math.PI * 1.55)
    g.stroke()
    g.strokeStyle = rgba(RAMPS.pink[3], 0.6)
    g.beginPath()
    g.arc(x, y, 8, Math.PI * 0.1, Math.PI * 0.6)
    g.stroke()
    g.fillStyle = '#ffffff'
    g.fillRect(x - 6, y - 6, 2, 2)
    g.restore()
  }

  private renderStream(g: CanvasRenderingContext2D) {
    const s = this.stream!
    const dx = s.x1 - s.x0
    const dy = s.y1 - s.y0
    const len = Math.hypot(dx, dy)
    const steps = Math.max(1, Math.round(len / 5))
    const nx = len ? -dy / len : 0
    const ny = len ? dx / len : 0
    for (let i = 1; i <= steps; i++) {
      const f = i / steps
      const wob = Math.round(Math.sin(this.tick / 2 + i * 1.7))
      drawSprite(
        g,
        BUBBLE_SPRITES[i % 2]!,
        s.x0 + dx * f + nx * wob,
        s.y0 + dy * f + ny * wob,
      )
    }
    glow(g, s.x1, s.y1, 9, RAMPS.water[3], 0.5)
  }

  private renderBuddy(g: CanvasRenderingContext2D) {
    const p = at(this.player)
    const frame = moving(this.player) ? Math.floor(this.tick / 5) % 2 : 0
    const sprites =
      this.facing === 0
        ? BUDDY_SPRITES.back
        : this.facing === 2
          ? BUDDY_SPRITES.front
          : BUDDY_SPRITES.side
    dropShadow(g, p.x, p.y + 7, 5, 1.5, 0.4)
    // The painted Buddy bobs a step as it digs; it faces left or right.
    drawPainted(
      g,
      PAINTED.buddy,
      p.x - PAINTED_BOX / 2,
      p.y + 8 - PAINTED_BOX - frame,
      PAINTED_BOX,
      PAINTED_BOX,
      () =>
        drawSprite(g, sprites[frame]!, p.x, p.y, {
          flipX: this.facing === 3,
        }),
      { ...SPRITE, flipX: this.facing === 3 },
    )
    if (this.seats === 2) {
      const ramp = this.activeSeat === 1 ? RAMPS.pink : RAMPS.teal
      glow(g, p.x, p.y, 12, ramp[3], 0.4)
      drawText(g, 'P' + (this.activeSeat + 1), p.x, p.y - 14, {
        align: 'center',
        color: ramp[4],
        outline: INK,
      })
    }
  }

  private renderHud(g: CanvasRenderingContext2D) {
    hudPanel(g, 2, 1, 78, 18)
    drawText(g, String(this.score).padStart(6, '0'), 6, 3, {
      scale: 2,
      color: RAMPS.gold[3],
      shadow: INK,
    })
    if (this.plan.objective !== 'puff-them-all') {
      const completed = this.plan.targets.length - this.remainingTargets.length
      const label =
        this.level === 26
          ? 'VEGGIE LADDER'
          : this.plan.objective === 'plant-seeds'
            ? this.carryingSeed
              ? 'PLANT SEED'
              : 'SURFACE SEED'
            : this.plan.objective === 'worm-escort'
              ? this.escorting
                ? 'TO SURFACE'
                : 'FIND WORM'
              : this.plan.objective === 'water-roots'
                ? 'WATER ROOTS'
                : this.plan.objective === 'rescue-moles'
                  ? 'RESCUE MOLES'
                  : 'KEEPSAKES'
      drawText(g, label, W / 2, 3, {
        align: 'center',
        color: RAMPS.gold[3],
        outline: INK,
      })
      drawText(
        g,
        this.plan.objective === 'rescue-moles'
          ? `${completed}/${this.plan.targets.length} ${Math.ceil(this.moleDeadline / 60)}S`
          : `${completed}/${this.plan.targets.length}`,
        W / 2,
        11,
        {
          align: 'center',
          color: RAMPS.leaf[3],
          outline: INK,
        },
      )
    }
    const hi = `HI ${Math.max(this.hiScore, this.score)}`
    const garden = `GARDEN ${this.level}`
    const pw = Math.max(measureText(hi), measureText(garden)) + 10
    hudPanel(g, W - 2 - pw, 1, pw, 18)
    drawText(g, hi, W - 7, 3, {
      align: 'right',
      color: RAMPS.pink[3],
      outline: INK,
    })
    drawText(g, garden, W - 7, 11, {
      align: 'right',
      color: RAMPS.leaf[3],
      outline: INK,
    })
    // Spare Buddies bottom left, a flower for every garden bottom right.
    const base = FIELD_BOTTOM
    const spare = Math.min(this.lives - 1, 6)
    if (spare > 0) {
      hudPanel(g, 2, base + 2, spare * 11 + 5, 14, RAMPS.teal)
      for (let i = 0; i < spare; i++) {
        drawSprite(g, LIFE_SPRITE, 9 + i * 11, base + 9)
      }
    }
    const flowers = Math.min(this.level, 10)
    const fw = flowers * 8 + 6
    hudPanel(g, W - 2 - fw, base + 2, fw, 14, RAMPS.leaf)
    for (let i = 0; i < flowers; i++) {
      drawSprite(
        g,
        FLOWER_SPRITES[i % FLOWER_SPRITES.length]!,
        W - 2 - fw + 7 + i * 8,
        base + 15,
        { anchor: 'feet' },
      )
    }
    // The bubble tools Buddy is carrying, bottom middle, each with what it has left.
    const held = TOOL_KINDS.filter((tool) => this.toolOn(tool))
    if (held.length) {
      const tw = held.length * 13 + 5
      const tx = Math.round(W / 2 - tw / 2)
      hudPanel(g, tx, base + 2, tw, 14, RAMPS.water)
      held.forEach((tool, i) => {
        const x = tx + 9 + i * 13
        const left = this.tools[tool]
        const flash = left > 0 && left < 120 && Math.floor(this.tick / 6) % 2
        if (!flash) drawSprite(g, TOOL_ICONS[tool], x, base + 8)
        const rules = TOOLS[tool]
        g.fillStyle = TOOL_COLOURS[tool][3]
        if (rules.ticks > 0) {
          g.fillRect(x - 5, base + 14, Math.ceil((left / rules.ticks) * 10), 1)
        } else if (rules.charges > 0) {
          for (let c = 0; c < left; c++)
            g.fillRect(x - 5 + c * 3, base + 14, 2, 1)
        }
      })
    }
    if (this.banner) {
      drawText(g, this.banner.text, W / 2, FY + 64, {
        scale: 2,
        align: 'center',
        color: '#ffffff',
        outline: INK,
        shadow: RAMPS.purple[1],
      })
      if (this.banner.sub) {
        drawText(g, this.banner.sub, W / 2, FY + 84, {
          align: 'center',
          color: RAMPS.gold[3],
          outline: INK,
        })
      }
    }
  }
}

/**
 * The garden behind the dig: a banded sky with a sun, far hills, a picket fence and flowers on
 * the lawn, then four strata of soil with seams, pebbles, roots and the odd buried treasure.
 */
/** The painted soil plate below its strip of sky and garden, cropped to cover the dig field. */
function paintSoilArt(k: CanvasRenderingContext2D, art: HTMLImageElement) {
  const fieldH = FIELD_BOTTOM - SURFACE_Y
  const top = art.naturalHeight * SOIL_ART_SKY
  const sh = art.naturalHeight - top
  const sw = Math.min(art.naturalWidth, (sh * W) / fieldH)
  k.drawImage(
    art,
    (art.naturalWidth - sw) / 2,
    top,
    sw,
    Math.min(sh, (sw * fieldH) / W),
    0,
    SURFACE_Y,
    W,
    fieldH,
  )
}

function paintSoil(
  k: CanvasRenderingContext2D,
  set: SoilSet,
  soilArt: HTMLImageElement | null = null,
) {
  bandedGradient(
    k,
    0,
    0,
    W,
    SURFACE_Y,
    [
      RAMPS.sky[1],
      RAMPS.sky[2],
      RAMPS.sky[3],
      mix(RAMPS.sky[3], RAMPS.sky[4], 0.6),
    ],
    3,
  )
  glow(k, 150, 9, 16, RAMPS.gold[3], 0.6)
  shadedOrb(k, 150, 9, 5, RAMPS.gold, { outline: null })
  drawRidge(k, HILLS, {
    base: SURFACE_Y - 4,
    bottom: SURFACE_Y,
    width: W,
    fill: mix(RAMPS.leaf[1], RAMPS.sky[2], 0.45),
    rim: mix(RAMPS.leaf[2], RAMPS.sky[3], 0.4),
  })
  drawRidge(k, HEDGE, {
    base: SURFACE_Y - 2,
    bottom: SURFACE_Y,
    width: W,
    step: 2,
    fill: RAMPS.leaf[1],
    rim: RAMPS.leaf[2],
  })
  // The picket fence: two rails behind lit, pointed pickets.
  const fenceTop = SURFACE_Y - 12
  for (const ry of [fenceTop + 3, fenceTop + 7]) {
    k.fillStyle = INK
    k.fillRect(0, ry - 1, W, 4)
    k.fillStyle = RAMPS.cream[2]
    k.fillRect(0, ry, W, 2)
    k.fillStyle = RAMPS.cream[3]
    k.fillRect(0, ry, W, 1)
  }
  for (let px = 2; px < W; px += 8) {
    k.fillStyle = INK
    k.fillRect(px - 1, fenceTop + 1, 6, 10)
    k.fillRect(px, fenceTop, 4, 1)
    k.fillRect(px + 1, fenceTop - 1, 2, 1)
    k.fillStyle = RAMPS.cream[3]
    k.fillRect(px, fenceTop + 1, 4, 9)
    k.fillStyle = RAMPS.cream[4]
    k.fillRect(px + 1, fenceTop, 2, 1)
    k.fillRect(px, fenceTop + 1, 1, 9)
    k.fillStyle = RAMPS.cream[1]
    k.fillRect(px + 3, fenceTop + 2, 1, 8)
  }
  // Soil, a pixel row at a time, then the lawn's edge over it. The painted plate's soil
  // (below its strip of sky and garden) replaces the rows and their roots, stones and gems.
  if (soilArt) paintSoilArt(k, soilArt)
  else
    for (let y = SURFACE_Y; y < FIELD_BOTTOM; y++) {
      paintRow(k, y, (x) => soilColour(set, x, y))
    }
  if (!soilArt) {
    const rand = backdropRng(301)
    for (let i = 0; i < 12; i++) {
      const x0 = Math.floor(rand() * W)
      const len = 5 + Math.floor(rand() * 14)
      const phase = rand() * 6
      for (let j = 0; j < len; j++) {
        const x = x0 + Math.round(Math.sin(j * 0.45 + phase) * 1.5)
        k.fillStyle = RAMPS.cream[1]
        k.fillRect(x, SURFACE_Y + 2 + j, 1, 1)
        k.fillStyle = set[0][1]
        k.fillRect(x + 1, SURFACE_Y + 2 + j, 1, 1)
      }
    }
    for (let i = 0; i < 30; i++) {
      const x = 3 + rand() * (W - 6)
      const y = SURFACE_Y + 8 + rand() * (FIELD_BOTTOM - SURFACE_Y - 12)
      drawSprite(k, STONE_SPRITES[Math.floor(rand() * 3)]!, x, y)
    }
    for (let i = 0; i < 3; i++) {
      const x = 10 + rand() * (W - 20)
      const y = FY + BAND_ROWS[2] * T + 6 + rand() * (T * 2)
      drawSprite(k, BONE_SPRITE, x, y)
    }
    for (let i = 0; i < 5; i++) {
      const x = 6 + rand() * (W - 12)
      const y = FY + BAND_ROWS[3] * T + 8 + rand() * (T * 3 - 14)
      glow(k, x, y, 5, RAMPS.teal[3], 0.4)
      drawSprite(k, GEM_SPRITE, x, y)
    }
  }
  k.fillStyle = RAMPS.leaf[3]
  k.fillRect(0, SURFACE_Y - 2, W, 1)
  k.fillStyle = RAMPS.leaf[2]
  k.fillRect(0, SURFACE_Y - 1, W, 1)
  k.fillStyle = RAMPS.leaf[1]
  k.fillRect(0, SURFACE_Y, W, 1)
  k.fillStyle = RAMPS.leaf[0]
  k.fillRect(0, SURFACE_Y + 1, W, 1)
  for (let x = 0; x < W; x += 3) {
    const n = soilHash(x, 7)
    k.fillStyle = RAMPS.leaf[3]
    k.fillRect(x, SURFACE_Y - 3 - (n > 0.6 ? 1 : 0), 1, n > 0.6 ? 2 : 1)
    if (n < 0.4) {
      k.fillStyle = RAMPS.leaf[1]
      k.fillRect(x + 1, SURFACE_Y + 2, 1, n < 0.2 ? 2 : 1)
    }
  }
  for (let i = 0; i < 8; i++) {
    drawSprite(
      k,
      FLOWER_SPRITES[i % FLOWER_SPRITES.length]!,
      12 + i * 32,
      SURFACE_Y - 1,
      { anchor: 'feet' },
    )
  }
  // Bedrock under the garden, where the HUD sits.
  bandedGradient(
    k,
    0,
    FIELD_BOTTOM,
    W,
    H - FIELD_BOTTOM,
    [RAMPS.night[2], RAMPS.night[1], RAMPS.night[0]],
    2,
  )
  for (let i = 0, x = -6; x < W; i++) {
    const w = 10 + Math.floor(soilHash(i, 3) * 8)
    bevel(k, x, FIELD_BOTTOM + 4 + (i % 2) * 3, w, 7, RAMPS.night, {
      depth: 1,
    })
    x += w + 3
  }
  k.fillStyle = INK
  k.fillRect(0, FIELD_BOTTOM, W, 1)
  k.fillStyle = RAMPS.night[3]
  k.fillRect(0, FIELD_BOTTOM + 1, W, 1)
}

const burrowBuddy: ArcadeGameModule = {
  create: (options) => new BurrowBuddy(options),
}

export const create = burrowBuddy.create
export default burrowBuddy
