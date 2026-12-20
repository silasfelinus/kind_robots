import type { StageDef } from './savePlumberLevels'

// sky-2 Orchard Updraft (GEN2-WORLDS.md section 5): the Upstream Sky course
// that 3-3's treetop firefly spout lands on. It opens on 3-1's springfruit
// slope (three climbing terraces, a ramp down and the windfall flats), then
// crosses cloud orchards over open sky in shifting wind: islands with
// springfruit on them, the lowest cloud with the Bypass Valve under it, a
// carried-fruit climb to the Golden Gear, the Wildwater field where the fruit
// becomes moons, and the Test, a springfruit chain on cloud posts in a
// crosswind that turns at every post.
export const ORCHARD_UPDRAFT_NODE_ID = 'sky-2'
const ROWS = 24
export const ORCHARD_UPDRAFT_COLS = 1100

type Span = { from: number; to: number; floor: number }

/** Cloud banks and islands, west to east; anything else is open sky. */
export const ORCHARD_UPDRAFT_ISLANDS: readonly Span[] = [
  { from: 0, to: 29, floor: 17 },
  // 3-1's springfruit slope: three terraces, a ramp down, the windfall flats.
  { from: 30, to: 49, floor: 15 },
  { from: 50, to: 69, floor: 13 },
  { from: 70, to: 89, floor: 11 },
  { from: 96, to: 119, floor: 17 },
  { from: 125, to: 149, floor: 17 },
  { from: 155, to: 209, floor: 17 },
  // The cloud orchards.
  { from: 214, to: 235, floor: 16 },
  { from: 240, to: 258, floor: 15 },
  { from: 263, to: 290, floor: 16 },
  { from: 295, to: 318, floor: 15 },
  { from: 323, to: 345, floor: 17 },
  { from: 350, to: 376, floor: 15 },
  { from: 399, to: 425, floor: 15 },
  { from: 430, to: 455, floor: 16 },
  { from: 460, to: 520, floor: 17 },
  { from: 525, to: 560, floor: 17 },
  { from: 565, to: 600, floor: 17 },
  { from: 605, to: 640, floor: 15 },
  { from: 645, to: 680, floor: 17 },
  { from: 685, to: 720, floor: 16 },
  { from: 725, to: 975, floor: 17 },
  { from: 1036, to: ORCHARD_UPDRAFT_COLS - 1, floor: 17 },
]

/** The slope's ramp down from the top terrace to the windfall flats. */
export const ORCHARD_UPDRAFT_RAMP = { from: 90, to: 95, top: 11 } as const

/**
 * Secret (to the w6-start downspout): past the sixth island a three-wide gap
 * drops past the lowest cloud, a slab she crosses on the main line, onto a
 * ledge beneath it. The Bypass Valve stands in the shade under the slab; a
 * springfruit at the ledge's open east end bounces her back up to the line.
 */
export const ORCHARD_LOWEST_CLOUD = {
  slab: { from: 380, to: 394, top: 17, bottom: 18 },
  ledge: { from: 377, to: 398, row: 22 },
  valve: { col: 386, row: 21 },
  fruit: { col: 397, row: 21 },
  trail: { col: 378, rows: [16, 18, 20] },
} as const

/**
 * Gear: a cloud ledge nine rows over the eleventh island, beyond a plain or
 * Springstep jump. The only springfruit near it grows on the island before,
 * so she lifts it, carries it over the gap, sets it under the ledge and
 * bounces up, in a steady crosswind that leans her off the ledge.
 */
export const ORCHARD_GEAR = {
  fruit: { col: 545, row: 16 },
  ledge: { from: 585, to: 590, row: 6 },
  gear: { col: 588, row: 5 },
  set: 587,
  wind: { from: 565, to: 600 },
} as const

/**
 * Wildwater, "Fruit Becomes Moons": the Wild Tap on the long cloud bank turns
 * the field's springfruit into three moons that orbit her in low gravity.
 * Falling onto a moon bounces her and the next orbit circles her new height,
 * so moon by moon she climbs past a hanging cloud pillar to the Pearl on top,
 * far above any jump. The main line walks under the pillar.
 */
export const ORCHARD_MOONS = {
  tap: { col: 812, row: 17 },
  field: { from: 805, to: 900 },
  pillar: { from: 860, to: 867, top: 4, bottom: 12 },
  pearl: { col: 863, row: 3 },
  gravity: 0.5,
  count: 3,
} as const

/**
 * Test: a springfruit chain in a crosswind. Eight one-tile cloud posts over
 * open sky, seven columns apart, each with a springfruit on top; a plain jump
 * spans one post's first gap and nothing more. The wind over each gap blows
 * the other way from the last, steady or gusting, so every bounce is steered
 * against a new push.
 */
export const ORCHARD_TEST = {
  checkpoint: { col: 965, row: 16 },
  posts: [981, 988, 995, 1002, 1009, 1016, 1023, 1030],
  top: 18,
  far: 1036,
  goal: { col: 1085, row: 16 },
} as const

export const ORCHARD_CHECKPOINTS = [
  { col: 200, row: 16 },
  { col: 470, row: 16 },
  { col: 790, row: 16 },
  ORCHARD_TEST.checkpoint,
] as const

export const ORCHARD_UPDRAFT_WIND: NonNullable<StageDef['windRooms']> = [
  { from: 96, to: 209, dir: -1 },
  { from: 236, to: 376, dir: 1 },
  { from: 399, to: 459, dir: -1 },
  {
    from: ORCHARD_GEAR.wind.from,
    to: ORCHARD_GEAR.wind.to,
    dir: 1,
    gust: 0.6,
    steady: true,
  },
  { from: 976, to: 987, dir: 1, gust: 0.5, steady: true },
  { from: 988, to: 994, dir: -1, gust: 0.5, steady: true },
  { from: 995, to: 1001, dir: 1, gust: 1 },
  { from: 1002, to: 1008, dir: -1, gust: 0.7 },
  { from: 1009, to: 1015, dir: 1, gust: 0.7, steady: true },
  { from: 1016, to: 1022, dir: -1, gust: 0.6, steady: true },
  { from: 1023, to: 1029, dir: 1, gust: 1 },
  { from: 1030, to: 1035, dir: -1, gust: 0.6 },
]

/** The clear-time pilot's plain walk across the Test (never in real runs). */
export const ORCHARD_PILOT_LEDGES: NonNullable<StageDef['pilotLedges']> = [
  { row: ORCHARD_TEST.top, from: 976, to: ORCHARD_TEST.far - 1 },
]

const EXTRAS: readonly [number, number, string][] = [
  [2, 16, '@'],
  [ORCHARD_TEST.goal.col, ORCHARD_TEST.goal.row, 'G'],
  ...ORCHARD_CHECKPOINTS.map(({ col, row }): [number, number, string] => [
    col,
    row,
    'K',
  ]),
  // The slope: a hare on the middle terrace, and a springfruit on the top
  // terrace that bounces her to a coin shelf near the sky.
  [58, 12, 'h'],
  [82, 10, 'x'],
  ...span(2, 78, 86, '='),
  ...span(1, 79, 85, 'o'),
  [105, 16, 'p'],
  [137, 16, 'x'],
  ...span(7, 134, 140, 'o'),
  [180, 16, 'p'],
  // The orchards: a fruit under a heart shelf, hares on the wider islands.
  [285, 15, 'x'],
  ...span(5, 282, 289, '='),
  ...span(4, 282, 287, 'o'),
  [289, 4, '+'],
  [270, 15, 'h'],
  [445, 15, 'h'],
  [505, 16, 'p'],
  [ORCHARD_LOWEST_CLOUD.valve.col + 4, ORCHARD_LOWEST_CLOUD.ledge.row - 1, 'o'],
  [ORCHARD_LOWEST_CLOUD.valve.col - 4, ORCHARD_LOWEST_CLOUD.ledge.row - 1, 'o'],
  ...ORCHARD_LOWEST_CLOUD.trail.rows.map((row): [number, number, string] => [
    ORCHARD_LOWEST_CLOUD.trail.col,
    row,
    'o',
  ]),
  [ORCHARD_LOWEST_CLOUD.fruit.col, ORCHARD_LOWEST_CLOUD.fruit.row, 'x'],
  // The Gear climb.
  [ORCHARD_GEAR.fruit.col, ORCHARD_GEAR.fruit.row, 'x'],
  ...span(
    ORCHARD_GEAR.ledge.row,
    ORCHARD_GEAR.ledge.from,
    ORCHARD_GEAR.ledge.to,
    '=',
  ),
  [ORCHARD_GEAR.gear.col, ORCHARD_GEAR.gear.row, '*'],
  [660, 16, 'h'],
  [700, 15, 'p'],
  // The moon field: coins ring the pillar's top.
  ...span(ORCHARD_MOONS.pillar.top - 2, 858, 869, 'o'),
  [760, 16, 'h'],
  // The Test: a springfruit on every post.
  ...ORCHARD_TEST.posts.map((col): [number, number, string] => [
    col,
    ORCHARD_TEST.top - 1,
    'x',
  ]),
  ...span(12, 1046, 1054, 'o'),
]

function span(
  row: number,
  from: number,
  to: number,
  glyph: string,
): [number, number, string][] {
  return Array.from({ length: to - from + 1 }, (_, i) => [from + i, row, glyph])
}

function terrain(col: number, row: number): string {
  const ramp = ORCHARD_UPDRAFT_RAMP
  if (col >= ramp.from && col <= ramp.to) {
    const top = ramp.top + (col - ramp.from)
    if (row === top) return '\\'
    return row > top ? '#' : '.'
  }
  const slab = ORCHARD_LOWEST_CLOUD.slab
  if (
    col >= slab.from &&
    col <= slab.to &&
    row >= slab.top &&
    row <= slab.bottom
  )
    return 'B'
  const ledge = ORCHARD_LOWEST_CLOUD.ledge
  if (col >= ledge.from && col <= ledge.to && row >= ledge.row) return '#'
  const pillar = ORCHARD_MOONS.pillar
  if (
    col >= pillar.from &&
    col <= pillar.to &&
    row >= pillar.top &&
    row <= pillar.bottom
  )
    return 'B'
  if (ORCHARD_TEST.posts.includes(col as never) && row >= ORCHARD_TEST.top)
    return 'B'
  const island = ORCHARD_UPDRAFT_ISLANDS.find(
    (s) => col >= s.from && col <= s.to,
  )
  if (!island) return '.'
  if (row >= island.floor) return '#'
  // Ground coins every seven columns on open cloud.
  if (row === island.floor - 1 && col % 7 === 3 && col > 6) return 'o'
  return '.'
}

export function orchardUpdraftRows(): string[] {
  const grid = Array.from({ length: ROWS }, (_, row) =>
    Array.from({ length: ORCHARD_UPDRAFT_COLS }, (_, col) => terrain(col, row)),
  )
  for (const [col, row, glyph] of EXTRAS) grid[row]![col] = glyph
  return grid.map((line) => line.join(''))
}

export const ORCHARD_UPDRAFT: StageDef = {
  code: ORCHARD_UPDRAFT_NODE_ID,
  name: 'Orchard Updraft',
  hostWorld: 3,
  secretExit: { ...ORCHARD_LOWEST_CLOUD.valve },
  windRooms: ORCHARD_UPDRAFT_WIND,
  pilotLedges: ORCHARD_PILOT_LEDGES,
  wildwater: {
    name: 'Fruit Becomes Moons',
    tap: { ...ORCHARD_MOONS.tap },
    pearl: { ...ORCHARD_MOONS.pearl },
    steps: [],
    fruitMoons: {
      from: ORCHARD_MOONS.field.from,
      to: ORCHARD_MOONS.field.to,
      gravity: ORCHARD_MOONS.gravity,
      count: ORCHARD_MOONS.count,
    },
  },
  rows: orchardUpdraftRows(),
}
