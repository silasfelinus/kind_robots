import type { StageDef } from './savePlumberLevels'

// sky-3 Cloudwell (GEN2-WORLDS.md section 5): the Upstream Sky course that
// 5-2's windmill updraft lands on. 5-2's wind corridors stand on end here:
// five cloud wells, each a tall shaft of updrafts, are joined by long glides
// down over open sky. The Bellows Glider is the whole course, so a booth waits
// at the foot of every well and by every checkpoint. The first well is one
// clean draught; the second hands her from side to side past baffles; the
// third is the Cloudwell itself, whose Wild Tap fills a dry chimney with cloud
// water to swim up; the fourth hides the Golden Gear beside the top of its
// draught; the fifth blows crosswinds between its draughts. The Test is one
// glide over open sky with nothing to stand on but three puffs of rising air.
export const CLOUDWELL_NODE_ID = 'sky-3'
export const CLOUDWELL_ROWS = 120

type Rect = { from: number; to: number; top: number; bottom: number }
type Shelf = { from: number; to: number; row: number }

/**
 * A well: `from` and `to` are its two wall columns, `floor` the row she walks
 * in on and `exit` the row of the ledge she leaves by, both solid rows. Its
 * roof's underside is `HEADROOM` rows over the exit unless `roof` says more.
 */
type Well = {
  from: number
  to: number
  floor: number
  exit: number
  roof?: number
}

const DOOR = 7
const HEADROOM = 10
const SHELF = 7

export const CLOUDWELL_WELLS = {
  first: { from: 44, to: 65, floor: 104, exit: 62 },
  baffles: { from: 153, to: 178, floor: 84, exit: 42 },
  cloud: { from: 262, to: 297, floor: 72, exit: 52 },
  gear: { from: 376, to: 401, floor: 90, exit: 46, roof: 30 },
  cross: { from: 486, to: 513, floor: 76, exit: 22 },
} as const satisfies Record<string, Well>
const WELLS: readonly Well[] = Object.values(CLOUDWELL_WELLS)

/** The updrafts, by well; the last three are the Test's puffs of rising air. */
export const CLOUDWELL_UPDRAFTS = {
  porch: { from: 27, to: 30, top: 95, bottom: 112 },
  first: [{ from: 51, to: 56, top: 56, bottom: 103 }],
  baffles: [
    { from: 155, to: 159, top: 66, bottom: 83 },
    { from: 171, to: 176, top: 50, bottom: 75 },
    { from: 155, to: 160, top: 35, bottom: 58 },
  ],
  cloud: [{ from: 289, to: 293, top: 47, bottom: 71 }],
  gear: [{ from: 388, to: 392, top: 38, bottom: 89 }],
  cross: [
    { from: 489, to: 492, top: 60, bottom: 75 },
    { from: 505, to: 509, top: 44, bottom: 72 },
    { from: 489, to: 493, top: 30, bottom: 54 },
    { from: 505, to: 510, top: 15, bottom: 38 },
  ],
  test: [
    { from: 552, to: 556, top: 18, bottom: 30 },
    { from: 588, to: 592, top: 18, bottom: 30 },
    { from: 624, to: 628, top: 18, bottom: 30 },
  ],
} as const

/** Cloud baffles across the wells: she steers from draught to draught. */
export const CLOUDWELL_BAFFLES: readonly Rect[] = [
  { from: 154, to: 164, top: 61, bottom: 62 },
  { from: 168, to: 177, top: 45, bottom: 46 },
  { from: 487, to: 497, top: 55, bottom: 56 },
  { from: 501, to: 512, top: 39, bottom: 40 },
  { from: 487, to: 498, top: 25, bottom: 26 },
]

/**
 * Banks and posts of the glides between the wells, west to east. Everything
 * else below them is open sky.
 */
export const CLOUDWELL_BANKS: readonly Shelf[] = [
  { from: 0, to: 23, row: 104 },
  { from: 34, to: 44, row: 104 },
  // The first glide: 5-2's mill posts, stepping down.
  { from: 84, to: 88, row: 70 },
  { from: 103, to: 106, row: 77 },
  { from: 122, to: 153, row: 84 },
  // The second glide: longer, with a low cloud beam over its last reach.
  { from: 200, to: 204, row: 50 },
  { from: 222, to: 225, row: 60 },
  { from: 243, to: 262, row: 72 },
  // The third glide: one narrow stilt under paper kites.
  { from: 325, to: 327, row: 66 },
  { from: 346, to: 376, row: 90 },
  // The fourth glide: headwind all the way, with a rest halfway.
  { from: 426, to: 430, row: 58 },
  { from: 455, to: 486, row: 76 },
  // The Test's far shore and the last bank.
  { from: 662, to: 712, row: 30 },
]
export const CLOUDWELL_COLS = 713

/** Low cloud beams that keep a glide down. */
export const CLOUDWELL_BEAMS: readonly Rect[] = [
  { from: 228, to: 238, top: 48, bottom: 52 },
]

/**
 * Wildwater, "Well Fills": the tap at the foot of the Cloudwell fills the dry
 * chimney over it with cloud water. She swims up between the baffles, chased
 * by nothing but the rising surface, to the Pearl under the chimney's lip.
 */
export const CLOUDWELL_FILL = {
  tap: { col: 272, row: 72 },
  chimney: { from: 263, to: 282, top: 14, bottom: 71 },
  divider: { from: 283, to: 284, top: 12, bottom: 64 },
  baffles: [
    { from: 263, to: 276, top: 58, bottom: 59 },
    { from: 269, to: 282, top: 48, bottom: 49 },
    { from: 263, to: 276, top: 38, bottom: 39 },
    { from: 269, to: 282, top: 28, bottom: 29 },
    { from: 263, to: 272, top: 19, bottom: 20 },
  ],
  pearl: { col: 266, row: 18 },
  rise: 420,
} as const

/**
 * Gear: a cloud nook by the fourth well's west wall, a row above the height
 * its draught lets go and four columns off it, so she pumps the bellows for
 * the last of the way.
 */
export const CLOUDWELL_GEAR = {
  nook: { from: 379, to: 383, row: 37 },
  gear: { col: 380, row: 36 },
} as const

/** Test: one glide with three gauge refills. */
export const CLOUDWELL_TEST = {
  launch: { from: 514, to: 524, row: 22 },
  shore: { from: 662, row: 30 },
  goal: { col: 700, row: 29 },
} as const

export const CLOUDWELL_CHECKPOINTS = [
  { col: 126, row: 83 },
  { col: 247, row: 71 },
  { col: 350, row: 89 },
  { col: 459, row: 75 },
  { col: 518, row: 21 },
] as const

/** Bellows booths: one at the start and one beside every checkpoint. */
export const CLOUDWELL_BOOTHS = [
  { col: 12, row: 103 },
  { col: 39, row: 103 },
  { col: 130, row: 83 },
  { col: 251, row: 71 },
  { col: 354, row: 89 },
  { col: 463, row: 75 },
  { col: 516, row: 21 },
] as const

export const CLOUDWELL_WIND: NonNullable<StageDef['windRooms']> = [
  { from: 89, to: 102, dir: -1, gust: 0.7 },
  { from: 107, to: 121, dir: -1, gust: 0.9 },
  { from: 205, to: 221, dir: 1, gust: 0.8 },
  { from: 226, to: 242, dir: -1, gust: 0.7 },
  { from: 328, to: 345, dir: -1, gust: 0.8 },
  { from: 409, to: 425, dir: -1, gust: 0.6, steady: true },
  { from: 431, to: 454, dir: -1, gust: 0.6, steady: true },
  // The fifth well leans her off each draught in turn.
  { from: 493, to: 500, dir: 1, gust: 0.8 },
  { from: 501, to: 504, dir: -1, gust: 0.8 },
  { from: 557, to: 587, dir: -1, gust: 0.5 },
  { from: 593, to: 623, dir: 1, gust: 0.5 },
  { from: 629, to: 661, dir: -1, gust: 0.5 },
]

const KITES: readonly (readonly [number, number])[] = [
  [214, 50],
  [318, 52],
  [336, 80],
  [441, 60],
  [572, 32],
  [608, 15],
  [644, 33],
]

const HEARTS: readonly (readonly [number, number])[] = [
  [104, 76],
  [366, 89],
  [428, 57],
]

/** Coins that draw the line of each glide and each draught. */
const TRAILS: readonly { from: [number, number]; to: [number, number] }[] = [
  { from: [73, 62], to: [82, 67] },
  { from: [91, 70], to: [100, 74] },
  { from: [109, 78], to: [119, 81] },
  { from: [187, 44], to: [198, 47] },
  { from: [206, 51], to: [219, 57] },
  { from: [227, 61], to: [240, 68] },
  { from: [306, 54], to: [322, 63] },
  { from: [330, 68], to: [343, 84] },
  { from: [410, 48], to: [424, 55] },
  { from: [433, 60], to: [452, 72] },
  { from: [526, 22], to: [550, 27] },
  { from: [560, 22], to: [586, 27] },
  { from: [596, 22], to: [622, 27] },
  { from: [632, 22], to: [660, 27] },
]

type Grid = string[][]

function fill(grid: Grid, rect: Rect, glyph: string) {
  for (
    let row = Math.max(0, rect.top);
    row <= Math.min(CLOUDWELL_ROWS - 1, rect.bottom);
    row++
  )
    for (let col = rect.from; col <= rect.to; col++) grid[row]![col] = glyph
}

function well(grid: Grid, { from, to, floor, exit, roof: high }: Well) {
  const roof = high ?? exit - HEADROOM
  fill(grid, { from, to: to + SHELF, top: floor, bottom: 999 }, '#')
  fill(grid, { from, to: from, top: roof, bottom: floor - DOOR }, 'B')
  fill(grid, { from: to, to: to + SHELF, top: exit, bottom: floor }, '#')
  fill(grid, { from: to, to, top: roof, bottom: exit - DOOR }, 'B')
  fill(grid, { from, to, top: roof - 1, bottom: roof }, 'B')
}

export function cloudwellRows(): string[] {
  const grid: Grid = Array.from({ length: CLOUDWELL_ROWS }, () =>
    Array.from({ length: CLOUDWELL_COLS }, () => '.'),
  )
  for (const { from, to, row } of CLOUDWELL_BANKS)
    fill(grid, { from, to, top: row, bottom: 999 }, '#')
  for (const each of WELLS) well(grid, each)
  for (const rect of [...CLOUDWELL_BAFFLES, ...CLOUDWELL_BEAMS])
    fill(grid, rect, 'B')
  // The Cloudwell's chimney rises past its well's roof.
  const { chimney, divider, baffles } = CLOUDWELL_FILL
  const west = CLOUDWELL_WELLS.cloud.from
  fill(grid, { ...chimney, top: chimney.top - 2 }, '.')
  fill(grid, { from: west, to: west, top: 12, bottom: 64 }, 'B')
  fill(grid, { from: west, to: divider.to, top: 11, bottom: 12 }, 'B')
  fill(grid, divider, 'B')
  for (const rect of baffles) fill(grid, rect, 'B')
  const launch = CLOUDWELL_TEST.launch
  fill(grid, { ...launch, top: launch.row, bottom: 999 }, '#')
  const nook = CLOUDWELL_GEAR.nook
  fill(grid, { ...nook, top: nook.row, bottom: nook.row }, '=')

  const put = (col: number, row: number, glyph: string) => {
    grid[row]![col] = glyph
  }
  const coin = (col: number, row: number) => {
    if (grid[row]![col] === '.') put(col, row, 'o')
  }
  for (const { from, to } of TRAILS)
    for (let i = 0; i <= 4; i++)
      coin(
        Math.round(from[0] + ((to[0] - from[0]) * i) / 4),
        Math.round(from[1] + ((to[1] - from[1]) * i) / 4),
      )
  const drafts = CLOUDWELL_UPDRAFTS
  for (const draft of [
    drafts.porch,
    ...drafts.first,
    ...drafts.baffles,
    ...drafts.cloud,
    ...drafts.gear,
    ...drafts.cross,
  ])
    for (let row = draft.top + 3; row < draft.bottom - 2; row += 5)
      coin(Math.floor((draft.from + draft.to) / 2), row)
  for (const row of [68, 54, 44, 34, 24]) {
    coin(row === 68 || row === 44 || row === 24 ? 279 : 266, row)
  }
  put(2, 103, '@')
  put(18, 103, 'p')
  put(140, 83, 'p')
  put(256, 71, 'h')
  put(470, 75, 'n')
  put(680, 29, 'h')
  for (const [col, row] of KITES) put(col, row, 'y')
  for (const [col, row] of HEARTS) put(col, row, '+')
  for (const { col, row } of CLOUDWELL_BOOTHS) put(col, row, '7')
  for (const { col, row } of CLOUDWELL_CHECKPOINTS) put(col, row, 'K')
  put(CLOUDWELL_GEAR.gear.col, CLOUDWELL_GEAR.gear.row, '*')
  put(CLOUDWELL_TEST.goal.col, CLOUDWELL_TEST.goal.row, 'G')
  for (let col = 666; col < 696; col += 6) coin(col, 29)
  return grid.map((line) => line.join(''))
}

export const CLOUDWELL: StageDef = {
  code: CLOUDWELL_NODE_ID,
  name: 'Cloudwell',
  hostWorld: 5,
  gurgleWaits: true,
  restockingBooths: true,
  updrafts: Object.values(CLOUDWELL_UPDRAFTS)
    .flat()
    .map((draft) => ({ ...draft })),
  windRooms: CLOUDWELL_WIND,
  wildwater: {
    name: 'Well Fills',
    tap: { ...CLOUDWELL_FILL.tap },
    pearl: { ...CLOUDWELL_FILL.pearl },
    steps: [],
    wellFills: {
      from: CLOUDWELL_FILL.chimney.from,
      to: CLOUDWELL_FILL.chimney.to,
      top: CLOUDWELL_FILL.chimney.top,
      bottom: CLOUDWELL_FILL.chimney.bottom,
      rise: CLOUDWELL_FILL.rise,
    },
  },
  rows: cloudwellRows(),
}
