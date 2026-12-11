// /utils/arcade/games/gloomInvaders.ts
//
// Gloom Invaders -- the Kind Robots Arcade's Space Invaders riff (conductor
// kr-arcade/t-009 game factory). Rows of grumpy gloom clouds march down the
// sky. Sunny, a little solar robot, shines sunbeams up at them: every cloud a
// beam reaches turns into a smiling rain cloud and drifts off to water the
// garden. Rainbow umbrellas shelter Sunny from the gloom drops, but they wear
// away (Sunny's own beams nibble them too).
//
// Each wave starts lower and marches faster, the last clouds of a wave hurry,
// and a rainbow kite crosses the top now and then for a mystery bonus. Left
// and right move; A (or Up) shines a sunbeam. One beam at a time, so aim. If
// the gloom reaches the ground Sunny loses a life and the wave regroups.
//
// Depth pass slice 1, "Weather and the garden" (conductor kr-arcade/t-132):
// the Weather mode strings fronts together from data (utils/arcade/
// gloomInvaders/weather.ts): the 11 x 5 grid, drifting rows, the diagonal
// squall line, the spiral ring and the jet-stream rows, with drizzlers,
// splitter puffs, diver gusts, hailers and thunderheads and their drizzle,
// hail, sleet and lightning. Hold A to charge the Sun Lance, which pierces a
// whole column. Every cloud cheered rains on the plot below it, and plots
// bloom into helpers (garden.ts); drops that land wilt them. A heartbeat loop
// quickens with the march. Classic Sky keeps the original rules.

import { playEventCue } from '../eventCue'
import { levelCurve, mulberry32 } from '../curve'
import { arcadeArt, drawPainted, paintedPlate } from '../paintedArt'
import { brickDailyDate, gloomDailyBoard } from '../leaderboard'
import { drawText, measureText } from '../font'
import {
  INK,
  RAMPS,
  Sparkles,
  backdropRng,
  bandedGradient,
  cachedLayer,
  drawCloud,
  drawRidge,
  drawSprite,
  dropShadow,
  glow,
  hudPanel,
  mirrorSprite,
  mix,
  pixelSprite,
  rgba,
  ridge,
  shadedOrb,
  vignette,
} from '../snes'
import type { PixelSprite, Ramp } from '../snes'
import type { MusicLoop } from '../sound'
import type {
  ArcadeGameInstance,
  ArcadeGameModule,
  ArcadeGameOptions,
  InputFrame,
} from '../types'
import {
  BLOOM_AT,
  PLOTS,
  HELPER_NAMES,
  HELPER_TICKS,
  VINE_CELLS,
  newGarden,
  plotCenter,
  plotIndex,
  spendPumpkin,
  waterPlot,
  wiltPlot,
} from '../gloomInvaders/garden'
import type { HelperKind, Plot } from '../gloomInvaders/garden'
import { calendarFront } from '../gloomInvaders/calendar'
import {
  emptySeedShed,
  readGloomCalendarSave,
} from '../gloomInvaders/calendarSave'
import type {
  GloomCalendarSave,
  SeedShedProgress,
} from '../gloomInvaders/calendarSave'
import {
  AUTUMN_HEARTBEAT_LOOPS,
  WINTER_HEARTBEAT_LOOPS,
  CLASSIC_FRONT,
  CLOUD_H,
  CLOUD_KINDS,
  CLOUD_W,
  DIVE_MULTIPLIER,
  H,
  HALF_OFFSETS,
  HEARTBEAT_LOOPS,
  HURRY_STEP_X,
  SPLIT_PAIR_BONUS,
  STEP_X,
  STRIKE_FLASH,
  STRIKE_HALF,
  STRIKE_TELL,
  SUMMER_HEARTBEAT_LOOPS,
  W,
  bounceHail,
  formationSlots,
  heartbeatTier,
  marchStep,
  newDrop,
  newFormation,
  rainKind,
  slotHome,
  stepDrop,
  weatherFront,
} from '../gloomInvaders/weather'
import type {
  CloudKind,
  Drop,
  DropKind,
  FormationState,
  Front,
  Strike,
} from '../gloomInvaders/weather'

const GROUND_Y = H - 18

/** Painted gameplay art (kr-arcade t-192); every draw falls back to the code-drawn art. */
export const GLOOM_INVADERS_PAINTED = {
  skySpring: arcadeArt('gloom-invaders', 'sky-spring'),
  skyAutumn: arcadeArt('gloom-invaders', 'sky-autumn'),
  skyWinter: arcadeArt('gloom-invaders', 'sky-winter'),
  sunny: arcadeArt('gloom-invaders', 'sunny'),
  cloudStorm: arcadeArt('gloom-invaders', 'cloud-storm'),
  cloudRain: arcadeArt('gloom-invaders', 'cloud-rain'),
  cloudDark: arcadeArt('gloom-invaders', 'cloud-dark'),
  cloudHappy: arcadeArt('gloom-invaders', 'cloud-happy'),
} as const
const PAINTED = GLOOM_INVADERS_PAINTED
/** The classic cloud rows (storm, rain, dark) in painted form. */
const PAINTED_CLOUDS = [
  PAINTED.cloudStorm,
  PAINTED.cloudRain,
  PAINTED.cloudDark,
] as const
/** Painted sprites carry a wide margin round the subject (the delivered clouds fill ~55% of the frame); their box is this much wider than the pixel art so the subject matches it. */
const PAINTED_PAD = 1.8
const SPRITE = { sprite: true, fit: 'contain' } as const
const PLAYER_Y = H - 34
const PLAYER_HALF = 8
const PLAYER_SPEED = 2
const BEAM_SPEED = 6
const AUTOFIRE_COOLDOWN = 14

/** Hold A (with no beam in the sky) this long to charge the Sun Lance. */
export const LANCE_CHARGE = 36
const SEED_SHELF = [
  { key: 'plots', name: 'STARTING PLOT', cost: 55, max: 3 },
  { key: 'cover', name: 'STURDIER COVER', cost: 75, max: 2 },
  { key: 'lance', name: 'QUICKER LANCE', cost: 80, max: 2 },
  { key: 'life', name: 'SPARE SUNNY', cost: 100, max: 99 },
  { key: 'hint', name: 'CHARM CLUE', cost: 20, max: 1 },
] as const
const LANCE_HALF = 5
/** The pumpkin's launch clears a column this wide either side of its plot. */
const PUMPKIN_HALF = 10
/** Ticks a drizzler darkens, and a hailer glints, before its drop falls. */
const DRIZZLE_TELL = 40
const HAIL_TELL = 30
const WIND_TELL = 36
const WIND_TICKS = 180
const WIND_SPEED = 0.65
const PICNIC_HALF = 30
const PICNIC_HEARTS = 3
/** A diver gust's red-edged wiggle, then its swoop at Sunny and back. */
export const DIVE_TELL = 45
export const SWOOP_TICKS = 140
/** Where a bean vine's leafy canopy hangs (between the umbrellas and Sunny). */
const VINE_Y = PLAYER_Y - 20

export type GloomMode =
  'weather' | 'classic' | 'calendar' | 'endless' | 'daily' | 'coop'
export const GLOOM_MODES: readonly GloomMode[] = [
  'weather',
  'classic',
  'calendar',
  'endless',
  'daily',
  'coop',
]
const MODE_NAMES: Record<GloomMode, string> = {
  weather: 'WEATHER',
  classic: 'CLASSIC SKY',
  calendar: 'YEAR OF WEATHER',
  endless: 'ENDLESS FORECAST',
  daily: 'DAILY FORECAST',
  coop: 'TWO SUNNYS',
}
const MODE_BLURBS: Record<GloomMode, string> = {
  weather: 'NEW CLOUDS, SUN LANCE, A GARDEN',
  classic: 'THE ORIGINAL 9 BY 5 GLOOM',
  calendar: '36 AUTHORED FRONTS - FOUR SEASONS',
  endless: 'ALL MONTHS - RANKED',
  daily: 'THREE FRONTS - SAME UTC SEED',
  coop: 'TWO SEATS - SHARED LIVES',
}

const UMBRELLAS = 4
const UMB_COLS = 22
const UMB_ROWS = 13
const UMB_CELL = 2
const UMBRELLA_Y = H - 84

const START_LIVES = 3
const FIRST_EXTRA = 1500
const EXTRA_EVERY = 10_000
const DEATH_TICKS = 100
const WAVE_CLEAR_TICKS = 130

const KITE_Y = 32
const PLANE_Y = 42
const PLANE_SPEED = 1.3
export const COURIER_DURATION = 360
export const COURIER_POWERS = [
  'prism',
  'double',
  'umbrella-patch',
  'sunglasses',
  'solar-flare',
] as const
export type CourierPower = (typeof COURIER_POWERS)[number]
/** The rainbow kite's mystery values, picked by how many beams you've shone. */
const KITE_VALUES = [
  100, 50, 50, 100, 150, 100, 100, 50, 300, 100, 100, 100, 50, 150, 100,
]

const RAINBOW = [
  '#ef4444',
  '#f97316',
  '#facc15',
  '#4ade80',
  '#38bdf8',
  '#a78bfa',
]

export const GLOOM_CURVES = {
  /** Extra ticks between formation steps while the whole wave is alive. */
  march: { start: 20, step: -2, limit: 11 },
  /** Where the formation's top row starts: each wave a little lower. */
  startY: { start: 52, step: 8, limit: 100 },
  dropEvery: { start: 48, step: -4, limit: 16 },
  maxDrops: { start: 2, step: 0.5, limit: 6 },
  dropSpeed: { start: 2, step: 0.15, limit: 3.6 },
  kiteEvery: { start: 1500, step: -60, limit: 900 },
  /** Ticks between diver gusts peeling out of the formation. */
  diveEvery: { start: 360, step: -20, limit: 170 },
} as const

// A 36-front story needs a gentler pressure ramp than the ranked arcade loop.
// Each month increases the rain curve once, not three times.
export function calendarPressure(wave: number): number {
  return Math.max(1, Math.ceil(wave / 3))
}

type Dive = { phase: 'tell' | 'swoop'; t: number; targetX: number }
type Cloud = {
  kind: CloudKind
  col: number
  row: number
  alive: boolean
  hp: number
  /** The cloud's box: where it is drawn and where beams find it. */
  x: number
  y: number
  w: number
  h: number
  /** Its slot in the formation (a diver swoops away from it and back). */
  hx: number
  hy: number
  /** Ticks of a hit flash (a thunderhead takes three beams). */
  flash: number
  /** A drizzler darkening or a hailer glinting before its drop falls. */
  tell: number
  tellKind: DropKind | null
  dive: Dive | null
  /** A split puff's half (-1 left, 1 right) and the pair it belongs to. */
  half: -1 | 0 | 1
  pair: number
}
type Beam = {
  x: number
  y: number
  /** Half its width beyond the 1px core: a Sun Lance and a pumpkin are wide. */
  half: number
  pierce: boolean
  helper: boolean
  seat?: 0 | 1
  pumpkin?: boolean
  hit?: Set<Cloud>
}
type ActiveStrike = Strike & { source: Cloud | null; stopY: number }
type SeasonBoss = {
  kind: 'mother' | 'rex' | 'twister' | 'gloom'
  phase: 1 | 2 | 3
  ticks: number
  nodes: number[]
  heart: number
}
type BossTarget = { x: number; y: number; half: number; index: number }
type Bee = { x: number; y: number; tx: number; ty: number; t: number }
type Happy = { x: number; y: number; life: number }
type Umbrella = { x: number; cells: boolean[] }
type Kite = { x: number; dir: 1 | -1; prizeOffset: number }
type PaperPlane = { x: number; dir: 1 | -1; power: CourierPower }
type Particle = {
  x: number
  y: number
  vx: number
  vy: number
  life: number
  color: string
}
type Floater = { x: number; y: number; text: string; life: number }

/** The umbrella bitmap: a dome canopy over a hooked handle. */
function umbrellaShape(): boolean[] {
  const cells: boolean[] = []
  const cx = (UMB_COLS - 1) / 2
  for (let r = 0; r < UMB_ROWS; r++) {
    for (let c = 0; c < UMB_COLS; c++) {
      let on: boolean
      if (r < 9) {
        const dx = (c - cx) / (UMB_COLS / 2)
        const dy = (8.5 - r) / 9
        on = dx * dx + dy * dy <= 1
        // Scalloped hem between the ribs.
        if (r === 8 && c % 5 === 2) on = false
      } else {
        on = c === 10 || c === 11
        if (r === UMB_ROWS - 1 && (c === 7 || c === 8 || c === 9)) on = true
        if (r === UMB_ROWS - 2 && c === 7) on = true
      }
      cells.push(on)
    }
  }
  return cells
}

// --- 16-bit art (utils/arcade/snes.ts) -------------------------------------------

/** How many sky stages there are: the sky brightens one stage per cleared wave. */
const SKY_STAGES = 6

/** Gloom-cloud ramps by row type: the storm, the grey middle rows, the dark grumps. */
const GLOOM_RAMPS: readonly Ramp[] = [
  ['#1c0f3d', '#36206e', '#5a3aa6', '#8a6fdc', '#c9bbff'],
  ['#1c2338', '#353f5c', '#58658a', '#8a97b8', '#c4cde0'],
  ['#141a2e', '#262f4c', '#414d6e', '#6d7a9c', '#a6b2cc'],
]
const HAPPY_RAMP: Ramp = [
  RAMPS.purple[1],
  RAMPS.purple[3],
  '#e4dcff',
  RAMPS.purple[4],
  '#ffffff',
]
/** The six umbrella and flower colours, red to violet, as shading ramps. */
const RAINBOW_RAMPS: readonly Ramp[] = [
  ['#4a0d1a', '#a3172f', '#e8383d', '#f87171', '#fecaca'],
  RAMPS.rust,
  RAMPS.gold,
  RAMPS.leaf,
  RAMPS.sky,
  RAMPS.purple,
]

type Puff = readonly [x: number, y: number, r: number]
/** Puff layouts per row type: a tall storm anvil, the classic puff, a squat grump. */
const GLOOM_SHAPES: readonly (readonly Puff[])[] = [
  [
    [4.5, 7, 4.5],
    [9.5, 4.5, 6],
    [14, 6.5, 4.5],
  ],
  [
    [5, 7, 5],
    [10, 5, 6],
    [14, 7, 4.5],
  ],
  [
    [5.5, 7.5, 4.5],
    [10.5, 6, 5],
    [14, 8, 3.5],
  ],
]

/**
 * A cloud body as shade digits '0'..'4' (ramp steps): each pixel lit by the puff it sits highest
 * on, from the upper left, with the flat underside in shadow. `wobble` breathes the puffs.
 */
function cloudRows(
  puffs: readonly Puff[],
  wobble: number,
  box: { w: number; h: number; flatY: number; shadeY: number } = {
    w: CLOUD_W,
    h: CLOUD_H,
    flatY: 7,
    shadeY: 8.5,
  },
): string[] {
  const rows: string[] = []
  for (let r = 0; r < box.h; r++) {
    let row = ''
    for (let c = 0; c < box.w; c++) {
      const px = c + 0.5
      const py = r + 0.5
      let light = -Infinity
      puffs.forEach(([cx, cy, pr], i) => {
        const rr = pr + (i % 2 ? -wobble : wobble)
        const nx = (px - cx) / rr
        const ny = (py - cy) / rr
        const d2 = nx * nx + ny * ny
        if (d2 > 1) return
        light = Math.max(light, 0.4 * Math.sqrt(1 - d2) - 0.55 * ny - 0.3 * nx)
      })
      if (light === -Infinity && px >= 2 && px <= box.w - 1 && py >= box.flatY)
        light = -0.6
      if (light !== -Infinity) light -= Math.max(0, py - box.shadeY) * 0.18
      row +=
        light === -Infinity
          ? '.'
          : light > 0.5
            ? '4'
            : light > 0.18
              ? '3'
              : light > -0.15
                ? '2'
                : light > -0.45
                  ? '1'
                  : '0'
    }
    rows.push(row)
  }
  return rows
}

/** Paint single pixels (x, y, palette letter) over sprite rows, growing them as needed. */
function overlay(
  rows: string[],
  marks: readonly (readonly [number, number, string])[],
): string[] {
  const out = [...rows]
  for (const [x, y, ch] of marks) {
    while (out.length <= y) out.push('.'.repeat(CLOUD_W))
    const row = out[y]!.padEnd(x + 1, '.')
    out[y] = row.slice(0, x) + ch + row.slice(x + 1)
  }
  return out
}

const GRUMP_EYES = [
  [6, 5, 'w'],
  [7, 5, 'k'],
  [6, 6, 'k'],
  [7, 6, 'k'],
  [11, 5, 'k'],
  [12, 5, 'w'],
  [11, 6, 'k'],
  [12, 6, 'k'],
] as const
const FROWN = [
  [7, 9, 'k'],
  [8, 9, 'k'],
  [9, 9, 'k'],
  [10, 9, 'k'],
  [11, 9, 'k'],
  [6, 10, 'k'],
  [12, 10, 'k'],
] as const
const STORM_BROWS = [
  [5, 3, 'k'],
  [6, 3, 'k'],
  [7, 4, 'k'],
  [12, 3, 'k'],
  [13, 3, 'k'],
  [11, 4, 'k'],
] as const
const BOLT = [
  [10, 12, 'Y'],
  [9, 13, 'Y'],
  [10, 13, 'y'],
  [8, 14, 'Y'],
  [9, 14, 'y'],
  [8, 15, 'y'],
] as const

function drizzle(off: number) {
  return [
    [4 + off, 13, 'r'],
    [4 + off, 14, 'R'],
    [11 + off, 13, 'r'],
    [11 + off, 14, 'R'],
  ] as const
}

function rampPalette(ramp: Ramp): Record<string, string> {
  return {
    '0': ramp[0],
    '1': ramp[1],
    '2': ramp[2],
    '3': ramp[3],
    '4': ramp[4],
  }
}

/** GLOOM_SPRITES[row type][march frame]: 18x12 body art (+ drizzle or a bolt below), outlined. */
const GLOOM_SPRITES = GLOOM_SHAPES.map((puffs, kind) =>
  [0, 1].map((frame) => {
    let rows = cloudRows(puffs, frame ? 0.6 : -0.6)
    rows = overlay(rows, [...GRUMP_EYES, ...FROWN])
    if (kind === 0) {
      rows = overlay(rows, STORM_BROWS)
      if (frame) rows = overlay(rows, BOLT)
    } else {
      rows = overlay(rows, drizzle(frame ? 0 : 3))
    }
    return pixelSprite(rows, {
      ...rampPalette(GLOOM_RAMPS[kind]!),
      k: INK,
      w: '#ffffff',
      Y: RAMPS.gold[4],
      y: RAMPS.gold[3],
      r: RAMPS.purple[3],
      R: RAMPS.purple[2],
    })
  }),
)

/** A cloud the sunbeam reached: lit up, smiling, rosy-cheeked. */
const HAPPY_SPRITE = pixelSprite(
  overlay(cloudRows(GLOOM_SHAPES[1]!, 0), [
    [6, 5, 'k'],
    [7, 5, 'k'],
    [6, 6, 'k'],
    [7, 6, 'w'],
    [11, 5, 'k'],
    [12, 5, 'k'],
    [11, 6, 'w'],
    [12, 6, 'k'],
    [6, 9, 'k'],
    [12, 9, 'k'],
    [7, 10, 'k'],
    [8, 10, 'k'],
    [9, 10, 'k'],
    [10, 10, 'k'],
    [11, 10, 'k'],
    [4, 8, 'c'],
    [5, 8, 'c'],
    [13, 8, 'c'],
    [14, 8, 'c'],
  ]),
  { ...rampPalette(HAPPY_RAMP), k: INK, w: '#ffffff', c: RAMPS.pink[3] },
)

// --- the weather's new clouds (slice 1) -----------------------------------------------------------

const DRIZZLE_RAMP: Ramp = [
  '#0c1f33',
  '#173a5c',
  '#24608a',
  '#4f93b8',
  '#a9d7ea',
]
const DRIZZLE_DARK_RAMP: Ramp = [
  '#060f1c',
  '#0d2238',
  '#163a58',
  '#28587a',
  '#517f9c',
]
const SPLIT_RAMP: Ramp = ['#3a1d33', '#5e3456', '#8a5a80', '#c294b8', '#f4dcee']
const DIVER_RAMP: Ramp = ['#123040', '#1f5466', '#3a8599', '#79bfcc', '#d2f3f7']
const HAIL_RAMP: Ramp = ['#1b2a4a', '#33507a', '#5b84b3', '#9ec3e6', '#eef8ff']
const THUNDER_RAMP: Ramp = [
  '#07071a',
  '#13133a',
  '#232359',
  '#3a3a80',
  '#6b6bb8',
]
/** A thunderhead wears a crackling gold edge, so it never passes for an anvil. */
const THUNDER_EDGE = RAMPS.gold[2]

const SLEEPY_EYES = [
  [5, 5, 'k'],
  [6, 5, 'k'],
  [7, 5, 'k'],
  [6, 6, 'k'],
  [7, 6, 'k'],
  [11, 5, 'k'],
  [12, 5, 'k'],
  [13, 5, 'k'],
  [11, 6, 'k'],
  [12, 6, 'k'],
] as const
const SEAM = [
  [9, 1, 'k'],
  [9, 3, 'k'],
  [9, 4, 'k'],
  [9, 7, 'k'],
  [9, 8, 'k'],
  [9, 10, 'k'],
] as const
const SWIRL = [
  [2, 6, 'w'],
  [3, 5, 'w'],
  [4, 5, 'w'],
  [14, 3, 'w'],
  [15, 3, 'w'],
  [16, 4, 'w'],
] as const

/** Shade digits for a cloud, with its face and marks, as a sprite on `ramp`. */
function cloudSprite(
  rows: string[],
  ramp: Ramp,
  outline: string | null = INK,
): PixelSprite {
  return pixelSprite(
    rows,
    {
      ...rampPalette(ramp),
      k: INK,
      w: '#ffffff',
      Y: RAMPS.gold[4],
      y: RAMPS.gold[3],
      r: RAMPS.purple[3],
      R: RAMPS.purple[2],
      i: '#dff4ff',
      t: RAMPS.water[3],
      T: RAMPS.water[2],
    },
    { outline },
  )
}

function faced(puffs: readonly Puff[], frame: number): string[] {
  return overlay(cloudRows(puffs, frame ? 0.6 : -0.6), [
    ...GRUMP_EYES,
    ...FROWN,
  ])
}

const DRIZZLE_SHAPE: readonly Puff[] = [
  [5, 7, 5],
  [10, 5.5, 5.5],
  [14, 7.5, 4],
]
const DIVER_SHAPE: readonly Puff[] = [
  [4, 7.5, 4],
  [9, 6, 5],
  [14, 7, 4.5],
]
const HALF_SHAPE: readonly Puff[] = [
  [3, 4.5, 3],
  [6.5, 3.5, 3.5],
]

function drizzlerRows(frame: number): string[] {
  return overlay(cloudRows(DRIZZLE_SHAPE, frame ? 0.6 : -0.6), [
    ...SLEEPY_EYES,
    ...FROWN,
    [5, 13, 't'],
    [5, 14, 'T'],
    [13, 13, 't'],
    [13, 14, 'T'],
  ])
}

/** NEW_SPRITES[kind][march frame] for the weather's clouds (the classic three stay as they were). */
const NEW_SPRITES: Partial<Record<CloudKind, readonly PixelSprite[]>> = {
  drizzler: [0, 1].map((f) => cloudSprite(drizzlerRows(f), DRIZZLE_RAMP)),
  splitter: [0, 1].map((f) =>
    cloudSprite(overlay(faced(GLOOM_SHAPES[1]!, f), SEAM), SPLIT_RAMP),
  ),
  diver: [0, 1].map((f) =>
    cloudSprite(overlay(faced(DIVER_SHAPE, f), SWIRL), DIVER_RAMP),
  ),
  fogVeil: [0, 1].map((f) =>
    cloudSprite(faced(GLOOM_SHAPES[1]!, f), DRIZZLE_RAMP),
  ),
  tractor: [0, 1].map((f) =>
    cloudSprite(overlay(faced(GLOOM_SHAPES[0]!, f), BOLT), THUNDER_RAMP),
  ),
  sleetCloud: [0, 1].map((f) =>
    cloudSprite(overlay(faced(DIVER_SHAPE, f), SWIRL), HAIL_RAMP),
  ),
  snowCloud: [0, 1].map((f) =>
    cloudSprite(faced(GLOOM_SHAPES[1]!, f), HAIL_RAMP),
  ),
  windSock: [0, 1].map((f) =>
    cloudSprite(overlay(faced(DIVER_SHAPE, f), SWIRL), DRIZZLE_RAMP),
  ),
  hailer: [0, 1].map((f) =>
    cloudSprite(
      overlay(
        faced(GLOOM_SHAPES[1]!, f),
        f
          ? [
              [7, 2, 'w'],
              [15, 6, 'w'],
              [6, 13, 'i'],
            ]
          : [
              [4, 3, 'w'],
              [13, 5, 'w'],
              [12, 13, 'i'],
            ],
      ),
      HAIL_RAMP,
    ),
  ),
  thunderhead: [0, 1].map((f) =>
    cloudSprite(
      overlay(overlay(faced(GLOOM_SHAPES[0]!, f), STORM_BROWS), f ? BOLT : []),
      THUNDER_RAMP,
      THUNDER_EDGE,
    ),
  ),
  half: [0, 1].map((f) =>
    cloudSprite(
      overlay(
        cloudRows(HALF_SHAPE, f ? 0.4 : -0.4, {
          w: 10,
          h: 8,
          flatY: 4.5,
          shadeY: 5.5,
        }),
        [
          [3, 3, 'k'],
          [6, 3, 'k'],
          [4, 5, 'k'],
          [5, 5, 'k'],
        ],
      ),
      SPLIT_RAMP,
    ),
  ),
}
/** A drizzler about to drizzle: darker, with a drop swelling beneath. */
const DRIZZLER_DARK = [0, 1].map((f) =>
  cloudSprite(drizzlerRows(f), DRIZZLE_DARK_RAMP),
)
/** A diver gust about to peel out: the same gust with a red edge. */
const DIVER_RED = [0, 1].map((f) =>
  cloudSprite(overlay(faced(DIVER_SHAPE, f), SWIRL), DIVER_RAMP, '#ef4444'),
)

const DRIZZLE_DROP = pixelSprite(
  ['..w..', '.wtt.', 'wtTTt', 'tTTTt', '.tTt.'],
  { w: '#ffffff', t: RAMPS.teal[3], T: RAMPS.teal[2] },
)
const HAIL_STONE = pixelSprite(['.wi.', 'wiiI', 'iiII', '.II.'], {
  w: '#ffffff',
  i: '#cfe9ff',
  I: '#7fb2e0',
})
const SLEET_STREAK = pixelSprite(
  ['w..', 'sw.', '.sw', '..s', '.ws', 'ws.', 's..'],
  { w: '#ffffff', s: '#a5c4f0' },
)

// --- the garden's helpers -----------------------------------------------------------------------

const SUNFLOWER = pixelSprite(
  [
    '..y.y.y..',
    '.yYYYYYy.',
    'yYYoooYYy',
    '.YYoOoYY.',
    'yYYoooYYy',
    '.yYYYYYy.',
    '..y.g.y..',
    '....g....',
    '.Ll.g....',
    '..LLg.Ll.',
    '....gLL..',
    '....g....',
  ],
  {
    Y: RAMPS.gold[3],
    y: RAMPS.gold[2],
    o: RAMPS.earth[2],
    O: RAMPS.earth[1],
    g: RAMPS.leaf[2],
    L: RAMPS.leaf[3],
    l: RAMPS.leaf[1],
  },
)
const BEEHIVE = pixelSprite(
  [
    '...hhhh...',
    '..hHHHHh..',
    '.dddddddd.',
    '.hHHHHHHh.',
    'ddddkkdddd',
    'hHHHkkHHHh',
    'dddddddddd',
    '....gg....',
  ],
  {
    h: RAMPS.gold[4],
    H: RAMPS.gold[3],
    d: RAMPS.gold[1],
    k: INK,
    g: RAMPS.earth[2],
  },
)
const PUMPKIN = pixelSprite(
  [
    '.....g.....',
    '....gl.....',
    '..oOOoOOo..',
    '.oOPoOoPOo.',
    'oOPoOOOoPOo',
    'oOOoOOOoOOo',
    '.oOOoOoOOo.',
    '..ooooooo..',
  ],
  {
    o: RAMPS.rust[1],
    O: RAMPS.rust[2],
    P: RAMPS.rust[3],
    g: RAMPS.leaf[1],
    l: RAMPS.leaf[3],
  },
)
const STRAWBERRY = pixelSprite(
  [
    '..L...L....',
    '.LLl.LLl.L.',
    'LlrRLlrRLLl',
    '.rRRr.rRRr.',
    '.rRyr.ryRr.',
    '..rr...rr..',
  ],
  {
    r: RAMPS.ember[1],
    R: RAMPS.ember[2],
    y: RAMPS.gold[4],
    L: RAMPS.leaf[3],
    l: RAMPS.leaf[2],
  },
)
const BEE = pixelSprite(['ww.', 'yky', '.y.'], {
  w: '#ffffff',
  y: RAMPS.gold[3],
  k: INK,
})
const HELPER_SPRITES: Record<Exclude<HelperKind, 'beanVine'>, PixelSprite> = {
  sunflower: SUNFLOWER,
  beehive: BEEHIVE,
  pumpkin: PUMPKIN,
  strawberry: STRAWBERRY,
}

/** Vivid rain with a white rim and dark outline, readable on dark or daylight skies. */
export const DROP_SPRITES = (() => {
  const drop = pixelSprite(
    [
      '...w...',
      '..wco..',
      '.owcco.',
      '.occco.',
      '.ocbco.',
      '.occco.',
      '..cbo..',
      '..oco..',
      '...o...',
    ],
    { w: '#ffffff', c: '#67e8f9', b: '#0284c7', o: INK },
  )
  return [drop, mirrorSprite(drop)] as const
})()

const SUNNY_PALETTE = {
  h: RAMPS.teal[4],
  T: RAMPS.teal[2],
  t: RAMPS.teal[1],
  d: RAMPS.teal[0],
  k: INK,
  E: RAMPS.gold[4],
  p: RAMPS.pink[3],
  s: RAMPS.steel[2],
  S: RAMPS.steel[3],
  n: RAMPS.steel[1],
}
const SUNNY_BODY = [
  '.......nn.......',
  '..hhhhhhhhhhhh..',
  '.hTTTTTTTTTTTTt.',
  'hTkkkkkkkkkkkkTt',
  'hTkEEkkkkkkEEkTt',
  'hTkkkkkkkkkkkkTt',
  'hTpTTTTTTTTTpTtd',
  '.ttttttttttttdd.',
]
/** Sunny, the solar robot: two tread frames, so the wheels roll as Sunny drives. */
const SUNNY_SPRITES = [
  pixelSprite(
    [...SUNNY_BODY, '.sSsS......sSsS.', '.SsSs......SsSs.', '..nn........nn..'],
    SUNNY_PALETTE,
  ),
  pixelSprite(
    [...SUNNY_BODY, '.SsSs......SsSs.', '.sSsS......sSsS.', '..nn........nn..'],
    SUNNY_PALETTE,
  ),
] as const

/** A spare Sunny for the lives box. */
const LIFE_SPRITE = pixelSprite(
  ['..yy..', '.yYYy.', 'tTTTTt', 'tkEEkt', '.s..s.'],
  {
    y: RAMPS.gold[3],
    Y: RAMPS.gold[4],
    T: RAMPS.teal[3],
    t: RAMPS.teal[2],
    k: INK,
    E: RAMPS.gold[4],
    s: RAMPS.steel[2],
  },
)

/** The rainbow kite: a diamond banded red to violet, lit on the left, with its spars. */
const KITE_SPRITE = (() => {
  const palette: Record<string, string> = {
    z: RAMPS.earth[3],
    Z: RAMPS.earth[2],
  }
  const rows: string[] = []
  for (let r = 0; r < 12; r++) {
    const half = Math.round(8 - Math.abs(r - 5.5) * 1.4)
    const band = Math.floor(r / 2)
    const ramp = RAINBOW_RAMPS[band]!
    let row = ''
    for (let c = 0; c < 17; c++) {
      const dx = c - 8
      if (Math.abs(dx) > half) {
        row += '.'
        continue
      }
      if (c === 8) {
        row += 'z'
        continue
      }
      if (r === 5) {
        row += 'Z'
        continue
      }
      const shade =
        dx === -half && r < 6
          ? 4
          : dx < -half * 0.3
            ? 3
            : dx > half * 0.5
              ? 1
              : 2
      const key = String.fromCharCode(97 + band * 5 + shade)
      palette[key] = ramp[shade]!
      row += key
    }
    rows.push(row)
  }
  return pixelSprite(rows, palette)
})()

const BOW_SPRITES = [RAMPS.pink, RAMPS.gold].map((ramp) =>
  pixelSprite(['h.p', 'hkp', 'h.p'], { h: ramp[3], p: ramp[2], k: ramp[1] }),
)

const FLOWER_ROWS = [
  '..hPp...',
  '.hPPPp..',
  'hPPOPPp.',
  'PPOoOpd.',
  '.pPOpd..',
  '..pdd...',
  '...g....',
  'Ll.g....',
  '.LLg.Ll.',
  '...gLl..',
  '...g....',
]
/** FLOWER_SPRITES[colour][sway frame]: the head nods one pixel in the breeze. */
const FLOWER_SPRITES = RAINBOW_RAMPS.map((ramp) => {
  const palette = {
    h: ramp[4],
    P: ramp[3],
    p: ramp[2],
    d: ramp[1],
    O: RAMPS.gold[4],
    o: RAMPS.rust[2],
    g: RAMPS.leaf[2],
    L: RAMPS.leaf[3],
    l: RAMPS.leaf[1],
  }
  const sway = FLOWER_ROWS.map((row, i) =>
    i < 6 ? '.' + row.slice(0, 7) : i === 6 ? '....g...' : row,
  )
  return [
    pixelSprite(FLOWER_ROWS, palette),
    pixelSprite(sway, palette),
  ] as const
})

/** Sky bands, hill colours and the sun's height for each sky stage, darkest first. */
const SKIES = Array.from({ length: SKY_STAGES + 1 }, (_, stage) => {
  const t = stage / SKY_STAGES
  return {
    t,
    bands: [
      mix('#0b0a24', RAMPS.sky[1], t),
      mix(RAMPS.night[2], RAMPS.sky[2], t),
      mix('#3a1f6e', RAMPS.sky[3], t),
      mix('#6b2a7a', RAMPS.gold[3], t),
    ],
    far: mix('#2a1f5c', '#5a7fc0', t),
    farRim: mix('#4a3a8a', '#a9c8ef', t),
    near: mix('#15233a', RAMPS.leaf[1], t),
    nearRim: mix('#2b4a52', RAMPS.leaf[3], t),
    haze: [
      mix(RAMPS.night[1], RAMPS.purple[1], t),
      mix(RAMPS.night[1], RAMPS.purple[1], t),
      mix(RAMPS.night[2], RAMPS.sky[2], t),
      mix(RAMPS.night[3], RAMPS.sky[3], t),
      mix(RAMPS.night[4], '#ffffff', t),
    ] as Ramp,
  }
})

const FAR_HILLS = ridge(17, W, 30, 4)
const NEAR_HILLS = ridge(41, W, 16, 4)
const HAZE_CLOUDS = (() => {
  const rand = backdropRng(23)
  return Array.from({ length: 3 }, (_, i) => ({
    x: (W / 3) * i + rand() * 60,
    y: 262 + rand() * 18,
    size: 6 + rand() * 3,
    speed: 0.05 + rand() * 0.05,
  }))
})()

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

/**
 * An umbrella as shaded 2x2 cells: each rainbow stripe on its own ramp, lit across the dome from
 * the upper left, every exposed top edge catching the light and every eroded underside in
 * shadow, all wrapped in an ink outline so the bites stay readable.
 */
function paintUmbrella(
  k: CanvasRenderingContext2D,
  cells: readonly boolean[],
  x0: number,
  y0: number,
) {
  const on = (r: number, c: number) =>
    r >= 0 &&
    r < UMB_ROWS &&
    c >= 0 &&
    c < UMB_COLS &&
    !!cells[r * UMB_COLS + c]
  k.fillStyle = INK
  for (let r = 0; r < UMB_ROWS; r++)
    for (let c = 0; c < UMB_COLS; c++)
      if (on(r, c))
        k.fillRect(
          x0 + c * UMB_CELL - 1,
          y0 + r * UMB_CELL - 1,
          UMB_CELL + 2,
          UMB_CELL + 2,
        )
  const stripe = UMB_COLS / RAINBOW_RAMPS.length
  for (let r = 0; r < UMB_ROWS; r++) {
    for (let c = 0; c < UMB_COLS; c++) {
      if (!on(r, c)) continue
      let colour: string
      if (r < 9) {
        const ramp =
          RAINBOW_RAMPS[
            Math.min(RAINBOW_RAMPS.length - 1, Math.floor(c / stripe))
          ]!
        const dx = (c - (UMB_COLS - 1) / 2) / (UMB_COLS / 2)
        let shade = dx < -0.4 ? 3 : dx > 0.5 ? 1 : 2
        if (r >= 7) shade = Math.max(1, shade - 1)
        if (!on(r - 1, c)) shade = dx < 0.3 ? 4 : 3
        else if (r === 8 || !on(r + 1, c)) shade = Math.min(shade, 1)
        colour = ramp[shade]!
      } else {
        colour = !on(r - 1, c)
          ? RAMPS.cream[4]
          : c === 10
            ? RAMPS.cream[3]
            : c === 11
              ? RAMPS.cream[1]
              : RAMPS.cream[2]
      }
      k.fillStyle = colour
      k.fillRect(x0 + c * UMB_CELL, y0 + r * UMB_CELL, UMB_CELL, UMB_CELL)
    }
  }
}

class GloomInvaders implements ArcadeGameInstance {
  score = 0
  level = 1
  lives = START_LIVES
  over = false

  private rng: () => number
  private sound: ArcadeGameOptions['sound']
  private demo: boolean
  private hiScore: number
  private seatCount = 1
  private secondX = W * 0.75
  private secondBeam: Beam | null = null
  private secondCharge = 0
  private dailyDay = ''
  private dailyMonth = 0
  private medalBoard = false
  private medalSeason = 0
  private medals = new Array<number>(36).fill(0)
  private frontHit = false

  /** Weather (the depth pass) or Classic Sky (today's rules). */
  mode: GloomMode = 'weather'
  save: GloomCalendarSave | null = null
  /** The mode select, open until the player picks (only on a real cabinet). */
  menu: { cursor: number } | null = null
  front: Front = weatherFront(1)
  form: FormationState = newFormation(CLASSIC_FRONT.formation, 52)
  private formationSize = 1
  /** The last march interval in ticks: the heartbeat's tempo follows it. */
  stepEvery = 20

  private tick = 0
  px = W / 2
  beam: Beam | null = null
  private fireCooldown = 0
  /** Ticks A has been held with no beam in the sky (the Sun Lance's charge). */
  charge = 0
  private beamsShone = 0
  clouds: Cloud[] = []
  private dir: 1 | -1 = 1
  private stepTimer = 0
  private frame = 0
  private lastBeat = 0
  drops: Drop[] = []
  private dropTimer = 0
  strikes: ActiveStrike[] = []
  private diveTimer = 0
  private nextPair = 0
  private pairs = new Map<number, number>()
  /** The garden's eleven plots (Weather only), kept across fronts. */
  plots: Plot[] = newGarden()
  private wateredThisFront = new Set<number>()
  helperBeams: Beam[] = []
  private bees: Bee[] = []
  private umbrellas: Umbrella[] = []
  private kites: Kite[] = []
  private kiteTimer = 0
  private plane: PaperPlane | null = null
  private planeTimer = 0
  private couriersCollected = 0
  private rainbowCheers = 0
  private frontTicks = 0
  private charms = 0
  private leap = 0
  private ending: { festival: boolean; ticks: number } | null = null
  private snow = new Array<number>(PLOTS).fill(0)
  private scarecrow = 0
  private captured = new Map<Umbrella, Cloud>()
  private rainbowArc: { x: number; y: number; ticks: number } | null = null
  private windTicks = 0
  private windDirection: 1 | -1 = 1
  private picnicHearts = PICNIC_HEARTS
  private boss: SeasonBoss | null = null
  private seedProgress: SeedShedProgress = emptySeedShed()
  private seedShed: { cursor: number; next: number; message: string } | null =
    null
  private prismShots = 0
  private doubleTicks = 0
  private sunglassesTicks = 0
  private extraBeam: Beam | null = null
  private happies: Happy[] = []
  private particles: Particle[] = []
  private floaters: Floater[] = []
  private dead = 0
  private waveClear = 0
  /** Waves cleared this game: each one grows a flower in the garden. */
  private cleared = 0
  private nextExtra = FIRST_EXTRA
  private banner: { text: string; sub?: string; ticks: number } | null = null
  private stars: Array<{ x: number; y: number; phase: number }> = []
  /** The attract pilot's Sun Lance: ticks left to hold A. */
  private pilotCharge = 0
  // Cosmetic sparkles roll their own dice, so the game's seeded rng is untouched.
  private sparkles = new Sparkles()
  private sparkRng = backdropRng(41)
  private umbrellaArt = new WeakMap<
    Umbrella,
    { left: number; canvas: HTMLCanvasElement | null }
  >()

  constructor(options: ArcadeGameOptions) {
    this.rng = options.rng
    this.sound = options.sound
    this.demo = options.demo
    this.hiScore = options.hiScore
    this.seatCount = Math.max(1, Math.min(2, options.players ?? 1))
    for (let i = 0; i < 40; i++) {
      this.stars.push({
        x: this.rng() * W,
        y: 20 + this.rng() * (UMBRELLA_Y - 40),
        phase: this.rng() * Math.PI * 2,
      })
    }
    const stored = this.demo ? null : readGloomCalendarSave(options.resume)
    if (stored) {
      this.mode = 'calendar'
      this.score = stored.run.score
      this.lives = stored.run.lives
      this.seedProgress = { ...(stored.run.shed ?? emptySeedShed()) }
      this.charms = stored.run.charms ?? 0
      this.leap = stored.run.leap ?? 0
      this.medals = [...(stored.run.medals ?? this.medals)]
      this.nextExtra =
        this.score < FIRST_EXTRA
          ? FIRST_EXTRA
          : (Math.floor(this.score / EXTRA_EVERY) + 1) * EXTRA_EVERY
      this.startWave(stored.run.wave)
    } else {
      this.startWave(1)
    }
    if (options.selectScreen && !this.demo) {
      this.menu = { cursor: stored ? 2 : 0 }
    }
  }

  setPlayers(count: number) {
    this.seatCount = Math.max(1, Math.min(2, count))
    if (this.seatCount < 2) {
      this.secondBeam = null
      this.secondCharge = 0
    }
  }

  get scoreBoard(): string | null {
    if (this.mode === 'daily') return gloomDailyBoard(this.dailyDay)
    if (this.mode === 'endless') return 'gloom-invaders'
    return null
  }

  private get coop(): boolean {
    return this.mode === 'coop' && this.seatCount === 2
  }

  private get authored(): boolean {
    return (
      this.mode === 'calendar' ||
      this.mode === 'endless' ||
      this.mode === 'daily' ||
      this.mode === 'coop'
    )
  }

  private get authoredWave(): number {
    if (this.mode === 'daily')
      return this.dailyMonth * 3 + ((this.level - 1) % 3) + 1
    return this.mode === 'calendar' ? this.level : ((this.level - 1) % 36) + 1
  }

  get weather(): boolean {
    return this.mode !== 'classic'
  }

  /** The heartbeat, quickening with the march (Weather only; Classic Sky keeps its blips). */
  get music(): MusicLoop | null {
    if (!this.weather || this.menu || this.over) return null
    const loops = this.authored
      ? [
          HEARTBEAT_LOOPS,
          SUMMER_HEARTBEAT_LOOPS,
          AUTUMN_HEARTBEAT_LOOPS,
          WINTER_HEARTBEAT_LOOPS,
        ][this.front.season]!
      : HEARTBEAT_LOOPS
    return loops[heartbeatTier(this.stepEvery)] ?? null
  }

  get musicScene(): 'level' | 'level-2' {
    return this.weather && !this.menu && heartbeatTier(this.stepEvery) >= 2
      ? 'level-2'
      : 'level'
  }

  // --- the mode select ------------------------------------------------------------

  private updateMenu(input: InputFrame) {
    const m = this.menu!
    if (this.medalBoard) {
      if (input.pressed.b || input.pressed.a || input.pressed.start)
        this.medalBoard = false
      else if (input.pressed.right || input.pressed.down)
        this.medalSeason = (this.medalSeason + 1) % 4
      else if (input.pressed.left || input.pressed.up)
        this.medalSeason = (this.medalSeason + 3) % 4
      return
    }
    if (input.pressed.b) {
      this.medalBoard = true
      return
    }
    const n = GLOOM_MODES.length
    if (input.pressed.down || input.pressed.right) m.cursor = (m.cursor + 1) % n
    else if (input.pressed.up || input.pressed.left)
      m.cursor = (m.cursor + n - 1) % n
    else if (input.pressed.a || input.pressed.start)
      this.chooseMode(GLOOM_MODES[m.cursor]!)
  }

  /** Select a sky; a calendar checkpoint reopens from its season start. */
  chooseMode(mode: GloomMode, day = brickDailyDate()) {
    if (mode === 'coop' && this.seatCount < 2) {
      this.sound.play('warn')
      return
    }
    if (mode === 'daily') {
      this.dailyDay = day
      this.rng = mulberry32(Number(day.replaceAll('-', '')))
      this.dailyMonth = Math.floor(this.rng() * 12)
    }
    const checkpoint = mode === 'calendar' ? this.save?.run : null
    this.menu = null
    this.mode = mode
    this.dead = 0
    this.tick = 0
    this.cleared = 0
    this.beamsShone = 0
    this.fireCooldown = 0
    this.pilotCharge = 0
    this.secondBeam = null
    this.secondCharge = 0
    this.px = this.coop ? W * 0.25 : W / 2
    this.secondX = W * 0.75
    this.seedShed = null
    this.seedProgress = { ...(checkpoint?.shed ?? emptySeedShed()) }
    this.charms = checkpoint?.charms ?? 0
    this.leap = checkpoint?.leap ?? 0
    this.ending = null
    this.plots = newGarden()
    this.prismShots = 0
    this.doubleTicks = 0
    this.sunglassesTicks = 0
    this.extraBeam = null
    this.couriersCollected = 0
    this.rainbowCheers = 0
    this.score = checkpoint?.score ?? 0
    this.lives = checkpoint?.lives ?? START_LIVES
    this.over = false
    this.nextExtra =
      this.score < FIRST_EXTRA
        ? FIRST_EXTRA
        : (Math.floor(this.score / EXTRA_EVERY) + 1) * EXTRA_EVERY
    this.startWave(checkpoint?.wave ?? 1)
    this.sound.play('start')
  }

  // --- setup -------------------------------------------------------------------

  private startWave(wave: number) {
    this.level = wave
    this.boss = null
    this.waveClear = 0
    this.wateredThisFront.clear()
    this.rainbowCheers = 0
    this.rainbowArc = null
    this.frontTicks = 0
    this.frontHit = false
    this.snow.fill(0)
    this.captured.clear()
    this.scarecrow = this.authored && this.authoredWave === 23 ? 3 : 0
    if (this.authored && this.authoredWave === 32) this.snow.fill(2)
    this.picnicHearts = PICNIC_HEARTS
    this.front = this.authored
      ? calendarFront(this.authoredWave)
      : this.weather
        ? weatherFront(wave)
        : CLASSIC_FRONT
    if (
      this.mode === 'calendar' &&
      (wave === 1 || wave === 10 || wave === 19 || wave === 28 || wave === 37)
    ) {
      this.plots = newGarden()
      for (const i of [5, 3, 7].slice(0, this.seedProgress.plots)) {
        for (let j = 0; j < BLOOM_AT; j++)
          waterPlot(this.plots, plotCenter(i), this.front.season)
      }
      if (!this.demo) {
        this.save = {
          v: 1,
          run: {
            wave,
            score: this.score,
            lives: Math.max(1, this.lives),
            ...(this.charms ? { charms: this.charms } : {}),
            ...(this.leap ? { leap: this.leap } : {}),
            ...(this.medals.some(Boolean) ? { medals: [...this.medals] } : {}),
            ...(Object.values(this.seedProgress).some(Boolean)
              ? { shed: { ...this.seedProgress } }
              : {}),
          },
        }
      }
    }
    const spec = this.front.formation
    this.clouds = formationSlots(spec).map((slot) => {
      const kind = CLOUD_KINDS[slot.kind]
      return {
        kind: slot.kind,
        col: slot.col,
        row: slot.row,
        alive: true,
        hp: kind.hp,
        x: 0,
        y: 0,
        w: kind.w,
        h: kind.h,
        hx: 0,
        hy: 0,
        flash: 0,
        tell: 0,
        tellKind: null,
        dive: null,
        half: 0,
        pair: -1,
      }
    })
    this.formationSize = this.clouds.length
    this.pairs.clear()
    this.umbrellas = Array.from({ length: UMBRELLAS }, (_, i) => ({
      x: Math.round((W * (i + 0.5)) / UMBRELLAS - (UMB_COLS * UMB_CELL) / 2),
      cells: umbrellaShape(),
    }))
    this.regroup()
    this.kites = []
    this.kiteTimer =
      this.authored && this.front.id === 'may-front-2'
        ? 6
        : Math.round(levelCurve(wave, GLOOM_CURVES.kiteEvery))
    this.plane = null
    this.planeTimer = this.authored && this.authoredWave === 8 ? 6 : 250
    this.extraBeam = null
    this.banner = this.weather
      ? { text: this.front.name, sub: this.front.sub, ticks: 110 }
      : { text: `WAVE ${wave}`, sub: 'SHINE ON THE GLOOM', ticks: 90 }
  }

  /** Put the formation back at the wave's starting height. */
  private get pressureLevel(): number {
    return this.mode === 'calendar' ? calendarPressure(this.level) : this.level
  }

  private regroup() {
    this.form = newFormation(
      this.front.formation,
      Math.round(levelCurve(this.pressureLevel, GLOOM_CURVES.startY)),
    )
    this.dir = this.form.dir
    this.windTicks = 0
    this.stepTimer = 18
    this.drops = []
    this.strikes = []
    this.helperBeams = []
    this.dropTimer = 60
    this.diveTimer = Math.round(
      levelCurve(this.pressureLevel, GLOOM_CURVES.diveEvery),
    )
    this.beam = null
    this.secondBeam = null
    this.secondCharge = 0
    this.charge = 0
    for (const cloud of this.clouds) {
      cloud.dive = null
      cloud.tell = 0
      cloud.tellKind = null
    }
    this.layout()
  }

  /** Every cloud to its formation slot (a swooping diver keeps its own path). */
  private layout() {
    const spec = this.front.formation
    for (const cloud of this.clouds) {
      if (!cloud.alive) continue
      const home = slotHome(spec, this.form, cloud.row, cloud.col)
      if (cloud.half) {
        const [ox, oy] = cloud.half < 0 ? HALF_OFFSETS.left : HALF_OFFSETS.right
        home.x += ox
        home.y += oy
      }
      cloud.hx = home.x
      cloud.hy = home.y
      if (cloud.dive?.phase !== 'swoop') {
        cloud.x = home.x
        cloud.y = home.y
      }
    }
  }

  // --- update ------------------------------------------------------------------

  update(input: InputFrame, players?: InputFrame[]) {
    this.tick++
    if (this.doubleTicks > 0) this.doubleTicks--
    if (this.sunglassesTicks > 0) this.sunglassesTicks--
    this.updateEffects()
    if (this.banner && --this.banner.ticks <= 0) this.banner = null
    if (this.menu) {
      this.updateMenu(input)
      return
    }
    if (this.over) return
    if (this.ending) {
      if (
        ++this.ending.ticks >= 900 ||
        input.pressed.a ||
        input.pressed.start ||
        input.pressed.b
      )
        this.over = true
      return
    }
    if (this.seedShed) {
      this.updateSeedShed(input)
      return
    }
    const controls = this.demo ? this.demoInput() : input

    if (this.dead > 0) {
      if (--this.dead === 0) {
        if (this.lives <= 0) {
          this.over = true
          this.banner = { text: 'GAME OVER', ticks: 9999 }
        } else {
          this.px = this.coop ? W * 0.25 : W / 2
          this.secondX = W * 0.75
          this.drops = []
          this.strikes = []
          for (const cloud of this.clouds) cloud.dive = null
          this.layout()
        }
      }
      return
    }
    if (this.waveClear > 0) {
      this.movePlayer(controls)
      if (--this.waveClear === 0) {
        if (this.mode === 'calendar' && [9, 18, 27, 36].includes(this.level))
          this.startBoss()
        else if (this.mode === 'calendar' && this.level === 39)
          this.beginEnding(true)
        else if (this.mode === 'daily' && this.level === 3) this.over = true
        else this.startWave(this.level + 1)
      }
      return
    }

    this.frontTicks++
    this.movePlayer(controls)
    this.fire(controls)
    if (this.coop && players?.[1]) this.updateSecond(players[1])
    this.updateBeams()
    if (this.seedShed || this.ending) return
    if (this.boss) {
      this.updateBoss()
      return
    }
    this.march()
    if (this.dead > 0) return
    if (this.weather) {
      this.updateClouds()
      if (this.dead > 0) return
    }
    this.updateDrops()
    if (this.weather) {
      this.updateStrikes()
      this.updateGarden()
    }
    this.updateKite()
    if (this.authored) this.updateCourier()
    if (this.clouds.every((c) => !c.alive)) this.clearWave()
  }

  private movePlayer(input: InputFrame) {
    const speed = PLAYER_SPEED * (this.snow[plotIndex(this.px)]! > 0 ? 0.6 : 1)
    if (input.held.left) this.px -= speed
    if (input.held.right) this.px += speed
    this.px = Math.max(
      PLAYER_HALF + 4,
      Math.min(this.coop ? W / 2 - PLAYER_HALF : W - PLAYER_HALF - 4, this.px),
    )
  }

  private updateSecond(input: InputFrame) {
    const speed =
      PLAYER_SPEED * (this.snow[plotIndex(this.secondX)]! > 0 ? 0.6 : 1)
    this.secondX = Math.max(
      W / 2 + PLAYER_HALF,
      Math.min(
        W - PLAYER_HALF - 4,
        this.secondX +
          (input.held.right ? speed : 0) -
          (input.held.left ? speed : 0),
      ),
    )
    const pressed = input.pressed.a || input.pressed.up
    const held = input.held.a || input.held.up
    if (pressed) {
      this.secondCharge = 0
      if (!this.secondBeam) this.shineSecond(false)
    } else if (held && !this.secondBeam) {
      this.secondCharge = Math.min(LANCE_CHARGE, this.secondCharge + 1)
    } else if (!held) {
      if (this.secondCharge >= LANCE_CHARGE && !this.secondBeam)
        this.shineSecond(true)
      this.secondCharge = 0
    }
  }

  private shineSecond(lance: boolean) {
    this.secondBeam = {
      x: this.secondX,
      y: PLAYER_Y - 10,
      half: lance ? LANCE_HALF : 0,
      pierce: lance,
      helper: false,
      seat: 1,
      hit: lance ? new Set() : undefined,
    }
    const i = plotIndex(this.secondX)
    if (this.snow[i]! > 0) this.snow[i]!--
    this.beamsShone++
    this.sound.play('shoot')
  }

  private get lanceCharge(): number {
    return (
      LANCE_CHARGE -
      (this.mode === 'calendar' ? this.seedProgress.lance * 6 : 0)
    )
  }

  private fire(input: InputFrame) {
    const pressed = input.pressed.a || input.pressed.up
    const held = input.held.a || input.held.up
    if (!this.weather) {
      // Classic Sky: tap or hold to shine, one beam at a time.
      if (this.fireCooldown > 0) this.fireCooldown--
      if (this.beam) return
      if (!pressed && !(held && this.fireCooldown === 0)) return
      this.shine(false)
      this.fireCooldown = AUTOFIRE_COOLDOWN
      return
    }
    // Weather: a tap shines; holding with no beam in the sky charges the Sun Lance, which
    // fires on release. Still one beam at a time, so a charge is a choice.
    if (pressed) {
      this.charge = 0
      if (!this.beam || (this.doubleTicks > 0 && !this.extraBeam)) {
        this.shine(false)
      }
      return
    }
    if (held) {
      if (!this.beam)
        this.charge = Math.min(this.lanceCharge + 30, this.charge + 1)
      if (this.charge === this.lanceCharge) this.sound.play('blip')
      return
    }
    if (this.charge >= this.lanceCharge && !this.beam) this.shine(true)
    this.charge = 0
  }

  private shine(lance: boolean) {
    const lantern =
      this.front.id === 'december-front-2' &&
      [1, 4, 7, 10].some((i) => Math.abs(this.px - plotCenter(i)) < 13)
    const shot: Beam = {
      x: this.px,
      y: PLAYER_Y - 10,
      half: lance ? LANCE_HALF : lantern ? 2 : 0,
      pierce: lance,
      helper: false,
      seat: 0,
      hit: lance ? new Set() : undefined,
    }
    if (this.beam && this.doubleTicks > 0) this.extraBeam = shot
    else this.beam = shot
    if (this.prismShots > 0) {
      this.prismShots--
      for (const offset of [-11, 11]) {
        this.helperBeams.push({
          x: Math.max(4, Math.min(W - 4, this.px + offset)),
          y: PLAYER_Y - 10,
          half: 0,
          pierce: false,
          helper: true,
        })
      }
    }
    const i = plotIndex(this.px)
    if (this.snow[i]! > 0) {
      this.snow[i]!--
      this.floatText('MELTED!', plotCenter(i), GROUND_Y - 22)
    }
    if (this.scarecrow > 0 && this.helperBeams.length < 8) {
      this.helperBeams.push({
        x: this.px < W / 2 ? W - 24 : 24,
        y: PLAYER_Y - 10,
        half: 0,
        pierce: false,
        helper: true,
      })
    }
    this.beamsShone++
    if (lance) {
      this.sparkles.burst(this.px, PLAYER_Y - 10, this.sparkRng, {
        count: 12,
        colours: [RAMPS.gold[4], RAMPS.gold[3], '#ffffff'],
      })
      if (this.sound.playNotes)
        this.sound.playNotes([
          { freq: 440, to: 1760, dur: 0.22, type: 'square', vol: 0.06 },
          { freq: 880, to: 2200, dur: 0.18, type: 'triangle', vol: 0.05 },
        ])
      else this.sound.play('shoot')
    } else this.sound.play('shoot')
  }

  private updateBeams() {
    if (this.beam && !this.advanceBeam(this.beam)) this.beam = null
    if (this.extraBeam && !this.advanceBeam(this.extraBeam)) {
      this.extraBeam = null
    }
    if (this.secondBeam && !this.advanceBeam(this.secondBeam))
      this.secondBeam = null
    this.helperBeams = this.helperBeams.filter((b) => this.advanceBeam(b))
  }

  /** Move a beam up one tick; false once it is spent. */
  private advanceBeam(beam: Beam): boolean {
    // Check every couple of pixels so a fast beam never skips a cloud edge.
    for (let i = 0; i < BEAM_SPEED; i += 2) {
      beam.y -= 2
      if (beam.y < 20) return false
      // Sunny's plain beam nibbles the umbrellas; the lance and the garden's
      // light shine through them.
      if (!beam.pierce && !beam.helper) {
        const hit = this.umbrellaCell(beam.x, beam.y)
        if (hit) {
          this.erode(hit[0], hit[1], 1.6)
          return false
        }
      }
      if (
        !beam.helper &&
        this.plane &&
        Math.abs(beam.x - this.plane.x) < 10 &&
        Math.abs(beam.y - PLANE_Y) < 7
      ) {
        this.collectCourier(this.plane.power)
        this.plane = null
        if (!beam.pierce) return false
      }
      if (!beam.helper && Math.abs(beam.y - KITE_Y) < 7) {
        for (const kite of [...this.kites]) {
          if (Math.abs(beam.x - kite.x) >= 10) continue
          this.hitKite(kite)
          if (!beam.pierce) return false
        }
      }
      const arc = this.rainbowArc
      if (arc && !beam.helper && Math.abs(beam.x - arc.x) <= 26) {
        const dy = Math.sqrt(28 ** 2 - (beam.x - arc.x) ** 2)
        if (Math.abs(beam.y - (arc.y - dy)) < 5) {
          this.rainbowArc = null
          this.prismShots++
          this.floatText('PRISM!', arc.x, arc.y - 38)
          playEventCue(this.sound, 'pickup')
        }
      }
      if (this.boss && this.hitBoss(beam)) return false
      for (const cloud of [...this.clouds]) {
        if (!cloud.alive) continue
        const cx = cloud.x + cloud.w / 2
        if (
          cloud.kind === 'fogVeil' &&
          Math.abs(beam.x - cx) < 25 &&
          Math.abs(beam.y - cloud.y) < 32
        )
          cloud.flash = 90
        if (
          this.front.id === 'september-front-2' &&
          Math.abs(cx - this.moonX()) > 34
        )
          continue
        if (beam.x + beam.half < cloud.x) continue
        if (beam.x - beam.half > cloud.x + cloud.w) continue
        if (beam.y < cloud.y || beam.y > cloud.y + cloud.h) continue
        if (beam.pierce) {
          if (beam.hit?.has(cloud)) continue
          beam.hit?.add(cloud)
          this.cheer(cloud, beam.seat)
          continue
        }
        this.damage(cloud, beam.seat)
        return false
      }
      for (const [j, drop] of this.drops.entries()) {
        if (
          Math.abs(drop.x - beam.x) < 3 + beam.half &&
          Math.abs(drop.y - beam.y) < 5
        ) {
          // A sunbeam evaporates a gloom drop on the way up.
          this.drops.splice(j, 1)
          this.burst(beam.x, beam.y, 4, '#fde68a')
          this.sparkles.burst(beam.x, beam.y, this.sparkRng, {
            count: 3,
            speed: 1,
          })
          if (!beam.pierce) return false
          break
        }
      }
    }
    return true
  }

  /** One beam's worth: a thunderhead shrugs off the first two. */
  private damage(cloud: Cloud, seat?: 0 | 1) {
    cloud.hp--
    if (cloud.hp > 0) {
      cloud.flash = 12
      this.burst(cloud.x + cloud.w / 2, cloud.y + cloud.h / 2, 4, '#fde68a')
      this.sound.play('blip')
      return
    }
    this.cheer(cloud, seat)
  }

  /** A cloud turns happy: points, a smiling cloud, and rain for the plot below. */
  private cheer(cloud: Cloud, seat?: 0 | 1) {
    if (
      this.front.id === 'september-front-2' &&
      Math.abs(cloud.x + cloud.w / 2 - this.moonX()) > 34
    )
      return
    if (cloud.alive && this.mode === 'calendar')
      this.seedProgress.seeds = Math.min(9999, this.seedProgress.seeds + 1)
    for (const [umbrella, owner] of this.captured) {
      if (owner === cloud) {
        this.captured.delete(umbrella)
        this.floatText('COVER FREED!', umbrella.x, UMBRELLA_Y - 10)
      }
    }
    cloud.alive = false
    cloud.hp = 0
    cloud.tell = 0
    const cx = cloud.x + cloud.w / 2
    const swooping = cloud.dive?.phase === 'swoop'
    cloud.dive = null
    const points =
      CLOUD_KINDS[cloud.kind].points * (swooping ? DIVE_MULTIPLIER : 1)
    this.addScore(points, cx, cloud.y)
    this.happies.push({ x: cloud.x, y: cloud.y, life: 60 })
    this.burst(cx, cloud.y + cloud.h / 2, 6, '#fde68a')
    this.sparkles.burst(cx, cloud.y + cloud.h / 2, this.sparkRng, {
      count: 7,
      colours: [RAMPS.gold[4], RAMPS.gold[3], RAMPS.pink[3]],
    })
    this.sound.play('pop')
    if (!this.weather) return
    if (swooping) this.floatText('DOUBLE!', cx, cloud.y - 8)
    this.strikes = this.strikes.filter((s) => s.source !== cloud || s.tell <= 0)
    const waterX =
      this.coop && seat !== undefined
        ? plotCenter(
            seat === 1
              ? Math.max(6, plotIndex(cx))
              : Math.min(5, plotIndex(cx)),
          )
        : cx
    this.water(waterX)
    if (this.authored && this.authoredWave === 5) {
      this.rainbowCheers++
      if (this.rainbowCheers % 4 === 0) {
        this.rainbowArc = {
          x: Math.max(32, Math.min(W - 32, cx)),
          y: 250,
          ticks: 240,
        }
        this.floatText('SHINE THROUGH THE RAINBOW!', cx, 226)
      }
    }
    if (cloud.kind === 'splitter') this.split(cloud)
    if (cloud.kind === 'half') {
      const both = (this.pairs.get(cloud.pair) ?? 0) + 1
      this.pairs.set(cloud.pair, both)
      if (both === 2) {
        this.addScore(SPLIT_PAIR_BONUS, cx, cloud.y - 10)
        this.floatText('PAIR!', cx, cloud.y - 18)
      }
    }
  }

  /** A splitter puff pops into two little puffs that keep its slot. */
  private split(cloud: Cloud) {
    const pair = this.nextPair++
    for (const half of [-1, 1] as const) {
      const spec = CLOUD_KINDS.half
      this.clouds.push({
        ...cloud,
        kind: 'half',
        alive: true,
        hp: spec.hp,
        w: spec.w,
        h: spec.h,
        flash: 0,
        tell: 0,
        tellKind: null,
        dive: null,
        half,
        pair,
      })
    }
    this.layout()
  }

  /** The rain of a cheered cloud waters the plot under `x`. */
  private water(x: number) {
    const result = waterPlot(this.plots, x, this.front.season)
    if (this.weather) this.wateredThisFront.add(result.plot)
    const cx = plotCenter(result.plot)
    if (result.bloomed) {
      this.floatText(HELPER_NAMES[result.bloomed], cx, GROUND_Y - 28)
      this.sparkles.burst(cx, GROUND_Y - 8, this.sparkRng, {
        count: 12,
        colours: RAINBOW,
      })
      playEventCue(this.sound, 'pickup')
    }
    if (result.berry && !this.demo) {
      this.lives++
      this.banner = { text: 'EXTRA SUNNY!', sub: 'STRAWBERRIES', ticks: 90 }
      this.sound.play('extra')
    }
  }

  private hitKite(kite: Kite) {
    const value =
      KITE_VALUES[(this.beamsShone + kite.prizeOffset) % KITE_VALUES.length]!
    this.addScore(value, kite.x, KITE_Y + 10)
    for (let i = 0; i < RAINBOW.length; i++) {
      this.burst(kite.x, KITE_Y, 2, RAINBOW[i]!)
    }
    this.sparkles.burst(kite.x, KITE_Y, this.sparkRng, {
      count: 16,
      colours: RAINBOW,
      speed: 2.2,
    })
    this.kites = this.kites.filter((other) => other !== kite)
    playEventCue(this.sound, 'pickup')
  }

  private updateCourier() {
    if (this.plane) {
      this.plane.x += this.plane.dir * PLANE_SPEED
      if (this.plane.x < -16 || this.plane.x > W + 16) this.plane = null
      return
    }
    if (--this.planeTimer > 0 || this.aliveClouds().length < 8) return
    this.planeTimer = this.level === 8 ? 220 : 650
    const dir = this.rng() < 0.5 ? 1 : -1
    this.plane = {
      x: dir === 1 ? -14 : W + 14,
      dir,
      power: COURIER_POWERS[this.couriersCollected % COURIER_POWERS.length]!,
    }
    playEventCue(this.sound, 'danger')
  }

  private collectCourier(power: CourierPower) {
    this.couriersCollected++
    switch (power) {
      case 'prism':
        this.prismShots += 3
        break
      case 'double':
        this.doubleTicks = COURIER_DURATION
        break
      case 'umbrella-patch':
        for (const umbrella of this.umbrellas) umbrella.cells = umbrellaShape()
        break
      case 'sunglasses':
        this.sunglassesTicks = COURIER_DURATION
        break
      case 'solar-flare': {
        const clouds = this.aliveClouds()
        if (clouds.length) {
          const bottom = Math.max(...clouds.map((c) => c.y + c.h))
          for (const cloud of clouds) {
            if (cloud.y + cloud.h >= bottom - 4) this.cheer(cloud)
          }
        }
        break
      }
    }
    this.floatText(power.toUpperCase().replace('-', ' '), W / 2, 62)
    this.sparkles.burst(W / 2, PLANE_Y, this.sparkRng, {
      count: 18,
      colours: RAINBOW,
    })
    playEventCue(this.sound, 'pickup')
  }

  private aliveClouds(): Cloud[] {
    return this.clouds.filter((c) => c.alive)
  }

  private march() {
    if (--this.stepTimer > 0) return
    const alive = this.aliveClouds()
    if (!alive.length) return
    const total = this.formationSize
    const pace =
      Math.max(
        5,
        levelCurve(this.pressureLevel, GLOOM_CURVES.march) -
          Math.min(6, this.leap * 2),
      ) + (this.mode === 'calendar' ? 8 : 0)
    const hurry = alive.length <= 1
    const count = Math.min(alive.length, total)
    this.stepTimer = hurry
      ? this.mode === 'calendar'
        ? 3
        : 1
      : Math.max(
          1,
          Math.round(1 + (pace * (count - 1)) / Math.max(1, total - 1)),
        )
    this.stepEvery = this.stepTimer
    marchStep(
      this.front.formation,
      this.form,
      alive,
      hurry ? HURRY_STEP_X : STEP_X,
    )
    this.dir = this.form.dir
    this.layout()
    this.frame ^= 1
    if (!this.weather && this.tick - this.lastBeat >= 10) {
      this.lastBeat = this.tick
      this.sound.play('blip')
    }
    // Clouds low enough to touch the umbrellas soak them away.
    const marching = alive.filter((c) => c.dive?.phase !== 'swoop')
    if (!marching.length) return
    const bottom = Math.max(...marching.map((c) => c.y + c.h))
    if (bottom >= UMBRELLA_Y) {
      for (const cloud of marching) this.soak(cloud.x, cloud.y)
    }
    if (bottom >= PLAYER_Y - 6) this.invaded()
  }

  private invaded() {
    this.frontHit = true
    this.lives--
    this.dead = DEATH_TICKS
    this.burst(this.px, PLAYER_Y, 16, '#94a3b8')
    this.banner = { text: 'THE GLOOM LANDED', sub: 'REGROUPING', ticks: 100 }
    this.sound.play('die')
    this.regroup()
  }

  // --- the weather's clouds: tells and dives ------------------------------------

  private updateClouds() {
    if (this.windTicks > 0) this.windTicks--
    for (const cloud of this.clouds) {
      if (!cloud.alive) continue
      if (cloud.flash > 0) cloud.flash--
      if (cloud.tell > 0 && --cloud.tell === 0 && cloud.kind === 'windSock') {
        this.windTicks = WIND_TICKS
        this.windDirection = cloud.x + cloud.w / 2 < W / 2 ? 1 : -1
        this.floatText('WIND!', cloud.x + cloud.w / 2, cloud.y - 12)
        playEventCue(this.sound, 'danger')
      } else if (
        cloud.tell === 0 &&
        cloud.kind === 'tractor' &&
        cloud.tellKind
      ) {
        cloud.tellKind = null
        const free = this.umbrellas.filter(
          (u) => !this.captured.has(u) && u.cells.some(Boolean),
        )
        const nearest = free.sort(
          (a, b) => Math.abs(a.x + 22 - cloud.x) - Math.abs(b.x + 22 - cloud.x),
        )[0]
        if (nearest && ![...this.captured.values()].includes(cloud)) {
          this.captured.set(nearest, cloud)
          this.floatText('UMBRELLA CAPTURED!', cloud.x, cloud.y + 20)
        }
      } else if (cloud.tell === 0 && cloud.tellKind) {
        this.drops.push(
          newDrop(
            cloud.tellKind,
            cloud.x + cloud.w / 2,
            cloud.y + cloud.h,
            this.dropSpeed(),
          ),
        )
        cloud.tellKind = null
      }
    }
    this.updateDives()
  }

  private updateDives() {
    const diving = this.clouds.find((c) => c.alive && c.dive)
    if (!diving && --this.diveTimer <= 0) {
      this.diveTimer = Math.round(
        levelCurve(this.pressureLevel, GLOOM_CURVES.diveEvery),
      )
      const ready = this.clouds.filter(
        (c) => c.alive && c.kind === 'diver' && c.tell === 0,
      )
      if (ready.length) {
        const diver = ready[Math.floor(this.rng() * ready.length)]!
        diver.dive = { phase: 'tell', t: DIVE_TELL, targetX: 0 }
      }
    }
    if (!diving?.dive) return
    const dive = diving.dive
    if (dive.phase === 'tell') {
      if (--dive.t > 0) return
      dive.phase = 'swoop'
      dive.t = 0
      dive.targetX = this.px
      playEventCue(this.sound, 'danger')
    }
    dive.t++
    const p = swoopPoint(diving, dive)
    diving.x = p.x
    diving.y = p.y
    const cx = diving.x + diving.w / 2
    const cy = diving.y + diving.h / 2
    if (
      (Math.abs(cx - this.px) < diving.w / 2 + PLAYER_HALF - 2 ||
        (this.coop &&
          Math.abs(cx - this.secondX) < diving.w / 2 + PLAYER_HALF - 2)) &&
      Math.abs(cy - PLAYER_Y) < diving.h / 2 + 5
    ) {
      diving.dive = null
      this.layout()
      this.playerHit()
      return
    }
    if (dive.t >= SWOOP_TICKS) {
      diving.dive = null
      diving.x = diving.hx
      diving.y = diving.hy
    }
  }

  // --- drops ----------------------------------------------------------------------

  private dropSpeed(): number {
    const cap =
      levelCurve(this.pressureLevel, GLOOM_CURVES.dropSpeed) +
      Math.min(1.2, this.leap * 0.2)
    return cap * (0.75 + this.rng() * 0.25)
  }

  private updateDrops() {
    if (this.sunglassesTicks === 0 || this.tick % 2 === 0) {
      for (const drop of this.drops) {
        stepDrop(drop, this.px)
        if (this.windTicks > 0) {
          const drift = this.windDirection * WIND_SPEED
          drop.x += drift
          drop.x0 += drift
        }
      }
    }
    this.drops = this.drops.filter((drop) => this.dropAlive(drop))
    if (this.dead > 0) return
    if (--this.dropTimer > 0) return
    this.dropTimer = Math.round(
      levelCurve(this.pressureLevel, GLOOM_CURVES.dropEvery),
    )
    const maxDrops = Math.round(
      levelCurve(this.pressureLevel, GLOOM_CURVES.maxDrops),
    )
    if (
      this.boss &&
      this.boss.phase !== 2 &&
      !(this.boss.kind === 'gloom' && this.boss.phase === 1)
    )
      return
    if (this.weather) this.weatherDrop(maxDrops)
    else this.classicDrop(maxDrops)
  }

  /** Where a drop meets the ground, an umbrella, a vine or Sunny; false once it is gone. */
  private dropAlive(drop: Drop): boolean {
    if (drop.x < -4 || drop.x > W + 4 || drop.y < -10) return false
    if (drop.y > GROUND_Y) {
      if (drop.kind === 'snow') {
        const i = plotIndex(drop.x)
        this.snow[i] = Math.min(3, this.snow[i]! + 1)
        return false
      }
      if (drop.kind === 'hail' && !drop.bounced) {
        drop.y = GROUND_Y
        bounceHail(drop)
        this.landed(drop.x)
        this.burst(drop.x, GROUND_Y, 3, '#cfe9ff')
        return true
      }
      this.burst(drop.x, GROUND_Y, 2, '#7c3aed')
      this.landed(drop.x)
      return false
    }
    const hit = this.umbrellaCell(drop.x, drop.y + 3)
    if (hit) {
      if (drop.kind === 'hail' && !drop.bounced) {
        this.erode(hit[0], hit[1], 1.2)
        bounceHail(drop)
        drop.y -= 3
        return true
      }
      this.erode(hit[0], hit[1], 1.8)
      return false
    }
    if (this.weather && this.vineCatch(drop.x, drop.y + 3)) return false
    if (
      (Math.abs(drop.x - this.px) < PLAYER_HALF ||
        (this.coop && Math.abs(drop.x - this.secondX) < PLAYER_HALF)) &&
      drop.y + 3 > PLAYER_Y - 6 &&
      drop.y < PLAYER_Y + 6
    ) {
      this.playerHit()
      return false
    }
    return true
  }

  /** A gloom drop reached the garden: the plot it fell on wilts a little. */
  private landed(x: number) {
    if (!this.weather) return
    if (
      this.mode === 'calendar' &&
      this.front.id === 'july-front-2' &&
      Math.abs(x - W / 2) <= PICNIC_HALF &&
      this.picnicHearts > 0
    ) {
      this.picnicHearts--
      this.floatText('PICNIC SOAKED!', W / 2, GROUND_Y - 35)
    }
    if (this.scarecrow > 0 && Math.abs(x - W / 2) < 25) {
      this.scarecrow--
      this.floatText('SCARECROW SOAKED!', W / 2, GROUND_Y - 22)
    }
    const { plot, wilted } = wiltPlot(this.plots, x)
    if (wilted) {
      this.floatText('WILTED', plotCenter(plot), GROUND_Y - 22)
      this.burst(plotCenter(plot), GROUND_Y - 4, 6, RAMPS.earth[3])
    }
  }

  /** Today's rule: a third of the drops come from the column over Sunny. */
  private classicDrop(maxDrops: number) {
    if (this.drops.length >= maxDrops) return
    const alive = this.aliveClouds()
    if (!alive.length) return
    let col: number
    if (this.rng() < 0.34) {
      col = alive.reduce((best, c) => {
        const d = Math.abs(c.x + CLOUD_W / 2 - this.px)
        const bd = Math.abs(best.x + CLOUD_W / 2 - this.px)
        return d < bd ? c : best
      }).col
    } else {
      col = alive[Math.floor(this.rng() * alive.length)]!.col
    }
    const lowest = alive
      .filter((c) => c.col === col)
      .reduce((a, b) => (b.row > a.row ? b : a))
    this.drops.push(
      newDrop(
        'straight',
        lowest.x + CLOUD_W / 2,
        lowest.y + CLOUD_H,
        this.dropSpeed(),
      ),
    )
  }

  /** Weather: a cloud is picked as Classic Sky picks a column; what falls depends on the cloud. */
  private weatherDrop(maxDrops: number) {
    const pending = this.clouds.filter((c) => c.alive && c.tell > 0).length
    if (this.drops.length + pending >= maxDrops) return
    const shooters = this.clouds.filter(
      (c) =>
        c.alive &&
        !c.dive &&
        c.tell === 0 &&
        c.x >= 0 &&
        c.x + c.w <= W &&
        c.y + c.h < PLAYER_Y - 40,
    )
    if (!shooters.length) return
    let shooter: Cloud
    if (this.rng() < 0.34) {
      const gap = (c: Cloud) => Math.abs(c.x + c.w / 2 - this.px)
      const near = Math.min(...shooters.map(gap))
      shooter = shooters
        .filter((c) => gap(c) <= near + 4)
        .reduce((a, b) => (b.y > a.y ? b : a))
    } else {
      shooter = shooters[Math.floor(this.rng() * shooters.length)]!
    }
    const x = shooter.x + shooter.w / 2
    switch (shooter.kind) {
      case 'tractor':
        shooter.tell = 48
        shooter.tellKind = 'straight'
        return
      case 'snowCloud':
        shooter.tell = 30
        shooter.tellKind = 'snow'
        return
      case 'sleetCloud':
        shooter.tell = 25
        shooter.tellKind = 'sleet'
        return
      case 'windSock':
        shooter.tell = WIND_TELL
        return
      case 'drizzler':
        shooter.tell = DRIZZLE_TELL
        shooter.tellKind = 'drizzle'
        return
      case 'hailer':
        shooter.tell = HAIL_TELL
        shooter.tellKind = 'hail'
        return
      case 'thunderhead':
        if (!this.strikes.length) {
          this.strikes.push({
            x: Math.round(x),
            tell: STRIKE_TELL,
            flash: 0,
            source: shooter,
            stopY: GROUND_Y,
          })
          playEventCue(this.sound, 'danger')
          return
        }
        break
    }
    this.drops.push(
      newDrop(
        rainKind(this.front.rain, this.rng()),
        x,
        shooter.y + shooter.h,
        this.dropSpeed(),
      ),
    )
  }

  /** Lightning: the column glows, then the bolt falls to the first thing in its way. */
  private updateStrikes() {
    for (const strike of this.strikes) {
      if (strike.tell > 0) {
        if (--strike.tell === 0) this.strike(strike)
      } else strike.flash--
    }
    this.strikes = this.strikes.filter((s) => s.tell > 0 || s.flash > 0)
  }

  private strike(s: ActiveStrike) {
    s.flash = STRIKE_FLASH
    playEventCue(this.sound, 'impact')
    // The highest umbrella cell under the bolt takes it.
    for (let y = UMBRELLA_Y; y < UMBRELLA_Y + UMB_ROWS * UMB_CELL; y++) {
      for (let dx = -STRIKE_HALF; dx <= STRIKE_HALF; dx += 2) {
        const hit = this.umbrellaCell(s.x + dx, y)
        if (!hit) continue
        this.erode(hit[0], hit[1], 2.2)
        s.stopY = y
        return
      }
    }
    for (let dx = -STRIKE_HALF; dx <= STRIKE_HALF; dx += 2) {
      if (this.vineCatch(s.x + dx, VINE_Y + 1)) {
        s.stopY = VINE_Y
        return
      }
    }
    s.stopY = GROUND_Y
    this.landed(s.x)
    if (
      Math.abs(s.x - this.px) < STRIKE_HALF + PLAYER_HALF ||
      (this.coop && Math.abs(s.x - this.secondX) < STRIKE_HALF + PLAYER_HALF)
    )
      this.playerHit()
  }

  private playerHit() {
    if (this.dead > 0) return
    this.frontHit = true
    this.secondBeam = null
    this.secondCharge = 0
    this.lives--
    this.dead = DEATH_TICKS
    this.beam = null
    this.extraBeam = null
    this.charge = 0
    this.burst(this.px, PLAYER_Y, 18, '#facc15')
    this.burst(this.px, PLAYER_Y, 10, '#7c3aed')
    this.sound.play('die')
    if (this.lives > 0) {
      this.banner = { text: 'SUNNY GOT SOAKED', ticks: 90 }
    }
  }

  // --- the garden -----------------------------------------------------------------

  private updateGarden() {
    this.plots.forEach((plot, i) => {
      if (!plot.helper) return
      const cx = plotCenter(i)
      switch (plot.helper) {
        case 'sunflower':
          if (--plot.timer > 0) return
          plot.timer = HELPER_TICKS.sunflower
          this.helperBeams.push({
            x: cx,
            y: GROUND_Y - 14,
            half: 1,
            pierce: false,
            helper: true,
          })
          this.sparkles.burst(cx, GROUND_Y - 12, this.sparkRng, {
            count: 5,
            colours: [RAMPS.gold[4], RAMPS.gold[3]],
          })
          return
        case 'beehive': {
          if (plot.timer > 0) {
            plot.timer--
            return
          }
          const near = this.drops.filter(
            (d) => d.y > UMBRELLA_Y - 70 && Math.abs(d.x - cx) < 72,
          )
          if (!near.length) return
          const drop = near.reduce((a, b) => (b.y > a.y ? b : a))
          this.drops.splice(this.drops.indexOf(drop), 1)
          this.bees.push({
            x: cx,
            y: GROUND_Y - 8,
            tx: drop.x,
            ty: drop.y,
            t: 0,
          })
          this.burst(drop.x, drop.y, 3, RAMPS.gold[3])
          plot.timer = HELPER_TICKS.beehive
          return
        }
        case 'pumpkin': {
          if (--plot.timer > 0) return
          const target = this.clouds.some(
            (c) =>
              c.alive && Math.abs(c.x + c.w / 2 - cx) <= PUMPKIN_HALF + c.w / 2,
          )
          if (!target) {
            plot.timer = 10
            return
          }
          this.helperBeams.push({
            x: cx,
            y: GROUND_Y - 8,
            half: PUMPKIN_HALF,
            pierce: true,
            helper: true,
            pumpkin: true,
            hit: new Set(),
          })
          spendPumpkin(plot)
          this.floatText('PUMPKIN UP!', cx, GROUND_Y - 30)
          playEventCue(this.sound, 'impact')
          return
        }
        case 'beanVine':
          if (--plot.timer > 0) return
          plot.timer = HELPER_TICKS.vineRegrow
          {
            const gap = plot.vine.indexOf(false)
            if (gap >= 0) plot.vine[gap] = true
          }
          return
        default:
      }
    })
  }

  /** A bean vine's canopy catches a drop at (x, y): true if a leaf took it. */
  private vineCatch(x: number, y: number): boolean {
    if (y < VINE_Y || y >= VINE_Y + 4) return false
    const i = plotIndex(x)
    const plot = this.plots[i]!
    if (plot.helper !== 'beanVine') return false
    const left = plotCenter(i) - VINE_CELLS
    const c = Math.floor((x - left) / 2)
    if (c < 0 || c >= VINE_CELLS) return false
    const r = Math.floor((y - VINE_Y) / 2)
    const index = r * VINE_CELLS + c
    if (!plot.vine[index]) return false
    plot.vine[index] = false
    this.burst(x, y, 3, RAMPS.leaf[3])
    return true
  }

  private updateKite() {
    if (this.kites.length) {
      for (const kite of this.kites) kite.x += kite.dir * 1.2
      this.kites = this.kites.filter(
        (kite) => kite.x >= -16 && kite.x <= W + 16,
      )
      return
    }
    if (--this.kiteTimer > 0) return
    this.kiteTimer = Math.round(levelCurve(this.level, GLOOM_CURVES.kiteEvery))
    if (this.aliveClouds().length < 8) return
    const dir = this.rng() < 0.5 ? 1 : -1
    this.kites =
      this.authored && this.front.id === 'may-front-2'
        ? [0.15, 0.5, 0.85].map((fraction, index) => ({
            x: W * (dir === 1 ? fraction : 1 - fraction),
            dir,
            prizeOffset: index * 4,
          }))
        : [{ x: dir === 1 ? -14 : W + 14, dir, prizeOffset: 0 }]
    playEventCue(this.sound, 'danger')
  }

  private clearWave() {
    this.secondBeam = null
    this.secondCharge = 0
    if (this.authored && this.authoredWave <= 36) {
      const mask =
        (this.frontHit ? 0 : 1) |
        (this.wateredThisFront.size === PLOTS ? 2 : 0) |
        (this.frontTicks <= 60 * 80 ? 4 : 0)
      const i = this.authoredWave - 1
      this.medals[i] = this.medals[i]! | mask
      if (!this.demo) {
        // Forecast medals belong to the player, not to the active mode.
        // Preserve the season checkpoint, or start a fresh calendar if none exists.
        const run = this.save?.run ?? {
          wave: 1 as const,
          score: 0,
          lives: START_LIVES,
        }
        this.save = { v: 1, run: { ...run, medals: [...this.medals] } }
      }
    }
    this.cleared++
    this.waveClear = WAVE_CLEAR_TICKS
    this.drops = []
    this.strikes = []
    this.helperBeams = []
    this.beam = null
    this.extraBeam = null
    this.charge = 0
    this.kites = []
    this.plane = null
    this.addScore(100 * this.level, W / 2, 150)
    if (
      this.mode === 'calendar' &&
      this.level <= 36 &&
      this.level % 3 === 2 &&
      this.umbrellas.every(
        (u) => u.cells.some(Boolean) && !this.captured.has(u),
      )
    ) {
      const bit = 1 << Math.floor((this.level - 1) / 3)
      if (!(this.charms & bit)) this.floatText('SUN CHARM!', W / 2, 122)
      this.charms |= bit
    }
    if (this.mode === 'calendar' && this.level === 2) {
      if (this.wateredThisFront.size >= 5) {
        this.addScore(500, W / 2, 162)
        this.floatText('FIRST SHOOTS!', W / 2, 144)
      }
    }
    if (
      this.mode === 'calendar' &&
      this.front.id === 'july-front-2' &&
      this.picnicHearts > 0
    ) {
      this.addScore(this.picnicHearts * 250, W / 2, 162)
      this.floatText('PICNIC SAVED!', W / 2, 144)
    }
    if (
      this.mode === 'calendar' &&
      this.front.id === 'january-front-2' &&
      this.snow.every((n) => n === 0)
    ) {
      this.addScore(1000, W / 2, 162)
      this.floatText('EVERY PLOT THAWED!', W / 2, 144)
    }
    if (!this.weather && this.cleared <= 11) {
      // The new flower pops up in the garden.
      this.sparkles.burst(
        92 + (this.cleared - 1) * 12,
        GROUND_Y - 6,
        this.sparkRng,
        { count: 12, colours: RAINBOW },
      )
    }
    this.banner = {
      text: 'SKY CLEARED!',
      sub: 'THE GARDEN GETS RAIN',
      ticks: WAVE_CLEAR_TICKS,
    }
    playEventCue(this.sound, 'victory')
  }

  // --- seasonal bosses ---------------------------------------------------------

  private startBoss() {
    this.boss = {
      kind:
        this.level === 9
          ? 'mother'
          : this.level === 18
            ? 'rex'
            : this.level === 27
              ? 'twister'
              : 'gloom',
      phase: 1,
      ticks: 0,
      nodes: this.level === 27 ? [2, 2, 2, 2, 2, 2] : [3, 3, 3],
      heart: 6,
    }
    this.clouds = []
    this.drops = []
    this.strikes = []
    this.beam = null
    this.extraBeam = null
    this.helperBeams = []
    this.charge = 0
    this.banner = {
      text: {
        mother: 'APRIL SHOWER MOTHER',
        rex: 'CUMULONIMBUS REX',
        twister: 'THE LEAF TWISTER',
        gloom: 'THE GLOOM FRONT',
      }[this.boss.kind],
      sub: {
        mother: 'SHINE ON THE THREE SPOUTS',
        rex: 'DODGE THE WALKING LIGHTNING',
        twister: 'BREAK THE ORBITING LEAVES',
        gloom: 'CHEER THE THREE-ROW WALL',
      }[this.boss.kind],
      ticks: 150,
    }
    if (this.boss.kind === 'gloom') {
      this.front = {
        ...this.front,
        formation: {
          kind: 'grid',
          cols: 11,
          cellW: 22,
          rows: [
            ['thunderhead', 'tractor', 'snowCloud', 'anvil'],
            ['hailer', 'windSock', 'sleetCloud', 'splitter'],
            ['diver', 'fogVeil', 'drizzler', 'puff', 'grump'],
          ],
        },
      }
      this.spawnBossClouds(formationSlots(this.front.formation))
    }
    playEventCue(this.sound, 'danger')
  }

  private twisterX() {
    const b = this.boss!
    return b.phase === 3
      ? 30 + Math.min(W - 60, b.ticks * 0.42)
      : W / 2 + Math.sin(b.ticks / 95) * 47
  }

  private bossTargets(): BossTarget[] {
    const b = this.boss
    if (!b) return []
    if (b.kind === 'gloom')
      return b.phase === 1
        ? []
        : [
            {
              x: W / 2,
              y: b.phase === 2 ? 108 : 82,
              half: 22,
              index: -1,
            },
          ]
    if (b.phase === 2 || (b.phase === 3 && b.kind === 'mother')) return []
    if (b.kind === 'twister') {
      if (b.phase === 3)
        return [{ x: this.twisterX(), y: PLAYER_Y - 18, half: 13, index: -1 }]
      return b.nodes.flatMap((hp, index) => {
        const angle = b.ticks / 54 + (index * Math.PI) / 3
        return hp > 0
          ? [
              {
                x: this.twisterX() + Math.cos(angle) * 37,
                y: 110 + Math.sin(angle) * 32,
                half: 10,
                index,
              },
            ]
          : []
      })
    }
    if (b.phase === 3 && b.nodes.every((hp) => hp === 0))
      return [{ x: W / 2, y: 80, half: 14, index: -1 }]
    return b.nodes.flatMap((hp, index) =>
      hp > 0 ? [{ x: 64 + index * 80, y: 104, half: 18, index }] : [],
    )
  }

  private hitBoss(beam: Beam): boolean {
    const b = this.boss
    if (!b || (b.phase === 2 && b.kind !== 'gloom')) return false
    for (const target of this.bossTargets()) {
      if (
        Math.abs(beam.x - target.x) > beam.half + target.half ||
        Math.abs(beam.y - target.y) > 8
      )
        continue
      if (target.index < 0) b.heart--
      else b.nodes[target.index]!--
      this.burst(target.x, target.y, 8, RAMPS.gold[4])
      this.sound.play('pop')
      if (b.phase === 1 && b.nodes.every((hp) => hp === 0))
        this.startBossGusts()
      else if (b.kind === 'gloom' && b.phase === 2 && b.heart <= 0)
        this.bloomFinale()
      else if (b.phase === 3 && b.heart <= 0) this.finishBoss()
      return true
    }
    return false
  }

  private startBossGusts() {
    const b = this.boss!
    b.phase = 2
    b.ticks = 0
    if (b.kind === 'gloom') {
      b.heart = 10
      this.clouds = []
      this.drops = []
      this.strikes = []
      this.banner = {
        text: 'THE STORM OPENS',
        sub: 'WATCH THE RAIN PATTERNS',
        ticks: 100,
      }
      return
    }
    const kind: CloudKind =
      b.kind === 'mother'
        ? 'splitter'
        : b.kind === 'twister'
          ? 'tractor'
          : 'diver'
    const slots = formationSlots(this.front.formation).filter(
      (slot) => slot.row === 0,
    )
    this.spawnBossClouds(
      slots.filter((_, i) => i % 2 === 1).map((slot) => ({ ...slot, kind })),
    )
    if (b.kind === 'twister') {
      const owners = this.aliveClouds()
      this.umbrellas.forEach((u, i) => {
        const owner = owners[i % owners.length]
        if (owner) this.captured.set(u, owner)
      })
    }
    this.diveTimer = 35
    this.banner = {
      text:
        b.kind === 'mother'
          ? 'SPLITTER SHOWER'
          : b.kind === 'twister'
            ? 'UMBRELLA WHIRL'
            : 'ANVIL GUSTS',
      sub: b.kind === 'twister' ? 'CHEER THE CAPTORS' : 'CHEER EVERY CLOUD',
      ticks: 100,
    }
  }

  private spawnBossClouds(slots: ReturnType<typeof formationSlots>) {
    this.clouds = slots.map((slot) => {
      const kind = slot.kind
      const spec = CLOUD_KINDS[kind]
      return {
        kind,
        col: slot.col,
        row: slot.row,
        alive: true,
        hp: spec.hp,
        x: 0,
        y: 0,
        w: spec.w,
        h: spec.h,
        hx: 0,
        hy: 0,
        flash: 0,
        tell: 0,
        tellKind: null,
        dive: null,
        half: 0,
        pair: -1,
      }
    })
    this.formationSize = this.clouds.length
    this.regroup()
  }

  private updateBoss() {
    const b = this.boss!
    b.ticks++
    if (b.kind === 'gloom') {
      this.updateGloomBoss(b)
      return
    }
    if (b.phase === 2) {
      this.march()
      if (this.dead > 0) return
      this.updateClouds()
      if (this.dead > 0) return
      if (this.aliveClouds().length === 0) {
        b.phase = 3
        b.ticks = 0
        b.nodes = b.kind === 'rex' ? [2, 2, 2] : [0, 0, 0]
        if (b.kind === 'twister') b.heart = 5
        this.drops = []
        this.strikes = []
        this.banner = {
          text:
            b.kind === 'mother'
              ? 'HOLD FOR THE SUNBURST'
              : b.kind === 'twister'
                ? 'CHEER THE MOVING EYE'
                : 'OPEN THE ANVIL',
          sub:
            b.kind === 'mother' ? 'KEEP SUNNY DRY' : 'CHEER THE GLOWING HEART',
          ticks: 110,
        }
      }
    } else if (b.kind === 'twister') {
      if (b.ticks % 65 === 0)
        this.drops.push(newDrop('sleet', this.twisterX(), 115, 2.5))
      if (b.phase === 3 && b.ticks > 560) {
        this.playerHit()
        b.ticks = 0
      }
    } else if (b.kind === 'mother') {
      if (b.phase === 3 && b.ticks % 120 === 0) {
        for (const i of [1, 4, 6, 9]) this.water(plotCenter(i))
        if (b.ticks >= 720) {
          this.sparkles.burst(W / 2, GROUND_Y - 30, this.sparkRng, {
            count: 40,
            colours: RAINBOW,
          })
          this.finishBoss()
          return
        }
      }
      if (b.ticks % 48 === 0) {
        const y = b.phase === 3 ? 110 + Math.min(105, b.ticks / 7) : 112
        for (let i = 0; i < 3; i++) {
          if (b.phase === 1 && !b.nodes[i]) continue
          const x = 64 + i * 80 + Math.sin(b.ticks / 65 + i) * 22
          this.drops.push(newDrop('drizzle', x, y, 2.2))
        }
      }
    } else if (b.phase === 1 && b.ticks % 90 === 1) {
      const x = 24 + (Math.floor(b.ticks / 90) % 7) * 40
      this.strikes.push({
        x,
        tell: STRIKE_TELL,
        flash: 0,
        source: null,
        stopY: GROUND_Y,
      })
      playEventCue(this.sound, 'danger')
    } else if (b.phase === 3 && b.ticks % 54 === 0) {
      for (const x of [48, 144, 240])
        this.drops.push(newDrop('hail', x, 110, 2.8))
    }
    this.updateDrops()
    this.updateStrikes()
    if (this.dead === 0) this.updateGarden()
  }

  private updateGloomBoss(b: SeasonBoss) {
    if (b.phase === 1) {
      this.march()
      if (this.dead > 0) return
      this.updateClouds()
      if (this.aliveClouds().length === 0) this.startBossGusts()
    } else if (b.phase === 2 && b.ticks % 60 === 1) {
      const kinds = ['straight', 'drizzle', 'hail', 'sleet', 'snow'] as const
      const index = Math.floor(b.ticks / 60) % 6
      if (index === 5) {
        this.strikes.push({
          x: this.px,
          tell: STRIKE_TELL,
          flash: 0,
          source: null,
          stopY: GROUND_Y,
        })
      } else {
        for (const x of [48, 144, 240])
          this.drops.push(newDrop(kinds[index]!, x, 120, 2.4))
      }
    } else if (b.phase === 3 && b.ticks % 60 === 0) {
      b.heart--
      this.sparkles.burst(W / 2, 82, this.sparkRng, {
        count: 12,
        colours: RAINBOW,
      })
      if (b.heart <= 0) {
        this.finishBoss()
        return
      }
    }
    this.updateDrops()
    this.updateStrikes()
    if (this.dead === 0) this.updateGarden()
  }

  private bloomFinale() {
    const b = this.boss!
    b.phase = 3
    b.ticks = 0
    b.heart = 10
    this.drops = []
    this.strikes = []
    this.snow.fill(0)
    this.captured.clear()
    this.plots = newGarden()
    for (let i = 0; i < PLOTS; i++)
      for (let j = 0; j < BLOOM_AT; j++) waterPlot(this.plots, plotCenter(i), 0)
    this.banner = {
      text: 'THE GARDEN BLOOMS!',
      sub: 'HELP SUNNY SHINE',
      ticks: 150,
    }
  }

  private beginEnding(festival: boolean) {
    this.ending = { festival, ticks: 0 }
    this.seedShed = null
    this.dead = 0
    this.front = calendarFront(1)
    this.clouds = []
    this.boss = null
    this.drops = []
    this.strikes = []
    this.helperBeams = []
    this.beam = null
    this.extraBeam = null
    this.snow.fill(0)
    this.captured.clear()
    this.plane = null
    this.kites = []
    this.banner = null
    this.plots = newGarden()
    for (let i = 0; i < PLOTS; i++)
      for (let j = 0; j < BLOOM_AT; j++) waterPlot(this.plots, plotCenter(i), 0)
    if (!this.demo)
      this.save = {
        v: 1,
        run: {
          wave: 1,
          score: 0,
          lives: START_LIVES,
          shed: { ...this.seedProgress },
          leap: Math.min(20, this.leap + 1),
          ...(this.medals.some(Boolean) ? { medals: [...this.medals] } : {}),
        },
      }
    playEventCue(this.sound, 'victory')
  }

  private finishBoss() {
    const b = this.boss!
    this.addScore(2000, W / 2, 150)
    this.boss = null
    this.drops = []
    this.strikes = []
    this.beam = null
    this.extraBeam = null
    this.helperBeams = []
    if (b.kind === 'gloom') {
      if (this.charms === 4095) this.startWave(37)
      else this.beginEnding(false)
      return
    }
    this.seedShed = {
      cursor: 0,
      next: this.level + 1,
      message:
        b.kind === 'mother'
          ? 'SPRING SUNBURST!'
          : b.kind === 'twister'
            ? 'TWISTER CALMED!'
            : 'REX CHEERED!',
    }
    playEventCue(this.sound, 'victory')
  }

  private updateSeedShed(input: InputFrame) {
    const shop = this.seedShed!
    const n = SEED_SHELF.length + 1
    if (
      input.pressed.start ||
      input.pressed.b ||
      (input.pressed.a && shop.cursor === n - 1)
    ) {
      this.seedShed = null
      this.startWave(shop.next)
      return
    }
    if (input.pressed.down || input.pressed.right) {
      shop.cursor = (shop.cursor + 1) % n
      return
    }
    if (input.pressed.up || input.pressed.left) {
      shop.cursor = (shop.cursor + n - 1) % n
      return
    }
    if (!input.pressed.a) return
    const item = SEED_SHELF[shop.cursor]!
    const p = this.seedProgress
    const count =
      item.key === 'life'
        ? this.lives
        : item.key === 'hint'
          ? Number(p.hint)
          : p[item.key]
    if (count >= item.max) {
      shop.message = 'ALREADY MAXED'
      return
    }
    if (p.seeds < item.cost) {
      shop.message = 'NOT ENOUGH SEEDS'
      return
    }
    p.seeds -= item.cost
    if (item.key === 'life') this.lives++
    else if (item.key === 'hint') p.hint = true
    else p[item.key]++
    shop.message =
      item.key === 'hint'
        ? 'KEEP FOUR UMBRELLAS ON SPECIAL FRONTS'
        : 'PLANTED FOR THE NEXT SEASON!'
    playEventCue(this.sound, 'pickup')
  }

  private renderSeedShed(g: CanvasRenderingContext2D) {
    const shop = this.seedShed!
    const p = this.seedProgress
    g.fillStyle = rgba(INK, 0.9)
    g.fillRect(0, 0, W, H)
    hudPanel(g, 12, 40, W - 24, 304)
    drawText(g, 'THE SEED SHED', W / 2, 53, {
      scale: 2,
      align: 'center',
      color: RAMPS.gold[4],
      outline: INK,
    })
    drawText(g, `${p.seeds} SEEDS`, W / 2, 76, {
      align: 'center',
      color: RAMPS.leaf[4],
      outline: INK,
    })
    SEED_SHELF.forEach((item, i) => {
      const count =
        item.key === 'life'
          ? this.lives
          : item.key === 'hint'
            ? Number(p.hint)
            : p[item.key]
      const on = i === shop.cursor
      const y = 100 + i * 32
      if (on) hudPanel(g, 20, y - 4, W - 40, 20, RAMPS.teal)
      drawText(g, `${on ? '> ' : ''}${item.name}`, 26, y, {
        color: count >= item.max ? RAMPS.steel[3] : '#ffffff',
        outline: INK,
      })
      drawText(g, count >= item.max ? 'MAX' : `${item.cost}`, W - 26, y, {
        align: 'right',
        color: RAMPS.gold[4],
        outline: INK,
      })
    })
    drawText(
      g,
      shop.cursor === SEED_SHELF.length ? '> NEXT SEASON' : 'NEXT SEASON',
      W / 2,
      265,
      {
        align: 'center',
        color: RAMPS.gold[4],
        outline: INK,
      },
    )
    drawText(g, shop.message, W / 2, 287, {
      align: 'center',
      color: RAMPS.leaf[4],
      outline: INK,
    })
    drawText(g, 'UP/DOWN  A: BUY  START: GO', W / 2, 320, {
      align: 'center',
      color: RAMPS.steel[3],
      outline: INK,
    })
  }

  private renderBoss(g: CanvasRenderingContext2D) {
    const b = this.boss!
    const y =
      b.kind === 'mother' && b.phase === 3
        ? 80 + Math.min(105, b.ticks / 7)
        : 64
    const bx = b.kind === 'twister' ? this.twisterX() : W / 2
    if (b.kind === 'twister') {
      const bottom = b.phase === 3 ? PLAYER_Y - 22 : 150
      for (let i = 0; i < 12; i++) {
        const angle = b.ticks / 15 + i * 1.5
        const width = 35 - i * 2
        g.fillStyle = RAINBOW[i % RAINBOW.length]!
        g.fillRect(bx + Math.cos(angle) * width, bottom - 76 + i * 6, 7, 3)
      }
    } else if (b.kind === 'gloom') {
      for (const x of [40, 94, 144, 194, 248])
        drawCloud(g, x, y, 42, RAMPS.steel)
    } else drawCloud(g, bx, y, 43, RAMPS.steel)
    drawText(
      g,
      {
        mother: 'SHOWER MOTHER',
        rex: 'REX',
        twister: 'LEAF TWISTER',
        gloom: 'GLOOM FRONT',
      }[b.kind],
      bx,
      y,
      {
        align: 'center',
        color: RAMPS.gold[4],
        outline: INK,
      },
    )
    for (const target of this.bossTargets()) {
      g.fillStyle = INK
      g.fillRect(target.x - target.half, target.y - 8, target.half * 2, 16)
      g.fillStyle = target.index < 0 ? RAMPS.gold[3] : RAMPS.teal[2]
      g.fillRect(
        target.x - target.half + 2,
        target.y - 6,
        target.half * 2 - 4,
        12,
      )
      drawText(
        g,
        String(target.index < 0 ? b.heart : b.nodes[target.index]),
        target.x,
        target.y - 3,
        {
          align: 'center',
          color: '#ffffff',
          outline: INK,
        },
      )
    }
    if (b.kind === 'mother' && b.phase === 3) {
      drawText(
        g,
        'SUNBURST ' + Math.max(0, Math.ceil((720 - b.ticks) / 60)),
        W / 2,
        128,
        {
          align: 'center',
          color: RAMPS.gold[4],
          outline: INK,
        },
      )
    }
  }

  // --- umbrellas ----------------------------------------------------------------

  private umbrellaCell(x: number, y: number): [Umbrella, number] | null {
    if (this.authored && this.authoredWave === 11) return null
    if (y < UMBRELLA_Y || y >= UMBRELLA_Y + UMB_ROWS * UMB_CELL) return null
    const r = Math.floor((y - UMBRELLA_Y) / UMB_CELL)
    for (const u of this.umbrellas) {
      if (this.captured.has(u)) continue
      const c = Math.floor((x - u.x) / UMB_CELL)
      if (c < 0 || c >= UMB_COLS) continue
      const index = r * UMB_COLS + c
      if (u.cells[index]) return [u, index]
    }
    return null
  }

  /** Knock a ragged hole in an umbrella around one cell. */
  private erode(u: Umbrella, index: number, radius: number) {
    if (this.mode === 'calendar') radius *= 1 - this.seedProgress.cover * 0.2
    const r0 = Math.floor(index / UMB_COLS)
    const c0 = index % UMB_COLS
    const reach = Math.ceil(radius)
    for (let dr = -reach; dr <= reach; dr++) {
      for (let dc = -reach; dc <= reach; dc++) {
        const r = r0 + dr
        const c = c0 + dc
        if (r < 0 || r >= UMB_ROWS || c < 0 || c >= UMB_COLS) continue
        if (dr * dr + dc * dc > radius * radius + this.rng() * 1.5) continue
        u.cells[r * UMB_COLS + c] = false
      }
    }
    this.burst(u.x + c0 * UMB_CELL, UMBRELLA_Y + r0 * UMB_CELL, 2, '#f9a8d4')
  }

  /** A cloud low enough to touch an umbrella soaks those cells away. */
  private soak(x: number, y: number) {
    for (const u of this.umbrellas) {
      if (this.captured.has(u)) continue
      for (let r = 0; r < UMB_ROWS; r++) {
        const cy = UMBRELLA_Y + r * UMB_CELL
        if (cy < y || cy > y + CLOUD_H) continue
        for (let c = 0; c < UMB_COLS; c++) {
          const cx = u.x + c * UMB_CELL
          if (cx >= x && cx <= x + CLOUD_W) u.cells[r * UMB_COLS + c] = false
        }
      }
    }
  }

  // --- scoring and effects ----------------------------------------------------

  private addScore(points: number, x: number, y: number) {
    if (this.demo) return
    this.score += points
    this.floaters.push({ x, y, text: String(points), life: 40 })
    if (this.score >= this.nextExtra) {
      this.lives++
      this.nextExtra =
        this.nextExtra === FIRST_EXTRA
          ? EXTRA_EVERY
          : this.nextExtra + EXTRA_EVERY
      this.banner = { text: 'EXTRA SUNNY!', ticks: 90 }
      this.sparkles.burst(this.px, PLAYER_Y - 6, this.sparkRng, { count: 14 })
      this.sound.play('extra')
    }
  }

  private floatText(text: string, x: number, y: number) {
    this.floaters.push({ x, y, text, life: 50 })
  }

  private burst(x: number, y: number, count: number, color: string) {
    for (let i = 0; i < count; i++) {
      const a = this.rng() * Math.PI * 2
      const s = 0.4 + this.rng() * 1.6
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
    if (this.rainbowArc && --this.rainbowArc.ticks <= 0) this.rainbowArc = null
    this.sparkles.update()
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
    for (const h of this.happies) {
      h.y -= 0.5
      h.life--
    }
    this.happies = this.happies.filter((h) => h.life > 0)
    for (const b of this.bees) b.t++
    this.bees = this.bees.filter((b) => b.t < 40)
  }

  // --- attract-mode pilot -----------------------------------------------------

  demoInput(): InputFrame {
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
    if (this.seedShed) {
      // Buy useful season upgrades with earned seeds rather than skipping the shop.
      const shop = this.seedShed
      const p = this.seedProgress
      const priority = this.lives < 3 ? [3, 0, 2, 1] : [0, 2, 1, 3]
      const wanted = priority.find((i) => {
        const item = SEED_SHELF[i]!
        const count =
          item.key === 'life'
            ? this.lives
            : item.key === 'hint'
              ? Number(p.hint)
              : p[item.key]
        return count < item.max && p.seeds >= item.cost
      })
      if (wanted === undefined) frame.pressed.start = true
      else if (shop.cursor === wanted) frame.pressed.a = true
      else frame.pressed[shop.cursor < wanted ? 'down' : 'up'] = true
      return frame
    }
    if (this.ending) {
      frame.pressed.start = true
      return frame
    }
    const step = (goLeft: boolean) => {
      this.pilotCharge = 0
      if (goLeft) held.left = true
      else held.right = true
      return frame
    }
    // Dodge a gloom drop that is about to land on Sunny.
    // Project imminent rain to the player's actual height. A drop high
    // above intact cover is not yet a reason to abandon a shot.
    const threats: number[] = []
    for (const drop of this.drops) {
      if (drop.y < PLAYER_Y - 76 || drop.y > PLAYER_Y + 6) continue
      const future = { ...drop }
      for (let t = 0; t < 24; t++) {
        stepDrop(future, this.px)
        if (this.windTicks > t) {
          future.x += this.windDirection * WIND_SPEED
          future.x0 += this.windDirection * WIND_SPEED
        }
        if (this.umbrellaCell(future.x, future.y + 3)) break
        if (Math.abs(future.y - PLAYER_Y) <= 8) {
          threats.push(future.x)
          break
        }
      }
    }
    if (threats.some((x) => Math.abs(x - this.px) < PLAYER_HALF + 7)) {
      const safety = (x: number) =>
        Math.min(...threats.map((drop) => Math.abs(x - drop)))
      const left = Math.max(PLAYER_HALF + 4, this.px - 24)
      const right = Math.min(W - PLAYER_HALF - 4, this.px + 24)
      return step(safety(left) > safety(right))
    }
    // Step out of a lit column and out of a diver's swoop.
    const bolt = this.strikes.find(
      (s) => Math.abs(s.x - this.px) < STRIKE_HALF + PLAYER_HALF + 6,
    )
    if (bolt) return step(bolt.x >= this.px ? this.px > 30 : this.px > W - 30)
    const gust = this.clouds.find(
      (c) =>
        c.alive &&
        c.dive?.phase === 'swoop' &&
        c.y > PLAYER_Y - 90 &&
        Math.abs(c.x + c.w / 2 - this.px) < 26,
    )
    if (gust) {
      const gx = gust.x + gust.w / 2
      return step(gx >= this.px ? this.px > 30 : this.px > W - 30)
    }
    // Holding a Sun Lance: keep holding, then let go.
    if (this.pilotCharge > 0) {
      if (--this.pilotCharge > 0) held.a = true
      return frame
    }
    // Otherwise line up under the lowest cloud and shine.
    const alive = this.aliveClouds().filter(
      (c) =>
        c.x >= 0 &&
        c.x + c.w <= W &&
        (this.front.id !== 'september-front-2' ||
          Math.abs(c.x + c.w / 2 - this.moonX()) <= 34),
    )
    if (!alive.length) {
      const target = this.bossTargets().sort(
        (a, b) => Math.abs(a.x - this.px) - Math.abs(b.x - this.px),
      )[0]
      if (target) {
        if (target.x < this.px - 3) held.left = true
        else if (target.x > this.px + 3) held.right = true
        else if (!this.beam) {
          const covered = Array.from({ length: UMB_ROWS }, (_, row) =>
            this.umbrellaCell(this.px, UMBRELLA_Y + row * UMB_CELL),
          ).some(Boolean)
          if (covered) {
            this.pilotCharge = this.lanceCharge + 3
            held.a = true
          } else frame.pressed.a = true
        }
      }
      return frame
    }
    // Keep a stable target near the player instead of changing the chosen
    // cloud at random every frame when a whole row shares a height.
    const target = alive.reduce((a, b) => {
      const cost = (c: Cloud) => Math.abs(c.x + c.w / 2 - this.px) - c.y * 3
      return cost(b) < cost(a) ? b : a
    })
    // Predict the formation at beam arrival, including ring rotation,
    // wrapping jet rows and the final cloud's faster march.
    const form = {
      ...this.form,
      rowX: [...this.form.rowX],
      rowDir: [...this.form.rowDir],
    }
    const travel = Math.max(
      1,
      Math.ceil((PLAYER_Y - target.y - target.h) / BEAM_SPEED),
    )
    const steps = Math.max(
      0,
      1 + Math.floor((travel - this.stepTimer) / Math.max(1, this.stepEvery)),
    )
    for (let i = 0; i < steps; i++)
      marchStep(
        this.front.formation,
        form,
        this.aliveClouds(),
        alive.length === 1 ? HURRY_STEP_X : STEP_X,
      )
    const home = slotHome(this.front.formation, form, target.row, target.col)
    const predicted =
      target.dive?.phase === 'swoop'
        ? swoopPoint(target, { ...target.dive, t: target.dive.t + travel }).x
        : home.x + (target.x - target.hx)
    const tx = Math.max(
      PLAYER_HALF + 4,
      Math.min(W - PLAYER_HALF - 4, predicted + target.w / 2),
    )
    if (tx < this.px - 3) held.left = true
    else if (tx > this.px + 3) held.right = true
    else if (!this.weather) held.a = true
    else if (!this.beam) {
      const stack = alive.filter(
        (c) => Math.abs(c.x + c.w / 2 - this.px) < 10,
      ).length
      // A regular shot spends the umbrella before it can reach the cloud.
      // Charge through our own cover instead of shooting it away.
      const covered = Array.from({ length: UMB_ROWS }, (_, row) =>
        this.umbrellaCell(this.px, UMBRELLA_Y + row * UMB_CELL),
      ).some(Boolean)
      if (covered || stack >= 3) {
        this.pilotCharge = this.lanceCharge + 3
        held.a = true
      } else {
        held.a = true
        frame.pressed.a = true
      }
    }
    return frame
  }

  // --- render -------------------------------------------------------------------

  render(g: CanvasRenderingContext2D) {
    const stage =
      this.mode === 'calendar'
        ? ((this.level - 1) % 3) * Math.floor(SKY_STAGES / 2)
        : Math.min(this.cleared, SKY_STAGES)
    const spring = SKIES[stage]!
    const season = this.authored ? this.front.season : 0
    const summer = season === 1
    const sky = summer
      ? {
          ...spring,
          bands: spring.bands.map((band) => mix(band, '#f5a65b', 0.3)),
          far: mix(spring.far, '#a35e76', 0.35),
          near: mix(spring.near, '#71852a', 0.35),
        }
      : season === 2 || season === 3
        ? {
            ...spring,
            bands: spring.bands.map((band) =>
              mix(band, season === 2 ? '#49305b' : '#426e9d', 0.45),
            ),
            far: mix(spring.far, season === 2 ? '#aa6034' : '#b8d9f1', 0.6),
            near: mix(spring.near, season === 2 ? '#784531' : '#d2e8f8', 0.65),
          }
        : spring
    this.renderSky(g, sky, stage, season)
    this.renderLateWeather(g)
    this.renderGarden(g)
    if (this.weather) this.renderPlots(g)
    this.renderLateGarden(g)
    if (this.authored && this.front.id === 'july-front-2') {
      this.renderPicnic(g)
    }
    this.renderUmbrellas(g)
    for (const strike of this.strikes) this.renderStrikeTell(g, strike)
    if (this.boss) this.renderBoss(g)
    if (this.rainbowArc) this.renderRainbowArc(g)
    for (const cloud of this.clouds) {
      if (cloud.alive) {
        if (this.front.id === 'november-front-2')
          g.globalAlpha = Math.max(0.4, 1 - this.frontTicks / 7000)
        this.renderCloud(g, cloud)
        g.globalAlpha = 1
      }
    }
    for (const h of this.happies) this.renderHappy(g, h)
    for (const kite of this.kites) this.renderKite(g, kite)
    if (this.plane) this.renderCourier(g, this.plane)
    for (const d of this.drops) this.renderDrop(g, d)
    for (const strike of this.strikes) this.renderBolt(g, strike)
    for (const b of this.helperBeams) {
      if (b.pumpkin) this.renderPumpkinLaunch(g, b)
      else this.renderBeam(g, b.x, b.y, 0, true)
    }
    if (this.beam) this.renderBeam(g, this.beam.x, this.beam.y, this.beam.half)
    if (this.extraBeam) {
      this.renderBeam(
        g,
        this.extraBeam.x,
        this.extraBeam.y,
        this.extraBeam.half,
      )
    }
    if (this.dead === 0 && !this.over) {
      this.renderSunny(g, this.px, PLAYER_Y)
      if (this.coop) {
        this.renderSunny(g, this.secondX, PLAYER_Y)
        drawText(g, 'P2', this.secondX, PLAYER_Y + 13, {
          align: 'center',
          color: RAMPS.sky[4],
          outline: INK,
        })
        drawText(g, 'P1', this.px, PLAYER_Y + 13, {
          align: 'center',
          color: RAMPS.gold[4],
          outline: INK,
        })
        g.fillStyle = RAMPS.sky[3]
        g.fillRect(W / 2 - 1, GROUND_Y - 8, 2, 10)
      }
    }
    if (this.secondBeam)
      this.renderBeam(
        g,
        this.secondBeam.x,
        this.secondBeam.y,
        this.secondBeam.half,
      )
    for (const p of this.particles) {
      g.globalAlpha = Math.max(0, Math.min(1, p.life / 30))
      g.fillStyle = INK
      g.fillRect(Math.round(p.x) - 1, Math.round(p.y) - 1, 3, 3)
      g.fillStyle = p.color
      g.fillRect(Math.round(p.x) - 1, Math.round(p.y) - 1, 2, 2)
    }
    g.globalAlpha = 1
    this.sparkles.render(g)
    for (const f of this.floaters) {
      drawText(g, f.text, f.x, f.y, {
        align: 'center',
        color: RAMPS.gold[3],
        outline: INK,
      })
    }
    vignette(g, W, H, 0.28)
    this.renderHud(g)
    if (this.menu) {
      if (this.medalBoard) this.renderMedals(g)
      else this.renderMenu(g, this.menu)
    }
    if (this.seedShed) this.renderSeedShed(g)
    if (this.ending) this.renderEnding(g)
  }

  private renderEnding(g: CanvasRenderingContext2D) {
    const ending = this.ending!
    for (let i = 0; i < 12; i++) {
      const x = ((i * 46 + ending.ticks * 0.3) % (W + 30)) - 15
      const y = 65 + (i % 3) * 20
      drawSprite(g, HAPPY_SPRITE, x, y, { anchor: 'topleft' })
      if (ending.festival)
        glow(g, x + 9, y + 6, 17, RAINBOW[i % RAINBOW.length]!, 0.7)
    }
    hudPanel(g, 12, 150, W - 24, 130, RAMPS.leaf)
    drawText(
      g,
      ending.festival ? 'RAINBOW FESTIVAL' : 'SPRING RETURNS!',
      W / 2,
      162,
      { scale: 2, align: 'center', color: RAMPS.gold[4], outline: INK },
    )
    drawText(g, 'SUNNY AND THE GARDEN THANK YOU', W / 2, 188, {
      align: 'center',
      color: '#ffffff',
      outline: INK,
    })
    drawText(g, 'A KIND ROBOTS ARCADE GAME', W / 2, 205, {
      align: 'center',
      color: RAMPS.leaf[4],
      outline: INK,
    })
    drawText(
      g,
      `SUN CHARMS ${this.charms.toString(2).replace(/0/g, '').length}/12`,
      W / 2,
      224,
      { align: 'center', color: RAMPS.gold[4], outline: INK },
    )
    drawText(g, 'LEAP YEAR UNLOCKED - A: FINISH', W / 2, 251, {
      align: 'center',
      color: '#ffffff',
      outline: INK,
    })
  }

  private renderSky(
    g: CanvasRenderingContext2D,
    sky: (typeof SKIES)[number],
    stage: number,
    season: number,
  ) {
    const plate =
      season === 2
        ? PAINTED.skyAutumn
        : season === 3
          ? PAINTED.skyWinter
          : PAINTED.skySpring
    const look = paintedPlate(plate) ? 'painted' : 'drawn'
    cachedLayer(
      g,
      `gloom-invaders-sky-${stage}-${season}-${look}`,
      W,
      H,
      (k) => {
        const painted = drawPainted(
          k,
          plate,
          0,
          0,
          W,
          GROUND_Y,
          () => bandedGradient(k, 0, 0, W, GROUND_Y, sky.bands, 6),
          { fit: 'cover' },
        )
        // The painted sky still dawns: night lifts off it as the front is cheered away.
        if (painted) {
          k.fillStyle = rgba(sky.bands[0]!, 0.55 * (1 - sky.t))
          k.fillRect(0, 0, W, GROUND_Y)
        }
        glow(k, W / 2, GROUND_Y - 30, 170, RAMPS.pink[2], 0.12 + 0.18 * sky.t)
        if (stage > 0) {
          const sunY = GROUND_Y - 44 - sky.t * 96
          glow(k, W / 2 + 40, sunY, 60, RAMPS.gold[3], 0.5)
          shadedOrb(k, W / 2 + 40, sunY, 16, RAMPS.gold, { outline: null })
        }
      },
    )
    // Stars fade as the sky brightens; the bright ones flare into crosses.
    const fade = 1 - sky.t * 0.85
    this.stars.forEach((s, i) => {
      const twinkle = Math.sin(this.tick / 25 + s.phase)
      g.globalAlpha = fade * (twinkle > -0.3 ? 1 : 0.5)
      g.fillStyle =
        twinkle > 0.6
          ? RAMPS.purple[4]
          : twinkle > -0.2
            ? RAMPS.purple[3]
            : RAMPS.purple[2]
      const x = Math.round(s.x)
      const y = Math.round(s.y)
      g.fillRect(x, y, 1, 1)
      if (i % 6 === 0 && twinkle > 0.75) {
        g.fillRect(x - 1, y, 3, 1)
        g.fillRect(x, y - 1, 1, 3)
      }
    })
    g.globalAlpha = 1
    // Haze clouds drift over the far hills; the hills themselves scroll at two speeds.
    g.save()
    g.globalAlpha = 0.3 + 0.4 * sky.t
    for (const c of HAZE_CLOUDS) {
      const x =
        ((((c.x + this.tick * c.speed) % (W + 60)) + W + 60) % (W + 60)) - 30
      drawCloud(g, x, c.y, c.size, sky.haze)
    }
    g.restore()
    drawRidge(g, FAR_HILLS, {
      base: GROUND_Y - 34,
      bottom: GROUND_Y,
      width: W,
      offset: this.tick * 0.06,
      fill: sky.far,
      rim: sky.farRim,
    })
    drawRidge(g, NEAR_HILLS, {
      base: GROUND_Y - 4,
      bottom: GROUND_Y,
      width: W,
      offset: this.tick * 0.15,
      fill: sky.near,
      rim: sky.nearRim,
    })
  }

  private moonX() {
    return 34 + (W - 68) * (0.5 + 0.5 * Math.sin(this.frontTicks / 170))
  }

  private renderLateWeather(g: CanvasRenderingContext2D) {
    if (this.front.id.startsWith('october-')) {
      for (let i = 0; i < 22; i++) {
        const y = (i * 29 + this.tick * 0.65) % (GROUND_Y - 20)
        const x =
          (W + i * 43 + Math.sin(y / 28 + i) * 32 + this.tick * 0.18) % W
        g.fillStyle = RAMPS.rust[i % 2 ? 2 : 3]
        g.fillRect(x, y + 20, 3, 2)
      }
    }
    if (this.front.id === 'september-front-2') {
      const x = this.moonX()
      g.fillStyle = rgba(RAMPS.cream[4], 0.17)
      g.fillRect(x - 34, 30, 68, GROUND_Y - 30)
      shadedOrb(g, x, 42, 12, RAMPS.cream)
    }
    if (this.front.id === 'november-front-2') {
      g.fillStyle = rgba(INK, Math.min(0.5, this.frontTicks / 9000))
      g.fillRect(0, 0, W, GROUND_Y)
    }
  }

  private renderLateGarden(g: CanvasRenderingContext2D) {
    this.snow.forEach((n, i) => {
      if (!n) return
      g.fillStyle = '#dcefff'
      g.fillRect(plotCenter(i) - 11, GROUND_Y - n * 2, 22, n * 2)
    })
    if (this.scarecrow > 0) {
      const x = W / 2
      g.fillStyle = RAMPS.earth[3]
      g.fillRect(x - 1, GROUND_Y - 23, 3, 23)
      g.fillRect(x - 10, GROUND_Y - 16, 20, 3)
      shadedOrb(g, x, GROUND_Y - 23, 5, RAMPS.gold)
      drawText(g, String(this.scarecrow), x, GROUND_Y - 35, {
        align: 'center',
        color: RAMPS.gold[4],
        outline: INK,
      })
    }
    if (this.front.id === 'december-front-2') {
      for (const i of [1, 4, 7, 10]) {
        const x = plotCenter(i)
        glow(g, x, GROUND_Y - 14, 28, RAMPS.gold[3], 0.5)
        shadedOrb(g, x, GROUND_Y - 14, 4, RAMPS.gold)
      }
    }
  }

  private renderRainbowArc(g: CanvasRenderingContext2D) {
    const arc = this.rainbowArc!
    if (arc.ticks < 45 && Math.floor(arc.ticks / 6) % 2 === 0) return
    for (let i = 0; i < RAINBOW.length; i++) {
      g.beginPath()
      g.strokeStyle = RAINBOW[i]!
      g.lineWidth = 2
      g.arc(arc.x, arc.y, 24 + i * 2, Math.PI, 2 * Math.PI)
      g.stroke()
    }
    g.lineWidth = 1
  }

  private renderGarden(g: CanvasRenderingContext2D) {
    const season = this.authored ? this.front.season : 0
    const grass = [RAMPS.leaf, RAMPS.gold, RAMPS.rust, RAMPS.sky][season]!
    cachedLayer(g, `gloom-invaders-ground-${season}`, W, H, (k) => {
      bandedGradient(
        k,
        0,
        GROUND_Y,
        W,
        H - GROUND_Y,
        [RAMPS.earth[2], RAMPS.earth[1], RAMPS.earth[0]],
        3,
      )
      k.fillStyle = INK
      k.fillRect(0, GROUND_Y - 1, W, 1)
      k.fillStyle = grass[1]
      k.fillRect(0, GROUND_Y, W, 4)
      k.fillStyle = grass[2]
      k.fillRect(0, GROUND_Y, W, 2)
      k.fillStyle = grass[3]
      k.fillRect(0, GROUND_Y, W, 1)
      const rand = backdropRng(53)
      for (let x = 0; x < W; x += 3) {
        const tall = rand()
        k.fillStyle = grass[2]
        if (tall > 0.45) k.fillRect(x, GROUND_Y - 2, 1, 2)
        k.fillStyle = grass[3]
        if (tall > 0.8) k.fillRect(x + 1, GROUND_Y - 3, 1, 3)
        k.fillStyle = grass[0]
        k.fillRect(x + 1, GROUND_Y + 4, 1, 1)
        k.fillStyle = rand() < 0.5 ? RAMPS.earth[3] : RAMPS.earth[0]
        k.fillRect(
          x + Math.floor(rand() * 3),
          GROUND_Y + 7 + Math.floor(rand() * 9),
          1,
          1,
        )
      }
    })
    if (this.weather) return
    // One flower for every wave cleared, up to a full row, nodding in the breeze.
    const flowers = Math.min(this.cleared, 11)
    for (let i = 0; i < flowers; i++) {
      const x = 92 + i * 12
      const sway = Math.floor(this.tick / 32 + i * 0.7) % 2
      const sprite = FLOWER_SPRITES[i % FLOWER_SPRITES.length]![sway]!
      dropShadow(g, x, GROUND_Y + 1, 4, 1, 0.35)
      drawSprite(g, sprite, x - 4, GROUND_Y + 1 - sprite.height, {
        anchor: 'topleft',
      })
    }
  }

  /** The eleven plots: a sprout growing with each watering, then its helper. */
  private renderPlots(g: CanvasRenderingContext2D) {
    this.plots.forEach((plot, i) => {
      const cx = plotCenter(i)
      // The plot's water: a pip per watering, five to bloom.
      const pips = Math.max(BLOOM_AT, plot.water)
      const left = Math.round(cx - pips + 1)
      for (let p = 0; p < pips; p++) {
        g.fillStyle = INK
        g.fillRect(left + p * 2 - 1, GROUND_Y + 1, 2, 2)
        g.fillStyle = p < plot.water ? RAMPS.water[3] : RAMPS.earth[1]
        g.fillRect(left + p * 2 - 1, GROUND_Y + 1, 1, 1)
      }
      if (!plot.helper) {
        // Bare soil, a shoot, then a budding stem.
        g.fillStyle = RAMPS.earth[1]
        g.fillRect(cx - 3, GROUND_Y - 1, 6, 1)
        if (plot.water <= 0) return
        const tall = 1 + plot.water * 2
        g.fillStyle = RAMPS.leaf[2]
        g.fillRect(cx, GROUND_Y - tall, 1, tall)
        g.fillStyle = RAMPS.leaf[3]
        g.fillRect(cx - 2, GROUND_Y - tall + 1, 2, 1)
        g.fillRect(cx + 1, GROUND_Y - tall + 2, 2, 1)
        if (plot.water >= 3) {
          g.fillStyle = RAMPS.pink[3]
          g.fillRect(cx - 1, GROUND_Y - tall - 1, 3, 2)
        }
        return
      }
      if (plot.helper === 'beanVine') {
        this.renderVine(g, plot, cx)
        return
      }
      const sprite = HELPER_SPRITES[plot.helper]
      const sway =
        plot.helper === 'sunflower' ? Math.sin(this.tick / 30 + i) : 0
      dropShadow(g, cx, GROUND_Y + 1, 5, 1, 0.35)
      drawSprite(g, sprite, cx + Math.round(sway), GROUND_Y + 1, {
        anchor: 'feet',
      })
      if (plot.helper === 'sunflower' && plot.timer < 20)
        glow(g, cx, GROUND_Y - 10, 10, RAMPS.gold[3], 0.5)
      if (plot.helper === 'strawberry' && plot.berryPaid)
        glow(g, cx, GROUND_Y - 4, 8, RAMPS.pink[3], 0.25)
    })
    for (const bee of this.bees) {
      const p = bee.t < 20 ? bee.t / 20 : (40 - bee.t) / 20
      const x = bee.x + (bee.tx - bee.x) * p + Math.sin(bee.t / 2) * 2
      const y = bee.y + (bee.ty - bee.y) * p
      drawSprite(g, BEE, x, y)
    }
  }

  private renderVine(g: CanvasRenderingContext2D, plot: Plot, cx: number) {
    // The stalk winds up to a leafy canopy: a living umbrella that regrows.
    for (let y = VINE_Y + 4; y < GROUND_Y; y += 2) {
      const wind = Math.round(Math.sin(y / 5) * 2)
      g.fillStyle = RAMPS.leaf[1]
      g.fillRect(cx + wind - 1, y, 3, 2)
      g.fillStyle = RAMPS.leaf[2]
      g.fillRect(cx + wind, y, 1, 2)
      if (y % 8 === 0) {
        g.fillStyle = RAMPS.leaf[3]
        g.fillRect(cx + wind + (y % 16 ? 2 : -3), y, 2, 1)
      }
    }
    const left = cx - VINE_CELLS
    g.fillStyle = INK
    plot.vine.forEach((on, index) => {
      if (!on) return
      const c = index % VINE_CELLS
      const r = Math.floor(index / VINE_CELLS)
      g.fillRect(left + c * 2 - 1, VINE_Y + r * 2 - 1, 4, 4)
    })
    plot.vine.forEach((on, index) => {
      if (!on) return
      const c = index % VINE_CELLS
      const r = Math.floor(index / VINE_CELLS)
      g.fillStyle = r === 0 ? RAMPS.leaf[3] : RAMPS.leaf[2]
      if (r === 0 && c % 3 === 1) g.fillStyle = RAMPS.leaf[4]
      g.fillRect(left + c * 2, VINE_Y + r * 2, 2, 2)
    })
  }

  private renderUmbrellas(g: CanvasRenderingContext2D) {
    if (this.authored && this.authoredWave === 11) return
    const w = UMB_COLS * UMB_CELL + 2
    const h = UMB_ROWS * UMB_CELL + 2
    for (const u of this.umbrellas) {
      const captor = this.captured.get(u)
      if (captor) {
        const x = captor.x + captor.w / 2 - 22
        const y = captor.y + 32
        g.fillStyle = rgba(RAMPS.teal[4], 0.3)
        g.fillRect(x + 10, captor.y + captor.h, 24, y - captor.y - captor.h)
        paintUmbrella(g, u.cells, x, y)
        continue
      }
      // Cells only ever wear away, so the count of what's left names the bake.
      const left = u.cells.reduce((n, on) => n + (on ? 1 : 0), 0)
      let art = this.umbrellaArt.get(u)
      if (!art || art.left !== left) {
        art = {
          left,
          canvas: bakeCanvas(w, h, (k) => paintUmbrella(k, u.cells, 1, 1)),
        }
        this.umbrellaArt.set(u, art)
      }
      if (art.canvas) {
        g.save()
        g.imageSmoothingEnabled = false
        g.drawImage(art.canvas, u.x - 1, UMBRELLA_Y - 1)
        g.restore()
      } else {
        paintUmbrella(g, u.cells, u.x, UMBRELLA_Y)
      }
    }
  }

  private renderPicnic(g: CanvasRenderingContext2D) {
    g.fillStyle = INK
    g.fillRect(W / 2 - PICNIC_HALF - 1, GROUND_Y - 9, PICNIC_HALF * 2 + 2, 9)
    for (let i = 0; i < 12; i++) {
      g.fillStyle = i % 2 ? RAMPS.pink[2] : RAMPS.gold[4]
      g.fillRect(W / 2 - PICNIC_HALF + i * 5, GROUND_Y - 8, 5, 7)
    }
    drawText(
      g,
      `PICNIC ${this.picnicHearts}/${PICNIC_HEARTS}`,
      W / 2,
      GROUND_Y - 18,
      {
        align: 'center',
        color: RAMPS.gold[4],
        outline: INK,
      },
    )
  }

  private renderCloud(g: CanvasRenderingContext2D, cloud: Cloud) {
    const { x, y } = cloud
    if (
      cloud.kind === 'fogVeil' &&
      cloud.flash === 0 &&
      this.front.id !== 'december-front-2' &&
      !(
        this.front.id === 'september-front-2' &&
        Math.abs(x + cloud.w / 2 - this.moonX()) <= 34
      )
    ) {
      g.fillStyle = rgba(RAMPS.sky[3], 0.45)
      g.fillRect(x + 2, y + 6, cloud.w - 4, 1)
      return
    }
    if (
      this.mode === 'calendar' &&
      this.front.id === 'august-front-2' &&
      this.tick % 150 >= 80 &&
      cloud.flash === 0
    ) {
      g.fillStyle = rgba(RAMPS.gold[4], 0.65)
      const shimmer = Math.sin(this.tick / 8 + cloud.col) * 2
      g.fillRect(x + 2 + shimmer, y + 4, cloud.w - 4, 1)
      g.fillRect(x + 4 - shimmer, y + 8, cloud.w - 8, 1)
      return
    }
    if (this.mode === 'calendar' && this.level >= 37) {
      glow(
        g,
        x + cloud.w / 2,
        y + cloud.h / 2,
        14,
        RAINBOW[(cloud.col + cloud.row) % RAINBOW.length]!,
        0.9,
      )
    }
    const classic = CLASSIC_KIND[cloud.kind]
    if (classic !== undefined) {
      const sprite = GLOOM_SPRITES[classic]![this.frame]!
      const bw = sprite.width * PAINTED_PAD
      const bh = sprite.height * PAINTED_PAD
      // The painted cloud bobs a pixel on each march step.
      drawPainted(
        g,
        PAINTED_CLOUDS[classic]!,
        x - 1 + (sprite.width - bw) / 2,
        y - 1 + (sprite.height - bh) / 2 - this.frame,
        bw,
        bh,
        () => drawSprite(g, sprite, x - 1, y - 1, { anchor: 'topleft' }),
        SPRITE,
      )
      // The storm cloud's lightning lights up the sky on alternate steps.
      if (classic === 0 && this.frame)
        glow(g, x + 9, y + 14, 8, RAMPS.gold[3], 0.55)
      return
    }
    let sprites = NEW_SPRITES[cloud.kind]!
    let dx = 0
    if (cloud.kind === 'drizzler' && cloud.tell > 0) sprites = DRIZZLER_DARK
    if (cloud.kind === 'diver' && cloud.dive) {
      sprites = DIVER_RED
      if (cloud.dive.phase === 'tell')
        dx = Math.floor(this.tick / 3) % 2 ? 1 : -1
    }
    drawSprite(g, sprites[this.frame]!, x - 1 + dx, y - 1, {
      anchor: 'topleft',
    })
    if (cloud.kind === 'drizzler' && cloud.tell > 0) {
      // The drizzle swells under the cloud before it falls.
      const grow = Math.ceil((1 - cloud.tell / DRIZZLE_TELL) * 4)
      g.fillStyle = INK
      g.fillRect(x + 8, y + cloud.h, 3, grow + 2)
      g.fillStyle = RAMPS.teal[3]
      g.fillRect(x + 9, y + cloud.h, 1, grow + 1)
    }
    if (cloud.kind === 'windSock') {
      const flutter = Math.floor(this.tick / (cloud.tell > 0 ? 3 : 12)) % 2
      g.fillStyle = RAMPS.gold[4]
      g.fillRect(x + 11, y + 3, 8, 2)
      g.fillRect(x + 17, y + 3 + flutter * 2, 5, 2)
    }
    if (cloud.kind === 'hailer' && cloud.tell > 0 && cloud.tell % 8 < 4)
      glow(g, x + 9, y + 10, 9, '#dff4ff', 0.7)
    if (cloud.kind === 'thunderhead') {
      // Each beam it has taken shows as a crack of light.
      const cracks = CLOUD_KINDS.thunderhead.hp - cloud.hp
      g.fillStyle = RAMPS.gold[4]
      for (let c = 0; c < cracks; c++) {
        g.fillRect(x + 4 + c * 6, y + 3, 1, 3)
        g.fillRect(x + 5 + c * 6, y + 5, 1, 3)
      }
      if (this.frame) glow(g, x + 9, y + 14, 8, RAMPS.gold[3], 0.55)
    }
    if (cloud.flash > 0 && cloud.flash % 4 < 2)
      glow(g, x + cloud.w / 2, y + cloud.h / 2, 12, '#ffffff', 0.7)
  }

  private renderHappy(g: CanvasRenderingContext2D, h: Happy) {
    const alpha = Math.min(1, h.life / 30)
    glow(g, h.x + 9, h.y + 6, 14, RAMPS.gold[3], 0.25 * alpha)
    const bw = HAPPY_SPRITE.width * PAINTED_PAD
    const bh = HAPPY_SPRITE.height * PAINTED_PAD
    drawPainted(
      g,
      PAINTED.cloudHappy,
      h.x - 1 + (HAPPY_SPRITE.width - bw) / 2,
      h.y - 1 + (HAPPY_SPRITE.height - bh) / 2,
      bw,
      bh,
      () =>
        drawSprite(g, HAPPY_SPRITE, h.x - 1, h.y - 1, {
          anchor: 'topleft',
          alpha,
        }),
      { ...SPRITE, alpha },
    )
    // Gentle rain for the garden.
    g.globalAlpha = alpha
    for (let i = 0; i < 3; i++) {
      const fall = (60 - h.life + i * 7) % 14
      const rx = Math.round(h.x) + 4 + i * 5
      const ry = Math.round(h.y) + 13 + fall
      g.fillStyle = RAMPS.water[2]
      g.fillRect(rx, ry, 1, 3)
      g.fillStyle = RAMPS.water[4]
      g.fillRect(rx, ry + 2, 1, 1)
    }
    g.globalAlpha = 1
  }

  private renderDrop(g: CanvasRenderingContext2D, d: Drop) {
    const x = Math.round(d.x)
    const y = Math.round(d.y)
    switch (d.kind) {
      case 'drizzle':
        g.fillStyle = rgba(RAMPS.teal[3], 0.5)
        g.fillRect(x, y - 7, 1, 5)
        drawSprite(g, DRIZZLE_DROP, x, y + 1)
        return
      case 'hail':
        if (!d.bounced) {
          g.fillStyle = rgba('#ffffff', 0.5)
          g.fillRect(x, y - 6, 1, 4)
        }
        drawSprite(g, HAIL_STONE, x, y + 1)
        return
      case 'snow':
        g.fillStyle = '#ffffff'
        g.fillRect(x - 2, y, 5, 1)
        g.fillRect(x, y - 2, 1, 5)
        return
      case 'sleet':
        drawSprite(g, SLEET_STREAK, x, y)
        return
      default:
        // High-contrast streak keeps falling shots distinct from the scenery.
        g.fillStyle = INK
        g.fillRect(x - 1, y - 9, 3, 9)
        g.fillStyle = '#fef08a'
        g.fillRect(x, y - 8, 1, 6)
        drawSprite(
          g,
          DROP_SPRITES[Math.floor(this.tick / 4) % 2]!,
          d.x - 3,
          d.y - 1,
          { anchor: 'topleft' },
        )
    }
  }

  /** A thunderhead's warning: its column glows on the ground. */
  private renderStrikeTell(g: CanvasRenderingContext2D, s: ActiveStrike) {
    if (s.tell <= 0) return
    const pulse = s.tell % 10 < 5
    // Boss-called strikes have no cloud source; they fall from the sky line.
    const top = s.source ? s.source.y + s.source.h : 30
    g.fillStyle = rgba(RAMPS.gold[3], pulse ? 0.24 : 0.14)
    g.fillRect(s.x - STRIKE_HALF, top, STRIKE_HALF * 2, GROUND_Y - top)
    // Dashed edges march down the column toward the ground.
    g.fillStyle = rgba(RAMPS.gold[4], 0.6)
    for (let y = top + (this.tick % 8); y < GROUND_Y; y += 8) {
      g.fillRect(s.x - STRIKE_HALF, y, 1, 4)
      g.fillRect(s.x + STRIKE_HALF - 1, y, 1, 4)
    }
    g.fillStyle = pulse ? RAMPS.gold[4] : RAMPS.gold[2]
    g.fillRect(s.x - STRIKE_HALF - 2, GROUND_Y - 2, STRIKE_HALF * 2 + 4, 3)
    glow(g, s.x, GROUND_Y, 14, RAMPS.gold[3], pulse ? 0.7 : 0.4)
  }

  private renderBolt(g: CanvasRenderingContext2D, s: ActiveStrike) {
    if (s.tell > 0 || s.flash <= 0) return
    const top = s.source && s.source.alive ? s.source.y + s.source.h : 30
    let px = s.x
    let py = top
    g.lineWidth = 3
    g.strokeStyle = RAMPS.gold[3]
    g.beginPath()
    g.moveTo(px, py)
    for (let i = 1; py < s.stopY; i++) {
      py = Math.min(s.stopY, top + i * 12)
      px = s.x + (i % 2 ? 3 : -3)
      g.lineTo(px, py)
    }
    g.stroke()
    g.lineWidth = 1
    g.strokeStyle = '#ffffff'
    g.stroke()
    glow(g, s.x, s.stopY, 20, RAMPS.gold[4], 0.8)
  }

  private renderPumpkinLaunch(g: CanvasRenderingContext2D, b: Beam) {
    glow(g, b.x, b.y + 4, 16, RAMPS.rust[3], 0.6)
    for (let i = 0; i < 4; i++) {
      g.fillStyle = rgba(RAMPS.gold[3], 0.5 - i * 0.1)
      g.fillRect(b.x - 2, b.y + 8 + i * 4, 4, 4)
    }
    drawSprite(g, PUMPKIN, b.x, b.y)
  }

  private renderCourier(g: CanvasRenderingContext2D, plane: PaperPlane) {
    const x = Math.round(plane.x)
    glow(g, x, PLANE_Y, 19, RAMPS.sky[3], 0.5)
    g.save()
    g.translate(x, PLANE_Y)
    g.scale(plane.dir, 1)
    g.fillStyle = RAMPS.cream[4]
    g.strokeStyle = INK
    g.lineWidth = 1
    g.beginPath()
    g.moveTo(-13, 0)
    g.lineTo(12, -5)
    g.lineTo(-2, 6)
    g.lineTo(-5, 1)
    g.closePath()
    g.fill()
    g.stroke()
    g.strokeStyle = RAMPS.pink[3]
    g.beginPath()
    g.moveTo(-5, 1)
    g.lineTo(7, -3)
    g.stroke()
    g.restore()
  }

  private renderKite(g: CanvasRenderingContext2D, kite: Kite) {
    const x = Math.round(kite.x)
    const y = KITE_Y
    glow(g, x, y, 22, RAMPS.pink[3], 0.35 + 0.1 * Math.sin(this.tick / 6))
    // The tail string waves behind, tied with bows.
    const tail = (j: number) => ({
      x: Math.round(x - kite.dir * j * 1.5),
      y: Math.round(y + 7 + j * 0.4 + Math.sin(this.tick / 5 + j / 2) * 2),
    })
    for (let j = 0; j <= 12; j++) {
      const p = tail(j)
      g.fillStyle = INK
      g.fillRect(p.x, p.y, 1, 2)
      g.fillStyle = RAMPS.cream[3]
      g.fillRect(p.x, p.y, 1, 1)
    }
    for (let j = 4; j <= 12; j += 4) {
      const p = tail(j)
      drawSprite(g, BOW_SPRITES[(j / 4) % 2]!, p.x, p.y)
    }
    drawSprite(g, KITE_SPRITE, x, y)
  }

  private renderBeam(
    g: CanvasRenderingContext2D,
    x: number,
    y: number,
    half = 0,
    helper = false,
  ) {
    if (half > 0) {
      // The Sun Lance: a wide shaft of light with a white-hot heart.
      glow(g, x, y + 8, 22, RAMPS.gold[3], 0.7)
      g.fillStyle = rgba(RAMPS.gold[2], 0.45)
      g.fillRect(x - half - 1, y - 2, half * 2 + 2, 40)
      g.fillStyle = RAMPS.gold[4]
      g.fillRect(x - half + 1, y, half * 2 - 2, 30)
      g.fillStyle = '#ffffff'
      g.fillRect(x - 1, y, 3, 34)
      return
    }
    glow(g, x, y + 4, helper ? 8 : 12, RAMPS.gold[3], helper ? 0.45 : 0.6)
    // A fading trail, then the bright core with a white-hot tip.
    for (let i = 0; i < 4; i++) {
      g.fillStyle = rgba(RAMPS.gold[3], 0.5 - i * 0.12)
      g.fillRect(x - 1, y + 9 + i * 3, 2, 3)
    }
    g.fillStyle = rgba(helper ? RAMPS.leaf[3] : RAMPS.gold[2], 0.6)
    g.fillRect(x - 2, y - 1, 4, 10)
    g.fillStyle = RAMPS.gold[4]
    g.fillRect(x - 1, y, 2, 8)
    g.fillStyle = '#ffffff'
    g.fillRect(x - 1, y, 2, 3)
  }

  private renderSunny(g: CanvasRenderingContext2D, x: number, y: number) {
    dropShadow(g, x, y + 10, 9, 2, 0.4)
    // Treads roll as Sunny drives.
    const tread = Math.floor(x / 3) % 2
    // The sun dish glows behind the painted rover; the drawn one carries its own orb.
    glow(g, x, y - 7, 16, RAMPS.gold[3], 0.45 + 0.1 * Math.sin(this.tick / 8))
    const size = 26
    drawPainted(
      g,
      PAINTED.sunny,
      x - size / 2,
      y + 8 - size,
      size,
      size,
      () => {
        drawSprite(g, SUNNY_SPRITES[tread]!, x - 9, y - 4, {
          anchor: 'topleft',
        })
        shadedOrb(g, x, y - 7, 4, RAMPS.gold)
      },
      SPRITE,
    )
    for (let i = 0; i < 6; i++) {
      const a = this.tick / 20 + (i * Math.PI) / 3
      const rx = Math.round(x + Math.cos(a) * 8)
      const ry = Math.round(y - 7 + Math.sin(a) * 8)
      g.fillStyle = RAMPS.gold[3]
      g.fillRect(rx - 1, ry, 3, 1)
      g.fillRect(rx, ry - 1, 1, 3)
      g.fillStyle = '#ffffff'
      g.fillRect(rx, ry, 1, 1)
    }
    if (this.charge > 4) {
      // The Sun Lance charging: a ring of light closes round the dish.
      const full = this.charge >= this.lanceCharge
      const dots = full ? 16 : Math.floor((16 * this.charge) / this.lanceCharge)
      for (let i = 0; i < dots; i++) {
        const a = -Math.PI / 2 + (i * Math.PI * 2) / 16
        g.fillStyle = full && this.tick % 6 < 3 ? '#ffffff' : RAMPS.gold[4]
        g.fillRect(
          Math.round(x + Math.cos(a) * 12),
          Math.round(y - 7 + Math.sin(a) * 12),
          2,
          2,
        )
      }
      if (full) glow(g, x, y - 7, 24, RAMPS.gold[4], 0.5)
    }
  }

  private renderHud(g: CanvasRenderingContext2D) {
    // Score and high score in boxes along the top, clear of the kite's lane.
    hudPanel(g, 4, 3, 80, 19)
    drawText(g, String(this.score).padStart(6, '0'), 9, 6, {
      scale: 2,
      color: RAMPS.gold[3],
      shadow: INK,
    })
    const hi = `HI ${Math.max(this.hiScore, this.score)}`
    const hiW = measureText(hi) + 12
    hudPanel(g, W - 4 - hiW, 3, hiW, 13)
    drawText(g, hi, W - 10, 6, {
      align: 'right',
      color: RAMPS.pink[3],
      outline: INK,
    })
    if (this.mode === 'calendar') {
      const boost = [
        this.prismShots ? `PRISM ${this.prismShots}` : '',
        this.doubleTicks ? 'DOUBLE' : '',
        this.sunglassesTicks ? 'SHADES' : '',
        this.windTicks
          ? this.windDirection > 0
            ? 'WIND RIGHT'
            : 'WIND LEFT'
          : '',
      ]
        .filter(Boolean)
        .join(' + ')
      if (boost) {
        drawText(g, boost, W / 2, 23, {
          align: 'center',
          color: RAMPS.gold[4],
          outline: INK,
        })
      }
    }
    if (this.mode === 'calendar') {
      drawText(g, `SEEDS ${this.seedProgress.seeds}`, 8, 27, {
        color: RAMPS.leaf[4],
        outline: INK,
      })
    }
    if (this.mode === 'calendar') {
      drawText(
        g,
        `CHARMS ${this.charms.toString(2).replace(/0/g, '').length}/12${this.leap ? ' Y+' + this.leap : ''}`,
        W - 8,
        27,
        { align: 'right', color: RAMPS.gold[4], outline: INK },
      )
    }
    // Spare Sunnies wait in a box in the soil.
    const spares = Math.min(this.lives - 1, 5)
    if (spares > 0) {
      hudPanel(g, 4, GROUND_Y + 4, spares * 12 + 6, 12, RAMPS.teal)
      for (let i = 0; i < spares; i++) {
        drawSprite(g, LIFE_SPRITE, 8 + i * 12, GROUND_Y + 6, {
          anchor: 'topleft',
        })
      }
    }
    const wave = this.authored ? this.front.name : `WAVE ${this.level}`
    const waveW = measureText(wave) + 12
    hudPanel(g, W - 4 - waveW, GROUND_Y + 4, waveW, 12, RAMPS.leaf)
    drawText(g, wave, W - 10, GROUND_Y + 7, {
      align: 'right',
      color: RAMPS.leaf[4],
      outline: INK,
    })
    if (this.banner) {
      drawText(g, this.banner.text, W / 2, 170, {
        scale: 2,
        align: 'center',
        color: '#ffffff',
        outline: INK,
        shadow: RAMPS.purple[1],
      })
      if (this.banner.sub) {
        drawText(g, this.banner.sub, W / 2, 190, {
          align: 'center',
          color: RAMPS.gold[3],
          outline: INK,
        })
      }
    }
  }

  private renderMedals(g: CanvasRenderingContext2D) {
    const seasons = ['SPRING', 'SUMMER', 'AUTUMN', 'WINTER']
    g.fillStyle = INK
    g.fillRect(0, 0, W, H)
    hudPanel(g, 12, 32, W - 24, 312, RAMPS.leaf)
    drawText(g, seasons[this.medalSeason]! + ' MEDALS', W / 2, 48, {
      scale: 2,
      align: 'center',
      color: RAMPS.gold[4],
      outline: INK,
    })
    drawText(g, 'DRY FEET   FULL BLOOM   CLEAR SKIES', W / 2, 78, {
      align: 'center',
      color: RAMPS.cream[4],
      outline: INK,
    })
    for (let i = 0; i < 9; i++) {
      const n = this.medalSeason * 9 + i
      const y = 100 + i * 22
      drawText(
        g,
        calendarFront(n + 1)
          .id.toUpperCase()
          .replace('-FRONT-', ' '),
        22,
        y,
        { color: '#ffffff', outline: INK },
      )
      for (const [j, bit] of [1, 2, 4].entries()) {
        const earned = (this.medals[n]! & bit) !== 0
        shadedOrb(g, 170 + j * 32, y + 4, 6, earned ? RAMPS.gold : RAMPS.steel)
      }
    }
    drawText(g, 'LEFT/RIGHT SEASON  B BACK', W / 2, 316, {
      align: 'center',
      color: RAMPS.sky[4],
      outline: INK,
    })
  }

  private renderMenu(g: CanvasRenderingContext2D, m: { cursor: number }) {
    g.save()
    g.fillStyle = rgba(INK, 0.8)
    g.fillRect(0, 0, W, H)
    g.restore()
    hudPanel(g, 14, 36, W - 28, 310)
    drawText(g, 'CHOOSE THE SKY', W / 2, 48, {
      scale: 2,
      align: 'center',
      color: RAMPS.gold[3],
      outline: INK,
    })
    GLOOM_MODES.forEach((mode, i) => {
      const y = 79 + i * 39
      const on = i === m.cursor
      drawText(g, `${on ? '> ' : ''}${MODE_NAMES[mode]}`, W / 2, y, {
        scale: 2,
        align: 'center',
        color: on ? '#ffffff' : RAMPS.steel[3],
        outline: INK,
      })
      drawText(
        g,
        mode === 'coop' && this.seatCount < 2
          ? 'ADD A SECOND SEAT FIRST'
          : MODE_BLURBS[mode],
        W / 2,
        y + 16,
        {
          align: 'center',
          color: RAMPS.teal[3],
          outline: INK,
        },
      )
    })
    drawText(g, 'UP/DOWN  A: PLAY  B: MEDALS', W / 2, 327, {
      align: 'center',
      color: RAMPS.steel[3],
      outline: INK,
    })
  }
}

/** The classic three keep their original sprites. */
const CLASSIC_KIND: Partial<Record<CloudKind, number>> = {
  anvil: 0,
  puff: 1,
  grump: 2,
}

/** Where a diver gust is `dive.t` ticks into its swoop: out to Sunny's column and back. */
export function swoopPoint(
  home: { hx: number; hy: number; w: number; h: number },
  dive: { t: number; targetX: number },
): { x: number; y: number } {
  const p = Math.min(1, dive.t / SWOOP_TICKS)
  const depth = Math.sin(Math.PI * p)
  const wiggle = Math.sin(dive.t / 5) * 6 * depth
  return {
    x: Math.round(
      home.hx + (dive.targetX - home.w / 2 - home.hx) * depth + wiggle,
    ),
    y: Math.round(home.hy + (PLAYER_Y - 4 - home.h / 2 - home.hy) * depth),
  }
}

export type GloomInvadersGame = Pick<GloomInvaders, keyof GloomInvaders>

const gloomInvaders: ArcadeGameModule = {
  create: (options) => new GloomInvaders(options),
}

export const create = gloomInvaders.create
export default gloomInvaders
