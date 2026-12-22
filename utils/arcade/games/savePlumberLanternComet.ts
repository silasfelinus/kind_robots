import { exactHypot } from '../exactMath'
import type { StageDef } from './savePlumberLevels'

// sky-5 Lantern Comet (GEN2-WORLDS.md section 5): the Upstream Sky course
// that 7-3's water-tower drain lands on. 7-1's sign run crosses the night sky
// here as strings of paper-lantern letters. The first signs blink as they do
// over the Night Market; then a comet made of lanterns passes overhead again
// and again, and the signs stand only under its tail, so she chases it from
// island to island. The Gear hangs at the end of a high string of letters the
// tail also lights. In the Wildwater she rides the comet itself, and the Test
// is a run at the comet's own speed while the letters go out behind her.
export const LANTERN_COMET_NODE_ID = 'sky-5'
const ROWS = 26
export const LANTERN_COMET_COLS = 1012

type Span = { from: number; to: number; row: number }
type Hole = readonly [number, number]

/** Lantern barges and islands, west to east; anything else is night sky. */
export const LANTERN_COMET_BANKS: readonly Span[] = [
  { from: 0, to: 25, row: 20 },
  { from: 40, to: 52, row: 20 },
  { from: 73, to: 95, row: 16 },
  // Rests along the chase.
  { from: 132, to: 139, row: 16 },
  { from: 182, to: 190, row: 14 },
  { from: 239, to: 250, row: 14 },
  { from: 301, to: 330, row: 16 },
  { from: 352, to: 366, row: 8 },
  { from: 388, to: 432, row: 20 },
  // Under the comet's flight.
  { from: 450, to: 456, row: 20 },
  { from: 477, to: 484, row: 18 },
  { from: 503, to: 510, row: 20 },
  { from: 533, to: 540, row: 20 },
  { from: 559, to: 640, row: 20 },
  { from: 672, to: 690, row: 20 },
  { from: 761, to: 806, row: 20 },
  // The Test's roofs.
  { from: 832, to: 843, row: 20 },
  { from: 873, to: 882, row: 20 },
  { from: 925, to: 938, row: 20 },
  { from: 972, to: LANTERN_COMET_COLS - 1, row: 20 },
]

/**
 * Strings of lantern letters, spelled from `text` over and over. Holes break
 * a string: she jumps them on the run.
 */
export const LANTERN_COMET_SIGNS: readonly (Span & {
  text: string
  holes?: readonly Hole[]
})[] = [
  { from: 30, to: 36, row: 20, text: 'LANTERN' },
  { from: 56, to: 60, row: 18, text: 'NIGHT' },
  { from: 64, to: 69, row: 16, text: 'MARKET' },
  // The chase: these stand only under the comet's tail.
  {
    from: 96,
    to: 131,
    row: 16,
    text: 'FOLLOW·THE·COMET·',
    holes: [[112, 114]],
  },
  {
    from: 140,
    to: 181,
    row: 16,
    text: 'NOODLES·TEA·UMBRELLAS·',
    holes: [
      [152, 154],
      [167, 170],
    ],
  },
  {
    from: 191,
    to: 238,
    row: 14,
    text: 'OPEN·ALL·NIGHT·',
    holes: [
      [203, 205],
      [216, 219],
      [229, 231],
    ],
  },
  {
    from: 251,
    to: 300,
    row: 14,
    text: 'WISHES·MENDED·HERE·',
    holes: [
      [262, 264],
      [275, 278],
      [288, 290],
    ],
  },
  // The Gear's high string, a row past any jump from the one below.
  {
    from: 252,
    to: 285,
    row: 8,
    text: 'HIGHER·STILL·',
    holes: [
      [263, 265],
      [274, 276],
    ],
  },
  { from: 334, to: 339, row: 13, text: 'CLIMBS' },
  { from: 343, to: 348, row: 10, text: 'HIGHER' },
  { from: 370, to: 375, row: 11, text: 'DOWNTO' },
  { from: 379, to: 384, row: 15, text: 'THETAP' },
  { from: 436, to: 447, row: 20, text: 'LOOKOVERHEAD' },
  { from: 459, to: 474, row: 20, text: 'IT·COMES·BACK···' },
  { from: 487, to: 500, row: 18, text: 'EVERY·NIGHT···' },
  { from: 513, to: 530, row: 20, text: 'FOR·THOSE·WHO·RUN·' },
  { from: 543, to: 556, row: 20, text: 'NEARLY·THERE··' },
  { from: 643, to: 648, row: 17, text: 'PAPER·' },
  { from: 652, to: 657, row: 14, text: 'KITES·' },
  { from: 661, to: 668, row: 17, text: 'FLY·HIGH' },
  // The second, faster pass.
  {
    from: 691,
    to: 760,
    row: 20,
    text: 'FASTER·THAN·THE·NIGHT·MARKET·TRAIN·',
    holes: [
      [704, 707],
      [719, 722],
      [734, 738],
      [748, 751],
    ],
  },
  // The Test: letters that go out behind her.
  { from: 812, to: 827, row: 20, text: 'RUN·RUN·RUN·RUN·' },
  { from: 849, to: 868, row: 20, text: 'DONT·LOOK·BACK······' },
  { from: 887, to: 899, row: 18, text: 'KEEP·GOING···' },
  { from: 904, to: 920, row: 20, text: 'ALMOST·MORNING···' },
  { from: 943, to: 967, row: 20, text: 'CATCH·THE·LANTERN·COMET··' },
]

/**
 * The comet's passes. Over columns `from`..`to` its head runs east at `speed`
 * pixels a tick, one pass every `spacing` pixels, and a letter stands for
 * `length` pixels behind the head.
 */
export const LANTERN_COMET_TAILS: NonNullable<StageDef['cometTails']> = [
  { from: 96, to: 300, speed: 3.2, length: 176, spacing: 800 },
  { from: 691, to: 760, speed: 3.8, length: 160, spacing: 880 },
]

/**
 * Wildwater, "Tail Catches": the comet stoops to the edge of the tap's island
 * and waits. Once she steps on it flies its course high over the signs. She
 * hops the lantern blocks at her feet and ducks the beams at her head, and
 * near the end jumps from its back for the Pearl.
 */
export const LANTERN_COMET_RIDE = {
  tap: { col: 424, row: 20 },
  path: [
    { col: 433, row: 20 },
    { col: 438, row: 20 },
    { col: 449, row: 10 },
    { col: 469, row: 10 },
    { col: 476, row: 6 },
    { col: 497, row: 6 },
    { col: 506, row: 12 },
    { col: 527, row: 12 },
    { col: 535, row: 7 },
    { col: 556, row: 7 },
    { col: 566, row: 13 },
    { col: 580, row: 13 },
  ],
  speed: 2.5,
  width: 4,
  hops: [
    { col: 461, row: 9 },
    { col: 517, row: 11 },
    { col: 546, row: 6 },
    { col: 553, row: 6 },
  ],
  beams: [
    { from: 488, to: 489, row: 4 },
    { from: 524, to: 525, row: 10 },
  ],
  pearl: { col: 577, row: 11 },
} as const

/** Gear: at the end of the high string, past the chase's last holes. */
export const LANTERN_COMET_GEAR = {
  step: { from: 246, to: 249, row: 10 },
  ledge: { from: 286, to: 290, row: 7 },
  gear: { col: 288, row: 6 },
} as const

/**
 * Test, a forced-speed run: the view flies east with the comet at `speed`,
 * well over a walk. Letters light under the comet's tail and go out near the
 * trailing edge, and whoever falls behind is lost.
 */
export const LANTERN_COMET_TEST = {
  scroll: { from: 795, to: 984, speed: 3.6 },
  signs: { from: 807, to: 971 },
  blocks: [
    { col: 838, row: 19 },
    { col: 931, row: 19 },
  ],
  goal: { col: 1000, row: 19 },
} as const

export const LANTERN_COMET_CHECKPOINTS = [
  { col: 80, row: 15 },
  { col: 244, row: 13 },
  { col: 398, row: 19 },
  { col: 588, row: 19 },
  { col: 772, row: 19 },
] as const

const EXTRAS: readonly (readonly [number, number, string])[] = [
  [2, 19, '@'],
  [18, 19, 'p'],
  [48, 19, 'r'],
  [88, 15, 'p'],
  [160, 10, 'y'],
  [212, 8, 'y'],
  [186, 13, '+'],
  [318, 15, 'T'],
  [360, 7, 'o'],
  [410, 19, 'p'],
  [480, 17, '+'],
  [522, 15, 'y'],
  [600, 19, 'p'],
  [620, 19, 't'],
  [655, 8, 'y'],
  [682, 19, 'p'],
  [785, 19, '+'],
  [LANTERN_COMET_GEAR.gear.col, LANTERN_COMET_GEAR.gear.row, '*'],
  [LANTERN_COMET_TEST.goal.col, LANTERN_COMET_TEST.goal.row, 'G'],
]

function inHole(col: number, holes: readonly Hole[] = []): boolean {
  return holes.some(([from, to]) => col >= from && col <= to)
}

/** The letter painted on a sign cell (a middle dot is a plain lantern). */
export function lanternCometLetter(
  col: number,
  row: number,
): string | undefined {
  const sign = LANTERN_COMET_SIGNS.find(
    (s) => row === s.row && col >= s.from && col <= s.to,
  )
  return sign?.text[(col - sign.from) % sign.text.length]
}

export function lanternCometRows(): string[] {
  const grid = Array.from({ length: ROWS }, () =>
    Array.from({ length: LANTERN_COMET_COLS }, () => '.'),
  )
  const line = ({ from, to, row }: Span, glyph: string) => {
    for (let col = from; col <= to; col++) grid[row]![col] = glyph
  }
  for (const { from, to, row } of LANTERN_COMET_BANKS)
    for (let y = row; y < ROWS; y++) line({ from, to, row: y }, '#')
  for (const { from, to, row, holes } of LANTERN_COMET_SIGNS)
    for (let col = from; col <= to; col++) {
      if (inHole(col, holes)) continue
      grid[row]![col] = ':'
      if ((col - from) % 4 === 2) grid[row - 3]![col] = 'o'
    }
  for (const { col, row } of [
    ...LANTERN_COMET_RIDE.hops,
    ...LANTERN_COMET_TEST.blocks,
  ])
    grid[row]![col] = 'B'
  for (const beam of LANTERN_COMET_RIDE.beams) line(beam, 'B')
  line(LANTERN_COMET_GEAR.step, '=')
  line(LANTERN_COMET_GEAR.ledge, '=')
  for (const { col, row } of LANTERN_COMET_CHECKPOINTS) grid[row]![col] = 'K'
  for (const [col, row, glyph] of EXTRAS) grid[row]![col] = glyph
  return grid.map((cells) => cells.join(''))
}

export const LANTERN_COMET: StageDef = {
  code: LANTERN_COMET_NODE_ID,
  name: 'Lantern Comet',
  hostWorld: 7,
  gurgleWaits: true,
  cometTails: LANTERN_COMET_TAILS,
  cometScroll: { ...LANTERN_COMET_TEST.signs },
  autoScroll: { ...LANTERN_COMET_TEST.scroll },
  wildwater: {
    name: 'Tail Catches',
    tap: { ...LANTERN_COMET_RIDE.tap },
    pearl: { ...LANTERN_COMET_RIDE.pearl },
    steps: [],
    cometRide: {
      path: LANTERN_COMET_RIDE.path,
      speed: LANTERN_COMET_RIDE.speed,
      width: LANTERN_COMET_RIDE.width,
    },
  },
  rows: lanternCometRows(),
}

export type CometTail = NonNullable<StageDef['cometTails']>[number]

/** In the Test, how much of the view (pixels from its left edge) is lit. */
export const COMET_SCROLL_LIT = { from: 40, to: 544, head: 440 } as const

/** How far (px) behind the nearest comet head column `col` sits at tick `t`. */
export function cometBehind(
  tail: CometTail,
  col: number,
  t: number,
  tile: number,
): number {
  const at = (col - tail.from) * tile + tile / 2
  const d = tail.speed * t - at
  return ((d % tail.spacing) + tail.spacing) % tail.spacing
}

/** The comet's position, in pixels, once it has flown `gone` pixels. */
export function cometRideAt(
  path: readonly { col: number; row: number }[],
  gone: number,
  tile: number,
): { x: number; y: number } {
  let left = gone / tile
  for (let i = 1; i < path.length; i++) {
    const a = path[i - 1]!
    const b = path[i]!
    const leg = exactHypot(b.col - a.col, b.row - a.row)
    if (left <= leg) {
      const f = left / leg
      return {
        x: (a.col + (b.col - a.col) * f) * tile,
        y: (a.row + (b.row - a.row) * f) * tile,
      }
    }
    left -= leg
  }
  const end = path[path.length - 1]!
  return { x: end.col * tile, y: end.row * tile }
}

/** The lantern comet: a glowing paper lantern head and a tail of sparks. */
export function drawLanternComet(
  g: CanvasRenderingContext2D,
  headX: number,
  y: number,
  length: number,
  tick: number,
) {
  g.save()
  const tail = g.createLinearGradient(headX, y, headX - length, y)
  tail.addColorStop(0, 'rgba(255, 214, 120, 0.75)')
  tail.addColorStop(1, 'rgba(255, 120, 90, 0)')
  g.fillStyle = tail
  g.beginPath()
  g.moveTo(headX, y - 11)
  g.lineTo(headX - length, y - 3)
  g.lineTo(headX - length, y + 3)
  g.lineTo(headX, y + 11)
  g.closePath()
  g.fill()
  g.fillStyle = 'rgba(255, 240, 190, 0.9)'
  for (let k = 0; k < 9; k++) {
    const back = (k * 37 + tick * 1.7) % length
    g.fillRect(headX - back, y - 6 + ((k * 5 + (tick >> 2)) % 12), 2, 2)
  }
  g.fillStyle = '#ffb04a'
  g.beginPath()
  g.ellipse(headX, y, 13, 11, 0, 0, Math.PI * 2)
  g.fill()
  g.fillStyle = '#fff3c4'
  g.beginPath()
  g.ellipse(headX, y, 7, 6, 0, 0, Math.PI * 2)
  g.fill()
  g.strokeStyle = '#8e3b2c'
  g.lineWidth = 1.5
  g.strokeRect(headX - 6, y - 13, 12, 3)
  g.strokeRect(headX - 6, y + 10, 12, 3)
  g.restore()
}

/** The night over the lantern strings, with a few slow stars. */
export function drawCometNight(
  g: CanvasRenderingContext2D,
  w: number,
  h: number,
  camera: number,
  tick: number,
) {
  const night = g.createLinearGradient(0, 0, 0, h)
  night.addColorStop(0, 'rgba(14, 16, 48, 0.94)')
  night.addColorStop(1, 'rgba(70, 40, 92, 0.86)')
  g.fillStyle = night
  g.fillRect(0, 0, w, h)
  for (let k = 0; k < 40; k++) {
    const x = (((k * 83 - camera * 0.08) % w) + w) % w
    const twinkle = (tick + k * 23) % 90 < 60 ? 0.8 : 0.35
    g.fillStyle = `rgba(255, 244, 214, ${twinkle})`
    g.fillRect(x, 26 + ((k * 47) % 170), 1 + (k % 2), 1 + (k % 2))
  }
}
