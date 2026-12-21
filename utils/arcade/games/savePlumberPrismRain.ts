import type { StageDef } from './savePlumberLevels'

// sky-4 Prism Rain (GEN2-WORLDS.md section 5): the Upstream Sky course that
// 6-h's silent wall opens. 6-2's crystal bridges hang between cloud banks in
// steady rain and stand only while the glowpipes are lit. The first half
// lengthens the bridges, hides one row in a still pool and climbs a stair of
// them; then a squall front chases her over the gaps that Rose Chapel's rails
// close. Past the squall a cave under the bank hides the Bypass Valve (the
// w8-start downspout) until a Bottled Storm gust has ricocheted round three
// crystal faces into a shielded prism. The Gear crowns a tower of bridges, the
// Wildwater turns the rain into coloured platforms, and the Test is a run of
// three long bridges, each nearly as long as one pulse of light, under umbrella mites.
export const PRISM_RAIN_NODE_ID = 'sky-4'
const ROWS = 32
export const PRISM_RAIN_COLS = 874

type Span = { from: number; to: number; row: number }

/** Cloud banks and posts, west to east; anything else is open sky. */
export const PRISM_RAIN_BANKS: readonly Span[] = [
  { from: 0, to: 22, row: 26 },
  { from: 31, to: 40, row: 26 },
  { from: 53, to: 62, row: 25 },
  { from: 79, to: 92, row: 25 },
  { from: 122, to: 136, row: 18 },
  { from: 151, to: 153, row: 18 },
  { from: 172, to: 205, row: 18 },
  // The squall run: banks between the gaps the Rose rails close.
  { from: 212, to: 223, row: 18 },
  { from: 231, to: 242, row: 18 },
  { from: 249, to: 259, row: 18 },
  { from: 266, to: 279, row: 18 },
  { from: 286, to: 296, row: 18 },
  { from: 303, to: 317, row: 18 },
  { from: 324, to: 335, row: 18 },
  { from: 342, to: 355, row: 18 },
  { from: 362, to: 452, row: 18 },
  { from: 453, to: 460, row: 22 },
  { from: 461, to: 540, row: 26 },
  { from: 553, to: 556, row: 26 },
  { from: 575, to: 600, row: 24 },
  // The high banks: up a second stair with one rest, then west to east over a high pool.
  { from: 619, to: 624, row: 15 },
  { from: 635, to: 650, row: 12 },
  { from: 669, to: 672, row: 12 },
  { from: 691, to: 712, row: 24 },
  // The Test's two posts and its far bank.
  { from: 747, to: 750, row: 24 },
  { from: 789, to: 792, row: 24 },
  { from: 833, to: PRISM_RAIN_COLS - 1, row: 24 },
]

/** Crystal bridges: they stand only while the glowpipes are lit. */
export const PRISM_RAIN_BRIDGES: readonly Span[] = [
  { from: 23, to: 30, row: 26 },
  { from: 41, to: 52, row: 26 },
  { from: 63, to: 78, row: 25 },
  // A stair of short bridges, taken in one pulse.
  { from: 95, to: 101, row: 23 },
  { from: 104, to: 110, row: 21 },
  { from: 113, to: 119, row: 19 },
  { from: 137, to: 150, row: 18 },
  { from: 154, to: 171, row: 18 },
  { from: 541, to: 552, row: 26 },
  { from: 557, to: 574, row: 24 },
  // The second stair is steeper, and its rows alternate over the pool.
  { from: 603, to: 608, row: 21 },
  { from: 611, to: 616, row: 18 },
  { from: 627, to: 632, row: 13 },
  { from: 651, to: 658, row: 12 },
  { from: 661, to: 668, row: 11 },
  { from: 673, to: 680, row: 15 },
  { from: 683, to: 690, row: 19 },
]

/** Still pools: the bridges over them show only in the reflection. */
export const PRISM_RAIN_POOLS: NonNullable<StageDef['glowPools']> = [
  { from: 63, to: 78, surface: 28 },
  { from: 557, to: 574, surface: 28 },
  { from: 651, to: 668, surface: 16 },
]

/**
 * The squall: the view drives east at `speed`, faster than she walks
 * and slower than she sprints, and its front takes her if she falls behind.
 * Every gap is a plain
 * running jump; with 6-c Rose Chapel cleared, a rail closes it at the walking
 * surface and she can sprint straight through.
 */
export const PRISM_SQUALL = { from: 196, to: 372, speed: 3.4 } as const
export const PRISM_ROSE_ROW = 18
export const PRISM_ROSE_GAPS: readonly (readonly [number, number])[] = [
  [206, 211],
  [224, 230],
  [243, 248],
  [260, 265],
  [280, 285],
  [297, 302],
  [318, 323],
  [336, 341],
  [356, 361],
]
/** Low cloud blocks on the squall banks: a hop each, two tiles where tall. */
const SQUALL_BLOCKS: readonly { col: number; tall: 1 | 2 }[] = [
  { col: 217, tall: 1 },
  { col: 236, tall: 1 },
  { col: 253, tall: 1 },
  { col: 272, tall: 1 },
  { col: 290, tall: 1 },
  { col: 310, tall: 2 },
  { col: 329, tall: 1 },
  { col: 348, tall: 1 },
]

/**
 * Secret (to the w8-start downspout): a hole in the bank past the squall
 * drops into a crystal cave. A Bottled Storm gust fired east along its floor
 * turns up at the first face, west at the second and down at the third, into
 * a prism walled in on every other side. Lit, it opens the crystal door and
 * shows the Bypass Valve behind it. Two ledges climb back out.
 */
export const PRISM_CAVE = {
  hole: { from: 391, to: 395 },
  room: { from: 388, to: 428, top: 22, floor: 29 },
  ledges: [
    { from: 395, to: 397, row: 25 },
    { from: 391, to: 392, row: 22 },
  ],
  vial: { col: 401, row: 28 },
  faces: [
    { col: 412, row: 28, face: '/' },
    { col: 412, row: 23, face: '\\' },
    { col: 406, row: 23, face: '/' },
  ],
  prism: { col: 406, row: 25 },
  shot: { row: 29, from: 402, to: 410 },
  door: { col: 416, top: 26, bottom: 28 },
  valve: { col: 423, row: 28 },
} as const

/** Gear: a tower of three bridges over the bank, climbed in one pulse. */
export const PRISM_GEAR = {
  bridges: [
    { from: 436, to: 440, row: 15 },
    { from: 442, to: 446, row: 11 },
    { from: 436, to: 440, row: 7 },
  ],
  ledge: { from: 442, to: 446, row: 4 },
  gear: { col: 444, row: 3 },
} as const

/**
 * Wildwater, "Rain Splits Light": over the field each raindrop swells into a
 * coloured platform that sinks slowly to the bank. Lane by lane she climbs
 * the falling colours to the Pearl's ledge, far above any jump.
 */
export const PRISM_SPLIT = {
  tap: { col: 478, row: 26 },
  lanes: [484, 489, 494, 499, 504],
  top: 0,
  bottom: 26,
  width: 3,
  gap: 7,
  speed: 0.6,
  ledge: { from: 509, to: 512, row: 6 },
  pearl: { col: 511, row: 6 },
} as const

/** Test: three bridges, each run in a single pulse, under umbrella mites. */
export const PRISM_TEST = {
  bridges: [
    { from: 713, to: 746, row: 24 },
    { from: 751, to: 788, row: 24 },
    { from: 793, to: 832, row: 24 },
  ],
  rain: { period: 100, offsets: [7, 12, 9], max: 2, drift: -1 },
  goal: { col: 860, row: 23 },
} as const

export const PRISM_CHECKPOINTS = [
  { col: 128, row: 17 },
  { col: 178, row: 17 },
  { col: 380, row: 17 },
  { col: 468, row: 25 },
  { col: 581, row: 23 },
  { col: 700, row: 23 },
] as const

/** Glowpipes beside the bridges: they pulse with them, the tell. */
const PIPES: readonly { col: number; row: number }[] = [
  { col: 21, row: 26 },
  { col: 39, row: 26 },
  { col: 61, row: 25 },
  { col: 91, row: 25 },
  { col: 135, row: 18 },
  { col: 173, row: 18 },
  { col: 434, row: 18 },
  { col: 539, row: 26 },
  { col: 576, row: 24 },
  { col: 599, row: 24 },
  { col: 649, row: 12 },
  { col: 672, row: 12 },
  { col: 711, row: 24 },
  { col: 750, row: 24 },
  { col: 792, row: 24 },
]

const EXTRAS: readonly (readonly [number, number, string])[] = [
  [2, 25, '@'],
  [86, 24, 'o'],
  [130, 14, 'z'],
  [186, 17, 'i'],
  [386, 17, '+'],
  [420, 17, 'j'],
  [408, 13, 'z'],
  [518, 25, 'i'],
  [530, 21, 'z'],
  [590, 23, '+'],
  [642, 11, '+'],
  [845, 23, 'p'],
  [PRISM_TEST.goal.col, PRISM_TEST.goal.row, 'G'],
  [PRISM_GEAR.gear.col, PRISM_GEAR.gear.row, '*'],
]

/** Coins, `[from, to, row, step]`: over the bridges, gaps and the cave drop. */
const COINS: readonly (readonly [number, number, number, number])[] = [
  [8, 18, 25, 3],
  [24, 30, 23, 2],
  [42, 52, 23, 2],
  [64, 78, 22, 2],
  [96, 100, 20, 2],
  [105, 109, 18, 2],
  [114, 118, 16, 2],
  [138, 150, 15, 3],
  [155, 171, 15, 4],
  [425, 432, 17, 2],
  [442, 446, 8, 2],
  [482, 508, 25, 4],
  [542, 552, 23, 2],
  [558, 574, 21, 2],
  [604, 608, 18, 2],
  [612, 616, 15, 2],
  [620, 624, 12, 2],
  [652, 668, 8, 2],
  [674, 680, 12, 2],
  [684, 690, 16, 2],
  [714, 746, 21, 8],
  [752, 788, 21, 9],
  [794, 832, 21, 9],
]

type Rect = { from: number; to: number; top: number; bottom: number }

export function prismRainRows(): string[] {
  const grid = Array.from({ length: ROWS }, () =>
    Array.from({ length: PRISM_RAIN_COLS }, () => '.'),
  )
  const fill = ({ from, to, top, bottom }: Rect, glyph: string) => {
    for (let row = top; row <= Math.min(ROWS - 1, bottom); row++)
      for (let col = from; col <= to; col++) grid[row]![col] = glyph
  }
  const shelf = ({ from, to, row }: Span, glyph: string) =>
    fill({ from, to, top: row, bottom: row }, glyph)
  for (const { from, to, row } of PRISM_RAIN_BANKS)
    fill({ from, to, top: row, bottom: ROWS }, '#')
  for (const span of [
    ...PRISM_RAIN_BRIDGES,
    ...PRISM_GEAR.bridges,
    ...PRISM_TEST.bridges,
  ])
    shelf(span, ':')
  for (const { col, tall } of SQUALL_BLOCKS)
    fill(
      {
        from: col,
        to: col + 1,
        top: PRISM_ROSE_ROW - tall,
        bottom: PRISM_ROSE_ROW - 1,
      },
      'B',
    )
  const { hole, room, ledges, door, prism, valve } = PRISM_CAVE
  fill({ ...room, bottom: room.floor - 1 }, '.')
  fill({ ...hole, top: PRISM_ROSE_ROW, bottom: room.top }, '.')
  for (const ledge of ledges) shelf(ledge, '=')
  fill({ from: door.col, to: door.col, top: room.top, bottom: 28 }, 'B')
  // The prism's shield: open only from above.
  for (const col of [prism.col - 1, prism.col + 1])
    fill({ from: col, to: col, top: prism.row - 1, bottom: prism.row + 1 }, 'B')
  grid[prism.row + 1]![prism.col] = 'B'
  shelf(PRISM_GEAR.ledge, '=')
  for (const [from, to, row, step] of COINS)
    for (let col = from; col <= to; col += step)
      if (grid[row]![col] === '.') grid[row]![col] = 'o'
  for (const [from, to] of PRISM_ROSE_GAPS)
    grid[PRISM_ROSE_ROW - 4]![Math.floor((from + to) / 2)] = 'o'
  for (const row of [17, 20, 23, 26]) grid[row]![394] = 'o'
  for (const col of [valve.col - 3, valve.col + 3]) grid[28]![col] = 'o'
  for (const { col, row } of PRISM_CHECKPOINTS) grid[row]![col] = 'K'
  for (const [col, row, glyph] of EXTRAS) grid[row]![col] = glyph
  return grid.map((line) => line.join(''))
}

export const PRISM_RAIN: StageDef = {
  code: PRISM_RAIN_NODE_ID,
  name: 'Prism Rain',
  hostWorld: 6,
  storm: true,
  gurgleWaits: true,
  glowPools: PRISM_RAIN_POOLS,
  glowpipes: PIPES.map(({ col, row }) => ({
    col,
    top: row - 4,
    bottom: row - 1,
  })),
  autoScroll: { ...PRISM_SQUALL },
  switchBlocks: PRISM_ROSE_GAPS.map(([from, to]) => ({
    chapel: '6-c',
    row: PRISM_ROSE_ROW,
    from,
    to,
  })),
  secretExit: { ...PRISM_CAVE.valve },
  prismValve: true,
  crystalFaces: PRISM_CAVE.faces.map((face) => ({ ...face })),
  prismLocks: [
    {
      prisms: [{ ...PRISM_CAVE.prism, shot: { ...PRISM_CAVE.shot } }],
      door: { ...PRISM_CAVE.door },
      vial: { ...PRISM_CAVE.vial },
    },
  ],
  miteRain: {
    from: PRISM_TEST.bridges[0].from,
    to: PRISM_TEST.bridges[2].to,
    ...PRISM_TEST.rain,
  },
  wildwater: {
    name: 'Rain Splits Light',
    tap: { ...PRISM_SPLIT.tap },
    pearl: { ...PRISM_SPLIT.pearl },
    steps: [{ ...PRISM_SPLIT.ledge }],
    rainSplits: {
      lanes: PRISM_SPLIT.lanes,
      top: PRISM_SPLIT.top,
      bottom: PRISM_SPLIT.bottom,
      width: PRISM_SPLIT.width,
      gap: PRISM_SPLIT.gap,
      speed: PRISM_SPLIT.speed,
    },
  },
  rows: prismRainRows(),
}

type RainSplits = NonNullable<NonNullable<StageDef['wildwater']>['rainSplits']>

/** How many drops share one lane of Rain Splits Light. */
export function prismDropsPerLane(rain: RainSplits): number {
  return Math.ceil((rain.bottom - rain.top) / rain.gap)
}

/** A drop's top-left cell, `age` ticks after the tap: neighbours alternate. */
export function prismDropAt(
  rain: RainSplits,
  lane: number,
  index: number,
  age: number,
  tile: number,
): { x: number; y: number } {
  const run = prismDropsPerLane(rain) * rain.gap
  const start = index * rain.gap + (lane % 2) * (rain.gap / 2)
  const fallen = (start + (age * rain.speed) / tile) % run
  return { x: rain.lanes[lane]! * tile, y: (rain.top + fallen) * tile }
}

const DROP_COLORS = ['#ff7d8f', '#ffc15e', '#8fe38a', '#6fc4ff', '#c79bff']

/** A raindrop swollen into a coloured, flat-topped lens of light. */
export function drawPrismDrop(
  g: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  lane: number,
) {
  const color = DROP_COLORS[lane % DROP_COLORS.length]!
  g.fillStyle = color
  g.globalAlpha = 0.35
  g.beginPath()
  g.moveTo(x + 3, y + 4)
  g.quadraticCurveTo(x + w / 2, y + 26, x + w - 3, y + 4)
  g.closePath()
  g.fill()
  g.globalAlpha = 1
  g.fillRect(x, y, w, 6)
  g.fillStyle = 'rgba(255, 255, 255, 0.85)'
  g.fillRect(x + 2, y, w - 4, 2)
}
