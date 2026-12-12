// /utils/arcade/games/hedgehogCrossing.ts
//
// Hedgehog Crossing -- the Kind Robots Arcade's Frogger riff (conductor
// kr-arcade/t-009 game factory). Walk a family of hedgehogs home, one at a
// time: across a busy road of robot traffic, onto the median, then over a
// creek of drifting logs and paddling turtles to the five burrows in the hedge
// at the top. Turtles dive now and then, a fox snoozes in a burrow from level
// two (don't wake it), and a ladybug visits the burrows for a bonus.
//
// The arrows hop one step (hold to keep hopping), A hops forward. Every new
// step forward scores, every hedgehog home scores more for the time it has
// left, and all five home starts the next level: faster lanes, shorter logs,
// more diving turtles.
//
// Depth pass slice 1 (kr-arcade/t-102): lanes are data (../hedgehogCrossing/
// lanes.ts) and each lane kind brings its own spawn, step, touch and draw
// (LANE_BEHAVIOURS below). The board remixes as the levels climb: snapping
// logs from level 3, delivery bots weaving across rows 9-10 from level 4, a
// heron fishing the creek from level 6, and new mixes every level past 11.

import { arcadeArt, drawPainted, paintedPlate } from '../paintedArt'
import { drawText } from '../font'
import { mulberry32 } from '../curve'
import { hedgeDailyBoard } from '../leaderboard'
import {
  BIG_CROSSINGS,
  ringTraffic,
  carouselSeats,
  bumperTraffic,
  BIG_START,
  BIG_CHECKPOINTS,
  BIG_TIME,
  PANTRY,
  emptyPantry,
  readHedgeSave,
  hedgeDailySeed,
  crossingMedals,
} from '../hedgehogCrossing/journey'
import type {
  BigKind,
  HedgeSave,
  Pantry,
  HedgeMode,
  HedgeMedals,
} from '../hedgehogCrossing/journey'
import {
  BOT_MERGE,
  LANE_KINDS,
  SNAP_PERIOD,
  SNAP_YAWN,
  SPAN,
  journeyBoardLanes,
  PARK_LANE,
  journeyCrossing,
  countryArrivals,
  trainPhase,
  lockDry,
  sprinklerPhase,
  swanPhase,
  bridgeOpen,
  harvestColumn,
  branchPhase,
  branchColumn,
  thawSafe,
  floodFront,
  orchardFox,
  burrowOpen,
  botRows,
  newArrivals,
  newBot,
  snapPhase,
  snapperTouch,
  stepBot,
} from '../hedgehogCrossing/lanes'
import type { Bot, LaneKind, LaneSpec, Touch } from '../hedgehogCrossing/lanes'
import {
  crossingMusic,
  homeMusic,
  specialFor,
  sweepFruit,
  type SpecialCrossing,
} from '../hedgehogCrossing/legOne'
import {
  DASH_COOLDOWN,
  DASH_ROWS,
  DASH_TICKS,
  HALF,
  HEDGEHOG_CURVES,
  HERON_FROM,
  HERON_HOLD,
  HERON_REACH,
  HERON_STAB,
  HERON_SWEEP,
  HOP_TICKS,
  MAX_PARADE,
  MEDIAN_ROW,
  SNAKE_FLICK,
  SNAKE_LEN,
  START_ROW,
  TILE,
  W,
  canDash,
  escalation,
  heronStrikes,
  landing,
  newHeron,
  newSnake,
  paradeBonus,
  paradeMultiplier,
  snakeBites,
  stepHeron,
  stepSnake,
} from '../hedgehogCrossing/rules'
import type { Delta, Escalation, Heron, Snake } from '../hedgehogCrossing/rules'
import {
  INK,
  RAMPS,
  Sparkles,
  backdropRng,
  bandedGradient,
  bevel,
  cachedLayer,
  drawRidge,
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
} from '../snes'
import type { PixelSprite, Ramp } from '../snes'
import { emptyInput } from '../types'
import type {
  ArcadeGameInstance,
  ArcadeGameModule,
  ArcadeGameOptions,
  InputFrame,
} from '../types'

const H = 320
const TOP = 28

/** Painted gameplay art (kr-arcade t-192); every draw falls back to the code-drawn art. */
export const HEDGEHOG_CROSSING_PAINTED = {
  creek: arcadeArt('hedgehog-crossing', 'creek'),
  road: arcadeArt('hedgehog-crossing', 'road'),
  hedgehog: arcadeArt('hedgehog-crossing', 'hedgehog'),
  hoglet: arcadeArt('hedgehog-crossing', 'hoglet'),
  car: arcadeArt('hedgehog-crossing', 'car'),
  log: arcadeArt('hedgehog-crossing', 'log'),
  turtle: arcadeArt('hedgehog-crossing', 'turtle'),
  fox: arcadeArt('hedgehog-crossing', 'fox'),
} as const
const PAINTED = HEDGEHOG_CROSSING_PAINTED
/** Painted sprites carry a margin round the subject; their box is this much wider than a tile. */
const PAINTED_BOX = 20 * 1.4
const SPRITE = { sprite: true, fit: 'contain' } as const
/** Quarter turns for the painted (up-facing) hedgehog. */
const FACING_TURN: Record<string, number> = {
  up: 0,
  right: Math.PI / 2,
  down: Math.PI,
  left: -Math.PI / 2,
}

/** A painted sprite centred on (cx, cy), turned by `turn`, or the fallback. */
function paintedTurned(
  g: CanvasRenderingContext2D,
  src: string,
  cx: number,
  cy: number,
  size: number,
  turn: number,
  fallback: () => void,
) {
  if (!turn)
    return drawPainted(
      g,
      src,
      cx - size / 2,
      cy - size / 2,
      size,
      size,
      fallback,
      SPRITE,
    )
  g.save()
  g.translate(cx, cy)
  g.rotate(turn)
  const drew = drawPainted(
    g,
    src,
    -size / 2,
    -size / 2,
    size,
    size,
    () => {},
    SPRITE,
  )
  g.restore()
  if (!drew) fallback()
  return drew
}
const START_LIVES = 4
const HOP_REPEAT = 4
const TIME_TICKS = 60 * 30
const DEATH_TICKS = 60
const LEVEL_CLEAR_TICKS = 140
const EXTRA_EVERY = 10_000
const BURROWS = 5
const BURROW_REACH = 10

const STEP_POINTS = 10
const HOME_POINTS = 50
const FAMILY_BONUS = 1000
const LADYBUG_POINTS = 200

export { HEDGEHOG_CURVES }

type Thing = {
  x: number
  len: number
  /** A turtle group's dive beat, or a snapping log's yawn beat (-1: never). */
  dive: number
  /** A delivery bot's road sense: which row it is in, and its blinker. */
  bot?: Bot
  cracks?: number
  age?: number
  banks?: { x: number; ttl: number }[]
}
type Lane = LaneSpec & { things: Thing[]; vx: number; clock?: number }
type Hop = {
  fromX: number
  fromRow: number
  toX: number
  toRow: number
  t: number
  ticks: number
  dash: boolean
}
/** A hoglet in the Family Parade: it copies each hop the one ahead made, one hop behind. */
type Hoglet = {
  x: number
  row: number
  hop: Hop | null
  wait: number
  queue: Delta[]
  /** Where it scurries back to (on the median) when bumped. */
  home: number
}
type Lost = { row: number; thing: number; off: number }
type Hazard = { kind: 'splash' | 'bonk'; text: string }
type Particle = {
  x: number
  y: number
  vx: number
  vy: number
  life: number
  color: string
}
type Floater = { x: number; y: number; text: string; life: number }
type Banner = { text: string; sub?: string; ticks: number }

/** How long a newcomer's introduction stays up. */
const INTRO_TICKS = 150

/** Turtle groups dive on this cycle: [start, end) of the submerged stretch. */
const DIVE_PERIOD = 300
const DIVE_WARN = 150
const DIVE_DOWN = 190
const DIVE_UP = 260

function rowY(row: number): number {
  return TOP + row * TILE
}

function burrowX(i: number): number {
  return Math.round(((i + 0.5) * W) / BURROWS)
}

function isCreek(row: number): boolean {
  return row >= 1 && row <= 5
}

function isRoad(row: number): boolean {
  return row >= 7 && row <= 11
}

// --- 16-bit art (utils/arcade/snes.ts) -------------------------------------------

type Facing = 'up' | 'down' | 'left' | 'right'

/** A ramp as the palette digits '0' (deep shadow) to '4' (highlight), plus extra letters. */
function rampPalette(
  ramp: Ramp,
  extra: Record<string, string> = {},
): Record<string, string> {
  return {
    '0': ramp[0],
    '1': ramp[1],
    '2': ramp[2],
    '3': ramp[3],
    '4': ramp[4],
    ...extra,
  }
}

/** The ramp step (0..4) a surface facing (nx, ny) catches, lit from the upper left. */
function litStep(nx: number, ny: number, base: number, spread = 1.6): number {
  const light = -(nx * 0.6 + ny * 0.8)
  return Math.max(0, Math.min(4, Math.round(base + light * spread)))
}

/** Sprite rows painted by a function of each pixel: the procedural sprites below. */
function paintRows(
  w: number,
  h: number,
  paint: (x: number, y: number) => string | null,
): string[] {
  const rows: string[] = []
  for (let y = 0; y < h; y++) {
    let row = ''
    for (let x = 0; x < w; x++) row += paint(x, y) ?? '.'
    rows.push(row)
  }
  return rows
}

const FACING_DIRS: Record<Facing, readonly [number, number]> = {
  up: [0, -1],
  down: [0, 1],
  left: [-1, 0],
  right: [1, 0],
}

const HOG_PALETTE = rampPalette(RAMPS.earth, {
  b: RAMPS.cream[1],
  c: RAMPS.cream[2],
  C: RAMPS.cream[3],
  W: RAMPS.cream[4],
  p: RAMPS.pink[3],
  k: INK,
})

/**
 * A hedgehog seen from above, built per heading so the light stays on the upper left (a
 * baked frame per facing, never a rotated sprite): quilled back, cream face, little feet.
 */
function hedgehogRows(facing: Facing, pose: 'stand' | 'hop' | 'sleep') {
  const [dx, dy] = FACING_DIRS[facing]
  const c = 7
  const reach = pose === 'hop' ? 6.6 : 6
  const front = pose === 'hop' ? 3 : 2
  const back = pose === 'hop' ? -5 : -4
  return paintRows(15, 15, (x, y) => {
    const ox = x - c
    const oy = y - c
    // f runs along the heading, s across it.
    const f = dx * ox + dy * oy
    const s = -dy * ox + dx * oy
    const head = ((f - 4) / 3.1) ** 2 + (s / 3) ** 2
    if (head <= 1 && f >= 2) {
      if (f === 7 && s === 0) return 'k'
      if (f === 5 && Math.abs(s) === 1) return pose === 'sleep' ? 'b' : 'k'
      if (f === 4 && Math.abs(s) === 2) return 'p'
      const step = litStep((x - (c + dx * 4)) / 3, (y - (c + dy * 4)) / 3, 2.4)
      return step <= 1 ? 'b' : step === 2 ? 'c' : step === 3 ? 'C' : 'W'
    }
    const body = ((f + 1) / reach) ** 2 + (s / 6) ** 2
    if (body <= 1) {
      // Quills laid back in chevrons: pale tips, dark roots.
      const base = Math.min(
        3,
        litStep((x - c + dx) / 6, (y - c + dy) / 6, 1.7, 1.4),
      )
      const quill = (((f + Math.abs(s)) % 3) + 3) % 3
      if (quill === 0) return String(Math.min(4, base + 2))
      if (quill === 1) return String(Math.max(0, base - 1))
      return String(base)
    }
    if (
      pose !== 'sleep' &&
      Math.abs(s) === 6 &&
      (f === front || f === front - 1 || f === back || f === back + 1)
    )
      return 'b'
    if (body <= 1.3 && f <= 0 && (f + Math.abs(s)) % 3 === 0) return '0'
    return null
  })
}

const HOG_SPRITES = Object.fromEntries(
  (['up', 'down', 'left', 'right'] as const).map((facing) => [
    facing,
    [
      pixelSprite(hedgehogRows(facing, 'stand'), HOG_PALETTE),
      pixelSprite(hedgehogRows(facing, 'hop'), HOG_PALETTE),
    ] as const,
  ]),
) as Record<Facing, readonly [PixelSprite, PixelSprite]>

const HOG_SLEEP = pixelSprite(hedgehogRows('down', 'sleep'), HOG_PALETTE)

/** A hoglet: half a hedgehog's size, face up, big eyes. */
const HOGLET = pixelSprite(
  [
    '...bcb...',
    '..bcCcb..',
    '..bkCkb..',
    '.2323232.',
    '232323232',
    '323232323',
    '.3232323.',
    '..32323..',
  ],
  HOG_PALETTE,
)

const TURTLE_PALETTE = rampPalette(RAMPS.leaf, {
  s: RAMPS.teal[2],
  S: RAMPS.teal[3],
  k: INK,
  a: mix(RAMPS.leaf[1], RAMPS.water[1], 0.6),
  A: mix(RAMPS.leaf[2], RAMPS.water[2], 0.6),
})

/** A paddling turtle facing right: a shaded, plated shell, head, tail and four flippers. */
function turtleRows(pose: 0 | 1 | 'sink') {
  const cx = 7
  const cy = 6
  const sink = pose === 'sink'
  return paintRows(17, 13, (x, y) => {
    const nx = (x - cx) / 5.6
    const ny = (y - cy) / 5.2
    const d = nx * nx + ny * ny
    if (d <= 1) {
      const step = litStep(nx, ny, 2.2, 1.8)
      if (d > 0.7) return sink ? 'a' : step >= 3 ? '2' : '1'
      if (d < 0.16) return sink ? 'A' : step >= 3 ? '4' : '3'
      const frac = (((Math.atan2(ny, nx) / (Math.PI / 3)) % 1) + 1) % 1
      if (d < 0.28 || frac < 0.14 || frac > 0.86) return sink ? 'a' : '1'
      return sink ? (step >= 3 ? 'A' : 'a') : step >= 3 ? '3' : '2'
    }
    if (sink) return null
    if (((x - 13.6) / 2.4) ** 2 + ((y - cy) / 2) ** 2 <= 1)
      return x === 14 && y === cy - 1 ? 'k' : y < cy ? 'S' : 's'
    if (x === 0 && y === cy) return 's'
    const fore = pose === 0 ? [10, 11] : [8, 9]
    const hind = pose === 0 ? [2, 3] : [3, 4]
    if ((y <= 1 || y >= 11) && fore.includes(x)) return y <= 1 ? 'S' : 's'
    if ((y === 1 || y === 2 || y === 10 || y === 11) && hind.includes(x))
      return y <= 2 ? 'S' : 's'
    return null
  })
}

const TURTLE_SPRITES = [
  pixelSprite(turtleRows(0), TURTLE_PALETTE),
  pixelSprite(turtleRows(1), TURTLE_PALETTE),
] as const
const TURTLE_SINKING = pixelSprite(turtleRows('sink'), TURTLE_PALETTE, {
  outline: RAMPS.water[0],
})

const LOG_PALETTE = rampPalette(RAMPS.earth, {
  r: RAMPS.gold[1],
  y: RAMPS.gold[2],
  Y: RAMPS.gold[3],
  m: RAMPS.leaf[2],
  M: RAMPS.leaf[3],
})

/** A floating log `len` tiles long: bark lit along its top, grooves, knots, moss, a ringed cut end. */
function logRows(len: number) {
  const w = len * TILE - 2
  const rand = backdropRng(70 + len)
  const grooves = Array.from({ length: len * 3 }, () => ({
    x: 2 + Math.floor(rand() * (w - 14)),
    y: 3 + Math.floor(rand() * 6),
    l: 4 + Math.floor(rand() * 9),
  }))
  const knots = Array.from({ length: len }, () => ({
    x: 5 + Math.floor(rand() * (w - 16)),
    y: 3 + Math.floor(rand() * 5),
  }))
  const moss = Array.from({ length: len * 2 }, () =>
    Math.floor(2 + rand() * (w - 10)),
  )
  return paintRows(w, 12, (x, y) => {
    if (x >= w - 4) {
      const ex = (x - (w - 4)) / 3.5
      const ey = (y - 5.5) / 6
      const r = Math.sqrt(ex * ex + ey * ey)
      if (r > 1) return null
      return r < 0.25
        ? 'r'
        : r < 0.5
          ? 'Y'
          : r < 0.65
            ? 'y'
            : r < 0.85
              ? 'Y'
              : 'r'
    }
    if (x === 0 && (y < 2 || y > 9)) return null
    if (x === 1 && (y === 0 || y === 11)) return null
    if (
      y <= 1 &&
      moss.some((m) => x === m || x === m + 1 || (y === 1 && x === m + 2))
    )
      return y === 0 ? 'M' : 'm'
    let step = y <= 2 ? 3 : y <= 6 ? 2 : y <= 9 ? 1 : 0
    if (y === 1 && x % 7 === 3) step = 4
    if (x < 2) step--
    for (const gr of grooves) {
      if (x < gr.x || x >= gr.x + gr.l) continue
      if (y === gr.y) step--
      else if (y === gr.y + 1) step++
    }
    for (const k of knots) {
      if (Math.abs(x - k.x) > 1) continue
      if (y === k.y) return x === k.x ? '0' : '1'
      if (y === k.y + 1 && x === k.x) return '3'
    }
    return String(Math.max(0, Math.min(4, step)))
  })
}

const LOG_SPRITES = [1, 2, 3, 4, 5, 6].map((len) =>
  pixelSprite(logRows(len), LOG_PALETTE),
)

/** Snapping logs: the same bark, gone mossy green, so they read apart from plain logs. */
const SNAP_RAMP = RAMPS.earth.map((c, i) =>
  mix(c, RAMPS.leaf[i]!, 0.42),
) as unknown as Ramp
const SNAPPER_SPRITES = [1, 2, 3, 4, 5, 6].map((len) =>
  pixelSprite(logRows(len), { ...LOG_PALETTE, ...rampPalette(SNAP_RAMP) }),
)

function vehiclePalette(ramp: Ramp) {
  return rampPalette(ramp, {
    G: RAMPS.sky[4],
    g: RAMPS.sky[3],
    q: RAMPS.sky[1],
    e: RAMPS.teal[4],
    y: RAMPS.gold[4],
    Y: RAMPS.gold[3],
    t: RAMPS.steel[0],
    T: RAMPS.steel[3],
    k: INK,
    a: RAMPS.steel[3],
    p: RAMPS.pink[3],
    W: RAMPS.cream[4],
  })
}

/** Robot traffic, side on and facing right: a bubble-top car with a robot at the wheel. */
const CAR_ROWS = [
  '.......p..........',
  '.......a..........',
  '.....3444443......',
  '....3GGgq3gq3.....',
  '...43Geq33gqq3....',
  '.444444444444443..',
  '43333333333333332y',
  '43222222222222221y',
  '3222222222222222Y.',
  '.21tTt11111tTt11..',
  '...TkT.....TkT....',
  '...ttt.....ttt....',
]

const RACER_ROWS = [
  '.43...............',
  '.433......443.....',
  '.4333....4GGq3....',
  '.444444444444444..',
  '4YYYYYYYYYYYYYY43y',
  '322222222222222221',
  '.21tTt1111111tTt1.',
  '...TkT.......TkT..',
  '...ttt.......ttt..',
]

const TRACTOR_ROWS = [
  '..........T.......',
  '...33333..a.......',
  '...4GGq3..a.......',
  '...4Geq3..2.......',
  '...4ggq3444443....',
  '..44444444444443..',
  '..43333333333e332.',
  '..432222222222yy2.',
  'tttt22222222222221',
  'tTTTt11111111ttt1.',
  'TTkTT........TkT..',
  'tTTTt........ttt..',
  '.ttt..............',
]

/** A two-tile robot bus: passenger windows (some with robots aboard), a door, a striped side. */
function busRows() {
  const w = 38
  return paintRows(w, 13, (x, y) => {
    for (const cx of [7, 29]) {
      const dx = Math.abs(x - cx)
      if (y >= 10 && dx <= 2) {
        if (y === 11 && dx === 0) return 'k'
        return dx <= 1 && y === 11 ? 'T' : y === 12 && dx === 2 ? null : 't'
      }
    }
    if (y >= 10) return null
    if ((x === 0 || x === w - 1) && (y === 0 || y === 9)) return null
    if (x === w - 1) return y === 7 || y === 8 ? 'y' : '2'
    if (y === 0) return '4'
    if (y >= 2 && y <= 5) {
      if (x >= 34) return y === 2 || x === 34 ? 'G' : 'g'
      if (x >= 30 && x <= 32) return y === 2 && x === 30 ? 'G' : 'q'
      const seg = (x - 3) % 6
      if (x >= 3 && x < 29 && seg < 4) {
        if (y === 5) return 'q'
        if (y === 3 && seg === 2 && (x - 3) % 12 < 6) return 'e'
        return seg === 0 || y === 2 ? 'G' : 'g'
      }
    }
    if (x >= 30 && x <= 32 && y >= 6) return x === 30 ? '2' : '1'
    if (x === 0) return '1'
    if (y === 1 || y === 6) return '3'
    if (y === 7) return 'W'
    if (y === 8) return '2'
    return '1'
  })
}

/** A delivery bot, side on and facing right: a parcel strapped on top, a face screen, wheels. */
const BOT_ROWS = [
  '..nnnnnnnn........',
  '..nBBBBBBn........',
  '..nbbbybbn....a...',
  '..nbbbybbn....a...',
  '.3444444444444443.',
  '.4333333333GGGG3..',
  '.4322222222GkGk3y.',
  '.432222222GGGGG3y.',
  '.3222222222222221.',
  '.21tTt111111tTt1..',
  '...TkT......TkT...',
  '...ttt......ttt...',
]

const VEHICLE_ROWS: Partial<Record<LaneKind, readonly string[]>> = {
  car: CAR_ROWS,
  racer: RACER_ROWS,
  tractor: TRACTOR_ROWS,
  bus: busRows(),
  bot: BOT_ROWS,
}

/** Vehicle sprites, painted once per kind and lane ramp the first time a lane needs them. */
const VEHICLE_SPRITES = new Map<string, PixelSprite>()

function vehicleSprite(lane: Lane): PixelSprite | null {
  const key = `${lane.kind}:${lane.ramp}`
  const cached = VEHICLE_SPRITES.get(key)
  if (cached) return cached
  const rows = VEHICLE_ROWS[lane.kind]
  if (!rows) return null
  const sprite = pixelSprite(rows, {
    ...vehiclePalette(RAMPS[lane.ramp]),
    n: RAMPS.earth[1],
    b: RAMPS.earth[2],
    B: RAMPS.earth[3],
  })
  VEHICLE_SPRITES.set(key, sprite)
  return sprite
}

const FOX_PALETTE = rampPalette(RAMPS.rust, {
  n: RAMPS.pink[2],
  w: RAMPS.cream[3],
  W: '#ffffff',
  k: INK,
})

/** The fox, snoozing face-out of a burrow; frame 1 flicks an ear. */
function foxRows(frame: 0 | 1) {
  return paintRows(15, 12, (x, y) => {
    for (const [ex, side] of [
      [2.5, -1],
      [11.5, 1],
    ] as const) {
      const yy = y - (frame === 1 && side > 0 ? 1 : 0)
      const reach = yy * 0.55 + 0.5
      if (yy >= 0 && yy <= 4 && Math.abs(x - ex) <= reach) {
        if (yy >= 2 && Math.abs(x - ex) <= reach - 1.1) return 'n'
        return x < ex ? '3' : '2'
      }
    }
    const hx = (x - 7) / 7.4
    const hy = (y - 6.8) / 4.6
    if (hx * hx + hy * hy > 1) return null
    if (y === 6 && (x === 3 || x === 4 || x === 10 || x === 11)) return 'k'
    const mx = (x - 7) / 3.6
    const my = (y - 9.2) / 2.4
    if (mx * mx + my * my <= 1) {
      if (y === 8 && x >= 6 && x <= 8) return 'k'
      return my < 0 && mx < 0.3 ? 'W' : 'w'
    }
    if (y >= 9 && Math.abs(x - 7) >= 5) return 'w'
    return String(litStep(hx, hy, 2.2, 1.6))
  })
}

const FOX_SPRITES = [
  pixelSprite(foxRows(0), FOX_PALETTE),
  pixelSprite(foxRows(1), FOX_PALETTE),
] as const

const LADYBUG_PALETTE = {
  h: RAMPS.steel[0],
  w: '#ffffff',
  r: RAMPS.ember[1],
  R: RAMPS.ember[2],
  L: RAMPS.ember[3],
  X: RAMPS.ember[4],
  q: rgba(RAMPS.sky[4], 0.7),
}
const LADYBUG_SPRITES = [
  pixelSprite(
    [
      '...hwhwh...',
      '..rLLhRRr..',
      '.rLXLhRhRr.',
      '.rLhLhRRRr.',
      '.rRRRhRhRr.',
      '.rRhRhRRrr.',
      '..rRRhRrr..',
      '...rrhrr...',
    ],
    LADYBUG_PALETTE,
  ),
  pixelSprite(
    [
      '...hwhwh...',
      'qrLLqhqRRrq',
      'rLXLqhqRhRr',
      'rLhLqhqRRRr',
      'rRRRqhqRhRr',
      'qrRhqhqRrrq',
      '.qrr.h.rrq.',
      '.....h.....',
    ],
    LADYBUG_PALETTE,
  ),
] as const

const DIZZY_STAR = pixelSprite(['..y..', '.yYy.', 'yYWYy', '.yYy.', '..y..'], {
  y: RAMPS.gold[2],
  Y: RAMPS.gold[3],
  W: RAMPS.gold[4],
})

const WATER_BANDS = [
  RAMPS.water[0],
  RAMPS.water[1],
  mix(RAMPS.water[1], RAMPS.water[2], 0.6),
  RAMPS.water[1],
  mix(RAMPS.water[1], RAMPS.water[2], 0.4),
  RAMPS.water[1],
]
const ASPHALT_BANDS = [
  mix(RAMPS.steel[1], RAMPS.night[2], 0.35),
  mix(RAMPS.steel[0], RAMPS.steel[1], 0.45),
  RAMPS.steel[0],
  mix(RAMPS.steel[0], RAMPS.night[0], 0.4),
]
const SKY_BANDS = [
  RAMPS.night[0],
  RAMPS.night[2],
  RAMPS.purple[1],
  mix(RAMPS.purple[1], RAMPS.pink[1], 0.6),
  RAMPS.pink[1],
]
const FLOWER_COLOURS = [
  RAMPS.pink[3],
  RAMPS.gold[3],
  RAMPS.teal[3],
  RAMPS.cream[4],
]
const FAR_HILLS = ridge(5, W, 9, 4)
const NEAR_HILLS = ridge(9, W, 6, 2)
const SKY_STARS = starField(23, 18, W, 12)
/** Moving glints on the creek: one row of them per creek lane. */
const SHIMMER = (() => {
  const rand = backdropRng(31)
  return Array.from({ length: 30 }, (_, i) => ({
    row: 1 + (i % 5),
    x: rand() * (W + 40),
    y: 3 + Math.floor(rand() * 14),
    w: 3 + Math.floor(rand() * 6),
    speed: 0.15 + rand() * 0.25,
    phase: rand() * Math.PI * 2,
  }))
})()

// --- lane behaviours: each lane kind's spawn, step, touch and draw ---------------------

/** What the lanes need from the game while they step. */
type LaneWorld = {
  rng: () => number
  laneAt(row: number): Lane | undefined
  /** Everything on the road in this row right now (cars, and bots in or merging into it). */
  occupants(row: number): Thing[]
}

type LaneBehaviour = {
  spawn(spec: LaneSpec, esc: Escalation, rng: () => number): Thing[]
  step(lane: Lane, world: LaneWorld): void
  /** A thing as it will be `dt` ticks from now (for the pilot's look-ahead). */
  project(lane: Lane, t: Thing, dt: number): Thing
  /** What a body at x on `row` meets on this thing at tick `at`; `pad` is a cautious margin. */
  touch(
    lane: Lane,
    t: Thing,
    x: number,
    row: number,
    at: number,
    pad: number,
  ): Touch | null
  draw(g: CanvasRenderingContext2D, lane: Lane, t: Thing, tick: number): void
}

function submergedAt(t: Thing, at: number): boolean {
  if (t.dive < 0) return false
  const phase = (at + t.dive) % DIVE_PERIOD
  return phase >= DIVE_DOWN && phase < DIVE_UP
}

/** A lane's things spaced evenly round the wrap, from one seeded offset. */
function spread(spec: LaneSpec, len: number, rng: () => number): Thing[] {
  const gap = SPAN / spec.count
  const offset = rng() * gap
  return Array.from({ length: spec.count }, (_, i) => ({
    x: -70 + offset + i * gap,
    len,
    dive: -1,
  }))
}

function wrapX(lane: Lane, x: number, len: number): number {
  while (lane.vx > 0 && x > W + 30) x -= SPAN
  while (lane.vx < 0 && x + len * TILE < -30) x += SPAN
  return x
}

function drift(lane: Lane) {
  for (const t of lane.things) t.x = wrapX(lane, t.x + lane.vx, t.len)
}

function shift(lane: Lane, t: Thing, dt: number): Thing {
  return { ...t, x: wrapX(lane, t.x + lane.vx * dt, t.len) }
}

/** Does a body at x overlap this thing (traffic)? */
function hits(t: Thing, x: number, pad: number): boolean {
  return x + HALF - 4 + pad > t.x && x - HALF + 4 - pad < t.x + t.len * TILE
}

/** Is a body at x standing on this thing (a platform)? */
function rides(t: Thing, x: number, pad: number): boolean {
  return x > t.x + 2 + pad && x < t.x + t.len * TILE - 2 - pad
}

/** Where a delivery bot is drawn: in its row, or partway across while it merges. */
function botY(lane: Lane, t: Thing): number {
  const b = t.bot
  if (!b) return rowY(lane.row)
  if (b.merge <= 0) return rowY(b.at)
  const f = 1 - b.merge / BOT_MERGE
  return rowY(b.at) + (rowY(b.to) - rowY(b.at)) * f
}

function drawVehicle(
  g: CanvasRenderingContext2D,
  lane: Lane,
  x: number,
  y: number,
  w: number,
) {
  const sprite = vehicleSprite(lane)
  if (!sprite) return
  const cx = x + w / 2
  dropShadow(g, cx + 1, y + TILE - 4, w / 2 - 1, 2.5, 0.45)
  if (lane.kind === 'racer') {
    // Speed streaks trailing the racer.
    g.fillStyle = rgba(RAMPS.pink[4], 0.7)
    for (let i = 1; i <= 3; i++) {
      g.fillRect(
        Math.round(lane.dir > 0 ? x - i * 6 : x + w + i * 6 - 4),
        y + 7 + i * 3,
        4,
        1,
      )
    }
  }
  const pixel = () =>
    drawSprite(g, sprite, cx, y + TILE - 3, {
      anchor: 'feet',
      flipX: lane.dir < 0,
    })
  if (lane.kind === 'car') {
    const bw = w * 1.35
    drawPainted(g, PAINTED.car, cx - bw / 2, y + TILE - 1 - bw, bw, bw, pixel, {
      ...SPRITE,
      flipX: lane.dir < 0,
    })
  } else pixel()
  // Headlamps: the robots' eyes light the road ahead.
  const front = lane.dir > 0 ? x + w + 2 : x - 2
  glow(g, front, y + 10, 7, RAMPS.gold[3], 0.3)
}

function drawBot(
  g: CanvasRenderingContext2D,
  lane: Lane,
  t: Thing,
  tick: number,
) {
  const w = t.len * TILE
  const y = botY(lane, t)
  drawVehicle(g, lane, t.x, y, w)
  const b = t.bot
  if (!b || b.blink <= 0 || Math.floor(tick / 8) % 2 === 1) return
  // The tell: an amber blinker on the side it is about to move to, and an arrow.
  const up = b.to < b.at
  const lx = Math.round(lane.dir > 0 ? t.x + w - 4 : t.x + 2)
  const ly = Math.round(up ? y + 2 : y + TILE - 5)
  glow(g, lx + 1, ly + 1, 8, RAMPS.gold[3], 0.6)
  g.fillStyle = INK
  g.fillRect(lx - 1, ly - 1, 4, 4)
  g.fillStyle = RAMPS.gold[4]
  g.fillRect(lx, ly, 2, 2)
  drawText(g, up ? '↑' : '↓', t.x + w / 2, up ? y - 7 : y + TILE - 2, {
    align: 'center',
    color: RAMPS.gold[3],
    outline: INK,
  })
}

function drawLog(
  g: CanvasRenderingContext2D,
  lane: Lane,
  t: Thing,
  tick: number,
) {
  const y = rowY(lane.row)
  const w = t.len * TILE
  const x = Math.round(t.x)
  // A dark wake under the log, foam curling off its leading end.
  g.fillStyle = rgba(INK, 0.32)
  g.fillRect(x + 3, y + 15, w - 4, 3)
  const sprites = lane.kind === 'snapper' ? SNAPPER_SPRITES : LOG_SPRITES
  const sprite = sprites[t.len - 1] ?? sprites[2]!
  const pixel = () =>
    drawSprite(g, sprite, x, y + 3, {
      anchor: 'topleft',
      flipX: lane.dir < 0,
    })
  // The painted log is stretched along the log's length, past the image's margin.
  if (lane.kind === 'snapper') pixel()
  else
    drawPainted(
      g,
      PAINTED.log,
      x - w * 0.08,
      y - 2,
      w * 1.16,
      TILE + 4,
      pixel,
      {
        sprite: true,
        fit: 'stretch',
        flipX: lane.dir < 0,
      },
    )
  const nose = lane.dir > 0 ? x + w + 1 : x - 3
  const f = Math.floor(tick / 8) % 2
  g.fillStyle = RAMPS.water[4]
  g.fillRect(nose, y + 5 + f * 2, 2, 1)
  g.fillRect(nose + lane.dir, y + 12 - f * 2, 2, 1)
  g.fillStyle = RAMPS.water[3]
  g.fillRect(nose + lane.dir * 2, y + 8 + f, 1, 1)
}

/** A snapping log: a mossy log whose leading end has eyes, and, when it yawns, jaws. */
function drawSnapper(
  g: CanvasRenderingContext2D,
  lane: Lane,
  t: Thing,
  tick: number,
) {
  drawLog(g, lane, t, tick)
  const y = rowY(lane.row)
  const w = t.len * TILE
  const dir = lane.dir
  const head = Math.round(dir > 0 ? t.x + w : t.x)
  const phase = snapPhase(t.dive, tick)
  if (phase === 'yawn') {
    // The jaws open across the head half: a wedge of pink mouth and little cream teeth.
    const into = ((tick + t.dive) % SNAP_PERIOD) - (SNAP_PERIOD - SNAP_YAWN)
    const open = Math.min(1, into / 8) * (into > SNAP_YAWN - 8 ? 0.6 : 1)
    const tip = head - dir * (w / 2)
    const mid = y + 10
    const top = mid - 7 * open
    const bottom = mid + 6 * open
    g.fillStyle = INK
    g.beginPath()
    g.moveTo(tip, mid)
    g.lineTo(head + dir, top - 1)
    g.lineTo(head + dir, bottom + 1)
    g.closePath()
    g.fill()
    g.fillStyle = RAMPS.pink[1]
    g.beginPath()
    g.moveTo(tip + dir * 3, mid)
    g.lineTo(head - dir, top + 1)
    g.lineTo(head - dir, bottom - 1)
    g.closePath()
    g.fill()
    g.fillStyle = RAMPS.cream[4]
    for (let i = 1; i <= 3; i++) {
      const tx = Math.round(head - dir * i * (w / 8))
      const f = 1 - (i * (w / 8)) / (w / 2)
      g.fillRect(tx, Math.round(mid - 7 * open * f) + 1, 1, 2)
      g.fillRect(tx, Math.round(mid + 6 * open * f) - 3, 1, 2)
    }
  }
  // Eyes on top of the head end: shut while it dozes; open, and glowing, before it yawns.
  for (const back of [9, 15]) {
    const ex = Math.round(head - dir * back)
    if (phase === 'doze') {
      g.fillStyle = INK
      g.fillRect(ex - 1, y + 4, 3, 1)
      continue
    }
    if (phase === 'eyes') glow(g, ex, y + 4, 6, RAMPS.gold[3], 0.45)
    g.fillStyle = INK
    g.fillRect(ex - 2, y + 2, 5, 5)
    g.fillStyle = phase === 'yawn' ? RAMPS.ember[4] : RAMPS.gold[4]
    g.fillRect(ex - 1, y + 3, 3, 3)
    g.fillStyle = INK
    g.fillRect(ex + (dir > 0 ? 1 : -1), y + 4, 1, 1)
  }
}

function drawTurtles(
  g: CanvasRenderingContext2D,
  lane: Lane,
  t: Thing,
  tick: number,
) {
  const dir = lane.dir
  const cy = rowY(lane.row) + TILE / 2
  if (submergedAt(t, tick)) {
    // Rings and bubbles where the turtles went down.
    g.save()
    g.lineWidth = 1
    for (let i = 0; i < t.len; i++) {
      const cx = Math.round(t.x + i * TILE + TILE / 2)
      const grow = ((tick + i * 7) % 24) / 24
      g.strokeStyle = rgba(RAMPS.water[4], 0.7 * (1 - grow))
      g.beginPath()
      g.ellipse(cx, cy, 4 + grow * 5, 2 + grow * 3, 0, 0, Math.PI * 2)
      g.stroke()
      g.fillStyle = RAMPS.water[4]
      const b = Math.floor(tick / 10 + i) % 3
      g.fillRect(cx - 2 + b * 2, cy - 2 - b, 1, 1)
    }
    g.restore()
    return
  }
  const phase = t.dive < 0 ? -1 : (tick + t.dive) % DIVE_PERIOD
  const warning = phase >= DIVE_WARN && phase < DIVE_DOWN
  const surfacing = phase >= DIVE_UP && phase < DIVE_UP + 14
  const sinking = surfacing || (warning && Math.floor(tick / 6) % 2 === 0)
  for (let i = 0; i < t.len; i++) {
    const cx = t.x + i * TILE + TILE / 2
    g.fillStyle = rgba(RAMPS.water[0], 0.45)
    g.beginPath()
    g.ellipse(cx + 1, cy + 3, 7, 3, 0, 0, Math.PI * 2)
    g.fill()
    const paddle = Math.floor((tick + i * 5) / 10) % 2
    const sprite = sinking
      ? TURTLE_SINKING
      : paddle
        ? TURTLE_SPRITES[1]
        : TURTLE_SPRITES[0]
    const pixel = () => drawSprite(g, sprite, cx, cy, { flipX: dir < 0 })
    if (sinking) pixel()
    else
      drawPainted(
        g,
        PAINTED.turtle,
        cx - PAINTED_BOX / 2,
        cy - PAINTED_BOX / 2 + paddle,
        PAINTED_BOX,
        PAINTED_BOX,
        pixel,
        { ...SPRITE, flipX: dir < 0 },
      )
  }
}

function drawShopper(
  g: CanvasRenderingContext2D,
  lane: Lane,
  t: Thing,
  tick: number,
) {
  const x = Math.round(t.x + TILE / 2)
  const y = rowY(lane.row) + 10
  const step = Math.floor(tick / 12) % 2
  dropShadow(g, x, y + 8, 6, 2, 0.4)
  g.fillStyle = RAMPS.steel[2]
  g.fillRect(x - 4, y - 4, 8, 10)
  g.fillStyle = RAMPS.cream[3]
  g.fillRect(x - 5, y - 9, 10, 6)
  g.fillStyle = INK
  g.fillRect(x + (lane.dir > 0 ? 1 : -3), y - 7, 2, 2)
  g.fillStyle = RAMPS.teal[4]
  g.fillRect(x - 5, y + 6, 3, 3 + step)
  g.fillRect(x + 2, y + 6, 3, 4 - step)
}

function drawBarrel(
  g: CanvasRenderingContext2D,
  lane: Lane,
  t: Thing,
  tick: number,
) {
  const x = Math.round(t.x + TILE / 2)
  const y = rowY(lane.row) + 10
  g.save()
  g.translate(x, y)
  g.rotate(tick * lane.vx * 0.08)
  shadedOrb(g, 0, 0, 8, RAMPS.rust)
  g.strokeStyle = RAMPS.gold[3]
  g.lineWidth = 2
  g.beginPath()
  g.moveTo(-6, -2)
  g.lineTo(6, -2)
  g.moveTo(-6, 3)
  g.lineTo(6, 3)
  g.stroke()
  g.restore()
}

function drawCrate(
  g: CanvasRenderingContext2D,
  lane: Lane,
  t: Thing,
  tick: number,
) {
  const x = Math.round(t.x)
  const y = rowY(lane.row) + 3 + Math.sin(tick / 16) * 1.5
  const w = t.len * TILE - 3
  g.fillStyle = RAMPS.earth[2]
  g.fillRect(x + 1, y, w, 12)
  g.fillStyle = RAMPS.gold[2]
  g.fillRect(x + 3, y + 2, w - 4, 7)
  g.strokeStyle = RAMPS.earth[4]
  g.lineWidth = 2
  g.strokeRect(x + 1, y, w, 12)
}

const VEHICLE: LaneBehaviour = {
  spawn: (spec, _esc, rng) => spread(spec, spec.len, rng),
  step: drift,
  project: shift,
  touch: (lane, t, x, row, _at, pad) =>
    row === lane.row && hits(t, x, pad) ? 'hit' : null,
  draw: (g, lane, t) => drawVehicle(g, lane, t.x, rowY(lane.row), t.len * TILE),
}

const countryRide: LaneBehaviour = {
  spawn: (spec, _esc, rng) => spread(spec, spec.len, rng),
  step: drift,
  project: shift,
  touch: (_lane, t, x, _row, _at, pad) => (rides(t, x, pad) ? 'ride' : null),
  draw: countryPlatform,
}
function countryPlatform(
  g: CanvasRenderingContext2D,
  l: Lane,
  t: Thing,
  tick: number,
) {
  const y = rowY(l.row),
    w = t.len * TILE
  if (l.kind === 'sheep') {
    for (let i = 0; i < t.len; i++) {
      const x = t.x + i * TILE + 10
      shadedOrb(g, x, y + 10, 9, RAMPS.cream)
      shadedOrb(g, x + l.dir * 7, y + 9, 4, RAMPS.steel)
      g.fillStyle = INK
      g.fillRect(x - 4, y + 17, 2, 3)
      g.fillRect(x + 4, y + 17, 2, 3)
    }
  } else if (l.kind === 'ducks' || l.kind === 'swan') {
    for (let i = 0; i < t.len; i++) {
      const x = t.x + i * TILE + 10
      const ramp = l.kind === 'swan' ? RAMPS.cream : RAMPS.gold
      shadedOrb(g, x, y + 12, 7, ramp)
      shadedOrb(g, x + l.dir * 5, y + 6, 4, ramp)
      g.fillStyle = RAMPS.ember[3]
      g.fillRect(x + l.dir * 8, y + 7, 4, 2)
    }
    if (l.kind === 'swan' && swanPhase(t.dive, tick) >= 180)
      drawText(g, 'HISS', t.x + w / 2, y, {
        align: 'center',
        color: RAMPS.gold[4],
        outline: INK,
      })
  } else {
    bevel(g, t.x, y + 2, w, TILE - 4, RAMPS.earth)
    bevel(g, t.x + 4, y + 4, w - 8, TILE - 8, RAMPS.steel)
    g.fillStyle = RAMPS.cream[3]
    for (let x = t.x + 8; x < t.x + w - 5; x += 20) g.fillRect(x, y + 6, 12, 5)
  }
}
// Deterministic sway and weave are used by both collision forecasts and the renderer.
export const ropeOffset = (tick: number) => 18 * Math.sin(tick / 40)
// The rope bridge spans the gorge almost bank to bank. Every rapids row runs one
// way, so a shorter bridge left the far upstream burrow out of reach of any hop
// or dash and made each River Gorge crossing unwinnable.
export const ROPE_X = 22
const ROPE_LEN = 15
export const skatingRow = (row: number, tick: number) =>
  row + Math.sin(tick / 38 + row) * (row % 2 === 0 ? 1 : -1) * 0.9
function rideDrift(lane: Lane | undefined, dt: number, from = 0): number {
  if (!lane) return 0
  if (lane.kind === 'rope') {
    const clock = lane.clock ?? 0
    return ropeOffset(clock + from + dt) - ropeOffset(clock + from)
  }
  return lane.vx * dt
}
function nextPlough(lane: Lane, t: Thing, dt: number): Thing {
  let x = t.x,
    age = t.age ?? 0
  let banks = (t.banks ?? []).map((b) => ({ ...b }))
  for (let i = 0; i < dt; i++) {
    x = wrapX(lane, x + lane.vx, t.len)
    age++
    banks = banks
      .map((b) => ({ ...b, ttl: b.ttl - 1 }))
      .filter((b) => b.ttl > 0)
    if (age % 70 === 0 && x > 20 && x < W - 20) {
      const behind = lane.dir > 0 ? x - 16 : x + t.len * TILE + 16
      banks.push({ x: behind, ttl: 125 })
    }
  }
  return { ...t, x, age, banks }
}
function iceArt(g: CanvasRenderingContext2D, l: Lane, t: Thing, tick: number) {
  const y = rowY(l.row),
    w = t.len * TILE
  bevel(g, t.x, y + 2, w, TILE - 4, RAMPS.sky)
  g.fillStyle = RAMPS.cream[4]
  g.fillRect(t.x + 4, y + 4, w - 8, 2)
  if (t.cracks) {
    g.strokeStyle = RAMPS.night[2]
    g.beginPath()
    g.moveTo(t.x + w / 2 - 8, y + 2)
    g.lineTo(t.x + w / 2 + 4, y + 8)
    g.lineTo(t.x + w / 2 - 4, y + 13)
    g.lineTo(t.x + w / 2 + 10, y + 18)
    g.stroke()
  }
  if ((t.cracks ?? 0) >= 3) {
    g.fillStyle = RAMPS.water[2]
    g.fillRect(t.x, y, w, TILE)
  }
  if (l.kind === 'ice') {
    g.fillStyle = rgba(RAMPS.cream[4], 0.7)
    for (let x = 0; x < W; x += 20) g.fillRect(x + (tick % 10), y + 8, 6, 1)
  }
}
function stormPlatform(
  g: CanvasRenderingContext2D,
  l: Lane,
  t: Thing,
  tick: number,
) {
  const y = rowY(l.row),
    w = t.len * TILE
  if (l.kind === 'rope') {
    bevel(g, t.x, y + 3, w, TILE - 6, RAMPS.earth)
    g.strokeStyle = RAMPS.gold[3]
    g.beginPath()
    g.moveTo(t.x, y + 3)
    g.quadraticCurveTo(
      t.x + w / 2,
      y + 10 + Math.sin(tick / 30) * 5,
      t.x + w,
      y + 3,
    )
    g.stroke()
    for (let x = t.x + 8; x < t.x + w; x += 10) {
      g.fillStyle = RAMPS.earth[1]
      g.fillRect(x, y + 5, 2, 10)
    }
  } else {
    if (l.kind === 'waterfall') {
      g.fillStyle = RAMPS.water[3]
      g.fillRect(0, y, W, TILE)
      for (let x = 0; x < W; x += 15) {
        g.fillStyle = RAMPS.cream[3]
        g.fillRect(x, y + ((tick + x) % 15), 3, 6)
      }
    }
    bevel(g, t.x, y + 2, w, TILE - 4, RAMPS.earth)
    for (let x = t.x + 5; x < t.x + w - 3; x += 12) {
      g.fillStyle = RAMPS.gold[2]
      g.fillRect(x, y + 4, 8, 12)
    }
  }
}
export const LANE_BEHAVIOURS: Record<LaneKind, LaneBehaviour> = {
  floe: {
    ...countryRide,
    step: (l) => {
      for (const t of l.things) {
        const x = wrapX(l, t.x + l.vx, t.len)
        if (Math.abs(x - t.x) > W) t.cracks = 0
        t.x = x
      }
    },
    touch: (_l, t, x, _row, _at, pad) =>
      (t.cracks ?? 0) < 3 && rides(t, x, pad) ? 'ride' : null,
    draw: iceArt,
  },
  ice: {
    ...countryRide,
    spawn: () => [{ x: -20, len: 16, dive: -1 }],
    draw: iceArt,
  },
  skater: {
    ...VEHICLE,
    touch: (l, t, x, row, at, pad) =>
      Math.abs(skatingRow(l.row, at) - row) < 0.65 && hits(t, x, pad)
        ? 'hit'
        : null,
    draw: (g, l, t, tick) => {
      const y = rowY(skatingRow(l.row, tick)),
        x = t.x + (t.len * TILE) / 2
      g.strokeStyle = RAMPS.cream[4]
      g.beginPath()
      g.moveTo(x - l.dir * 25, y + 13)
      g.quadraticCurveTo(
        x - l.dir * 14,
        y + 7 + Math.sin(tick / 8) * 5,
        x,
        y + 13,
      )
      g.stroke()
      shadedOrb(g, x, y + 9, 7, RAMPS.sky)
      bevel(g, x - 5, y + 12, 10, 4, RAMPS.steel)
    },
  },
  plough: {
    ...VEHICLE,
    step: (l) => {
      l.things = l.things.map((t) => nextPlough(l, t, 1))
    },
    project: nextPlough,
    touch: (l, t, x, row, _at, pad) =>
      row === l.row &&
      (hits(t, x, pad) ||
        (t.banks ?? []).some((b) => Math.abs(b.x - x) < 13 + pad))
        ? 'hit'
        : null,
    draw: (g, l, t, tick) => {
      const y = rowY(l.row),
        w = t.len * TILE
      bevel(g, t.x, y + 3, w, TILE - 5, RAMPS.gold)
      bevel(g, t.x + (l.dir > 0 ? w - 8 : 0), y + 2, 9, TILE - 3, RAMPS.steel)
      glow(
        g,
        t.x + w / 2,
        y + 4,
        9,
        RAMPS.ember[4],
        tick % 24 < 12 ? 0.9 : 0.25,
      )
      for (const bank of t.banks ?? []) {
        bevel(g, bank.x - 12, y + 7, 24, 10, RAMPS.cream)
        g.fillStyle = RAMPS.sky[2]
        g.fillRect(bank.x - 10, y + 15, 20, 2)
      }
    },
  },
  rapids: { ...countryRide, draw: stormPlatform },
  rope: {
    ...countryRide,
    spawn: () => [{ x: ROPE_X, len: ROPE_LEN, dive: -1 }],
    step: (l) => {
      l.clock = (l.clock ?? 0) + 1
      for (const t of l.things) t.x = ROPE_X + ropeOffset(l.clock)
    },
    project: (l, t, dt) => ({
      ...t,
      x: ROPE_X + ropeOffset((l.clock ?? 0) + dt),
    }),
    draw: stormPlatform,
  },
  waterfall: { ...countryRide, draw: stormPlatform },
  branch: {
    ...VEHICLE,
    touch: (l, _t, x, row, at, pad) =>
      row === l.row &&
      branchPhase(row, at) >= 240 &&
      branchPhase(row, at) < 280 &&
      Math.abs(x - branchColumn(row, at)) < 35 + pad
        ? 'hit'
        : null,
    draw: (g, l, _t, tick) => {
      const y = rowY(l.row),
        x = branchColumn(l.row, tick),
        p = branchPhase(l.row, tick)
      if (p >= 180 && p < 280) {
        g.fillStyle = rgba(INK, p < 240 ? 0.35 : 0.8)
        g.fillRect(x - 35, y, 70, TILE)
        if (p >= 240) {
          bevel(g, x - 35, y + 6, 70, 9, RAMPS.earth)
          bevel(g, x - 8, y + 2, 8, 14, RAMPS.earth)
        } else
          drawText(g, 'LOOK OUT', x, y + 6, {
            align: 'center',
            color: RAMPS.gold[4],
            outline: INK,
          })
      }
    },
  },

  train: {
    ...VEHICLE,
    touch: (l, _t, _x, row, at) =>
      row === l.row && trainPhase(row, at) >= 300 && trainPhase(row, at) < 345
        ? 'hit'
        : null,
    draw: (g, l, _t, tick) => {
      const y = rowY(l.row),
        p = trainPhase(l.row, tick)
      g.fillStyle = RAMPS.steel[4]
      g.fillRect(0, y + 4, W, 2)
      g.fillRect(0, y + 15, W, 2)
      for (let x = 0; x < W; x += 12) {
        g.fillStyle = RAMPS.earth[2]
        g.fillRect(x, y + 3, 3, 15)
      }
      if (p >= 180) {
        const active = p >= 300 && p < 345
        glow(g, 12, y + 10, 15, RAMPS.ember[3], 0.8)
        drawText(
          g,
          active
            ? 'TRAIN'
            : p < 300
              ? 'WAIT ' + Math.ceil((300 - p) / 60) + 'S'
              : 'CLEAR',
          W / 2,
          y + 6,
          { align: 'center', color: RAMPS.gold[4], outline: INK },
        )
      }
      if (p >= 300 && p < 345) {
        bevel(g, 0, y + 2, W, TILE - 4, RAMPS.rust)
        for (let x = 8; x < W; x += 36) bevel(g, x, y + 4, 22, 8, RAMPS.sky)
      }
    },
  },
  lock: {
    ...countryRide,
    touch: (l, t, x, _r, at, pad) =>
      lockDry(l.row, at) || rides(t, x, pad) ? 'ride' : null,
    draw: (g, l, t, tick) => {
      const y = rowY(l.row)
      if (lockDry(l.row, tick)) {
        g.fillStyle = RAMPS.earth[2]
        g.fillRect(0, y, W, TILE)
        drawText(g, 'LOCK DRAINED', W / 2, y + 6, {
          align: 'center',
          color: RAMPS.cream[4],
        })
      } else {
        countryPlatform(g, l, t, tick)
        drawText(g, 'LOCK FULL', W / 2, y + 6, {
          align: 'center',
          color: RAMPS.cream[4],
          outline: INK,
        })
      }
    },
  },
  barge: { ...countryRide, draw: countryPlatform },
  sheep: { ...countryRide, draw: countryPlatform },
  ducks: { ...countryRide, draw: countryPlatform },
  swan: {
    ...countryRide,
    spawn: (spec, _esc, rng) =>
      spread(spec, spec.len, rng).map((t) => ({
        ...t,
        dive: Math.floor(rng() * 300),
      })),
    touch: (_l, t, x, _row, at, pad) =>
      rides(t, x, pad)
        ? swanPhase(t.dive, at) >= 240
          ? 'bite'
          : 'ride'
        : null,
    draw: countryPlatform,
  },
  combine: {
    ...VEHICLE,
    draw: (g, l, t) => {
      const y = rowY(l.row),
        w = t.len * TILE
      glow(g, t.x + (l.dir > 0 ? w : 0), y + 10, 22, RAMPS.gold[2], 0.6)
      bevel(g, t.x, y + 2, w, TILE - 4, RAMPS.gold)
      bevel(g, t.x + 10, y + 4, w - 24, 8, RAMPS.steel)
      g.fillStyle = RAMPS.earth[1]
      g.fillRect(t.x + (l.dir > 0 ? w - 12 : 0), y + 5, 12, 12)
    },
  },
  sprinkler: {
    ...VEHICLE,
    touch: (l, _t, x, row, at, pad) =>
      row === l.row &&
      sprinklerPhase(row, at) >= 150 &&
      sprinklerPhase(row, at) < 205 &&
      Math.abs(x - (60 + ((row * 47) % 160))) < 50 + pad
        ? 'hit'
        : null,
    draw: (g, l, _t, tick) => {
      const y = rowY(l.row),
        x = 60 + ((l.row * 47) % 160),
        p = sprinklerPhase(l.row, tick)
      shadedOrb(g, x, y + 12, 5, RAMPS.steel)
      if (p >= 110 && p < 205) {
        g.fillStyle = rgba(RAMPS.sky[3], p < 150 ? 0.25 : 0.65)
        g.fillRect(x - 50, y, 100, TILE)
      }
      if (p >= 150 && p < 205)
        for (let i = -4; i <= 4; i++) {
          g.fillStyle = RAMPS.sky[4]
          g.fillRect(x + i * 11, y + ((tick + i * 3) % 15), 2, 5)
        }
    },
  },
  car: VEHICLE,
  tractor: VEHICLE,
  racer: VEHICLE,
  bus: VEHICLE,
  shopper: { ...VEHICLE, draw: drawShopper },
  barrel: { ...VEHICLE, draw: drawBarrel },
  crate: {
    spawn: (spec, esc, rng) =>
      spread(spec, Math.max(2, spec.len - esc.logTrim), rng),
    step: drift,
    project: shift,
    touch: (_lane, t, x, _row, _at, pad) => (rides(t, x, pad) ? 'ride' : null),
    draw: drawCrate,
  },
  log: {
    spawn: (spec, esc, rng) =>
      spread(spec, Math.max(2, spec.len - esc.logTrim), rng),
    step: drift,
    project: shift,
    touch: (_lane, t, x, _row, _at, pad) => (rides(t, x, pad) ? 'ride' : null),
    draw: drawLog,
  },
  turtles: {
    spawn: (spec, esc, rng) => {
      const things = spread(spec, spec.len, rng)
      // Some turtle groups dive, each on its own beat.
      const groups = Math.min(esc.divingGroups, things.length)
      for (let i = 0; i < groups; i += esc.diveStride) {
        things[i]!.dive = Math.floor(rng() * DIVE_PERIOD)
      }
      return things
    },
    step: drift,
    project: shift,
    touch: (_lane, t, x, _row, at, pad) =>
      rides(t, x, pad) && !submergedAt(t, at) ? 'ride' : null,
    draw: drawTurtles,
  },
  snapper: {
    spawn: (spec, esc, rng) => {
      // Long enough for a head half and a tail half; each wakes on its own beat.
      const things = spread(spec, Math.max(3, spec.len - esc.logTrim), rng)
      for (const t of things) t.dive = Math.floor(rng() * SNAP_PERIOD)
      return things
    },
    step: drift,
    project: shift,
    touch: (lane, t, x, _row, at, pad) =>
      snapperTouch(t.x, t.len, lane.dir, x, snapPhase(t.dive, at), pad),
    draw: drawSnapper,
  },
  bot: {
    spawn: (spec, _esc, rng) =>
      spread(spec, spec.len, rng).map((t) => ({
        ...t,
        bot: newBot(spec.row, 60 + Math.floor(rng() * 120)),
      })),
    step: (lane, world) => {
      drift(lane)
      const pair = lane.pair
      if (pair === undefined) return
      const pairVx = world.laneAt(pair)?.vx ?? 0
      for (const t of lane.things) {
        if (!t.bot) continue
        stepBot(
          t.bot,
          t,
          lane.vx,
          pairVx,
          lane.row,
          pair,
          world.occupants,
          world.rng,
        )
      }
    },
    project: (lane, t, dt) => {
      const moved = shift(lane, t, dt)
      if (!t.bot) return moved
      const bot = { ...t.bot }
      // Assume the worst: a blinker about to finish merges, covering both rows.
      if (bot.merge > 0 && bot.merge <= dt) {
        bot.at = bot.to
        bot.merge = 0
      } else if (bot.blink > 0 && bot.blink <= dt + BOT_MERGE) {
        bot.merge = BOT_MERGE
      }
      return { ...moved, bot }
    },
    touch: (lane, t, x, row, _at, pad) =>
      (t.bot ? botRows(t.bot) : [lane.row]).includes(row) && hits(t, x, pad)
        ? 'hit'
        : null,
    draw: drawBot,
  },
}

/** Lanes whose things can be in this row (a lane's own row, or the row its bots weave into). */
export function orchardApple(tick: number) {
  const phase = tick % 180
  return {
    x: 30 + ((Math.floor(tick / 180) * 73) % 220),
    row: 1 + Math.floor(Math.floor(tick / 180) % 2),
    phase,
    active: phase >= 120 && phase < 150,
  }
}
function covers(lane: Lane, row: number): boolean {
  return (
    lane.row === row ||
    lane.pair === row ||
    (lane.kind === 'skater' && Math.abs(lane.row - row) === 1 && isRoad(row))
  )
}

const PIGEON_TELL_TICKS = 24
const PIGEON_FLIGHT_TICKS = 40

type PigeonFlock = { perch: number; ticks: number; direction: -1 | 1 }

function flockX(flock: PigeonFlock) {
  const flight = flock.ticks - PIGEON_TELL_TICKS
  return flight > 0
    ? flock.perch + flock.direction * (22 + flight * 5)
    : flock.perch
}

/** A continuous three-screen world; uses the same lane spawn, draw, collision and projection contracts. */
type BigFollower = { x: number; row: number; origin?: number }

class BigCrossing {
  readonly title: string
  lanes: Lane[]
  row = BIG_START
  x = W / 2
  camera = BIG_START * TILE - 220
  checkpoint = BIG_START
  checkpointX = W / 2
  private checkpointParade: number[] = []
  time = BIG_TIME
  tick = 0
  hop: Hop | null = null
  wait = 0
  cool = 0
  dashReserve = false
  failed = false
  done = false
  best = BIG_START
  private floodOrigin = 0
  followers: BigFollower[] = []
  picked = new Set<number>()
  constructor(
    readonly kind: BigKind,
    private readonly rng: () => number,
    private readonly sound: ArcadeGameOptions['sound'],
    private readonly pantry: Pantry,
    private readonly endlessLevel = 0,
  ) {
    const plan = BIG_CROSSINGS[kind]
    this.title = endlessLevel ? 'ENDLESS HEDGEROW' : plan.title
    const esc = escalation(
      endlessLevel ||
        (kind === 'ring'
          ? 4
          : kind === 'fair'
            ? 6
            : kind === 'bridge'
              ? 11
              : 16),
    )
    this.time = BIG_TIME + pantry.time * 300
    this.dashReserve = pantry.dash > 0
    const lanes = endlessLevel
      ? Array.from({ length: 36 }, (_, i) => 35 - i).flatMap((row) => {
          if ([24, 12, 0].includes(row)) return []
          const choices = Object.values(BIG_CROSSINGS).flatMap((p) =>
            p.lanes.filter((l) => l.row === row),
          )
          const spec = choices[Math.floor(rng() * choices.length)]
          return spec ? [{ ...spec }] : []
        })
      : plan.lanes
    this.lanes = lanes.map((spec) => ({
      ...spec,
      things: LANE_BEHAVIOURS[spec.kind].spawn(spec, esc, rng),
      vx:
        spec.speed *
        spec.dir *
        (endlessLevel ? Math.min(2, 1 + endlessLevel * 0.035) : 1),
    }))
  }
  private lane(row: number) {
    return this.lanes.find((l) => l.row === row)
  }
  private fixture(row: number) {
    if (this.endlessLevel) return null
    if (this.kind === 'ring' && row >= 19 && row <= 22) return 'roundabout'
    if (this.kind === 'fair' && row >= 20 && row <= 23) return 'carousel'
    if (this.kind === 'fair' && row >= 29 && row <= 31) return 'bumper'
    if (this.kind === 'bridge' && row >= 19 && row <= 23) return 'bridge'
    if (this.kind === 'harvest' && row >= 19 && row <= 23) return 'harvest'
    if (this.kind === 'thaw' && row >= 19 && row <= 23) return 'thaw'
    return null
  }
  private driftAt(row: number, x: number, dt: number) {
    if (this.fixture(row) === 'thaw')
      return (
        90 *
        (Math.sin((this.tick + dt) * 0.012 + row) -
          Math.sin((this.tick + dt - 1) * 0.012 + row))
      )
    if (this.fixture(row) === 'carousel') {
      const seats = carouselSeats(row, this.tick + dt - 1)
      const i = seats.findIndex((s) => Math.abs(s.x - x) < 23)
      if (i >= 0) return carouselSeats(row, this.tick + dt)[i]!.x - seats[i]!.x
      return 0
    }
    const lane = this.lane(row)
    return lane && LANE_KINDS[lane.kind].half === 'creek'
      ? rideDrift(lane, 1, dt - 1)
      : 0
  }
  private safe(row: number, x: number, dt = 0) {
    if (x < 4 || x > W - 4 || row < 0 || row > BIG_START) return false
    const fixture = this.fixture(row)
    const tick = this.tick + dt
    if (this.kind === 'flood' && row > floodFront(tick - this.floodOrigin))
      return false
    if (fixture === 'thaw') return thawSafe(row, x, tick)
    if (fixture === 'bridge') return !bridgeOpen(tick) || x < 35 || x > W - 35
    if (fixture === 'harvest') return Math.abs(x - harvestColumn(tick)) > 32
    if (fixture === 'roundabout')
      return !ringTraffic(tick).some(
        (car) => Math.abs(car.row - row) < 0.65 && Math.abs(car.x - x) < 16,
      )
    if (fixture === 'bumper')
      return !bumperTraffic(row, tick).some((car) => Math.abs(car.x - x) < 15)
    if (fixture === 'carousel')
      return carouselSeats(row, tick).some((seat) => Math.abs(seat.x - x) < 23)
    const lane = this.lane(row)
    if (!lane)
      return !this.lanes.some(
        (other) =>
          other.kind === 'skater' &&
          Math.abs(other.row - row) === 1 &&
          other.things.some(
            (t) =>
              LANE_BEHAVIOURS.skater.touch(
                other,
                dt ? LANE_BEHAVIOURS.skater.project(other, t, dt) : t,
                x,
                row,
                tick,
                0,
              ) === 'hit',
          ),
      )
    const rule = LANE_BEHAVIOURS[lane.kind]
    const met = lane.things.map((t) =>
      rule.touch(
        lane,
        dt ? rule.project(lane, t, dt) : t,
        x,
        row,
        this.tick + dt,
        0,
      ),
    )
    if (
      LANE_KINDS[lane.kind].half === 'road' &&
      this.lanes.some(
        (other) =>
          other !== lane &&
          other.kind === 'skater' &&
          Math.abs(other.row - row) === 1 &&
          other.things.some(
            (t) =>
              LANE_BEHAVIOURS.skater.touch(
                other,
                dt ? LANE_BEHAVIOURS.skater.project(other, t, dt) : t,
                x,
                row,
                tick,
                0,
              ) === 'hit',
          ),
      )
    )
      return false
    return LANE_KINDS[lane.kind].half === 'road'
      ? !met.includes('hit')
      : met.includes('ride') && !met.includes('bite')
  }
  reset() {
    this.row = this.checkpoint
    this.floodOrigin = this.tick - Math.max(0, 36 - this.checkpoint) * 110
    this.x = this.checkpointX
    this.camera = Math.max(0, this.row * TILE - 220)
    this.time = BIG_TIME + this.pantry.time * 300
    this.hop = null
    this.wait = 0
    this.cool = 0
    this.dashReserve = this.pantry.dash > 0
    this.failed = false
    this.followers = this.checkpointParade.map((origin) => ({
      x: this.x,
      row: this.row,
      origin,
    }))
    this.picked = new Set(this.checkpointParade)
  }
  private move(dx: number, dy: number, dash: boolean) {
    const row = this.row + dy
    const x = this.x + dx * TILE
    if (row < 0 || row > BIG_START || x < 10 || x > W - 10) return
    this.hop = {
      fromX: this.x,
      fromRow: this.row,
      toX: x,
      toRow: row,
      t: 0,
      ticks: dash ? DASH_TICKS : HOP_TICKS,
      dash,
    }
    if (dash) {
      if (this.cool > 0) this.dashReserve = false
      this.cool = DASH_COOLDOWN
    }
    this.sound.play('blip')
  }
  private paradeAfterHop(
    followers: BigFollower[],
    from: { x: number; row: number },
    dt: number,
  ): BigFollower[] {
    let last = from
    return followers.flatMap((h) => {
      const next = last
      last = h
      return this.safe(next.row, next.x, dt)
        ? [{ ...next, origin: h.origin }]
        : []
    })
  }

  private land() {
    const hop = this.hop!
    this.x = hop.toX
    this.row = hop.toRow
    this.hop = null
    this.wait = HOP_REPEAT
    if (!this.safe(this.row, this.x)) {
      this.failed = true
      this.sound.play('die')
      return
    }
    const before = this.followers
    this.followers = this.paradeAfterHop(
      before,
      { x: hop.fromX, row: hop.fromRow },
      0,
    )
    for (const h of before)
      if (
        h.origin !== undefined &&
        !this.followers.some((next) => next.origin === h.origin)
      )
        this.picked.delete(h.origin)
    const checkpoint = BIG_CHECKPOINTS.find((row) => row === this.row)
    const newCheckpoint =
      checkpoint !== undefined && checkpoint < this.checkpoint
    if (newCheckpoint) {
      this.checkpoint = this.row
      this.checkpointX = this.x
      this.time = BIG_TIME + this.pantry.time * 300
      this.sound.play('pickup')
    }
    if ([35, 24, 12].includes(this.row) && !this.picked.has(this.row)) {
      this.picked.add(this.row)
      this.followers.push({ x: this.x, row: this.row, origin: this.row })
      this.sound.play('pickup')
    }
    if (newCheckpoint)
      this.checkpointParade = this.followers.flatMap((h) =>
        h.origin === undefined ? [] : [h.origin],
      )
    this.best = Math.min(this.best, this.row)
    if (this.row === 0) {
      this.done = true
      this.sound.play('level')
    }
  }
  /** Time-expanded beam search. Each edge is a legal held input and models the
   * full landing and repeat delay against the same deterministic fixture clocks. */
  pilot(fullParade = false): InputFrame {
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
    if (this.hop || this.wait > 0) return frame
    type Move = 'up' | 'left' | 'right' | 'down' | 'wait'
    type Node = {
      row: number
      x: number
      dt: number
      first: Move
      cost: number
      followers: BigFollower[]
    }
    const moves: readonly Move[] = ['up', 'left', 'right', 'down', 'wait']
    let frontier: Node[] = [
      {
        row: this.row,
        x: this.x,
        dt: 0,
        first: 'wait',
        cost: 0,
        followers: this.followers,
      },
    ]
    let best: Node | null = null
    let bestScore = Infinity
    for (let depth = 0; depth < (fullParade ? 9 : 7); depth++) {
      const next: Node[] = []
      const seen = new Map<string, number>()
      for (const node of frontier)
        for (const move of moves) {
          let x = node.x
          let row = node.row
          let dt = node.dt
          let followers = node.followers
          // The game steps traffic and platform drift before reading a new hop.
          dt++
          x += this.driftAt(row, x, dt)
          if (!this.safe(row, x, dt)) continue
          if (move === 'wait') {
            for (let i = 0; i < 3; i++) {
              dt++
              x += this.driftAt(row, x, dt)
              if (!this.safe(row, x, dt)) {
                x = -100
                break
              }
            }
            if (x < 0) continue
          } else {
            const from = { row, x }
            row += move === 'up' ? -1 : move === 'down' ? 1 : 0
            x += move === 'left' ? -TILE : move === 'right' ? TILE : 0
            if (x < 10 || x > W - 10 || row < 0 || row > BIG_START) continue
            dt += HOP_TICKS
            if (!this.safe(row, x, dt)) continue
            if (fullParade) {
              followers = this.paradeAfterHop(followers, from, dt)
              if (followers.length < node.followers.length) continue
              if (
                [35, 24, 12].includes(row) &&
                !followers.some((h) => h.origin === row)
              )
                followers = [...followers, { x, row, origin: row }]
            }
            if (row !== 0) {
              for (let i = 0; i < HOP_REPEAT; i++) {
                dt++
                x += this.driftAt(row, x, dt)
                if (!this.safe(row, x, dt)) {
                  x = -100
                  break
                }
              }
              if (x < 0) continue
            }
          }
          const first = depth === 0 ? move : node.first
          const cost =
            node.cost +
            (move === 'down'
              ? 3
              : move === 'wait'
                ? 0.5
                : move === 'left' || move === 'right'
                  ? 0.25
                  : 0)
          const score =
            row * 100 + Math.abs(x - W / 2) * 0.12 + dt * 0.16 + cost
          if (row === 0) {
            if (fullParade && followers.length !== 3) continue
            if (first !== 'wait') held[first] = true
            return frame
          }
          const paradeKey = fullParade
            ? followers
                .map((h) => h.row + '/' + Math.round(h.x / 4) + '/' + h.origin)
                .join(',')
            : ''
          const key =
            row + ':' + Math.round(x / 4) + ':' + Math.round(dt / 4) + paradeKey
          if ((seen.get(key) ?? Infinity) <= score) continue
          seen.set(key, score)
          const candidate = { row, x, dt, first, cost, followers }
          next.push(candidate)
          if (score < bestScore) {
            best = candidate
            bestScore = score
          }
        }
      frontier = next
        .sort(
          (a, b) =>
            (a.row - b.row) * 100 +
            (Math.abs(a.x - W / 2) - Math.abs(b.x - W / 2)) * 0.12 +
            (a.dt - b.dt) * 0.16 +
            a.cost -
            b.cost,
        )
        .slice(0, fullParade ? 120 : 48)
      if (!frontier.length) break
    }
    // Prefer a survivable multi-hop path over a tempting one-step dead end.
    const choice = (frontier[0] ?? best)?.first
    if (choice && choice !== 'wait') held[choice] = true
    return frame
  }
  update(input: InputFrame, demo: boolean) {
    if (this.done || this.failed) return
    const f = demo ? this.pilot() : input
    this.tick++
    const world: LaneWorld = {
      rng: this.rng,
      laneAt: (r) => this.lane(r),
      occupants: (r) => this.lane(r)?.things ?? [],
    }
    for (const lane of this.lanes) LANE_BEHAVIOURS[lane.kind].step(lane, world)
    if (
      this.lanes.some(
        (l) => l.kind === 'train' && trainPhase(l.row, this.tick) === 180,
      )
    )
      this.sound.play('warn')
    if (--this.time <= 0) {
      this.failed = true
      this.sound.play('die')
      return
    }
    if (this.cool > 0 && --this.cool === 0)
      this.dashReserve = this.pantry.dash > 0
    if (this.hop) {
      const hop = this.hop
      hop.t++
      this.x = hop.fromX + ((hop.toX - hop.fromX) * hop.t) / hop.ticks
      if (hop.t >= hop.ticks) this.land()
    } else {
      this.x += this.driftAt(this.row, this.x, 0)
      if (!this.safe(this.row, this.x)) {
        this.failed = true
        this.sound.play('die')
        return
      }
      if (this.wait > 0) this.wait--
      else {
        if (
          f.pressed.b &&
          (this.cool === 0 || this.dashReserve) &&
          this.row >= 2 &&
          !BIG_CHECKPOINTS.some((r) => r === this.row - 1)
        )
          this.move(0, -2, true)
        else if (f.held.up || f.pressed.a || f.held.a) this.move(0, -1, false)
        else if (f.held.down) this.move(0, 1, false)
        else if (f.held.left) this.move(-1, 0, false)
        else if (f.held.right) this.move(1, 0, false)
      }
    }
    const y = this.hop
      ? this.hop.fromRow +
        ((this.hop.toRow - this.hop.fromRow) * this.hop.t) / this.hop.ticks
      : this.row
    const want = Math.max(0, Math.min(BIG_START * TILE - 240, y * TILE - 150))
    this.camera += (want - this.camera) * 0.16
  }
  render(g: CanvasRenderingContext2D, score: number, lives: number) {
    g.fillStyle = RAMPS.night[0]
    g.fillRect(0, 0, W, H)
    g.save()
    g.beginPath()
    g.rect(0, 28, W, H - 56)
    g.clip()
    g.translate(0, -this.camera)
    for (let row = 0; row <= BIG_START; row++) {
      const y = rowY(row)
      if (y - this.camera < -TILE || y - this.camera > H + TILE) continue
      const lane = this.lane(row)
      const checkpoint = BIG_CHECKPOINTS.some((r) => r === row)
      g.fillStyle = lane
        ? LANE_KINDS[lane.kind].half === 'creek'
          ? RAMPS.water[2]
          : RAMPS.steel[1]
        : RAMPS.leaf[2]
      g.fillRect(0, y, W, TILE)
      if (lane && LANE_KINDS[lane.kind].half === 'road') {
        g.fillStyle = RAMPS.steel[3]
        for (let x = 0; x < W; x += 30) g.fillRect(x, y + TILE - 2, 15, 1)
      }
      if (lane && LANE_KINDS[lane.kind].half === 'creek') {
        g.fillStyle = RAMPS.water[3]
        for (let x = 0; x < W; x += 25)
          g.fillRect((x + this.tick / 3) % W, y + 10, 10, 1)
      }
      if (checkpoint) {
        hudPanel(g, 8, y + 1, W - 16, 18, RAMPS.leaf)
        drawText(
          g,
          row === BIG_START
            ? 'START'
            : 'CHECKPOINT ' + (row === 24 ? '1' : '2'),
          W / 2,
          y + 6,
          { align: 'center', color: RAMPS.gold[4] },
        )
      }
      if (row === 0)
        drawText(g, 'FAMILY HOME', W / 2, y + 6, {
          align: 'center',
          color: RAMPS.gold[4],
          outline: INK,
        })
      if ([35, 24, 12].includes(row) && !this.picked.has(row))
        drawSprite(g, HOGLET, W / 2, y + TILE / 2)
      if (
        this.kind === 'flood' &&
        row > floodFront(this.tick - this.floodOrigin)
      ) {
        g.fillStyle = RAMPS.water[2]
        g.fillRect(0, y, W, TILE)
        for (let x = 0; x < W; x += 12) {
          g.fillStyle = RAMPS.cream[3]
          g.fillRect(x, y + ((this.tick + x) % 17), 8, 2)
        }
      }
      if (this.fixture(row) === 'thaw') {
        const cx = 140 + 90 * Math.sin(this.tick * 0.012 + row)
        bevel(g, cx - 57, y + 2, 114, TILE - 4, RAMPS.sky)
        g.fillStyle = RAMPS.cream[4]
        g.fillRect(cx - 45, y + 4, 90, 1)
      } else if (this.fixture(row) === 'bridge') {
        if (!bridgeOpen(this.tick)) bevel(g, 18, y, W - 36, TILE, RAMPS.earth)
        else {
          bevel(g, 0, y, 35, TILE, RAMPS.earth)
          bevel(g, W - 35, y, 35, TILE, RAMPS.earth)
        }
        if (row === 21)
          drawText(
            g,
            bridgeOpen(this.tick) ? 'BRIDGE OPEN' : 'BRIDGE CLOSED',
            W / 2,
            y + 6,
            { align: 'center', color: RAMPS.gold[4], outline: INK },
          )
      } else if (this.fixture(row) === 'harvest') {
        g.fillStyle = RAMPS.gold[1]
        g.fillRect(0, y, W, TILE)
        for (let x = 5; x < W; x += 10) {
          g.fillStyle = RAMPS.gold[3]
          g.fillRect(x, y + 5, 2, 12)
        }
        bevel(
          g,
          harvestColumn(this.tick) - 32,
          y + 2,
          64,
          TILE - 4,
          RAMPS.ember,
        )
      } else if (this.fixture(row) === 'roundabout') {
        g.fillStyle = RAMPS.leaf[2]
        g.fillRect(W / 2 - 54, y, 108, TILE)
        g.strokeStyle = RAMPS.cream[3]
        g.beginPath()
        g.moveTo(W / 2 - 100, y + 2)
        g.lineTo(W / 2 - 100, y + TILE)
        g.moveTo(W / 2 + 100, y + 2)
        g.lineTo(W / 2 + 100, y + TILE)
        g.stroke()
        if (row === 20)
          drawText(g, 'ROUNDABOUT', W / 2, y + 6, {
            align: 'center',
            color: RAMPS.cream[4],
          })
      } else if (this.fixture(row) === 'bumper') {
        for (const car of bumperTraffic(row, this.tick)) {
          shadedOrb(g, car.x, y + TILE / 2, 9, RAMPS.pink)
          bevel(g, car.x - 7, y + 4, 14, 10, RAMPS.sky)
          g.fillStyle = RAMPS.gold[4]
          g.fillRect(car.x - 2, y + 2, 4, 3)
        }
      } else if (this.fixture(row) === 'carousel') {
        for (const seat of carouselSeats(row, this.tick)) {
          bevel(g, seat.x - 23, y + 2, 46, TILE - 4, RAMPS.purple)
          shadedOrb(g, seat.x - 10, y + 8, 5, RAMPS.gold)
          shadedOrb(g, seat.x + 10, y + 8, 5, RAMPS.pink)
        }
      } else if (lane)
        for (const thing of lane.things)
          LANE_BEHAVIOURS[lane.kind].draw(g, lane, thing, this.tick)
    }
    if (this.kind === 'ring')
      for (const car of ringTraffic(this.tick)) {
        const y = rowY(car.row)
        bevel(g, car.x - 12, y + 3, 24, 14, RAMPS.rust)
        bevel(g, car.x - 6, y + 1, 12, 9, RAMPS.sky)
        g.fillStyle = RAMPS.gold[4]
        g.fillRect(car.x + Math.sign(Math.sin(car.angle)) * 9, y + 7, 3, 4)
      }
    if (this.pantry.sniffer) renderSniffer(g, this.lanes, this.tick)
    for (const h of this.followers)
      drawSprite(g, HOGLET, h.x, rowY(h.row) + TILE / 2)
    const y = this.hop
      ? this.hop.fromRow +
        ((this.hop.toRow - this.hop.fromRow) * this.hop.t) / this.hop.ticks
      : this.row
    const lift = this.hop
      ? Math.sin((Math.PI * this.hop.t) / this.hop.ticks) * 8
      : 0
    dropShadow(g, this.x, rowY(y) + TILE - 3, 8, 2)
    drawSprite(
      g,
      HOG_SPRITES.up[this.hop ? 1 : 0],
      this.x,
      rowY(y) + TILE / 2 - lift,
    )
    g.restore()
    if (this.kind === 'fair')
      renderLantern(
        g,
        this.x,
        rowY(y) + TILE / 2 - this.camera,
        !!this.pantry.lantern,
      )
    hudPanel(g, 2, 2, W - 4, 24, RAMPS.night)
    drawText(g, this.title, W / 2, 6, { align: 'center', color: RAMPS.gold[4] })
    drawText(g, 'SCORE ' + score, 7, 16, { color: RAMPS.cream[4] })
    drawText(g, 'HOGS ' + lives, W - 7, 16, {
      align: 'right',
      color: RAMPS.cream[4],
    })
    hudPanel(g, 2, H - 27, W - 4, 25, RAMPS.leaf)
    drawText(
      g,
      'TIME ' + Math.ceil(this.time / 60) + '  PARADE ' + this.followers.length,
      8,
      H - 21,
      { color: RAMPS.cream[4] },
    )
    drawText(
      g,
      'ROW ' + (BIG_START - this.row) + '/' + BIG_START,
      W - 8,
      H - 21,
      { align: 'right', color: RAMPS.gold[4] },
    )
    g.fillStyle = RAMPS.night[1]
    g.fillRect(8, H - 10, W - 16, 4)
    g.fillStyle = RAMPS.gold[3]
    g.fillRect(8, H - 10, ((W - 16) * (BIG_START - this.row)) / BIG_START, 4)
  }
}

// Highlight the next surfacing turtle group to dive, not a generic upgrade label.
function renderSniffer(
  g: CanvasRenderingContext2D,
  lanes: readonly Lane[],
  tick: number,
) {
  const groups = lanes
    .filter((l) => l.kind === 'turtles')
    .flatMap((l) =>
      l.things
        .filter((t) => t.dive >= 0 && !submergedAt(t, tick))
        .map((t) => ({
          row: l.row,
          t,
          remaining:
            (DIVE_DOWN - ((tick + t.dive) % DIVE_PERIOD) + DIVE_PERIOD) %
            DIVE_PERIOD,
        })),
    )
  const next = groups.sort((a, b) => a.remaining - b.remaining)[0]
  if (!next) return
  const x = next.t.x + (next.t.len * TILE) / 2,
    y = rowY(next.row)
  glow(g, x, y + TILE / 2, 16, RAMPS.gold[3], 0.7)
  drawText(g, 'DIVE ' + Math.ceil(next.remaining / 60) + 'S', x, y - 4, {
    align: 'center',
    outline: INK,
    color: RAMPS.gold[4],
  })
}
function renderLantern(
  g: CanvasRenderingContext2D,
  x: number,
  y: number,
  owned: boolean,
) {
  const light = g.createRadialGradient(
    x,
    y,
    owned ? 60 : 24,
    x,
    y,
    owned ? 145 : 65,
  )
  light.addColorStop(0, 'rgba(12,16,43,0)')
  light.addColorStop(1, owned ? 'rgba(12,16,43,0.25)' : 'rgba(12,16,43,0.60)')
  g.fillStyle = light
  g.fillRect(0, 28, W, H - 56)
}

type HedgeSeat = {
  hx: number
  row: number
  facing: 'up' | 'down' | 'left' | 'right'
  hop: Hop | null
  hopWait: number
  best: number
  time: number
  parade: Hoglet[]
  dashCool: number
  dashReserve: boolean
  dead: number
  deathKind: 'splash' | 'bonk'
}

class HedgehogCrossing implements ArcadeGameInstance {
  score = 0
  level = 1
  lives = START_LIVES
  over = false

  private rng: () => number
  private sound: ArcadeGameOptions['sound']
  private demo: boolean
  private hiScore: number

  private big: BigCrossing | null = null
  private acorns = 0
  private pantry = emptyPantry()
  private pantryOpen = false
  private pantryCursor = 0
  private pantryNote = ''
  private stored: HedgeSave | null = null
  private offer: HedgeSave | null = null
  private golden: number[] = []
  private cleared: 'normal' | 'true' | null = null
  private spring = false
  private ending: 'normal' | 'true' | 'spring' | null = null
  private endingTick = 0
  private orchardTime = 60 * 120
  private interactive = false
  private runMode: HedgeMode = 'journey'
  private modeMenu: number | null = null
  private medalPage = false
  private medalRegion = 0
  private medals: HedgeMedals = {}
  private crossingStart = 0
  private crossingBumps = 0
  private crossingParade = false
  private dailyDay = ''
  private seatCount = 1
  private seats: HedgeSeat[] = []
  private activeSeat = 0
  private tick = 0
  private lanes: Lane[] = []
  private hx = 150
  private row = START_ROW
  private facing: 'up' | 'down' | 'left' | 'right' = 'up'
  private hop: Hop | null = null
  private hopWait = 0
  /** The furthest row this hedgehog has reached (forward steps score once). */
  private best = START_ROW
  private time = TIME_TICKS
  private home: boolean[] = new Array(BURROWS).fill(false)
  private fox: { burrow: number; ticks: number } | null = null
  private foxTimer = 0
  private ladybug: { burrow: number; ticks: number } | null = null
  private ladybugTimer = 600
  private special: SpecialCrossing | null = null
  private wormSnack: { x: number; ticks: number } | null = null
  private magpie: { x: number; ticks: number } | null = null
  private pigeons: PigeonFlock | null = null
  private snakes: Snake[] = []
  private snakeSpeed = 0.5
  /** Hoglets standing on the median, waiting for a hedgehog to lead them (x of each). */
  private waiting: number[] = []
  /** A lost hoglet riding a canal platform, until a hedgehog picks it up. */
  private lost: Lost | null = null
  private parade: Hoglet[] = []
  /** Hoglets already walked home this level (they do not come back). */
  private saved = 0
  private dashCool = 0
  private dashReserve = false
  private dead = 0
  private deathKind: 'splash' | 'bonk' = 'bonk'
  private levelClear = 0
  private nextExtra = EXTRA_EVERY
  private particles: Particle[] = []
  private floaters: Floater[] = []
  private banner: Banner | null = null
  /** Banners waiting their turn (new lane kinds and creatures introducing themselves). */
  private bannerQueue: Banner[] = []
  private heron: Heron | null = null
  private heronTimer = 0
  /** Cosmetic sparkles, on their own rng so the game's stays seeded. */
  private fx = new Sparkles()
  private fxRng = backdropRng(37)

  constructor(options: ArcadeGameOptions) {
    this.rng = options.rng
    this.sound = options.sound
    this.demo = options.demo
    this.hiScore = options.hiScore
    this.interactive = options.selectScreen === true && !this.demo
    this.seatCount = this.demo
      ? 1
      : Math.max(1, Math.min(4, options.players ?? 1))
    this.offer = this.demo ? null : readHedgeSave(options.resume)
    this.stored = this.offer
    this.cleared = this.offer?.cleared ?? null
    this.medals = { ...this.offer?.medals }
    this.startLevel(1)
    if (this.interactive && !this.offer)
      this.modeMenu = this.seatCount > 1 ? 4 : 0
    if (this.offer && !this.interactive) this.resumeJourney()
  }

  private get routeLevel() {
    if (this.runMode === 'coop') return ((this.level - 1) % 6) * 5 + 1
    if (this.runMode !== 'journey') return 1
    return this.spring && this.level <= 30
      ? (5 - Math.floor((this.level - 1) / 5)) * 5 + ((this.level - 1) % 5) + 1
      : this.level
  }
  get music() {
    if (
      this.offer ||
      this.pantryOpen ||
      this.modeMenu !== null ||
      this.medalPage ||
      this.over
    )
      return null
    if (this.ending) return homeMusic
    return crossingMusic(
      this.routeLevel,
      this.big ? this.big.row < 24 : this.row < MEDIAN_ROW,
    )
  }

  get save() {
    return this.demo ? null : this.stored
  }
  get menuOpen() {
    return (
      !!this.offer ||
      this.pantryOpen ||
      !!this.ending ||
      this.modeMenu !== null ||
      this.medalPage
    )
  }
  get scoreBoard(): string | null {
    if (this.runMode === 'endless') return 'hedgehog-crossing'
    if (this.runMode === 'daily') return hedgeDailyBoard(this.dailyDay)
    return null
  }
  private get modeItems() {
    return [
      'JOURNEY',
      'ENDLESS HEDGEROW',
      'DAILY CROSSING',
      'CLASSIC CROSSING',
      'CO-OP (2-4 SEATS)',
      'MEDAL BOARD',
    ]
  }
  private startMode(mode: HedgeMode) {
    if (mode === 'coop' && this.seatCount < 2) {
      this.sound.play('warn')
      return
    }
    this.seats = []
    this.activeSeat = 0
    this.runMode = mode
    this.modeMenu = null
    this.medalPage = false
    this.offer = null
    this.pantryOpen = false
    this.spring = false
    this.score = 0
    this.lives = START_LIVES
    this.nextExtra = EXTRA_EVERY
    this.tick = 0
    this.over = false
    this.levelClear = 0
    this.golden = []
    this.acorns = 0
    this.pantry = emptyPantry()
    if (mode === 'daily') {
      this.dailyDay = new Date().toISOString().slice(0, 10)
      this.rng = mulberry32(hedgeDailySeed(this.dailyDay))
    }
    this.startLevel(1)
  }
  private updateModeMenu(input: InputFrame) {
    if (this.medalPage) {
      if (input.pressed.b || input.pressed.start) {
        this.medalPage = false
        this.modeMenu = 5
      } else if (input.pressed.up || input.pressed.left)
        this.medalRegion = (this.medalRegion + 7) % 8
      else if (input.pressed.down || input.pressed.right)
        this.medalRegion = (this.medalRegion + 1) % 8
      return
    }
    const n = this.modeItems.length
    if (input.pressed.up) this.modeMenu = (this.modeMenu! + n - 1) % n
    else if (input.pressed.down) this.modeMenu = (this.modeMenu! + 1) % n
    else if (input.pressed.a || input.pressed.start) {
      const mode = (
        ['journey', 'endless', 'daily', 'classic', 'coop'] as const
      )[this.modeMenu!]
      if (mode) this.startMode(mode)
      else {
        this.modeMenu = null
        this.medalPage = true
      }
    }
  }
  private recordCrossing(fullParade: boolean, par: number) {
    if (this.demo || this.runMode !== 'journey') return
    const key = String(this.routeLevel)
    const bits = crossingMedals(
      fullParade,
      this.crossingBumps,
      this.tick - this.crossingStart,
      par,
    )
    this.medals = { ...this.medals, [key]: (this.medals[key] ?? 0) | bits }
    if (this.stored) this.stored = { ...this.stored, medals: this.medals }
  }
  private checkpointJourney() {
    if (
      this.demo ||
      this.runMode !== 'journey' ||
      this.offer ||
      ((this.level - 1) % 5 !== 0 && this.level !== 32)
    )
      return
    this.stored = {
      v: 1,
      level: this.level,
      score: this.score,
      lives: this.lives,
      acorns: this.acorns,
      pantry: { ...this.pantry },
      continued: false,
      golden: [...this.golden],
      medals: this.medals,
      ...(this.cleared ? { cleared: this.cleared } : {}),
      spring: this.spring,
    }
  }
  private resumeJourney() {
    const saved = this.offer
    if (!saved) return
    this.offer = null
    this.cleared = saved.cleared ?? null
    this.spring = saved.spring === true
    this.score = saved.continued ? 0 : saved.score
    this.lives = saved.continued ? START_LIVES : saved.lives
    this.nextExtra = (Math.floor(this.score / EXTRA_EVERY) + 1) * EXTRA_EVERY
    this.acorns = saved.acorns
    this.pantry = { ...saved.pantry }
    this.golden = [...saved.golden]
    this.startLevel(saved.level)
  }
  private updatePantry(input: InputFrame) {
    const count = PANTRY.length + 1
    if (input.pressed.up)
      this.pantryCursor = (this.pantryCursor + count - 1) % count
    if (input.pressed.down) this.pantryCursor = (this.pantryCursor + 1) % count
    if (!input.pressed.a && !input.pressed.start) return
    const item = PANTRY[this.pantryCursor]
    if (!item) {
      this.pantryOpen = false
      this.startLevel(this.level + 1)
      return
    }
    const cap = item.id === 'time' ? 3 : 1
    if (item.id !== 'spare' && this.pantry[item.id] >= cap) {
      this.pantryNote = 'ALREADY FITTED'
      return
    }
    if (this.acorns < item.price) {
      this.pantryNote = 'NOT ENOUGH ACORNS'
      return
    }
    this.acorns -= item.price
    if (item.id === 'spare') this.lives++
    else this.pantry[item.id]++
    this.pantryNote = 'READY FOR THE ROAD!'
    this.sound.play('pickup')
  }
  private finishBig() {
    const big = this.big!
    if (this.runMode === 'endless' || this.runMode === 'daily') {
      this.addScore(3000 + paradeBonus(big.followers.length), W / 2, 100)
      this.startLevel(this.level + 1)
      return
    }
    this.recordCrossing(big.followers.length === 3, 60 * 45)
    const district = Math.ceil(this.routeLevel / 5)
    if (big.followers.length === 3 && !this.golden.includes(district))
      this.golden.push(district)
    this.addScore(3000 + paradeBonus(big.followers.length), W / 2, 100)
    if (!this.demo)
      this.acorns = Math.min(999, this.acorns + 4 + big.followers.length)
    if (this.interactive) {
      this.pantryOpen = true
      this.pantryCursor = 0
      this.pantryNote = 'CROSSING COMPLETE'
    } else this.startLevel(this.level + 1)
  }

  // --- setup -------------------------------------------------------------------

  private startLevel(level: number) {
    this.level = level
    this.modeMenu = null
    this.crossingStart = this.tick
    this.crossingBumps = 0
    this.crossingParade = false
    this.ending = null
    this.endingTick = 0
    if (level === 31) this.orchardTime = 60 * 120
    const route = this.routeLevel
    this.big =
      this.runMode === 'endless' || this.runMode === 'daily'
        ? new BigCrossing('ring', this.rng, this.sound, this.pantry, level)
        : journeyCrossing(route)?.big
          ? new BigCrossing(
              route === 5
                ? 'ring'
                : route === 10
                  ? 'fair'
                  : route === 15
                    ? 'bridge'
                    : route === 20
                      ? 'harvest'
                      : route === 25
                        ? 'thaw'
                        : 'flood',
              this.rng,
              this.sound,
              this.pantry,
            )
          : null
    this.special = this.runMode === 'coop' ? null : specialFor(route)
    this.wormSnack = null
    this.magpie = null
    this.pigeons =
      journeyCrossing(route)?.region === 'MARKET DAY'
        ? { perch: level % 2 === 0 ? 90 : 210, ticks: 0, direction: 1 }
        : null
    this.home = new Array(BURROWS).fill(false)
    const esc = escalation(
      this.runMode === 'classic' ? level : this.spring ? route + 12 : route,
    )
    // The board is data: Park Lane with this level's remixes, built lane by lane by its kind.
    this.lanes = (
      this.runMode === 'classic' ? PARK_LANE : journeyBoardLanes(route)
    ).map((base, index) => {
      // The remix flips every other lane, which on an alternating creek sends
      // every row the same way. The Old Orchard's fast currents would then carry
      // the hedgehog out of reach of the far upstream burrow, so the finale keeps
      // its authored crossing.
      const flip =
        route < 31 && esc.flipParity !== null && index % 2 === esc.flipParity
      const spec: LaneSpec = flip
        ? { ...base, dir: base.dir > 0 ? -1 : 1 }
        : base
      const things = LANE_BEHAVIOURS[spec.kind].spawn(spec, esc, this.rng)
      return { ...spec, things, vx: spec.speed * spec.dir * esc.speed }
    })
    // A lane that weaves into another keeps to that lane's direction of travel.
    for (const lane of this.lanes) {
      const pair = lane.pair === undefined ? undefined : this.laneAt(lane.pair)
      if (!pair) continue
      lane.dir = pair.vx >= 0 ? 1 : -1
      lane.vx = Math.abs(lane.vx) * lane.dir
    }
    this.heron = null
    this.heronTimer = Math.floor(esc.heronEvery / 2)
    this.fox = null
    this.foxTimer = esc.foxEvery
    this.ladybug = null
    this.ladybugTimer = 600
    this.snakeSpeed = esc.snakeSpeed
    this.snakes = Array.from(
      { length: this.runMode === 'classic' ? 0 : esc.snakes },
      () =>
        newSnake(
          30 + Math.floor(this.rng() * (W - 60)),
          this.rng() < 0.5 ? 1 : -1,
          60 + Math.floor(this.rng() * 100),
        ),
    )
    this.saved = 0
    this.waiting = []
    this.parade = []
    this.lost = null
    const platforms = this.lanes.filter(
      (lane) => lane.kind === 'log' || lane.kind === 'crate',
    )
    if (this.runMode !== 'classic' && esc.lostHoglet && platforms.length > 0) {
      const lane = platforms[Math.floor(this.rng() * platforms.length)]!
      const thing = Math.floor(this.rng() * lane.things.length)
      this.lost = {
        row: lane.row,
        thing,
        off: (lane.things[thing]!.len * TILE) / 2,
      }
    }
    this.seats = []
    this.activeSeat = 0
    this.dead = 0
    this.resetHedgehog()
    if (this.runMode === 'coop') {
      this.seats = Array.from({ length: this.seatCount }, (_, seat) => ({
        ...this.captureSeat(),
        hx: 60 + seat * 50,
        parade: [],
      }))
      this.restoreSeat(this.seats[0]!)
    }
    const crossing = journeyCrossing(route)
    this.banner = {
      text: crossing
        ? `${crossing.region} ${crossing.crossing}/5`
        : level === 31
          ? 'THE OLD ORCHARD'
          : level >= 32 && level <= 36
            ? 'THE HIDDEN MEADOW ' + (level - 31) + '/5'
            : `LEVEL ${level}`,
      sub:
        this.special?.kind === 'ladybugs'
          ? 'CARRY FIVE LADYBUGS HOME'
          : this.special?.kind === 'fruit'
            ? 'COLLECT FRUIT BEFORE THE SWEEPER'
            : this.special?.kind === 'signals'
              ? 'THROW ALL FIVE SIGNALS'
              : this.special?.kind === 'roundup'
                ? 'ESCORT THREE HOGLETS ON SHEEP'
                : this.special?.kind === 'lantern'
                  ? 'LIGHT THE LANTERN'
                  : this.special?.kind === 'rescue'
                    ? 'RESCUE THREE HOGLETS'
                    : 'WALK THEM HOME',
      ticks: 90,
    }
    this.bannerQueue = this.introsFor(route)
    this.checkpointJourney()
  }

  /** Banners for whatever turns up for the first time on this level. */
  private introsFor(level: number): Banner[] {
    const intros: Banner[] = []
    for (const kind of level >= 11 && level <= 36
      ? countryArrivals(level)
      : newArrivals(level)) {
      const intro = LANE_KINDS[kind].intro
      if (intro) intros.push({ ...intro, ticks: INTRO_TICKS })
    }
    if (level === 2) {
      intros.push({
        text: 'GRASS SNAKE',
        sub: 'ITS TONGUE FLICKS BEFORE IT TURNS',
        ticks: INTRO_TICKS,
      })
    }
    if (level === HERON_FROM) {
      intros.push({
        text: 'HERON!',
        sub: 'ITS SHADOW PICKS A COLUMN: LEAVE IT',
        ticks: INTRO_TICKS,
      })
    }
    return intros
  }

  private resetHedgehog() {
    this.hx = 150
    this.row = START_ROW
    this.facing = 'up'
    this.hop = null
    this.hopWait = 0
    this.best = START_ROW
    this.time = TIME_TICKS + this.pantry.time * 300
    this.dashCool = 0
    this.dashReserve = this.pantry.dash > 0
    this.bumpParade()
    this.fillWaiting()
  }

  /** Top the median up so every hoglet this level is either waiting, in line, riding or home. */
  private fillWaiting() {
    if (this.runMode === 'classic') return
    const esc = escalation(this.level)
    const total =
      esc.hoglets +
      (esc.lostHoglet ? 1 : 0) +
      (this.spring ? 3 : 0) +
      (this.runMode === 'coop' ? 3 * (this.seatCount - 1) : 0)
    let have =
      this.waiting.length +
      this.parade.length +
      this.seats.reduce(
        (sum, seat, i) =>
          sum + (i === this.activeSeat ? 0 : seat.parade.length),
        0,
      ) +
      this.saved +
      (this.lost ? 1 : 0)
    while (have < total) {
      this.waiting.push(10 + TILE * Math.floor(this.rng() * 14))
      have++
    }
  }

  /** Everyone in line scurries back to the median, none the worse (the multiplier drops). */
  private bumpParade() {
    for (const h of this.parade) this.waiting.push(h.home)
    this.parade = []
  }

  // --- update ------------------------------------------------------------------

  private captureSeat(): HedgeSeat {
    return {
      hx: this.hx,
      row: this.row,
      facing: this.facing,
      hop: this.hop,
      hopWait: this.hopWait,
      best: this.best,
      time: this.time,
      parade: this.parade,
      dashCool: this.dashCool,
      dashReserve: this.dashReserve,
      dead: this.dead,
      deathKind: this.deathKind,
    }
  }

  private restoreSeat(seat: HedgeSeat) {
    this.hx = seat.hx
    this.row = seat.row
    this.facing = seat.facing
    this.hop = seat.hop
    this.hopWait = seat.hopWait
    this.best = seat.best
    this.time = seat.time
    this.parade = seat.parade
    this.dashCool = seat.dashCool
    this.dashReserve = seat.dashReserve
    this.dead = seat.dead
    this.deathKind = seat.deathKind
  }

  update(input: InputFrame, players?: InputFrame[]) {
    this.tick++
    this.updateEffects()
    if (this.banner && --this.banner.ticks <= 0)
      this.banner = this.bannerQueue.shift() ?? null
    if (this.over) return
    if (this.modeMenu !== null || this.medalPage) {
      this.updateModeMenu(input)
      return
    }
    if (this.ending) {
      this.endingTick++
      if (this.endingTick >= 120 && (input.pressed.a || input.pressed.start)) {
        this.beginSpring()
        return
      }
      if (this.endingTick >= 120 && (input.pressed.b || this.endingTick >= 900))
        this.over = true
      return
    }
    if (this.offer) {
      if (input.pressed.a || input.pressed.start) this.resumeJourney()
      else if (input.pressed.b) {
        this.offer = null
        this.modeMenu = this.seatCount > 1 ? 4 : 0
      } else if (input.pressed.up && this.cleared) this.beginSpring()
      return
    }
    if (this.pantryOpen) {
      this.updatePantry(input)
      return
    }
    if (this.big) {
      this.big.update(input, this.demo)
      if (this.big.failed) {
        this.crossingBumps++
        this.lives--
        if (this.lives <= 0) {
          this.over = true
          if (this.runMode === 'journey' && this.stored)
            this.stored = { ...this.stored, continued: true }
        } else this.big.reset()
      } else if (this.big.done) this.finishBig()
      return
    }
    const controls = this.demo ? this.demoInput() : input

    this.stepLanes()
    this.updateSnakes()
    this.updateVisitors()
    this.updateHeron()
    if (this.dead === 0 && this.levelClear === 0) this.updateSpecial()

    if (this.levelClear > 0) {
      if (--this.levelClear === 0) {
        if (this.runMode === 'classic' || this.runMode === 'coop')
          this.startLevel(this.level + 1)
        else if (this.level === 31) {
          if (!this.spring && this.golden.length === 6) this.startLevel(32)
          else this.finishJourney(this.spring ? 'spring' : 'normal')
        } else if (this.level === 36) this.finishJourney('true')
        else this.startLevel(this.level + 1)
      }
      return
    }
    if (this.runMode === 'coop') {
      for (
        let i = 0;
        i < this.seats.length && !this.over && !this.levelClear;
        i++
      ) {
        if (this.lives <= 0 && this.seats[i]!.dead === 0) continue
        this.activeSeat = i
        this.restoreSeat(this.seats[i]!)
        this.updateHedgehog(players?.[i] ?? (i === 0 ? input : emptyInput()))
        this.seats[i] = this.captureSeat()
      }
      this.activeSeat = 0
      this.restoreSeat(this.seats[0]!)
      return
    }
    this.updateHedgehog(controls)
  }

  private updateHedgehog(controls: InputFrame) {
    if (this.dead > 0) {
      if (--this.dead === 0) {
        if (this.lives <= 0) {
          this.over = true
          if (this.runMode === 'journey' && this.stored)
            this.stored = { ...this.stored, continued: true }
          this.bannerQueue = []
          this.banner = { text: 'GAME OVER', ticks: 9999 }
        } else {
          this.resetHedgehog()
        }
      }
      return
    }

    if (
      this.runMode === 'journey' &&
      this.routeLevel === 31 &&
      --this.orchardTime <= 0
    ) {
      this.lives = 1
      this.die('bonk', 'FIRST SNOW - TRY AGAIN')
      return
    }
    if (--this.time <= 0) {
      this.die('bonk', 'OUT OF TIME')
      return
    }
    if (this.dashCool > 0 && --this.dashCool === 0)
      this.dashReserve = this.pantry.dash > 0
    this.updatePigeons()
    if (this.hop) {
      this.advanceHop()
    } else {
      // Riding a log or a turtle carries the hedgehog along.
      if (isCreek(this.row)) this.hx += rideDrift(this.laneAt(this.row), 1, -1)
      this.readHop(controls)
      if (!this.hop) this.pickUp()
    }
    if (this.dead === 0) this.checkHazards()
    if (this.dead === 0 && this.levelClear === 0) this.updateParade()
  }

  private updatePigeons() {
    const flock = this.pigeons
    if (!flock) return
    if (flock.ticks > 0) {
      if (++flock.ticks > PIGEON_TELL_TICKS + PIGEON_FLIGHT_TICKS)
        this.pigeons = null
      return
    }
    if (
      this.hop ||
      this.row !== MEDIAN_ROW ||
      Math.abs(this.hx - flock.perch) > 28
    )
      return
    flock.direction = this.hx < flock.perch ? 1 : -1
    flock.ticks = 1
    this.sound.play('warn')
  }

  private updateSnakes() {
    for (const snake of this.snakes) stepSnake(snake, this.snakeSpeed, this.rng)
  }

  /** The x of the lost hoglet riding its platform, or null once it has been picked up. */
  private lostX(): number | null {
    if (!this.lost) return null
    const lane = this.laneAt(this.lost.row)
    const thing = lane?.things[this.lost.thing]
    return thing ? thing.x + this.lost.off : null
  }

  /** Waiting hoglets on the median and the lost hoglet on its platform join the line when reached. */
  private pickUp() {
    this.pickUpSpecial()
    if (
      this.row === MEDIAN_ROW &&
      this.wormSnack &&
      Math.abs(this.hx - this.wormSnack.x) < 12
    ) {
      this.addScore(300, this.hx, rowY(MEDIAN_ROW))
      if (!this.demo) this.acorns = Math.min(999, this.acorns + 1)
      this.wormSnack = null
      this.magpie = null
      this.sound.play('pickup')
    }
    if (this.parade.length >= MAX_PARADE) return
    if (this.row === MEDIAN_ROW) {
      const i = this.waiting.findIndex((x) => Math.abs(x - this.hx) < 14)
      if (i >= 0) {
        const [x] = this.waiting.splice(i, 1)
        this.joinParade(x!, MEDIAN_ROW, x!)
        return
      }
    }
    const lostX = this.lostX()
    if (
      this.lost &&
      lostX !== null &&
      this.row === this.lost.row &&
      Math.abs(lostX - this.hx) < 14
    ) {
      const home = Math.max(30, Math.min(W - 30, Math.round(lostX)))
      this.lost = null
      this.joinParade(lostX, this.row, home)
    }
  }

  private joinParade(x: number, row: number, home: number) {
    this.parade.push({ x, row, hop: null, wait: 0, queue: [], home })
    this.sound.play('pickup')
    this.fx.burst(x, rowY(row) + TILE / 2, this.fxRng, {
      count: 8,
      colours: [RAMPS.gold[3], RAMPS.cream[4]],
      speed: 1.6,
    })
    this.floaters.push({
      x,
      y: rowY(row),
      text: `PARADE x${paradeMultiplier(this.parade.length)}`,
      life: 40,
    })
  }

  /** Each hoglet makes the hop the one ahead made, a hop behind, and is bumped by hazards. */
  private updateParade() {
    for (const h of [...this.parade]) {
      if (h.hop) {
        const hop = h.hop
        hop.t++
        h.x = hop.fromX + (hop.toX - hop.fromX) * (hop.t / hop.ticks)
        if (hop.t >= hop.ticks) {
          h.hop = null
          h.row = hop.toRow
          h.x = hop.toX
          h.wait = HOP_REPEAT
        }
      } else {
        if (isCreek(h.row)) h.x += rideDrift(this.laneAt(h.row), 1, -1)
        if (h.wait > 0) h.wait--
        // Always one hop behind: only move once a newer hop is waiting in the queue.
        else if (h.queue.length >= 2) {
          const delta = h.queue.shift()!
          const at = this.parade.indexOf(h)
          this.parade[at + 1]?.queue.push(delta)
          h.hop = this.planHop(h, delta)
        }
      }
      const hazard = this.hazardAt(
        h.x,
        h.hop ? this.hopRow(h.hop) : h.row,
        h.hop !== null,
      )
      if (hazard) this.bumpHoglet(h)
    }
  }

  private bumpHoglet(h: Hoglet) {
    const at = this.parade.indexOf(h)
    if (at < 0) return
    this.parade.splice(at, 1)
    this.waiting.push(h.home)
    this.burst(h.x, rowY(h.row) + TILE / 2, 6, '#fde68a')
    this.floaters.push({ x: h.x, y: rowY(h.row), text: 'BUMP!', life: 40 })
    this.sound.play('pop')
  }

  /** The hop a body at (x, row) makes for a delta: drift carried through the leap, edges clamped. */
  private planHop(body: { x: number; row: number }, delta: Delta): Hop | null {
    const ticks = delta.dash ? DASH_TICKS : HOP_TICKS
    const drift = isCreek(body.row)
      ? rideDrift(this.laneAt(body.row), ticks)
      : 0
    const { toX, toRow } = landing(body.x, body.row, delta, drift)
    if (toRow === body.row && Math.abs(toX - body.x) < 1) return null
    return {
      fromX: body.x,
      fromRow: body.row,
      toX,
      toRow,
      t: 0,
      ticks,
      dash: delta.dash === true,
    }
  }

  /** The row a hop is over right now, or -1 while a dash is in the air between its two rows. */
  private hopRow(hop: Hop): number {
    const f = hop.t / hop.ticks
    if (hop.dash) return f < 0.34 ? hop.fromRow : f > 0.66 ? hop.toRow : -1
    return Math.round(hop.fromRow + (hop.toRow - hop.fromRow) * f)
  }

  private stepLanes() {
    const world: LaneWorld = {
      rng: this.rng,
      laneAt: (row) => this.laneAt(row),
      occupants: (row) => this.occupants(row),
    }
    for (const lane of this.lanes) LANE_BEHAVIOURS[lane.kind].step(lane, world)
    if (
      this.lanes.some(
        (l) => l.kind === 'train' && trainPhase(l.row, this.tick) === 180,
      )
    )
      this.sound.play('warn')
  }

  /** Everything that can be in a road row right now: its own traffic and bots weaving into it. */
  private occupants(row: number): Thing[] {
    const out: Thing[] = []
    for (const lane of this.lanes) {
      if (!covers(lane, row)) continue
      for (const t of lane.things) {
        const rows = t.bot ? botRows(t.bot) : [lane.row]
        if (rows.includes(row)) out.push(t)
      }
    }
    return out
  }

  /**
   * The heron: every so often its shadow sweeps the creek, closing on the hedgehog's column,
   * holds there (the tell), then the beak stabs. Leave the column.
   */
  private updateHeron() {
    const every =
      this.runMode === 'classic' ? 0 : escalation(this.level).heronEvery
    if (this.heron) {
      if (!stepHeron(this.heron, this.hx)) this.heron = null
      else if (this.heron.phase === 'stab' && this.heron.t === 0) {
        this.sound.play('pop')
        this.fx.burst(this.heron.x, rowY(3) + TILE / 2, this.fxRng, {
          count: 10,
          colours: [RAMPS.water[4], RAMPS.water[3]],
          speed: 1.6,
        })
      }
      return
    }
    if (every <= 0 || this.levelClear > 0) return
    if (--this.heronTimer <= 0) {
      this.heronTimer = every
      this.heron = newHeron(this.rng() < 0.5)
    }
  }

  private updateSpecial() {
    if (!this.special) return
    if (sweepFruit(this.special)) {
      this.banner = {
        text: 'STALL SWEPT!',
        sub: 'FRESH FRUIT IS READY',
        ticks: 75,
      }
      this.sound.play('warn')
    }
  }

  private pickUpSpecial() {
    const s = this.special
    if (!s) return
    if (s.kind === 'rescue') {
      if (s.carried !== null) return
      const i = s.waiting.findIndex(
        (x) =>
          Math.abs(this.hx - x) < 14 &&
          this.row === [5, 3, 1][[50, 90, 150].indexOf(x)],
      )
      if (i >= 0) {
        s.carried = s.waiting.splice(i, 1)[0]!
        this.sound.play('pickup')
      }
      return
    }
    if (this.row !== MEDIAN_ROW) return
    if ((s.kind === 'ladybugs' || s.kind === 'roundup') && s.carried !== null)
      return
    const index = s.waiting.findIndex((x) => Math.abs(x - this.hx) < 13)
    if (index < 0) return
    const x = s.waiting.splice(index, 1)[0]!
    if (s.kind === 'ladybugs' || s.kind === 'roundup') s.carried = x
    else {
      s.delivered++
      if (s.delivered === (s.kind === 'lantern' ? 1 : 5)) {
        this.addScore(1000, this.hx, rowY(MEDIAN_ROW))
        this.banner = {
          text:
            s.kind === 'signals'
              ? 'SIGNALS SET!'
              : s.kind === 'lantern'
                ? 'LANTERN LIT!'
                : 'FRUIT SAVED!',
          sub: 'TAKE THE FAMILY HOME',
          ticks: 90,
        }
      }
    }
    this.sound.play('pickup')
    this.fx.burst(this.hx, rowY(MEDIAN_ROW) + 10, this.fxRng, { count: 9 })
  }

  private updateVisitors() {
    if (this.runMode !== 'classic' && this.level >= 2 && this.level <= 10) {
      if (!this.wormSnack && this.tick % 780 === 0) {
        this.wormSnack = {
          x: 50 + (Math.floor(this.tick / 780) % 5) * 50,
          ticks: 420,
        }
      }
      if (this.wormSnack) {
        this.wormSnack.ticks--
        if (this.wormSnack.ticks === 120) {
          this.magpie = { x: -20, ticks: 120 }
          this.sound.play('warn')
        }
        if (this.magpie) {
          this.magpie.x += (this.wormSnack.x - this.magpie.x) * 0.055
          this.magpie.ticks--
        }
        if (this.wormSnack.ticks <= 0) {
          this.wormSnack = null
          this.magpie = null
        }
      }
    }
    if (this.fox && --this.fox.ticks <= 0) this.fox = null
    if (this.ladybug && --this.ladybug.ticks <= 0) this.ladybug = null
    const empty = this.home
      .map((done, i) => (done ? -1 : i))
      .filter((i) => i >= 0)
    if (this.foxTimer > 0 && !this.fox && --this.foxTimer === 0) {
      this.foxTimer = escalation(this.level).foxEvery
      const spots = empty.filter((i) => i !== this.ladybug?.burrow)
      if (spots.length > 1) {
        const burrow = spots[Math.floor(this.rng() * spots.length)]!
        this.fox = { burrow, ticks: 240 }
      }
    }
    if (!this.ladybug && --this.ladybugTimer <= 0) {
      this.ladybugTimer = 600
      const spots = empty.filter((i) => i !== this.fox?.burrow)
      if (spots.length) {
        const burrow = spots[Math.floor(this.rng() * spots.length)]!
        this.ladybug = { burrow, ticks: 300 }
      }
    }
  }

  private readHop(input: InputFrame) {
    if (this.hopWait > 0) {
      this.hopWait--
      return
    }
    const up = input.held.up || input.pressed.up || input.pressed.a
    let delta: Delta
    if (
      this.runMode !== 'classic' &&
      input.pressed.b &&
      canDash(this.row, this.dashReserve ? 0 : this.dashCool)
    ) {
      // Bristle Dash: two rows in one leap, over the lane between.
      delta = { dx: 0, drow: -DASH_ROWS, dash: true }
      this.facing = 'up'
    } else if (up) {
      delta = { dx: 0, drow: -1 }
      this.facing = 'up'
    } else if (input.held.down || input.pressed.down) {
      delta = { dx: 0, drow: 1 }
      this.facing = 'down'
    } else if (input.held.left || input.pressed.left) {
      delta = { dx: -TILE, drow: 0 }
      this.facing = 'left'
    } else if (input.held.right || input.pressed.right) {
      delta = { dx: TILE, drow: 0 }
      this.facing = 'right'
    } else {
      return
    }
    const hop = this.planHop({ x: this.hx, row: this.row }, delta)
    if (!hop) return
    this.hop = hop
    if (delta.dash) {
      if (this.dashCool > 0) this.dashReserve = false
      this.dashCool = DASH_COOLDOWN
      this.sound.play('shoot')
      this.fx.burst(this.hx, rowY(this.row) + TILE / 2, this.fxRng, {
        count: 6,
        colours: [RAMPS.cream[4], RAMPS.gold[3]],
        speed: 1.4,
      })
    } else {
      this.sound.play('blip')
    }
    this.parade[0]?.queue.push(delta)
  }

  private advanceHop() {
    const hop = this.hop!
    hop.t++
    const f = hop.t / hop.ticks
    this.hx = hop.fromX + (hop.toX - hop.fromX) * f
    if (hop.t < hop.ticks) return
    this.hop = null
    this.hopWait = HOP_REPEAT
    this.row = hop.toRow
    this.hx = hop.toX
    const lane = this.laneAt(this.row)
    if (lane?.kind === 'ice')
      this.hx = Math.max(
        10,
        Math.min(W - 10, this.hx + (hop.toX < hop.fromX ? -TILE : TILE)),
      )
    if (lane?.kind === 'floe') {
      const t = lane.things.find((t) => rides(t, this.hx, 0))
      if (t) t.cracks = (t.cracks ?? 0) + 1
    }
    if (
      lane?.kind === 'waterfall' &&
      !lane.things.some((t) => rides(t, this.hx, 0))
    ) {
      this.row = Math.min(START_ROW, this.row + 1)
      this.banner = { text: 'WASHED BACK!', ticks: 60 }
    }
    if (this.row < this.best) {
      const rows = this.best - this.row
      this.best = this.row
      this.addScore(
        STEP_POINTS * rows,
        this.hx,
        rowY(this.row),
        paradeMultiplier(this.parade.length),
      )
    }
    if (this.row === 0) this.arriveAtHedge()
    else this.pickUp()
  }

  private arriveAtHedge() {
    const burrow = this.home.findIndex(
      (_, i) => Math.abs(burrowX(i) - this.hx) < BURROW_REACH,
    )
    if (burrow < 0 || this.home[burrow]) {
      this.die('bonk', 'BONK! INTO THE HEDGE')
      return
    }
    if (
      this.routeLevel === 31 &&
      (!burrowOpen(burrow, this.tick) ||
        Math.abs(orchardFox(this.tick) - this.hx) < 22)
    ) {
      this.die('bonk', 'FOX OR CLOSED BURROW')
      return
    }
    if (this.fox?.burrow === burrow) {
      this.die('bonk', 'THE FOX WOKE UP')
      return
    }
    const special = this.special
    if (
      special &&
      (special.kind === 'ladybugs'
        ? special.carried === null
        : special.kind === 'roundup'
          ? special.delivered < 3 && special.carried === null
          : special.kind === 'rescue'
            ? special.delivered < 3 && special.carried === null
            : special.kind === 'lantern'
              ? special.delivered < 1
              : special.delivered < 5)
    ) {
      this.banner = {
        text:
          special.kind === 'ladybugs'
            ? 'FIND A LADYBUG!'
            : special.kind === 'signals'
              ? 'SET THE SIGNALS!'
              : special.kind === 'roundup'
                ? 'FIND A HOGLET!'
                : special.kind === 'rescue'
                  ? 'RESCUE THE HOGLETS!'
                  : special.kind === 'lantern'
                    ? 'LIGHT THE LANTERN!'
                    : 'SAVE THE FRUIT!',
        sub: 'BACK TO THE MEDIAN',
        ticks: 90,
      }
      this.resetHedgehog()
      return
    }
    if (
      special?.kind === 'ladybugs' ||
      ((special?.kind === 'roundup' || special?.kind === 'rescue') &&
        special.carried !== null)
    ) {
      special.delivered++
      special.carried = null
      this.addScore(LADYBUG_POINTS, burrowX(burrow), rowY(1))
    }
    this.home[burrow] = true
    if (!this.demo) this.acorns = Math.min(999, this.acorns + 1)
    const timeBonus = 10 * Math.floor(this.time / 30)
    const line = this.parade.length
    this.crossingParade ||= line === 3
    this.addScore(
      HOME_POINTS + timeBonus,
      burrowX(burrow),
      rowY(0) + 4,
      paradeMultiplier(line),
    )
    if (line > 0) {
      // The whole line files into the burrow behind the leader.
      this.addScore(paradeBonus(line), burrowX(burrow), rowY(2))
      this.saved += line
      this.parade = []
      this.banner = {
        text: 'PARADE BONUS!',
        sub: `${line} HOGLET${line > 1 ? 'S' : ''} HOME SAFE`,
        ticks: 80,
      }
      this.fx.burst(burrowX(burrow), rowY(0) + 12, this.fxRng, {
        count: 8 + line * 6,
        colours: [RAMPS.gold[3], RAMPS.cream[4], RAMPS.pink[3]],
        speed: 2,
      })
    }
    if (this.ladybug?.burrow === burrow) {
      this.ladybug = null
      this.addScore(LADYBUG_POINTS, burrowX(burrow), rowY(1))
      this.fx.burst(burrowX(burrow), rowY(0) + 12, this.fxRng, {
        count: 14,
        colours: [RAMPS.pink[3], RAMPS.ember[3], RAMPS.gold[4]],
        speed: 2.2,
      })
      this.sound.play('pickup')
    }
    this.burst(burrowX(burrow), rowY(0) + 10, 10, '#fde68a')
    this.fx.burst(burrowX(burrow), rowY(0) + 10, this.fxRng, { count: 12 })
    this.sound.play('extra')
    if (this.home.every(Boolean)) {
      this.recordCrossing(this.crossingParade, 60 * 90)
      this.addScore(FAMILY_BONUS, W / 2, rowY(6))
      for (let i = 0; i < BURROWS; i++) {
        this.fx.burst(burrowX(i), rowY(0) + 10, this.fxRng, { count: 10 })
      }
      this.banner = {
        text: 'FAMILY HOME!',
        sub: 'EVERY HEDGEHOG IS SAFE',
        ticks: LEVEL_CLEAR_TICKS,
      }
      this.levelClear = LEVEL_CLEAR_TICKS
      this.fox = null
      this.ladybug = null
      this.sound.play('level')
      return
    }
    this.resetHedgehog()
  }

  private laneAt(row: number): Lane | undefined {
    return this.lanes.find((lane) => lane.row === row)
  }

  /**
   * What every lane covering `row` does to a body at x, at tick `at`, each through its kind's
   * own `touch`. `dt` looks ahead (the pilot); `pad` is a cautious margin.
   */
  private touches(
    x: number,
    row: number,
    at = this.tick,
    pad = 0,
    dt = 0,
  ): Array<{ touch: Touch; kind: LaneKind }> {
    const out: Array<{ touch: Touch; kind: LaneKind }> = []
    if (
      this.special?.kind === 'rescue' &&
      [50, 90, 150].some(
        (px, i) => row === [5, 3, 1][i] && Math.abs(x - px) < 14,
      )
    )
      out.push({ touch: 'ride', kind: 'rope' })
    for (const lane of this.lanes) {
      if (!covers(lane, row)) continue
      const behaviour = LANE_BEHAVIOURS[lane.kind]
      for (const thing of lane.things) {
        const t = dt > 0 ? behaviour.project(lane, thing, dt) : thing
        const touch = behaviour.touch(lane, t, x, row, at, pad)
        if (touch) out.push({ touch, kind: lane.kind })
      }
    }
    return out
  }

  /**
   * What would catch a body (the leader or a hoglet) at x on this row, or null. `row` is -1 while
   * a dash is in the air between its rows; the creek only matters once a body has landed, but
   * the heron's beak finds a body hopping through its column.
   */
  private hazardAt(x: number, row: number, hopping: boolean): Hazard | null {
    if (this.routeLevel === 31) {
      const apple = orchardApple(this.tick)
      if (apple.active && apple.row === row && Math.abs(x - apple.x) < 16)
        return { kind: 'bonk', text: 'APPLE! WATCH THE SHADOW' }
    }
    if (isRoad(row)) {
      const hit = this.touches(x, row).find((t) => t.touch === 'hit')
      if (hit) return { kind: 'bonk', text: LANE_KINDS[hit.kind].bonk }
    }
    if (
      row === MEDIAN_ROW &&
      this.pigeons &&
      this.pigeons.ticks > PIGEON_TELL_TICKS &&
      Math.abs(flockX(this.pigeons) - x) < 17
    )
      return { kind: 'bonk', text: 'FLAP! WAIT FOR THE FLOCK' }
    if (row === MEDIAN_ROW && this.snakes.some((snake) => snakeBites(snake, x)))
      return { kind: 'bonk', text: 'HISS! A SNAKE' }
    if (isCreek(row) && this.heron && heronStrikes(this.heron, x))
      return { kind: 'bonk', text: 'PECK! LEAVE THE SHADOW' }
    if (hopping || !isCreek(row)) return null
    if (x < 4 || x > W - 4) return { kind: 'splash', text: 'SWEPT DOWNSTREAM' }
    const met = this.touches(x, row)
    const bite = met.find((t) => t.touch === 'bite')
    if (bite) return { kind: 'bonk', text: LANE_KINDS[bite.kind].bonk }
    return met.some((t) => t.touch === 'ride')
      ? null
      : { kind: 'splash', text: 'SPLASH!' }
  }

  private checkHazards() {
    // Traffic can catch a hedgehog mid-hop; the creek only matters on landing.
    const hop = this.hop
    const hazard = this.hazardAt(
      this.hx,
      hop ? this.hopRow(hop) : this.row,
      hop !== null,
    )
    if (hazard) this.die(hazard.kind, hazard.text)
  }

  private die(kind: 'splash' | 'bonk', text: string) {
    if (this.special?.carried !== null && this.special?.carried !== undefined) {
      this.special.waiting.push(this.special.carried)
      this.special.carried = null
    }
    this.crossingBumps++
    this.lives--
    this.dead = DEATH_TICKS
    this.deathKind = kind
    this.hop = null
    this.bumpParade()
    const y = rowY(this.row) + TILE / 2
    if (kind === 'splash') this.burst(this.hx, y, 14, '#93c5fd')
    else this.burst(this.hx, y, 12, '#fde68a')
    this.sound.play('die')
    if (this.lives > 0) this.banner = { text, ticks: 70 }
  }

  // --- scoring and effects ----------------------------------------------------

  private addScore(points: number, x: number, y: number, multiplier = 1) {
    if (this.demo) return
    points *= multiplier
    this.score += points
    this.floaters.push({ x, y, text: String(points), life: 40 })
    if (this.score >= this.nextExtra) {
      this.lives++
      this.nextExtra += EXTRA_EVERY
      this.banner = { text: 'EXTRA HEDGEHOG!', ticks: 90 }
      this.sound.play('extra')
    }
  }

  private burst(x: number, y: number, count: number, color: string) {
    for (let i = 0; i < count; i++) {
      const a = this.fxRng() * Math.PI * 2
      const s = 0.5 + this.fxRng() * 1.5
      this.particles.push({
        x,
        y,
        vx: Math.cos(a) * s,
        vy: Math.sin(a) * s,
        life: 18 + Math.floor(this.fxRng() * 14),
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
  }

  // --- attract-mode pilot -----------------------------------------------------

  /** Will a road row stay clear of traffic at x from `from` to `to` ticks ahead? */
  private roadClear(row: number, x: number, from: number, to: number): boolean {
    if (!isRoad(row)) return true
    for (let dt = from; dt <= to; dt += 2) {
      const met = this.touches(x, row, this.tick + dt, 6, dt)
      if (met.some((t) => t.touch === 'hit')) return false
    }
    return true
  }

  /** Is a ride under x on this creek row `dt` ticks ahead -- and still there 40 ticks later? */
  private safeRide(row: number, x: number, dt: number): boolean {
    const lane = this.laneAt(row)
    if (!lane) return true
    // Stay off a turtle group about to dive, and off a snapping log's head as its eyes open.
    for (const [ahead, at] of [
      [dt, x],
      [dt + 40, x + rideDrift(lane, 40, dt)],
    ] as const) {
      const met = this.touches(at, row, this.tick + ahead, 3, ahead)
      if (met.some((t) => t.touch === 'bite')) return false
      if (!met.some((t) => t.touch === 'ride')) return false
    }
    return true
  }

  private creekSafe(row: number, x: number, dt: number): boolean {
    return this.safeRide(row, x, dt) && !this.heronNear(x)
  }

  /** Is the heron's shadow settling on (or holding over) this column? */
  private heronNear(x: number): boolean {
    const h = this.heron
    if (!h) return false
    if (h.phase === 'sweep' && h.t < HERON_SWEEP - 24) return false
    return Math.abs(h.x - x) < HERON_REACH + HALF + 6
  }

  /** Is staying put in the creek about to go wrong (a dive, a yawn, a beak)? */
  private creekDanger(): boolean {
    const lane = this.laneAt(this.row)
    if (!lane || !isCreek(this.row)) return false
    if (this.heronNear(this.hx)) return true
    for (let dt = 0; dt <= 30; dt += 6) {
      const x = this.hx + rideDrift(lane, dt)
      const met = this.touches(x, this.row, this.tick + dt, 0, dt)
      if (met.some((t) => t.touch === 'bite')) return true
      if (!met.some((t) => t.touch === 'ride')) return true
    }
    return false
  }

  /** Is a snake close enough to reach x within a hop or two? */
  private snakeNear(x: number): boolean {
    const reach =
      SNAKE_LEN / 2 + HALF + this.snakeSpeed * (HOP_TICKS + SNAKE_FLICK) + 6
    return this.snakes.some((snake) => Math.abs(snake.x - x) < reach)
  }

  private safeLanding(row: number, x: number): boolean {
    if (x < 14 || x > W - 14) return false
    if (row === 0) {
      const burrow = this.home.findIndex(
        (_, i) => Math.abs(burrowX(i) - x) < BURROW_REACH - 3,
      )
      return (
        burrow >= 0 &&
        !this.home[burrow] &&
        this.fox?.burrow !== burrow &&
        (this.level !== 31 ||
          (burrowOpen(burrow, this.tick + HOP_TICKS) &&
            Math.abs(orchardFox(this.tick + HOP_TICKS) - x) > 24))
      )
    }
    if (this.routeLevel === 31) {
      const apple = orchardApple(this.tick + HOP_TICKS)
      if (apple.active && apple.row === row && Math.abs(x - apple.x) < 20)
        return false
    }
    if (row === MEDIAN_ROW) return !this.snakeNear(x)
    if (isRoad(row)) return this.roadClear(row, x, 0, HOP_TICKS + 16)
    if (isCreek(row)) return this.creekSafe(row, x, HOP_TICKS)
    return true
  }

  /**
   * Goal-aware journey pilot used by full-stage acceptance. No mutation of
   * campaign state: every chosen action is sent through update(InputFrame).
   * Project traffic through the hop and its repeat delay; revisit the plan
   * at each decision rather than rely on a prerecorded sequence.
   */
  journeyPilot(): InputFrame {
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
    if (this.big) return this.big.pilot()
    if (
      this.hop ||
      this.hopWait > 0 ||
      this.dead > 0 ||
      this.levelClear > 0 ||
      this.over ||
      this.ending
    )
      return frame
    const special = this.special
    const collect =
      special && special.carried === null && special.waiting.length > 0
    const goals = collect
      ? special.waiting.map((x) => ({
          x,
          row:
            special.kind === 'rescue'
              ? [5, 3, 1][[50, 90, 150].indexOf(x)]!
              : MEDIAN_ROW,
        }))
      : this.home.flatMap((done, i) =>
          done ? [] : [{ x: burrowX(i), row: 0 }],
        )
    if (!goals.length) return frame
    const reached = (row: number, x: number) =>
      goals.some(
        (p) =>
          p.row === row && Math.abs(p.x - x) < (row === 0 ? BURROW_REACH : 12),
      )
    // On a creek ride, a goal downstream comes to the hedgehog; one upstream
    // has to be won hop by hop against the current.
    const across = (row: number, x: number, goal: number) => {
      const vx = isCreek(row) ? (this.laneAt(row)?.vx ?? 0) : 0
      if (!vx) return Math.abs(x - goal) * 1.5
      const ahead = (goal - x) * Math.sign(vx)
      return ahead >= 0 ? ahead * 0.6 : -ahead * 4
    }
    const remaining = (row: number, x: number) =>
      Math.min(
        ...goals.map((p) => Math.abs(row - p.row) * 85 + across(row, x, p.x)),
      )
    // Forecast each median snake through its deterministic slither and flick
    // timers. Once a flick would consult the RNG, widen by its speed both ways.
    const snakeSpans = new Map<string, readonly [number, number]>()
    const snakeSpan = (i: number, dt: number): readonly [number, number] => {
      const key = i + ':' + dt
      const cached = snakeSpans.get(key)
      if (cached) return cached
      const s = this.snakes[i]!
      const min = SNAKE_LEN / 2 + 4
      const max = W - SNAKE_LEN / 2 - 4
      const { dir } = s
      let { x, phase, timer } = s
      let k = 0
      for (; k < dt; k++) {
        if (phase === 'flick') {
          if (--timer > 0) continue
          break
        }
        x += dir * this.snakeSpeed
        if (x <= min || x >= max) {
          x = Math.max(min, Math.min(max, x))
          phase = 'flick'
          timer = SNAKE_FLICK
          continue
        }
        if (--timer <= 0) {
          phase = 'flick'
          timer = SNAKE_FLICK
        }
      }
      const slack = (dt - k + 1) * this.snakeSpeed
      const span = [x - slack, x + slack] as const
      snakeSpans.set(key, span)
      return span
    }
    const snakeMayBite = (i: number, x: number, dt: number) => {
      const [lo, hi] = snakeSpan(i, dt)
      const reach = SNAKE_LEN / 2 + HALF - 2
      return x > lo - reach && x < hi + reach
    }
    // Room left before a creek ride carries the hedgehog off the board.
    // While the rows above flow the same way, the useful edge is the last open
    // burrow downstream, less the drift each remaining row adds on the way up.
    const open = this.home.flatMap((done, i) => (done ? [] : [burrowX(i)]))
    const topFlow = Math.sign(this.laneAt(1)?.vx ?? 0)
    const edgeRoom = (row: number, x: number) => {
      const vx = isCreek(row) ? (this.laneAt(row)?.vx ?? 0) : 0
      if (!vx) return W
      const board = vx > 0 ? W - x : x
      if (!open.length || Math.sign(vx) !== topFlow) return board
      const last = vx > 0 ? Math.max(...open) : Math.min(...open)
      const burrow = (last - x) * Math.sign(vx) + BURROW_REACH + 24
      return Math.min(board, burrow - (row - 1) * 0)
    }
    // Once the heron's shadow holds over a column its beak falls on a fixed
    // clock; a sweeping shadow still leaves the whole hold to step away.
    const heron = this.heron
    const stabFrom = !heron
      ? Infinity
      : heron.phase === 'hold'
        ? HERON_HOLD - heron.t
        : heron.phase === 'stab'
          ? -heron.t
          : Infinity
    const heronMayStab = (x: number, dt: number) =>
      !!heron &&
      dt >= stabFrom - 1 &&
      dt <= stabFrom + HERON_STAB + 1 &&
      Math.abs(heron.x - x) < HERON_REACH + 3
    const safe = (row: number, x: number, dt: number, air = false) => {
      if (x < 4 || x > W - 4 || row < 0 || row > START_ROW) return false
      const at = this.tick + dt
      if (row === 0) {
        const i = this.home.findIndex(
          (done, i) => !done && Math.abs(burrowX(i) - x) < BURROW_REACH,
        )
        return (
          i >= 0 &&
          this.fox?.burrow !== i &&
          (this.level !== 31 ||
            (burrowOpen(i, at) && Math.abs(orchardFox(at) - x) > 24))
        )
      }
      if (this.routeLevel === 31) {
        const apple = orchardApple(at)
        if (apple.active && apple.row === row && Math.abs(apple.x - x) < 18)
          return false
      }
      if (
        row === MEDIAN_ROW &&
        this.snakes.some((_, i) => snakeMayBite(i, x, dt))
      )
        return false
      if (isCreek(row) && heronMayStab(x, dt)) return false
      // Plan to leave a ride well before the current reaches the board edge.
      if (strict && !air && dt > 6 && isCreek(row) && edgeRoom(row, x) < 24)
        return false
      if (isRoad(row) || (!air && isCreek(row))) {
        const met = this.touches(x, row, at, 0, dt)
        if (met.some((t) => t.touch === 'hit' || t.touch === 'bite'))
          return false
        if (!air && isCreek(row) && !met.some((t) => t.touch === 'ride'))
          return false
      }
      return true
    }
    type Move = 'up' | 'dash' | 'down' | 'left' | 'right' | 'wait'
    type Node = {
      row: number
      x: number
      dt: number
      first: Move
      cost: number
      dashed: boolean
    }
    const moves: readonly Move[] = [
      'up',
      'dash',
      'left',
      'right',
      'down',
      'wait',
    ]
    // Bristle Dash is a public input too: two rows in one longer leap, which
    // can reach a burrow the current would otherwise carry out of reach.
    const dashReady = (row: number, dt: number) =>
      canDash(row, this.dashReserve ? 0 : this.dashCool - dt)
    const press = (move: Move | undefined) => {
      if (move === 'dash') frame.pressed.b = true
      else if (move && move !== 'wait') held[move] = true
    }
    const search = (): Move | undefined => {
      let frontier: Node[] = [
        {
          row: this.row,
          x: this.hx,
          dt: 0,
          first: 'wait',
          cost: 0,
          dashed: false,
        },
      ]
      let best: Node | null = null
      let bestValue = Infinity
      const edgeRisk = (row: number, x: number) =>
        Math.max(0, 70 - edgeRoom(row, x)) * 3
      const value = (n: Node) =>
        remaining(n.row, n.x) + n.dt * 0.23 + n.cost + edgeRisk(n.row, n.x)
      let survivors: Node[] = []
      for (let depth = 0; depth < 6; depth++) {
        const next: Node[] = []
        const seen = new Set<string>()
        for (const n of frontier)
          for (const move of moves) {
            let row = n.row,
              x = n.x,
              dt = n.dt
            // Actual update advances platform motion before it reads input.
            x += isCreek(row) ? rideDrift(this.laneAt(row), 1, dt) : 0
            dt++
            if (move === 'wait') {
              if (!safe(row, x, dt)) continue
              let ok = true
              for (let i = 0; i < 3 + depth * 3; i++) {
                x += isCreek(row) ? rideDrift(this.laneAt(row), 1, dt) : 0
                dt++
                if (!safe(row, x, dt)) {
                  ok = false
                  break
                }
              }
              if (!ok) continue
            } else {
              const dash = move === 'dash'
              if (dash && (n.dashed || !dashReady(row, dt))) continue
              const delta: Delta = {
                dx: move === 'left' ? -TILE : move === 'right' ? TILE : 0,
                drow: dash
                  ? -DASH_ROWS
                  : move === 'up'
                    ? -1
                    : move === 'down'
                      ? 1
                      : 0,
                dash,
              }
              if (row + delta.drow < 0 || row + delta.drow > START_ROW) continue
              const ticks = dash ? DASH_TICKS : HOP_TICKS
              const land = landing(
                x,
                row,
                delta,
                isCreek(row) ? rideDrift(this.laneAt(row), ticks, dt) : 0,
              )
              if (land.toRow === row && Math.abs(land.toX - x) < 1) continue
              let ok = true
              for (let i = 1; i <= ticks; i++) {
                const fraction = i / ticks
                const hx = x + (land.toX - x) * fraction
                const hr = dash
                  ? fraction < 0.34
                    ? row
                    : fraction > 0.66
                      ? land.toRow
                      : -1
                  : Math.round(row + (land.toRow - row) * fraction)
                if (hr === -1) continue
                if (i < ticks && hr === 0) continue
                if (!safe(hr, hx, dt + i, i < ticks)) {
                  ok = false
                  break
                }
              }
              if (!ok) continue
              const previousX = x
              row = land.toRow
              x = land.toX
              dt += ticks
              if (this.laneAt(row)?.kind === 'ice')
                x = Math.max(
                  10,
                  Math.min(W - 10, x + (x < previousX ? -TILE : TILE)),
                )
              if (!safe(row, x, dt)) continue
              if (row !== 0 && !reached(row, x)) {
                for (let i = 0; i < HOP_REPEAT; i++) {
                  x += isCreek(row) ? rideDrift(this.laneAt(row), 1, dt) : 0
                  dt++
                  if (!safe(row, x, dt)) {
                    ok = false
                    break
                  }
                }
                if (!ok) continue
              }
            }
            const first = depth === 0 ? move : n.first
            if (reached(row, x)) return first
            const candidate = {
              row,
              x,
              dt,
              first,
              cost: n.cost + (move === 'wait' ? 0.6 : move === 'down' ? 1 : 0),
              dashed: n.dashed || move === 'dash',
            }
            const key = row + ':' + Math.round(x / 4) + ':' + Math.round(dt / 4)
            if (seen.has(key)) continue
            seen.add(key)
            next.push(candidate)
            const score = value(candidate)
            if (score < bestValue) {
              best = candidate
              bestValue = score
            }
          }
        frontier = next.sort((a, b) => value(a) - value(b)).slice(0, 28)
        if (!frontier.length) break
        // Prefer the plan that stays alive longest over a cheap dead end.
        survivors = frontier
      }
      return (survivors[0] ?? best)?.first
    }
    // When no plan keeps the margin from the board edge, take the best plan
    // that merely survives rather than ride on to a certain fall.
    let strict = true
    let plan = search()
    if (plan === undefined) {
      strict = false
      plan = search()
    }
    press(plan)
    return frame
  }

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
    if (this.big) return this.big.pilot()
    if (this.hop || this.hopWait > 0 || this.dead > 0) return frame
    if (this.row === MEDIAN_ROW && this.pigeons?.ticks) return frame
    const drift = isCreek(this.row)
      ? rideDrift(this.laneAt(this.row), HOP_TICKS)
      : 0
    const x = this.hx + drift
    const hereSafe = isRoad(this.row)
      ? this.roadClear(this.row, this.hx, 0, HOP_TICKS + 6)
      : this.row === MEDIAN_ROW
        ? !this.snakeNear(this.hx)
        : !this.creekDanger()
    const special = this.special
    if (
      this.row === MEDIAN_ROW &&
      special &&
      special.waiting.length &&
      (special.kind === 'fruit' || special.carried === null)
    ) {
      const target = [...special.waiting].sort(
        (a, b) => Math.abs(a - this.hx) - Math.abs(b - this.hx),
      )[0]!
      const step = target < this.hx ? -TILE : TILE
      if (Math.abs(target - this.hx) < 13) return frame
      if (this.safeLanding(this.row, x + step)) {
        if (step < 0) held.left = true
        else held.right = true
      }
      return frame
    }
    if (this.safeLanding(this.row - 1, x)) {
      held.up = true
      return frame
    }
    // At the top of the creek, slide along toward an open burrow.
    if (this.row === 1) {
      const open = this.home
        .map((done, i) => (done || this.fox?.burrow === i ? null : burrowX(i)))
        .filter((bx): bx is number => bx !== null)
      const target = open.reduce(
        (a, b) => (Math.abs(b - this.hx) < Math.abs(a - this.hx) ? b : a),
        open[0] ?? W / 2,
      )
      const step = target < this.hx ? -TILE : TILE
      if (Math.abs(target - this.hx) > 6 && this.safeLanding(1, x + step)) {
        if (step < 0) held.left = true
        else held.right = true
        return frame
      }
    }
    // Drifting toward the edge of the creek: step back toward the middle.
    if (isCreek(this.row) && (this.hx < 70 || this.hx > W - 70)) {
      const step = this.hx < W / 2 ? TILE : -TILE
      if (this.safeLanding(this.row, x + step)) {
        if (step < 0) held.left = true
        else held.right = true
        return frame
      }
      if (this.safeLanding(this.row + 1, x)) {
        held.down = true
        return frame
      }
    }
    if (!hereSafe) {
      // Toward the tail of a log first (a snapping log's head is the dangerous end).
      const tail = isCreek(this.row) && this.laneAt(this.row)!.vx < 0 ? -1 : 1
      for (const step of [-TILE * tail, TILE * tail]) {
        if (this.safeLanding(this.row, x + step)) {
          if (step < 0) held.left = true
          else held.right = true
          return frame
        }
      }
      if (this.safeLanding(this.row + 1, x)) held.down = true
    }
    return frame
  }

  // --- render -------------------------------------------------------------------

  render(g: CanvasRenderingContext2D) {
    if (this.modeMenu !== null || this.medalPage) {
      this.renderModes(g)
      return
    }
    if (this.ending) {
      this.renderCredits(g)
      return
    }
    if (this.offer || this.pantryOpen) {
      this.renderJourneyMenu(g)
      return
    }
    if (this.big) {
      this.big.render(g, this.score, this.lives)
      return
    }
    this.renderGround(g)
    this.renderCreek(g)
    if (this.routeLevel >= 21 && this.routeLevel <= 25) {
      g.fillStyle = rgba(RAMPS.cream[4], 0.35)
      g.fillRect(0, rowY(MEDIAN_ROW), W, TILE)
      g.fillRect(0, rowY(START_ROW), W, TILE)
    }
    if (this.routeLevel >= 26 && this.routeLevel <= 30) {
      for (let i = 0; i < 55; i++) {
        g.fillStyle = rgba(RAMPS.sky[4], 0.45)
        const x = (i * 43 + this.tick * 2) % W,
          y = (i * 31 + this.tick * 4) % H
        g.fillRect(x, y, 1, 5)
      }
    }
    if (this.routeLevel >= 16 && this.routeLevel <= 20) {
      for (const lane of this.lanes.filter((l) => l.kind === 'sheep')) {
        g.fillStyle = RAMPS.leaf[2]
        g.fillRect(0, rowY(lane.row), W, TILE)
        for (let x = 0; x < W; x += 12) {
          g.fillStyle = RAMPS.leaf[3]
          g.fillRect(x, rowY(lane.row) + 4, 2, 6)
        }
      }
    }
    for (const lane of this.lanes) {
      const behaviour = LANE_BEHAVIOURS[lane.kind]
      for (const t of lane.things) behaviour.draw(g, lane, t, this.tick)
    }
    if (this.routeLevel === 31) {
      const apple = orchardApple(this.tick)
      if (apple.phase >= 75 && apple.phase < 150) {
        const y = rowY(apple.row) + 10
        dropShadow(g, apple.x, y, 12, 3, 0.6)
        shadedOrb(
          g,
          apple.x,
          y - Math.max(0, (120 - apple.phase) * 0.65),
          7,
          RAMPS.rust,
        )
        g.fillStyle = RAMPS.leaf[3]
        g.fillRect(
          apple.x,
          y - Math.max(0, (120 - apple.phase) * 0.65) - 8,
          3,
          3,
        )
      }
    }
    this.renderHeronShadow(g)
    if (this.pantry.sniffer) renderSniffer(g, this.lanes, this.tick)
    this.renderBurrows(g)
    this.renderSnakes(g)
    this.renderHoglets(g)
    if (this.runMode === 'coop') {
      for (let i = 1; i < this.seats.length; i++) {
        this.restoreSeat(this.seats[i]!)
        this.renderHoglets(g, true)
      }
      this.restoreSeat(this.seats[0]!)
    }
    this.renderSpecial(g)
    this.renderPigeons(g)
    if (this.dead === 0 && !this.over && this.levelClear === 0) {
      this.renderHedgehog(g)
    } else if (this.dead > 0) {
      this.renderMishap(g)
    }
    if (this.runMode === 'coop' && !this.over && !this.levelClear) {
      for (let i = 0; i < this.seats.length; i++) {
        this.restoreSeat(this.seats[i]!)
        if (i > 0) {
          if (this.dead) this.renderMishap(g)
          else this.renderHedgehog(g)
        }
        if (!this.dead)
          drawText(g, 'P' + (i + 1), this.hx, rowY(this.row) - 6, {
            align: 'center',
            color: RAMPS.gold[4],
            outline: INK,
          })
      }
      this.restoreSeat(this.seats[0]!)
    }
    this.renderHeronBeak(g)
    for (const p of this.particles) {
      g.globalAlpha = Math.max(0, p.life / 30)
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
    vignette(g, W, H, 0.28)
    if (this.routeLevel >= 21 && this.routeLevel <= 25)
      renderLantern(
        g,
        this.hx,
        rowY(this.row) + TILE / 2,
        !!this.pantry.lantern ||
          (this.special?.kind === 'lantern' && this.special.delivered > 0),
      )
    if (this.routeLevel === 31) {
      drawSprite(
        g,
        FOX_SPRITES[Math.floor(this.tick / 15) % 2]!,
        orchardFox(this.tick),
        rowY(0) + 12,
      )
      for (let i = 0; i < 55; i++) {
        g.fillStyle = RAMPS.cream[4]
        g.fillRect(
          (i * 43 + this.tick * 0.3) % W,
          (i * 37 + this.tick * 0.6) % H,
          1,
          1,
        )
      }
      drawText(g, 'SNOW ' + Math.ceil(this.orchardTime / 60) + 'S', W / 2, 18, {
        align: 'center',
        color: RAMPS.gold[4],
        outline: INK,
      })
    }
    this.renderHud(g)
  }

  private finishJourney(kind: 'normal' | 'true' | 'spring') {
    this.ending = kind
    this.endingTick = 0
    if (!this.demo) {
      this.cleared =
        kind === 'true' || this.cleared === 'true' ? 'true' : 'normal'
      this.stored = {
        v: 1,
        level: 31,
        score: this.score,
        lives: Math.max(1, this.lives),
        acorns: this.acorns,
        pantry: { ...this.pantry },
        continued: false,
        golden: [...this.golden],
        medals: this.medals,
        cleared: this.cleared,
        spring: false,
      }
    }
    this.sound.play('level')
  }
  private beginSpring() {
    if (!this.cleared) return
    this.spring = true
    this.ending = null
    this.offer = null
    this.golden = []
    this.score = 0
    this.lives = START_LIVES + 2
    this.nextExtra = EXTRA_EVERY
    this.startLevel(1)
  }
  private renderCredits(g: CanvasRenderingContext2D) {
    const spring = this.endingTick >= 240 || this.ending === 'spring'
    bandedGradient(
      g,
      0,
      0,
      W,
      H,
      spring
        ? ['#466e81', '#ecd3a3', '#abc383']
        : ['#202d4d', '#647d9c', '#c2d7df'],
      16,
    )
    for (let ridge = 0; ridge < 3; ridge++) {
      g.fillStyle = spring ? RAMPS.leaf[ridge + 1]! : RAMPS.water[ridge + 1]!
      g.beginPath()
      g.moveTo(0, H)
      for (let x = 0; x <= W; x += 7)
        g.lineTo(x, 155 + ridge * 28 + Math.sin(x / 42 + ridge) * 14)
      g.lineTo(W, H)
      g.closePath()
      g.fill()
    }
    shadedOrb(g, 216, 64, 22, spring ? RAMPS.gold : RAMPS.cream)
    bevel(g, 54, 201, 172, 78, RAMPS.earth)
    glow(g, W / 2, 222, 63, RAMPS.gold[3], 0.35)
    for (let i = 0; i < 5; i++)
      drawSprite(g, spring ? HOG_SPRITES.right[0] : HOG_SLEEP, 86 + i * 27, 238)
    if (spring)
      for (let i = 0; i < 7; i++) drawSprite(g, HOGLET, 77 + i * 21, 261)
    if (this.ending === 'true' && spring) {
      // Guests from the six regions gather around the waking family.
      drawSprite(g, FOX_SPRITES[0], 30, 183)
      drawSprite(g, LADYBUG_SPRITES[0], 66, 180)
      drawSprite(g, HOGLET, 98, 186)
      for (const [x, ramp] of [
        [137, RAMPS.cream],
        [179, RAMPS.gold],
        [224, RAMPS.cream],
      ] as const) {
        shadedOrb(g, x, 181, 9, ramp)
        shadedOrb(g, x + 7, 175, 5, ramp)
        g.fillStyle = RAMPS.ember[3]
        g.fillRect(x + 10, 176, 5, 2)
      }
      drawText(g, 'THE WHOLE HEDGEROW', W / 2, 155, {
        align: 'center',
        color: RAMPS.cream[4],
        outline: INK,
      })
    }
    if (!spring)
      for (let i = 0; i < 95; i++) {
        g.fillStyle = RAMPS.cream[4]
        g.fillRect(
          (i * 41 + this.endingTick * 0.4) % W,
          (i * 37 + this.endingTick * 0.6) % H,
          1,
          1,
        )
      }
    hudPanel(g, 8, 10, W - 16, 75, RAMPS.night)
    drawText(
      g,
      this.ending === 'true'
        ? 'ALL THE HEDGEROW'
        : this.ending === 'spring'
          ? 'BACK TO BLOSSOM'
          : 'THE LONG WAY HOME',
      W / 2,
      23,
      { scale: 2, align: 'center', color: RAMPS.gold[4] },
    )
    drawText(
      g,
      spring ? 'SPRING HAS COME' : 'SAFE UNDER THE LEAVES',
      W / 2,
      51,
      { align: 'center', color: RAMPS.cream[4] },
    )
    drawText(g, 'GOLDEN ACORNS ' + this.golden.length + '/6', W / 2, 66, {
      align: 'center',
      color: RAMPS.gold[4],
    })
    if (this.endingTick >= 120)
      drawText(g, 'A SPRING RETURN   B FINISH', W / 2, H - 22, {
        align: 'center',
        color: RAMPS.gold[4],
        outline: INK,
      })
  }

  private renderModes(g: CanvasRenderingContext2D) {
    bandedGradient(g, 0, 0, W, H, [RAMPS.night[0], RAMPS.leaf[1]], 12)
    hudPanel(g, 12, 20, W - 24, H - 40, RAMPS.earth)
    drawText(
      g,
      this.medalPage ? 'MEDAL BOARD' : 'THE LONG WAY HOME',
      W / 2,
      42,
      {
        align: 'center',
        color: RAMPS.gold[4],
        scale: 2,
      },
    )
    if (this.medalPage) {
      const title =
        this.medalRegion === 6
          ? 'OLD ORCHARD'
          : this.medalRegion === 7
            ? 'HIDDEN MEADOW'
            : (journeyCrossing(this.medalRegion * 5 + 1)?.region ?? 'REGION')
      drawText(g, title, W / 2, 74, {
        align: 'center',
        color: RAMPS.cream[4],
      })
      for (let i = 0; i < (this.medalRegion === 6 ? 1 : 5); i++) {
        const level =
          this.medalRegion === 7 ? 32 + i : this.medalRegion * 5 + i + 1
        const bits = this.medals[String(level)] ?? 0
        const y = 100 + i * 28
        drawText(g, 'CROSSING ' + (i + 1), 32, y, { color: RAMPS.cream[4] })
        drawText(
          g,
          [1, 2, 4].map((b) => (bits & b ? 'YES' : '---')).join('  '),
          W - 32,
          y,
          {
            align: 'right',
            color: RAMPS.gold[4],
          },
        )
      }
      drawText(g, 'PARADE / NO BUMPS / QUICK PAWS', W / 2, 252, {
        align: 'center',
        color: RAMPS.gold[4],
      })
      drawText(g, 'ARROWS REGION   B BACK', W / 2, 274, {
        align: 'center',
        color: RAMPS.cream[4],
      })
      return
    }
    this.modeItems.forEach((item, i) => {
      const y = 70 + i * 30
      hudPanel(
        g,
        24,
        y,
        W - 48,
        26,
        i === this.modeMenu ? RAMPS.leaf : RAMPS.night,
      )
      drawText(g, item, W / 2, y + 10, {
        align: 'center',
        color: RAMPS.cream[4],
      })
    })
    drawText(g, 'UP DOWN   A SELECT', W / 2, 266, {
      align: 'center',
      color: RAMPS.gold[4],
    })
  }

  private renderJourneyMenu(g: CanvasRenderingContext2D) {
    bandedGradient(g, 0, 0, W, H, [RAMPS.night[0], RAMPS.leaf[1]], 12)
    hudPanel(g, 12, 20, W - 24, H - 40, RAMPS.earth)
    if (this.offer) {
      drawText(g, 'WELCOME HOME', W / 2, 65, {
        scale: 2,
        align: 'center',
        color: RAMPS.gold[4],
      })
      drawText(g, 'REGION ' + Math.ceil(this.offer.level / 5), W / 2, 101, {
        align: 'center',
        color: RAMPS.cream[4],
      })
      if (this.cleared)
        drawText(g, 'UP SPRING RETURN', W / 2, 162, {
          align: 'center',
          color: RAMPS.gold[4],
        })
      drawText(g, 'A CONTINUE   B MODES', W / 2, 143, {
        align: 'center',
        color: RAMPS.gold[4],
      })
      return
    }
    drawText(g, 'BURROW PANTRY', W / 2, 34, {
      scale: 2,
      align: 'center',
      color: RAMPS.gold[4],
    })
    drawText(g, 'ACORNS ' + this.acorns, W / 2, 55, {
      align: 'center',
      color: RAMPS.cream[4],
    })
    for (let i = 0; i <= PANTRY.length; i++) {
      const item = PANTRY[i]
      const y = 75 + i * 30
      hudPanel(
        g,
        22,
        y,
        W - 44,
        26,
        i === this.pantryCursor ? RAMPS.leaf : RAMPS.night,
      )
      drawText(g, item ? item.name : 'NEXT REGION', 31, y + 7, {
        color: RAMPS.cream[4],
      })
      if (item)
        drawText(
          g,
          item.id !== 'spare' &&
            this.pantry[item.id] >= (item.id === 'time' ? 3 : 1)
            ? 'OWNED'
            : String(item.price),
          W - 30,
          y + 7,
          { align: 'right', color: RAMPS.gold[4] },
        )
    }
    drawText(g, this.pantryNote, W / 2, 270, {
      align: 'center',
      color: RAMPS.gold[3],
    })
    drawText(g, 'UP DOWN   A SELECT', W / 2, 285, {
      align: 'center',
      color: RAMPS.cream[4],
    })
  }

  private renderPigeons(g: CanvasRenderingContext2D) {
    const flock = this.pigeons
    if (!flock) return
    const flying = flock.ticks > PIGEON_TELL_TICKS
    const warning = flock.ticks > 0 && !flying
    const x = flockX(flock)
    const y = rowY(MEDIAN_ROW) + (flying ? 8 : 3)
    if (warning) {
      drawText(g, 'WAIT', x, y - 12, {
        align: 'center',
        color: RAMPS.gold[4],
        outline: INK,
      })
    }
    for (let i = -1; i <= 1; i++) {
      const px = Math.round(x + i * 9)
      const flap =
        (flying || warning) && Math.floor(this.tick / 4 + i) % 2 === 0
      const py = y + Math.abs(i) * 3 - (flap ? 3 : 0)
      const neck = px + flock.direction * 3
      shadedOrb(g, px, py, 4, RAMPS.steel, { outline: INK })
      g.fillStyle = RAMPS.water[3]
      g.fillRect(neck - 1, py - 4, 3, 4)
      g.fillStyle = RAMPS.gold[3]
      g.fillRect(neck + flock.direction * 2, py - 3, 2, 1)
      g.fillStyle = RAMPS.cream[3]
      g.fillRect(px - 2, py + (flap ? -3 : 0), 3, 2)
    }
  }

  private renderSpecial(g: CanvasRenderingContext2D) {
    const y = rowY(MEDIAN_ROW) + 10
    const s = this.special
    if (s) {
      for (const x of s.waiting) {
        if (s.kind === 'roundup' || s.kind === 'rescue') {
          const yy =
            s.kind === 'rescue'
              ? rowY([5, 3, 1][[50, 90, 150].indexOf(x)]!) + 10
              : y
          if (s.kind === 'rescue') bevel(g, x - 12, yy - 8, 24, 16, RAMPS.steel)
          drawSprite(g, HOGLET, x, yy)
          continue
        }
        const ramp =
          s.kind === 'ladybugs'
            ? RAMPS.ember
            : s.kind === 'signals'
              ? RAMPS.sky
              : RAMPS.gold
        glow(g, x, y, 10, ramp[4], 0.35)
        shadedOrb(g, x, y, 5, ramp, { outline: INK })
        g.fillStyle = s.kind === 'ladybugs' ? INK : RAMPS.leaf[4]
        g.fillRect(x - 2, y - 2, 2, 2)
        g.fillRect(x + 1, y + 1, 2, 2)
      }
      if (s.carried !== null) {
        shadedOrb(g, this.hx + 8, rowY(this.row) + 3, 4, RAMPS.ember, {
          outline: INK,
        })
      }
      if (s.kind === 'fruit' && s.delivered < 5 && s.sweep < 180) {
        const x = Math.min(W, ((180 - s.sweep) * W) / 180)
        glow(g, x, y, 15, RAMPS.gold[4], 0.45)
        bevel(g, x - 7, y - 6, 14, 12, RAMPS.steel, { depth: 2 })
        g.fillStyle = RAMPS.ember[4]
        g.fillRect(x - 4, y - 2, 8, 2)
      }
    }
    if (this.wormSnack) {
      for (let i = 0; i < 3; i++)
        shadedOrb(g, this.wormSnack.x - 4 + i * 4, y + (i % 2), 3, RAMPS.pink, {
          outline: INK,
        })
    }
    if (this.magpie) {
      const x = this.magpie.x
      shadedOrb(g, x, y - 8, 6, RAMPS.steel, { outline: INK })
      g.fillStyle = RAMPS.cream[4]
      g.fillRect(x - 3, y - 10, 6, 3)
      g.fillStyle = RAMPS.gold[3]
      g.fillRect(x + 5, y - 8, 4, 2)
    }
  }

  private renderGround(g: CanvasRenderingContext2D) {
    // Everything that never moves, painted once: dusk sky and hills, the hedge and its
    // burrows, the creek bed, the meadow verges, the kerbs and the asphalt.
    const market = journeyCrossing(this.routeLevel)?.region === 'MARKET DAY'
    const railway = this.routeLevel >= 11 && this.routeLevel <= 15
    const farm = this.routeLevel >= 16 && this.routeLevel <= 20
    const frozen = this.routeLevel >= 21 && this.routeLevel <= 25
    const gorge = this.routeLevel >= 26 && this.routeLevel <= 30
    const orchard = this.routeLevel === 31
    const meadow = this.level >= 32 && this.level <= 36
    // The painted creek and road plates belong to the home country, the market and the meadow.
    const paintedGround = !(railway || farm || frozen || gorge)
    const creekArt = paintedGround ? paintedPlate(PAINTED.creek) : null
    const roadArt = paintedGround ? paintedPlate(PAINTED.road) : null
    const look = `${creekArt ? 'c' : ''}${roadArt ? 'r' : ''}`
    cachedLayer(
      g,
      (frozen
        ? 'hedgehog-frozen'
        : gorge
          ? 'hedgehog-gorge'
          : orchard
            ? 'hedgehog-orchard'
            : meadow
              ? 'hedgehog-meadow'
              : railway
                ? 'hedgehog-railway'
                : farm
                  ? 'hedgehog-farm'
                  : market
                    ? 'hedgehog-crossing-market'
                    : 'hedgehog-crossing-ground') + look,
      W,
      H,
      (k) => {
        const rand = backdropRng(17)
        // Dusk sky over two ranges of hills, a moon between the HUD boxes.
        bandedGradient(
          k,
          0,
          0,
          W,
          TOP,
          frozen
            ? ['#233559', '#b2ccdc']
            : gorge
              ? ['#24263b', '#52627e']
              : orchard
                ? ['#51394c', '#d2b4a6']
                : meadow
                  ? ['#475c8b', '#c8d6a4']
                  : railway
                    ? ['#313a4c', '#a7b5c1']
                    : farm
                      ? ['#a86240', '#e7b978']
                      : SKY_BANDS,
          2,
        )
        glow(k, 150, 11, 16, RAMPS.cream[3], 0.35)
        shadedOrb(k, 150, 11, 5, RAMPS.cream, { outline: null })
        drawRidge(k, FAR_HILLS, {
          base: TOP,
          bottom: TOP,
          width: W,
          fill: mix(RAMPS.night[3], RAMPS.leaf[0], 0.5),
          rim: RAMPS.night[4],
        })
        drawRidge(k, NEAR_HILLS, {
          base: TOP + 1,
          bottom: TOP,
          width: W,
          step: 2,
          fill: RAMPS.leaf[0],
          rim: RAMPS.leaf[1],
        })
        // The hedge: two rows of shaded leafy bumps.
        const hedgeY = rowY(0)
        k.fillStyle = RAMPS.leaf[1]
        k.fillRect(0, hedgeY, W, TILE)
        for (const [row, top, ramp] of [
          [0, hedgeY + 1, RAMPS.leaf],
          [1, hedgeY + 12, RAMPS.leaf],
        ] as const) {
          for (let x = -4 - row * 4; x < W + 8; x += 9) {
            const bx = x + Math.floor(rand() * 3)
            const by = top + Math.floor(rand() * 3)
            const r = 6 - row
            k.fillStyle = INK
            k.beginPath()
            k.arc(bx, by, r + 1, 0, Math.PI * 2)
            k.fill()
            for (const [dx, dy, kk, step] of [
              [0, 0, 1, 1],
              [-1, -1, 0.75, 2],
              [-2, -2, 0.4, 3 - row],
            ] as const) {
              k.fillStyle = ramp[step]!
              k.beginPath()
              k.arc(bx + dx, by + dy, r * kk, 0, Math.PI * 2)
              k.fill()
            }
          }
        }
        for (let i = 0; i < 70; i++) {
          k.fillStyle = rand() < 0.5 ? RAMPS.leaf[4] : RAMPS.leaf[3]
          k.fillRect(
            Math.floor(rand() * W),
            hedgeY - 4 + Math.floor(rand() * 20),
            1,
            1,
          )
        }
        // Burrows: an earthen arch, lit on the upper left, round a dark hole.
        for (let i = 0; i < BURROWS; i++) {
          const bx = burrowX(i)
          const by = hedgeY + 12
          const arch = (dx: number, dy: number, r: number, depth: number) => {
            k.beginPath()
            k.arc(bx + dx, by + dy, r, Math.PI, 0)
            k.fill()
            k.fillRect(bx + dx - r, by + dy, r * 2, depth)
          }
          k.fillStyle = INK
          arch(0, 0, 11.5, 8)
          k.fillStyle = RAMPS.earth[1]
          arch(0, 0, 10.5, 8)
          k.fillStyle = RAMPS.earth[3]
          arch(-1, -1, 9.5, 2)
          k.fillStyle = RAMPS.earth[2]
          arch(0, 0, 9, 8)
          k.fillStyle = INK
          arch(0, 1, 7.5, 7)
          k.fillStyle = RAMPS.night[0]
          arch(0, 2, 6.5, 6)
          k.fillStyle = RAMPS.earth[1]
          k.fillRect(bx - 7, hedgeY + TILE - 2, 14, 2)
        }
        // The creek bed in HDMA bands, ripples, and the hedge's shadow on the water.
        bandedGradient(k, 0, rowY(1), W, TILE * 5, WATER_BANDS, 4)
        for (let i = 0; i < 46; i++) {
          k.fillStyle = rand() < 0.6 ? RAMPS.water[0] : RAMPS.water[2]
          k.fillRect(
            Math.floor(rand() * W),
            rowY(1) + 3 + Math.floor(rand() * (TILE * 5 - 6)),
            3 + Math.floor(rand() * 6),
            1,
          )
        }
        if (creekArt)
          drawPainted(k, PAINTED.creek, 0, rowY(1), W, TILE * 5, () => {}, {
            fit: 'cover',
          })
        k.fillStyle = rgba(INK, 0.45)
        k.fillRect(0, rowY(1), W, 2)
        k.fillStyle = rgba(INK, 0.2)
        k.fillRect(0, rowY(1) + 2, W, 2)
        // Meadow verges: the median between road and creek, and the start lawn.
        this.paintVerge(k, MEDIAN_ROW, rand)
        this.paintVerge(k, START_ROW, rand)
        // The road: asphalt lanes, shaded, speckled, with tyre-worn tracks.
        for (let row = 7; row <= 11; row++) {
          const y = rowY(row)
          bandedGradient(k, 0, y, W, TILE, ASPHALT_BANDS, 2)
          k.fillStyle = rgba(INK, 0.22)
          k.fillRect(0, y + 5, W, 2)
          k.fillRect(0, y + 14, W, 2)
          for (let i = 0; i < 40; i++) {
            k.fillStyle = rand() < 0.5 ? RAMPS.steel[1] : RAMPS.night[0]
            k.fillRect(
              Math.floor(rand() * W),
              y + Math.floor(rand() * TILE),
              1,
              1,
            )
          }
        }
        if (roadArt)
          drawPainted(k, PAINTED.road, 0, rowY(7), W, TILE * 5, () => {}, {
            fit: 'cover',
          })
        // Dashed lane markings, raised paint with a lit top edge.
        for (let row = 8; row <= 11; row++) {
          for (let x = 4; x < W; x += 24) {
            k.fillStyle = INK
            k.fillRect(x - 1, rowY(row) - 2, 14, 4)
            k.fillStyle = RAMPS.cream[4]
            k.fillRect(x, rowY(row) - 1, 12, 1)
            k.fillStyle = RAMPS.cream[1]
            k.fillRect(x, rowY(row), 12, 1)
          }
        }
        // Kerbstones along both edges of the road.
        for (const ky of [rowY(7) - 4, rowY(START_ROW)]) {
          for (let x = 0, i = 0; x < W; x += 12, i++) {
            bevel(k, x, ky, 11, 3, i % 2 ? RAMPS.cream : RAMPS.steel, {
              depth: 1,
            })
          }
        }
        if (market) {
          // Market bunting, fruit-stall awnings and the canal's cream stone banks.
          for (let x = 0; x < W; x += 28) {
            k.fillStyle = x % 56 === 0 ? RAMPS.pink[3] : RAMPS.gold[3]
            k.beginPath()
            k.moveTo(x + 2, rowY(6) + 2)
            k.lineTo(x + 24, rowY(6) + 2)
            k.lineTo(x + 13, rowY(6) + 11)
            k.closePath()
            k.fill()
            k.fillStyle = RAMPS.cream[3]
            k.fillRect(x + 12, rowY(6) + 3, 2, 3)
          }
          for (const x of [14, 92, 170, 248]) {
            k.fillStyle = RAMPS.earth[1]
            k.fillRect(x, rowY(START_ROW) + 3, 18, 11)
            k.fillStyle = RAMPS.pink[2]
            k.fillRect(x - 2, rowY(START_ROW) + 1, 22, 4)
            k.fillStyle = RAMPS.gold[3]
            k.fillRect(x + 3, rowY(START_ROW) + 9, 4, 4)
            k.fillStyle = RAMPS.leaf[4]
            k.fillRect(x + 10, rowY(START_ROW) + 9, 4, 4)
          }
          for (const bank of [rowY(1), rowY(6) - 2]) {
            k.fillStyle = RAMPS.cream[2]
            k.fillRect(0, bank, W, 2)
            k.fillStyle = RAMPS.cream[4]
            for (let x = 0; x < W; x += 20) k.fillRect(x, bank, 10, 1)
          }
        }
        // Rich soil under the start lawn, where the HUD sits.
        bandedGradient(
          k,
          0,
          rowY(START_ROW + 1),
          W,
          H - rowY(START_ROW + 1),
          [RAMPS.earth[1], RAMPS.earth[0], RAMPS.night[0]],
          2,
        )
      },
    )
  }

  /** A grass verge: banded turf, a sandy lip by the creek, tufts and little flowers. */
  private paintVerge(
    k: CanvasRenderingContext2D,
    row: number,
    rand: () => number,
  ) {
    const y = rowY(row)
    bandedGradient(
      k,
      0,
      y,
      W,
      TILE,
      [RAMPS.leaf[3], RAMPS.leaf[2], RAMPS.leaf[2], RAMPS.leaf[1]],
      2,
    )
    if (row === MEDIAN_ROW) {
      k.fillStyle = INK
      k.fillRect(0, y, W, 1)
      k.fillStyle = RAMPS.earth[3]
      k.fillRect(0, y + 1, W, 1)
      k.fillStyle = RAMPS.earth[2]
      k.fillRect(0, y + 2, W, 1)
    }
    for (let i = 0; i < 60; i++) {
      const x = Math.floor(rand() * W)
      const ty = y + 4 + Math.floor(rand() * (TILE - 7))
      k.fillStyle = RAMPS.leaf[1]
      k.fillRect(x, ty + 1, 1, 2)
      k.fillStyle = rand() < 0.3 ? RAMPS.leaf[4] : RAMPS.leaf[3]
      k.fillRect(x + 1, ty, 1, 2)
    }
    for (let i = 0; i < 14; i++) {
      const x = 8 + i * 20 + (row % 3) * 3
      const fy = y + 5 + ((i * 7) % 9)
      k.fillStyle = INK
      k.fillRect(x - 1, fy - 2, 3, 5)
      k.fillRect(x - 2, fy - 1, 5, 3)
      k.fillStyle = FLOWER_COLOURS[i % FLOWER_COLOURS.length]!
      k.fillRect(x, fy - 1, 1, 3)
      k.fillRect(x - 1, fy, 3, 1)
      k.fillStyle = RAMPS.gold[4]
      k.fillRect(x, fy, 1, 1)
    }
  }

  private renderCreek(g: CanvasRenderingContext2D) {
    // Light dancing on the water, drifting with each lane's current.
    for (const s of SHIMMER) {
      const lane = this.laneAt(s.row)
      const drift =
        (lane?.vx ?? 0) * 0.5 + (lane && lane.vx < 0 ? -s.speed : s.speed)
      const span = W + 40
      const x = ((((s.x + this.tick * drift) % span) + span) % span) - 20
      const flash = Math.sin(this.tick / 14 + s.phase)
      if (flash < -0.4) continue
      g.fillStyle = flash > 0.7 ? RAMPS.water[4] : RAMPS.water[3]
      g.fillRect(Math.round(x), rowY(s.row) + s.y, s.w, 1)
    }
    drawStars(g, SKY_STARS, this.tick, RAMPS.purple)
  }

  /** The heron's shadow on the creek: it glides in, settles on a column, and darkens. */
  private renderHeronShadow(g: CanvasRenderingContext2D) {
    const h = this.heron
    if (!h || h.phase === 'stab') return
    const top = rowY(1)
    const height = TILE * 5
    const x = Math.round(h.x)
    const settle = h.phase === 'sweep' ? h.t / HERON_SWEEP : 1
    g.fillStyle = rgba(INK, 0.1 + 0.18 * settle)
    g.fillRect(x - HERON_REACH, top, HERON_REACH * 2, height)
    // The bird itself, a glide-shaped shadow drifting up and down the column.
    const cy = top + height / 2 + Math.sin(this.tick / 12) * 18
    const span = h.phase === 'sweep' ? 18 : 12
    g.fillStyle = rgba(INK, 0.38)
    g.beginPath()
    g.ellipse(x, cy, span, 3, 0, 0, Math.PI * 2)
    g.fill()
    g.beginPath()
    g.ellipse(x, cy + 2, 4, 9, 0, 0, Math.PI * 2)
    g.fill()
    if (h.phase === 'hold' && Math.floor(this.tick / 6) % 2 === 0) {
      // The column is chosen: its edges flash.
      g.fillStyle = rgba(RAMPS.ember[3], 0.7)
      g.fillRect(x - HERON_REACH, top, 1, height)
      g.fillRect(x + HERON_REACH - 1, top, 1, height)
      drawText(g, '!', x, top + 2, {
        align: 'center',
        color: RAMPS.ember[4],
        outline: INK,
      })
    }
  }

  /** The stab: a long grey neck and a gold beak plunging into the chosen column. */
  private renderHeronBeak(g: CanvasRenderingContext2D) {
    const h = this.heron
    if (!h || h.phase !== 'stab') return
    const x = Math.round(h.x)
    const hit =
      isCreek(this.row) && Math.abs(this.hx - h.x) < HERON_REACH + HALF
    const targetY = rowY(hit ? this.row : 3) + TILE / 2
    const down = Math.min(1, (h.t + 1) / 4)
    const up = h.t > HERON_STAB - 6 ? (HERON_STAB - h.t) / 6 : 1
    const startY = rowY(0) - 6
    const tip = Math.round(startY + (targetY - startY) * down * up)
    const neckEnd = tip - 12
    if (neckEnd > startY) {
      g.fillStyle = INK
      g.fillRect(x - 3, startY, 6, neckEnd - startY)
      g.fillStyle = RAMPS.steel[3]
      g.fillRect(x - 2, startY, 4, neckEnd - startY)
      g.fillStyle = RAMPS.steel[4]
      g.fillRect(x - 2, startY, 1, neckEnd - startY)
    }
    shadedOrb(g, x, neckEnd, 4, RAMPS.steel)
    g.fillStyle = INK
    g.fillRect(x + 1, neckEnd - 1, 1, 1)
    g.fillStyle = INK
    g.beginPath()
    g.moveTo(x - 3, neckEnd + 2)
    g.lineTo(x + 3, neckEnd + 2)
    g.lineTo(x, tip + 1)
    g.closePath()
    g.fill()
    g.fillStyle = RAMPS.gold[3]
    g.beginPath()
    g.moveTo(x - 2, neckEnd + 2)
    g.lineTo(x + 2, neckEnd + 2)
    g.lineTo(x, tip)
    g.closePath()
    g.fill()
    g.save()
    g.strokeStyle = rgba(RAMPS.water[4], 0.8)
    g.lineWidth = 1
    g.beginPath()
    g.ellipse(x, targetY + 2, 6 + h.t * 0.6, 2 + h.t * 0.2, 0, 0, Math.PI * 2)
    g.stroke()
    g.restore()
  }

  private renderBurrows(g: CanvasRenderingContext2D) {
    const y = rowY(0) + 12
    for (let i = 0; i < BURROWS; i++) {
      const bx = burrowX(i)
      if (this.home[i]) {
        glow(g, bx, y + 2, 14, RAMPS.gold[3], 0.35)
        drawSprite(g, HOG_SLEEP, bx, y + 3)
        if (Math.floor(this.tick / 30) % 2 === 0) {
          drawText(g, 'z', bx + 8, y - 10, {
            color: '#e0e7ff',
            outline: INK,
          })
        }
      }
      if (this.routeLevel === 31 && !burrowOpen(i, this.tick)) {
        bevel(g, bx - 10, y - 6, 20, 15, RAMPS.leaf)
        drawText(g, 'X', bx, y - 3, { align: 'center', color: RAMPS.cream[4] })
      }
      if (this.fox?.burrow === i) {
        const frame = Math.floor(this.tick / 40) % 4 === 3 ? 1 : 0
        drawPainted(
          g,
          PAINTED.fox,
          bx - PAINTED_BOX / 2,
          y + 9 - PAINTED_BOX,
          PAINTED_BOX,
          PAINTED_BOX,
          () => drawSprite(g, FOX_SPRITES[frame], bx, y + 1),
          SPRITE,
        )
        drawText(g, 'Z', bx + 9, y - 12, {
          color: RAMPS.rust[3],
          outline: INK,
        })
      }
      if (this.ladybug?.burrow === i) {
        glow(
          g,
          bx,
          y + 2,
          13,
          RAMPS.pink[3],
          0.4 + 0.2 * Math.sin(this.tick / 8),
        )
        const frame = Math.floor(this.tick / 12) % 3 === 2 ? 1 : 0
        drawSprite(g, LADYBUG_SPRITES[frame], bx, y + 2)
      }
    }
  }

  /** Grass snakes on the median: a rippling body, and a tongue that flicks before the turn. */
  private renderSnakes(g: CanvasRenderingContext2D) {
    const cy = rowY(MEDIAN_ROW) + TILE / 2 + 1
    const segs = 9
    for (const snake of this.snakes) {
      const slither = snake.phase === 'slither'
      const points: Array<{ x: number; y: number; r: number }> = []
      for (let i = 0; i < segs; i++) {
        const u = i / (segs - 1)
        const wave = slither
          ? Math.sin(this.tick / 5 + i * 0.9) * 2.2 * (0.4 + u * 0.6)
          : Math.sin(i * 0.9) * 2
        points.push({
          x: snake.x + snake.dir * (-SNAKE_LEN / 2 + u * SNAKE_LEN),
          y: cy + wave,
          r: 2 + u * 1.6,
        })
      }
      dropShadow(g, snake.x, cy + 5, SNAKE_LEN / 2, 2, 0.35)
      for (const p of points) {
        g.fillStyle = INK
        g.beginPath()
        g.arc(Math.round(p.x), Math.round(p.y), p.r + 1, 0, Math.PI * 2)
        g.fill()
      }
      points.forEach((p, i) => {
        g.fillStyle =
          i === segs - 1
            ? RAMPS.gold[3]
            : i % 3 === 1
              ? RAMPS.gold[2]
              : RAMPS.leaf[4]
        g.beginPath()
        g.arc(Math.round(p.x), Math.round(p.y), p.r, 0, Math.PI * 2)
        g.fill()
        g.fillStyle = rgba(RAMPS.cream[4], 0.5)
        g.fillRect(Math.round(p.x) - 1, Math.round(p.y) - p.r + 1, 2, 1)
      })
      const head = points[segs - 1]!
      g.fillStyle = INK
      g.fillRect(
        Math.round(head.x + snake.dir * 1),
        Math.round(head.y) - 2,
        2,
        2,
      )
      g.fillStyle = '#ffffff'
      g.fillRect(
        Math.round(head.x + snake.dir * 1),
        Math.round(head.y) - 2,
        1,
        1,
      )
      if (snake.phase === 'flick' && Math.floor(this.tick / 4) % 2 === 0) {
        // The tell: a forked tongue, flicking.
        const tx = head.x + snake.dir * (head.r + 1)
        g.fillStyle = RAMPS.ember[3]
        g.fillRect(
          Math.round(snake.dir > 0 ? tx : tx - 5),
          Math.round(head.y),
          5,
          1,
        )
        g.fillRect(
          Math.round(snake.dir > 0 ? tx + 4 : tx - 5),
          Math.round(head.y) - 1,
          1,
          3,
        )
      }
    }
  }

  /** Hoglets waiting on the median, the lost one riding its platform, and the line behind the leader. */
  private renderHoglets(g: CanvasRenderingContext2D, paradeOnly = false) {
    const hop = (phase: number) => Math.max(0, Math.sin(this.tick / 6 + phase))
    const medianY = rowY(MEDIAN_ROW) + TILE / 2
    if (!paradeOnly)
      this.waiting.forEach((x, i) => {
        dropShadow(g, x + 1, medianY + 5, 4, 1.5, 0.4)
        drawSprite(g, HOGLET, x, medianY - hop(i * 2) * 2)
      })
    const lostX = this.lostX()
    if (!paradeOnly && this.lost && lostX !== null) {
      const y = rowY(this.lost.row) + TILE / 2
      drawSprite(g, HOGLET, lostX, y - 2 - hop(1) * 2)
      if (Math.floor(this.tick / 20) % 2 === 0) {
        drawText(g, '?', lostX + 6, y - 14, {
          color: RAMPS.gold[3],
          outline: INK,
        })
      }
    }
    for (const h of this.parade) {
      const f = h.hop ? h.hop.t / h.hop.ticks : 0
      const row = h.hop
        ? h.hop.fromRow + (h.hop.toRow - h.hop.fromRow) * f
        : h.row
      const lift = h.hop ? Math.sin(f * Math.PI) * 3 : 0
      const y = rowY(row) + TILE / 2
      dropShadow(g, h.x + 1, y + 5, 4, 1.5, 0.4)
      paintedTurned(
        g,
        PAINTED.hoglet,
        h.x,
        y - lift,
        PAINTED_BOX * 0.7,
        0,
        () => drawSprite(g, HOGLET, h.x, y - lift),
      )
    }
  }

  private renderMishap(g: CanvasRenderingContext2D) {
    const y = rowY(this.row) + TILE / 2
    const t = DEATH_TICKS - this.dead
    if (this.deathKind === 'bonk') {
      // Dizzy stars circle the spot.
      for (let i = 0; i < 3; i++) {
        const a = this.tick / 6 + (i * Math.PI * 2) / 3
        drawSprite(
          g,
          DIZZY_STAR,
          this.hx + Math.cos(a) * 9,
          y - 5 + Math.sin(a) * 3,
        )
      }
      return
    }
    // Splash rings spreading where the hedgehog went in.
    g.save()
    g.lineWidth = 1
    for (const lag of [0, 10]) {
      const r = Math.max(0, t - lag) * 0.35
      if (r <= 0) continue
      g.strokeStyle = rgba(RAMPS.water[4], Math.max(0, 0.8 - r / 20))
      g.beginPath()
      g.ellipse(Math.round(this.hx), y, r + 2, (r + 2) * 0.5, 0, 0, Math.PI * 2)
      g.stroke()
    }
    g.restore()
  }

  private renderHedgehog(g: CanvasRenderingContext2D) {
    const hop = this.hop
    const f = hop ? hop.t / hop.ticks : 0
    const lift = hop ? Math.sin(f * Math.PI) * 4 : 0
    const row = hop ? hop.fromRow + (hop.toRow - hop.fromRow) * f : this.row
    const x = this.hx
    const ground = rowY(row) + TILE / 2
    dropShadow(g, x + 1, ground + 6, 6 - lift * 0.4, 2, 0.45 - lift * 0.04)
    const frames = HOG_SPRITES[this.facing]
    paintedTurned(
      g,
      PAINTED.hedgehog,
      x,
      ground - lift,
      PAINTED_BOX * (hop ? 1.06 : 1),
      FACING_TURN[this.facing] ?? 0,
      () => drawSprite(g, hop ? frames[1] : frames[0], x, ground - lift),
    )
    if (this.parade.length > 0) {
      drawText(
        g,
        `x${paradeMultiplier(this.parade.length)}`,
        x,
        ground - lift - 17,
        {
          align: 'center',
          color: RAMPS.gold[3],
          outline: INK,
        },
      )
    }
  }

  private renderHud(g: CanvasRenderingContext2D) {
    // Score on the left, high score and level on the right; the moon shows between.
    hudPanel(g, 3, 3, 84, 22, RAMPS.leaf)
    drawText(g, String(this.score).padStart(6, '0'), 9, 7, {
      scale: 2,
      color: RAMPS.leaf[4],
      shadow: INK,
    })
    hudPanel(g, W - 79, 3, 76, 22)
    drawText(g, `HI ${Math.max(this.hiScore, this.score)}`, W - 8, 6, {
      align: 'right',
      color: RAMPS.pink[3],
      outline: INK,
    })
    drawText(g, `LEVEL ${this.level}`, W - 8, 15, {
      align: 'right',
      color: RAMPS.gold[3],
      outline: INK,
    })
    if (this.special) {
      const s = this.special
      const label =
        s.kind === 'rescue'
          ? 'RESCUE'
          : s.kind === 'lantern'
            ? 'LANTERN'
            : s.kind === 'ladybugs'
              ? 'LADYBUGS'
              : s.kind === 'signals'
                ? 'SIGNALS'
                : s.kind === 'roundup'
                  ? 'HOGLETS'
                  : 'FRUIT'
      drawText(
        g,
        `${label} ${s.delivered}/${s.kind === 'roundup' || s.kind === 'rescue' ? 3 : s.kind === 'lantern' ? 1 : 5}`,
        W / 2,
        5,
        {
          align: 'center',
          color: RAMPS.gold[4],
          outline: INK,
        },
      )
      drawText(
        g,
        s.carried !== null
          ? 'CARRY HOME'
          : s.kind === 'fruit' && s.delivered < 5
            ? `SWEEP ${Math.ceil(s.sweep / 60)}S`
            : 'MEDIAN',
        W / 2,
        14,
        {
          align: 'center',
          color: RAMPS.cream[4],
          outline: INK,
        },
      )
    }
    // Spare hedgehogs waiting on the lawn.
    const base = rowY(START_ROW + 1)
    hudPanel(g, 3, base + 4, 102, 24, RAMPS.earth)
    for (let i = 0; i < Math.min(this.lives - 1, 6); i++) {
      drawSprite(g, HOG_SPRITES.right[0], 13 + i * 16, base + 16)
    }
    // The time bar, a gauge that runs green to gold to red as the hedgehog dawdles.
    const frac = Math.max(0, this.time / TIME_TICKS)
    hudPanel(g, 110, base + 4, W - 113, 24, RAMPS.leaf)
    drawText(g, 'TIME', 117, base + 12, {
      color: RAMPS.leaf[4],
      outline: INK,
    })
    const gx = 146
    const gw = W - 10 - gx - 40
    const ramp =
      frac > 0.33 ? RAMPS.leaf : frac > 0.15 ? RAMPS.gold : RAMPS.ember
    if (frac <= 0.15) {
      glow(
        g,
        gx + gw * frac,
        base + 16,
        12,
        RAMPS.ember[3],
        0.3 + 0.3 * Math.sin(this.tick / 4),
      )
    }
    gauge(g, gx, base + 12, gw, 8, frac, ramp)
    g.fillStyle = rgba(INK, 0.5)
    for (let i = 1; i < 6; i++) {
      g.fillRect(gx + Math.round((gw * i) / 6), base + 12, 1, 8)
    }
    // Bristle Dash: B, and a gauge that fills over the cooldown.
    const dashReady = this.dashCool <= 0 || this.dashReserve
    const dx = gx + gw + 7
    drawText(g, this.dashReserve ? 'B+' : 'B', dx, base + 12, {
      color: dashReady ? RAMPS.gold[3] : RAMPS.steel[3],
      outline: INK,
    })
    if (dashReady) glow(g, dx + 20, base + 16, 14, RAMPS.gold[3], 0.25)
    gauge(
      g,
      dx + 9,
      base + 12,
      22,
      8,
      1 - this.dashCool / DASH_COOLDOWN,
      RAMPS.gold,
    )
    if (this.banner) {
      const bannerY = rowY(this.pigeons?.ticks ? MEDIAN_ROW - 2 : MEDIAN_ROW)
      drawText(g, this.banner.text, W / 2, bannerY + 3, {
        scale: 2,
        align: 'center',
        color: '#ffffff',
        outline: INK,
        shadow: RAMPS.purple[1],
      })
      if (this.banner.sub) {
        drawText(g, this.banner.sub, W / 2, bannerY + 22, {
          align: 'center',
          color: RAMPS.gold[3],
          outline: INK,
        })
      }
    }
  }
}

const hedgehogCrossing: ArcadeGameModule = {
  create: (options) => new HedgehogCrossing(options),
}

export const create = hedgehogCrossing.create
export default hedgehogCrossing
