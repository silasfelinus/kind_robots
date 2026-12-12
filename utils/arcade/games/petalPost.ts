// /utils/arcade/games/petalPost.ts
//
// Petal Post -- the Kind Robots Arcade's Paperboy riff (conductor
// kr-arcade/t-009 game factory, batch 4). A delivery bot scoots up a scrolling
// street tossing seed packets to the houses on its route. Bright houses with
// flower boxes subscribe: land a packet in their mailbox (best) or on their
// doorstep. Grey houses don't subscribe; a packet in their garden still
// sprouts a flower for a few points.
//
// Dodge skateboarding cats, rolling bins, parked cars and lawn sprinklers.
// Bundles of packets lie along the way (you carry ten). Miss a subscriber and
// they cancel at the end of the day; deliver to everyone and a neighbour
// signs up. Each day ends with a bonus run past targets where a crash only
// ends the run. Lose every subscriber or every bot and the round is over.
// POST_CURVES ramp the traffic.
//
// Up rides faster, down slower, left/right steer, A/B toss left/right.

import { levelCurve } from '../curve'
import { arcadeArt, drawPainted } from '../paintedArt'
import { PETAL_MUSIC, PETAL_FINALE, PETAL_ENDING } from './petalPostMusic'
import { SundayEvent } from './petalPostSunday'
import {
  ALL_REQUESTS,
  DEPOT_ITEMS,
  DEPOT_NAMES,
  GOLDEN_COURSE,
  NO_TUMBLES,
  PERFECT_ROUND,
  dayStamps,
  depotPrice,
  emptyDepot,
  isCheckpoint,
  readPetalSave,
  satchelCapacity,
} from './petalPostDepot'
import type { PetalSave, SavedHome, PetalDifficulty } from './petalPostDepot'
import {
  GRAND_DAY,
  PARK_GOLDEN_POINTS,
  PARK_JUMP_TICKS,
  deliveryDay,
  deliveryLandmarks,
  deliveryStreet,
  deliveryGapY,
  isMaple,
  isHilltop,
  isSnowdrop,
  neighbourhood,
  NEIGHBOURHOODS,
  deliveryCourse,
  isSunday,
  streetGradeAt,
  slopeSpeed,
  valleyGazette,
} from './petalPostPrimrose'
import type {
  GazetteReport,
  PrimroseHazard,
  PrimroseWeather,
  StreetLandmark,
} from './petalPostPrimrose'
import { drawText, measureText } from '../font'
import {
  INK,
  RAMPS,
  Sparkles,
  backdropRng,
  bandedGradient,
  bevel,
  cachedLayer,
  dropShadow,
  drawSprite,
  glow,
  hudPanel,
  mix,
  pixelSprite,
  rgba,
  shadedOrb,
  vignette,
} from '../snes'
import type { Ramp } from '../snes'
import type {
  ArcadeGameInstance,
  ArcadeGameModule,
  ArcadeGameOptions,
  InputFrame,
} from '../types'

const W = 256
const H = 240
const HUD_H = 24
const BOT_Y = 190

/** Painted gameplay art (kr-arcade t-192); every draw falls back to the code-drawn art. */
export const PETAL_POST_PAINTED = {
  bot: arcadeArt('petal-post', 'bot'),
  cat: arcadeArt('petal-post', 'cat'),
  bin: arcadeArt('petal-post', 'bin'),
  car: arcadeArt('petal-post', 'car'),
  puppy: arcadeArt('petal-post', 'puppy'),
  bundle: arcadeArt('petal-post', 'bundle'),
  mailbox: arcadeArt('petal-post', 'mailbox'),
} as const
const PAINTED = PETAL_POST_PAINTED
const SPRITE = { sprite: true, fit: 'contain' } as const

/** A painted sprite standing on (x, feet), `size` across, or the fallback. */
function paintedOn(
  g: CanvasRenderingContext2D,
  src: string,
  x: number,
  feet: number,
  size: number,
  fallback: () => void,
  flipX = false,
) {
  return drawPainted(g, src, x - size / 2, feet - size, size, size, fallback, {
    ...SPRITE,
    flipX,
  })
}
const SIDEWALK = 80
const STREET_L = 96
const STREET_R = 160
const MIN_X = SIDEWALK + 2
const MAX_X = W - MIN_X
const HOUSE_ART_WIDTH = 104
const YARD_SCALE = SIDEWALK / HOUSE_ART_WIDTH
type StreetSide = 'left' | 'right'

const yardX = (side: StreetSide, x: number) =>
  side === 'left' ? Math.round(x * YARD_SCALE) : W - Math.round(x * YARD_SCALE)
const mailboxX = (side: StreetSide) => yardX(side, 96)
const doorX = (side: StreetSide) => yardX(side, 64)
const tossSpeed = (speed: number) => 1.2 + speed * 0.65
const HOUSES = 12
const HOUSE_GAP = 110
const FIRST_HOUSE = 220
const BONUS_LEN = 700
const BASE_SPEED = 1.3
const MIN_SPEED = 0.7
const MAX_SPEED = 2.2
const STEER = 1.6
const TOSS_TICKS = 40
const CARRY = 10
const START_LIVES = 3
const CRASH_TICKS = 100
const SAFE_TICKS = 70
const DAY_END_TICKS = 170
const SUBSCRIBE_CHANCE = 0.6

const MAILBOX_POINTS = 250
const DOOR_POINTS = 100
const GARDEN_POINTS = 25
const TARGET_POINTS = 250
const PERFECT_POINTS = 1000

export const POST_CURVES = {
  /** Hazards per house gap. */
  hazards: { start: 0.7, step: 0.15, limit: 1.8 },
  /** Cat and bin speed. */
  traffic: { start: 0.7, step: 0.08, limit: 1.4 },
} as const

type House = {
  side: StreetSide
  y: number
  subscriber: boolean
  delivered: boolean
  bloom: number
  gifts: number
  request: 'mailbox' | 'porch' | null
  color: string
}
type HazardKind = PrimroseHazard
type Hazard = {
  kind: HazardKind
  x: number
  y: number
  vx: number
  vy: number
  w: number
  h: number
  gone: boolean
}
type Packet = {
  x: number
  y: number
  vx: number
  vy: number
  side: StreetSide
  airborne: boolean
  heavy?: boolean
  t: number
}
type Target = {
  x: number
  y: number
  hit: boolean
  airborne: boolean
}
type RampGate = { x: number; y: number; used: boolean }
type Particle = {
  x: number
  y: number
  vx: number
  vy: number
  life: number
  color: string
}
type Floater = { x: number; y: number; text: string; life: number }

const HOUSE_COLORS = [
  '#f472b6',
  '#38bdf8',
  '#facc15',
  '#a78bfa',
  '#4ade80',
  '#fb923c',
]

// --- 16-bit art (utils/arcade/snes.ts) -------------------------------------------

/** The street repeats every PERIOD pixels: slabs (16), lane dashes (30) and mown stripes (24) all fit. */
const PERIOD = 240
/** House layers start this far above the house's y, so the chimney fits. */
const HOUSE_TOP = 52
const HOUSE_LAYER_H = 70

const ASPHALT: Ramp = ['#16141f', '#262433', '#353342', '#454354', '#64627a']
const CONCRETE: Ramp = ['#4a4458', '#8a8296', '#b9b1bd', '#d9d1d3', '#f4ece6']
const MINT: Ramp = ['#123d2a', '#1f7a4a', '#44c27a', '#a6f0c0', '#efffe8']
const GREY: Ramp = ['#2a2830', '#504c58', '#7a7682', '#9e9aa4', '#c4c0c8']
const LAWN = [
  mix(RAMPS.leaf[1], RAMPS.leaf[2], 0.55),
  mix(RAMPS.leaf[1], RAMPS.leaf[2], 0.85),
] as const

/** Each house colour's wall and roof ramps; non-subscribers are all GREY. */
const HOUSE_LOOKS: Record<string, { wall: Ramp; roof: Ramp }> = {
  '#f472b6': { wall: RAMPS.pink, roof: RAMPS.purple },
  '#38bdf8': { wall: RAMPS.sky, roof: RAMPS.rust },
  '#facc15': { wall: RAMPS.gold, roof: RAMPS.rust },
  '#a78bfa': { wall: RAMPS.purple, roof: RAMPS.steel },
  '#4ade80': { wall: MINT, roof: RAMPS.earth },
  '#fb923c': { wall: RAMPS.rust, roof: RAMPS.earth },
}

const rampPalette = (ramp: Ramp) => ({
  '0': ramp[0],
  '1': ramp[1],
  '2': ramp[2],
  '3': ramp[3],
  '4': ramp[4],
})

/**
 * Rows ('0'..'4' by light) for a lit sphere of radius r, lumpy at the edge and dithered between
 * steps: bushes and tree crowns, built once as pixel sprites.
 */
function orbRows(r: number, seed: number, lump: number): string[] {
  const rand = backdropRng(seed)
  const p1 = rand() * Math.PI * 2
  const p2 = rand() * Math.PI * 2
  const size = Math.ceil(r * 2 + 2)
  const c = (size - 1) / 2
  const [lx, ly, lz] = [-0.5, -0.62, 0.6]
  const rows: string[] = []
  for (let y = 0; y < size; y++) {
    let row = ''
    for (let x = 0; x < size; x++) {
      const dx = x - c
      const dy = y - c
      const a = Math.atan2(dy, dx)
      const edge =
        r *
        (1 + lump * (0.6 * Math.sin(5 * a + p1) + 0.4 * Math.sin(9 * a + p2)))
      const d = Math.hypot(dx, dy)
      if (d > edge) {
        row += '.'
        continue
      }
      const nx = dx / edge
      const ny = dy / edge
      const nz = Math.sqrt(Math.max(0, 1 - nx * nx - ny * ny))
      const lit = nx * lx + ny * ly + nz * lz
      const v = (lit + 0.15) * 3 + ((x + y) % 2 ? 0.3 : -0.3)
      row += String(Math.max(0, Math.min(4, Math.round(v))))
    }
    rows.push(row)
  }
  return rows
}

/** A bullseye seen from above: red and white rings, rim-lit from the upper left. */
function targetRows(): string[] {
  const rows: string[] = []
  for (let y = 0; y < 15; y++) {
    let row = ''
    for (let x = 0; x < 15; x++) {
      const dx = x - 7
      const dy = y - 7
      const d = Math.hypot(dx, dy)
      if (d > 7.3) {
        row += '.'
        continue
      }
      if (dx === -1 && dy === -1) {
        row += 'x'
        continue
      }
      const red = Math.floor(d / 1.9) % 2 === 0
      const shade = d > 5.6 ? (dx + dy < -2 ? 2 : dx + dy > 2 ? 0 : 1) : 1
      row += (red ? 'qrs' : 'uvw')[shade]
    }
    rows.push(row)
  }
  return rows
}

const TREE_SPRITE = pixelSprite(orbRows(10, 3, 0.1), rampPalette(RAMPS.leaf))
const BUSH_SPRITE = pixelSprite(orbRows(5, 9, 0.14), rampPalette(RAMPS.leaf))

const TARGET_SPRITE = pixelSprite(targetRows(), {
  q: RAMPS.ember[1],
  r: RAMPS.ember[2],
  s: RAMPS.ember[3],
  u: RAMPS.cream[2],
  v: RAMPS.cream[3],
  w: '#ffffff',
  x: '#ffffff',
})
const TARGET_HIT_SPRITE = pixelSprite(targetRows(), {
  q: GREY[0],
  r: GREY[1],
  s: GREY[2],
  u: GREY[2],
  v: GREY[3],
  w: GREY[4],
  x: GREY[4],
})

const PACKET_PALETTE = {
  h: RAMPS.pink[4],
  P: RAMPS.pink[3],
  p: RAMPS.pink[2],
  q: RAMPS.pink[1],
  g: RAMPS.leaf[1],
  G: RAMPS.leaf[3],
  y: RAMPS.gold[3],
  Y: RAMPS.gold[1],
}
/** A seed packet tumbling end over end: two pre-baked frames, never rotated. */
const PACKET_FRAMES = [
  pixelSprite(['hPPPPp', 'PPgGPp', 'PPGgPp', 'pppppq'], PACKET_PALETTE),
  pixelSprite(['hPPp', 'PPPp', 'PgGp', 'PGgp', 'PPPp', 'pppq'], PACKET_PALETTE),
] as const
const PACKET_ICON = pixelSprite(
  ['hPPp', 'PgGp', 'PGgp', 'PPPp', 'pppq'],
  PACKET_PALETTE,
)
const BUNDLE_SPRITE = pixelSprite(
  [
    '.hPPPPPPp.',
    'hPPgGPPPPp',
    'PPPGgPPPPp',
    'yyyyYyyyyy',
    'ppppYppppq',
    'hPPPYPPPPp',
    'PPPPPPPPPp',
    'pppppppppq',
  ],
  PACKET_PALETTE,
)

function flowerSprite(ramp: Ramp, eye: string) {
  return pixelSprite(['..h..', '.hPp.', 'hPyPp', '.pPq.', '..g..', '.Gg..'], {
    h: ramp[4],
    P: ramp[3],
    p: ramp[2],
    q: ramp[1],
    y: eye,
    g: RAMPS.leaf[1],
    G: RAMPS.leaf[3],
  })
}
const SPROUT_SPRITE = pixelSprite(['G.G', 'gGg', '.g.'], {
  G: RAMPS.leaf[3],
  g: RAMPS.leaf[1],
})
const BLOOM_SPRITES = [
  flowerSprite(RAMPS.pink, RAMPS.gold[3]),
  flowerSprite(RAMPS.gold, RAMPS.rust[2]),
  flowerSprite(RAMPS.purple, RAMPS.gold[4]),
] as const

/** Mailboxes: flag down while a subscriber waits, up once delivered; no flag at a grey house. */
const MAILBOX_ROWS = (flag: 'up' | 'down' | 'none') => [
  flag === 'up' ? '........ff' : '..........',
  flag === 'up' ? '........ff' : '..........',
  flag === 'up' ? '........f.' : '..........',
  '.hhhhhh...',
  'hsssssSdk.',
  flag === 'down' ? 'hsWsssSdff' : 'hsWsssSdk.',
  'hssssssdk.',
  'hSSSSSSd..',
  '.dddddd...',
  '...bB.....',
  '...bB.....',
  '...bB.....',
  '...bB.....',
  '...bB.....',
  '...bB.....',
  '...bB.....',
]
const MAILBOX_SUB_PALETTE = {
  h: RAMPS.steel[4],
  s: RAMPS.steel[3],
  S: RAMPS.steel[2],
  d: RAMPS.steel[1],
  W: '#ffffff',
  k: RAMPS.steel[0],
  f: RAMPS.ember[2],
  b: RAMPS.earth[3],
  B: RAMPS.earth[1],
}
const MAILBOX_WAITING = pixelSprite(MAILBOX_ROWS('down'), MAILBOX_SUB_PALETTE)
const MAILBOX_DELIVERED = pixelSprite(MAILBOX_ROWS('up'), MAILBOX_SUB_PALETTE)
const MAILBOX_GREY = pixelSprite(MAILBOX_ROWS('none'), {
  ...MAILBOX_SUB_PALETTE,
  h: GREY[3],
  s: GREY[2],
  S: GREY[1],
  d: GREY[0],
  W: GREY[3],
  k: GREY[0],
  b: RAMPS.earth[2],
  B: RAMPS.earth[0],
})

const BOT_PALETTE = {
  r: RAMPS.steel[0],
  R: RAMPS.steel[3],
  q: RAMPS.pink[0],
  P: RAMPS.pink[2],
  p: RAMPS.pink[1],
  s: RAMPS.steel[3],
  S: RAMPS.steel[2],
  d: RAMPS.steel[1],
  h: RAMPS.steel[4],
  W: '#ffffff',
  a: RAMPS.steel[2],
  e: RAMPS.earth[1],
  B: RAMPS.earth[2],
  b: RAMPS.earth[3],
  g: RAMPS.leaf[3],
  t: RAMPS.teal[4],
  T: RAMPS.teal[3],
  c: RAMPS.cream[4],
  C: RAMPS.cream[3],
  x: RAMPS.cream[1],
}
/** The delivery bot from above and behind, satchel on its left; frames spin wheels and kick. */
const BOT_BODY = [
  '.qPPssdSdssPPq.',
  '..a..hhhhh..a..',
  '...ahsssssSa...',
  '....hsWsssSd...',
  '....hssssSSd...',
  '....dSSSSSdd...',
  '..eBbcCCCCxd...',
  '.eBbbcCtTCxd...',
  '.eBgbcCTTCxd...',
  '.eBPbcCCCCxd...',
  '.eeBbdxxxxdd...',
  '..eee.PPPpq....',
  '......PPpq.....',
]
const BOT_FRAMES = [
  pixelSprite(
    [
      '......rRr......',
      '......rrr......',
      ...BOT_BODY,
      '......Pppq.....',
      '......pppq.....',
      '......rRr......',
      '......rrr......',
    ],
    BOT_PALETTE,
  ),
  pixelSprite(
    [
      '......rrr......',
      '......rRr......',
      ...BOT_BODY,
      '...sS.Pppq.....',
      '...dd.pppq.....',
      '......rrr......',
      '......rRr......',
    ],
    BOT_PALETTE,
  ),
] as const
const LIFE_ICON = pixelSprite(
  ['.hhhhd.', 'hsWssSd', 'hTttTSd', 'dSSSSdd', '.qPPPq.', '..r.r..'],
  BOT_PALETTE,
)

const CAT_PALETTE = {
  y: RAMPS.rust[4],
  O: RAMPS.rust[3],
  o: RAMPS.rust[2],
  t: RAMPS.rust[2],
  w: '#ffffff',
  k: INK,
  n: RAMPS.pink[3],
  m: RAMPS.rust[4],
  b: RAMPS.earth[3],
  B: RAMPS.earth[1],
  v: RAMPS.steel[3],
}
/** A cat on a skateboard, facing right (flipped when it rolls left); the tail flicks. */
const CAT_FRAMES = [
  pixelSprite(
    [
      '.........y..y.',
      '.........OyyO.',
      '.t......OOwkO.',
      '.tO.....OOOOOn',
      '..tOyyyyOOOOm.',
      '...OOOOOOOOo..',
      '...oOOoOOOoo..',
      '...ooo.oo.oo..',
      'bbbbbbbbbbbbbB',
      '.BBBBBBBBBBBB.',
      '..v.......v...',
    ],
    CAT_PALETTE,
  ),
  pixelSprite(
    [
      't........y..y.',
      '.t.......OyyO.',
      '..t.....OOwkO.',
      '..tO....OOOOOn',
      '...OyyyyOOOOm.',
      '...OOOOOOOOo..',
      '...oOOoOOOoo..',
      '....oo.oo.oo..',
      'bbbbbbbbbbbbbB',
      '.BBBBBBBBBBBB.',
      '...v.......v..',
    ],
    CAT_PALETTE,
  ),
] as const

const BIN_PALETTE = {
  L: RAMPS.leaf[4],
  l: RAMPS.leaf[3],
  D: RAMPS.leaf[1],
  h: RAMPS.leaf[3],
  G: RAMPS.leaf[2],
  g: RAMPS.leaf[1],
  d: RAMPS.leaf[0],
  y: RAMPS.gold[3],
  k: RAMPS.steel[0],
  K: RAMPS.steel[3],
}
const BIN_BODY = [
  '.LLLLLLLLLL.',
  'LllllllllllD',
  'DDDDDDDDDDDD',
  '.hGGGGGGGGd.',
  '.hGgGGGGgGd.',
  '.hGgGyyGgGd.',
  '.hGgGyyGgGd.',
  '.hGgGGGGgGd.',
  '.hGgGGGGgGd.',
  '.hGGGGGGGGd.',
  '.dddddddddd.',
]
const BIN_FRAMES = [
  pixelSprite([...BIN_BODY, '.kK......Kk.'], BIN_PALETTE),
  pixelSprite([...BIN_BODY, '.Kk......kK.'], BIN_PALETTE),
] as const

const CAR_ROWS = [
  '..yhhBBBBBBbby..',
  '.hBBBBBBBBBBBBb.',
  '.hBBBBBBBBBBBBb.',
  'khBBBBBBBBBBBBbk',
  'khBBBBBBBBBBBBbk',
  'khBBBBBBBBBBBBbk',
  'khBBBBBBBBBBBBbk',
  '.hbbbbbbbbbbbbb.',
  '.hgGGGGGGGGGGgb.',
  '.hgGWWGGGGGGGgb.',
  '.hggGWWGGGGGggb.',
  '.hggggggggggggb.',
  '.hRRRRRRRRRRRRb.',
  '.hRrrrrrrrrrrRb.',
  '.hRrrrrrrrrrrRb.',
  '.hRrrrrrrrrrrRb.',
  '.hRrrrrrrrrrrRb.',
  '.hRrrrrrrrrrrRb.',
  '.hRrrrrrrrrrrRb.',
  '.hRRRRRRRRRRRRb.',
  '.hggggggggggggb.',
  '.hgGGGGGGGGGGgb.',
  '.hbbbbbbbbbbbbb.',
  'khBBBBBBBBBBBBbk',
  'khBBBBBBBBBBBBbk',
  'khBBBBBBBBBBBBbk',
  'khBBBBBBBBBBBBbk',
  '.hBBBBBBBBBBBBb.',
  '.hBBBBBBBBBBBBb.',
  '..eebbbbbbbbee..',
]
const carSprite = (ramp: Ramp) =>
  pixelSprite(CAR_ROWS, {
    h: ramp[3],
    B: ramp[2],
    b: ramp[1],
    R: ramp[2],
    r: ramp[3],
    k: RAMPS.steel[0],
    y: RAMPS.gold[4],
    e: RAMPS.ember[2],
    g: RAMPS.night[2],
    G: RAMPS.water[2],
    W: RAMPS.water[4],
  })
const CAR_SPRITES = [
  carSprite(RAMPS.sky),
  carSprite(RAMPS.pink),
  carSprite(RAMPS.teal),
] as const

function drawPuppy(
  g: CanvasRenderingContext2D,
  x: number,
  y: number,
  frame: number,
  tick: number,
) {
  g.fillStyle = RAMPS.earth[1]
  g.fillRect(x - 5, y - 7, 11, 8)
  g.fillRect(x - 3, y, 2, 3)
  g.fillRect(x + 3, y, 2, 3)
  g.fillStyle = RAMPS.earth[3]
  g.fillRect(x - 7, y - 11, 11, 7)
  g.fillStyle = RAMPS.earth[0]
  g.fillRect(x - 8, y - 9, 3, 5)
  g.fillRect(x + 3, y - 9, 3, 5)
  g.fillStyle = RAMPS.cream[4]
  g.fillRect(x, y - 9, 2, 2)
  g.fillStyle = INK
  g.fillRect(x, y - 8, 1, 1)
  g.fillStyle = RAMPS.earth[2]
  g.fillRect(x + 5, y - 6 - frame * 2, 4, 2)
  g.fillStyle = RAMPS.pink[3]
  if (tick % 24 < 12) g.fillRect(x - 3, y - 4, 2, 2)
}

const SPRINKLER_SPRITE = pixelSprite(['..h..', '.hsS.', 'hsSSd', '.ddd.'], {
  h: RAMPS.steel[4],
  s: RAMPS.steel[3],
  S: RAMPS.steel[2],
  d: RAMPS.steel[1],
})

/** The scrolling street, PERIOD + H tall so any scroll offset covers the screen. */
function paintStreet(k: CanvasRenderingContext2D) {
  const h = H + PERIOD
  // Mown lawn stripes, edged where they meet the sidewalk.
  for (let y = 0; y < h; y += 12) {
    k.fillStyle = (y / 12) % 2 ? LAWN[0] : LAWN[1]
    k.fillRect(0, y, SIDEWALK, 12)
    k.fillRect(W - SIDEWALK, y, SIDEWALK, 12)
  }
  k.fillStyle = RAMPS.leaf[0]
  k.fillRect(SIDEWALK - 1, 0, 1, h)
  k.fillRect(W - SIDEWALK, 0, 1, h)
  // Sidewalk slabs, lit from the upper left; the curb; the far kerb and verge.
  for (let y = 0; y < h; y += 16) {
    bevel(k, SIDEWALK, y, STREET_L - 3 - SIDEWALK, 16, CONCRETE, {
      depth: 1,
      outline: null,
    })
    bevel(k, STREET_R + 3, y, W - SIDEWALK - STREET_R - 3, 16, CONCRETE, {
      depth: 1,
      outline: null,
    })
  }
  const kerbs: [number, string][] = [
    [STREET_L - 3, CONCRETE[4]],
    [STREET_L - 2, CONCRETE[3]],
    [STREET_L - 1, CONCRETE[1]],
    [STREET_R, CONCRETE[4]],
    [STREET_R + 1, CONCRETE[3]],
    [STREET_R + 2, CONCRETE[1]],
  ]
  for (const [x, colour] of kerbs) {
    k.fillStyle = colour
    k.fillRect(x, 0, 1, h)
  }
  // Asphalt in columns: dark gutters, a lighter crown down the middle.
  const mid = (STREET_L + STREET_R) / 2
  for (let x = STREET_L; x < STREET_R; x += 4) {
    const t = Math.abs(x + 2 - mid) / ((STREET_R - STREET_L) / 2)
    k.fillStyle =
      t > 0.92 ? ASPHALT[1] : mix(ASPHALT[3], ASPHALT[2], Math.min(1, t * 1.2))
    k.fillRect(x, 0, 4, h)
  }
  // Decorations repeat each period; painting at -PERIOD too lets the edges wrap.
  for (const oy of [-PERIOD, 0, PERIOD, PERIOD * 2]) {
    const rand = backdropRng(71)
    for (let i = 0; i < 70; i++) {
      const x = 2 + Math.floor(rand() * (SIDEWALK - 8))
      const y = oy + Math.floor(rand() * PERIOD)
      k.fillStyle = RAMPS.leaf[3]
      k.fillRect(x, y, 1, 1)
      k.fillRect(x + 2, y, 1, 1)
      k.fillStyle = RAMPS.leaf[1]
      k.fillRect(x + 1, y + 1, 1, 1)
    }
    for (let i = 0; i < 12; i++) {
      const x = 2 + Math.floor(rand() * (SIDEWALK - 8))
      const y = oy + Math.floor(rand() * PERIOD)
      k.fillStyle = i % 2 ? RAMPS.pink[3] : RAMPS.cream[4]
      k.fillRect(x, y, 1, 1)
    }
    for (let i = 0; i < 260; i++) {
      const x = STREET_L + 1 + Math.floor(rand() * (STREET_R - STREET_L - 2))
      const y = oy + Math.floor(rand() * PERIOD)
      k.fillStyle = rand() < 0.15 ? ASPHALT[4] : ASPHALT[1]
      k.fillRect(x, y, 1, 1)
    }
    // Tar snakes: patched cracks wandering down the lanes.
    k.fillStyle = ASPHALT[0]
    for (let i = 0; i < 3; i++) {
      let x = STREET_L + 10 + Math.floor(rand() * (STREET_R - STREET_L - 20))
      let y = oy + Math.floor(rand() * PERIOD)
      for (let s = 0; s < 14; s++) {
        k.fillRect(x, y, 1, 2)
        x += Math.floor(rand() * 3) - 1
        y += 2
      }
    }
    // Storm drains in the near gutter and bushes on the far verge.
    for (const dy of [60, 180]) {
      k.fillStyle = ASPHALT[0]
      k.fillRect(STREET_L, oy + dy, 6, 12)
      k.fillStyle = ASPHALT[3]
      for (let s = 0; s < 4; s++)
        k.fillRect(STREET_L + 1, oy + dy + 1 + s * 3, 4, 1)
    }
    for (let y = 20; y < PERIOD; y += 40)
      drawSprite(k, BUSH_SPRITE, W - 2, oy + y + ((y / 40) % 2) * 6)
    // The centre line, painted in shaded dashes.
    for (let y = 0; y < PERIOD; y += 30) {
      k.fillStyle = RAMPS.gold[1]
      k.fillRect(mid, oy + y + 1, 2, 14)
      k.fillStyle = RAMPS.gold[3]
      k.fillRect(mid, oy + y, 2, 13)
      k.fillStyle = RAMPS.gold[4]
      k.fillRect(mid, oy + y, 1, 12)
    }
  }
}

/** One house in its own layer: shingled roof, sided walls, windows lit for subscribers. */
function paintHouse(
  k: CanvasRenderingContext2D,
  wall: Ramp,
  roof: Ramp,
  sub: boolean,
  delivered: boolean,
) {
  const y0 = HOUSE_TOP
  // Cast shadow to the lower right.
  k.fillStyle = rgba(INK, 0.3)
  k.fillRect(59, y0 - 36, 6, 50)
  k.fillRect(12, y0 + 11, 53, 4)
  // Chimney.
  bevel(k, 44, y0 - 50, 7, 12, sub ? RAMPS.rust : GREY, { depth: 1 })
  k.fillStyle = INK
  k.fillRect(43, y0 - 51, 9, 2)
  // Walls with clapboard siding, then a stone foundation.
  bevel(k, 8, y0 - 26, 50, 36, wall)
  k.fillStyle = rgba(wall[0], 0.35)
  for (let y = y0 - 22; y < y0 + 8; y += 4) k.fillRect(10, y, 46, 1)
  k.fillStyle = CONCRETE[1]
  k.fillRect(8, y0 + 7, 50, 3)
  k.fillStyle = CONCRETE[3]
  k.fillRect(8, y0 + 7, 50, 1)
  // Roof: four courses of shingles, lit at the ridge, shadowed at the eave.
  k.fillStyle = INK
  k.fillRect(3, y0 - 43, 60, 18)
  for (let c = 0; c < 4; c++) {
    const y = y0 - 42 + c * 4
    const base = roof[c === 0 ? 3 : c === 3 ? 1 : 2]
    k.fillStyle = base
    k.fillRect(4, y, 58, 4)
    k.fillStyle = roof[c === 0 ? 4 : 3]
    k.fillRect(4, y, 58, 1)
    k.fillStyle = roof[0]
    k.fillRect(4, y + 3, 58, 1)
    for (let x = 6 + (c % 2) * 3; x < 62; x += 6) k.fillRect(x, y + 1, 1, 2)
  }
  k.fillStyle = rgba(INK, 0.35)
  k.fillRect(8, y0 - 25, 50, 2)
  // Two windows, warm and lit for subscribers, dark glass otherwise.
  for (const wx of [13, 29]) {
    const wy = y0 - 21
    k.fillStyle = INK
    k.fillRect(wx - 1, wy - 1, 13, 11)
    k.fillStyle = RAMPS.cream[4]
    k.fillRect(wx, wy, 11, 9)
    if (sub)
      bandedGradient(
        k,
        wx + 1,
        wy + 1,
        9,
        7,
        [RAMPS.gold[3], RAMPS.gold[2], RAMPS.rust[3]],
        2,
      )
    else
      bandedGradient(
        k,
        wx + 1,
        wy + 1,
        9,
        7,
        [RAMPS.night[3], RAMPS.night[1]],
        2,
      )
    k.fillStyle = sub ? RAMPS.pink[3] : GREY[1]
    k.fillRect(wx + 1, wy + 1, 2, 7)
    k.fillRect(wx + 8, wy + 1, 2, 7)
    k.fillStyle = RAMPS.cream[3]
    k.fillRect(wx + 5, wy + 1, 1, 7)
    k.fillRect(wx + 1, wy + 4, 9, 1)
    if (!sub) {
      k.fillStyle = GREY[3]
      k.fillRect(wx + 3, wy + 2, 1, 1)
      k.fillRect(wx + 4, wy + 1, 1, 1)
    }
    if (sub) {
      // A flower box: pink buds, gold once the packet arrives.
      bevel(k, wx - 1, wy + 10, 13, 3, RAMPS.earth, { depth: 1 })
      k.fillStyle = RAMPS.leaf[2]
      k.fillRect(wx, wy + 9, 11, 1)
      for (let i = 0; i < 4; i++) {
        k.fillStyle = delivered ? RAMPS.gold[3] : RAMPS.pink[3]
        k.fillRect(wx + 1 + i * 3, wy + 8, 2, 1)
        k.fillStyle = delivered ? RAMPS.gold[4] : RAMPS.pink[4]
        k.fillRect(wx + 1 + i * 3, wy + 8, 1, 1)
      }
    } else {
      k.fillStyle = CONCRETE[3]
      k.fillRect(wx - 1, wy + 10, 13, 1)
    }
  }
  // The front door, its step and a path of flagstones out to the sidewalk.
  const door: Ramp = sub ? RAMPS.earth : GREY
  bevel(k, 46, y0 - 11, 9, 19, door, { depth: 1 })
  k.fillStyle = door[1]
  k.fillRect(48, y0 - 8, 5, 6)
  k.fillRect(48, y0, 5, 5)
  k.fillStyle = INK
  k.fillRect(46, y0 - 11, 1, 1)
  k.fillRect(54, y0 - 11, 1, 1)
  k.fillStyle = RAMPS.gold[4]
  k.fillRect(53, y0 - 1, 1, 1)
  if (sub) {
    k.fillStyle = INK
    k.fillRect(41, y0 - 10, 4, 4)
    k.fillStyle = RAMPS.gold[4]
    k.fillRect(42, y0 - 9, 2, 2)
  }
  bevel(k, 56, y0 + 1, 14, 9, CONCRETE, { depth: 1 })
  k.fillStyle = sub ? RAMPS.pink[2] : GREY[1]
  k.fillRect(58, y0 + 3, 8, 4)
  k.fillStyle = sub ? RAMPS.pink[3] : GREY[2]
  k.fillRect(58, y0 + 3, 8, 1)
  for (let x = 73; x < HOUSE_ART_WIDTH - 4; x += 9)
    bevel(k, x, y0 + 3 + ((x / 9) % 2), 6, 5, CONCRETE, { depth: 1 })
  // A bed along the foundation: flowers for subscribers, weeds otherwise.
  for (let x = 9; x < 45; x += 3) {
    const tall = (x * 7) % 5
    k.fillStyle = sub ? RAMPS.leaf[2] : RAMPS.earth[2]
    k.fillRect(x, y0 + 10, 3, 3)
    k.fillStyle = sub ? RAMPS.leaf[3] : RAMPS.leaf[1]
    k.fillRect(x + 1, y0 + 9 - (tall % 2), 1, 2)
    if (sub && tall > 1) {
      k.fillStyle = wall[3]
      k.fillRect(x, y0 + 10, 2, 1)
      k.fillStyle = wall[4]
      k.fillRect(x, y0 + 10, 1, 1)
    }
  }
}

type PetalMode = 'season' | 'double' | 'rush' | 'course'
const DIFFICULTIES: readonly PetalDifficulty[] = ['gentle', 'brisk', 'busy']
const COURSE_DAYS = [1, 8, 15, 22] as const

class PetalPost implements ArcadeGameInstance {
  score = 0
  level = 1
  lives = START_LIVES
  over = false

  private rng: () => number
  private sound: ArcadeGameOptions['sound']
  private demo: boolean
  private hiScore: number

  private seats = 1
  private mode: PetalMode = 'season'
  private difficulty: PetalDifficulty = 'brisk'
  private modeMenu = false
  private modeCursor = 0
  private courseCursor = 0
  private courseSelect = false
  private courseResult: {
    hits: number
    total: number
    golden: boolean
  } | null = null
  private rushLap = 1
  private stampWeek = 0
  private partnerX = 150
  private partnerJump = 0
  private partnerIce = 0
  private partnerSteer = 0
  private partnerSafe = 0
  private tick = 0
  /** World y grows downward; the bot rides toward smaller y. */
  private by = 0
  private bx = W / 2
  private speed = BASE_SPEED
  private carry = CARRY
  private houses: House[] = []
  private street: ReturnType<typeof deliveryStreet> = []
  private hazards: Hazard[] = []
  private bundles: Array<{ x: number; y: number; gone: boolean }> = []
  private targets: Target[] = []
  private ramps: RampGate[] = []
  private landmarks: StreetLandmark[] = []
  private jump = 0
  private courseCrashed = false
  private packets: Packet[] = []
  private routeEnd = 0
  private bonusEnd = 0
  private inBonus = false
  private crash = 0
  private safe = 0
  private dayEnd = 0
  private particles: Particle[] = []
  private floaters: Floater[] = []
  private banner: { text: string; sub?: string; ticks: number } | null = null
  /** Cosmetic only: sparkle bursts and garden blooms, on their own rng. */
  private fx = new Sparkles()
  private fxRng = backdropRng(53)
  private blooms: Array<{ x: number; y: number; born: number }> = []
  private weather: PrimroseWeather | null = null
  private gazette: GazetteReport | null = null
  private requestsMet = 0
  private tips = 0
  private signups = 0
  private sunday: SundayEvent | null = null
  private courseName = 'PARK LOOP'
  private iceSteer = 0
  private iceTicks = 0
  private interactiveDepot = false
  private depot = emptyDepot()
  private wallet = 0
  private stamps: Record<string, number> = {}
  private tumbles = 0
  private depotOpen = false
  private depotCursor = 0
  private depotNote = ''
  private stampBook = false
  private valley: SavedHome[][] = [[], [], [], []]
  private ending: 'normal' | 'true' | null = null
  private endingTicks = 0
  private saved: PetalSave | null = null
  private offer: PetalSave | null = null

  constructor(options: ArcadeGameOptions) {
    this.rng = options.rng
    this.sound = options.sound
    this.demo = options.demo
    this.hiScore = options.hiScore
    this.interactiveDepot = !this.demo && options.selectScreen === true
    this.seats = this.demo ? 1 : Math.min(2, Math.max(1, options.players ?? 1))
    if (this.seats === 2) this.mode = 'double'
    const stored = this.demo ? null : readPetalSave(options.resume)
    if (stored) {
      this.stamps = { ...stored.stamps }
      this.valley = stored.valley?.map((row) =>
        row.map((home) => ({ ...home })),
      ) ?? [[], [], [], []]
      this.saved = stored
      this.difficulty = stored.difficulty ?? 'brisk'
      if (stored.day > 1) this.offer = stored
    }
    this.startDay(1)
    if (this.offer && !this.interactiveDepot) this.resumeRound()
    else if (!this.offer && this.interactiveDepot) this.modeMenu = true
  }

  get save(): PetalSave | null {
    return this.demo ? null : this.saved
  }

  get menuOpen(): boolean {
    return (
      this.depotOpen ||
      !!this.offer ||
      this.dayEnd > 0 ||
      !!this.ending ||
      this.modeMenu ||
      this.courseSelect ||
      !!this.courseResult
    )
  }

  get scoreBoard(): string | null {
    return !this.demo && this.mode === 'rush' && this.seats === 1
      ? 'petal-post'
      : null
  }
  private get coop() {
    return this.mode === 'double' && this.seats === 2
  }
  private get modeChoices(): PetalMode[] {
    return this.seats === 2
      ? ['double']
      : this.saved?.cleared
        ? ['season', 'rush', 'course']
        : ['season', 'rush']
  }
  private updateModeMenu(input: InputFrame) {
    if (this.courseResult) {
      if (input.pressed.b) {
        this.courseResult = null
        this.modeMenu = true
        this.courseSelect = true
      } else if (input.pressed.a || input.pressed.start) this.startCourse()
      return
    }
    if (this.courseSelect) {
      if (input.pressed.up) this.courseCursor = (this.courseCursor + 3) % 4
      if (input.pressed.down) this.courseCursor = (this.courseCursor + 1) % 4
      if (input.pressed.b) this.courseSelect = false
      else if (input.pressed.a || input.pressed.start) this.startCourse()
      return
    }
    const choices = this.modeChoices
    if (input.pressed.up)
      this.modeCursor = (this.modeCursor + choices.length - 1) % choices.length
    if (input.pressed.down)
      this.modeCursor = (this.modeCursor + 1) % choices.length
    const at = DIFFICULTIES.indexOf(this.difficulty)
    if (input.pressed.left) this.difficulty = DIFFICULTIES[(at + 2) % 3]!
    if (input.pressed.right) this.difficulty = DIFFICULTIES[(at + 1) % 3]!
    if (!input.pressed.a && !input.pressed.start) return
    this.mode = choices[this.modeCursor] ?? choices[0]!
    if (this.mode === 'course') {
      this.courseSelect = true
      return
    }
    this.score = 0
    this.lives = START_LIVES
    this.wallet = 0
    this.depot = emptyDepot()
    this.valley = [[], [], [], []]
    this.houses = []
    this.rushLap = 1
    this.startDay(this.mode === 'rush' ? GRAND_DAY : 1)
  }
  private startCourse() {
    this.mode = 'course'
    this.score = 0
    this.lives = 1
    this.depot = emptyDepot()
    this.startDay(COURSE_DAYS[this.courseCursor]!)
    this.houses = []
    this.landmarks = []
    this.hazards = this.hazards.filter((h) => h.y < this.routeEnd)
    this.bundles = []
    this.by = this.routeEnd + 70
    this.inBonus = true
    this.carry = this.capacity
    this.banner = {
      text: this.courseName,
      sub: 'RIDE RAMPS FAST - TOSS IN AIR',
      ticks: 100,
    }
  }
  private finishCourse() {
    const hits = this.targets.filter((t) => t.hit).length
    const golden = !this.courseCrashed && hits === this.targets.length
    if (golden) this.addScore(PARK_GOLDEN_POINTS, W / 2, 120)
    this.courseResult = { hits, total: this.targets.length, golden }
    this.sound.play('level')
  }

  private get district() {
    if (this.level !== GRAND_DAY) return neighbourhood(this.level)
    const index = this.street.findIndex((s) => -this.by < s.end)
    return index < 0 ? 3 : Math.min(3, Math.floor(index / 16))
  }

  get music() {
    if (
      this.over ||
      this.offer ||
      this.modeMenu ||
      this.courseSelect ||
      this.courseResult
    )
      return null
    if (this.ending) return PETAL_ENDING
    if (this.sunday || this.level === GRAND_DAY) return PETAL_FINALE
    return PETAL_MUSIC[this.district]!
  }

  private get capacity() {
    return satchelCapacity(this.depot)
  }

  private get jumpLength() {
    return PARK_JUMP_TICKS + (this.depot.wheels ? 18 : 0)
  }

  private checkpoint() {
    if (
      this.demo ||
      this.offer ||
      this.mode === 'rush' ||
      this.mode === 'course' ||
      !isCheckpoint(this.level)
    )
      return
    this.saved = {
      v: 1,
      day: this.level,
      score: this.score,
      lives: this.lives,
      wallet: this.wallet,
      depot: { ...this.depot },
      homes: this.houses.map(({ subscriber, bloom, gifts }) => ({
        subscriber,
        bloom,
        gifts,
      })),
      stamps: { ...this.stamps },
      continued: false,
      difficulty: this.difficulty,
      valley: this.valley.map((row) => row.map((home) => ({ ...home }))),
      ...(this.saved?.cleared ? { cleared: this.saved.cleared } : {}),
    }
  }

  private resumeRound() {
    const saved = this.offer
    if (!saved) return
    this.offer = null
    this.difficulty = saved.difficulty ?? 'brisk'
    this.mode = this.seats === 2 ? 'double' : 'season'
    this.score = saved.continued ? 0 : saved.score
    this.lives = saved.continued ? START_LIVES : saved.lives
    this.wallet = saved.wallet
    this.depot = { ...saved.depot }
    this.stamps = { ...saved.stamps }
    this.valley = saved.valley?.map((row) =>
      row.map((home) => ({ ...home })),
    ) ?? [[], [], [], []]
    this.level = saved.day
    this.houses = saved.homes.map((home, i) => ({
      ...home,
      y: 0,
      side: i % 2 === 0 ? 'left' : 'right',
      delivered: false,
      request: null,
      color: HOUSE_COLORS[i % HOUSE_COLORS.length]!,
    }))
    this.startDay(saved.day)
  }

  private updateDepot(input: InputFrame) {
    if (input.pressed.b) {
      this.stampBook = !this.stampBook
      this.stampWeek = Math.min(3, Math.floor((this.level - 1) / 7))
      return
    }
    if (this.stampBook) {
      if (input.pressed.left || input.pressed.up)
        this.stampWeek = (this.stampWeek + 3) % 4
      if (input.pressed.right || input.pressed.down)
        this.stampWeek = (this.stampWeek + 1) % 4
      return
    }
    const count = DEPOT_ITEMS.length + 1
    if (input.pressed.up)
      this.depotCursor = (this.depotCursor + count - 1) % count
    if (input.pressed.down) this.depotCursor = (this.depotCursor + 1) % count
    if (!input.pressed.a && !input.pressed.start) return
    const item = DEPOT_ITEMS[this.depotCursor]
    if (!item) {
      this.depotOpen = false
      this.startDay(this.level + 1)
      return
    }
    const price = depotPrice(this.depot, item)
    if (price === null || price > this.wallet) {
      this.depotNote = price === null ? 'ALREADY FITTED' : 'NOT ENOUGH TIPS'
      return
    }
    this.wallet -= price
    this.depot[item]++
    this.depotNote = 'FITTED!'
    this.sound.play('pickup')
  }

  private growStreet(count: number) {
    for (let i = this.houses.length; i < count; i++) {
      const chance =
        this.difficulty === 'gentle'
          ? 0.46
          : this.difficulty === 'busy'
            ? 0.82
            : SUBSCRIBE_CHANCE
      const subscriber = this.rng() < chance || i < 2
      const bloom = this.rng() < 0.5 ? 1 : 2
      this.houses.push({
        side: i % 2 === 0 ? 'left' : 'right',
        y: 0,
        subscriber,
        delivered: false,
        bloom: subscriber ? bloom : 0,
        gifts: 0,
        request: null,
        color: HOUSE_COLORS[i % HOUSE_COLORS.length]!,
      })
    }
  }

  private get camera(): number {
    return this.by - BOT_Y
  }

  // --- the route ----------------------------------------------------------------

  private startDay(day: number) {
    const prior = neighbourhood(this.level)
    this.level = day
    if (day === GRAND_DAY && this.houses.length !== 64) {
      this.houses = []
      this.growStreet(64)
      this.houses.forEach((home, i) => {
        const previous = this.valley[Math.floor(i / 16)]?.[i % 16]
        // The founding parade commissions a delivery to every address, even former non-subscribers.
        home.subscriber = true
        home.bloom = Math.max(1, previous?.bloom ?? home.bloom)
        home.gifts = 0
      })
    } else if (day !== GRAND_DAY && neighbourhood(day) !== prior)
      this.houses = []
    this.modeMenu = false
    this.courseSelect = false
    this.courseResult = null
    this.ending = null
    this.endingTicks = 0
    this.depotOpen = false
    this.stampBook = false
    this.sunday = null
    const course = deliveryCourse(day)
    this.courseName = course.name
    this.weather = deliveryDay(day)?.weather ?? null
    this.gazette = null
    this.requestsMet = 0
    this.tips = 0
    this.tumbles = 0
    this.dayEnd = 0
    this.crash = 0
    this.safe = 0
    this.signups = 0
    this.by = 0
    this.bx = this.coop ? W / 2 - 22 : W / 2
    this.partnerX = W / 2 + 22
    this.partnerJump = 0
    this.partnerIce = 0
    this.partnerSteer = 0
    this.partnerSafe = 0
    this.speed = BASE_SPEED
    this.carry = this.capacity
    this.packets = []
    this.blooms = []
    this.inBonus = false
    this.jump = 0
    this.iceSteer = 0
    this.iceTicks = 0
    this.courseCrashed = false
    const plan = deliveryDay(day)
    this.street = plan ? deliveryStreet(day) : []
    this.growStreet(
      plan ? this.street.length : Math.max(HOUSES, this.houses.length),
    )
    this.landmarks = plan ? deliveryLandmarks(day) : []
    this.houses.forEach((h, i) => {
      const segment = this.street[i]
      h.y = segment ? -segment.start : -FIRST_HOUSE - i * HOUSE_GAP
      if (segment) h.side = segment.side
      h.delivered = false
      h.request =
        h.subscriber && (i + day) % 3 === 0
          ? (i + day) % 2 === 0
            ? 'mailbox'
            : 'porch'
          : null
    })
    this.routeEnd = plan
      ? -this.street[this.street.length - 1]!.end
      : -FIRST_HOUSE - this.houses.length * HOUSE_GAP
    this.bonusEnd = this.routeEnd - (plan ? course.length : BONUS_LEN)
    this.hazards = []
    this.bundles = []
    this.targets = []
    this.ramps = []
    const per = levelCurve(day, POST_CURVES.hazards)
    const traffic =
      levelCurve(day, POST_CURVES.traffic) *
      (this.difficulty === 'gentle'
        ? 0.76
        : this.difficulty === 'busy'
          ? 1.25
          : 1) *
      (this.mode === 'rush' ? Math.min(1.8, 1 + (this.rushLap - 1) * 0.12) : 1)
    if (plan) {
      for (const event of plan.encounters) {
        this.addAuthoredHazard(
          event.kind,
          deliveryGapY(day, event.gap),
          traffic,
        )
      }
    }
    for (
      let y = -FIRST_HOUSE + 60;
      y > this.bonusEnd + 60;
      y -= HOUSE_GAP / 2
    ) {
      if (!plan && this.rng() < per / 2)
        this.addHazard(y - this.rng() * 40, traffic)
      if (!plan && y > this.routeEnd && this.rng() < 0.22)
        this.bundles.push({
          x: MIN_X + 10 + this.rng() * (MAX_X - MIN_X - 20),
          y: y - 30,
          gone: false,
        })
    }
    if (plan) {
      this.ramps = course.ramps.map((r) => ({
        x: r.x,
        y: this.routeEnd - r.offset,
        used: false,
      }))
      this.targets = course.targets.map((t) => ({
        x: t.x,
        y: this.routeEnd - t.offset,
        airborne: t.airborne,
        hit: false,
      }))
      // Authored centre-lane supply points keep the longer street playable.
      for (let i = 3; i < this.street.length; i += 4) {
        this.bundles.push({ x: W / 2, y: deliveryGapY(day, i), gone: false })
      }
      // The corner shops offer a reliable alternative refill.
      for (const landmark of this.landmarks) {
        if (landmark.kind !== 'shop') continue
        this.bundles.push({
          x: landmark.side === 'left' ? MIN_X + 12 : MAX_X - 12,
          y: this.landmarkY(landmark),
          gone: false,
        })
      }
      // These fixed obstacles leave both ramp approaches clear.
      this.addAuthoredHazard(
        isHilltop(day)
          ? 'pumpkin'
          : isSnowdrop(day)
            ? 'ice'
            : isMaple(day)
              ? 'trolley'
              : 'bin',
        this.routeEnd - 155,
        traffic,
      )
      this.addAuthoredHazard(
        isHilltop(day)
          ? 'apple'
          : isSnowdrop(day)
            ? 'sled'
            : isMaple(day)
              ? 'trolley'
              : 'cat',
        this.routeEnd - 470,
        traffic,
      )
      this.addAuthoredHazard(
        isHilltop(day)
          ? 'pumpkin'
          : isSnowdrop(day)
            ? 'ice'
            : isMaple(day)
              ? 'trolley'
              : 'bin',
        this.routeEnd - 805,
        traffic,
      )
      if (day === GRAND_DAY) {
        this.hazards = this.hazards.filter((h) => h.y > this.routeEnd)
        this.bundles = this.bundles.filter((bundle) => bundle.y > this.routeEnd)
      }
      if (isMaple(day) || day === GRAND_DAY)
        for (const h of this.hazards.filter((h) => h.kind === 'roadworks'))
          this.ramps.push({ x: h.x, y: h.y, used: false })
    } else {
      for (let i = 0; i < 8; i++)
        this.targets.push({
          x: yardX(i % 2 === 0 ? 'left' : 'right', 40 + (i % 3) * 22),
          y: this.routeEnd - 60 - i * 80,
          airborne: false,
          hit: false,
        })
    }
    const subs = this.houses.filter((h) => h.subscriber).length
    this.banner = {
      text:
        day === GRAND_DAY
          ? 'GRAND DELIVERY'
          : plan
            ? `${plan.weekday} - ${NEIGHBOURHOODS[neighbourhood(day)]}`
            : `DAY ${day}`,
      sub: plan ? plan.title : `${subs} HOUSES ON YOUR ROUTE`,
      ticks: 110,
    }
    this.checkpoint()
  }

  private landmarkY(landmark: StreetLandmark) {
    return deliveryGapY(this.level, landmark.gap)
  }

  private targetOpen(target: Target) {
    const ahead = this.by - target.y
    return ahead >= -24 && ahead <= 140
  }

  private addHazard(y: number, traffic: number) {
    const roll = this.rng()
    const kind: HazardKind =
      roll < 0.3
        ? 'cat'
        : roll < 0.55
          ? 'bin'
          : roll < 0.8
            ? 'car'
            : 'sprinkler'
    if (kind === 'cat')
      this.hazards.push({
        kind,
        x: STREET_L + this.rng() * (STREET_R - STREET_L),
        y,
        vx: (this.rng() < 0.5 ? -1 : 1) * traffic,
        vy: 0,
        w: 12,
        h: 8,
        gone: false,
      })
    else if (kind === 'bin')
      this.hazards.push({
        kind,
        x: STREET_L + 10 + this.rng() * (STREET_R - STREET_L - 20),
        y,
        vx: 0,
        vy: traffic * 0.8,
        w: 10,
        h: 12,
        gone: false,
      })
    else if (kind === 'car')
      this.hazards.push({
        kind,
        x: STREET_R - 26 + this.rng() * 6,
        y,
        vx: 0,
        vy: 0,
        w: 18,
        h: 32,
        gone: false,
      })
    else
      this.hazards.push({
        kind,
        x: mailboxX('left'),
        y,
        vx: 0,
        vy: 0,
        w: 4,
        h: 4,
        gone: false,
      })
  }

  /** The first week is deliberately scripted; bonus-course hazards remain seeded. */
  private addAuthoredHazard(kind: HazardKind, y: number, traffic: number) {
    const x =
      kind === 'crossing' ||
      kind === 'van' ||
      kind === 'bubbles' ||
      kind === 'trolley'
        ? MIN_X - 9
        : kind === 'roadworks'
          ? W / 2
          : kind === 'pigeons'
            ? STREET_R - 5
            : kind === 'sprinkler' || kind === 'puppy'
              ? mailboxX('left')
              : kind === 'kite'
                ? SIDEWALK + 22
                : kind === 'puddle'
                  ? SIDEWALK + 15
                  : kind === 'cat'
                    ? STREET_L + 35
                    : kind === 'bin'
                      ? STREET_L + 16
                      : STREET_R - 22
    this.hazards.push({
      kind,
      x,
      y,
      vx: kind === 'cat' ? traffic : 0,
      vy:
        kind === 'bin' || kind === 'trolley' || kind === 'pumpkin'
          ? traffic * 0.8
          : 0,
      w:
        kind === 'roadworks'
          ? 28
          : kind === 'car' || kind === 'van' || kind === 'crossing'
            ? 18
            : kind === 'puddle'
              ? 22
              : 12,
      h: kind === 'car' ? 32 : kind === 'puddle' ? 12 : 10,
      gone: false,
    })
  }

  // --- update ------------------------------------------------------------------

  update(input: InputFrame, players?: InputFrame[]) {
    this.tick++
    this.updateEffects()
    if (this.banner && --this.banner.ticks <= 0) this.banner = null
    if (this.over) return
    if (this.modeMenu || this.courseSelect || this.courseResult) {
      this.updateModeMenu(input)
      return
    }
    if (this.ending) {
      this.endingTicks++
      if (
        this.endingTicks >= 720 ||
        (this.endingTicks >= 120 && input.pressed.a)
      )
        this.over = true
      return
    }
    if (this.offer) {
      if (input.pressed.a || input.pressed.start) this.resumeRound()
      else if (input.pressed.b) {
        this.offer = null
        this.modeMenu = true
      }
      return
    }
    if (this.depotOpen) {
      this.updateDepot(input)
      return
    }
    if (this.dayEnd > 0) {
      if (!this.demo && (input.pressed.a || input.pressed.start))
        this.dayEnd = 1
      if (--this.dayEnd === 0) {
        if (this.interactiveDepot) {
          this.depotOpen = true
          this.depotCursor = 0
          this.depotNote = ''
        } else this.startDay(this.level + 1)
      }
      return
    }
    if (this.crash > 0) {
      if (--this.crash === 0) {
        if (this.lives <= 0) this.gameOver('OUT OF DELIVERY BOTS')
        else this.safe = SAFE_TICKS
      }
      return
    }
    if (this.safe > 0) this.safe--
    const controls = this.demo ? this.demoInput() : input
    const partner = this.coop ? players?.[1] : undefined
    const previousY = this.by
    this.ride(controls, partner)
    if (this.coop) this.ridePartner(partner, previousY)
    if (this.sunday) {
      const event = this.sunday
      event.update(this.by, this.bx)
      if (event.failed) {
        this.gameOver('SUNDAY EVENT MISSED')
        return
      }
      if (
        this.safe === 0 &&
        this.jump === 0 &&
        (event.collision(this.bx, this.by) ||
          (this.coop &&
            this.partnerSafe === 0 &&
            this.partnerJump === 0 &&
            event.collision(this.partnerX, this.by)))
      ) {
        this.crashBot('PARADE OBSTACLE', {
          kind: 'car',
          x: this.bx,
          y: this.by,
          vx: 0,
          vy: 0,
          w: 12,
          h: 12,
          gone: false,
        })
        return
      }
      this.updatePackets()
      if (event.done) {
        this.addScore(1500, W / 2, 110)
        this.sunday = null
        this.inBonus = true
        this.endDay()
      }
      return
    }
    this.updateHazards()
    if (this.crash > 0 || this.dayEnd > 0 || this.over) return
    this.updatePackets()
    if (this.level === GRAND_DAY && this.by < this.routeEnd) {
      if (this.mode === 'rush') {
        this.addScore(
          this.houses.filter((h) => h.delivered).length * 100,
          W / 2,
          120,
        )
        this.rushLap++
        this.startDay(GRAND_DAY)
      } else this.finishValley()
      return
    }
    if (!this.inBonus && this.by < this.routeEnd) {
      this.inBonus = true
      if (deliveryDay(this.level)) this.carry = this.capacity
      this.banner = {
        text: deliveryDay(this.level) ? this.courseName + '!' : 'BONUS RUN!',
        sub: this.ramps.length
          ? 'RIDE RAMPS FAST - TOSS IN AIR'
          : 'TOSS AT THE TARGETS',
        ticks: 90,
      }
      this.sound.play('start')
    }
    if (this.by < this.bonusEnd) {
      if (this.mode === 'course') {
        this.finishCourse()
        return
      }
      if (isSunday(this.level)) {
        this.sunday = new SundayEvent(
          isHilltop(this.level)
            ? 'wheel'
            : isSnowdrop(this.level)
              ? 'plough'
              : isMaple(this.level)
                ? 'float'
                : 'mower',
        )
        this.inBonus = false
        this.carry = this.capacity
        this.packets = []
        this.hazards = []
        this.banner = {
          text: this.sunday.name,
          sub: 'HEAVY PARCELS - WATCH THE TELLS',
          ticks: 100,
        }
      } else this.endDay()
    }
  }

  private ride(input: InputFrame, partner?: InputFrame) {
    const brake = input.held.down || partner?.held.down
    if (!brake && (input.held.up || partner?.held.up))
      this.speed = Math.min(
        this.weather === 'rainy' ? MAX_SPEED * 0.85 : MAX_SPEED,
        this.speed + 0.04,
      )
    else if (brake) this.speed = Math.max(MIN_SPEED, this.speed - 0.05)
    else this.speed += (BASE_SPEED - this.speed) * 0.03
    const steer = (input.held.right ? 1 : 0) - (input.held.left ? 1 : 0)
    if (this.iceTicks > 0) {
      this.iceTicks--
      this.iceSteer = this.iceSteer * 0.92 + steer * 0.12
    } else this.iceSteer = steer
    const narrow = this.district === 3 ? 5 : 0
    this.bx = Math.max(
      MIN_X + narrow,
      Math.min(MAX_X - narrow, this.bx + this.iceSteer * STEER),
    )
    this.speed = slopeSpeed(
      this.speed,
      streetGradeAt(this.street, this.by),
      MIN_SPEED,
      this.weather === 'rainy' ? MAX_SPEED * 0.85 : MAX_SPEED,
    )
    const previousY = this.by
    this.by -= this.speed
    if (this.jump > 0) this.jump--
    for (const ramp of this.ramps) {
      if (
        ramp.used ||
        this.speed < 1.35 ||
        Math.abs(ramp.x - this.bx) > 10 ||
        previousY < ramp.y ||
        this.by > ramp.y
      )
        continue
      ramp.used = true
      this.jump = this.jumpLength
      this.sound.play('start')
      this.floaters.push({
        x: this.bx,
        y: BOT_Y - 26,
        text: 'BIG AIR!',
        life: 36,
      })
    }
    if (this.coop && !this.sunday && !this.inBonus) {
      if (input.pressed.a || input.pressed.b) this.toss('left')
    } else {
      if (input.pressed.a) this.toss('left')
      if (input.pressed.b) this.toss('right')
    }
    this.collectRefills(this.bx)
  }

  private collectRefills(x: number) {
    for (const b of this.bundles) {
      if (
        b.gone ||
        Math.abs(b.x - x) > (this.depot.basket ? 24 : 10) ||
        Math.abs(b.y - this.by) > (this.depot.basket ? 18 : 10)
      )
        continue
      b.gone = true
      this.carry = this.capacity
      this.fx.burst(this.bx, BOT_Y - 4, this.fxRng, {
        count: 8,
        colours: [RAMPS.pink[3], RAMPS.gold[4], RAMPS.pink[4]],
      })
      this.floaters.push({
        x: this.bx,
        y: BOT_Y - 16,
        text: 'REFILL',
        life: 40,
      })
      this.sound.play('pickup')
    }
  }

  private ridePartner(input: InputFrame | undefined, previousY: number) {
    if (this.partnerSafe > 0) this.partnerSafe--
    const steer = (input?.held.right ? 1 : 0) - (input?.held.left ? 1 : 0)
    if (this.partnerIce > 0) {
      this.partnerIce--
      this.partnerSteer = this.partnerSteer * 0.92 + steer * 0.12
    } else this.partnerSteer = steer
    const narrow = this.district === 3 ? 5 : 0
    this.partnerX = Math.max(
      MIN_X + narrow,
      Math.min(MAX_X - narrow, this.partnerX + this.partnerSteer * STEER),
    )
    if (this.partnerJump > 0) this.partnerJump--
    for (const ramp of this.ramps) {
      if (
        ramp.used ||
        this.speed < 1.35 ||
        Math.abs(ramp.x - this.partnerX) > 10 ||
        previousY < ramp.y ||
        this.by > ramp.y
      )
        continue
      ramp.used = true
      this.partnerJump = this.jumpLength
      this.sound.play('start')
    }
    if (input?.pressed.a || input?.pressed.b) {
      if (this.sunday || this.inBonus) {
        if (input.pressed.a) this.toss('left', this.partnerX, this.partnerJump)
        if (input.pressed.b) this.toss('right', this.partnerX, this.partnerJump)
      } else this.toss('right', this.partnerX, this.partnerJump)
    }
    this.collectRefills(this.partnerX)
  }

  private toss(side: StreetSide, x = this.bx, jump = this.jump) {
    if (this.carry <= 0) return
    const direction = side === 'left' ? -1 : 1
    const heavy = isSunday(this.level)
    this.carry--
    this.packets.push({
      x: x + direction * 6,
      y: this.by - 4,
      vx:
        direction *
        tossSpeed(this.speed) *
        (jump > 0 ? 1.35 : 1) *
        (heavy ? 0.72 : 1),
      vy: -this.speed,
      side,
      airborne: jump > 0,
      heavy,
      t: 0,
    })
    this.sound.play('shoot')
  }

  private moveHazard(h: Hazard, tick: number, bx: number, by: number) {
    // Things only start moving once they are nearly on screen.
    const sy = h.y - (by - BOT_Y)
    if (sy > -40) {
      const phase = (tick + Math.floor(Math.abs(h.y))) % 180
      if (h.kind === 'crossing') h.vx = phase >= 60 && phase < 145 ? 1.4 : 0
      if (h.kind === 'van') h.vx = phase >= 70 && phase < 115 ? 1.1 : 0
      if (h.kind === 'pigeons') h.vx = phase >= 65 ? 1.7 : 0
      if (h.kind === 'bubbles') h.vx = 0.65
      if (h.kind === 'trolley') h.vx = 0.38
      if (h.kind === 'goat') h.vx = phase >= 70 && phase < 105 ? -1.1 : 0
      if (h.kind === 'sled') h.vx = phase >= 70 && phase < 120 ? -2.2 : 0
      if (h.kind === 'carols') h.vx = -0.22
      if (h.kind === 'apple' && phase === 75) h.vy = 0.6
      if (h.kind === 'snowball' && phase >= 75 && phase < 115) h.vx = -1.45
      h.x += h.vx
      h.y += h.vy
      if (h.kind === 'puppy' && Math.abs(h.y - by) < 60) {
        if (this.depot.bell) {
          h.gone = true
          return
        }
        h.x += Math.sign(bx - h.x) * 0.7
        h.y += 0.25
      }
      if (h.kind === 'kite')
        h.x = SIDEWALK + 22 + Math.sin((tick + h.y) / 18) * 20
      if (h.kind === 'cat' && (h.x < SIDEWALK || h.x > STREET_R - 10))
        h.vx = -h.vx
    }
  }

  private updateHazards() {
    for (const h of this.hazards) {
      if (h.gone) continue
      this.moveHazard(h, this.tick, this.bx, this.by)
      if (h.gone) {
        this.sound.play('blip')
        continue
      }
      if (this.coop && this.partnerSafe === 0 && this.partnerJump === 0) {
        const dx = Math.abs(h.x - this.partnerX),
          dy = Math.abs(h.y - this.by)
        if (h.kind === 'ice' && dx < 17 && dy < 15) this.partnerIce = 45
        else if (h.kind === 'leaves' && dx < 17 && dy < 15) {
          h.gone = true
          this.carry = Math.min(this.capacity, this.carry + 2)
        } else if (
          h.kind === 'puddle' &&
          dx < h.w / 2 + 5 &&
          dy < h.h / 2 + 7
        ) {
          if (!this.depot.cape)
            this.partnerX = Math.min(MAX_X, this.partnerX + 16)
          h.gone = true
        } else if (
          ![
            'ice',
            'leaves',
            'puddle',
            'gust',
            'bubbles',
            'pigeons',
            'trolley',
            'sprinkler',
          ].includes(h.kind) &&
          dx < h.w / 2 + 5 &&
          dy < h.h / 2 + 7 &&
          (!['apple', 'snowball'].includes(h.kind) ||
            (this.tick + Math.floor(Math.abs(h.y))) % 180 >= 75)
        ) {
          this.partnerSafe = SAFE_TICKS + CRASH_TICKS
          this.crashBot('PARTNER TUMBLED', h)
          break
        }
      }
      if (h.gone || this.safe > 0 || this.jump > 0) continue
      const near = Math.abs(h.x - this.bx) < 17 && Math.abs(h.y - this.by) < 15
      if (h.kind === 'ice') {
        if (near) this.iceTicks = 45
        continue
      }
      if (h.kind === 'gust') continue
      if (h.kind === 'leaves') {
        if (near) {
          h.gone = true
          this.carry = Math.min(this.capacity, this.carry + 2)
        }
        continue
      }
      if (
        (h.kind === 'apple' || h.kind === 'snowball') &&
        (this.tick + Math.floor(Math.abs(h.y))) % 180 < 75
      )
        continue
      if (h.kind === 'bubbles' || h.kind === 'pigeons') continue
      if (
        h.kind === 'trolley' &&
        Math.abs(h.x - this.bx) < 12 &&
        Math.abs(h.y - this.by) < 14
      ) {
        h.y -= 45
        h.vy = -this.speed
        this.sound.play('pop')
        continue
      }
      if (h.kind === 'puddle') {
        if (
          Math.abs(h.x - this.bx) < h.w / 2 + 5 &&
          Math.abs(h.y - this.by) < h.h / 2 + 7
        ) {
          if (!this.depot.cape) this.bx = Math.min(MAX_X, this.bx + 16)
          h.gone = true
          this.banner = {
            text: 'SPLASH!',
            sub: this.depot.cape
              ? 'RAIN CAPE KEEPS YOU DRY'
              : 'STEER INTO THE SLIDE',
            ticks: 65,
          }
          this.sound.play('pop')
        }
        continue
      }
      if (h.kind === 'sprinkler') {
        // The spray sweeps out over the sidewalk half the time.
        const on = Math.floor((this.tick + h.y) / 90) % 2 === 0
        if (on && this.bx < SIDEWALK + 18 && Math.abs(h.y - this.by) < 10)
          this.crashBot('SOAKED BY A SPRINKLER', h)
        continue
      }
      if (
        Math.abs(h.x - this.bx) < h.w / 2 + 5 &&
        Math.abs(h.y - this.by) < h.h / 2 + 7
      )
        this.crashBot(
          h.kind === 'cat'
            ? 'A CAT ON A SKATEBOARD!'
            : h.kind === 'bin'
              ? 'HIT A ROLLING BIN'
              : h.kind === 'puppy'
                ? 'PLAYFUL PUPPY!'
                : h.kind === 'kite'
                  ? 'KITE STRING!'
                  : 'BUMPED A PARKED CAR',
          h,
        )
    }
    this.hazards = this.hazards.filter(
      (h) => !h.gone && h.y - this.camera < H + 60,
    )
  }

  private updatePackets() {
    for (const p of this.packets) {
      p.t++
      p.x += p.vx
      if (this.weather === 'breezy') p.x += 0.4
      if (
        this.hazards.some((h) => h.kind === 'gust' && Math.abs(h.y - p.y) < 110)
      )
        p.x += Math.sin(this.tick / 90) * 0.6
      p.y += p.vy
      if (this.sunday) {
        if (this.sunday.accept(p, this.by)) {
          this.addScore(500, p.x, p.y - this.camera)
          this.carry = Math.min(this.capacity, this.carry + 1)
          this.sound.play('pickup')
        } else if (p.t >= TOSS_TICKS) {
          this.carry = Math.min(this.capacity, this.carry + 1)
        }
        continue
      }
      for (const h of this.hazards) {
        if (h.gone || Math.abs(h.x - p.x) > 10 || Math.abs(h.y - p.y) > 10)
          continue
        if (h.kind === 'pumpkin' || h.kind === 'snowman') {
          h.gone = true
          p.t = 999
          this.addScore(150, p.x, p.y - this.camera)
          break
        }
        if (h.kind === 'pigeons') {
          p.vx = -p.vx
          p.vy *= 0.75
          h.gone = true
        } else if (h.kind === 'bubbles') {
          p.vx += 0.65
          p.vy *= 0.9
          h.gone = true
        }
      }
      if (p.t > TOSS_TICKS) continue
      // A mailbox catches it on the way past, then the doorstep, then the garden.
      for (const h of this.houses) {
        if (h.side !== p.side || (h.delivered && h.subscriber)) continue
        const mailY = h.y + 22
        if (
          h.subscriber &&
          Math.abs(p.x - mailboxX(h.side)) < 5 &&
          Math.abs(p.y - mailY) < 9
        ) {
          this.deliver(h, MAILBOX_POINTS, 'MAILBOX!', p, 'mailbox')
          break
        }
      }
      if (p.t > TOSS_TICKS) continue
      for (const t of this.targets) {
        if (
          !t.hit &&
          this.targetOpen(t) &&
          (!t.airborne || p.airborne) &&
          Math.abs(p.x - t.x) < 7 &&
          Math.abs(p.y - t.y) < 7
        ) {
          t.hit = true
          p.t = 999
          this.addScore(
            TARGET_POINTS * (t.airborne ? 2 : 1),
            t.x,
            t.y - this.camera - 10,
          )
          this.sparkle(t.x, t.y - this.camera, '#fde047')
          this.fx.burst(t.x, t.y - this.camera, this.fxRng, {
            count: 10,
            colours: [RAMPS.gold[4], RAMPS.ember[3], '#ffffff'],
          })
          this.sound.play('pop')
          break
        }
      }
      if (p.t === TOSS_TICKS) this.land(p)
    }
    this.packets = this.packets.filter((p) => p.t < TOSS_TICKS)
  }

  private land(p: Packet) {
    const house = this.houses.find(
      (h) => h.side === p.side && Math.abs(p.y - h.y) < 30,
    )
    if (!house || p.x < 0 || p.x > W) return
    if (p.side === 'left' ? p.x > mailboxX('left') : p.x < mailboxX('right'))
      return
    if (house.subscriber && !house.delivered) {
      if (
        Math.abs(p.x - doorX(house.side)) < 14 &&
        Math.abs(p.y - house.y) < 14
      )
        this.deliver(house, DOOR_POINTS, 'DOORSTEP', p, 'porch')
      else {
        this.deliver(house, GARDEN_POINTS * 2, 'ON THE LAWN', p)
        this.blooms.push({ x: p.x, y: p.y, born: this.tick })
      }
    } else if (!house.subscriber) {
      house.gifts++
      if (house.gifts >= 2) {
        house.subscriber = true
        house.bloom = 1
        house.delivered = true
        house.gifts = 0
        this.floaters.push({
          x: p.x,
          y: p.y - this.camera - 20,
          text: 'NEW NEIGHBOUR!',
          life: 60,
        })
        this.signups++
        this.sound.play('level')
      }
      this.addScore(GARDEN_POINTS, p.x, p.y - this.camera - 8)
      this.sparkle(p.x, p.y - this.camera, '#86efac')
      this.fx.burst(p.x, p.y - this.camera, this.fxRng, {
        count: 5,
        colours: [RAMPS.leaf[3], RAMPS.leaf[4]],
        speed: 1,
      })
      this.blooms.push({ x: p.x, y: p.y, born: this.tick })
    }
  }

  private deliver(
    h: House,
    points: number,
    label: string,
    p: Packet,
    location: 'mailbox' | 'porch' | null = null,
  ) {
    h.delivered = true
    if (p.heavy) points *= 2
    const requestMet = h.request !== null && h.request === location
    h.bloom = Math.min(3, h.bloom + (requestMet ? 2 : 1))
    if (requestMet) {
      this.requestsMet++
      points += 150
      label = 'REQUEST MET!'
    }
    if (h.bloom === 3) {
      this.tips += 75
      if (!this.demo) this.wallet += 75
      points += 75
    }
    p.t = 999
    this.addScore(points, p.x, p.y - this.camera - 10)
    this.floaters.push({
      x: Math.max(40, p.x + 4),
      y: p.y - this.camera - 20,
      text: label,
      life: 40,
    })
    this.sparkle(p.x, p.y - this.camera, h.color)
    this.fx.burst(p.x, p.y - this.camera, this.fxRng, {
      count: 12,
      colours: [
        RAMPS.gold[4],
        (HOUSE_LOOKS[h.color] ?? { wall: RAMPS.pink }).wall[3],
        RAMPS.pink[3],
      ],
    })
    this.sound.play('pickup')
  }

  private endDay() {
    if (this.dayEnd > 0 || this.over) return
    if (this.mode === 'course') {
      this.finishCourse()
      return
    }
    if (this.mode === 'rush') {
      this.gameOver('RUSH HOUR OVER')
      return
    }
    if (this.level === GRAND_DAY) {
      this.finishValley()
      return
    }
    const requests = this.houses.filter((h) => h.request !== null).length
    let missed = 0
    let undelivered = 0
    for (const h of this.houses)
      if (h.subscriber && !h.delivered) {
        undelivered++
        h.bloom = Math.max(0, h.bloom - 1)
        if (h.bloom === 0) {
          h.subscriber = false
          missed++
        }
      }
    const subs = this.houses.filter((h) => h.subscriber).length
    let sub = `${missed} CANCELLED  ${subs} HOMES`
    if (undelivered === 0) {
      const bonus = PERFECT_POINTS * this.level
      this.addScore(bonus, W / 2, 120)
      this.fx.burst(W / 2, 120, this.fxRng, { count: 24, speed: 2.4 })
      const grey = this.houses.filter((h) => !h.subscriber)
      if (grey.length) {
        const neighbour = grey[Math.floor(this.rng() * grey.length)]!
        neighbour.subscriber = true
        neighbour.bloom = 1
        neighbour.gifts = 0
        this.signups++
      }
      sub = `PERFECT DAY  +${bonus}  A NEIGHBOUR SIGNS UP`
    }
    const hits = this.targets.filter((target) => target.hit).length
    const golden =
      this.inBonus &&
      this.ramps.length > 0 &&
      !this.courseCrashed &&
      hits === this.targets.length &&
      this.by < this.bonusEnd
    if (golden) this.addScore(PARK_GOLDEN_POINTS, W / 2, 120)
    if (!this.demo) {
      const earned = dayStamps(
        undelivered,
        requests,
        this.requestsMet,
        this.tumbles,
        golden,
      )
      this.stamps[String(this.level)] =
        (this.stamps[String(this.level)] ?? 0) | earned
      if (this.saved) this.saved = { ...this.saved, stamps: { ...this.stamps } }
    }
    this.gazette = valleyGazette(
      this.level,
      this.houses,
      this.requestsMet,
      missed,
      this.signups,
      this.tips,
      this.ramps.length ? { hits, total: this.targets.length, golden } : null,
    )
    this.sound.play('level')
    if (subs === 0) {
      this.gameOver('NO SUBSCRIBERS LEFT')
      return
    }
    if (isSunday(this.level)) {
      const district = neighbourhood(this.level)
      this.valley[district] = this.houses.map(
        ({ subscriber, bloom, gifts }) => ({ subscriber, bloom, gifts }),
      )
      if (
        this.valley[district]!.every(
          (home) => home.subscriber && home.bloom === 3,
        )
      ) {
        this.addScore(5000, W / 2, 120)
        sub = 'STREET PARTY! +5000'
      }
    }
    this.dayEnd = DAY_END_TICKS
    this.banner = { text: 'END OF THE DAY', sub, ticks: DAY_END_TICKS }
  }

  private finishValley() {
    if (this.ending || this.over) return
    const delivered = this.houses.filter((home) => home.delivered).length
    if (delivered !== this.houses.length || this.houses.length !== 64) {
      this.gameOver('PARADE MISSED HOMES')
      return
    }
    const perfect =
      this.valley.length === 4 &&
      this.valley.every(
        (district) =>
          district.length === 16 &&
          district.every((home) => home.subscriber && home.bloom === 3),
      )
    this.ending = perfect ? 'true' : 'normal'
    this.endingTicks = 0
    this.addScore(perfect ? 20000 : 10000, W / 2, 120)
    if (this.saved && !this.demo)
      this.saved = {
        ...this.saved,
        cleared: this.saved.cleared === 'true' ? 'true' : this.ending,
        continued: false,
      }
    this.sound.play('level')
  }

  private crashBot(why: string, h: Hazard) {
    this.tumbles++
    this.sparkle(this.bx, BOT_Y, '#fb923c')
    this.fx.burst(this.bx, BOT_Y, this.fxRng, {
      count: 10,
      colours: [RAMPS.ember[3], RAMPS.ember[4], RAMPS.gold[4]],
    })
    this.sound.play('die')
    if (h.kind !== 'sprinkler' && h.kind !== 'car') h.gone = true
    if (this.inBonus) {
      this.courseCrashed = true
      // On the bonus run a crash just ends the run.
      this.by = this.bonusEnd - 1
      this.endDay()
      return
    }
    this.lives--
    this.crash = CRASH_TICKS
    // Step back onto the sidewalk to carry on.
    if (h.kind === 'car') this.bx = W / 2
    this.banner = {
      text: 'CRASH!',
      sub: this.lives > 0 ? `${why}  ${this.lives} LEFT` : why,
      ticks: CRASH_TICKS,
    }
  }

  private gameOver(why: string) {
    this.over = true
    if (this.saved && this.mode !== 'rush' && this.mode !== 'course')
      this.saved = { ...this.saved, continued: true }
    this.banner = { text: why, sub: 'GAME OVER', ticks: 9999 }
  }

  // --- scoring and effects ----------------------------------------------------

  private addScore(points: number, x: number, y: number) {
    if (this.demo || points <= 0) return
    this.score += points
    // Keep labels clear of the screen edges.
    this.floaters.push({
      x: Math.max(20, Math.min(W - 20, x)),
      y,
      text: String(points),
      life: 45,
    })
  }

  private sparkle(x: number, y: number, color: string) {
    for (let i = 0; i < 10; i++) {
      const a = this.fxRng() * Math.PI * 2
      const s = 0.4 + this.fxRng() * 1.4
      this.particles.push({
        x,
        y,
        vx: Math.cos(a) * s,
        vy: Math.sin(a) * s - 0.5,
        life: 22 + Math.floor(this.fxRng() * 12),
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
      f.y -= 0.3
      f.life--
    }
    this.floaters = this.floaters.filter((f) => f.life > 0)
  }

  // --- attract-mode pilot -----------------------------------------------------

  /**
   * Rides the sidewalk at an even pace, sidesteps whatever is ahead, grabs
   * bundles when low, and tosses so the packet crosses each subscriber's
   * mailbox (or a bonus target) on the way past.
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
    // Where would a packet thrown now cross the mailbox line?
    const flying = this.packets.length > 0
    if (this.sunday) {
      const e = this.sunday
      if (e.kind === 'plough') {
        const home = e.homes.find((h) => !h.delivered)
        let want = W / 2
        const wall = e.obstacles
          .filter((o) => o.y <= this.by + 12 && this.by - o.y < 105)
          .sort((a, b) => b.y - a.y)[0]
        if (wall) {
          const row = e.obstacles.filter((o) => o.y === wall.y)
          const gap = [96, 128, 160].find((x) =>
            row.every((o) => Math.abs(x - o.x) > 24),
          )
          want = gap ?? W / 2
        }
        held.left = this.bx > want + 1.6
        held.right = this.bx < want - 1.6
        if (home && !flying && this.carry > 0) {
          const direction = home.x > this.bx ? 1 : -1
          const nextX = this.bx + (held.right ? STEER : held.left ? -STEER : 0)
          const nextSpeed = this.speed + (BASE_SPEED - this.speed) * 0.03
          const vx = direction * tossSpeed(nextSpeed) * 0.72
          const flight = (home.x - nextX - direction * 6) / vx
          if (
            flight > 0 &&
            flight <= TOSS_TICKS &&
            Math.abs(this.by - 4 - nextSpeed * (flight + 1) - home.y) < 6
          )
            frame.pressed[direction > 0 ? 'b' : 'a'] = true
        }
        return frame
      }
      let want = e.open ? (e.targetX > W / 2 ? 125 : 131) : W / 2
      const hazard = e.obstacles.find(
        (o) =>
          Math.abs(o.y - this.by) < 70 && Math.abs(o.x - want) < o.w / 2 + 16,
      )
      if (hazard) want = hazard.x > W / 2 ? MIN_X + 2 : MAX_X - 2
      held.left = this.bx > want + 2
      held.right = this.bx < want - 2
      if (
        !flying &&
        e.open &&
        Math.abs(this.bx - want) < 5 &&
        Math.abs(e.targetX - this.bx) < 55
      )
        frame.pressed[e.targetX > this.bx ? 'b' : 'a'] = true
      return frame
    }
    if (this.level === GRAND_DAY) return this.grandPilot(frame)
    const aim = (side: StreetSide, x: number, y: number) => {
      const direction = side === 'left' ? -1 : 1
      const drift = this.weather === 'breezy' ? 0.4 : 0
      const vx =
        direction *
          tossSpeed(this.speed) *
          (this.jump > 0 ? 1.35 : 1) *
          (isSunday(this.level) ? 0.72 : 1) +
        drift
      const ticks = (x - this.bx - direction * 6) / vx
      if (
        ticks > 0 &&
        ticks <= TOSS_TICKS &&
        Math.abs(this.by - 4 - this.speed * (ticks + 1) - y) < 4
      ) {
        const button = side === 'left' ? 'a' : 'b'
        held[button] = true
        frame.pressed[button] = true
      }
    }
    for (const h of this.houses) {
      if (!h.subscriber || h.delivered || flying) continue
      aim(h.side, mailboxX(h.side), h.y + 22)
    }
    for (const t of this.targets) {
      if (t.hit || flying || (t.airborne && this.jump === 0)) continue
      aim(t.x < W / 2 ? 'left' : 'right', t.x, t.y)
    }
    // Lane choice: the centre by default, a bundle when running low.
    let wantX = W / 2
    const bundle = this.bundles.find(
      (b) => !b.gone && b.y < this.by && this.by - b.y < 120,
    )
    if (bundle && this.carry < 4) wantX = bundle.x
    // Dodge anything in the way over the next stretch.
    for (const hz of this.hazards) {
      if (hz.gone) continue
      const ahead = this.by - hz.y
      if (ahead < -10 || ahead > 70) continue
      if (hz.kind === 'sprinkler') {
        if (Math.floor((this.tick + hz.y) / 90) % 2 === 0 || ahead < 40)
          wantX = Math.max(wantX, SIDEWALK + 26)
        continue
      }
      const futureX = hz.x + hz.vx * (ahead / this.speed)
      if (Math.abs(futureX - wantX) < hz.w / 2 + 12)
        wantX =
          futureX > (MIN_X + MAX_X) / 2
            ? futureX - hz.w / 2 - 16
            : futureX + hz.w / 2 + 16
    }
    const ramp = this.ramps.find(
      (r) => !r.used && r.y <= this.by && this.by - r.y < 85,
    )
    if (ramp) {
      wantX = ramp.x
      held.up = true
    }
    wantX = Math.max(MIN_X, Math.min(MAX_X, wantX))
    if (wantX < this.bx - 2) held.left = true
    if (wantX > this.bx + 2) held.right = true
    return frame
  }

  /** Finale pilot uses only legal held/pressed controls. Plan around hazards in the long gaps and
   * solve each mailbox's ballistic intercept using the next tick's actual speed. */
  private grandPilotClearance(
    target: number,
    brake: boolean,
    hazards: readonly Hazard[],
  ): number {
    const forecast = hazards.map((h) => ({ ...h }))
    const ramps = this.ramps
      .filter((r) => !r.used && Math.abs(r.y - this.by) < 230)
      .map((r) => ({ ...r }))
    let x = this.bx
    let y = this.by
    let speed = this.speed
    let inertia = this.iceSteer
    let ice = this.iceTicks
    let jump = this.jump
    let clearance = 8
    for (let i = 1; i <= 100; i++) {
      const steer = x > target + 1.6 ? -1 : x < target - 1.6 ? 1 : 0
      if (ice > 0) {
        ice--
        inertia = inertia * 0.92 + steer * 0.12
      } else inertia = steer
      const index = this.street.findIndex((s) => -y < s.end)
      const narrow = index < 0 || index >= 48 ? 5 : 0
      x = Math.max(
        MIN_X + narrow,
        Math.min(MAX_X - narrow, x + inertia * STEER),
      )
      speed = slopeSpeed(
        brake
          ? Math.max(MIN_SPEED, speed - 0.05)
          : Math.min(MAX_SPEED, speed + 0.04),
        streetGradeAt(this.street, y),
        MIN_SPEED,
        MAX_SPEED,
      )
      const previousY = y
      y -= speed
      if (jump > 0) jump--
      for (const r of ramps) {
        if (
          !r.used &&
          speed >= 1.35 &&
          Math.abs(r.x - x) <= 10 &&
          previousY >= r.y &&
          y <= r.y
        ) {
          r.used = true
          jump = this.jumpLength
        }
      }
      const tick = this.tick + i
      for (const h of forecast) {
        if (h.gone) continue
        this.moveHazard(h, tick, x, y)
        if (h.gone || this.safe > i || jump > 0) continue
        const dx = Math.abs(h.x - x)
        const dy = Math.abs(h.y - y)
        if (h.kind === 'ice') {
          if (dx < 17 && dy < 15) ice = 45
          continue
        }
        if (
          h.kind === 'gust' ||
          h.kind === 'leaves' ||
          h.kind === 'bubbles' ||
          h.kind === 'pigeons'
        )
          continue
        if (
          (h.kind === 'apple' || h.kind === 'snowball') &&
          (tick + Math.floor(Math.abs(h.y))) % 180 < 75
        )
          continue
        if (h.kind === 'trolley' && dx < 12 && dy < 14) {
          h.y -= 45
          h.vy = -speed
          continue
        }
        if (h.kind === 'puddle') {
          if (dx < h.w / 2 + 5 && dy < h.h / 2 + 7) {
            if (!this.depot.cape) x = Math.min(MAX_X, x + 16)
            h.gone = true
          }
          continue
        }
        const margin =
          h.kind === 'sprinkler'
            ? Math.floor((tick + h.y) / 90) % 2 === 0
              ? Math.max(x - SIDEWALK - 18, dy - 10)
              : 8
            : Math.max(dx - h.w / 2 - 5, dy - h.h / 2 - 7)
        if (margin < 0) return -1000 + i
        clearance = Math.min(clearance, margin)
      }
    }
    return clearance
  }

  private grandPilot(frame: InputFrame): InputFrame {
    const held = frame.held
    const next = this.houses.find((h) => !h.delivered && this.by >= h.y + 4)
    const ahead = next ? this.by - (next.y + 22) : Infinity
    const hazards = this.hazards.filter(
      (h) => !h.gone && h.y <= this.by + 35 && this.by - h.y < 230,
    )
    const refill = this.bundles.find(
      (b) => !b.gone && this.by - b.y >= -10 && this.by - b.y < 105,
    )
    const narrow = this.district === 3 ? 5 : 0
    const low = MIN_X + narrow
    const high = MAX_X - narrow
    let want = W / 2
    if (refill && this.carry < 5) want = refill.x
    else if (next && ahead < 95) want = next.side === 'left' ? 113 : 143
    want = Math.max(low, Math.min(high, want))
    let brake = ahead < 105 || !!refill
    if (hazards.length) {
      const preferred = want
      const preferredBrake = brake
      let best = -Infinity
      for (const lane of [
        preferred,
        this.bx,
        low + 2,
        106,
        128,
        150,
        high - 2,
      ]) {
        const x = Math.max(low, Math.min(high, lane))
        for (const slow of [preferredBrake, !preferredBrake]) {
          const risk = this.grandPilotClearance(x, slow, hazards)
          const score =
            risk * 100 -
            Math.abs(x - preferred) -
            Math.abs(x - this.bx) * 0.15 -
            (slow === preferredBrake ? 0 : 8)
          if (score > best) {
            best = score
            want = x
            brake = slow
          }
        }
      }
    }
    held.left = this.bx > want + 1.6
    held.right = this.bx < want - 1.6
    held.down = brake
    held.up = !brake
    if (!next || this.carry <= 0 || this.packets.length > 0) return frame
    const steer = (held.right ? 1 : 0) - (held.left ? 1 : 0)
    const inertia =
      this.iceTicks > 0 ? this.iceSteer * 0.92 + steer * 0.12 : steer
    const bx = Math.max(
      MIN_X + narrow,
      Math.min(MAX_X - narrow, this.bx + inertia * STEER),
    )
    const speed = slopeSpeed(
      held.up
        ? Math.min(MAX_SPEED, this.speed + 0.04)
        : Math.max(MIN_SPEED, this.speed - 0.05),
      streetGradeAt(this.street, this.by),
      MIN_SPEED,
      MAX_SPEED,
    )
    const direction = next.side === 'left' ? -1 : 1
    const drift = this.hazards.some(
      (h) => h.kind === 'gust' && Math.abs(h.y - this.by) < 110,
    )
      ? Math.sin(this.tick / 90) * 0.6
      : 0
    const vx = direction * tossSpeed(speed) * (this.jump > 1 ? 1.35 : 1) + drift
    const flight = (mailboxX(next.side) - bx - direction * 6) / vx
    if (
      flight > 0 &&
      flight <= TOSS_TICKS &&
      Math.abs(this.by - 4 - speed * (flight + 1) - (next.y + 22)) < 3.2
    )
      frame.pressed[next.side === 'left' ? 'a' : 'b'] = true
    return frame
  }

  // --- render -------------------------------------------------------------------

  render(g: CanvasRenderingContext2D) {
    if (this.modeMenu || this.courseSelect || this.courseResult) {
      this.renderModeMenu(g)
      return
    }
    const cam = Math.round(this.camera)
    this.renderStreet(g, cam)
    for (const landmark of this.landmarks) this.renderLandmark(g, landmark, cam)
    this.renderPark(g, cam)
    for (const b of this.blooms) this.renderBloom(g, b, cam)
    for (const h of this.houses) this.renderYard(g, h.y - cam, h.side)
    for (const h of this.houses) this.renderHouse(g, h.y - cam, h)
    for (const t of this.targets) this.renderTarget(g, t, cam)
    for (const b of this.bundles) {
      if (b.gone) continue
      const sy = b.y - cam
      if (sy < -10 || sy > H + 10) continue
      const bob = Math.round(Math.sin(this.tick / 9 + b.x) * 1.5)
      dropShadow(g, b.x + 1, sy + 6, 6, 1.5, 0.35)
      glow(
        g,
        b.x,
        sy + bob,
        12,
        RAMPS.gold[3],
        0.3 + 0.12 * Math.sin(this.tick / 7),
      )
      paintedOn(g, PAINTED.bundle, b.x, sy + 7 + bob, 18, () =>
        drawSprite(g, BUNDLE_SPRITE, b.x, sy - 1 + bob),
      )
    }
    for (const hz of this.hazards)
      if (hz.kind === 'sprinkler') this.renderHazard(g, hz, cam)
    for (const hz of this.hazards)
      if (hz.kind !== 'sprinkler') this.renderHazard(g, hz, cam)
    if (this.sunday) this.sunday.render(g, cam, this.by)
    for (const p of this.packets) this.renderPacket(g, p, cam)
    if (this.crash > 0) this.renderCrash(g)
    else if (this.safe === 0 || Math.floor(this.safe / 4) % 2) this.renderBot(g)
    if (
      this.coop &&
      (this.partnerSafe === 0 || Math.floor(this.partnerSafe / 4) % 2)
    ) {
      const lift =
        this.partnerJump > 0
          ? Math.sin((this.partnerJump / this.jumpLength) * Math.PI) * 20
          : 0
      dropShadow(g, this.partnerX, BOT_Y + 10, 6, 2)
      drawSprite(
        g,
        BOT_FRAMES[Math.floor(this.tick / 6) % 2]!,
        this.partnerX,
        BOT_Y - lift,
      )
      g.fillStyle = RAMPS.sky[3]
      g.fillRect(this.partnerX - 4, BOT_Y - lift - 5, 8, 3)
      drawText(g, '2', this.partnerX, BOT_Y - lift - 21, {
        align: 'center',
        outline: INK,
        color: RAMPS.sky[4],
      })
      drawText(g, '1', this.bx, BOT_Y - 21, {
        align: 'center',
        outline: INK,
        color: RAMPS.gold[4],
      })
    }
    for (const p of this.particles) {
      g.globalAlpha = Math.max(0, Math.min(1, p.life / 30))
      g.fillStyle = INK
      g.fillRect(Math.round(p.x) - 1, Math.round(p.y) - 1, 3, 3)
      g.fillStyle = p.color
      g.fillRect(Math.round(p.x) - 1, Math.round(p.y) - 1, 2, 2)
      g.fillStyle = '#ffffff'
      g.fillRect(Math.round(p.x) - 1, Math.round(p.y) - 1, 1, 1)
    }
    g.globalAlpha = 1
    this.fx.render(g)
    for (const f of this.floaters)
      drawText(g, f.text, f.x, f.y, {
        align: 'center',
        color: RAMPS.gold[3],
        outline: INK,
      })
    this.renderWeather(g)
    vignette(g, W, H, 0.28)
    this.renderHud(g)
    if (this.dayEnd > 0 && this.gazette) this.renderGazette(g, this.gazette)
    if (this.depotOpen) this.renderDepot(g)
    if (this.offer) this.renderContinue(g)
    if (this.ending) this.renderEnding(g)
  }

  private renderModeMenu(g: CanvasRenderingContext2D) {
    bandedGradient(
      g,
      0,
      0,
      W,
      H,
      [RAMPS.night[1], RAMPS.leaf[1], RAMPS.earth[1]],
      12,
    )
    hudPanel(g, 10, 14, W - 20, H - 28, RAMPS.earth)
    drawText(
      g,
      this.courseResult
        ? 'COURSE REPORT'
        : this.courseSelect
          ? 'COURSE CHALLENGE'
          : 'PETAL POST',
      W / 2,
      28,
      { scale: 2, align: 'center', color: RAMPS.gold[4], outline: INK },
    )
    if (this.courseResult) {
      drawText(g, this.courseName, W / 2, 65, {
        align: 'center',
        color: RAMPS.cream[4],
      })
      drawText(
        g,
        this.courseResult.hits + '/' + this.courseResult.total + ' TARGETS',
        W / 2,
        96,
        { scale: 2, align: 'center', color: RAMPS.gold[4] },
      )
      drawText(
        g,
        this.courseResult.golden ? 'GOLDEN COURSE!' : 'TRY ANOTHER ROUND',
        W / 2,
        126,
        { align: 'center', color: RAMPS.cream[4] },
      )
      drawText(g, 'A RETRY   B COURSES', W / 2, 190, {
        align: 'center',
        color: RAMPS.gold[4],
      })
      return
    }
    const labels: Record<PetalMode, string> = {
      season: 'SEASON',
      double: 'DOUBLE ROUND',
      rush: 'RUSH HOUR',
      course: 'COURSE CHALLENGE',
    }
    const items = this.courseSelect
      ? COURSE_DAYS.map((d) => deliveryCourse(d).name)
      : this.modeChoices.map((m) => labels[m])
    items.forEach((label, i) => {
      const y = 55 + i * 31
      hudPanel(
        g,
        24,
        y,
        W - 48,
        27,
        i === (this.courseSelect ? this.courseCursor : this.modeCursor)
          ? RAMPS.leaf
          : RAMPS.night,
      )
      drawText(g, label, W / 2, y + 10, {
        align: 'center',
        color: RAMPS.cream[4],
        outline: INK,
      })
    })
    if (!this.courseSelect) {
      drawText(g, 'DIFFICULTY: ' + this.difficulty.toUpperCase(), W / 2, 166, {
        align: 'center',
        color: RAMPS.gold[4],
      })
      drawText(g, 'LEFT RIGHT TO CHANGE', W / 2, 180, {
        align: 'center',
        color: RAMPS.cream[4],
      })
    }
    drawText(
      g,
      this.courseSelect ? 'UP DOWN  A GO  B BACK' : 'UP DOWN  A START',
      W / 2,
      H - 26,
      { align: 'center', color: RAMPS.gold[4] },
    )
  }

  private renderEnding(g: CanvasRenderingContext2D) {
    const full = this.ending === 'true'
    bandedGradient(g, 0, 0, W, H, ['#17254b', '#f0ad83', '#ffebc1'], 12)
    shadedOrb(g, 202, 48, 20, RAMPS.gold)
    for (let ridge = 0; ridge < 3; ridge++) {
      g.fillStyle = RAMPS.leaf[ridge + 1]!
      g.beginPath()
      g.moveTo(0, H)
      for (let x = 0; x <= W; x += 8)
        g.lineTo(x, 125 + ridge * 28 + Math.sin(x / 31 + ridge * 2) * 18)
      g.lineTo(W, H)
      g.closePath()
      g.fill()
    }
    for (let i = 0; i < 64; i++) {
      const x = 10 + (i % 16) * 15
      const y = 132 + Math.floor(i / 16) * 20 + Math.sin(i * 5) * 4
      if (full || i % 3 !== 0)
        drawSprite(g, BLOOM_SPRITES[i % BLOOM_SPRITES.length]!, x, y)
    }
    hudPanel(g, 8, 14, W - 16, 82, RAMPS.leaf)
    drawText(g, full ? 'VALLEY IN BLOOM!' : 'GRAND DELIVERY!', W / 2, 27, {
      scale: 2,
      align: 'center',
      color: RAMPS.gold[4],
      outline: INK,
    })
    drawText(g, '64 HOMES - EVERY PARCEL DELIVERED', W / 2, 52, {
      align: 'center',
      color: RAMPS.cream[4],
    })
    drawText(
      g,
      full ? 'EVERY GARDEN BLOOMS' : 'THANK YOU, PETAL POST!',
      W / 2,
      66,
      { align: 'center', color: RAMPS.cream[4] },
    )
    drawText(g, 'SCORE ' + this.score, W / 2, 80, {
      align: 'center',
      color: RAMPS.gold[4],
    })
    hudPanel(g, 35, H - 24, W - 70, 18, RAMPS.night)
    drawText(g, 'A FINISH', W / 2, H - 18, {
      align: 'center',
      color: RAMPS.gold[4],
    })
  }

  private renderStreet(g: CanvasRenderingContext2D, cam: number) {
    // One cached strip of lawn, sidewalk and road, slid by the scroll.
    const off = (((-cam % PERIOD) + PERIOD) % PERIOD) - PERIOD
    g.save()
    g.translate(0, off)
    cachedLayer(g, 'petal-post-street', W, H + PERIOD, paintStreet)
    if (this.district >= 2) {
      g.fillStyle = this.district === 3 ? '#c8e6ef' : 'rgba(201,116,51,0.48)'
      g.fillRect(0, 0, SIDEWALK, H + PERIOD)
      g.fillRect(W - SIDEWALK, 0, SIDEWALK, H + PERIOD)
    }
    if (this.district === 1) {
      g.fillStyle = 'rgba(173,106,62,0.28)'
      g.fillRect(0, 0, SIDEWALK, H + PERIOD)
      g.fillRect(W - SIDEWALK, 0, SIDEWALK, H + PERIOD)
    }
    g.restore()
  }

  private renderLandmark(
    g: CanvasRenderingContext2D,
    landmark: StreetLandmark,
    cam: number,
  ) {
    const sy = this.landmarkY(landmark) - cam
    if (sy < -40 || sy > H + 40) return
    const left = landmark.side === 'left'
    const x = left ? 0 : W - SIDEWALK
    if (landmark.kind === 'crossing' || landmark.kind === 'side-road') {
      g.fillStyle = ASPHALT[2]
      g.fillRect(
        landmark.kind === 'crossing' ? 0 : x,
        sy - 12,
        landmark.kind === 'crossing' ? W : SIDEWALK,
        24,
      )
      g.fillStyle = CONCRETE[4]
      for (let xx = STREET_L + 3; xx < STREET_R - 3; xx += 8)
        g.fillRect(xx, sy - 7, 4, 14)
      drawText(
        g,
        landmark.kind === 'crossing' ? 'CROSSING' : 'SIDE ROAD',
        left ? 39 : W - 39,
        sy + 15,
        { align: 'center', outline: INK },
      )
      return
    }
    if (landmark.kind === 'park') {
      g.fillStyle = RAMPS.leaf[2]
      g.fillRect(x + 4, sy - 13, SIDEWALK - 8, 26)
      for (let i = 0; i < 3; i++)
        drawSprite(g, TREE_SPRITE, x + 14 + i * 24, sy - 4)
      g.fillStyle = RAMPS.earth[3]
      g.fillRect(x + 24, sy + 9, 28, 4)
      drawText(
        g,
        isMaple(this.level) ? 'MAPLE SQUARE' : 'PRIMROSE PARK',
        x + SIDEWALK / 2,
        sy + 16,
        {
          align: 'center',
          outline: INK,
        },
      )
      return
    }
    bevel(g, x + 5, sy - 18, SIDEWALK - 10, 31, RAMPS.cream)
    for (let i = 0; i < 7; i++) {
      g.fillStyle = i % 2 ? RAMPS.cream[4] : RAMPS.pink[2]
      g.fillRect(x + 5 + i * 10, sy - 17, 10, 8)
    }
    drawText(
      g,
      isMaple(this.level) ? 'MARKET STALL' : 'SEED SHOP',
      x + SIDEWALK / 2,
      sy - 4,
      {
        align: 'center',
        color: INK,
      },
    )
    drawText(g, 'REFILL', x + SIDEWALK / 2, sy + 5, {
      align: 'center',
      color: RAMPS.earth[0],
    })
  }

  private renderPark(g: CanvasRenderingContext2D, cam: number) {
    if (!this.ramps.length) return
    const top = Math.max(HUD_H, this.bonusEnd - cam)
    const bottom = Math.min(H, this.routeEnd - cam)
    if (bottom <= top && !isMaple(this.level)) return
    g.fillStyle = isMaple(this.level) ? ASPHALT[3] : RAMPS.leaf[2]
    if (bottom > top) {
      g.fillRect(0, top, SIDEWALK, bottom - top)
      g.fillRect(W - SIDEWALK, top, SIDEWALK, bottom - top)
    }
    const entrance = this.routeEnd - cam
    if (entrance > HUD_H && entrance < H) {
      g.fillStyle = RAMPS.cream[3]
      g.fillRect(0, entrance - 2, W, 4)
      drawText(g, this.courseName, W / 2, entrance - 17, {
        align: 'center',
        outline: INK,
      })
    }
    for (const ramp of this.ramps) {
      const y = ramp.y - cam
      if (y < HUD_H - 20 || y > H + 20) continue
      bevel(g, ramp.x - 12, y - 10, 24, 20, RAMPS.earth)
      for (let i = 0; i < 3; i++) {
        g.fillStyle = RAMPS.gold[3]
        g.fillRect(ramp.x - 8 + i * 3, y + 5 - i * 5, 16 - i * 6, 3)
      }
      if (!ramp.used)
        drawText(g, 'FAST!', ramp.x, y - 18, { align: 'center', outline: INK })
    }
  }

  private renderWeather(g: CanvasRenderingContext2D) {
    if (
      this.weather === 'snowy' ||
      this.weather === 'evening' ||
      (this.level === GRAND_DAY && this.district === 3)
    ) {
      if (
        this.weather === 'evening' ||
        (this.level === GRAND_DAY && this.district === 3)
      ) {
        g.fillStyle = 'rgba(15,23,62,0.3)'
        g.fillRect(0, HUD_H, W, H - HUD_H)
        for (const home of this.houses)
          if (home.subscriber)
            glow(
              g,
              mailboxX(home.side),
              home.y - this.camera + 22,
              13,
              RAMPS.gold[3],
              0.7,
            )
      }
      g.fillStyle = '#ecf8ff'
      for (let i = 0; i < 35; i++)
        g.fillRect(
          (i * 53 + this.tick / 4) % W,
          (i * 31 + this.tick / 2) % H,
          2,
          2,
        )
    } else if (this.weather === 'rainy') {
      g.strokeStyle = rgba(RAMPS.sky[4], 0.5)
      g.lineWidth = 1
      for (let i = 0; i < 26; i++) {
        const x = (i * 67 + this.tick * 2) % W
        const y = (i * 47 + this.tick * 5) % H
        g.beginPath()
        g.moveTo(x, y)
        g.lineTo(x - 3, y + 8)
        g.stroke()
      }
    } else if (this.weather === 'foggy') {
      g.fillStyle = rgba(RAMPS.steel[4], 0.12)
      g.fillRect(0, HUD_H + 1, W, H - HUD_H)
    } else if (this.weather === 'market') {
      for (let i = 0; i < 12; i++) {
        g.fillStyle = i % 3 === 0 ? RAMPS.pink[3] : RAMPS.gold[3]
        g.fillRect(i * 22, HUD_H + 2 + Math.abs(i - 6), 10, 4)
      }
    }
  }

  private renderGazette(g: CanvasRenderingContext2D, report: GazetteReport) {
    g.fillStyle = rgba(INK, 0.88)
    g.fillRect(0, HUD_H, W, H - HUD_H)
    hudPanel(g, 7, 29, 242, 197, RAMPS.cream)
    g.fillStyle = RAMPS.cream[4]
    g.fillRect(9, 31, 238, 193)
    drawText(g, 'THE VALLEY GAZETTE', W / 2, 38, {
      scale: 2,
      align: 'center',
      color: INK,
    })
    drawText(
      g,
      `${NEIGHBOURHOODS[neighbourhood(report.day)]}  ${report.weekday} ${((report.day - 1) % 7) + 1}/7`,
      W / 2,
      59,
      {
        align: 'center',
        color: RAMPS.earth[1],
      },
    )
    drawText(g, report.headline, W / 2, 73, {
      align: 'center',
      color: RAMPS.earth[0],
    })
    const columnWidth = Math.floor(224 / Math.ceil(report.homes.length / 2))
    for (let i = 0; i < report.homes.length; i++) {
      const home = report.homes[i]!
      const x = 16 + Math.floor(i / 2) * columnWidth
      const y = 100 + (i % 2) * 29
      g.fillStyle = home.subscriber ? RAMPS.leaf[3] : GREY[2]
      g.fillRect(x, y, columnWidth - 3, 23)
      g.fillStyle = home.delivered ? RAMPS.gold[3] : RAMPS.cream[3]
      g.fillRect(x + 2, y + 2, columnWidth - 7, 19)
      drawText(g, String(i + 1), x + 4, y + 4, { color: INK })
      for (let bloom = 0; bloom < home.bloom; bloom++) {
        drawSprite(
          g,
          BLOOM_SPRITES[bloom % BLOOM_SPRITES.length]!,
          x + 6 + bloom * 6,
          y + 17,
        )
      }
    }
    drawText(
      g,
      `DELIVERED ${report.delivered}  HOMES ${report.subscribers}`,
      W / 2,
      166,
      { align: 'center', color: INK },
    )
    drawText(
      g,
      `REQUESTS ${report.requestsMet}  TIPS ${report.tips}`,
      W / 2,
      178,
      { align: 'center', color: RAMPS.earth[0] },
    )
    drawText(
      g,
      `JOINED ${report.signups}  LEFT ${report.cancellations}`,
      W / 2,
      190,
      { align: 'center', color: RAMPS.earth[0] },
    )
    if (report.course)
      drawText(
        g,
        report.course.golden
          ? 'GOLDEN COURSE STAMP!'
          : `${this.courseName} ${report.course.hits}/${report.course.total}`,
        W / 2,
        200,
        { align: 'center', color: RAMPS.earth[0] },
      )
    drawText(
      g,
      this.interactiveDepot ? 'A / START: DEPOT' : 'A / START: NEXT DAY',
      W / 2,
      211,
      {
        align: 'center',
        color: INK,
      },
    )
  }

  private renderContinue(g: CanvasRenderingContext2D) {
    g.fillStyle = rgba(INK, 0.88)
    g.fillRect(0, 0, W, H)
    hudPanel(g, 14, 62, W - 28, 116, RAMPS.leaf)
    drawText(g, 'WELCOME BACK!', W / 2, 75, {
      scale: 2,
      align: 'center',
      color: RAMPS.gold[4],
    })
    drawText(g, `DELIVERY DAY ${this.offer!.day}`, W / 2, 106, {
      align: 'center',
      color: RAMPS.cream[4],
    })
    drawText(g, 'A CONTINUE   B NEW ROUND', W / 2, 142, {
      align: 'center',
      color: RAMPS.gold[3],
    })
  }

  private renderDepot(g: CanvasRenderingContext2D) {
    g.fillStyle = rgba(INK, 0.92)
    g.fillRect(0, 0, W, H)
    hudPanel(g, 9, 14, W - 18, H - 28, RAMPS.earth)
    drawText(g, this.stampBook ? 'STAMP BOOK' : 'THE DEPOT', W / 2, 24, {
      scale: 2,
      align: 'center',
      color: RAMPS.gold[4],
      outline: INK,
    })
    if (this.stampBook) {
      const first = this.stampWeek * 7 + 1
      drawText(g, NEIGHBOURHOODS[this.stampWeek]!, W / 2, 42, {
        align: 'center',
        color: RAMPS.gold[4],
      })
      const badges = [PERFECT_ROUND, ALL_REQUESTS, NO_TUMBLES, GOLDEN_COURSE]
      drawText(g, 'DAY    ROUND   REQ   SAFE  GOLD', 22, 53, {
        color: RAMPS.cream[4],
      })
      for (let i = 0; i < 7; i++) {
        const day = first + i
        const y = 71 + 18 * i
        drawText(g, String(day), 24, y, { color: RAMPS.cream[4] })
        for (let j = 0; j < badges.length; j++) {
          const earned = (this.stamps[String(day)] ?? 0) & badges[j]!
          bevel(
            g,
            81 + j * 42,
            y - 2,
            10,
            10,
            earned ? RAMPS.gold : RAMPS.steel,
          )
        }
      }
      drawText(g, 'LEFT RIGHT WEEK  B BACK', W / 2, H - 26, {
        align: 'center',
        color: RAMPS.gold[4],
      })
      return
    }
    drawText(g, `TIPS ${this.wallet}`, W / 2, 48, {
      align: 'center',
      color: RAMPS.gold[3],
    })
    for (let i = 0; i <= DEPOT_ITEMS.length; i++) {
      const item = DEPOT_ITEMS[i]
      const y = 62 + i * 19
      hudPanel(
        g,
        19,
        y,
        W - 38,
        17,
        this.depotCursor === i ? RAMPS.leaf : RAMPS.night,
      )
      const price = item ? depotPrice(this.depot, item) : null
      const label =
        item === 'satchel'
          ? `SATCHEL ${this.capacity === 10 ? 12 : 15}`
          : item
            ? DEPOT_NAMES[item]
            : 'NEXT DELIVERY'
      drawText(g, label, 25, y + 5, { color: RAMPS.cream[4] })
      if (item)
        drawText(g, price === null ? 'FITTED' : String(price), W - 25, y + 5, {
          align: 'right',
          color:
            price !== null && price > this.wallet
              ? RAMPS.steel[3]
              : RAMPS.gold[4],
        })
    }
    drawText(g, this.depotNote || 'A BUY  B STAMPS', W / 2, H - 25, {
      align: 'center',
      color: RAMPS.gold[4],
    })
  }

  private renderBloom(
    g: CanvasRenderingContext2D,
    b: { x: number; y: number; born: number },
    cam: number,
  ) {
    const sy = b.y - cam
    if (sy < -10 || sy > H + 10) return
    const age = this.tick - b.born
    const sprite =
      age < 10
        ? SPROUT_SPRITE
        : BLOOM_SPRITES[Math.abs(Math.round(b.x + b.y)) % BLOOM_SPRITES.length]!
    dropShadow(g, b.x + 1, sy + 1, 3, 1, 0.3)
    drawSprite(g, sprite, b.x, sy + 1, { anchor: 'feet' })
  }

  private renderYard(
    g: CanvasRenderingContext2D,
    sy: number,
    side: StreetSide,
  ) {
    // A shade tree and a bush in the yard below each house.
    if (sy < -75 || sy > H) return
    dropShadow(g, yardX(side, 26), sy + 60, 11, 4, 0.3)
    drawSprite(g, TREE_SPRITE, yardX(side, 22), sy + 52)
    dropShadow(g, yardX(side, 80), sy + 48, 6, 2, 0.3)
    drawSprite(g, BUSH_SPRITE, yardX(side, 78), sy + 44)
  }

  private renderHouse(g: CanvasRenderingContext2D, sy: number, h: House) {
    if (sy < -40 || sy > H + 55) return
    const sub = h.subscriber
    const look = HOUSE_LOOKS[h.color] ?? {
      wall: RAMPS.pink,
      roof: RAMPS.purple,
    }
    const district =
      this.level === GRAND_DAY
        ? Math.max(0, Math.min(3, Math.floor(this.houses.indexOf(h) / 16)))
        : this.district
    const wall = sub ? (district === 3 ? RAMPS.cream : look.wall) : GREY
    const roof = sub
      ? district === 3
        ? RAMPS.sky
        : district === 2
          ? RAMPS.rust
          : look.roof
      : RAMPS.steel
    const key = sub
      ? `petal-post-house-${district}-${h.color}-${h.delivered ? 'done' : 'due'}`
      : 'petal-post-house-grey'
    g.save()
    g.translate(h.side === 'left' ? 0 : W, sy - HOUSE_TOP)
    g.scale(h.side === 'left' ? YARD_SCALE : -YARD_SCALE, 1)
    cachedLayer(g, key, HOUSE_ART_WIDTH, HOUSE_LAYER_H, (k) =>
      paintHouse(k, wall, roof, sub, h.delivered),
    )
    g.restore()
    if (sub && h.request && !h.delivered) {
      drawText(
        g,
        h.request === 'mailbox' ? 'MAIL' : 'PORCH',
        yardX(h.side, 55),
        sy - 38,
        {
          align: 'center',
          color: RAMPS.gold[4],
          outline: INK,
        },
      )
    }
    if (sub && h.bloom > 0) {
      for (let i = 0; i < h.bloom * 3; i++) {
        const x = yardX(h.side, 12 + i * 8)
        drawSprite(g, BLOOM_SPRITES[i % BLOOM_SPRITES.length]!, x, sy + 12, {
          anchor: 'feet',
        })
      }
    }
    if (sub) {
      // Warm light spilling from the windows and the porch lamp.
      const pulse = 0.18 + 0.05 * Math.sin(this.tick / 20 + h.y)
      glow(g, yardX(h.side, 18), sy - 17, 12, RAMPS.gold[3], pulse)
      glow(g, yardX(h.side, 34), sy - 17, 12, RAMPS.gold[3], pulse)
      glow(g, yardX(h.side, 42), sy - 8, 7, RAMPS.gold[4], 0.35)
    }
    // The mailbox by the sidewalk: flag up once delivered; a beacon while it waits.
    const mx = mailboxX(h.side)
    const my = sy + 22
    if (sub && !h.delivered)
      glow(
        g,
        mx - 1,
        my - 2,
        11,
        RAMPS.gold[4],
        0.3 + 0.18 * Math.sin(this.tick / 6),
      )
    dropShadow(g, mx + 1, my + 8, 4, 1.2, 0.35)
    const mailbox = () =>
      drawSprite(
        g,
        !sub ? MAILBOX_GREY : h.delivered ? MAILBOX_DELIVERED : MAILBOX_WAITING,
        mx,
        my + 9,
        { anchor: 'feet' },
      )
    // Only subscribers get the painted mailbox; a grey box marks a house to skip.
    if (sub) paintedOn(g, PAINTED.mailbox, mx, my + 10, 22, mailbox)
    else mailbox()
  }

  private renderTarget(g: CanvasRenderingContext2D, t: Target, cam: number) {
    const sy = t.y - cam
    if (sy < -12 || sy > H + 12) return
    dropShadow(g, t.x + 2, sy + 7, 7, 2, 0.35)
    if (!t.hit && this.targetOpen(t))
      glow(g, t.x, sy, 13, t.airborne ? RAMPS.gold[3] : RAMPS.ember[3], 0.3)
    drawSprite(g, t.hit ? TARGET_HIT_SPRITE : TARGET_SPRITE, t.x, sy, {
      alpha: t.hit || this.targetOpen(t) ? 1 : 0.5,
    })
    if (t.airborne && !t.hit)
      drawText(g, 'AIR', t.x, sy - 14, { align: 'center', outline: INK })
  }

  private renderHazard(g: CanvasRenderingContext2D, hz: Hazard, cam: number) {
    const sy = hz.y - cam
    if (sy < -40 || sy > H + 40) return
    const frame = Math.floor(this.tick / 6) % 2
    if (hz.kind === 'pumpkin') {
      shadedOrb(g, hz.x, sy, 8, RAMPS.ember)
      g.fillStyle = RAMPS.leaf[2]
      g.fillRect(hz.x - 1, sy - 10, 3, 4)
    } else if (hz.kind === 'goat') {
      bevel(g, hz.x - 8, sy - 6, 16, 11, RAMPS.cream)
      shadedOrb(g, hz.x - 8, sy - 8, 5, RAMPS.steel)
      g.fillStyle = RAMPS.earth[2]
      g.fillRect(hz.x - 12, sy - 15, 2, 7)
      g.fillRect(hz.x - 5, sy - 15, 2, 7)
    } else if (hz.kind === 'gust') {
      g.fillStyle = RAMPS.steel[2]
      g.fillRect(hz.x, sy - 17, 2, 28)
      bevel(g, hz.x - 13, sy - 17, 14, 6, RAMPS.rust)
      drawText(g, 'WIND', hz.x, sy + 13, { align: 'center', outline: INK })
    } else if (hz.kind === 'leaves') {
      for (let i = 0; i < 8; i++)
        shadedOrb(
          g,
          hz.x + (i % 4) * 5 - 8,
          sy + Math.floor(i / 4) * 5,
          3,
          i % 2 ? RAMPS.gold : RAMPS.rust,
        )
    } else if (hz.kind === 'apple' || hz.kind === 'snowball') {
      dropShadow(g, hz.x, sy + 5, 7, 2)
      const phase = (this.tick + Math.floor(Math.abs(hz.y))) % 180
      shadedOrb(
        g,
        hz.x,
        sy - (phase < 75 ? 14 : 0),
        5,
        hz.kind === 'apple' ? RAMPS.rust : RAMPS.cream,
      )
    } else if (hz.kind === 'sled') {
      bevel(g, hz.x - 10, sy - 5, 20, 10, RAMPS.rust)
      shadedOrb(g, hz.x + 2, sy - 8, 5, RAMPS.sky)
    } else if (hz.kind === 'snowman') {
      shadedOrb(g, hz.x, sy + 4, 8, RAMPS.cream)
      shadedOrb(g, hz.x, sy - 5, 6, RAMPS.cream)
      bevel(g, hz.x - 6, sy - 14, 12, 5, RAMPS.night)
    } else if (hz.kind === 'ice') {
      bevel(g, hz.x - 13, sy - 7, 26, 14, RAMPS.sky)
      g.fillStyle = '#e4f9ff'
      g.fillRect(hz.x - 10, sy - 4, 12, 1)
    } else if (hz.kind === 'carols') {
      for (let i = 0; i < 3; i++) {
        const x = hz.x + i * 6 - 6
        bevel(g, x - 3, sy, 6, 8, i % 2 ? RAMPS.rust : RAMPS.leaf)
        shadedOrb(g, x, sy - 3, 3, RAMPS.cream)
      }
    } else if (hz.kind === 'crossing' || hz.kind === 'van') {
      const phase = (this.tick + Math.floor(Math.abs(hz.y))) % 180
      const on =
        hz.kind === 'crossing'
          ? phase >= 60 && phase < 145
          : phase >= 70 && phase < 115
      bevel(
        g,
        hz.x - 13,
        sy - 7,
        26,
        14,
        hz.kind === 'van' ? RAMPS.cream : RAMPS.rust,
      )
      bevel(g, hz.x - 7, sy - 5, 11, 10, RAMPS.sky)
      if (hz.kind === 'crossing') {
        bevel(g, STREET_L - 12, sy - 18, 8, 16, RAMPS.steel)
        g.fillStyle = on
          ? RAMPS.ember[4]
          : phase >= 45 && phase < 60
            ? RAMPS.gold[4]
            : RAMPS.leaf[4]
        g.fillRect(STREET_L - 10, sy - 15, 4, 8)
      } else if (phase % 12 < 6) glow(g, hz.x + 12, sy, 8, RAMPS.gold[4], 0.8)
    } else if (hz.kind === 'pigeons') {
      for (let j = 0; j < 4; j++) {
        const x = hz.x + j * 6 - 9,
          y = sy + Math.sin((this.tick + j * 5) / 5) * 5
        bevel(g, x - 3, y - 2, 6, 4, RAMPS.steel)
        g.fillStyle = RAMPS.cream[4]
        g.fillRect(x - 4, y - 3, 3, 2)
      }
    } else if (hz.kind === 'bubbles') {
      for (let j = 0; j < 4; j++) {
        g.strokeStyle = RAMPS.sky[4]
        g.beginPath()
        g.arc(
          hz.x + j * 6 - 9,
          sy + Math.sin((this.tick + j * 4) / 7) * 5,
          3 + (j % 2),
          0,
          Math.PI * 2,
        )
        g.stroke()
      }
    } else if (hz.kind === 'roadworks') {
      bevel(g, hz.x - 22, sy - 6, 44, 12, RAMPS.earth)
      bevel(g, hz.x - 9, sy - 8, 18, 16, RAMPS.gold)
    } else if (hz.kind === 'trolley') {
      bevel(g, hz.x - 7, sy - 6, 14, 12, RAMPS.steel)
      g.fillStyle = INK
      g.fillRect(hz.x - 6, sy + 6, 4, 3)
      g.fillRect(hz.x + 3, sy + 6, 4, 3)
    } else if (hz.kind === 'cat') {
      dropShadow(g, hz.x, sy + 7, 7, 1.5)
      paintedOn(
        g,
        PAINTED.cat,
        hz.x,
        sy + 8,
        22,
        () =>
          drawSprite(g, CAT_FRAMES[frame]!, hz.x, sy - 1, { flipX: hz.vx < 0 }),
        hz.vx < 0,
      )
    } else if (hz.kind === 'bin') {
      dropShadow(g, hz.x + 1, sy + 7, 6, 1.5)
      paintedOn(g, PAINTED.bin, hz.x, sy + 8, 22, () =>
        drawSprite(g, BIN_FRAMES[frame]!, hz.x, sy),
      )
    } else if (hz.kind === 'puppy') {
      dropShadow(g, hz.x, sy + 5, 7, 2)
      paintedOn(
        g,
        PAINTED.puppy,
        hz.x,
        sy + 6 - frame * 2,
        22,
        () => drawPuppy(g, hz.x, sy, frame, this.tick),
        Math.floor(this.tick / 40) % 2 === 1,
      )
    } else if (hz.kind === 'kite') {
      g.strokeStyle = RAMPS.cream[3]
      g.lineWidth = 1
      g.beginPath()
      g.moveTo(SIDEWALK - 3, sy + 10)
      g.lineTo(hz.x, sy - 13)
      g.stroke()
      g.fillStyle = RAMPS.gold[3]
      g.fillRect(hz.x - 5, sy - 18, 10, 9)
      g.fillStyle = RAMPS.pink[3]
      g.fillRect(hz.x - 2, sy - 21, 4, 15)
    } else if (hz.kind === 'puddle') {
      g.fillStyle = rgba(RAMPS.water[2], 0.8)
      g.beginPath()
      g.ellipse(hz.x, sy, 12, 6, 0, 0, Math.PI * 2)
      g.fill()
      g.strokeStyle = RAMPS.water[4]
      g.stroke()
      g.fillStyle = RAMPS.cream[4]
      g.fillRect(hz.x - 4, sy - 1, 5, 1)
    } else if (hz.kind === 'car') {
      g.fillStyle = rgba(INK, 0.35)
      g.fillRect(Math.round(hz.x) - 6, Math.round(sy) - 13, 18, 32)
      const sprite =
        CAR_SPRITES[Math.abs(Math.floor(hz.y)) % CAR_SPRITES.length]!
      paintedOn(g, PAINTED.car, hz.x + 3, sy + 19, 38, () =>
        drawSprite(g, sprite, hz.x, sy),
      )
    } else {
      const phase = (((this.tick + hz.y) % 180) + 180) % 180
      const on = Math.floor((this.tick + hz.y) / 90) % 2 === 0
      dropShadow(g, hz.x, sy + 2, 3, 1, 0.3)
      drawSprite(g, SPRINKLER_SPRITE, hz.x, sy, {
        anchor: 'feet',
      })
      if (on) {
        // A sweeping fan of spray out over the sidewalk.
        const sweep = Math.sin(this.tick / 8) * 6
        const tipX = SIDEWALK + 20
        g.fillStyle = rgba(RAMPS.water[3], 0.28)
        g.beginPath()
        g.moveTo(hz.x, sy)
        g.lineTo(tipX, sy - 8 + sweep)
        g.lineTo(tipX, sy + 8 + sweep)
        g.closePath()
        g.fill()
        for (let ray = 0; ray < 5; ray++) {
          const endY = sy - 8 + sweep + ray * 4
          for (let d = 0; d < 4; d++) {
            const t = (this.tick * 0.05 + d / 4 + ray * 0.13) % 1
            const px = Math.round(hz.x + (tipX - hz.x) * t)
            const py = Math.round(
              sy + (endY - sy) * t - Math.sin(t * Math.PI) * 4,
            )
            g.fillStyle = RAMPS.water[2]
            g.fillRect(px, py + 1, 2, 1)
            g.fillStyle = RAMPS.water[4]
            g.fillRect(px, py, 2, 1)
          }
        }
        glow(g, tipX - 2, sy + sweep, 10, RAMPS.water[3], 0.3)
      } else if (phase > 160) {
        // Sputtering: about to come on.
        g.fillStyle = RAMPS.water[4]
        g.fillRect(
          Math.round(hz.x) + (frame ? 1 : -2),
          Math.round(sy) - 6,
          1,
          2,
        )
      }
    }
  }

  private renderPacket(g: CanvasRenderingContext2D, p: Packet, cam: number) {
    const sy = p.y - cam
    const lift = Math.sin((p.t / TOSS_TICKS) * Math.PI) * (p.heavy ? 6 : 10)
    dropShadow(g, p.x, sy + 1, 3 - lift * 0.12, 1, 0.3)
    // A trail of petals behind the toss.
    g.fillStyle = RAMPS.pink[3]
    for (let i = 1; i <= 2; i++) {
      g.globalAlpha = 0.6 / i
      g.fillRect(
        Math.round(p.x - Math.sign(p.vx) * i * 4),
        Math.round(sy - lift + i),
        2,
        1,
      )
    }
    g.globalAlpha = 1
    glow(g, p.x, sy - lift, 8, RAMPS.pink[3], 0.5)
    drawSprite(g, PACKET_FRAMES[Math.floor(p.t / 5) % 2]!, p.x, sy - lift)
  }

  private renderBot(g: CanvasRenderingContext2D) {
    const x = Math.round(this.bx)
    const y = BOT_Y
    const frame = Math.floor(this.tick / 6) % 2
    // Dust kicked up behind the back wheel, and speed lines when racing.
    for (let i = 0; i < 3; i++) {
      const age = (this.tick + i * 6) % 18
      g.globalAlpha = 0.45 * (1 - age / 18)
      g.fillStyle = CONCRETE[4]
      const side = ((i % 2) * 2 - 1) * Math.floor(age / 4)
      g.fillRect(x + side - 1, y + 11 + Math.floor(age / 2), 2, 1)
      g.fillRect(x + side, y + 10 + Math.floor(age / 2), 1, 3)
    }
    g.globalAlpha = 1
    if (this.speed > 1.7) {
      g.fillStyle = rgba('#ffffff', 0.55)
      for (let i = 0; i < 3; i++) {
        const ly = y - 4 + ((this.tick * 3 + i * 7) % 20)
        g.fillRect(x - 11 - i, ly, 1, 5)
        g.fillRect(x + 11 + i, ly + 3, 1, 5)
      }
    }
    dropShadow(g, x + 1, y + 10, 6, 2)
    const lift =
      this.jump > 0
        ? Math.sin((this.jump / this.jumpLength) * Math.PI) *
          (this.depot.wheels ? 28 : 20)
        : 0
    paintedOn(g, PAINTED.bot, x, y + 11 - lift + (frame ? 0 : -1), 28, () =>
      drawSprite(g, BOT_FRAMES[frame]!, x, y - lift + (frame ? 0 : -1)),
    )
    if (this.depot.paint) {
      g.fillStyle = this.depot.paint === 1 ? RAMPS.pink[3] : RAMPS.sky[3]
      g.fillRect(x - 4, Math.round(y - lift) - 5, 8, 3)
    }
  }

  private renderCrash(g: CanvasRenderingContext2D) {
    // Tipped over (a flip, never a rotation), seeing stars.
    const x = Math.round(this.bx)
    dropShadow(g, x + 1, BOT_Y + 9, 8, 2)
    drawSprite(g, BOT_FRAMES[0], x, BOT_Y, { flipY: true })
    for (let i = 0; i < 3; i++) {
      const a = this.tick / 8 + (i * Math.PI * 2) / 3
      const sx = Math.round(x + Math.cos(a) * 10)
      const sy = Math.round(BOT_Y - 12 + Math.sin(a) * 3)
      g.fillStyle = RAMPS.gold[3]
      g.fillRect(sx - 1, sy, 3, 1)
      g.fillRect(sx, sy - 1, 1, 3)
      g.fillStyle = '#ffffff'
      g.fillRect(sx, sy, 1, 1)
    }
  }

  private renderHud(g: CanvasRenderingContext2D) {
    bandedGradient(g, 0, 0, W, HUD_H, [RAMPS.night[2], RAMPS.night[0]], 2)
    g.fillStyle = INK
    g.fillRect(0, HUD_H, W, 1)
    hudPanel(g, 2, 2, 80, 20)
    drawText(g, String(this.score).padStart(6, '0'), 7, 5, {
      scale: 2,
      color: RAMPS.gold[3],
      shadow: INK,
    })
    // Homes on the route and the packets left in the satchel.
    hudPanel(g, 86, 2, 66, 20)
    const subs = this.houses.filter((h) => h.subscriber).length
    const routeStatus =
      this.mode === 'rush'
        ? 'RUSH ' + this.rushLap
        : this.level === GRAND_DAY
          ? 'POST ' + this.houses.filter((h) => h.delivered).length + '/64'
          : this.inBonus
            ? `HITS ${this.targets.filter((t) => t.hit).length}/${this.targets.length}`
            : `HOMES ${subs}`
    drawText(g, routeStatus, 90, 4, {
      color: RAMPS.pink[3],
      outline: INK,
    })
    for (let i = 0; i < this.capacity; i++)
      drawSprite(g, PACKET_ICON, 89 + i * Math.min(6, 58 / this.capacity), 13, {
        anchor: 'topleft',
        alpha: i < this.carry ? 1 : 0.25,
      })
    const spare = Math.min(this.lives - 1, 4)
    if (spare > 0) {
      hudPanel(g, 155, 2, 35, 20)
      for (let i = 0; i < spare; i++)
        drawSprite(g, LIFE_ICON, 156 + i * 8, 8, { anchor: 'topleft' })
    }
    hudPanel(g, 193, 2, 61, 20)
    drawText(g, `HI ${Math.max(this.hiScore, this.score)}`, W - 6, 4, {
      align: 'right',
      color: RAMPS.pink[3],
      outline: INK,
    })
    drawText(
      g,
      this.mode === 'rush'
        ? 'LAP ' + this.rushLap
        : this.level <= 28
          ? `${deliveryDay(this.level)!.weekday} ${((this.level - 1) % 7) + 1}/7`
          : this.level === GRAND_DAY
            ? 'VALLEY DAY'
            : `DAY ${this.level}`,
      W - 6,
      13,
      {
        align: 'right',
        color: RAMPS.leaf[3],
        outline: INK,
      },
    )
    if (this.banner) {
      const sub = this.banner.sub
      const bw = Math.min(
        W - 8,
        Math.max(measureText(this.banner.text, 2), sub ? measureText(sub) : 0) +
          16,
      )
      hudPanel(g, Math.round((W - bw) / 2), 84, bw, sub ? 38 : 24)
      drawText(g, this.banner.text, W / 2, 89, {
        scale: 2,
        align: 'center',
        color: '#ffffff',
        outline: INK,
        shadow: RAMPS.purple[1],
      })
      if (sub)
        drawText(g, sub, W / 2, 109, {
          align: 'center',
          color: RAMPS.gold[3],
          outline: INK,
        })
    }
  }
}

const petalPost: ArcadeGameModule = {
  create: (options) => new PetalPost(options),
}

export const create = petalPost.create
export default petalPost
