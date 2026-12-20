import type { StageDef } from './savePlumberLevels'

// 8-f Spillway Bastion (GEN2-WORLDS.md World 8): a fortress built on a
// reversing spillway. She climbs the west spillway against the flow to the
// gatehouse, runs down the east spillway with it, finds the Gear behind the
// curtain at its foot and meets Undercurator Ewer, who bows before each pour
// and then plays the seven earlier mid-bosses' tricks in miniature: the
// medley is the course's Test.
export const SPILLWAY_BASTION_NODE_ID = '8-f'
export const BASTION_ROWS = 24
const CEILING = 1

export const BASTION_ENTRY = {
  start: 2,
  floor: 21,
  to: 39,
  vent: 24,
  foe: 31,
  tokens: [10, 12, 14, 16, 18],
}

const terraces = (
  from: number,
  widths: readonly number[],
  floors: readonly number[],
  pits: readonly (readonly number[])[],
) => {
  let col = from
  return floors.map((floor, index) => {
    const width = widths[index]!
    const terrace = {
      from: col,
      to: col + width - 1,
      floor,
      pits: (pits[index] ?? []).map((offset) => ({
        from: col + offset,
        to: col + offset + 2,
      })),
    }
    col += width
    return terrace
  })
}

/**
 * The west spillway climbs east in five terraces against water that runs
 * downhill (west); every so often the flow reverses and runs her way.
 */
export const SPILLWAY_WEST = terraces(
  40,
  [26, 26, 26, 26, 26],
  [19, 17, 15, 13, 11],
  [[], [8, 17], [9, 17], [8, 16], [9, 18]],
)
const WEST_END = SPILLWAY_WEST[SPILLWAY_WEST.length - 1]!.to
const GATEHOUSE_FROM = WEST_END + 1
const EAST_FROM = GATEHOUSE_FROM + 32
/** The east spillway runs down to its foot, its water flowing east. */
export const SPILLWAY_EAST = terraces(
  EAST_FROM,
  [20, 20, 20, 24],
  [13, 15, 17, 19],
  [[7], [5, 13], [6, 13], [8]],
)
const FOOT_FROM = SPILLWAY_EAST[SPILLWAY_EAST.length - 1]!.to + 1
/** How long the flow runs one way, and how long its reversal is warned. */
export const SPILLWAY_FLOW = { every: 300, warn: 75 }

/** Mid: the gatehouse over the crest, its pennant and two steam vents. */
export const BASTION_GATEHOUSE = {
  from: GATEHOUSE_FROM,
  to: EAST_FROM - 1,
  floor: 11,
  checkpoint: GATEHOUSE_FROM + 5,
  vents: [15, 23].map((o) => GATEHOUSE_FROM + o),
  tokens: [9, 11, 19, 27].map((o) => GATEHOUSE_FROM + o),
}

/** Sub: the overflow tunnels, a pipe room off the foot of the west spillway. */
const TUNNELS_LEFT = FOOT_FROM + 22 + 32 + 4
export const OVERFLOW_TUNNELS = {
  door: 51,
  left: TUNNELS_LEFT,
  width: 48,
  top: 10,
  floor: 19,
  exit: TUNNELS_LEFT + 3,
  baffles: [16, 32].map((o) => TUNNELS_LEFT + o),
  heart: TUNNELS_LEFT + 42,
  tokens: [7, 9, 11, 21, 23, 25, 27, 37, 39].map((o) => TUNNELS_LEFT + o),
}

/** The foot of the east spillway: the curtain, the Gear and the Wild Tap. */
export const BASTION_FOOT = {
  from: FOOT_FROM,
  to: FOOT_FROM + 21,
  floor: 19,
  curtain: {
    from: FOOT_FROM + 1,
    to: FOOT_FROM + 6,
    top: CEILING + 1,
    bottom: 18,
  },
  ledge: { from: FOOT_FROM + 2, to: FOOT_FROM + 5, row: 15 },
  gear: FOOT_FROM + 4,
  tap: FOOT_FROM + 11,
}

/**
 * Wildwater, "Backflow": the east spillway runs uphill as a moving
 * staircase. Water steps rise from its foot up over the terraces to the
 * crest above the gatehouse, where the Pearl waits on a ledge that only
 * Backflow's spray holds up, far above any jump from the gatehouse floor.
 */
export const BACKFLOW = {
  from: { col: FOOT_FROM - 4, row: 18 },
  to: { col: EAST_FROM + 1, row: 5 },
  count: 8,
  period: 900,
  width: 2,
  crest: { row: 5, from: EAST_FROM - 5, to: EAST_FROM + 3 },
  pearl: { col: EAST_FROM - 3, row: 4 },
}

/** Undercurator Ewer's arena, last in the keep. */
export const EWER_ARENA = {
  from: FOOT_FROM + 22,
  gate: FOOT_FROM + 24,
  boss: FOOT_FROM + 42,
  floor: 21,
  end: FOOT_FROM + 53,
}
export const BASTION_COLS = OVERFLOW_TUNNELS.left + OVERFLOW_TUNNELS.width

export type EwerTrick =
  'roller' | 'clack' | 'drip' | 'notes' | 'gale' | 'echo' | 'lunge'

/**
 * Phase two, the medley: the seven earlier fortress mid-bosses' tricks in
 * miniature, in world order, each with its owner's tell. Ticks are the tell
 * and the trick itself; a short rest (EWER_REST) follows each.
 */
export const EWER_MEDLEY: readonly {
  trick: EwerTrick
  from: string
  tell: number
  burst: number
  taunt: string
}[] = [
  {
    trick: 'roller',
    from: 'Foreman Flange',
    tell: 50,
    burst: 70,
    taunt: "Foreman Flange's whistle! Jump the roller!",
  },
  {
    trick: 'clack',
    from: 'Bosun Brine',
    tell: 50,
    burst: 34,
    taunt: "Bosun Brine's two clacks! Keep your distance!",
  },
  {
    trick: 'drip',
    from: 'Old Pulpjaw',
    tell: 48,
    burst: 26,
    taunt: "Old Pulpjaw's drips! Step out from under them!",
  },
  {
    trick: 'notes',
    from: 'The Calliope',
    tell: 72,
    burst: 110,
    taunt: "The Calliope's three pipes! Hop the notes!",
  },
  {
    trick: 'gale',
    from: 'The Weathercock',
    tell: 50,
    burst: 90,
    taunt: "The Weathercock's rattle! Lean into the gale!",
  },
  {
    trick: 'echo',
    from: 'The Echo Warden',
    tell: 40,
    burst: 74,
    taunt: "The Echo Warden's tilt! I ring back where you stood!",
  },
  {
    trick: 'lunge',
    from: 'Sir Steepwell',
    tell: 50,
    burst: 140,
    taunt: "Sir Steepwell's whistle! Jump the lunge!",
  },
]
/** Phase one: the bow before a pour, the pour, and the opening after it. */
export const EWER_BOW = 54
export const EWER_POUR = 40
export const EWER_OPEN = 150
/** The rest between medley tricks, and the dizzy bow after the last. */
export const EWER_REST = 40
export const EWER_DIZZY = 220
/**
 * The Echo Warden's echo: on each of three beats he marks where she stands,
 * and EWER_ECHO_DELAY ticks later a ring of that reach bursts there.
 */
export const EWER_ECHO_BEAT = 22
export const EWER_ECHO_DELAY = 26
export const EWER_ECHO_REACH = 14
/** Old Pulpjaw's slam reach, and the Weathercock's gale push. */
export const EWER_DRIP_REACH = 18
export const EWER_GALE = 1.4

/** A Backflow step's top-left corner (pixels) at tick `t`. */
export function backflowStepAt(index: number, t: number, tile: number) {
  const f = (t / BACKFLOW.period + index / BACKFLOW.count) % 1
  return {
    x: (BACKFLOW.from.col + (BACKFLOW.to.col - BACKFLOW.from.col) * f) * tile,
    y: (BACKFLOW.from.row + (BACKFLOW.to.row - BACKFLOW.from.row) * f) * tile,
  }
}

/** Every belt span of both spillways, for the reversing flow. */
export const SPILLWAY_SPANS: { row: number; from: number; to: number }[] = [
  ...SPILLWAY_WEST,
  ...SPILLWAY_EAST,
].flatMap((terrace) => {
  const edges = [
    terrace.from - 1,
    ...terrace.pits.flatMap((pit) => [pit.from, pit.to]),
    terrace.to + 1,
  ]
  return Array.from({ length: edges.length / 2 }, (_, i) => ({
    row: terrace.floor,
    from: edges[2 * i]! + 1,
    to: edges[2 * i + 1]! - 1,
  }))
})

function terraceCell(
  list: typeof SPILLWAY_WEST,
  belt: string,
  col: number,
  row: number,
): string | null {
  const terrace = list.find((t) => col >= t.from && col <= t.to)
  if (!terrace) return null
  if (terrace.pits.some((pit) => col >= pit.from && col <= pit.to))
    return row <= CEILING ? 'B' : '.'
  if (row <= CEILING) return 'B'
  if (row === terrace.floor) return belt
  return row > terrace.floor ? '#' : '.'
}

function tunnelCell(col: number, row: number): string {
  const t = OVERFLOW_TUNNELS
  const o = col - t.left
  if (row < t.top) return '.'
  if (o === 0 || o === t.width - 1 || row === t.top || row > t.floor) return 'B'
  if (row === t.floor) return col === t.exit ? 'E' : '#'
  if (t.baffles.includes(col) && row >= t.floor - 3) return '#'
  if (row === t.floor - 1 && col === t.heart) return '+'
  if (row === t.floor - 2 && t.tokens.includes(col)) return 'o'
  return '.'
}

function bastionCell(col: number, row: number): string {
  if (col >= OVERFLOW_TUNNELS.left) return tunnelCell(col, row)
  if (col > EWER_ARENA.end) return '.'
  if (row <= CEILING) return 'B'
  const west = terraceCell(SPILLWAY_WEST, '<', col, row)
  if (west) {
    if (col === OVERFLOW_TUNNELS.door && row === SPILLWAY_WEST[0]!.floor)
      return 'D'
    return west
  }
  const east = terraceCell(SPILLWAY_EAST, '>', col, row)
  if (east) return east
  if (col <= BASTION_ENTRY.to) {
    const e = BASTION_ENTRY
    if (row >= e.floor) return '#'
    if (row === e.floor - 1) {
      if (col === e.start) return '@'
      if (col === e.vent) return '^'
      if (col === e.foe) return 'p'
    }
    if (row === e.floor - 3 && e.tokens.includes(col)) return 'o'
    return '.'
  }
  if (col >= BASTION_GATEHOUSE.from && col <= BASTION_GATEHOUSE.to) {
    const g = BASTION_GATEHOUSE
    if (row >= g.floor) return '#'
    if (row === g.floor - 1) {
      if (col === g.checkpoint) return 'K'
      if (g.vents.includes(col)) return '^'
    }
    if (row === g.floor - 3 && g.tokens.includes(col)) return 'o'
    return '.'
  }
  if (col >= BASTION_FOOT.from && col <= BASTION_FOOT.to) {
    const f = BASTION_FOOT
    if (row >= f.floor) return '#'
    if (row === f.ledge.row && col >= f.ledge.from && col <= f.ledge.to)
      return '='
    if (row === f.ledge.row - 1 && col === f.gear) return '*'
    return '.'
  }
  const a = EWER_ARENA
  if (col === a.end) return 'B'
  if (row >= a.floor) return '#'
  if (row === a.floor - 1) {
    if (col === a.gate) return 'X'
    if (col === a.boss) return 'M'
  }
  return '.'
}

export const SPILLWAY_BASTION: StageDef = {
  code: SPILLWAY_BASTION_NODE_ID,
  name: 'Spillway Bastion',
  spillwayFlow: { ...SPILLWAY_FLOW, spans: SPILLWAY_SPANS },
  ewer: { gate: EWER_ARENA.gate, end: EWER_ARENA.end },
  wildwater: {
    name: 'Backflow',
    tap: { col: BASTION_FOOT.tap, row: BASTION_FOOT.floor },
    pearl: { ...BACKFLOW.pearl },
    steps: [{ ...BACKFLOW.crest }],
    backflow: {
      from: { ...BACKFLOW.from },
      to: { ...BACKFLOW.to },
      count: BACKFLOW.count,
      period: BACKFLOW.period,
      width: BACKFLOW.width,
    },
  },
  rows: Array.from({ length: BASTION_ROWS }, (_, row) =>
    Array.from({ length: BASTION_COLS }, (_, col) =>
      bastionCell(col, row),
    ).join(''),
  ),
}

/** The spillway curtain: falling water over the foot, hiding the Gear. */
export function drawSpillwayCurtain(
  g: CanvasRenderingContext2D,
  tile: number,
  tick: number,
) {
  const c = BASTION_FOOT.curtain
  const x = c.from * tile
  const w = (c.to - c.from + 1) * tile
  const top = c.top * tile
  const h = (c.bottom - c.top + 1) * tile
  g.fillStyle = 'rgba(120, 196, 232, 0.72)'
  g.fillRect(x, top, w, h)
  g.fillStyle = 'rgba(232, 248, 255, 0.55)'
  for (let i = 0; i < w; i += 7) {
    const fall = (tick * 3 + i * 11) % h
    g.fillRect(x + i + 1, top + fall, 2, 18)
    g.fillRect(x + i + 4, top + ((fall + h / 2) % h), 1, 12)
  }
  g.fillStyle = 'rgba(255, 255, 255, 0.7)'
  g.fillRect(x - 2, top + h - 3, w + 4, 3)
}

/** A Backflow step: a slab of uphill water with a foam lip. */
export function drawBackflowStep(
  g: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  tick: number,
) {
  g.fillStyle = 'rgba(86, 170, 222, 0.85)'
  g.fillRect(x, y, w, 10)
  g.fillStyle = '#e9fbff'
  g.fillRect(x, y, w, 2)
  g.fillStyle = 'rgba(233, 251, 255, 0.6)'
  g.fillRect(x + ((tick >> 2) % Math.max(1, w - 4)), y + 4, 4, 2)
}

/** Amber chevrons on a belt span that is about to reverse its flow. */
export function drawFlowWarning(
  g: CanvasRenderingContext2D,
  span: { row: number; from: number; to: number },
  dir: number,
  tile: number,
  tick: number,
) {
  if ((tick >> 3) % 2) return
  g.fillStyle = '#ffb347'
  const y = span.row * tile - 6
  for (let col = span.from; col <= span.to; col += 3) {
    const cx = col * tile + tile / 2
    g.beginPath()
    g.moveTo(cx - dir * 4, y - 4)
    g.lineTo(cx + dir * 4, y)
    g.lineTo(cx - dir * 4, y + 4)
    g.closePath()
    g.fill()
  }
}

/**
 * Undercurator Ewer, code-drawn until its art is delivered: a polite glazed
 * water jug with a spout, a handle, spectacles and a bow tie. `bow` tips him
 * forward (0 upright, 1 a full bow); `low` squashes him for a lunge.
 */
export function drawEwer(
  g: CanvasRenderingContext2D,
  e: {
    x: number
    y: number
    dir: number
    bow: number
    low: boolean
    flash: boolean
    dizzy: boolean
    tick: number
  },
) {
  g.save()
  g.translate(e.x, e.y)
  if (e.low) g.scale(1.25, 0.6)
  g.rotate(e.dir * e.bow * 0.6)
  g.fillStyle = e.flash ? '#ffffff' : '#3f86a8'
  g.beginPath()
  g.ellipse(0, -26, 20, 26, 0, 0, Math.PI * 2)
  g.fill()
  g.fillStyle = e.flash ? '#ffffff' : '#e7f1f2'
  g.fillRect(-10, -60, 20, 10)
  g.fillStyle = '#2a5a73'
  g.fillRect(-12, -62, 24, 4)
  g.beginPath()
  g.moveTo(e.dir * 10, -56)
  g.lineTo(e.dir * 26, -64)
  g.lineTo(e.dir * 24, -58)
  g.lineTo(e.dir * 10, -50)
  g.closePath()
  g.fill()
  g.strokeStyle = '#2a5a73'
  g.lineWidth = 4
  g.beginPath()
  g.arc(-e.dir * 20, -32, 10, -Math.PI / 2, Math.PI / 2, e.dir > 0)
  g.stroke()
  g.fillStyle = '#fff7d6'
  g.fillRect(e.dir * 2 - 8, -42, 6, 5)
  g.fillRect(e.dir * 2 + 2, -42, 6, 5)
  g.fillStyle = '#1b2f3d'
  g.fillRect(e.dir * 2 - 6, -41, 2, 3)
  g.fillRect(e.dir * 2 + 4, -41, 2, 3)
  g.fillStyle = '#d6475a'
  g.beginPath()
  g.moveTo(0, -30)
  g.lineTo(-7, -35)
  g.lineTo(-7, -25)
  g.lineTo(7, -35)
  g.lineTo(7, -25)
  g.closePath()
  g.fill()
  if (e.dizzy) {
    g.fillStyle = '#ffe08a'
    for (let i = 0; i < 3; i++) {
      const a = e.tick / 9 + (i * Math.PI * 2) / 3
      g.fillRect(Math.cos(a) * 16 - 2, -76 + Math.sin(a) * 4, 4, 4)
    }
  }
  g.restore()
}
