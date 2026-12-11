// /utils/arcade/games/repairRampage.ts
//
// Repair Rampage -- the Kind Robots Arcade's Rampage riff, turned around
// (conductor kr-arcade/t-009 game factory). A storm has wrecked the city's
// towers. Bolt, a giant friendly robot, climbs their faces and fixes them
// window by window, rescues kittens stranded on the ledges, and shoos the news
// drones whose flashbulbs dazzle it right off the wall.
//
// Each city has taller, more broken towers and busier drones, and a tower
// with broken windows slowly loses its footing: it wobbles when it's close and
// falls if you dawdle. Walk with left/right, press Up at a tower to grab on,
// climb with the arrows, A fixes the window you're on (or shoos a drone right
// beside you). Dazzles and long falls cost charge; run out and it's game over.

import { levelCurve, mulberry32 } from '../curve'
import { repairRegionMusic } from '../repairRampage/music'
import { REPAIR_TOOL_LABELS, toolboxTool } from '../repairRampage/powerups'
import type { RepairTool } from '../repairRampage/powerups'
import type { MusicLoop } from '../sound'
import {
  TOWN_HALL,
  TOWN_MEDALS,
  townMedals,
  readRepairSave,
  newStormBoss,
  nextBossPhase,
  BOSS_LABELS,
  BOSS_NAMES,
  bossForTown,
  type Upgrade,
  type RepairSave,
  type BossState,
  type BossName,
} from '../repairRampage/tour'
import {
  sceneFor,
  columnsFor,
  dayPhase,
  type BuildingKind,
} from '../repairRampage/regions'
import { REPAIR_TOWNS, repairTownForCity } from '../repairRampage/towns'
import { repairHazardForCity } from '../repairRampage/hazards'
import type { RepairHazard } from '../repairRampage/hazards'
import { rooftopForTower } from '../repairRampage/rooftops'
import type { RooftopKind } from '../repairRampage/rooftops'
import {
  WINDOW_SURPRISE_REWARDS,
  windowSurprise,
} from '../repairRampage/windowSurprises'
import type { WindowSurprise } from '../repairRampage/windowSurprises'
import { drawText } from '../font'
import {
  INK,
  RAMPS,
  Sparkles,
  backdropRng,
  bandedGradient,
  bevel,
  cachedLayer,
  drawCloud,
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
import type { PixelSprite, Ramp } from '../snes'
import { drawPainted, paintedPlate } from '../paintedArt'
import { drawPaintedSprite } from '../paintedFit'
import {
  PAINTED_BOLT,
  PAINTED_DRONE,
  PAINTED_KITTEN,
  PAINTED_SKIES,
  PAINTED_WINDOWS,
} from '../repairRampage/painted'
import type {
  ArcadeGameInstance,
  ArcadeGameModule,
  ArcadeGameOptions,
  InputFrame,
} from '../types'
import { emptyInput } from '../types'

const W = 320
const H = 240
const GROUND = 222
const CELL = 16
const TOWER_COLS = 3
const TOWER_W = TOWER_COLS * CELL + 8
const WALK_SPEED = 1.5
const CLIMB_TICKS = 8
const FIX_COOLDOWN = 8
const MAX_CHARGE = 100
const DAZZLE_COST = 15
const FALL_COST = 10
const COLLAPSE_COST = 20
const WOBBLE_AT = 60 * 10
const FIX_STEADY = 30
const HOLD_GRACE = 60 * 10
/** A fallen tower costs the charge Bolt spends shoring up the rubble. */
const TOWER_DOWN_COST = 25
/** Bolt's charge runs down a point at a time while it works. */
const DRAIN_TICKS = 120
const CLEAR_TICKS = 150

const FIX_POINTS = 100
const ROW_BONUS = 300
const COLUMN_BONUS = 400
const TOWER_BONUS = 1000
const CHAIN_WINDOW = 180
const SHOO_POINTS = 150
const KITTEN_POINTS = 500

export const RAMPAGE_CURVES = {
  towers: { start: 2, step: 0.5, limit: 4 },
  rows: { start: 6, step: 1, limit: 11 },
  broken: { start: 0.45, step: 0.08, limit: 0.9 },
  /** Seconds a tower holds for each broken window (plus a grace period). */
  holdPerWindow: { start: 2.6, step: -0.15, limit: 1.1 },
  droneEvery: { start: 360, step: -40, limit: 90 },
  droneSpeed: { start: 0.8, step: 0.15, limit: 2.2 },
  maxDrones: { start: 2, step: 0.5, limit: 5 },
} as const

type Tower = {
  x: number
  rows: number
  cols: number
  width: number
  kind: BuildingKind
  rise?: number
  rebuild: number
  /** windows[row * TOWER_COLS + col]: true when fixed. Row 0 is the bottom. */
  windows: boolean[]
  surprises: WindowSurprise[]
  stability: number
  maxStability: number
  standing: boolean
  dust: number
  rooftop: RooftopKind
  powered: boolean
}
type Drone = {
  x: number
  y: number
  dir: 1 | -1
  speed: number
  warn: number
  flashed: boolean
  leaving: boolean
}
type Kitten = { tower: number; index: number; ticks: number }
type WindowActor = { tower: number; index: number; ticks: number }
type BeeSwarm = WindowActor & { x: number; y: number; sting: number }
type Balloon = WindowActor & { x: number; y: number }
type Rascal = WindowActor & { x: number; y: number }
type Particle = {
  x: number
  y: number
  vx: number
  vy: number
  life: number
  color: string
}
type Floater = { x: number; y: number; text: string; life: number }

function windowY(row: number, tower?: Tower): number {
  return GROUND - (row + 1) * CELL - 4 - (tower?.rise ?? 0)
}

// --- 16-bit art (utils/arcade/snes.ts) -------------------------------------------

/** A sprite sheet painted with rectangles, boxes and lines of palette letters. */
class PixelGrid {
  private cells: string[][]

  constructor(
    private w: number,
    private h: number,
    /** Added to every x, so art can be drawn in body-centred coordinates. */
    private ox = 0,
  ) {
    this.cells = Array.from({ length: h }, () => new Array<string>(w).fill('.'))
  }

  put(x: number, y: number, c: string) {
    const cx = x + this.ox
    if (cx < 0 || cx >= this.w || y < 0 || y >= this.h) return
    this.cells[y]![cx] = c
  }

  fill(x: number, y: number, w: number, h: number, c: string) {
    for (let j = 0; j < h; j++)
      for (let i = 0; i < w; i++) this.put(x + i, y + j, c)
  }

  /** A lit block: `set` is [highlight, lit edge, face, shade edge, deep shade]. */
  box(x: number, y: number, w: number, h: number, set = 'hHTtd') {
    this.fill(x, y, w, h, set[2]!)
    this.fill(x + w - 1, y, 1, h, set[3]!)
    this.fill(x, y + h - 1, w, 1, set[4]!)
    this.fill(x, y, 1, h - 1, set[1]!)
    this.fill(x, y, w - 1, 1, set[0]!)
  }

  line(x0: number, y0: number, x1: number, y1: number, c: string) {
    const steps = Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0), 1)
    for (let i = 0; i <= steps; i++) {
      this.put(
        Math.round(x0 + ((x1 - x0) * i) / steps),
        Math.round(y0 + ((y1 - y0) * i) / steps),
        c,
      )
    }
  }

  rows(): string[] {
    return this.cells.map((r) => r.join(''))
  }
}

const SKY_STOPS = [
  RAMPS.night[1],
  RAMPS.night[2],
  RAMPS.purple[0],
  RAMPS.purple[1],
  '#7a2a8a',
  RAMPS.pink[1],
  RAMPS.pink[2],
  RAMPS.rust[3],
  RAMPS.gold[3],
]
const RAINBOW = [
  '#ef4444',
  '#f97316',
  '#facc15',
  '#4ade80',
  '#38bdf8',
  '#a78bfa',
]
const SUN = { x: W / 2, y: 122, r: 26 }
const DUSK_CLOUD: Ramp = ['#1f1a52', '#4c2a80', '#6a3a92', '#a8549c', '#e07aa6']
const STARS = starField(83, 46, W, 92)
const CLOUDS = (() => {
  const rand = backdropRng(61)
  return Array.from({ length: 4 }, (_, i) => ({
    x: i * 96 + rand() * 40,
    y: 64 + rand() * 46,
    size: 6 + rand() * 5,
    speed: 0.04 + rand() * 0.05,
  }))
})()

type Building = { x: number; w: number; h: number; seed: number }
function skyline(
  seed: number,
  minW: number,
  maxW: number,
  minH: number,
  maxH: number,
): Building[] {
  const rand = backdropRng(seed)
  const out: Building[] = []
  for (let x = -6; x < W;) {
    const w = Math.round(minW + rand() * (maxW - minW))
    out.push({
      x,
      w,
      h: Math.round(minH + rand() * (maxH - minH)),
      seed: Math.floor(rand() * 1e6),
    })
    x += w + Math.floor(rand() * 3)
  }
  return out
}
const FAR_SKYLINE = skyline(17, 12, 26, 44, 96)
const NEAR_SKYLINE = skyline(29, 18, 34, 22, 62)
/** Aviation lights on the far skyline's tallest roofs. */
const BEACONS = [...FAR_SKYLINE]
  .sort((a, b) => b.h - a.h)
  .slice(0, 4)
  .map((b, i) => ({
    x: b.x + Math.floor(b.w / 2),
    y: GROUND - b.h - 4,
    phase: i * 17,
  }))

/** The towers' masonry: cool steel, dusk violet and terracotta. */
const TOWER_RAMPS: readonly Ramp[] = [
  RAMPS.steel,
  ['#1a1440', '#2f2866', '#4f4594', '#8a7cc8', '#d4ccff'],
  ['#2a1418', '#52262a', '#83403c', '#b8705e', '#f0b89a'],
]

/** Window glass, 12x12 to fit the frame: lit and mended, or dark and cracked. */
const GLASS = CELL - 4
const LIT_PALETTE = {
  Y: mix(RAMPS.gold[3], RAMPS.gold[4], 0.5),
  y: RAMPS.gold[3],
  o: RAMPS.gold[2],
  d: RAMPS.rust[3],
  m: RAMPS.earth[1],
  W: '#ffffff',
  P: RAMPS.pink[2],
  p: RAMPS.pink[1],
  Q: RAMPS.pink[3],
  L: RAMPS.leaf[2],
  l: RAMPS.leaf[1],
  r: RAMPS.rust[1],
}
function litGlassRows(variant: 0 | 1 | 2): string[] {
  const gr = new PixelGrid(GLASS, GLASS)
  for (let y = 0; y < GLASS; y++) {
    gr.fill(0, y, GLASS, 1, y < 3 ? 'Y' : y < 6 ? 'y' : y < 9 ? 'o' : 'd')
  }
  if (variant === 1) {
    // Pink curtains, tied back.
    for (const x of [0, GLASS - 1]) {
      gr.fill(x, 0, 1, GLASS, 'P')
      for (let y = 1; y < GLASS; y += 2) gr.put(x, y, 'p')
      gr.put(x, 0, 'Q')
      gr.put(x ? x - 1 : 1, 6, 'P')
    }
  }
  if (variant === 2) {
    // A pot plant on the sill.
    gr.fill(1, 9, 3, 3, 'r')
    gr.fill(1, 6, 3, 3, 'L')
    gr.put(0, 7, 'L')
    gr.put(4, 6, 'l')
    gr.put(2, 5, 'L')
  }
  gr.fill(5, 0, 2, GLASS, 'm')
  gr.fill(0, 5, GLASS, 1, 'm')
  for (const px of [1, 8]) {
    gr.put(px, 1, 'W')
    gr.put(px + 1, 2, 'W')
    gr.put(px + 1, 1, 'W')
  }
  return gr.rows()
}
const LIT_GLASS = ([0, 1, 2] as const).map((v) =>
  pixelSprite(litGlassRows(v), LIT_PALETTE, { outline: null }),
)

const BROKEN_PALETTE = {
  N: RAMPS.night[2],
  n: RAMPS.night[1],
  r: RAMPS.night[3],
  c: RAMPS.steel[2],
  C: RAMPS.steel[4],
  h: '#05040f',
  m: RAMPS.earth[0],
}
function brokenGlassRows(
  ix: number,
  iy: number,
  ends: readonly (readonly [number, number])[],
): string[] {
  const gr = new PixelGrid(GLASS, GLASS)
  for (let y = 0; y < GLASS; y++) {
    for (let x = 0; x < GLASS; x++) {
      const streak = (x + y) % 11
      gr.put(x, y, streak === 8 || streak === 9 ? 'r' : y < 5 ? 'N' : 'n')
    }
  }
  gr.fill(5, 0, 2, GLASS, 'm')
  gr.fill(0, 5, GLASS, 1, 'm')
  for (const [ex, ey] of ends) gr.line(ix, iy, ex, ey, 'c')
  gr.fill(ix - 1, iy - 1, 3, 3, 'h')
  gr.put(ix + 1, iy + 1, 'h')
  for (const [sx, sy] of [
    [ix - 2, iy],
    [ix + 2, iy - 1],
    [ix, iy + 2],
    [ix + 1, iy - 2],
  ] as const)
    gr.put(sx, sy, 'C')
  return gr.rows()
}
const BROKEN_GLASS = [
  brokenGlassRows(3, 3, [
    [0, 9],
    [11, 1],
    [9, 11],
    [0, 0],
  ]),
  brokenGlassRows(8, 7, [
    [0, 4],
    [11, 11],
    [5, 0],
    [2, 11],
    [11, 2],
  ]),
  brokenGlassRows(6, 4, [
    [0, 2],
    [11, 6],
    [3, 11],
    [10, 11],
  ]),
].map((rows) => pixelSprite(rows, BROKEN_PALETTE, { outline: null }))

// Bolt: a 3/4 front view facing right (flipped to face left), a back view for climbing
// the facade, and wrench swings. Drawn in body-centred columns, 41 wide.
const BOLT_PALETTE = {
  h: RAMPS.teal[4],
  H: RAMPS.teal[3],
  T: RAMPS.teal[2],
  t: RAMPS.teal[1],
  d: RAMPS.teal[0],
  j: RAMPS.steel[4],
  S: RAMPS.steel[3],
  s: RAMPS.steel[2],
  z: RAMPS.steel[1],
  v: RAMPS.night[0],
  n: RAMPS.night[4],
  Y: RAMPS.gold[3],
  W: '#ffffff',
  P: RAMPS.pink[2],
  Q: RAMPS.pink[4],
  p: RAMPS.pink[1],
  L: RAMPS.leaf[3],
  l: RAMPS.leaf[1],
}
const STEEL_SET = 'jSssz'
type BoltPose = {
  view: 'front' | 'back'
  /** Hand height for each arm: 'down' at the side, or the arm's top row when raised. */
  left: 'down' | number
  right: 'down' | number | 'wind' | 'strike'
  /** Which leg is lifted mid-stride, if any. */
  lift: 'none' | 'left' | 'right'
}
function boltRows(pose: BoltPose): string[] {
  const gr = new PixelGrid(41, 36, 5)
  const arm = (x: number, hand: number, top: 'down' | number) => {
    if (top === 'down') {
      gr.box(x, 13, 3, 9)
      gr.box(hand, 22, 4, 3, STEEL_SET)
    } else {
      gr.box(x, top + 3, 3, 11 - top)
      gr.box(hand, top, 4, 3, STEEL_SET)
    }
  }
  const leg = (x: number, lifted: boolean) => {
    const drop = lifted ? 2 : 0
    gr.box(x, 24, 4, 8 - drop)
    gr.box(x - (x < 15 ? 1 : 0), 32 - drop, 5, 4, STEEL_SET)
  }
  arm(6, 5, pose.left)
  if (pose.right === 'wind') {
    gr.box(22, 6, 3, 9)
    gr.box(22, 3, 4, 3, STEEL_SET)
    gr.line(25, 3, 28, 0, 'S')
    gr.line(26, 3, 29, 0, 'z')
    gr.fill(28, 0, 3, 1, 'j')
    gr.put(30, 1, 'S')
  } else if (pose.right === 'strike') {
    gr.box(22, 13, 6, 3)
    gr.box(27, 12, 3, 5, STEEL_SET)
    gr.fill(30, 13, 3, 1, 'j')
    gr.fill(30, 14, 3, 1, 'z')
    gr.box(32, 10, 3, 3, STEEL_SET)
    gr.box(32, 15, 3, 3, STEEL_SET)
  } else {
    arm(22, 22, pose.right)
  }
  leg(10, pose.lift === 'left')
  leg(17, pose.lift === 'right')
  // Shoulder pads, torso and belt.
  gr.box(6, 12, 4, 3)
  gr.box(21, 12, 4, 3)
  gr.box(9, 12, 13, 12)
  gr.fill(9, 22, 13, 1, 'S')
  gr.fill(10, 23, 11, 1, 'z')
  // Head and antenna.
  gr.fill(15, 0, 2, 1, 'Y')
  gr.put(15, 0, 'W')
  gr.put(15, 1, 'S')
  gr.box(10, 2, 11, 9)
  gr.fill(13, 11, 5, 1, 'z')
  if (pose.view === 'front') {
    gr.put(15, 22, 'Y')
    // The chest heart.
    gr.fill(13, 15, 2, 1, 'P')
    gr.fill(16, 15, 2, 1, 'P')
    gr.fill(13, 16, 5, 1, 'P')
    gr.fill(14, 17, 3, 1, 'P')
    gr.put(15, 18, 'p')
    gr.put(13, 15, 'Q')
    // Visor with a sheen, and the glowing eye looking ahead.
    gr.fill(9, 5, 1, 3, 'S')
    gr.fill(21, 5, 1, 3, 's')
    gr.fill(11, 4, 9, 4, 'v')
    gr.fill(12, 4, 2, 1, 'n')
    gr.put(12, 5, 'n')
    gr.fill(16, 5, 2, 2, 'Y')
    gr.put(16, 5, 'W')
    for (const x of [13, 15, 17]) gr.put(x, 9, 'd')
  } else {
    // The back: cooling vents, and the battery pack with its charge lights.
    for (const y of [4, 6, 8]) gr.fill(12, y, 7, 1, 'd')
    gr.box(11, 13, 9, 8, STEEL_SET)
    gr.fill(12, 14, 7, 1, 'z')
    for (const x of [13, 15, 17]) gr.put(x, 16, 'L')
    for (const x of [13, 15, 17]) gr.put(x, 18, 'l')
  }
  return gr.rows()
}
const CREW_NAMES = ['BOLT', 'RIVET', 'GIZMO'] as const
const CREW_COLORS = [RAMPS.teal[4], RAMPS.pink[4], RAMPS.gold[4]] as const
function crewSprite(pose: BoltPose, kind: number) {
  const rows = boltRows(pose)
  if (kind === 0) return pixelSprite(rows, BOLT_PALETTE)
  const ramp = kind === 1 ? RAMPS.pink : RAMPS.gold
  const palette = {
    ...BOLT_PALETTE,
    h: ramp[4],
    H: ramp[3],
    T: ramp[2],
    t: ramp[1],
    d: ramp[0],
  }
  const width = kind === 1 ? 33 : 47
  const height = kind === 1 ? 29 : 36
  const scaled = Array.from({ length: height }, (_, y) => {
    const row = rows[Math.floor((y * rows.length) / height)]!
    return Array.from(
      { length: width },
      (_, x) => row[Math.floor((x * row.length) / width)]!,
    ).join('')
  })
  return pixelSprite(scaled, palette)
}
function crewSprites(kind: number) {
  const boltSprite = (pose: BoltPose) => crewSprite(pose, kind)
  return {
    stand: boltSprite({
      view: 'front',
      left: 'down',
      right: 'down',
      lift: 'none',
    }),
    walk: [
      boltSprite({ view: 'front', left: 'down', right: 'down', lift: 'left' }),
      boltSprite({ view: 'front', left: 'down', right: 'down', lift: 'right' }),
    ],
    climb: [
      boltSprite({ view: 'back', left: 0, right: 4, lift: 'right' }),
      boltSprite({ view: 'back', left: 4, right: 0, lift: 'left' }),
    ],
    fall: [
      boltSprite({ view: 'front', left: 1, right: 4, lift: 'left' }),
      boltSprite({ view: 'front', left: 4, right: 1, lift: 'right' }),
    ],
    wind: boltSprite({
      view: 'front',
      left: 'down',
      right: 'wind',
      lift: 'none',
    }),
    strike: boltSprite({
      view: 'front',
      left: 'down',
      right: 'strike',
      lift: 'left',
    }),
  } as const
}
const CREW_SPRITES = CREW_NAMES.map((_, i) => crewSprites(i))

const KITTEN_PALETTE = {
  O: RAMPS.rust[3],
  o: RAMPS.rust[2],
  r: RAMPS.rust[1],
  w: RAMPS.cream[3],
  k: INK,
  p: RAMPS.pink[3],
}
const KITTEN_TOP = ['.o....o...', '.op..po...', '.OOOOOOo..']
const KITTEN_SPRITES = [
  pixelSprite(
    [
      ...KITTEN_TOP,
      'OOkOOkOOo.',
      'OOOwpwOOo.',
      '.oOOOOOo..',
      '.oOwwwOo.r',
      '.oOwwwOoor',
      '..ooooooo.',
    ],
    KITTEN_PALETTE,
  ),
  pixelSprite(
    [
      ...KITTEN_TOP,
      'OkkOkkOOo.',
      'OOOwpwOOo.',
      '.oOOOOOo..',
      '.oOwwwOo..',
      '.oOwwwOoo.',
      '..oooooorr',
    ],
    KITTEN_PALETTE,
  ),
] as const

const DRONE_PALETTE = {
  j: RAMPS.steel[4],
  h: RAMPS.steel[4],
  S: RAMPS.steel[3],
  s: RAMPS.steel[2],
  z: RAMPS.steel[1],
  d: RAMPS.steel[0],
  R: RAMPS.ember[2],
  k: INK,
  G: RAMPS.teal[3],
  W: '#ffffff',
  Y: RAMPS.gold[3],
}
const DRONE_BODY = [
  '..s.......s.....',
  '.hhSSSSSSSSz.YY.',
  'hSSSSSSSSSSSzkkk',
  'SSRSSSSSSSSSkGWk',
  'sSSSSSSSSSSskGGk',
  '.ssssssssssdkkk.',
  '..dd.....dd.....',
]
const DRONE_SPRITES = [
  pixelSprite(['jjjjj....jjjjj..', ...DRONE_BODY], DRONE_PALETTE),
  pixelSprite(['.zjz......zjz...', ...DRONE_BODY], DRONE_PALETTE),
] as const

const HAZARD_SPRITE = pixelSprite(
  [
    '....y....',
    '...yYy...',
    '..yYkYy..',
    '.yYYkYYy.',
    'yYYYkYYYy',
    '.yYYYYYy.',
    '..yYkYy..',
    '...yYy...',
    '....y....',
  ],
  { y: RAMPS.gold[2], Y: RAMPS.gold[3], k: INK },
)

const BOLT_ICON = pixelSprite(
  ['...Yy', '..Yy.', '.Yy..', 'YYYYy', '..Yy.', '.Yy..', 'Yy...'],
  { Y: RAMPS.gold[3], y: RAMPS.gold[2] },
)

/** Rubble left where a tower stood: chunks relative to its left edge and the street. */
const RUBBLE = (() => {
  const rand = backdropRng(71)
  return Array.from({ length: 9 }, (_, i) => {
    const w = 8 + Math.floor(rand() * 10)
    const h = 4 + Math.floor(rand() * 5)
    return {
      dx: 2 + Math.floor((i / 9) * (TOWER_W - 14) + rand() * 6),
      dy: -h - (i % 3 === 1 ? 4 : 0),
      w,
      h,
    }
  })
})()

/** Cracks that open in a tower's masonry as it wobbles: pixel polylines, 0..1 of its size. */
const CRACKS = (() => {
  const rand = backdropRng(97)
  return Array.from({ length: 6 }, () => {
    let x = rand()
    let y = 0.15 + rand() * 0.75
    const pts = [{ x, y }]
    for (let i = 0; i < 4; i++) {
      x = Math.max(0.02, Math.min(0.98, x + (rand() - 0.5) * 0.3))
      y += 0.03 + rand() * 0.05
      pts.push({ x, y })
    }
    return pts
  })
})()

class RepairRampage implements ArcadeGameInstance {
  score = 0
  level = 1
  lives = 4
  over = false

  get music(): MusicLoop | null {
    return this.over
      ? null
      : repairRegionMusic(
          this.level,
          dayPhase(this.townTick, sceneFor(this.level)?.par ?? 3600) === 3,
        )
  }

  private rng: () => number
  private sound: ArcadeGameOptions['sound']
  private demo: boolean
  private hiScore: number

  private tick = 0
  private townTick = 0
  private bossTicks = 0
  private letters = 0
  private upgrades = new Set<Upgrade>()
  private postcards: RepairSave['postcards'] = {}
  private medals: NonNullable<RepairSave['medals']> = {}
  private saveData: RepairSave | null = null
  private stored: RepairSave | null = null
  private runMode: 'tour' | 'rush' | 'postcard' | 'fixoff' = 'tour'
  private primaryKind = 0
  private activeSeat = 0
  private seatCount = 1
  private usedCrew = false
  private crew: ReturnType<RepairRampage['captureCrew']>[] = []
  private crewFixes = [0, 0, 0]
  private crewEpoch = 0
  private parkedPrimary: ReturnType<RepairRampage['captureCrew']> | null = null
  private crewInputs: InputFrame[] = []
  private trialPicker: number | null = null
  private trialBest: Record<string, number> = {}
  private trialFinished = false
  private selectEnabled = false
  private menu: number | null = null
  private hall: { cursor: number; next: number } | null = null
  private album: number | null = null
  private boss: BossState | null = null
  private bossCleared = false
  private bossTargets: Array<{ tower: number; row: number; col: number }> = []
  private get maxCharge() {
    return this.upgrades.has('battery') ? 120 : MAX_CHARGE
  }
  private get climbTicks() {
    const base = this.upgrades.has('climb') ? 6 : CLIMB_TICKS
    return Math.max(
      2,
      Math.round(
        base * (this.crewKind === 1 ? 0.5 : this.crewKind === 2 ? 1.5 : 1),
      ),
    )
  }
  private get chainWindow() {
    return CHAIN_WINDOW + (this.upgrades.has('chain') ? 60 : 0)
  }
  get save() {
    return this.demo ? undefined : this.saveData
  }
  get scoreBoard(): string | null {
    return this.runMode === 'rush' && !this.usedCrew ? 'repair-rampage' : null
  }
  get menuOpen() {
    return (
      this.menu !== null ||
      this.hall !== null ||
      this.album !== null ||
      this.trialPicker !== null
    )
  }
  private get rushLap() {
    return this.runMode === 'rush' ? Math.floor((this.level - 1) / 25) : 0
  }
  private get rushPressure() {
    return Math.max(0.5, 1 - this.rushLap * 0.08)
  }
  private wanda = false
  private ironjaw = false
  private encore = false
  private tourCleared = false
  private trueEnding = false
  private credits = false
  private girder = false
  private girderDrop: { tower: number; x: number; y: number } | null = null
  private bossTown: Tower[] | null = null
  private bossStreetDamage = 0
  private transport: {
    from: number
    to: number
    ticks: number
    row: number
    kind: 'line' | 'crane' | 'cable' | 'bridge' | 'gondola'
  } | null = null
  private objectiveFailed = false
  private marqueeNext = 0
  private beamTicks = 0
  private neighbourWait = new Map<string, number>()
  private towers: Tower[] = []
  private charge = MAX_CHARGE
  private tools: RepairTool[] = []
  private protection: RepairTool | null = null
  private rollerTicks = 0
  private reserveGrace = 0
  /** Bolt on the street, on a tower's face, or falling. */
  private mode: 'ground' | 'climb' | 'fall' = 'ground'
  private x = 24
  private y = GROUND
  private vy = 0
  private fallFrom = GROUND
  private tower = -1
  private col = 0
  private row = 0
  private climbWait = 0
  private fixCooldown = 0
  private punch = 0
  private facing: 1 | -1 = 1
  private drones: Drone[] = []
  private droneTimer = 240
  private hazard: RepairHazard | null = null
  private hazardTimer = 240
  private hazardStep = 0
  private kitten: Kitten | null = null
  private grandpas: WindowActor[] = []
  private bees: BeeSwarm[] = []
  private balloons: Balloon[] = []
  private pipes = new Set<string>()
  private rascal: Rascal | null = null
  private pigeonTicks = 0
  private pigeonDirection = 0
  private pigeonWiggles = 0
  private radioTicks = 0
  private kittenTimer = 400
  private rescued = 0
  private clear = 0
  private particles: Particle[] = []
  private floaters: Floater[] = []
  private banner: { text: string; sub?: string; ticks: number } | null = null
  // Cosmetic only: sparkles roll their own dice, so the game's seeded rng is untouched.
  private fx = new Sparkles()
  private fxRng = backdropRng(47)
  private prevX = this.x
  private fixChain = 0
  private bestTownChain = 0
  private lastFixTick = -CHAIN_WINDOW
  private glints: Array<{ x: number; y: number; life: number }> = []
  private flashes: Array<{ x: number; y: number; life: number }> = []

  constructor(options: ArcadeGameOptions) {
    this.rng = options.rng
    this.sound = options.sound
    this.demo = options.demo
    this.hiScore = options.hiScore
    this.selectEnabled = !!options.selectScreen && !this.demo
    this.stored = this.demo ? null : readRepairSave(options.resume)
    this.saveData = this.stored
    if (this.stored) {
      this.postcards = { ...this.stored.postcards }
      this.medals = { ...this.stored.medals }
      this.trialBest = { ...this.stored.trialBest }
      this.tourCleared = this.stored.tourCleared === true
      this.trueEnding = this.stored.trueEnding === true
    }
    this.setPlayers(this.demo ? 1 : (options.players ?? 1))
    this.startCity(1)
    if (this.selectEnabled) this.menu = 0
    else if (this.stored) this.resumeTour(this.stored)
    else this.checkpoint()
  }

  private get crewKind() {
    return (this.primaryKind + this.activeSeat) % CREW_NAMES.length
  }

  private captureCrew() {
    return {
      charge: this.charge,
      tools: this.tools,
      protection: this.protection,
      rollerTicks: this.rollerTicks,
      reserveGrace: this.reserveGrace,
      mode: this.mode,
      x: this.x,
      y: this.y,
      vy: this.vy,
      fallFrom: this.fallFrom,
      tower: this.tower,
      col: this.col,
      row: this.row,
      climbWait: this.climbWait,
      fixCooldown: this.fixCooldown,
      punch: this.punch,
      facing: this.facing,
      transport: this.transport,
      girder: this.girder,
      beamTicks: this.beamTicks,
      pigeonTicks: this.pigeonTicks,
      pigeonDirection: this.pigeonDirection,
      pigeonWiggles: this.pigeonWiggles,
      prevX: this.prevX,
      fixChain: this.fixChain,
      lastFixTick: this.lastFixTick,
    }
  }

  private freshCrew(
    seat: number,
    charge = this.maxCharge,
  ): ReturnType<RepairRampage['captureCrew']> {
    return {
      charge,
      tools: [],
      protection: null,
      rollerTicks: 0,
      reserveGrace: 0,
      mode: 'ground',
      x: 12 + seat * 24,
      y: GROUND,
      vy: 0,
      fallFrom: GROUND,
      tower: -1,
      col: 0,
      row: 0,
      climbWait: 0,
      fixCooldown: 0,
      punch: 0,
      facing: 1,
      transport: null,
      girder: false,
      beamTicks: 0,
      pigeonTicks: 0,
      pigeonDirection: 0,
      pigeonWiggles: 0,
      prevX: 12 + seat * 24,
      fixChain: 0,
      lastFixTick: -CHAIN_WINDOW,
    }
  }

  setPlayers(count: number) {
    const next = Math.max(1, Math.min(3, Math.floor(count) || 1))
    if (this.runMode === 'fixoff' && next < 2) {
      this.over = true
      this.banner = {
        text: 'FIX-OFF ENDED',
        sub: 'TWO SEATS REQUIRED',
        ticks: 9999,
      }
    }
    while (this.crew.length < next - 1)
      this.crew.push(this.freshCrew(this.crew.length + 1))
    this.crew.length = next - 1
    this.seatCount = next
    if (next > 1) this.usedCrew = true
  }

  // Reuse the real movement, tools and repair contracts with a separate robot
  // state per seat. The town, windows, hazards and score remain shared.
  private withCrew(seat: number, run: () => void) {
    if (seat === 0) {
      run()
      return
    }
    const primary = this.captureCrew()
    this.parkedPrimary = primary
    const epoch = this.crewEpoch
    const active = this.activeSeat
    Object.assign(this, this.crew[seat - 1]!)
    this.activeSeat = seat
    try {
      run()
      this.crew[seat - 1] = this.captureCrew()
    } finally {
      Object.assign(this, primary)
      this.activeSeat = active
      this.parkedPrimary = null
      if (epoch !== this.crewEpoch) this.resetCrewLocations()
    }
  }

  private eachCrew(run: (seat: number) => void) {
    for (let seat = 0; seat < this.seatCount; seat++)
      this.withCrew(seat, () => run(seat))
  }

  private resetCrewLocations() {
    this.mode = 'ground'
    this.tower = -1
    this.transport = null
    this.girder = false
    this.x = 12 + this.activeSeat * 24
    this.y = GROUND
    this.vy = 0
    this.crew = this.crew.map((bot, i) => ({
      ...bot,
      mode: 'ground',
      tower: -1,
      transport: null,
      girder: false,
      x: 36 + i * 24,
      y: GROUND,
      vy: 0,
      climbWait: 0,
    }))
  }

  private updateCrewSeats() {
    const epoch = this.crewEpoch
    for (
      let seat = 1;
      seat < this.seatCount && !this.over && !this.clear;
      seat++
    ) {
      this.withCrew(seat, () => {
        if (this.charge <= 0) return
        const input = this.crewInputs[seat] ?? emptyInput()
        this.prevX = this.x
        if (this.fixCooldown > 0) this.fixCooldown--
        if (this.punch > 0) this.punch--
        if (this.reserveGrace > 0) this.reserveGrace--
        if (this.beamTicks > 0) this.beamTicks--
        if (this.rollerTicks > 0) this.rollerTicks--
        if (input.pressed.b) this.activateTool()
        if (
          !this.boss &&
          this.tick %
            (this.hasRooftop('lighthouse') ? DRAIN_TICKS + 60 : DRAIN_TICKS) ===
            0
        )
          this.charge--
        if (this.transport) this.updateTransport()
        else if (this.mode === 'ground') this.walk(input)
        else if (this.mode === 'climb') this.climb(input)
        else this.fall()
        if (
          this.mode === 'climb' &&
          this.rollerTicks > 0 &&
          !this.boss &&
          this.towers[this.tower]?.standing
        )
          this.repairWindow(this.row, this.col)
        if (!this.boss) this.updateWindowActors(input, false)
        if (this.charge <= 0) this.chargeOut()
      })
      if (epoch !== this.crewEpoch) break
    }
  }

  private teamLift() {
    if (this.seatCount < 2 || this.runMode === 'fixoff') return
    const bots = [this.captureCrew(), ...this.crew]
    for (const t of this.towers) {
      if (!t.standing || t.stability > WOBBLE_AT || t.windows.every(Boolean))
        continue
      const helpers = bots.filter(
        (bot, seat) =>
          bot.charge > 0 &&
          bot.mode === 'ground' &&
          Math.abs(bot.x - (t.x + t.width / 2)) <= t.width / 2 + 12 &&
          this.crewInputs[seat]?.held.a,
      )
      if (helpers.length < 2) continue
      t.stability = t.maxStability
      this.banner = { text: 'TEAM LIFT!', sub: 'TOWER STEADIED', ticks: 90 }
      this.sound.play('extra')
    }
  }

  private checkCrewOut() {
    if (!this.usedCrew || this.over || this.clear > 0) return
    if (this.charge > 0 || this.crew.some((b) => b.charge > 0)) return
    if (this.runMode === 'fixoff') this.finishFixOff()
    else {
      this.over = true
      this.banner = {
        text: 'CREW OUT OF CHARGE',
        sub: 'GAME OVER',
        ticks: 9999,
      }
      this.sound.play('die')
    }
  }

  private finishFixOff() {
    const top = Math.max(...this.crewFixes.slice(0, this.seatCount))
    const winners = this.crewFixes
      .slice(0, this.seatCount)
      .map((fixes, seat) =>
        fixes === top ? CREW_NAMES[(this.primaryKind + seat) % 3] : null,
      )
      .filter(Boolean)
    this.banner = {
      text: winners.length > 1 ? 'FIX-OFF TIE!' : winners[0] + ' WINS!',
      sub: top + ' WINDOWS FIXED',
      ticks: 9999,
    }
    this.over = true
    this.sound.play('level')
  }

  private get menuItems() {
    return [
      ...(this.stored ? ['CONTINUE TOUR'] : []),
      'NEW TOUR',
      ...(this.tourCleared ? ['ENCORE TOUR'] : []),
      'POSTCARD ALBUM',
      'RUSH HOUR',
      ...(this.seatCount >= 2 ? ['FIX-OFF'] : []),
      'POSTCARD RUN',
    ]
  }
  private checkpoint() {
    if (this.demo || this.runMode !== 'tour') return
    this.saveData = {
      v: 1,
      city: this.credits ? 1 : this.level,
      score: this.credits ? 0 : this.score,
      lives: this.credits ? 4 : Math.min(99, Math.max(1, this.lives)),
      charge: this.credits ? this.maxCharge : Math.max(1, this.charge),
      letters: this.letters,
      upgrades: [...this.upgrades],
      postcards: { ...this.postcards },
      ...(Object.keys(this.medals).length
        ? { medals: { ...this.medals } }
        : {}),
      ...(Object.keys(this.trialBest).length
        ? { trialBest: { ...this.trialBest } }
        : {}),
      wanda: this.wanda && !this.credits,
      ...(this.ironjaw && !this.credits ? { ironjaw: true } : {}),
      ...(this.tourCleared ? { tourCleared: true } : {}),
      ...(this.trueEnding ? { trueEnding: true } : {}),
      ...(this.encore && !this.credits ? { encore: true } : {}),
    }
    this.stored = this.saveData
  }
  private keepTownAwards() {
    if (this.demo || !this.saveData) return
    this.saveData = {
      ...this.saveData,
      postcards: { ...this.postcards },
      ...(Object.keys(this.medals).length
        ? { medals: { ...this.medals } }
        : {}),
    }
    this.stored = this.saveData
  }
  private resumeTour(s: RepairSave) {
    this.runMode = 'tour'
    this.menu = null
    this.score = s.score
    this.lives = s.lives
    this.charge = s.charge
    this.letters = s.letters
    this.upgrades = new Set(s.upgrades)
    this.postcards = { ...s.postcards }
    this.medals = { ...s.medals }
    this.wanda = s.wanda
    this.ironjaw = s.ironjaw === true
    this.encore = s.encore === true
    this.tourCleared = s.tourCleared === true
    this.trueEnding = s.trueEnding === true
    this.credits = false
    this.startCity(s.city)
    this.checkpoint()
  }
  private newTour(encore = false) {
    this.runMode = 'tour'
    this.menu = null
    this.usedCrew = this.seatCount > 1
    this.crewFixes = [0, 0, 0]
    this.crew = this.crew.map((_, i) => this.freshCrew(i + 1, MAX_CHARGE))
    this.encore = encore && this.tourCleared
    this.credits = false
    this.ironjaw = false
    this.score = 0
    this.lives = 4
    this.charge = MAX_CHARGE
    this.letters = 0
    this.upgrades.clear()
    this.wanda = false
    this.tools = []
    this.protection = null
    this.over = false
    this.startCity(1)
    this.checkpoint()
  }
  private finishTour() {
    if (this.over) return
    this.tourCleared = true
    this.trueEnding = REPAIR_TOWNS.every((t) => this.postcards[t.id] === 2)
    this.credits = true
    this.over = true
    this.checkpoint()
    this.sound.play('level')
  }
  private advanceTown(city: number) {
    this.startCity(city)
    if ((city - 1) % 5 === 0 && city <= 21) this.checkpoint()
  }
  private updateMenu(input: InputFrame) {
    const items = this.menuItems
    if (input.pressed.left) this.primaryKind = (this.primaryKind + 2) % 3
    else if (input.pressed.right) this.primaryKind = (this.primaryKind + 1) % 3
    else if (input.pressed.up)
      this.menu = (this.menu! + items.length - 1) % items.length
    else if (input.pressed.down) this.menu = (this.menu! + 1) % items.length
    else if (input.pressed.a || input.pressed.start) {
      const item = items[this.menu!]
      if (item === 'CONTINUE TOUR' && this.stored) this.resumeTour(this.stored)
      else if (item === 'POSTCARD ALBUM') {
        this.menu = null
        this.album = 0
      } else if (item === 'FIX-OFF') this.startReplay('fixoff', 1)
      else if (item === 'RUSH HOUR') this.startReplay('rush', 1)
      else if (item === 'POSTCARD RUN') {
        this.menu = null
        this.trialPicker = 0
      } else this.newTour(item === 'ENCORE TOUR')
    }
  }
  private startReplay(mode: 'rush' | 'postcard' | 'fixoff', city: number) {
    this.runMode = mode
    this.menu = null
    this.trialPicker = null
    this.trialFinished = false
    this.credits = false
    this.encore = false
    this.wanda = false
    this.ironjaw = false
    this.score = 0
    this.lives = mode === 'rush' ? 4 : 1
    this.usedCrew = this.seatCount > 1
    this.crewFixes = [0, 0, 0]
    this.crew = this.crew.map((_, i) => this.freshCrew(i + 1, MAX_CHARGE))
    this.charge = MAX_CHARGE
    this.letters = 0
    this.upgrades.clear()
    this.tools = []
    this.protection = null
    this.over = false
    this.tick = 0
    if (mode === 'postcard' || mode === 'fixoff')
      this.rng = mulberry32(27481 + city)
    this.startCity(city)
  }
  private updateTrialPicker(input: InputFrame) {
    const cursor = this.trialPicker!
    if (input.pressed.b) {
      this.trialPicker = null
      this.menu = this.menuItems.indexOf('POSTCARD RUN')
    } else if (input.pressed.a || input.pressed.start)
      this.startReplay('postcard', cursor + 1)
    else {
      const step = input.pressed.left
        ? -5
        : input.pressed.right
          ? 5
          : input.pressed.up
            ? -1
            : input.pressed.down
              ? 1
              : 0
      this.trialPicker =
        (cursor + step + REPAIR_TOWNS.length) % REPAIR_TOWNS.length
    }
  }
  private recordTrial(ticks: number) {
    if (this.usedCrew) return
    const id = repairTownForCity(this.level).id
    if (ticks <= 0 || ticks > 360000) return
    if (this.trialBest[id] && this.trialBest[id]! <= ticks) return
    this.trialBest[id] = ticks
    // Preserve the campaign checkpoint, or create an untouched first-town save
    // when a visitor starts with time trials rather than the Tour.
    const base: RepairSave = this.saveData ?? {
      v: 1,
      city: 1,
      score: 0,
      lives: 4,
      charge: MAX_CHARGE,
      letters: 0,
      upgrades: [],
      postcards: {},
      wanda: false,
    }
    this.saveData = { ...base, trialBest: { ...this.trialBest } }
    this.stored = this.saveData
  }
  private buyUpgrade(id: Upgrade) {
    const item = TOWN_HALL.find((u) => u.id === id)!
    if (this.upgrades.has(id) || this.letters < item.cost) {
      this.sound.play('warn')
      return
    }
    this.letters -= item.cost
    this.upgrades.add(id)
    if (id === 'battery') this.charge = this.maxCharge
    this.sound.play('pickup')
  }
  private updateHall(input: InputFrame) {
    const h = this.hall!
    if (input.pressed.up)
      h.cursor = (h.cursor + TOWN_HALL.length) % (TOWN_HALL.length + 1)
    else if (input.pressed.down)
      h.cursor = (h.cursor + 1) % (TOWN_HALL.length + 1)
    else if (
      input.pressed.b ||
      (input.pressed.a && h.cursor === TOWN_HALL.length)
    ) {
      this.hall = null
      this.advanceTown(h.next)
    } else if (input.pressed.a) this.buyUpgrade(TOWN_HALL[h.cursor]!.id)
  }
  private beginBoss(kind: BossName) {
    this.boss = newStormBoss(kind)
    this.crew = this.crew.map((bot) => ({
      ...bot,
      charge: bot.charge > 0 ? Math.max(65, bot.charge) : 0,
    }))
    this.bossTown = this.towers.map((t) => ({
      ...t,
      windows: [...t.windows],
      surprises: [...t.surprises],
    }))
    this.bossStreetDamage = 0
    this.drones = []
    this.hazard = null
    this.rascal = null
    this.bees = []
    this.transport = null
    if (!this.usedCrew || this.charge > 0)
      this.charge = Math.max(65, this.charge)
    // Give the boss a solid repair surface even after a town collapse.
    for (const t of this.towers) {
      t.standing = true
      t.windows.fill(true)
      t.powered = true
      t.stability = t.maxStability
    }
    this.bossPhase()
  }
  private bossSurface(
    kind: BuildingKind,
    cols: number,
    rows: number,
    x: number,
  ): Tower {
    return {
      kind,
      cols,
      rows,
      x,
      width: cols * CELL + 8,
      rebuild: 0,
      windows: Array.from({ length: rows * cols }, () => true),
      surprises: Array.from({ length: rows * cols }, () => null),
      standing: true,
      powered: true,
      stability: 9000,
      maxStability: 9000,
      dust: 0,
      rooftop: 'billboard',
    }
  }
  private bossPhase() {
    const b = this.boss!
    this.bossTargets = []
    if (b.kind === 'wanda' && b.phase === 2) {
      this.towers = [this.bossSurface('tower', 2, 4, 128)]
      this.bossTargets = [
        { tower: 0, row: 2, col: 0 },
        { tower: 0, row: 2, col: 1 },
        { tower: 0, row: 3, col: 0 },
        { tower: 0, row: 3, col: 1 },
      ]
    } else if (b.kind === 'wanda' && b.phase === 3) {
      this.towers = [this.bossSurface('tower', 9, 5, 82)]
      this.bossTargets = [
        { tower: 0, row: 4, col: 2 },
        { tower: 0, row: 4, col: 5 },
        { tower: 0, row: 4, col: 8 },
      ]
    } else if (b.kind === 'blimp' && b.phase === 3) {
      this.towers = [
        this.bossSurface('pylon', 2, 8, 40),
        this.bossSurface('glass', 4, 8, 153),
      ]
      this.bossTargets = [
        { tower: 0, row: 7, col: 1 },
        { tower: 1, row: 7, col: 0 },
        { tower: 1, row: 7, col: 1 },
        { tower: 1, row: 7, col: 3 },
      ]
    } else if (b.kind === 'ironjaw') {
      if (b.phase === 1) {
        this.towers = [
          this.bossSurface('tower', 2, 7, 80),
          this.bossSurface('tower', 2, 7, 192),
        ]
        this.bossTargets = Array.from({ length: 6 }, (_, i) => ({
          tower: i % 2,
          row: 1 + Math.floor(i / 2) * 2,
          col: i % 2,
        }))
      } else if (b.phase === 2) {
        this.towers = [
          this.bossSurface('tower', 3, 8, 50),
          this.bossSurface('tower', 3, 8, 214),
        ]
        this.bossTargets = [
          { tower: 0, row: 6, col: 1 },
          { tower: 0, row: 7, col: 2 },
          { tower: 1, row: 6, col: 1 },
          { tower: 1, row: 7, col: 0 },
        ]
      } else {
        this.towers = [this.bossSurface('glass', 5, 9, 116)]
        this.bossTargets = [
          { tower: 0, row: 5, col: 2 },
          { tower: 0, row: 6, col: 1 },
          { tower: 0, row: 6, col: 3 },
          { tower: 0, row: 7, col: 2 },
          { tower: 0, row: 8, col: 2 },
        ]
      }
    } else if (b.kind === 'storm' && b.phase === 3) {
      for (const [tower, t] of this.towers.entries()) {
        this.bossTargets.push({
          tower,
          row: t.rows - 1,
          col: Math.floor(t.cols / 2),
        })
        t.powered = false
      }
      b.goal = this.bossTargets.length
    } else if (b.kind === 'sulk' && b.phase === 3) {
      this.towers = [this.bossSurface('clock', 3, 5, 132)]
      this.bossTargets = Array.from({ length: 6 }, (_, i) => ({
        tower: 0,
        row: 2 + Math.floor(i / 3),
        col: i % 3,
      }))
    } else {
      for (let i = 0; i < b.goal; i++) {
        const tower = i % this.towers.length,
          t = this.towers[tower]!
        this.bossTargets.push({
          tower,
          row: Math.min(
            t.rows - 1,
            Math.floor(i / this.towers.length) +
              (b.phase === 2 ? Math.max(1, t.rows - 3) : 0),
          ),
          col: (i + 1) % t.cols,
        })
      }
    }
    b.target = 0
    if (
      (b.phase > 1 && (b.kind === 'wanda' || b.phase === 3)) ||
      b.kind === 'ironjaw'
    ) {
      this.mode = 'ground'
      this.tower = -1
      this.x = this.towers[0]!.x + 12
      this.y = GROUND
      this.transport = null
    }
    for (const p of this.bossTargets)
      this.towers[p.tower]!.windows[
        p.row * this.towers[p.tower]!.cols + p.col
      ] = false
    this.banner = {
      text: BOSS_NAMES[b.kind] + ' ' + b.phase,
      sub: BOSS_LABELS[b.kind][b.phase - 1],
      ticks: 120,
    }
    this.crewEpoch++
    if (this.seatCount > 1) this.resetCrewLocations()
    this.sound.play('warn')
  }
  private fixBossTarget() {
    const b = this.boss!
    const index = this.bossTargets.findIndex(
      (p) => p.tower === this.tower && p.row === this.row && p.col === this.col,
    )
    if (index < 0) return
    if (b.phase === 3 && index !== 0) {
      this.sound.play('warn')
      this.floaters.push({
        x: this.x,
        y: this.y - 30,
        text: b.kind === 'sulk' ? 'RAINBOW ORDER!' : 'FOLLOW THE LIGHTS!',
        life: 50,
      })
      return
    }
    this.towers[this.tower]!.windows[
      this.row * this.towers[this.tower]!.cols + this.col
    ] = true
    this.bossTargets.splice(index, 1)
    if (b.kind === 'storm' && b.phase === 3)
      this.towers[this.tower]!.powered = true
    b.progress++
    this.addScore(500, this.x, this.y - 30)
    this.sound.play('pickup')
    if (b.progress < b.goal) return
    if (nextBossPhase(b)) {
      this.boss = null
      if (this.bossTown) {
        this.towers = this.bossTown
        this.bossTown = null
        this.mode = 'ground'
        this.tower = -1
        this.x = 12
        this.y = GROUND
        this.transport = null
      }
      this.crewEpoch++
      if (this.seatCount > 1) this.resetCrewLocations()
      this.bossCleared = true
      this.bossTargets = []
      if (b.kind === 'wanda') this.wanda = true
      if (b.kind === 'ironjaw') this.ironjaw = true
      this.addScore(3500, W / 2, 86)
      if (this.activeSeat === 0) this.checkClear()
      this.banner = {
        text:
          b.kind === 'wanda'
            ? 'WANDA JOINS!'
            : b.kind === 'sulk'
              ? 'THE CLOUD CHEERS!'
              : b.kind === 'blimp'
                ? 'SAFE LANDING!'
                : b.kind === 'ironjaw'
                  ? 'IRONJAW JOINS!'
                  : 'SUNRISE!',
        sub:
          b.kind === 'wanda'
            ? 'CRANE REBUILD UNLOCKED'
            : b.kind === 'sulk'
              ? 'RAINBOW RESTORED'
              : b.kind === 'blimp'
                ? 'DRONES GROUNDED'
                : b.kind === 'ironjaw'
                  ? 'A NEW FRIEND TO REBUILD'
                  : 'THE TOUR IS SAVED',
        ticks: CLEAR_TICKS,
      }
    } else this.bossPhase()
  }
  private updateBoss(input: InputFrame) {
    const b = this.boss!
    const controls = input
    b.tick++
    if (this.fixCooldown > 0) this.fixCooldown--
    if (this.punch > 0) this.punch--
    if (this.reserveGrace > 0) this.reserveGrace--
    if (this.charge > 0) {
      if (input.pressed.b) this.activateTool()
      if (this.transport) this.updateTransport()
      else if (this.mode === 'climb') this.climb(input)
      else if (this.mode === 'ground') this.walk(input)
      else this.fall()
    }
    if (this.boss !== b) return
    if (b.kind === 'blimp' && b.phase === 1) this.updateDrones()
    if (b.kind === 'blimp' && b.phase === 3 && this.transport)
      this.charge = Math.min(this.maxCharge, this.charge + 1)
    const interval = b.phase === 3 ? 180 : 135
    if (b.tick % interval === interval - 45) {
      const strongest = [this.captureCrew(), ...this.crew]
        .filter((bot) => bot.charge > 0 && bot.mode === 'climb')
        .sort((a, b) => b.charge - a.charge)[0]
      b.target =
        b.kind === 'storm' && b.phase === 2 && strongest
          ? strongest.tower
          : (b.target + 1) % this.towers.length
      b.warn = 45
      this.sound.play('warn')
    }
    if (b.warn > 0 && --b.warn === 0) {
      const target = this.towers[b.target]!
      if (b.phase === 1) {
        if (this.bossStreetDamage < 3) {
          const index = target.windows.findIndex(
            (fixed, i) =>
              fixed &&
              !this.bossTargets.some(
                (p) =>
                  p.tower === b.target && p.row * target.cols + p.col === i,
              ),
          )
          if (index >= 0) {
            target.windows[index] = false
            this.bossTargets.push({
              tower: b.target,
              row: Math.floor(index / target.cols),
              col: index % target.cols,
            })
            b.goal++
            this.bossStreetDamage++
          }
        }
        const p = this.bossTargets.find((p) => p.tower === b.target)
        if (p)
          this.burst(
            target.x + 4 + p.col * CELL + CELL / 2,
            windowY(p.row) + CELL / 2,
            12,
            RAMPS.rust[3],
          )
      }
      this.eachCrew((seat) => {
        if (this.charge <= 0) return
        const input =
          seat === 0 ? controls : (this.crewInputs[seat] ?? emptyInput())
        const inDanger =
          b.kind === 'blimp' && b.phase === 2
            ? this.row === Math.floor(b.tick / 135) % target.rows
            : b.kind === 'ironjaw' && b.phase === 1
              ? this.row < 3
              : b.kind === 'ironjaw' && b.phase === 2
                ? this.row >= target.rows - 3
                : b.kind === 'storm' && b.phase === 2
                  ? this.row >= target.rows - 3
                  : b.kind === 'wanda' && b.phase === 2
                    ? this.row < 2
                    : b.kind === 'sulk' && b.phase === 2
                      ? this.row >= target.rows - 1 || !input.held.down
                      : true
        if (
          this.reserveGrace === 0 &&
          this.mode === 'climb' &&
          (this.tower === b.target || (b.kind === 'blimp' && b.phase === 2)) &&
          inDanger &&
          !this.absorbHit(
            b.kind === 'sulk' || b.kind === 'blimp' || b.kind === 'storm'
              ? 'umbrella'
              : 'hard-hat',
          )
        ) {
          this.charge -= b.phase === 2 ? 12 : 7
          if (
            (b.kind === 'wanda' && b.phase === 2) ||
            (b.kind === 'sulk' && b.phase === 2 && !input.held.down)
          )
            this.letGo()
          else if (this.row > 0) {
            this.row--
            this.placeOnTower()
          }
          this.sound.play('boom')
        }
      })
      this.burst(
        target.x + target.width / 2,
        windowY(target.rows - 1),
        10,
        RAMPS.gold[4],
      )
    }
    if (this.charge <= 0) this.chargeOut()
  }
  private renderBoss(g: CanvasRenderingContext2D) {
    const b = this.boss!
    const x = this.towers[b.target]!.x + this.towers[b.target]!.width / 2
    if (b.kind === 'wanda') {
      if (b.phase === 2) {
        const t = this.towers[0]!
        bevel(
          g,
          t.x - 8,
          windowY(t.rows - 1) - 14,
          t.width + 16,
          12,
          RAMPS.gold,
          { depth: 2 },
        )
        drawText(g, 'CAB', t.x + t.width / 2, windowY(t.rows - 1) - 10, {
          align: 'center',
          color: INK,
        })
      }
      if (b.phase === 3) {
        const t = this.towers[0]!
        const y = windowY(4)
        bevel(g, t.x - 10, y - 4, t.width + 20, 24, RAMPS.gold, { depth: 2 })
        for (let c = 0; c < 9; c++) {
          g.strokeStyle = RAMPS.steel[2]
          g.beginPath()
          g.moveTo(t.x + c * CELL, y + 15)
          g.lineTo(t.x + (c + 1) * CELL, y)
          g.stroke()
        }
        drawText(g, 'CONTROL BOX', t.x + t.width - 18, y - 14, {
          align: 'center',
          color: RAMPS.gold[4],
          outline: INK,
        })
      }
      bevel(g, 10, 48, 38, 24, RAMPS.gold, { depth: 2 })
      g.fillStyle = RAMPS.steel[3]
      g.fillRect(24, 39, Math.max(20, x - 24), 5)
      g.strokeStyle = RAMPS.steel[4]
      g.beginPath()
      g.moveTo(x, 44)
      g.lineTo(x + Math.sin(b.tick / 12) * 20, 90)
      g.stroke()
      shadedOrb(g, x + Math.sin(b.tick / 12) * 20, 90, 10, RAMPS.steel)
    } else if (b.kind === 'blimp') {
      const bx = W / 2 + Math.sin(b.tick / 40) * 55
      glow(g, bx, 60, 55, RAMPS.teal[3], 0.35)
      for (let i = 0; i < 5; i++)
        shadedOrb(g, bx + (i - 2) * 17, 58, 21, RAMPS.steel)
      bevel(g, bx - 25, 70, 50, 15, RAMPS.purple, { depth: 2 })
      drawText(g, 'NEWS', bx, 74, {
        align: 'center',
        color: RAMPS.gold[4],
        outline: INK,
      })
      if (b.phase === 2 && b.warn > 0) {
        const y = windowY(
          Math.floor((b.tick + 45) / 135) % this.towers[b.target]!.rows,
        )
        g.fillStyle = rgba(RAMPS.gold[4], 0.35)
        g.fillRect(0, y, W, CELL)
      }
    } else if (b.kind === 'ironjaw') {
      const y = 49 + Math.sin(b.tick / 20) * 3
      bevel(g, W / 2 - 34, y - 13, 68, 42, RAMPS.steel, { depth: 3 })
      for (const dx of [-18, 18]) shadedOrb(g, W / 2 + dx, y, 7, RAMPS.ember)
      bevel(g, W / 2 - 18, y + 13, 36, 8, RAMPS.earth, { depth: 1 })
      for (const t of this.towers) {
        const x = t.x + t.width / 2
        glow(g, x, windowY(t.rows - 1, t), 13, RAMPS.ember[3], 0.5)
      }
    } else if (b.kind === 'storm') {
      for (let i = 0; i < 8; i++)
        drawCloud(
          g,
          W / 2 + Math.cos(b.tick / 32 + (i * Math.PI) / 4) * 85,
          65 + Math.sin(b.tick / 32 + (i * Math.PI) / 4) * 18,
          25,
          RAMPS.night,
        )
      if (b.phase === 3)
        for (const t of this.towers.filter((t) => t.powered))
          glow(
            g,
            t.x + t.width / 2,
            windowY(t.rows - 1, t),
            45,
            RAMPS.gold[4],
            0.85,
          )
    } else {
      if (b.phase === 3) {
        const t = this.towers[0]!
        const y = windowY(t.rows - 1) - 8
        g.fillStyle = RAMPS.purple[2]
        g.beginPath()
        g.moveTo(t.x - 8, y)
        g.lineTo(t.x + t.width / 2, y - 25)
        g.lineTo(t.x + t.width + 8, y)
        g.closePath()
        g.fill()
        g.fillRect(t.x + t.width / 2 - 2, y - 35, 4, 12)
        g.fillRect(t.x + t.width / 2 - 6, y - 31, 12, 3)
      }
      drawCloud(g, x, 56, 28, RAMPS.purple)
      drawCloud(g, x + 20, 61, 18, RAMPS.steel)
      if (b.warn > 0) {
        g.fillStyle = rgba(RAMPS.sky[3], 0.3)
        g.fillRect(x - 10, 64, 20, GROUND - 64)
      }
    }
    if (b.warn > 0) {
      g.fillStyle = rgba(RAMPS.ember[3], 0.22)
      g.fillRect(x - 18, 72, 36, GROUND - 72)
      drawText(g, 'MOVE!', x, 76, {
        align: 'center',
        color: RAMPS.gold[4],
        outline: INK,
      })
    }
    this.bossTargets.forEach((p, i) => {
      const t = this.towers[p.tower]!,
        x = t.x + 4 + p.col * CELL + CELL / 2,
        y = windowY(p.row, t) + CELL / 2
      g.fillStyle =
        b.kind === 'sulk' && b.phase === 3
          ? RAINBOW[i % RAINBOW.length]!
          : RAMPS.ember[3]
      g.fillRect(x - 6, y - 6, 12, 12)
      drawText(
        g,
        b.kind === 'sulk' && b.phase === 3 ? String(i + 1) : '!',
        x,
        y - 3,
        { align: 'center', color: '#ffffff', outline: INK },
      )
    })
    drawText(
      g,
      'PHASE ' + b.phase + '   FIX ' + b.progress + '/' + b.goal,
      W / 2,
      H - 10,
      { align: 'center', color: RAMPS.gold[4], outline: INK },
    )
  }
  private renderTourMenu(g: CanvasRenderingContext2D) {
    if (this.trialPicker !== null) {
      this.renderTrialPicker(g)
      return
    }
    const title = this.hall
      ? 'TOWN HALL'
      : this.album !== null
        ? 'POSTCARD ALBUM'
        : 'THE BIG FIX TOUR'
    drawText(g, title, W / 2, 34, {
      scale: 2,
      align: 'center',
      color: RAMPS.gold[4],
      outline: INK,
    })
    if (this.hall) {
      drawText(g, 'THANK-YOU LETTERS ' + this.letters, W / 2, 57, {
        align: 'center',
        color: RAMPS.cream[4],
        outline: INK,
      })
      TOWN_HALL.forEach((item, i) => {
        const y = 69 + i * 25
        hudPanel(
          g,
          25,
          y,
          W - 50,
          22,
          this.hall!.cursor === i ? RAMPS.gold : RAMPS.purple,
        )
        drawText(
          g,
          item.label +
            '   ' +
            (this.upgrades.has(item.id) ? 'OWNED' : item.cost),
          35,
          y + 3,
          { color: '#ffffff', outline: INK },
        )
        drawText(g, item.desc, 35, y + 13, {
          color: RAMPS.teal[3],
          outline: INK,
        })
      })
      hudPanel(
        g,
        25,
        196,
        W - 50,
        22,
        this.hall.cursor === TOWN_HALL.length ? RAMPS.gold : RAMPS.purple,
      )
      drawText(g, 'NEXT REGION', W / 2, 204, {
        align: 'center',
        color: '#ffffff',
        outline: INK,
      })
    } else if (this.album !== null) {
      const region = this.album
      for (let i = 0; i < 5; i++) {
        const t = repairTownForCity(region * 5 + i + 1),
          n = this.postcards[t.id] ?? 0,
          y = 65 + i * 28
        hudPanel(g, 25, y, W - 50, 25, n === 2 ? RAMPS.gold : RAMPS.purple)
        drawText(g, t.name.toUpperCase(), 35, y + 4, {
          color: '#ffffff',
          outline: INK,
        })
        drawText(
          g,
          n === 2 ? 'GOLD' : n === 1 ? 'SAVED' : 'LOCKED',
          W - 35,
          y + 4,
          { align: 'right', color: RAMPS.cream[4], outline: INK },
        )
        const medals = this.medals[t.id] ?? 0
        TOWN_MEDALS.forEach(({ bit, label }, index) =>
          drawText(
            g,
            `${medals & bit ? '+ ' : '- '}${label}`,
            35 + index * 92,
            y + 15,
            {
              color: medals & bit ? RAMPS.gold[4] : RAMPS.steel[4],
              outline: INK,
            },
          ),
        )
      }
      drawText(g, 'LEFT / RIGHT   B BACK', W / 2, 219, {
        align: 'center',
        color: RAMPS.gold[4],
        outline: INK,
      })
    } else {
      drawText(
        g,
        'LEFT/RIGHT: ' +
          CREW_NAMES[this.primaryKind] +
          '  SEATS ' +
          this.seatCount,
        W / 2,
        51,
        { align: 'center', color: CREW_COLORS[this.primaryKind], outline: INK },
      )
      this.menuItems.forEach((item, i) => {
        const y = 65 + i * 23
        hudPanel(
          g,
          40,
          y,
          W - 80,
          23,
          this.menu === i ? RAMPS.gold : RAMPS.purple,
        )
        drawText(g, item, W / 2, y + 8, {
          align: 'center',
          color: '#ffffff',
          outline: INK,
        })
      })
    }
  }

  private renderTrialPicker(g: CanvasRenderingContext2D) {
    const cursor = this.trialPicker!
    const page = Math.floor(cursor / 5) * 5
    drawText(g, 'POSTCARD RUN', W / 2, 34, {
      scale: 2,
      align: 'center',
      color: RAMPS.gold[4],
      outline: INK,
    })
    drawText(g, REPAIR_TOWNS[page]!.region.toUpperCase(), W / 2, 54, {
      align: 'center',
      color: RAMPS.teal[4],
      outline: INK,
    })
    for (let i = page; i < page + 5; i++) {
      const town = REPAIR_TOWNS[i]!
      const y = 66 + (i - page) * 28
      hudPanel(g, 22, y, W - 44, 25, cursor === i ? RAMPS.gold : RAMPS.purple)
      drawText(g, town.name.toUpperCase(), 29, y + 5, {
        color: '#ffffff',
        outline: INK,
      })
      const best = this.trialBest[town.id]
      drawText(
        g,
        best ? 'BEST ' + (best / 60).toFixed(2) + 'S' : 'NO RECORD',
        29,
        y + 15,
        {
          color: RAMPS.teal[4],
          outline: INK,
        },
      )
    }
    drawText(g, 'UP/DOWN TOWN  LEFT/RIGHT REGION', W / 2, 211, {
      align: 'center',
      color: RAMPS.cream[4],
      outline: INK,
    })
    drawText(g, 'A RACE  B BACK', W / 2, 222, {
      align: 'center',
      color: RAMPS.gold[4],
      outline: INK,
    })
  }

  // --- setup -------------------------------------------------------------------

  private startCity(city: number) {
    this.level = city
    this.clear = 0
    if (this.usedCrew) {
      if (this.charge <= 0) this.charge = this.maxCharge
      this.crew = this.crew.map((bot, i) =>
        this.freshCrew(
          i + 1,
          bot.charge <= 0
            ? this.maxCharge
            : Math.min(this.maxCharge, bot.charge + 10),
        ),
      )
    }
    this.crewEpoch++
    this.boss = null
    this.bossTown = null
    this.bossStreetDamage = 0
    this.bossCleared = false
    this.bossTargets = []
    if (this.upgrades.has('tool') && this.tools.length === 0)
      this.tools.push('super-wrench')
    this.townTick = 0
    this.bossTicks = 0
    this.transport = null
    this.girder = false
    this.girderDrop = null
    this.objectiveFailed = false
    this.marqueeNext = 0
    this.beamTicks = 0
    this.neighbourWait.clear()
    this.fixChain = 0
    this.bestTownChain = 0
    this.lastFixTick = -CHAIN_WINDOW
    this.rollerTicks = 0
    this.grandpas = []
    this.bees = []
    this.balloons = []
    this.pipes.clear()
    this.rascal = null
    this.pigeonTicks = 0
    this.pigeonDirection = 0
    this.pigeonWiggles = 0
    this.radioTicks = 0
    this.reserveGrace = 0
    const town = repairTownForCity(city)
    const scene = sceneFor(city)
    const kinds =
      scene?.buildings ??
      Array.from({ length: town.towerCount }, () => 'tower' as const)
    const count = kinds.length
    const tallest = town.maxRows
    const broken = Math.min(
      0.95,
      town.damage + (this.encore ? 0.07 : 0) + this.rushLap * 0.025,
    )
    const perWindow =
      levelCurve(city, RAMPAGE_CURVES.holdPerWindow) *
      60 *
      (this.encore ? 0.85 : 1) *
      this.rushPressure
    const widths = kinds.map((kind) => columnsFor(kind) * CELL + 8)
    const gap = (W - widths.reduce((a, b) => a + b, 0)) / (count + 1)
    let nextX = gap
    this.towers = []
    for (let i = 0; i < count; i++) {
      const kind = kinds[i]!,
        cols = columnsFor(kind),
        width = widths[i]!
      const rows = Math.max(
        4,
        kind === 'glass' && town.region === 'Neon Downtown'
          ? 12
          : tallest -
              Math.floor(this.rng() * 3) +
              (kind === 'lighthouse' ? 1 : 0),
      )
      const windows: boolean[] = []
      for (let w = 0; w < rows * cols; w++) {
        windows.push(this.rng() >= broken)
      }
      if (scene?.special === 'marquee' && kind === 'cinema')
        for (let c = 0; c < cols; c++) windows[c] = false
      // Every tower needs at least a couple of repairs.
      windows[Math.floor(this.rng() * windows.length)] = false
      windows[Math.floor(this.rng() * windows.length)] = false
      const brokenCount = windows.filter((fixed) => !fixed).length
      const stability = Math.round(HOLD_GRACE + brokenCount * perWindow)
      this.towers.push({
        x: Math.round(nextX),
        rows,
        cols,
        width,
        kind,
        rise: scene?.slope ? i * 5 : 0,
        rebuild: 0,
        windows,
        surprises: windows.map((fixed, index) =>
          fixed ? null : windowSurprise(city, i, index),
        ),
        stability,
        maxStability: stability,
        standing: true,
        dust: 0,
        rooftop:
          kind === 'lighthouse'
            ? 'lighthouse'
            : kind === 'clock'
              ? 'radio-mast'
              : rooftopForTower(city, i),
        powered: false,
      })
      nextX += width + gap
    }
    this.mode = 'ground'
    this.x = 12
    this.y = GROUND
    this.tower = -1
    this.drones = []
    this.droneTimer = 240
    this.hazard = null
    this.hazardTimer = 240
    this.hazardStep = 0
    this.kitten = null
    this.kittenTimer = 360
    this.banner = {
      text: town.name.toUpperCase(),
      sub: town.region.toUpperCase(),
      ticks: 100,
    }
  }

  // --- update ------------------------------------------------------------------

  update(input: InputFrame, players?: InputFrame[]) {
    this.crewInputs = [input, ...(players?.slice(1, this.seatCount) ?? [])]
    this.tick++
    this.updateEffects()
    if (this.banner && --this.banner.ticks <= 0) this.banner = null
    if (this.over) return
    const controls = this.demo ? this.demoInput() : input
    if (this.menu !== null) {
      this.updateMenu(controls)
      return
    }
    if (this.trialPicker !== null) {
      this.updateTrialPicker(controls)
      return
    }
    if (this.album !== null) {
      if (controls.pressed.b || controls.pressed.a) {
        this.album = null
        this.menu = 0
      } else if (controls.pressed.left) this.album = (this.album + 4) % 5
      else if (controls.pressed.right) this.album = (this.album + 1) % 5
      return
    }
    if (this.hall) {
      this.updateHall(controls)
      return
    }
    if (this.boss) {
      this.bossTicks++
      this.updateCrewSeats()
      if (this.boss && !this.clear) this.updateBoss(controls)
      else if (!this.boss && !this.clear) this.checkClear()
      this.checkCrewOut()
      return
    }

    if (this.clear > 0) {
      if (--this.clear === 0) {
        if (this.runMode === 'postcard') {
          this.over = true
          return
        }
        if (this.level === 25 && !this.demo && this.runMode === 'tour') {
          this.finishTour()
          return
        }
        const next = this.level + 1
        if (
          this.level % 5 === 0 &&
          this.selectEnabled &&
          this.runMode === 'tour'
        )
          this.hall = { cursor: 0, next }
        else this.advanceTown(next)
      }
      return
    }
    this.townTick++
    this.updateCrewSeats()
    this.teamLift()
    if (this.transport) {
      this.updateTransport()
      this.updateTowers()
      if (this.charge <= 0) this.chargeOut()
      this.checkCrewOut()
      return
    }
    if (this.fixCooldown > 0) this.fixCooldown--
    if (this.punch > 0) this.punch--
    if (this.reserveGrace > 0) this.reserveGrace--
    if (this.beamTicks > 0) this.beamTicks--
    if (this.rollerTicks > 0) this.rollerTicks--
    if (this.charge > 0 && controls.pressed.b) this.activateTool()
    const drainInterval = this.hasRooftop('lighthouse')
      ? DRAIN_TICKS + 60
      : DRAIN_TICKS
    if (this.charge > 0) {
      if (this.tick % drainInterval === 0) this.charge--
      if (this.mode === 'ground') this.walk(controls)
      else if (this.mode === 'climb') this.climb(controls)
      else this.fall()
    }

    if (
      this.charge > 0 &&
      this.mode === 'climb' &&
      this.rollerTicks > 0 &&
      this.towers[this.tower]?.standing
    ) {
      this.repairWindow(this.row, this.col)
    }
    this.updateTowers()
    this.updateGirderDelivery()
    this.updateDrones()
    this.updateRooftops()
    this.updateHazards(controls)
    this.updateWindowActors(controls)
    this.updateKitten()
    this.checkClear()
    if (this.charge <= 0 && !this.over) this.chargeOut()
    this.checkCrewOut()
  }

  private walk(input: InputFrame) {
    const pace =
      WALK_SPEED *
      (this.crewKind === 1 ? 1.15 : this.crewKind === 2 ? 0.85 : 1) *
      (sceneFor(this.level)?.mud && this.hazard?.kind === 'mud-slide'
        ? 0.55
        : 1)
    if (input.held.left) {
      this.x -= pace
      this.facing = -1
    }
    if (input.held.right) {
      this.x += pace
      this.facing = 1
    }
    this.x = Math.max(10, Math.min(W - 10, this.x))
    if (input.held.up || input.pressed.up) {
      const i = this.towers.findIndex(
        (t) =>
          (t.standing || (this.wanda && this.girder)) &&
          this.x > t.x + 2 &&
          this.x < t.x + t.width - 2,
      )
      if (i >= 0) this.grab(i)
      else if (input.pressed.up && sceneFor(this.level)?.slope) {
        this.letGo()
        this.vy = -3.5
      }
    }
    if (input.pressed.a) this.swing()
  }

  private grab(i: number) {
    const t = this.towers[i]!
    this.mode = 'climb'
    this.tower = i
    this.col = Math.max(
      0,
      Math.min(t.cols - 1, Math.floor((this.x - t.x - 4) / CELL)),
    )
    this.row = 0
    this.climbWait = this.climbTicks
    this.placeOnTower()
    this.sound.play('blip')
  }

  private placeOnTower() {
    const t = this.towers[this.tower]!
    this.x = t.x + 4 + this.col * CELL + CELL / 2
    this.y = windowY(this.row, t) + CELL
  }

  private climb(input: InputFrame) {
    const t = this.towers[this.tower]
    if (!t || (!t.standing && !this.wanda)) {
      this.letGo()
      return
    }
    if (!t.standing) {
      if (!this.girder && this.row === 0) {
        this.mode = 'ground'
        this.y = GROUND
        this.tower = -1
        return
      }
      if (this.climbWait > 0) this.climbWait--
      else if (input.held.up && this.row < Math.min(t.rebuild, t.rows - 1)) {
        this.row++
        this.climbWait = this.climbTicks
      } else if (input.held.down) {
        if (this.row === 0) {
          this.mode = 'ground'
          this.y = GROUND
          this.tower = -1
          return
        }
        this.row--
        this.climbWait = this.climbTicks
      }
      this.placeOnTower()
      if (input.pressed.a || (input.held.a && this.fixCooldown === 0))
        this.swing()
      return
    }
    if (this.beamTicks > 0) {
      if (input.pressed.a) this.swing()
      return
    }
    if (this.climbWait > 0) {
      this.climbWait--
    } else {
      let moved = true
      if (input.held.up && this.row < t.rows - 1) this.row++
      else if (input.held.down) {
        if (this.row === 0) {
          this.mode = 'ground'
          this.y = GROUND
          return
        }
        this.row--
      } else if (input.held.left) {
        this.facing = -1
        if (this.col === 0) {
          if (this.tryTransport(-1)) return
          this.letGo()
          this.x -= 10
          return
        }
        this.col--
      } else if (input.held.right) {
        this.facing = 1
        if (this.col === t.cols - 1) {
          if (this.tryTransport(1)) return
          this.letGo()
          this.x += 10
          return
        }
        this.col++
      } else {
        moved = false
      }
      if (moved)
        this.climbWait = this.climbTicks * (this.pigeonTicks > 0 ? 2 : 1)
    }
    this.placeOnTower()
    if (input.pressed.a || (input.held.a && this.fixCooldown === 0)) {
      this.swing()
    }
  }

  private tryTransport(dir: -1 | 1) {
    const scene = sceneFor(this.level),
      from = this.tower,
      to = from + dir,
      target = this.towers[to],
      source = this.towers[from]
    if (!scene || !target?.standing || !source || this.row < source.rows - 2)
      return false
    if (!scene.lines && !scene.crane && !scene.transport) return false
    this.transport = {
      from,
      to,
      ticks: 40,
      row: Math.min(this.row, target.rows - 1),
      kind: scene.transport ?? (scene.lines ? 'line' : 'crane'),
    }
    this.sound.play('blip')
    return true
  }
  private updateTransport() {
    const ride = this.transport!,
      source = this.towers[ride.from]!,
      target = this.towers[ride.to]!
    if (!target.standing) {
      this.transport = null
      this.letGo()
      return
    }
    const progress = 1 - ride.ticks / 40
    this.x =
      source.x +
      source.width / 2 +
      (target.x + target.width / 2 - source.x - source.width / 2) * progress
    this.y =
      windowY(ride.row) +
      CELL -
      (source.rise ?? 0) * (1 - progress) -
      (target.rise ?? 0) * progress -
      Math.sin(progress * Math.PI) * (ride.kind === 'bridge' ? 0 : 18)
    if (--ride.ticks <= 0) {
      this.transport = null
      this.tower = ride.to
      this.row = ride.row
      this.col = Math.floor(target.cols / 2)
      this.placeOnTower()
      this.climbWait = 8
    }
  }
  private updateGirderDelivery() {
    if (
      !this.wanda ||
      this.boss ||
      this.girder ||
      this.crew.some((b) => b.girder)
    )
      return
    if (this.girderDrop) {
      if (this.towers[this.girderDrop.tower]?.standing) {
        this.girderDrop = null
        return
      }
      this.girderDrop.y = Math.min(GROUND - 4, this.girderDrop.y + 2)
      return
    }
    const tower = this.towers.findIndex((t) => !t.standing)
    if (tower < 0) return
    const t = this.towers[tower]!
    this.girderDrop = { tower, x: t.x + t.width / 2, y: 45 }
  }
  private rebuildTower(i: number) {
    const t = this.towers[i]
    if (!t || t.standing || !this.wanda) return
    if (!this.girder) {
      const d = this.girderDrop
      if (
        this.mode !== 'ground' ||
        !d ||
        d.tower !== i ||
        d.y < GROUND - 8 ||
        Math.abs(this.x - d.x) > 14
      )
        return
      this.girder = true
      this.girderDrop = null
      this.banner = {
        text: 'GIRDER COLLECTED',
        sub: 'CLIMB THE FRAME, A TO PLACE',
        ticks: 90,
      }
      this.sound.play('pickup')
      return
    }
    if (
      this.mode !== 'climb' ||
      this.tower !== i ||
      this.row !== Math.min(t.rebuild, t.rows - 1)
    )
      return
    this.girder = false
    t.rebuild++
    this.addScore(150, t.x + t.width / 2, this.y - 20)
    if (t.rebuild >= t.rows) {
      t.standing = true
      t.powered = false
      t.windows.fill(false)
      t.surprises.fill(null)
      t.stability = t.maxStability
      this.banner = {
        text: 'TOWER REBUILT!',
        sub: 'FIX THE NEW WINDOWS',
        ticks: 90,
      }
    } else {
      this.banner = {
        text: 'FLOOR REBUILT!',
        sub: 'FETCH ANOTHER GIRDER',
        ticks: 80,
      }
    }
    this.sound.play('pickup')
  }
  private renderTransport(g: CanvasRenderingContext2D) {
    const scene = sceneFor(this.level)
    if (!scene && !this.wanda) return
    for (let i = 0; scene && i < this.towers.length - 1; i++) {
      const a = this.towers[i]!,
        b = this.towers[i + 1]!
      if (!a.standing || !b.standing) continue
      const y = windowY(Math.min(a.rows, b.rows) - 2, a)
      g.strokeStyle = scene.lines ? RAMPS.cream[3] : RAMPS.steel[3]
      g.beginPath()
      g.moveTo(a.x + a.width, y)
      g.lineTo(b.x, y + 4 - (b.rise ?? 0) + (a.rise ?? 0))
      g.stroke()
      if (scene.transport === 'bridge') {
        bevel(g, a.x + a.width, y - 3, b.x - a.x - a.width, 7, RAMPS.sky, {
          depth: 1,
        })
      } else if (scene.transport === 'cable' || scene.transport === 'gondola') {
        const cx = (a.x + a.width + b.x) / 2 + Math.sin(this.tick / 60) * 7
        g.fillStyle = RAMPS.steel[3]
        g.fillRect(cx, y, 2, 8)
        bevel(
          g,
          cx - 8,
          y + 8,
          17,
          11,
          scene.transport === 'cable' ? RAMPS.gold : RAMPS.teal,
          { depth: 1 },
        )
      } else if (scene.crane) {
        g.fillStyle = RAMPS.gold[3]
        g.fillRect(a.x + a.width - 4, y - 13, b.x - a.x - a.width + 8, 4)
        g.fillRect(b.x - 4, y - 10, 2, 12)
      } else
        for (let j = 0; j < 3; j++) {
          g.fillStyle = [RAMPS.pink[3], RAMPS.teal[3], RAMPS.gold[3]][j]!
          g.fillRect(a.x + a.width + 5 + j * 10, y + 1, 7, 8)
        }
    }
    if (this.wanda)
      for (const t of this.towers)
        if (!t.standing) {
          drawText(
            g,
            'GIRDERS ' + t.rebuild + '/' + t.rows,
            t.x + t.width / 2,
            GROUND - 24,
            { align: 'center', color: RAMPS.gold[4], outline: INK },
          )
          for (let row = 0; row <= Math.min(t.rebuild, t.rows - 1); row++) {
            const y = windowY(row) + CELL
            g.fillStyle = RAMPS.steel[3]
            g.fillRect(t.x + 3, y - 3, t.width - 6, 3)
            g.fillRect(t.x + 4, y - CELL, 3, CELL)
            g.fillRect(t.x + t.width - 7, y - CELL, 3, CELL)
            g.strokeStyle = RAMPS.gold[2]
            g.beginPath()
            g.moveTo(t.x + 7, y - 3)
            g.lineTo(t.x + t.width - 7, y - CELL)
            g.stroke()
          }
        }
    if (this.girderDrop) {
      const d = this.girderDrop
      g.strokeStyle = RAMPS.steel[3]
      g.beginPath()
      g.moveTo(d.x, 35)
      g.lineTo(d.x, d.y)
      g.stroke()
      bevel(g, d.x - 9, d.y - 4, 18, 4, RAMPS.gold, { depth: 1 })
      drawText(g, 'GIRDER', d.x, d.y - 14, {
        align: 'center',
        color: RAMPS.gold[4],
        outline: INK,
      })
    }
    if (this.transport) {
      g.fillStyle = RAMPS.gold[3]
      g.fillRect(this.x - 10, this.y - 3, 20, 4)
    }
  }
  private letGo() {
    this.mode = 'fall'
    this.vy = 0
    this.fallFrom = this.y
    this.tower = -1
  }

  private fall() {
    this.vy = Math.min(5, this.vy + 0.3)
    this.y += this.vy
    if (this.y < GROUND) return
    this.y = GROUND
    this.mode = 'ground'
    // A long drop rattles Bolt's circuits.
    if (
      GROUND - this.fallFrom > CELL * 3 &&
      this.reserveGrace === 0 &&
      !this.absorbHit('hard-hat')
    ) {
      this.charge -= FALL_COST
      this.burst(this.x, GROUND, 8, '#94a3b8')
      this.sound.play('boom')
    }
  }

  /** A swing of the wrench: shoo a drone right beside Bolt, or fix a window. */
  private swing() {
    if (this.fixCooldown > 0) return
    this.fixCooldown = FIX_COOLDOWN
    this.punch = 8
    if (
      this.rascal &&
      Math.abs(this.rascal.x - this.x) < 26 &&
      Math.abs(this.rascal.y - (this.y - 14)) < 20
    ) {
      this.addScore(SHOO_POINTS, this.rascal.x, this.rascal.y - 12)
      this.rascal = null
      this.sound.play('pop')
      return
    }
    const drone = this.drones.find(
      (d) =>
        !d.leaving &&
        Math.abs(d.x - this.x) < 26 &&
        Math.abs(d.y - (this.y - 14)) < 18,
    )
    if (drone) {
      drone.leaving = this.runMode !== 'fixoff'
      drone.dir = drone.x < this.x ? -1 : 1
      drone.warn = 0
      if (this.runMode === 'fixoff') {
        const rivals = [this.parkedPrimary ?? this.captureCrew(), ...this.crew]
        const rival = rivals.find(
          (bot, seat) => seat !== this.activeSeat && bot.charge > 0,
        )
        if (rival) {
          drone.y = rival.y - 14
          drone.dir = rival.x > drone.x ? 1 : -1
          drone.flashed = false
        }
      }
      this.addScore(SHOO_POINTS, drone.x, drone.y - 8)
      this.fx.burst(drone.x, drone.y, this.fxRng, {
        count: 6,
        colours: [RAMPS.teal[3], RAMPS.teal[4], '#ffffff'],
      })
      this.sound.play('pop')
      return
    }
    if (this.mode === 'ground' && this.wanda && !this.boss) {
      const i = this.towers.findIndex(
        (t) =>
          !t.standing &&
          Math.abs(this.x - (t.x + t.width / 2)) < t.width / 2 + 8,
      )
      if (i >= 0) {
        this.rebuildTower(i)
        return
      }
    }
    if (this.mode !== 'climb') return
    if (this.wanda && !this.towers[this.tower]?.standing && !this.boss) {
      this.rebuildTower(this.tower)
      return
    }
    if (this.boss) {
      this.fixBossTarget()
      return
    }
    this.repairWindow(this.row, this.col)
    if (this.crewKind === 2) {
      const t = this.towers[this.tower]
      if (t && t.cols > 1)
        this.repairWindow(
          this.row,
          this.col + (this.col === t.cols - 1 ? -1 : 1),
        )
    }
  }

  private repairWindow(row: number, col: number) {
    const t = this.towers[this.tower]!
    const index = row * t.cols + col
    if (!t.standing || row < 0 || row >= t.rows || col < 0 || col >= t.cols)
      return
    if (t.windows[index]) return
    if (
      sceneFor(this.level)?.special === 'marquee' &&
      t.kind === 'cinema' &&
      row === 0
    ) {
      if (col > this.marqueeNext) {
        this.sound.play('warn')
        return
      }
      this.marqueeNext = Math.max(this.marqueeNext, col + 1)
    }
    t.windows[index] = true
    this.crewFixes[this.activeSeat] = (this.crewFixes[this.activeSeat] ?? 0) + 1
    const surprise = t.surprises[index]
    t.surprises[index] = null
    this.fixChain =
      this.tick - this.lastFixTick <= this.chainWindow ? this.fixChain + 1 : 1
    this.lastFixTick = this.tick
    this.bestTownChain = Math.max(this.bestTownChain, this.fixChain)
    t.stability = Math.min(t.maxStability, t.stability + FIX_STEADY)
    const wx = t.x + 4 + col * CELL + CELL / 2
    const wy = windowY(row, t) + CELL / 2
    this.addScore(FIX_POINTS * Math.min(this.fixChain, 5), wx, wy - 8)
    if (surprise) {
      const reward = WINDOW_SURPRISE_REWARDS[surprise]
      const blocked =
        surprise === 'sparky-wire' && this.absorbHit('rubber-gloves')
      const delta = blocked ? 0 : reward.charge
      this.charge = Math.max(0, Math.min(this.maxCharge, this.charge + delta))
      if (surprise === 'grandpa')
        this.grandpas.push({ tower: this.tower, index, ticks: 90 })
      if (surprise === 'beehive')
        this.bees = this.bees.filter(
          (b) => b.tower !== this.tower || b.index !== index,
        )
      if (surprise === 'balloon')
        this.balloons.push({
          tower: this.tower,
          index,
          ticks: 480,
          x: wx,
          y: wy,
        })
      if (surprise === 'radio') {
        this.radioTicks = 300
        for (const d of this.drones)
          if (
            Math.abs(d.x - wx) < 85 &&
            Math.abs(d.y - wy) < 60 &&
            !d.leaving
          ) {
            d.leaving = true
            d.dir = d.x < wx ? -1 : 1
            d.warn = 0
          }
      }
      if (surprise === 'rascal-toolkit' && this.rascal?.tower === this.tower) {
        this.rascal = null
        this.sound.play('pop')
      }
      if (surprise === 'cake')
        for (let c = 0; c < t.cols; c++)
          this.fx.burst(t.x + 4 + c * CELL + CELL / 2, wy, this.fxRng, {
            count: 8,
            colours: [RAMPS.pink[3], RAMPS.gold[4], RAMPS.teal[3]],
          })
      if (surprise === 'sparky-wire')
        for (let c = 0; c < t.cols; c++)
          this.glints.push({
            x: t.x + 4 + c * CELL + CELL / 2,
            y: wy,
            life: 16,
          })
      if (surprise === 'toolbox') {
        const tool = toolboxTool(this.level, this.tower, index)
        if (this.tools.length < 3) {
          this.tools.push(tool)
          this.floaters.push({
            x: wx,
            y: wy - 38,
            text: REPAIR_TOOL_LABELS[tool],
            life: 65,
          })
        }
      }
      this.addScore(reward.points, wx, wy - 16)
      this.floaters.push({
        x: wx,
        y: wy - 30,
        text: reward.label,
        life: 55,
      })
      this.sound.play('extra')
    }
    if (this.fixChain >= 3) {
      this.floaters.push({
        x: wx,
        y: wy - 24,
        text: `${this.fixChain} FIX CHAIN!`,
        life: 45,
      })
    }
    const rowStart = row * t.cols
    if (t.windows.slice(rowStart, rowStart + t.cols).every(Boolean)) {
      this.addScore(ROW_BONUS, wx, wy - 24)
      this.floaters.push({ x: wx, y: wy - 35, text: 'FLOOR LIT!', life: 55 })
      this.charge = Math.min(this.maxCharge, this.charge + 3)
    }
    if (t.windows.every((fixed, i) => i % t.cols !== col || fixed)) {
      this.addScore(COLUMN_BONUS, wx, wy - 30)
      this.floaters.push({
        x: wx,
        y: wy - 42,
        text: 'ELEVATOR RUN!',
        life: 55,
      })
    }
    if (t.windows.every(Boolean)) {
      t.powered = true
      this.addScore(TOWER_BONUS, wx, wy - 36)
      this.charge = Math.min(this.maxCharge, this.charge + 10)
      this.banner = {
        text: 'ROOFTOP ONLINE!',
        sub: t.rooftop.toUpperCase().replaceAll('-', ' '),
        ticks: 90,
      }
      this.sound.play('extra')
    }
    this.burst(wx, wy, 6, '#fde68a')
    this.fx.burst(wx, wy, this.fxRng, { count: 8 })
    this.glints.push({ x: wx, y: wy, life: 16 })
    this.sound.play('pickup')
    if (this.kitten?.tower === this.tower && this.kitten.index === index) {
      this.kitten = null
      this.rescued++
      this.addScore(KITTEN_POINTS * this.level, wx, wy - 18)
      this.banner = { text: 'KITTEN RESCUED!', ticks: 70 }
      this.fx.burst(wx, wy - 4, this.fxRng, {
        count: 18,
        speed: 2.2,
        colours: [RAMPS.pink[3], RAMPS.pink[4], RAMPS.gold[4]],
      })
      this.sound.play('extra')
    } else if (this.rng() < 0.03) {
      this.charge = Math.min(this.maxCharge, this.charge + 12)
      this.floaters.push({ x: wx, y: wy - 18, text: 'CHARGE!', life: 40 })
      this.fx.burst(this.x, this.y - 30, this.fxRng, {
        count: 10,
        colours: [RAMPS.leaf[3], RAMPS.leaf[4], RAMPS.gold[4]],
      })
    }
  }

  private absorbHit(tool: RepairTool): boolean {
    if (this.protection !== tool) return false
    this.protection = null
    if (tool === 'hard-hat') this.reserveGrace = 45
    this.floaters.push({
      x: this.x,
      y: this.y - 36,
      text: 'PROTECTED!',
      life: 60,
    })
    this.sound.play('pop')
    return true
  }

  private activateTool() {
    const tool = this.tools[0]
    if (!tool) return
    if (
      (tool === 'super-wrench' || tool === 'rocket-boots') &&
      this.mode !== 'climb'
    ) {
      return
    }
    this.tools.shift()
    if (tool === 'super-wrench') {
      const tower = this.towers[this.tower]!
      const lastRow = Math.min(tower.rows - 1, this.row + 1)
      const lastCol = Math.min(tower.cols - 1, this.col + 1)
      for (let row = this.row; row <= lastRow; row++) {
        for (let col = this.col; col <= lastCol; col++) {
          this.repairWindow(row, col)
        }
      }
    } else if (tool === 'paint-roller') {
      this.rollerTicks = 300
    } else if (tool === 'rocket-boots') {
      const tower = this.towers[this.tower]!
      this.row = Math.min(tower.rows - 1, this.row + 3)
      this.placeOnTower()
      this.climbWait = this.climbTicks
    } else {
      this.protection = tool
    }
    this.sound.play('extra')
  }

  private chargeOut() {
    if (this.usedCrew) {
      this.charge = 0
      this.mode = 'ground'
      this.y = GROUND
      this.tower = -1
      this.transport = null
      this.girder = false
      return
    }
    this.lives--
    if (this.lives <= 0) {
      this.over = true
      this.banner = { text: 'OUT OF CHARGE', sub: 'GAME OVER', ticks: 9999 }
      this.sound.play('die')
      return
    }
    this.charge = this.maxCharge
    this.girder = false
    this.girderDrop = null
    this.transport = null
    this.mode = 'ground'
    this.x = 12
    this.y = GROUND
    this.vy = 0
    this.tower = -1
    this.reserveGrace = 120
    this.drones = []
    this.hazard = null
    this.bees = []
    this.rascal = null
    this.pigeonTicks = 0
    this.banner = {
      text: 'OIL BREAK!',
      sub: this.lives + ' ROBOTS LEFT',
      ticks: 120,
    }
    this.sound.play('start')
  }

  // --- towers -------------------------------------------------------------------

  private updateTowers() {
    for (const [i, t] of this.towers.entries()) {
      if (t.dust > 0) t.dust--
      if (!t.standing) continue
      if (t.windows.every(Boolean)) continue
      if (--t.stability > 0) {
        if (t.stability === WOBBLE_AT) {
          this.sound.play('warn')
          this.banner = { text: 'A TOWER IS WOBBLING!', ticks: 80 }
        }
        continue
      }
      // Too long left broken: the tower comes down.
      t.standing = false
      t.powered = false
      t.rebuild = 0
      t.dust = 90
      this.burst(t.x + t.width / 2, GROUND - 20, 24, '#cbd5e1')
      this.sound.play('boom')
      this.banner = { text: 'TOWER DOWN!', sub: 'NOBODY HURT', ticks: 90 }
      if (this.kitten?.tower === i) this.kitten = null
      this.eachCrew(() => {
        if (this.charge <= 0) return
        this.charge -= TOWER_DOWN_COST
        if (this.mode === 'climb' && this.tower === i) {
          if (this.reserveGrace === 0 && !this.absorbHit('hard-hat'))
            this.charge -= COLLAPSE_COST
          this.letGo()
        }
      })
    }
  }

  private wobble(t: Tower): number {
    if (!t.standing || t.stability > WOBBLE_AT) return 0
    const strength = 1 - t.stability / WOBBLE_AT
    return Math.sin(this.tick / 3) * (1 + strength * 2)
  }

  private checkClear() {
    if (this.clear > 0) return
    const standing = this.towers.filter((t) => t.standing)
    const scene = sceneFor(this.level)
    if (
      scene?.special === 'lamps' &&
      this.townTick > scene.par &&
      this.towers.some((t) => t.kind === 'lighthouse' && !t.powered)
    )
      this.objectiveFailed = true
    if (
      scene?.special === 'bells' &&
      this.townTick > scene.par / 4 &&
      this.towers.some((t) => t.kind === 'clock' && !t.powered)
    )
      this.objectiveFailed = true
    if (
      scene?.special === 'pylons' &&
      this.townTick > scene.par &&
      this.towers.some((t) => t.kind === 'pylon' && !t.powered)
    )
      this.objectiveFailed = true
    if (
      scene?.special === 'marquee' &&
      this.townTick > scene.par &&
      this.marqueeNext < 3
    )
      this.objectiveFailed = true
    if (standing.some((t) => !t.windows.every(Boolean))) return
    if (this.runMode === 'fixoff') {
      this.finishFixOff()
      return
    }
    if (
      this.wanda &&
      this.towers.some((t) => !t.standing) &&
      (this.girder ||
        this.crew.some((b) => b.girder) ||
        (this.towers.some((t) => !t.standing && t.rebuild > 0) &&
          this.mode === 'climb'))
    )
      return
    const boss = bossForTown(this.level)
    if (!this.bossCleared && boss) {
      this.beginBoss(boss)
      return
    }
    const special = scene?.special
    const wonSpecial =
      !!special &&
      !this.objectiveFailed &&
      this.towers
        .filter(
          (t) =>
            t.kind ===
            (special === 'lamps'
              ? 'lighthouse'
              : special === 'bells'
                ? 'clock'
                : special === 'pylons'
                  ? 'pylon'
                  : 'cinema'),
        )
        .every((t) => t.powered)
    if (wonSpecial) this.addScore(2500, W / 2, 82)
    if (!this.demo && this.runMode === 'tour') {
      const town = repairTownForCity(this.level)
      const gold =
        standing.length === this.towers.length && !this.objectiveFailed
      this.postcards[town.id] = Math.max(
        this.postcards[town.id] ?? 0,
        gold ? 2 : 1,
      ) as 1 | 2
      this.letters = Math.min(999, this.letters + (gold ? 3 : 1))
      const medals = townMedals(
        standing.length === this.towers.length,
        this.bestTownChain,
        !!scene && this.townTick + this.bossTicks < scene.par,
      )
      if (medals) this.medals[town.id] = (this.medals[town.id] ?? 0) | medals
      this.keepTownAwards()
    }
    const bonus = 1000 * standing.length * this.level
    if (bonus) this.addScore(bonus, W / 2, 90)
    // A grateful city tops Bolt up for the next one.
    if (!this.usedCrew || this.charge > 0)
      this.charge = Math.min(this.maxCharge, this.charge + 10)
    this.clear = CLEAR_TICKS
    for (const t of standing) {
      this.fx.burst(t.x + t.width / 2, windowY(t.rows - 1), this.fxRng, {
        count: 14,
        speed: 2.4,
      })
    }
    this.drones = []
    this.kitten = null
    this.rascal = null
    this.bees = []
    this.balloons = []
    this.banner = {
      text: 'CITY REPAIRED!',
      sub: wonSpecial
        ? special === 'lamps'
          ? 'FERRIES SAFE!'
          : special === 'bells'
            ? 'BELLS RING!'
            : special === 'pylons'
              ? 'PASSENGERS SAFE!'
              : 'SHOWTIME!'
        : standing.length
          ? `${standing.length} TOWERS STANDING`
          : 'ON TO THE NEXT',
      ticks: CLEAR_TICKS,
    }
    if (this.runMode === 'postcard') {
      this.trialFinished = standing.length === this.towers.length
      const ticks = this.townTick + this.bossTicks
      if (this.trialFinished) this.recordTrial(ticks)
      this.banner = {
        text: this.trialFinished ? 'POSTCARD COMPLETE!' : 'TRIAL FAILED',
        sub: this.trialFinished
          ? (ticks / 60).toFixed(2) + ' SECONDS'
          : 'KEEP EVERY TOWER STANDING',
        ticks: CLEAR_TICKS,
      }
    }
    this.sound.play('level')
  }

  private hasRooftop(kind: RooftopKind): boolean {
    return this.towers.some(
      (tower) => tower.standing && tower.powered && tower.rooftop === kind,
    )
  }

  private updateRooftops() {
    if (this.tick % 240 === 0 && this.hasRooftop('roof-garden')) {
      this.eachCrew(() => {
        if (this.charge <= 0) return
        this.charge = Math.min(this.maxCharge, this.charge + 3)
        this.floaters.push({
          x: this.x,
          y: this.y - 36,
          text: 'GARDEN +3',
          life: 55,
        })
      })
    }
    if (this.tick % 300 === 0 && this.hasRooftop('water-tower')) {
      const weakest = this.towers
        .filter((tower) => tower.standing && !tower.powered)
        .sort((a, b) => a.stability - b.stability)[0]
      if (weakest) {
        weakest.stability = Math.min(
          weakest.maxStability,
          weakest.stability + 180,
        )
        this.floaters.push({
          x: weakest.x + weakest.width / 2,
          y: windowY(weakest.rows - 1),
          text: 'COOLED!',
          life: 60,
        })
      }
    }
    if (this.tick % 360 === 0 && this.hasRooftop('radio-mast')) {
      for (const drone of this.drones) {
        if (drone.leaving) continue
        drone.leaving = true
        drone.warn = 0
        this.burst(drone.x, drone.y, 5, RAMPS.teal[3])
      }
      this.sound.play('blip')
    }
  }

  private updateHazards(input: InputFrame) {
    if (!this.hazard) {
      if (--this.hazardTimer > 0) return
      this.hazard = repairHazardForCity(
        this.level,
        this.hazardStep++,
        this.towers.length,
        dayPhase(this.townTick, sceneFor(this.level)?.par ?? 3600) === 3,
      )
      this.hazardTimer = Math.round(
        (dayPhase(this.townTick, sceneFor(this.level)?.par ?? 3600) === 3
          ? 200
          : 280) * this.rushPressure,
      )
      if (this.hazard) this.sound.play('warn')
      return
    }
    const hazard = this.hazard
    if (--hazard.ticks > 0) return
    this.hazard = null
    if (hazard.kind === 'rascal') this.resolveHazard(hazard, input)
    else
      this.eachCrew((seat) =>
        this.resolveHazard(
          hazard,
          seat === 0 ? input : (this.crewInputs[seat] ?? emptyInput()),
        ),
      )
  }

  private resolveHazard(hazard: RepairHazard, input: InputFrame) {
    if (this.charge <= 0 && hazard.kind !== 'rascal') return
    const target = this.towers[hazard.tower]
    if (!target || !target.standing || this.reserveGrace > 0) return
    if (
      hazard.kind === 'goat' ||
      hazard.kind === 'runaway-cart' ||
      hazard.kind === 'mud-slide'
    ) {
      if (
        this.y > GROUND - 12 &&
        this.mode !== 'climb' &&
        !this.absorbHit('hard-hat')
      ) {
        this.charge -= hazard.kind === 'mud-slide' ? 8 : 12
        this.x = Math.max(10, Math.min(W - 10, this.x + hazard.dir * 22))
        this.letGo()
        this.vy = -2
        this.sound.play('boom')
      }
    } else if (hazard.kind === 'lightning') {
      const tallest = this.towers.reduce((a, b) =>
        a.rows + (a.rise ?? 0) / CELL >= b.rows + (b.rise ?? 0) / CELL ? a : b,
      )
      if (
        this.mode === 'climb' &&
        this.towers[this.tower] === tallest &&
        this.row >= tallest.rows - 2 &&
        !this.absorbHit('umbrella')
      ) {
        this.charge -= 18
        this.letGo()
        this.sound.play('boom')
      }
    } else if (hazard.kind === 'searchlight') {
      if (
        this.mode === 'climb' &&
        this.tower === hazard.tower &&
        this.col === hazard.col % target.cols &&
        !this.absorbHit('umbrella')
      ) {
        this.beamTicks = 100
        this.charge -= 5
        this.sound.play('warn')
      }
    } else if (hazard.kind === 'wave') {
      if (this.mode === 'ground' && !this.absorbHit('hard-hat')) {
        this.charge -= 10
        this.x = Math.max(10, Math.min(W - 10, this.x + hazard.dir * 24))
        this.sound.play('boom')
      }
    } else if (hazard.kind === 'flowerpot') {
      const col = hazard.col % target.cols
      const row = Math.min(target.rows - 1, hazard.row)
      if (
        this.mode === 'climb' &&
        this.tower === hazard.tower &&
        this.col === col &&
        this.row <= row &&
        !target.windows[row * target.cols + col] &&
        !this.absorbHit('hard-hat')
      ) {
        this.charge -= 8
        this.letGo()
        this.sound.play('boom')
      }
    } else if (hazard.kind === 'rascal') {
      const fixed = target.windows.findIndex(Boolean)
      if (fixed >= 0) {
        this.rascal = {
          tower: hazard.tower,
          index: fixed,
          ticks: 180,
          x: target.x + target.width / 2,
          y: windowY(Math.floor(fixed / target.cols)) + CELL / 2 - 30,
        }
        this.sound.play('warn')
      }
    } else if (hazard.kind === 'gust') {
      if (input.held.down || this.crewKind === 2) return
      if (this.mode === 'climb' && this.tower === hazard.tower) {
        const next = this.col + hazard.dir * (this.crewKind === 1 ? 2 : 1)
        if (next < 0 || next >= target.cols) {
          this.letGo()
        } else {
          this.col = next
          this.placeOnTower()
        }
        this.sound.play('boom')
      } else if (this.mode === 'ground') {
        this.x = Math.max(10, Math.min(W - 10, this.x + hazard.dir * 20))
      }
    } else if (
      hazard.kind === 'gull-flock' &&
      this.mode === 'climb' &&
      this.tower === hazard.tower &&
      this.col === hazard.col % target.cols
    ) {
      if (!this.absorbHit('hard-hat')) {
        this.row = Math.max(0, this.row - (this.crewKind === 1 ? 3 : 2))
        this.placeOnTower()
        this.charge -= 6
        this.sound.play('boom')
      }
    } else if (
      hazard.kind === 'pigeon' &&
      this.mode === 'climb' &&
      this.tower === hazard.tower
    ) {
      this.pigeonTicks = 300
      this.pigeonWiggles = 0
      this.pigeonDirection = 0
      this.floaters.push({
        x: this.x,
        y: this.y - 36,
        text: 'PIGEONS!',
        life: 50,
      })
    } else if (
      hazard.kind === 'paparazzi-blimp' &&
      this.mode === 'climb' &&
      this.row === hazard.row
    ) {
      if (!this.absorbHit('umbrella')) {
        this.charge -= 12
        this.letGo()
        this.sound.play('shoot')
      }
    }
  }

  // Window actors have visible tells and finite lifetimes; no cosmetic RNG.
  private updateWindowActors(input: InputFrame, advance = true) {
    if (advance && this.radioTicks > 0) this.radioTicks--
    if (this.pigeonTicks > 0) {
      this.pigeonTicks--
      const dir = input.pressed.left ? -1 : input.pressed.right ? 1 : 0
      if (dir && dir !== this.pigeonDirection) {
        this.pigeonDirection = dir
        this.pigeonWiggles++
      }
      if (this.pigeonWiggles >= 4) {
        this.pigeonTicks = 0
        this.climbWait = 0
        this.sound.play('pop')
      }
    }
    if (this.mode === 'climb' && this.towers[this.tower]?.standing) {
      const t = this.towers[this.tower]!
      const index = this.row * t.cols + this.col
      const key = this.tower + ':' + index
      for (const off of [-1, 1]) {
        const near = index + off
        if (
          near >= 0 &&
          near < t.windows.length &&
          Math.floor(near / t.cols) === this.row &&
          t.surprises[near] === 'grumpy'
        ) {
          const k = this.tower + ':' + near
          const waited = (this.neighbourWait.get(k) ?? 0) + 1
          this.neighbourWait.set(k, waited)
          if (waited === 75 && !t.windows[index]) {
            this.climbWait = Math.max(this.climbWait, 45)
            this.floaters.push({
              x: this.x,
              y: this.y - 35,
              text: 'GRUMPY SLAM!',
              life: 50,
            })
            this.sound.play('warn')
          }
        }
      }
      if (t.surprises[index] === 'leaky-pipe' && !this.pipes.has(key)) {
        this.pipes.add(key)
        this.col =
          t.cols === 1
            ? 0
            : this.col === t.cols - 1
              ? this.col - 1
              : this.col + 1
        this.placeOnTower()
        this.floaters.push({
          x: this.x,
          y: this.y - 30,
          text: 'PIPE SPRAY!',
          life: 45,
        })
        this.sound.play('warn')
      }
      if (
        t.surprises[index] === 'beehive' &&
        !this.bees.some((b) => b.tower === this.tower && b.index === index)
      ) {
        this.bees.push({
          tower: this.tower,
          index,
          ticks: 300,
          x: this.x,
          y: this.y - 14,
          sting: 60,
        })
        this.sound.play('warn')
      }
    }
    for (const actor of this.grandpas) {
      if (actor.ticks > 0) {
        if (advance) actor.ticks--
        continue
      }
      if (
        this.mode === 'climb' &&
        this.tower === actor.tower &&
        this.row * (this.towers[actor.tower]?.cols ?? 3) + this.col ===
          actor.index &&
        this.tools.length < 3
      ) {
        const tool = toolboxTool(this.level, actor.tower, actor.index)
        this.tools.push(tool)
        actor.ticks = -1
        this.floaters.push({
          x: this.x,
          y: this.y - 35,
          text: REPAIR_TOOL_LABELS[tool],
          life: 65,
        })
        this.sound.play('pickup')
      }
    }
    this.grandpas = this.grandpas.filter(
      (a) => a.ticks >= 0 && this.towers[a.tower]?.standing,
    )
    for (const bee of this.bees) {
      if (advance) {
        bee.ticks--
        const bots = [this.captureCrew(), ...this.crew].filter(
          (bot) => bot.charge > 0,
        )
        const target = bots.sort(
          (a, b) =>
            Math.hypot(a.x - bee.x, a.y - 20 - bee.y) -
            Math.hypot(b.x - bee.x, b.y - 20 - bee.y),
        )[0]
        if (target) {
          bee.x += (target.x - bee.x) * 0.035
          bee.y += (target.y - 20 - bee.y) * 0.035
        }
        bee.sting--
      }
      if (
        bee.sting <= 0 &&
        Math.hypot(bee.x - this.x, bee.y - (this.y - 20)) < 15
      ) {
        bee.sting = 60
        if (!this.reserveGrace && !this.absorbHit('hard-hat')) this.charge -= 2
      }
    }
    this.bees = this.bees.filter(
      (b) =>
        b.ticks > 0 &&
        this.towers[b.tower]?.standing &&
        !this.towers[b.tower]!.windows[b.index],
    )
    for (const balloon of this.balloons) {
      const t = this.towers[balloon.tower]
      if (advance) balloon.ticks--
      if (!t?.standing) {
        balloon.ticks = 0
        continue
      }
      const top = windowY(t.rows - 1) - 5
      if (advance) balloon.y = Math.max(top, balloon.y - 0.65)
      if (
        this.mode === 'climb' &&
        this.tower === balloon.tower &&
        this.row === t.rows - 1 &&
        Math.abs(this.x - balloon.x) < 17 &&
        balloon.y <= top + 12
      ) {
        this.addScore(650, balloon.x, balloon.y - 10)
        this.floaters.push({
          x: balloon.x,
          y: balloon.y - 20,
          text: 'BALLOON CAUGHT!',
          life: 60,
        })
        balloon.ticks = 0
        this.sound.play('extra')
      }
    }
    this.balloons = this.balloons.filter((b) => b.ticks > 0)
    const rascal = this.rascal
    if (rascal && advance) {
      const t = this.towers[rascal.tower]
      if (!t?.standing) {
        this.rascal = null
        return
      }
      const x = t.x + 4 + (rascal.index % t.cols) * CELL + CELL / 2,
        y = windowY(Math.floor(rascal.index / t.cols)) + CELL / 2
      rascal.x += (x - rascal.x) * 0.035
      rascal.y += (y - rascal.y) * 0.035
      if (--rascal.ticks <= 0) {
        if (t.windows[rascal.index]) {
          t.windows[rascal.index] = false
          t.powered = false
          t.surprises[rascal.index] = null
          t.stability = Math.max(t.stability, 240)
          this.floaters.push({ x, y: y - 12, text: 'RASCAL!', life: 60 })
        }
        this.rascal = null
      }
    }
  }

  // --- drones and kittens ---------------------------------------------------------

  private updateDrones() {
    if (--this.droneTimer <= 0) {
      this.droneTimer = Math.round(
        levelCurve(this.level, RAMPAGE_CURVES.droneEvery) * this.rushPressure,
      )
      if (
        this.drones.length <
        Math.floor(levelCurve(this.level, RAMPAGE_CURVES.maxDrones))
      ) {
        const dir = this.rng() < 0.5 ? 1 : -1
        const row = Math.floor(this.rng() * 8)
        this.drones.push({
          x: dir === 1 ? -12 : W + 12,
          y: Math.max(30, windowY(row) + 4),
          dir,
          speed:
            levelCurve(this.level, RAMPAGE_CURVES.droneSpeed) *
            (0.8 + this.rng() * 0.4),
          warn: 0,
          flashed: false,
          leaving: false,
        })
      }
    }
    for (const d of this.drones) {
      if (d.warn > 0) {
        // Hovering, lining up the shot.
        if (--d.warn === 0) this.flash(d)
        continue
      }
      d.x += d.dir * (d.leaving ? d.speed * 2.5 : d.speed)
      if (d.leaving) d.y -= 0.6
      const aimed = [this.captureCrew(), ...this.crew].some((bot) => {
        const ahead = (bot.x - d.x) * d.dir
        return (
          bot.charge > 0 &&
          Math.abs(d.y - (bot.y - 14)) < 14 &&
          ahead > 20 &&
          ahead < 90
        )
      })
      if (!d.flashed && !d.leaving && aimed) {
        d.warn = this.hasRooftop('billboard') ? 75 : 40
        this.sound.play('warn')
      }
    }
    this.drones = this.drones.filter(
      (d) => d.x > -30 && d.x < W + 30 && d.y > -20,
    )
  }

  private flash(d: Drone) {
    d.flashed = true
    this.burst(d.x, d.y, 10, '#ffffff')
    this.flashes.push({ x: d.x + d.dir * 6, y: d.y, life: 14 })
    this.sound.play('shoot')
    this.eachCrew(() => this.flashCrew(d))
  }

  private flashCrew(d: Drone) {
    if (this.charge <= 0) return
    const sameHeight = Math.abs(d.y - (this.y - 14)) < 16
    const ahead = (this.x - d.x) * d.dir
    if (sameHeight && ahead > 0 && ahead < 110) {
      if (this.reserveGrace > 0 || this.absorbHit('umbrella')) return
      this.charge -= DAZZLE_COST
      this.floaters.push({
        x: this.x,
        y: this.y - 36,
        text: 'DAZZLED!',
        life: 40,
      })
      if (this.mode === 'climb') this.letGo()
    }
  }

  private updateKitten() {
    if (this.kitten) {
      if (--this.kitten.ticks <= 0) this.kitten = null
      return
    }
    if (--this.kittenTimer > 0) return
    this.kittenTimer = 500 + Math.floor(this.rng() * 300)
    const spots: Array<{ tower: number; index: number }> = []
    this.towers.forEach((t, tower) => {
      if (!t.standing) return
      t.windows.forEach((fixed, index) => {
        if (!fixed && Math.floor(index / t.cols) >= 2)
          spots.push({ tower, index })
      })
    })
    if (!spots.length) return
    const spot = spots[Math.floor(this.rng() * spots.length)]!
    this.kitten = { ...spot, ticks: 60 * 9 }
  }

  // --- scoring and effects ----------------------------------------------------

  private addScore(points: number, x: number, y: number) {
    if (this.demo) return
    this.score += points
    this.floaters.push({ x, y, text: String(points), life: 40 })
  }

  private burst(x: number, y: number, count: number, color: string) {
    for (let i = 0; i < count; i++) {
      const a = this.rng() * Math.PI * 2
      const s = 0.5 + this.rng() * 1.6
      this.particles.push({
        x,
        y,
        vx: Math.cos(a) * s,
        vy: Math.sin(a) * s - 0.4,
        life: 18 + Math.floor(this.rng() * 16),
        color,
      })
    }
  }

  private updateEffects() {
    this.fx.update()
    this.prevX = this.x
    for (const e of this.glints) e.life--
    this.glints = this.glints.filter((e) => e.life > 0)
    for (const e of this.flashes) e.life--
    this.flashes = this.flashes.filter((e) => e.life > 0)
    for (const p of this.particles) {
      p.x += p.vx
      p.y += p.vy
      p.vy += 0.05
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
    if (
      this.rascal &&
      Math.abs(this.rascal.x - this.x) < 26 &&
      Math.abs(this.rascal.y - (this.y - 14)) < 20 &&
      this.fixCooldown === 0
    ) {
      frame.pressed.a = true
      return frame
    }
    if (this.boss) {
      const p = this.bossTargets[0]
      if (!p) return frame
      const t = this.towers[p.tower]!
      if (this.mode === 'climb' && this.tower === p.tower) {
        if (this.row < p.row) held.up = true
        else if (this.row > p.row) held.down = true
        else if (this.col < p.col) held.right = true
        else if (this.col > p.col) held.left = true
        else if (this.fixCooldown === 0) frame.pressed.a = true
      } else if (this.mode === 'climb') held.down = true
      else if (this.mode === 'ground') {
        const x = t.x + t.width / 2
        if (Math.abs(x - this.x) > 5) held[x > this.x ? 'right' : 'left'] = true
        else held.up = true
      }
      return frame
    }
    if (this.tools.length && this.fixCooldown === 0) {
      frame.pressed.b = true
    }
    // Shoo a drone that's lining up a shot nearby.
    const threat = this.drones.find(
      (d) =>
        !d.leaving &&
        !d.flashed &&
        Math.abs(d.x - this.x) < 26 &&
        Math.abs(d.y - (this.y - 14)) < 18,
    )
    if (threat && this.fixCooldown === 0) {
      frame.pressed.a = true
      return frame
    }
    const warned = this.drones.find(
      (d) => d.warn > 0 && Math.abs(d.y - (this.y - 14)) < 16,
    )
    if (this.mode === 'climb') {
      const t = this.towers[this.tower]!
      if (warned) {
        // Climb out of the flash's line.
        if (this.row < t.rows - 1) held.up = true
        else held.down = true
        return frame
      }
      const here = this.row * t.cols + this.col
      if (
        sceneFor(this.level)?.special === 'marquee' &&
        t.kind === 'cinema' &&
        this.marqueeNext < 3 &&
        !t.windows[this.marqueeNext]
      ) {
        if (this.row > 0) held.down = true
        else if (this.col < this.marqueeNext) held.right = true
        else if (this.col > this.marqueeNext) held.left = true
        else if (this.fixCooldown === 0) frame.pressed.a = true
        return frame
      }
      if (!t.windows[here]) {
        if (this.fixCooldown === 0) frame.pressed.a = true
        return frame
      }
      // Head for the nearest broken window on this tower.
      let best = -1
      let bestDist = Infinity
      t.windows.forEach((fixed, index) => {
        if (fixed) return
        const r = Math.floor(index / t.cols)
        const c = index % t.cols
        const dist = Math.abs(r - this.row) * 1.2 + Math.abs(c - this.col)
        if (dist < bestDist) {
          bestDist = dist
          best = index
        }
      })
      if (best < 0) {
        held.down = true
        return frame
      }
      const r = Math.floor(best / t.cols)
      const c = best % t.cols
      if (r > this.row) held.up = true
      else if (r < this.row) held.down = true
      else if (c > this.col) held.right = true
      else if (c < this.col) held.left = true
      return frame
    }
    if (this.mode === 'ground') {
      // Walk to the shakiest tower that still needs work and climb it.
      const target = this.towers
        .filter((t) => t.standing && !t.windows.every(Boolean))
        .sort((a, b) => a.stability - b.stability)[0]
      if (!target) return frame
      const mid = target.x + target.width / 2
      if (Math.abs(mid - this.x) > 6) {
        if (mid > this.x) held.right = true
        else held.left = true
      } else {
        held.up = true
      }
    }
    return frame
  }

  // --- render -------------------------------------------------------------------

  render(g: CanvasRenderingContext2D) {
    this.renderSky(g)
    if (this.menuOpen) {
      this.renderTourMenu(g)
      return
    }
    this.towers.forEach((t, i) => this.renderTower(g, t, i))
    this.renderTransport(g)
    this.renderStreet(g)
    for (const gl of this.glints) {
      const k = gl.life / 16
      glow(g, gl.x, gl.y, 10 + (1 - k) * 12, RAMPS.gold[3], 0.7 * k)
    }
    for (const d of this.drones) this.renderDrone(g, d)
    this.renderHazard(g)
    this.renderWindowActors(g)
    if (this.boss) this.renderBoss(g)
    for (const f of this.flashes) {
      const k = f.life / 14
      glow(g, f.x, f.y, 14 + (1 - k) * 46, '#ffffff', 0.9 * k)
      g.save()
      g.globalCompositeOperation = 'lighter'
      g.globalAlpha = k
      g.fillStyle = RAMPS.gold[4]
      const arm = Math.round(6 + (1 - k) * 14)
      g.fillRect(Math.round(f.x) - arm, Math.round(f.y), arm * 2 + 1, 1)
      g.fillRect(Math.round(f.x), Math.round(f.y) - arm, 1, arm * 2 + 1)
      g.restore()
    }
    this.eachCrew(() => this.renderBolt(g))
    for (const p of this.particles) {
      g.globalAlpha = Math.max(0, Math.min(1, p.life / 24))
      const px = Math.round(p.x) - 1
      const py = Math.round(p.y) - 1
      g.fillStyle = INK
      g.fillRect(px, py, 3, 3)
      g.fillStyle = p.color
      g.fillRect(px, py, 2, 2)
    }
    g.globalAlpha = 1
    this.fx.render(g)
    for (const f of this.floaters) {
      drawText(g, f.text, f.x, f.y, {
        align: 'center',
        color:
          f.text === 'DAZZLED!'
            ? '#ffffff'
            : f.text === 'CHARGE!'
              ? RAMPS.leaf[3]
              : RAMPS.gold[3],
        outline: INK,
      })
    }
    vignette(g, W, H, 0.3)
    this.renderHud(g)
    if (this.credits) this.renderCredits(g)
  }

  private renderCredits(g: CanvasRenderingContext2D) {
    hudPanel(g, 18, 42, W - 36, 161, RAMPS.purple)
    drawText(
      g,
      this.trueEnding ? 'THE GOLDEN SUNRISE' : 'THE BIG FIX TOUR COMPLETE',
      W / 2,
      54,
      { scale: 2, align: 'center', color: RAMPS.gold[4], outline: INK },
    )
    for (let i = 0; i < 5; i++) {
      const x = 55 + i * 52
      const n = REPAIR_TOWNS.slice(i * 5, i * 5 + 5).filter(
        (t) => this.postcards[t.id] === 2,
      ).length
      bevel(g, x - 18, 83, 36, 35, n === 5 ? RAMPS.gold : RAMPS.steel, {
        depth: 2,
      })
      for (let j = 0; j < 3; j++)
        bevel(g, x - 12 + j * 9, 108 - j * 4, 6, 8 + j * 4, RAMPS.sky, {
          depth: 1,
        })
      drawText(g, n + '/5', x, 124, {
        align: 'center',
        color: RAMPS.gold[4],
        outline: INK,
      })
    }
    drawText(
      g,
      this.trueEnding
        ? 'EVERY TOWN SHINES!'
        : 'THE ROBOTS BROUGHT BACK THE LIGHT',
      W / 2,
      145,
      { align: 'center', color: RAMPS.cream[4], outline: INK },
    )
    drawText(g, 'A KIND ROBOTS ARCADE GAME', W / 2, 165, {
      align: 'center',
      color: RAMPS.teal[4],
      outline: INK,
    })
    drawText(g, 'ENCORE TOUR UNLOCKED', W / 2, 188, {
      align: 'center',
      color: RAMPS.gold[4],
      outline: INK,
    })
  }

  private renderSky(g: CanvasRenderingContext2D) {
    // A painted region sky (kr-arcade t-192) in place of the banded dusk and the code skyline; the
    // town clock still dims it toward night, with stars, and the clouds still drift across.
    const painted = PAINTED_SKIES[repairTownForCity(this.level).region]
    if (painted && paintedPlate(painted)) {
      drawPainted(g, painted, 0, 0, W, GROUND, () => {}, { fit: 'cover' })
      const scene = sceneFor(this.level)
      const phase = scene ? dayPhase(this.townTick, scene.par) : 0
      if (phase > 0) {
        g.fillStyle = rgba('#15162f', phase * 0.18)
        g.fillRect(0, 0, W, GROUND)
      }
      if (phase >= 2) drawStars(g, STARS, this.tick)
      for (const c of CLOUDS) {
        const span = W + 80
        const x = ((((c.x + this.tick * c.speed) % span) + span) % span) - 40
        drawCloud(g, Math.round(x), c.y, c.size, DUSK_CLOUD)
      }
      return
    }
    // Dusk after the storm, banded the HDMA way, with the sun going down behind a
    // rainbow; painted once.
    cachedLayer(g, 'repair-rampage-sky', W, H, (k) => {
      bandedGradient(k, 0, 0, W, GROUND, SKY_STOPS, 4)
      glow(k, SUN.x, SUN.y, SUN.r * 2.6, RAMPS.gold[3], 0.45)
      k.save()
      k.globalAlpha = 0.2
      k.lineWidth = 3
      RAINBOW.forEach((c, i) => {
        k.strokeStyle = c
        k.beginPath()
        k.arc(W / 2, GROUND + 40, 190 - i * 3, Math.PI, 0)
        k.stroke()
      })
      k.restore()
      // A striped setting sun: solid on top, slatted toward the horizon.
      for (let dy = -SUN.r; dy <= SUN.r; dy++) {
        const lower = dy > 4
        if (lower && (dy + 40) % 7 < Math.min(4, 1 + Math.floor(dy / 7))) {
          continue
        }
        const half = Math.round(Math.sqrt(SUN.r * SUN.r - dy * dy))
        const t = (dy + SUN.r) / (SUN.r * 2)
        k.fillStyle =
          t < 0.2
            ? RAMPS.gold[4]
            : t < 0.45
              ? RAMPS.gold[3]
              : t < 0.7
                ? RAMPS.rust[3]
                : RAMPS.pink[2]
        k.fillRect(SUN.x - half, SUN.y + dy, half * 2, 1)
      }
    })
    const scene = sceneFor(this.level)
    if (scene) {
      const phase = dayPhase(this.townTick, scene.par)
      const sky = scene.sky.map((c) => mix(c, '#15162f', phase * 0.23))
      bandedGradient(g, 0, 0, W, GROUND, sky, 4)
      glow(
        g,
        30 + phase * 85,
        phase === 3 ? 45 : 80,
        phase === 3 ? 16 : 38,
        phase === 3 ? RAMPS.cream[4] : RAMPS.gold[3],
        0.45,
      )
    }
    if (!scene || dayPhase(this.townTick, scene.par) >= 2)
      drawStars(g, STARS, this.tick)
    for (const c of CLOUDS) {
      const span = W + 80
      const x = ((((c.x + this.tick * c.speed) % span) + span) % span) - 40
      drawCloud(g, Math.round(x), c.y, c.size, DUSK_CLOUD)
    }
    cachedLayer(g, 'repair-rampage-skyline', W, H, (k) => {
      // Far skyline: hazy violet blocks with the odd lit window.
      for (const b of FAR_SKYLINE) {
        const rand = backdropRng(b.seed)
        const top = GROUND - b.h
        k.fillStyle = '#5a2c7c'
        k.fillRect(b.x, top, b.w, b.h)
        k.fillStyle = '#7a3e94'
        k.fillRect(b.x, top, 2, b.h)
        k.fillRect(b.x, top, b.w, 1)
        for (let y = top + 4; y < GROUND - 4; y += 4) {
          for (let x = b.x + 3; x < b.x + b.w - 2; x += 3) {
            if (rand() < 0.16) {
              k.fillStyle = rand() < 0.5 ? RAMPS.gold[2] : RAMPS.rust[3]
              k.fillRect(x, y, 1, 2)
            }
          }
        }
      }
      // A band of haze between the layers.
      for (let i = 0; i < 4; i++) {
        k.fillStyle = rgba(RAMPS.pink[2], 0.07)
        k.fillRect(0, GROUND - 40 + i * 10, W, 40 - i * 10)
      }
      // Near skyline: darker, rim-lit, with rows of lit flats and rooftop kit.
      for (const b of NEAR_SKYLINE) {
        const rand = backdropRng(b.seed)
        const top = GROUND - b.h
        k.fillStyle = RAMPS.night[2]
        k.fillRect(b.x, top, b.w, b.h)
        k.fillStyle = RAMPS.night[3]
        k.fillRect(b.x, top, 2, b.h)
        k.fillStyle = RAMPS.purple[1]
        k.fillRect(b.x, top, b.w, 1)
        k.fillStyle = RAMPS.night[1]
        k.fillRect(b.x + b.w - 2, top, 2, b.h)
        if (rand() < 0.4) {
          // A water tower on the roof.
          const wx = b.x + 4 + Math.floor(rand() * Math.max(1, b.w - 12))
          k.fillStyle = RAMPS.night[2]
          k.fillRect(wx, top - 7, 6, 5)
          k.fillRect(wx + 1, top - 2, 1, 2)
          k.fillRect(wx + 4, top - 2, 1, 2)
          k.fillStyle = RAMPS.night[3]
          k.fillRect(wx, top - 8, 6, 1)
        }
        for (let y = top + 4; y < GROUND - 3; y += 5) {
          for (let x = b.x + 4; x < b.x + b.w - 4; x += 4) {
            const lit = rand() < 0.3
            k.fillStyle = lit ? RAMPS.gold[3] : RAMPS.night[1]
            k.fillRect(x, y, 2, 2)
            if (lit) {
              k.fillStyle = RAMPS.gold[2]
              k.fillRect(x, y + 1, 2, 1)
            }
          }
        }
      }
    })
    for (const b of BEACONS) {
      if (Math.floor((this.tick + b.phase) / 30) % 2) continue
      glow(g, b.x, b.y, 5, RAMPS.ember[2], 0.8)
      g.fillStyle = RAMPS.ember[3]
      g.fillRect(b.x, b.y, 1, 1)
    }
  }

  private renderTower(g: CanvasRenderingContext2D, t: Tower, i: number) {
    const ramp =
      sceneFor(this.level)?.palette ?? TOWER_RAMPS[i % TOWER_RAMPS.length]!
    if (!t.standing) {
      // Shored-up rubble, and the dust cloud of the fall settling over it.
      for (const r of RUBBLE.filter((r) => r.dx + r.w <= t.width)) {
        bevel(g, t.x + r.dx, GROUND + r.dy, r.w, r.h, ramp, {
          depth: 1,
        })
      }
      g.fillStyle = BROKEN_PALETTE.c
      for (const r of RUBBLE.filter((r) => r.dx + r.w <= t.width))
        g.fillRect(t.x + r.dx + 2, GROUND + r.dy + 1, 2, 1)
      if (t.dust > 0) {
        const k = t.dust / 90
        g.save()
        g.globalAlpha = k * 0.85
        const grow = (1 - k) * 14
        drawCloud(
          g,
          t.x + t.width / 2,
          GROUND - 14 - grow,
          12 + grow / 2,
          RAMPS.steel,
        )
        drawCloud(g, t.x + 8, GROUND - 6 - grow / 2, 7 + grow / 3, RAMPS.steel)
        drawCloud(
          g,
          t.x + t.width - 8,
          GROUND - 6 - grow / 2,
          7 + grow / 3,
          RAMPS.steel,
        )
        g.restore()
      }
      return
    }
    const sway = Math.round(this.wobble(t))
    const top = windowY(t.rows - 1, t) - 6
    const height = GROUND - top
    g.save()
    g.translate(sway, 0)
    // The facade: a lit block with a cornice, a dark plinth and floor ledges.
    bevel(g, t.x, top, t.width, height, ramp, { depth: 3 })
    bevel(g, t.x - 2, top - 4, t.width + 4, 5, ramp, { depth: 1 })
    g.fillStyle = ramp[0]
    g.fillRect(t.x + 1, GROUND - 4, t.width - 2, 4)
    g.fillStyle = ramp[1]
    g.fillRect(t.x + 1, GROUND - 5, t.width - 2, 1)
    for (let row = 0; row < t.rows; row++) {
      const ly = windowY(row, t) - 2
      g.fillStyle = ramp[3]
      g.fillRect(t.x + 3, ly, t.width - 6, 1)
      g.fillStyle = ramp[1]
      g.fillRect(t.x + 3, ly + 1, t.width - 6, 1)
    }
    // The rooftop mast and its blinking beacon.
    const mx = t.x + t.width / 2 - 1
    g.fillStyle = INK
    g.fillRect(mx - 1, top - 13, 4, 10)
    g.fillStyle = RAMPS.steel[3]
    g.fillRect(mx, top - 12, 1, 9)
    g.fillStyle = RAMPS.steel[1]
    g.fillRect(mx + 1, top - 12, 1, 9)
    const beacon = Math.floor(this.tick / 20) % 2
    if (beacon) glow(g, mx + 1, top - 14, 9, RAMPS.ember[2], 0.8)
    shadedOrb(g, mx + 1, top - 14, 2, beacon ? RAMPS.ember : RAMPS.rust, {
      glint: false,
    })
    if (t.powered) {
      const labels: Record<RooftopKind, string> = {
        billboard: '!',
        'water-tower': 'W',
        'radio-mast': 'R',
        lighthouse: 'L',
        'roof-garden': '+',
      }
      glow(g, mx + 1, top - 16, 12, RAMPS.leaf[3], 0.7)
      drawText(g, labels[t.rooftop], mx - 1, top - 23, {
        color: RAMPS.leaf[4],
        outline: INK,
      })
    }
    if (t.kind === 'lighthouse') {
      bevel(g, mx - 7, top - 11, 15, 9, RAMPS.gold, { depth: 1 })
      if (t.powered) {
        glow(g, mx, top - 8, 28, RAMPS.gold[4], 0.7)
        g.fillStyle = rgba(RAMPS.gold[4], 0.25)
        g.fillRect(mx + 6, top - 10, 45, 5)
      }
    }
    if (t.kind === 'chimney') {
      bevel(g, t.x + 6, top - 18, 9, 18, ramp, { depth: 1 })
      drawCloud(
        g,
        t.x + 10,
        top - 21 - Math.sin(this.tick / 20) * 3,
        6,
        RAMPS.steel,
      )
    }
    if (t.kind === 'pylon') {
      g.strokeStyle = RAMPS.steel[4]
      for (let row = 0; row < t.rows; row++) {
        const y = windowY(row, t)
        g.beginPath()
        g.moveTo(t.x + 3, y)
        g.lineTo(t.x + t.width - 3, y + CELL)
        g.stroke()
      }
    }
    if (t.kind === 'glass') {
      g.fillStyle = rgba(RAMPS.sky[4], 0.24)
      g.fillRect(t.x + 2, top + 5, 3, height - 10)
    }
    if (t.kind === 'cinema') {
      bevel(g, t.x + 3, GROUND - 14, t.width - 6, 12, RAMPS.purple, {
        depth: 1,
      })
      for (let col = 0; col < t.cols; col++)
        drawText(g, 'ABC'[col]!, t.x + 4 + col * CELL + CELL / 2, GROUND - 11, {
          align: 'center',
          color: t.windows[col] ? RAMPS.gold[4] : RAMPS.steel[2],
          outline: INK,
        })
    }
    if (t.kind === 'clock') {
      shadedOrb(g, mx, top + 11, 11, RAMPS.cream)
      g.strokeStyle = INK
      g.beginPath()
      g.moveTo(mx, top + 11)
      g.lineTo(
        mx + Math.sin(this.townTick / 80) * 9,
        top + 11 - Math.cos(this.townTick / 80) * 9,
      )
      g.stroke()
    }
    const wobbling = t.stability <= WOBBLE_AT && !t.windows.every(Boolean)
    for (let row = 0; row < t.rows; row++) {
      for (let col = 0; col < t.cols; col++) {
        const index = row * t.cols + col
        const wx = t.x + 4 + col * CELL + 2
        const wy = windowY(row, t) + 2
        // A recessed frame: ink edge, shadowed lintel, lit sill.
        g.fillStyle = INK
        g.fillRect(wx - 1, wy - 1, GLASS + 2, GLASS + 2)
        g.fillStyle = ramp[4]
        g.fillRect(wx - 1, wy + GLASS + 1, GLASS + 2, 1)
        const variant = (index * 7 + i * 3 + (index >> 2)) % 3
        const glass = t.windows[index]
          ? LIT_GLASS[variant]!
          : BROKEN_GLASS[variant]!
        // Painted panes (kr-arcade t-192) bring their own frame, so they cover the recess too;
        // one of the pixel panes' three variants becomes a mirrored painted pane.
        drawPaintedSprite(
          g,
          t.windows[index] ? PAINTED_WINDOWS.lit : PAINTED_WINDOWS.broken,
          glass,
          wx,
          wy,
          {
            anchor: 'topleft',
            flipX: variant === 1,
            grow: (GLASS + 2) / GLASS,
          },
        )
        const surprise = t.surprises[index]
        if (
          this.hasRooftop('lighthouse') &&
          !t.windows[index] &&
          Math.floor(this.tick / 20) % 2 === 0
        ) {
          g.strokeStyle = RAMPS.gold[4]
          g.strokeRect(wx - 2, wy - 2, GLASS + 4, GLASS + 4)
        }
        if (surprise && !t.windows[index]) {
          const symbol = WINDOW_SURPRISE_REWARDS[surprise].symbol
          drawText(g, symbol, wx + 3, wy + 3, {
            color: RAMPS.gold[4],
            outline: INK,
          })
        }
        if (this.kitten?.tower === i && this.kitten.index === index) {
          this.renderKitten(g, wx + GLASS / 2, wy + GLASS + 1)
        }
      }
    }
    // Masonry cracks open up as the tower loses its footing.
    if (wobbling) {
      const strength = 1 - t.stability / WOBBLE_AT
      const shown = Math.ceil(strength * CRACKS.length)
      for (const crack of CRACKS.slice(0, shown)) {
        for (let s = 1; s < crack.length; s++) {
          const a = crack[s - 1]!
          const b = crack[s]!
          const x0 = t.x + a.x * t.width
          const y0 = top + a.y * height
          const x1 = t.x + b.x * t.width
          const y1 = top + b.y * height
          const steps = Math.ceil(
            Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0)),
          )
          for (let k = 0; k <= steps; k++) {
            const px = Math.round(x0 + ((x1 - x0) * k) / steps)
            const py = Math.round(y0 + ((y1 - y0) * k) / steps)
            g.fillStyle = ramp[4]
            g.fillRect(px + 1, py, 1, 1)
            g.fillStyle = INK
            g.fillRect(px, py, 1, 2)
          }
        }
      }
    }
    if (wobbling && Math.floor(this.tick / 8) % 2 === 0) {
      // A hazard sign flashing on the roof.
      const sx = t.x + t.width / 2 + 13
      const sy = Math.max(top - 3, 35)
      glow(g, sx, sy - 6, 12, RAMPS.gold[3], 0.6)
      drawSprite(g, HAZARD_SPRITE, sx, sy, { anchor: 'feet' })
    }
    g.restore()
  }

  private renderKitten(g: CanvasRenderingContext2D, x: number, y: number) {
    const frame = Math.floor(this.tick / 30) % 2
    glow(g, x, y - 5, 12 + frame * 2, RAMPS.pink[3], 0.45)
    drawPaintedSprite(g, PAINTED_KITTEN, KITTEN_SPRITES[frame]!, x, y, {
      anchor: 'feet',
      grow: 1.15,
    })
    if (frame === 0) {
      drawText(g, 'MEW', x, y - 22, {
        align: 'center',
        color: RAMPS.cream[3],
        outline: INK,
      })
    }
  }

  private renderStreet(g: CanvasRenderingContext2D) {
    // Sidewalk slabs, a lit kerb and banded asphalt with lane dashes; painted once.
    cachedLayer(g, 'repair-rampage-street', W, H, (k) => {
      for (let x = 0; x < W; x += 12) {
        bevel(k, x, GROUND, 12, 6, RAMPS.cream, { depth: 1, outline: null })
        k.fillStyle = RAMPS.cream[0]
        k.fillRect(x + 11, GROUND, 1, 6)
      }
      k.fillStyle = RAMPS.steel[4]
      k.fillRect(0, GROUND + 6, W, 1)
      k.fillStyle = RAMPS.steel[2]
      k.fillRect(0, GROUND + 7, W, 1)
      k.fillStyle = INK
      k.fillRect(0, GROUND + 8, W, 1)
      bandedGradient(
        k,
        0,
        GROUND + 9,
        W,
        H - GROUND - 9,
        [RAMPS.night[3], RAMPS.night[2], RAMPS.night[1]],
        2,
      )
      for (let x = 6; x < W; x += 28) {
        k.fillStyle = RAMPS.gold[1]
        k.fillRect(x, GROUND + 14, 14, 1)
        k.fillStyle = RAMPS.gold[3]
        k.fillRect(x, GROUND + 13, 14, 1)
      }
    })
    if (this.level <= 5) {
      g.fillStyle = '#33546a'
      g.fillRect(0, GROUND + 7, W, 4)
      g.fillStyle = RAMPS.teal[3]
      for (let i = 0; i < 8; i++) {
        const x = (i * 43 + this.tick / 3) % W
        g.fillRect(x, GROUND + 12 + Math.sin(this.tick / 12 + i) * 2, 20, 1)
      }
    }
    // Each tower's shadow pooling on the slabs.
    g.fillStyle = rgba(INK, 0.35)
    for (const t of this.towers) {
      if (t.standing) g.fillRect(t.x - 1, GROUND, t.width + 6, 3)
    }
  }

  private renderHazard(g: CanvasRenderingContext2D) {
    const hazard = this.hazard
    if (!hazard) return
    const tower = this.towers[hazard.tower]
    if (!tower || !tower.standing) return
    const tx = tower.x + 4 + (hazard.col % tower.cols) * CELL + CELL / 2
    const ty =
      hazard.kind === 'paparazzi-blimp'
        ? windowY(hazard.row) + CELL / 2
        : windowY(Math.min(2, tower.rows - 1))
    const blink = Math.floor(this.tick / 10) % 2 === 0
    const color = blink ? RAMPS.gold[4] : RAMPS.ember[3]
    if (
      hazard.kind === 'goat' ||
      hazard.kind === 'runaway-cart' ||
      hazard.kind === 'mud-slide'
    ) {
      const x =
        hazard.dir === 1
          ? Math.min(W, (75 - hazard.ticks) * 4.5)
          : Math.max(0, W - (75 - hazard.ticks) * 4.5)
      if (hazard.kind === 'mud-slide') {
        g.fillStyle = rgba(RAMPS.earth[3], 0.6)
        g.fillRect(0, GROUND - 9, W, 9)
      } else {
        bevel(
          g,
          x - 10,
          GROUND - 14,
          21,
          10,
          hazard.kind === 'goat' ? RAMPS.steel : RAMPS.rust,
          { depth: 1 },
        )
        shadedOrb(g, x - 6, GROUND - 4, 4, RAMPS.steel)
        shadedOrb(g, x + 6, GROUND - 4, 4, RAMPS.steel)
      }
      drawText(
        g,
        hazard.kind === 'goat'
          ? 'GOAT! JUMP!'
          : hazard.kind === 'runaway-cart'
            ? 'CART! CLIMB!'
            : 'MUD SLIDE!',
        W / 2,
        GROUND - 26,
        { align: 'center', color, outline: INK },
      )
    } else if (hazard.kind === 'lightning') {
      const tallest = this.towers.reduce((a, b) =>
        a.rows + (a.rise ?? 0) / CELL >= b.rows + (b.rise ?? 0) / CELL ? a : b,
      )
      const x = tallest.x + tallest.width / 2,
        y = windowY(tallest.rows - 1, tallest)
      glow(g, x, y, 22, color, 0.65)
      drawText(g, 'LIGHTNING!', x, y + 14, {
        align: 'center',
        color,
        outline: INK,
      })
    } else if (hazard.kind === 'searchlight') {
      g.fillStyle = rgba(RAMPS.gold[4], 0.25)
      g.fillRect(tx - 7, 26, 14, GROUND - 26)
      drawText(g, 'SEARCHLIGHT!', tx, 50, {
        align: 'center',
        color,
        outline: INK,
      })
    } else if (hazard.kind === 'wave') {
      g.fillStyle = rgba(RAMPS.sky[3], 0.45)
      g.fillRect(0, GROUND - 12, W, 12)
      drawText(g, 'WAVE! CLIMB!', W / 2, GROUND - 28, {
        align: 'center',
        color,
        outline: INK,
      })
    } else if (hazard.kind === 'flowerpot') {
      const y = windowY(Math.min(tower.rows - 1, hazard.row))
      bevel(g, tx - 4, y - 4, 8, 6, RAMPS.rust, { depth: 1 })
      drawText(g, 'POT!', tx, y - 13, { align: 'center', color, outline: INK })
    } else if (hazard.kind === 'paparazzi-blimp') {
      g.fillStyle = rgba(color, 0.2)
      g.fillRect(0, ty - 7, W, CELL)
      drawText(g, 'BLIMP FLASH!', W / 2, ty - 16, {
        align: 'center',
        color,
        outline: INK,
      })
    } else {
      glow(g, tx, ty, 14, color, 0.6)
      drawText(
        g,
        hazard.kind === 'gull-flock'
          ? 'GULL!'
          : hazard.kind === 'pigeon'
            ? 'COO!'
            : hazard.kind === 'rascal'
              ? 'GIGGLE!'
              : 'GUST!',
        tx,
        ty - 16,
        { align: 'center', color, outline: INK },
      )
    }
  }

  private renderWindowActors(g: CanvasRenderingContext2D) {
    for (const a of this.grandpas) {
      const t = this.towers[a.tower]
      if (!t?.standing) continue
      const x = t.x + 4 + (a.index % t.cols) * CELL + CELL / 2,
        y = windowY(Math.floor(a.index / t.cols)) + CELL / 2
      shadedOrb(g, x, y - 2, 4, RAMPS.cream)
      g.fillStyle = RAMPS.gold[3]
      g.fillRect(x + 4, y - 5 + Math.sin(this.tick / 8) * 3, 3, 5)
      if (a.ticks === 0)
        drawText(g, 'T', x, y - 11, {
          align: 'center',
          color: RAMPS.gold[4],
          outline: INK,
        })
    }
    for (const b of this.bees)
      for (let i = 0; i < 5; i++) {
        const x = b.x + Math.cos(this.tick / 8 + i * 1.25) * 12,
          y = b.y + Math.sin(this.tick / 8 + i * 1.25) * 9
        g.fillStyle = RAMPS.gold[3]
        g.fillRect(x - 2, y - 1, 5, 3)
        g.fillStyle = INK
        g.fillRect(x, y - 1, 1, 3)
        g.fillStyle = RAMPS.cream[4]
        g.fillRect(x - 1, y - 3, 3, 2)
      }
    for (const b of this.balloons) {
      shadedOrb(g, b.x, b.y, 5, RAMPS.pink)
      g.strokeStyle = RAMPS.cream[3]
      g.beginPath()
      g.moveTo(b.x, b.y + 5)
      g.lineTo(b.x + Math.sin(this.tick / 10) * 3, b.y + 13)
      g.stroke()
    }
    if (this.rascal) {
      const r = this.rascal
      bevel(g, r.x - 6, r.y - 7, 12, 12, RAMPS.rust, { depth: 1 })
      g.fillStyle = RAMPS.gold[4]
      g.fillRect(r.x - 4, r.y - 4, 2, 2)
      g.fillRect(r.x + 2, r.y - 4, 2, 2)
      drawText(g, '!', r.x, r.y - 16, {
        align: 'center',
        color: RAMPS.gold[4],
        outline: INK,
      })
    }
    if (this.pigeonTicks > 0) {
      g.fillStyle = RAMPS.steel[3]
      g.fillRect(this.x - 6, this.y - 42, 12, 5)
      shadedOrb(g, this.x + 4, this.y - 45, 3, RAMPS.steel)
      drawText(g, 'WIGGLE!', this.x, this.y - 54, {
        align: 'center',
        color: RAMPS.gold[4],
        outline: INK,
      })
    }
    if (this.radioTicks > 0)
      drawText(g, 'RADIO ON', W / 2, 31, {
        align: 'center',
        color: RAMPS.teal[3],
        outline: INK,
      })
  }
  private renderDrone(g: CanvasRenderingContext2D, d: Drone) {
    const lx = d.x + d.dir * 6
    if (d.warn > 0) {
      // Lining up the shot: a widening cone of light, the bulb charging.
      const charge = 1 - d.warn / 40
      g.save()
      g.globalCompositeOperation = 'lighter'
      for (const [spread, alpha] of [
        [6, 0.1],
        [4, 0.12],
        [2, 0.16],
      ] as const) {
        g.fillStyle = rgba(RAMPS.gold[4], alpha * (0.6 + charge))
        g.beginPath()
        g.moveTo(lx, d.y - 1)
        g.lineTo(lx + d.dir * 90, d.y - spread)
        g.lineTo(lx + d.dir * 90, d.y + spread)
        g.lineTo(lx, d.y + 1)
        g.fill()
      }
      g.restore()
      const blink = Math.floor(this.tick / 4) % 2 === 0
      glow(g, lx, d.y, 6 + charge * 8 + (blink ? 3 : 0), RAMPS.gold[4], 0.9)
    }
    drawPaintedSprite(
      g,
      PAINTED_DRONE,
      DRONE_SPRITES[Math.floor(this.tick / 3) % 2]!,
      d.x,
      d.y,
      { flipX: d.dir < 0 },
    )
    if (Math.floor(this.tick / 16) % 2 === 0) {
      glow(g, d.x - d.dir * 6, d.y, 4, RAMPS.ember[2], 0.6)
    }
  }

  private renderBolt(g: CanvasRenderingContext2D) {
    const x = this.x
    const feet = this.y
    if (this.mode !== 'climb') {
      const lift = Math.max(0, GROUND - feet)
      const k = Math.max(0.3, 1 - lift / 120)
      dropShadow(g, x, GROUND + 1, 11 * k, 2.5 * k, 0.4)
    }
    const BOLT = CREW_SPRITES[this.crewKind]!
    let sprite: PixelSprite = BOLT.stand
    if (this.punch > 0) {
      sprite = this.punch > 4 ? BOLT.wind : BOLT.strike
    } else if (this.mode === 'climb') {
      sprite = BOLT.climb[(this.row + this.col) % 2]!
    } else if (this.mode === 'fall') {
      sprite = BOLT.fall[Math.floor(this.tick / 4) % 2]!
    } else if (this.x !== this.prevX) {
      sprite = BOLT.walk[Math.floor(this.x / 6) % 2]!
    }
    const flip = this.facing < 0
    // The antenna glows teal while there's charge to spare, red when it's low.
    const low = this.charge / this.maxCharge <= 0.2
    glow(g, x, feet - 36, 6, low ? RAMPS.ember[2] : RAMPS.teal[3], 0.7)
    const spriteOptions = {
      anchor: 'feet' as const,
      flipX: flip,
      alpha: this.charge <= 0 ? 0.45 : 1,
    }
    if (this.crewKind === 0)
      // Bolt's painted poses: his back while climbing, his front otherwise (a step bob walks).
      drawPaintedSprite(
        g,
        this.mode === 'climb' ? PAINTED_BOLT.climb : PAINTED_BOLT.front,
        sprite,
        x,
        feet + 1 - (sprite === BOLT.walk[1] ? 1 : 0),
        spriteOptions,
      )
    else drawSprite(g, sprite, x, feet + 1, spriteOptions)
    if (this.seatCount > 1 || this.primaryKind !== 0) {
      drawText(
        g,
        this.charge <= 0 ? 'OIL BREAK' : CREW_NAMES[this.crewKind]!,
        x,
        feet - 43,
        { align: 'center', color: CREW_COLORS[this.crewKind], outline: INK },
      )
      if (this.seatCount > 1)
        gauge(
          g,
          x - 12,
          feet - 37,
          24,
          3,
          Math.max(0, this.charge) / this.maxCharge,
          RAMPS.leaf,
        )
    }
    if (this.girder)
      bevel(g, x - 11, feet - 30, 22, 5, RAMPS.gold, { depth: 1 })
    if (this.punch > 0 && this.punch <= 4) {
      // The swoosh of the swing.
      g.save()
      g.globalCompositeOperation = 'lighter'
      g.fillStyle = rgba(RAMPS.teal[4], 0.6)
      const sx = Math.round(x + this.facing * 15)
      for (let j = 0; j < 4; j++) {
        g.fillRect(sx + this.facing * j, feet - 28 + j * 3, 1, 3)
      }
      g.restore()
    }
  }

  private renderHud(g: CanvasRenderingContext2D) {
    // Score in its own box on the left.
    hudPanel(g, 3, 2, 88, 20)
    drawText(g, String(this.score).padStart(7, '0'), 6, 5, {
      scale: 2,
      color: RAMPS.gold[3],
      shadow: INK,
    })
    // The charge gauge, flashing red as it runs dry.
    const frac = Math.max(0, this.charge) / this.maxCharge
    const alarm = frac <= 0.2 && Math.floor(this.tick / 15) % 2 === 0
    hudPanel(g, 95, 2, 84, 20, alarm ? RAMPS.ember : RAMPS.purple)
    drawSprite(g, BOLT_ICON, 103, 12)
    drawText(g, 'CHARGE', 110, 4, { color: RAMPS.leaf[4], outline: INK })
    gauge(
      g,
      110,
      13,
      64,
      5,
      frac,
      frac > 0.4 ? RAMPS.leaf : frac > 0.2 ? RAMPS.gold : RAMPS.ember,
    )
    if (this.rescued) {
      hudPanel(g, 182, 2, 60, 20, RAMPS.purple)
      drawSprite(g, KITTEN_SPRITES[0], 191, 20, { anchor: 'feet' })
      drawText(g, 'KITTENS', 199, 4, { color: RAMPS.rust[4], outline: INK })
      drawText(g, String(this.rescued), 199, 13, {
        color: RAMPS.cream[3],
        outline: INK,
      })
    }
    hudPanel(g, W - 74, 2, 71, 20)
    drawText(g, `HI ${Math.max(this.hiScore, this.score)}`, W - 7, 4, {
      align: 'right',
      color: RAMPS.pink[3],
      outline: INK,
    })
    drawText(g, `CITY ${this.level}`, W - 7, 13, {
      align: 'right',
      color: RAMPS.teal[3],
      outline: INK,
    })
    drawText(g, 'BOTS ' + this.lives, W - 7, 27, {
      align: 'right',
      color: RAMPS.leaf[3],
      outline: INK,
    })
    const scene = sceneFor(this.level)
    if (this.runMode === 'fixoff') {
      const fixes = this.crewFixes
        .slice(0, this.seatCount)
        .map((n, i) => CREW_NAMES[(this.primaryKind + i) % 3] + ' ' + n)
        .join('  ')
      drawText(g, fixes, W / 2, H - 22, {
        align: 'center',
        color: RAMPS.gold[4],
        outline: INK,
      })
    } else if (this.runMode === 'postcard')
      drawText(
        g,
        'TIME ' + ((this.townTick + this.bossTicks) / 60).toFixed(1) + 'S',
        W / 2,
        H - 22,
        {
          align: 'center',
          color: RAMPS.gold[4],
          outline: INK,
        },
      )
    else if (this.runMode === 'rush')
      drawText(g, 'RUSH HOUR  LAP ' + (this.rushLap + 1), W / 2, H - 22, {
        align: 'center',
        color: RAMPS.gold[4],
        outline: INK,
      })
    if (this.upgrades.has('hint'))
      drawText(g, 'GOLD: ALL TOWERS + OBJECTIVE', W / 2, H - 22, {
        align: 'center',
        color: RAMPS.gold[4],
        outline: INK,
      })
    if (scene) {
      drawText(
        g,
        ['DAWN', 'NOON', 'DUSK', 'NIGHT'][dayPhase(this.townTick, scene.par)]!,
        W / 2,
        28,
        { align: 'center', color: RAMPS.cream[4], outline: INK },
      )
      if (scene.special)
        drawText(
          g,
          this.objectiveFailed
            ? 'PAR MISSED'
            : scene.special === 'lamps'
              ? 'RELIGHT BEFORE FERRIES'
              : scene.special === 'bells'
                ? 'CLOCK BEFORE NOON'
                : scene.special === 'pylons'
                  ? 'FIX THE CABLE PYLONS'
                  : `MARQUEE ${this.marqueeNext}/3 IN ORDER`,
          W / 2,
          H - 10,
          { align: 'center', color: RAMPS.gold[4], outline: INK },
        )
    }
    const toolLabel = this.tools.length
      ? 'B ' + REPAIR_TOOL_LABELS[this.tools[0]!]
      : this.protection
        ? REPAIR_TOOL_LABELS[this.protection] + ' ON'
        : this.rollerTicks > 0
          ? 'ROLLER ' + Math.ceil(this.rollerTicks / 60) + 'S'
          : ''
    if (toolLabel) {
      hudPanel(g, 3, 25, 144, 14, RAMPS.purple)
      drawText(g, toolLabel, 7, 29, {
        color: RAMPS.gold[3],
        outline: INK,
      })
    }
    if (this.banner) {
      drawText(g, this.banner.text, W / 2, 48, {
        scale: 2,
        align: 'center',
        color: '#ffffff',
        outline: INK,
        shadow: RAMPS.purple[1],
      })
      if (this.banner.sub) {
        drawText(g, this.banner.sub, W / 2, 68, {
          align: 'center',
          color: RAMPS.gold[3],
          outline: INK,
        })
      }
    }
  }
}

const repairRampage: ArcadeGameModule = {
  create: (options) => new RepairRampage(options),
}

export const create = repairRampage.create
export default repairRampage
