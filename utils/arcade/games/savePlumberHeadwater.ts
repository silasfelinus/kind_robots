import type { StageDef } from './savePlumberLevels'

// sky-6 The Headwater (GEN2-WORLDS.md section 5): the last course, at the
// source of all upward water. It climbs the whole height of the falls and asks
// for every power once, each in the room built for it: Gurgle up the rapids,
// Springstep up the wet shelves, Bottled Storm through the prism hall, Pocket
// Lift for the glowstone, the Tidecoat up a standing column of water, Ballast
// Boots under a gale and the Bellows Glider up the last cliff. The Test asks
// for four of them again without a rest, with the view never stopping. At the
// top her Wild Tap turns the source over: every fall comes down, a river of
// ledges runs back over the roofs of the whole course, and she rides it
// downhill to the Pearl at the very start.
export const HEADWATER_NODE_ID = 'sky-6'
export const HEADWATER_ROWS = 246
export const HEADWATER_COLS = 1016

type Span = { from: number; to: number; row: number }
type Rect = { from: number; to: number; top: number; bottom: number }

/** The Test's perches: islets hanging in open sky. */
export const HEADWATER_PERCHES: readonly Span[] = [
  { from: 769, to: 774, row: 50 },
  { from: 792, to: 796, row: 50 },
  { from: 827, to: 831, row: 50 },
  { from: 866, to: 870, row: 40 },
  { from: 900, to: 904, row: 38 },
]

/** Solid banks, west to east, filled to the foot of the stage or `depth` rows. */
export const HEADWATER_BANKS: readonly (Span & { depth?: number })[] = [
  { from: 0, to: 33, row: 232 },
  { from: 87, to: 106, row: 230 },
  { from: 167, to: 277, row: 227 },
  { from: 278, to: 422, row: 173 },
  { from: 427, to: 434, row: 173 },
  { from: 440, to: 470, row: 173 },
  { from: 491, to: 521, row: 125 },
  { from: 527, to: 535, row: 125, depth: 6 },
  { from: 542, to: 568, row: 125, depth: 3 },
  { from: 616, to: 712, row: 126 },
  { from: 713, to: 735, row: 58 },
  ...HEADWATER_PERCHES.map((perch) => ({ ...perch, depth: 1 })),
  { from: 958, to: HEADWATER_COLS - 1, row: 24 },
]

/**
 * The rapids: Gurgle swims them, and only his spout hop clears the sluice
 * posts and the dam between them.
 */
export const HEADWATER_RAPIDS = {
  barrel: { col: 25, row: 231 },
  pools: [
    { from: 34, to: 57, top: 233, bottom: 238, push: -1.2 },
    { from: 61, to: 86, top: 233, bottom: 238, push: -1.6 },
    {
      from: 107,
      to: 134,
      top: 231,
      bottom: 238,
      push: -2.2,
      flip: { push: 1.6, every: 150 },
    },
    {
      from: 138,
      to: 166,
      top: 230,
      bottom: 238,
      push: 1.6,
      flip: { push: -2.2, every: 150 },
    },
  ],
  posts: [
    { from: 58, to: 60, top: 228, bottom: 245 },
    { from: 104, to: 106, top: 223, bottom: 229 },
    { from: 135, to: 137, top: 226, bottom: 245 },
  ],
  /** Gurgle drinks here before the dam: his spout needs a full belly. */
  puddle: { from: 96, to: 99, top: 230, bottom: 231 },
} as const

/** Wet shelves, each a row past any plain jump; a fall lands on the bank. */
export const HEADWATER_SHELVES: readonly Span[] = [
  { from: 184, to: 187, row: 221 },
  { from: 194, to: 196, row: 215 },
  { from: 185, to: 187, row: 209 },
  { from: 195, to: 198, row: 203 },
  { from: 210, to: 212, row: 201 },
  { from: 223, to: 225, row: 199 },
  { from: 233, to: 235, row: 193 },
  { from: 242, to: 244, row: 187 },
  { from: 233, to: 235, row: 181 },
  { from: 243, to: 245, row: 177 },
  { from: 257, to: 259, row: 177 },
  { from: 269, to: 271, row: 175 },
]

/**
 * The prism hall: each door opens while both its prisms are lit, and each
 * prism fades, so she fires from the shelf and from the floor in one breath.
 * The second door's low shot climbs a pair of crystal faces, and the third's
 * drops down another.
 */
export const HEADWATER_PRISMS = {
  roof: { from: 287, to: 401, top: 158, bottom: 159 },
  shelves: [
    { from: 292, to: 298, row: 168 },
    { from: 324, to: 330, row: 168 },
    { from: 360, to: 366, row: 168 },
    { from: 368, to: 370, row: 164 },
  ],
  faces: [
    { col: 336, row: 172, face: '/' },
    { col: 336, row: 163, face: '/' },
    { col: 376, row: 167, face: '\\' },
    { col: 376, row: 172, face: '\\' },
  ],
  locks: [
    {
      prisms: [
        { col: 307, row: 172, shot: { row: 173, from: 296, to: 304 } },
        { col: 307, row: 167, shot: { row: 168, from: 296, to: 298 } },
      ],
      door: { col: 311, top: 160, bottom: 172 },
      vial: { col: 285, row: 172 },
      hold: 150,
    },
    {
      prisms: [
        { col: 343, row: 163, shot: { row: 173, from: 325, to: 333 } },
        { col: 341, row: 167, shot: { row: 168, from: 329, to: 330 } },
      ],
      door: { col: 349, top: 160, bottom: 172 },
      vial: { col: 318, row: 172 },
      hold: 150,
    },
    {
      prisms: [
        { col: 382, row: 172, shot: { row: 168, from: 364, to: 366 } },
        { col: 380, row: 163, shot: { row: 164, from: 368, to: 370 } },
      ],
      door: { col: 387, top: 160, bottom: 172 },
      vial: { col: 354, row: 172 },
      hold: 120,
    },
  ],
} as const

/** A glowstone only Pocket Lift can raise, two pits and the plate it weighs. */
export const HEADWATER_LIFT = {
  stone: { col: 415, row: 172 },
  plate: { col: 452, row: 172 },
  lock: { from: 445, to: 461 },
  sluice: { col: 459, top: 160, bottom: 172 },
  lintel: { from: 459, to: 461, top: 144, bottom: 159 },
} as const

/**
 * The standing water: a column with no walls to hold it up. She swims from
 * side to side past its baffles, each reach running against her.
 */
export const HEADWATER_COLUMN = {
  water: { from: 471, to: 490, top: 126, bottom: 177 },
  walls: [
    { from: 470, to: 470, top: 122, bottom: 168 },
    { from: 491, to: 492, top: 128, bottom: 221 },
    { from: 470, to: 492, top: 178, bottom: 221 },
  ],
  baffles: [
    { from: 471, to: 484, top: 164, bottom: 165 },
    { from: 477, to: 490, top: 154, bottom: 155 },
    { from: 471, to: 484, top: 144, bottom: 145 },
    { from: 477, to: 490, top: 134, bottom: 135 },
  ],
  currents: [
    { from: 471, to: 484, top: 166, bottom: 177, push: -1.2 },
    { from: 477, to: 490, top: 156, bottom: 163, push: 1.2 },
    { from: 471, to: 484, top: 146, bottom: 153, push: -1.6 },
    { from: 477, to: 490, top: 136, bottom: 143, push: 1.6 },
  ],
} as const

/**
 * The gale and the cliff: nothing but Ballast Boots walks into that wind, and
 * nothing but their landing breaks the slabs. The first drops her into the
 * adit under the cliff; a second, in the adit's own floor, hides the Gear.
 */
export const HEADWATER_GALE = {
  wind: { from: 513, to: 555 },
  push: 4.6,
  cliff: { from: 569, to: 605, top: 112, bottom: 127 },
  adit: { from: 557, to: 615, top: 128, bottom: 134 },
  floor: 135,
  slab: { row: 125, from: 561, to: 565 },
  sill: { row: 135, from: 593, to: 596 },
  sump: { from: 589, to: 607, top: 137, bottom: 142 },
  step: { from: 595, to: 598, row: 139 },
  gear: { col: 604, row: 142 },
  exit: { from: 609, to: 612, row: 131 },
} as const

/** Five draughts up the last cliff, over a bank that catches a fall. */
export const HEADWATER_DRAUGHTS = {
  climb: [
    { from: 633, to: 637, top: 104, bottom: 125 },
    { from: 649, to: 653, top: 90, bottom: 113 },
    { from: 665, to: 669, top: 75, bottom: 99 },
    { from: 681, to: 685, top: 62, bottom: 85 },
    { from: 697, to: 701, top: 48, bottom: 72 },
  ],
  test: [
    { from: 918, to: 921, top: 21, bottom: 44 },
    { from: 937, to: 940, top: 13, bottom: 36 },
  ],
} as const

/**
 * Test: Springstep, Tidecoat, Ballast Boots, the shelves and the wind once
 * more, and the Bellows Glider last, over open sky at the view's own pace.
 */
export const HEADWATER_TEST = {
  scroll: { from: 737, to: 960, speed: 2 },
  shelves: [
    { from: 743, to: 745, row: 52 },
    { from: 756, to: 758, row: 47 },
    { from: 838, to: 841, row: 44 },
    { from: 851, to: 854, row: 41 },
  ],
  lake: { from: 775, to: 791, top: 51, bottom: 56 },
  keel: { from: 775, to: 791, top: 57, bottom: 58 },
  weir: { from: 783, to: 783, top: 40, bottom: 53 },
  current: -1,
  gales: [
    { from: 797, to: 826 },
    { from: 871, to: 899 },
  ],
  /** Thin ice: only boots cross this wind, and only without stopping. */
  ice: [
    { from: 797, to: 803, row: 50 },
    { from: 808, to: 814, row: 50 },
    { from: 819, to: 826, row: 50 },
    { from: 871, to: 876, row: 40 },
    { from: 882, to: 887, row: 40 },
    { from: 893, to: 899, row: 40 },
  ],
  goal: { col: 1006, row: 23 },
} as const

/** The source itself, its tap, and where a turned source sets her down. */
export const HEADWATER_SOURCE = {
  spring: { col: 990, row: 24 },
  tap: { col: 974, row: 24 },
  home: { col: 978, row: 24 },
  pearl: { col: 9, row: 232 },
  flow: 1.1,
} as const

/** Where the river's bed lies on the way down, as corners of a long slope. */
const RIVER_COURSE: readonly (readonly [number, number])[] = [
  [957, 24],
  [860, 31],
  [773, 35],
  [739, 42],
  [714, 54],
  [609, 106],
  [567, 108],
  [513, 119],
  [462, 117],
  [450, 140],
  [401, 152],
  [285, 155],
  [228, 192],
  [168, 218],
  [104, 220],
  [34, 230],
]
/** Shelf and gap lengths, over and over, as the river runs west. */
const RIVER_BEAT: readonly (readonly [number, number])[] = [
  [14, 6],
  [10, 8],
  [16, 5],
  [8, 9],
  [12, 7],
]

/**
 * Wildwater, "Source Turns": the river of ledges that runs back down over
 * the roofs of the course, east to west.
 */
export const HEADWATER_RIVER: readonly Span[] = riverShelves()

function riverRow(col: number): number {
  for (let i = 1; i < RIVER_COURSE.length; i++) {
    const [east, high] = RIVER_COURSE[i - 1]!
    const [west, low] = RIVER_COURSE[i]!
    if (col >= west)
      return Math.round(high + ((east - col) / (east - west)) * (low - high))
  }
  return RIVER_COURSE[RIVER_COURSE.length - 1]![1]
}

function riverShelves(): Span[] {
  const shelves: Span[] = []
  let east = RIVER_COURSE[0]![0] - 4
  for (let i = 0; east > 40; i++) {
    const [length, gap] = RIVER_BEAT[i % RIVER_BEAT.length]!
    const from = Math.max(34, east - length + 1)
    shelves.push({ from, to: east, row: riverRow(from) })
    east = from - gap - 1
  }
  return shelves
}

/** Falls that climb the rock behind the course until the source is turned. */
export const HEADWATER_FALLS: readonly Rect[] = [
  { from: 12, to: 16, top: 208, bottom: 231 },
  { from: 94, to: 99, top: 204, bottom: 229 },
  { from: 202, to: 207, top: 186, bottom: 226 },
  { from: 229, to: 235, top: 188, bottom: 226 },
  { from: 390, to: 395, top: 160, bottom: 172 },
  { from: 463, to: 468, top: 132, bottom: 172 },
  { from: 501, to: 507, top: 104, bottom: 124 },
  { from: 621, to: 628, top: 74, bottom: 125 },
  { from: 671, to: 677, top: 68, bottom: 125 },
  { from: 719, to: 726, top: 32, bottom: 57 },
  { from: 984, to: 996, top: 0, bottom: 23 },
]

export const HEADWATER_CHECKPOINTS = [
  { col: 91, row: 229 },
  { col: 172, row: 226 },
  { col: 281, row: 172 },
  { col: 405, row: 172 },
  { col: 463, row: 172 },
  { col: 499, row: 124 },
  { col: 619, row: 125 },
  { col: 717, row: 57 },
  { col: 966, row: 23 },
] as const

const EXTRAS: readonly (readonly [number, number, string])[] = [
  [3, 231, '@'],
  [17, 231, 'p'],
  [74, 233, 'm'],
  [152, 230, 'm'],
  [177, 226, '1'],
  [204, 196, 'y'],
  [218, 190, 'y'],
  [251, 168, 'y'],
  [302, 172, 't'],
  [331, 172, 'T'],
  [392, 172, '+'],
  [409, 172, '3'],
  [430, 172, 'p'],
  [443, 166, 'u'],
  [467, 172, '6'],
  [479, 150, 'z'],
  [496, 124, '6'],
  [505, 124, '5'],
  [548, 119, 'y'],
  [575, 134, '^'],
  [583, 134, '^'],
  [614, 134, '+'],
  [625, 125, '7'],
  [643, 104, 'y'],
  [659, 92, 'y'],
  [691, 66, 'y'],
  [721, 57, '+'],
  [731, 57, '1'],
  [771, 49, '6'],
  [794, 49, '5'],
  [829, 49, '1'],
  [868, 39, '5'],
  [902, 37, '7'],
  [884, 33, 'y'],
  [929, 30, 'y'],
  [950, 9, 'y'],
  [HEADWATER_GALE.gear.col, HEADWATER_GALE.gear.row, '*'],
  [HEADWATER_TEST.goal.col, HEADWATER_TEST.goal.row, 'G'],
]

/** Rows of tokens: first column, last column, row, spacing. */
const COINS: readonly (readonly [number, number, number, number])[] = [
  [40, 54, 231, 4],
  [66, 82, 231, 4],
  [112, 130, 229, 4],
  [142, 162, 228, 4],
  [185, 187, 219, 1],
  [195, 197, 201, 1],
  [200, 208, 197, 3],
  [214, 222, 195, 3],
  [246, 256, 172, 3],
  [313, 321, 170, 4],
  [350, 352, 170, 2],
  [417, 421, 170, 2],
  [423, 439, 169, 3],
  [515, 553, 122, 5],
  [569, 591, 132, 4],
  [598, 602, 137, 2],
  [747, 754, 46, 3],
  [799, 825, 47, 5],
  [845, 850, 38, 2],
  [873, 897, 37, 4],
  [907, 916, 35, 3],
  [924, 934, 24, 3],
  [943, 954, 17, 3],
]

type Grid = string[][]

function fill(grid: Grid, rect: Rect, glyph: string) {
  const bottom = Math.min(HEADWATER_ROWS - 1, rect.bottom)
  for (let row = Math.max(0, rect.top); row <= bottom; row++)
    for (let col = rect.from; col <= rect.to; col++) grid[row]![col] = glyph
}

const line = (span: Span): Rect => ({
  from: span.from,
  to: span.to,
  top: span.row,
  bottom: span.row,
})

export function headwaterRows(): string[] {
  const grid: Grid = Array.from({ length: HEADWATER_ROWS }, () =>
    Array.from({ length: HEADWATER_COLS }, () => '.'),
  )
  for (const { from, to, row, depth } of HEADWATER_BANKS)
    fill(
      grid,
      { from, to, top: row, bottom: depth ? row + depth - 1 : 999 },
      '#',
    )
  const { pools, posts, puddle } = HEADWATER_RAPIDS
  for (const pool of pools) {
    fill(grid, pool, 'w')
    fill(grid, { ...pool, top: pool.bottom + 1, bottom: 999 }, '#')
  }
  for (const post of posts) fill(grid, post, 'B')
  fill(grid, puddle, 'w')
  for (const shelf of HEADWATER_SHELVES) fill(grid, line(shelf), '=')

  const hall = HEADWATER_PRISMS
  fill(grid, hall.roof, 'B')
  for (const shelf of hall.shelves) fill(grid, line(shelf), '=')
  for (const { door } of hall.locks)
    fill(grid, { from: door.col, to: door.col, ...door }, 'B')

  const { sluice, lintel } = HEADWATER_LIFT
  fill(grid, lintel, 'B')
  fill(grid, { from: sluice.col, to: sluice.col, ...sluice }, 'Z')

  const column = HEADWATER_COLUMN
  fill(grid, column.water, 'w')
  for (const rect of [...column.walls, ...column.baffles]) fill(grid, rect, 'B')

  const gale = HEADWATER_GALE
  fill(grid, gale.cliff, '#')
  fill(grid, { ...gale.adit, top: gale.floor, bottom: gale.floor + 13 }, '#')
  fill(
    grid,
    { from: 556, to: 556, top: gale.slab.row, bottom: gale.floor },
    '#',
  )
  fill(grid, { ...gale.slab, top: gale.slab.row, bottom: gale.adit.top }, '.')
  fill(grid, line(gale.slab), 'B')
  fill(grid, { ...gale.sill, top: gale.floor, bottom: gale.sump.top }, '.')
  fill(grid, gale.sump, '.')
  fill(grid, line(gale.sill), 'B')
  fill(grid, line(gale.step), '=')
  fill(grid, line(gale.exit), '=')
  fill(grid, { from: 571, to: 587, top: gale.floor, bottom: gale.floor }, '<')

  const test = HEADWATER_TEST
  for (const shelf of test.shelves) fill(grid, line(shelf), '=')
  fill(grid, test.lake, 'w')
  fill(grid, test.keel, 'B')
  fill(grid, test.weir, 'B')
  for (const sheet of test.ice) fill(grid, line(sheet), 'd')

  for (const [from, to, row, step] of COINS)
    for (let col = from; col <= to; col += step)
      if (grid[row]![col] === '.') grid[row]![col] = 'o'
  const put = (col: number, row: number, glyph: string) => {
    grid[row]![col] = glyph
  }
  put(HEADWATER_LIFT.stone.col, HEADWATER_LIFT.stone.row, '{')
  put(HEADWATER_LIFT.plate.col, HEADWATER_LIFT.plate.row, '_')
  for (const { col, row } of HEADWATER_CHECKPOINTS) put(col, row, 'K')
  for (const [col, row, glyph] of EXTRAS) put(col, row, glyph)
  return grid.map((cells) => cells.join(''))
}

const TEST_LAKE = HEADWATER_TEST.lake

export const HEADWATER: StageDef = {
  code: HEADWATER_NODE_ID,
  name: 'The Headwater',
  hostWorld: 8,
  gurgleBarrel: { ...HEADWATER_RAPIDS.barrel },
  restockingBooths: true,
  glowstones: true,
  crystalFaces: HEADWATER_PRISMS.faces.map((face) => ({ ...face })),
  prismLocks: HEADWATER_PRISMS.locks.map((lock) => ({
    ...lock,
    prisms: lock.prisms.map((prism) => ({ ...prism })),
  })),
  plateLocks: [{ ...HEADWATER_LIFT.lock }],
  currents: [
    ...HEADWATER_RAPIDS.pools.map((pool) => ({ ...pool })),
    ...HEADWATER_COLUMN.currents.map((current) => ({ ...current })),
    { ...TEST_LAKE, push: HEADWATER_TEST.current },
  ],
  crystalFloors: [{ ...HEADWATER_GALE.slab }, { ...HEADWATER_GALE.sill }],
  updrafts: [...HEADWATER_DRAUGHTS.climb, ...HEADWATER_DRAUGHTS.test].map(
    (draught) => ({ ...draught }),
  ),
  windRooms: [
    {
      ...HEADWATER_GALE.wind,
      dir: -1,
      gust: HEADWATER_GALE.push,
      steady: true,
    },
    { from: 639, to: 648, dir: -1, gust: 0.7 },
    { from: 655, to: 664, dir: 1, gust: 0.7 },
    { from: 671, to: 680, dir: -1, gust: 0.7 },
    { from: 687, to: 696, dir: 1, gust: 0.7 },
    ...HEADWATER_TEST.gales.map((gale) => ({
      ...gale,
      dir: -1 as const,
      gust: HEADWATER_GALE.push,
      steady: true as const,
    })),
    { from: 923, to: 935, dir: -1, gust: 0.6 },
  ],
  autoScroll: { ...HEADWATER_TEST.scroll },
  wildwater: {
    name: 'Source Turns',
    tap: { ...HEADWATER_SOURCE.tap },
    pearl: { ...HEADWATER_SOURCE.pearl },
    steps: HEADWATER_RIVER.map((shelf) => ({ ...shelf })),
    sourceTurns: {
      flow: HEADWATER_SOURCE.flow,
      home: { ...HEADWATER_SOURCE.home },
    },
  },
  rows: headwaterRows(),
}

type Ink = CanvasRenderingContext2D

/**
 * One of the course's falls: water that climbs the rock (`rise` 1) until the
 * source is turned, then drops down it (`rise` -1). `sheet`, when painted, is
 * a tall picture of running water.
 */
export function drawHeadwaterFall(
  g: Ink,
  fall: { from: number; to: number; top: number; bottom: number },
  tile: number,
  tick: number,
  rise: 1 | -1,
  sheet: HTMLImageElement | null,
) {
  const x = fall.from * tile
  const top = fall.top * tile
  const w = (fall.to - fall.from + 1) * tile
  const h = (fall.bottom - fall.top + 1) * tile
  g.save()
  g.beginPath()
  g.rect(x, top, w, h)
  g.clip()
  if (sheet) {
    // Only the running water below the painted lip; every other copy is
    // upside down, so the seams always meet.
    const cut = {
      x: sheet.naturalWidth * 0.03,
      y: sheet.naturalHeight * 0.24,
      w: sheet.naturalWidth * 0.92,
      h: sheet.naturalHeight * 0.74,
    }
    const tall = (cut.h / cut.w) * w
    const slide = (tick * 2.6) % (tall * 2)
    const start = top - (rise > 0 ? slide : tall * 2 - slide)
    g.globalAlpha *= 0.88
    for (let i = 0; start + i * tall < top + h; i++) {
      g.save()
      g.translate(x, start + i * tall + (i % 2 ? tall : 0))
      if (i % 2) g.scale(1, -1)
      g.drawImage(sheet, cut.x, cut.y, cut.w, cut.h, 0, 0, w, tall + 0.5)
      g.restore()
    }
  } else {
    const body = g.createLinearGradient(x, 0, x + w, 0)
    body.addColorStop(0, 'rgba(96, 178, 226, 0.35)')
    body.addColorStop(0.5, 'rgba(146, 214, 242, 0.7)')
    body.addColorStop(1, 'rgba(96, 178, 226, 0.35)')
    g.fillStyle = body
    g.fillRect(x, top, w, h)
  }
  // Streaks that show which way it runs.
  g.fillStyle = `rgba(240, 252, 255, ${sheet ? 0.4 : 0.6})`
  const span = h + 40
  for (let i = 0; i * 6 < w; i++) {
    const drift = (tick * (2 + (i % 3) * 0.5) + i * 47) % span
    for (const lag of [0, span / 2]) {
      const at = (drift + lag) % span
      const y = rise > 0 ? top + h - at : top + at - 40
      g.fillRect(x + i * 6 + 2, y, 2, 16 + (i % 4) * 6)
    }
  }
  g.restore()
  // Foam where it leaves the rock: the brim while it climbs, the foot after.
  const lip = rise > 0 ? top : top + h - 4
  g.fillStyle = 'rgba(255, 255, 255, 0.8)'
  for (let i = 0; i * 9 < w; i++) {
    const puff = 3 + Math.sin(tick / 7 + i * 1.9) * 1.6
    g.beginPath()
    g.arc(x + i * 9 + 4, lip + 2, puff, 0, Math.PI * 2)
    g.fill()
  }
}

/** A reach of the turned river: a running ledge that spills off its low end. */
export function drawHeadwaterReach(
  g: Ink,
  reach: Span,
  tile: number,
  tick: number,
) {
  const x = reach.from * tile
  const y = reach.row * tile
  const w = (reach.to - reach.from + 1) * tile
  const body = g.createLinearGradient(0, y, 0, y + 12)
  body.addColorStop(0, '#9fe6fb')
  body.addColorStop(1, 'rgba(48, 132, 200, 0.75)')
  g.fillStyle = body
  g.fillRect(x, y, w, 11)
  g.fillStyle = '#f4fdff'
  g.fillRect(x, y, w, 2)
  g.fillStyle = 'rgba(244, 253, 255, 0.75)'
  for (let i = 0; i * 28 < w; i++) {
    const run = (i * 28 + w - ((tick * 1.8) % w)) % w
    g.fillRect(x + run, y + 4 + (i % 2) * 3, Math.min(12, w - run), 1.5)
  }
  for (let i = 0; i < 6; i++) {
    const fall = (tick * 1.7 + i * 9) % 54
    g.fillStyle = `rgba(190, 238, 252, ${0.8 - fall / 70})`
    g.fillRect(x - 1 - (i % 3) * 3 - fall / 12, y + 3 + fall, 3, 9)
  }
}

/** The source: a ring of old brass the first water of all rises out of. */
export function drawHeadwaterSpring(
  g: Ink,
  x: number,
  floor: number,
  tick: number,
) {
  g.fillStyle = 'rgba(214, 246, 255, 0.35)'
  g.beginPath()
  g.ellipse(x, floor - 16, 74, 40 + Math.sin(tick / 26) * 3, 0, 0, Math.PI * 2)
  g.fill()
  g.lineWidth = 7
  g.strokeStyle = '#7a5226'
  g.beginPath()
  g.ellipse(x, floor - 8, 60, 13, 0, 0, Math.PI * 2)
  g.stroke()
  g.lineWidth = 3
  g.strokeStyle = '#e8b85c'
  g.stroke()
  g.fillStyle = '#bdf0fb'
  g.beginPath()
  g.ellipse(x, floor - 9, 54, 9, 0, 0, Math.PI * 2)
  g.fill()
}
