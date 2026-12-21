import type { StageDef } from './savePlumberLevels'

// Valveheart (GEN2-WORLDS.md World 8, map node 8-castle, Gen-1 stage 8-4).
// The inherited spine is the approach along the citadel's foot. East of it
// stands the heart: the heart gate (Mid), three arteries that each lead to a
// chamber climbing toward Lady Spigot's valve hall, the fight, then Teo's Tap and the escape, which rides
// the freed water back down to the outflow where Teo waits. The course is
// LIFT rows taller than the spine, so every inherited row moves down by LIFT.
export const VALVEHEART_CODE = '8-4'
export const VALVEHEART_NODE_ID = '8-castle'
/** Coming to the castle from this node's secret painting enters at the gate. */
export const VALVEHEART_BACK_GATE = { from: '8-h', front: '8-3' }

const SPINE_COLS = 476
const RISE = 12
const CHAMBERS = 3
export const VALVEHEART_LIFT = CHAMBERS * RISE
export const VALVEHEART_ROWS = VALVEHEART_LIFT + 24
const BOTTOM = VALVEHEART_ROWS - 1
const FOOT = VALVEHEART_LIFT + 21

/** Mid: the heart gate, a great valve door behind its pennant. */
export const HEART_GATE = {
  from: SPINE_COLS,
  to: SPINE_COLS + 33,
  floor: FOOT,
  checkpoint: SPINE_COLS + 9,
  door: SPINE_COLS + 20,
  tokens: [14, 16, 18, 24, 26].map((o) => SPINE_COLS + o),
}

const ARTERY_WIDTH = 112
const CHAMBER_WIDTH = 60
/** Each climb is an artery along one floor, then the chamber it feeds. */
const artery = (index: number) => {
  const from = HEART_GATE.to + 1 + index * (ARTERY_WIDTH + CHAMBER_WIDTH)
  return { from, to: from + ARTERY_WIDTH - 1, floor: FOOT - index * RISE }
}
const chamber = (index: number) => {
  const from = artery(index).to + 1
  return { from, to: from + CHAMBER_WIDTH - 1, floor: FOOT - index * RISE }
}
const pits = (from: number, starts: readonly number[], width: number) =>
  starts.map((o) => ({ from: from + o, to: from + o + width - 1 }))

/** The marina artery: lifts cross three locks of deep water. */
const marina = artery(0)
export const MARINA_ARTERY = {
  ...marina,
  pits: pits(marina.from, [14, 37, 60], 11),
  lifts: [19, 42, 65].map((o) => marina.from + o),
  crabs: [31, 54].map((o) => marina.from + o),
  vents: [84, 92, 100].map((o) => marina.from + o),
}

/** The crystal artery: long light bridges that fade with the pulse. */
const crystal = artery(1)
export const CRYSTAL_ARTERY = {
  ...crystal,
  pits: pits(crystal.from, [14, 42, 70], 14),
  sprites: [35, 63].map((o) => crystal.from + o),
  golem: crystal.from + 98,
  checkpoint: crystal.to - 3,
}

/** The sky artery: headwind gusts over broken floor. */
const sky = artery(2)
export const SKY_ARTERY = {
  ...sky,
  pits: pits(sky.from, [16, 28, 40, 58, 70, 82], 4),
  wind: [
    { from: sky.from + 12, to: sky.from + 47 },
    { from: sky.from + 54, to: sky.from + 89 },
  ],
  mites: [24, 66].map((o) => sky.from + o),
}

const at = (from: number, offsets: readonly number[]) =>
  offsets.map((o) => from + o)

/**
 * The auricles: paired pistons beat lub-dub, each pair half a beat apart,
 * and lift her over two bulkheads to the landing.
 */
const auricle = chamber(0)
export const HEART_AURICLES = {
  ...auricle,
  pistons: [
    { col: auricle.from + 9, rise: 4, phase: 0 },
    { col: auricle.from + 14, rise: 4, phase: 110 },
    { col: auricle.from + 27, rise: 8, phase: 0 },
    { col: auricle.from + 32, rise: 8, phase: 110 },
    { col: auricle.from + 45, rise: 12, phase: 0 },
  ],
  blocks: [
    { from: auricle.from + 17, to: auricle.from + 23, rise: 4 },
    { from: auricle.from + 24, to: auricle.from + 34, rise: 2 },
    { from: auricle.from + 35, to: auricle.from + 41, rise: 8 },
    { from: auricle.from + 42, to: auricle.from + 47, rise: 6 },
    { from: auricle.from + 48, to: auricle.to, rise: RISE },
  ],
  vents: [
    { col: auricle.from + 29, rise: 2 },
    { col: auricle.from + 38, rise: 8 },
  ],
}

/**
 * The septum: four belt treads that climb to the landing. Their flow turns
 * with the heart's pulse, and amber chevrons warn of each turn.
 */
const septum = chamber(1)
export const HEART_SEPTUM = {
  ...septum,
  treads: [0, 1, 2, 3].map((step) => ({
    from: septum.from + 9 + step * 11,
    to: septum.from + 17 + step * 11,
    rise: 3 * (step + 1),
  })),
  vents: [1, 2, 3].map((step) => ({
    col: septum.from + 8 + step * 11,
    rise: 3 * step - 1,
  })),
  landing: septum.from + 53,
}
export const HEART_PULSE = {
  every: 240,
  warn: 60,
  spans: HEART_SEPTUM.treads.map((tread) => ({
    row: septum.floor - tread.rise,
    from: tread.from,
    to: tread.to,
  })),
}

/**
 * The ventricle: the great valve wheel turns over a dry pit and carries
 * her up its east side to the landing. Off the top deck a service shelf
 * hides the pipe down to Teo's cell.
 */
const ventricle = chamber(2)
export const HEART_WHEEL = {
  ...ventricle,
  pit: {
    from: ventricle.from + 17,
    to: ventricle.from + 34,
    floor: ventricle.floor + 3,
  },
  wheel: {
    col: ventricle.from + 26,
    row: ventricle.floor - 6,
    radius: 6.5,
    count: 4,
    period: 600,
    deck: 3,
    look: 'gear' as const,
  },
  landing: ventricle.from + 35,
  /** The attract demo cannot time the wheel, so it climbs a plain stair. */
  pilotStair: [0, 4, 8].map((rise, step) => ({
    row: ventricle.floor - rise,
    from: ventricle.from + (step ? 24 + step * 4 : 17),
    to: ventricle.from + (step ? 27 + step * 4 : 34),
  })),
  shelf: {
    row: ventricle.floor - 17,
    from: ventricle.from + 11,
    to: ventricle.from + 21,
  },
  pipe: ventricle.from + 15,
}

const HALL_FROM = ventricle.to + 1
const HALL_FLOOR = ventricle.floor - RISE
/** Lady Spigot's valve hall: a pennant, then the gate and her four valves. */
export const VALVE_HALL = {
  from: HALL_FROM,
  floor: HALL_FLOOR,
  checkpoint: HALL_FROM + 4,
  heart: HALL_FROM + 8,
  gate: HALL_FROM + 13,
  boss: HALL_FROM + 28,
  valves: at(HALL_FROM + 13, [6, 12, 19, 25]),
  end: HALL_FROM + 44,
}

/**
 * Secret: Teo's cell, a sealed room under the valve hall. He keeps to the
 * far side of the bars, and the Gear he saved for her is on the top shelf.
 */
const CELL_LEFT = VALVE_HALL.gate + 2
export const TEO_CELL = {
  left: CELL_LEFT,
  right: CELL_LEFT + 29,
  top: HALL_FLOOR + 9,
  floor: HALL_FLOOR + 21,
  exit: CELL_LEFT + 3,
  ledges: [
    { row: HALL_FLOOR + 18, from: CELL_LEFT + 8, to: CELL_LEFT + 10 },
    { row: HALL_FLOOR + 15, from: CELL_LEFT + 13, to: CELL_LEFT + 15 },
    { row: HALL_FLOOR + 13, from: CELL_LEFT + 18, to: CELL_LEFT + 20 },
  ],
  vents: at(CELL_LEFT, [12, 17]),
  gear: { col: CELL_LEFT + 19, row: HALL_FLOOR + 12 },
  bars: CELL_LEFT + 22,
  teo: CELL_LEFT + 25,
}

const TERRACES = 12
const TERRACE_WIDTH = 28
const DROP = 3
type TerraceTrial = 'run' | 'pit' | 'pits' | 'beam' | 'span' | 'foes' | 'flag'
const TRIALS: readonly TerraceTrial[] = [
  'run',
  'pit',
  'foes',
  'pits',
  'beam',
  'span',
  'flag',
  'pits',
  'foes',
  'beam',
  'span',
  'pits',
]
/**
 * Test: the escape. Twelve flowing terraces step down from the valve hall to
 * the outflow with the citadel's whole flood rolling in behind her.
 */
export const HEART_ESCAPE = {
  from: VALVE_HALL.end + 1,
  speed: 2.3,
  terraces: TRIALS.map((trial, index) => {
    const from = VALVE_HALL.end + 1 + index * TERRACE_WIDTH
    return {
      trial,
      from,
      to: from + TERRACE_WIDTH - 1,
      floor: HALL_FLOOR + DROP * (index + 1),
    }
  }),
}
type Terrace = (typeof HEART_ESCAPE.terraces)[number]

const terracePits = ({ trial, from }: Terrace) => {
  if (trial === 'pit') return [{ from: from + 13, to: from + 16 }]
  if (trial === 'pits')
    return [
      { from: from + 9, to: from + 11 },
      { from: from + 19, to: from + 22 },
    ]
  if (trial === 'span') return [{ from: from + 10, to: from + 20 }]
  return []
}

const OUTFLOW_FROM = HEART_ESCAPE.from + TERRACES * TERRACE_WIDTH
export const HEART_OUTFLOW = {
  from: OUTFLOW_FROM,
  to: OUTFLOW_FROM + 47,
  floor: FOOT,
  calm: OUTFLOW_FROM + 6,
  pearl: OUTFLOW_FROM + 16,
  teo: OUTFLOW_FROM + 32,
}
export const VALVEHEART_COLS = HEART_OUTFLOW.to + 1

export type SpigotTrick =
  | 'gutter'
  | 'tide'
  | 'orchard'
  | 'chime'
  | 'gale'
  | 'crystal'
  | 'rain'
  | 'stardrain'
type SpigotAct = {
  trick: SpigotTrick
  world: string
  tell: number
  burst: number
  /** Half-width in pixels of the water an opened valve throws up. */
  reach: number
}
/**
 * Lady Spigot's three phases echo the worlds in order. Whichever valve
 * hisses is the one she opens. In the last act every valve hisses but one:
 * Teo is behind the quiet valve, and opens it on her cue (X).
 */
export const SPIGOT_PHASES: readonly (readonly SpigotAct[])[] = [
  [
    { trick: 'gutter', world: 'BLUEBELL', tell: 66, burst: 44, reach: 20 },
    { trick: 'tide', world: 'MARINA', tell: 62, burst: 44, reach: 20 },
    { trick: 'orchard', world: 'ORCHARD', tell: 62, burst: 78, reach: 20 },
  ],
  [
    { trick: 'chime', world: 'FAIR', tell: 60, burst: 84, reach: 20 },
    { trick: 'gale', world: 'CLOUDRAIL', tell: 60, burst: 84, reach: 22 },
    { trick: 'crystal', world: 'UNDERWORKS', tell: 60, burst: 78, reach: 20 },
  ],
  [
    { trick: 'rain', world: 'ROOFTOPS', tell: 80, burst: 64, reach: 36 },
    { trick: 'stardrain', world: 'STARDRAIN', tell: 150, burst: 64, reach: 60 },
  ],
]
export const SPIGOT_REST = 34
/** How long she is winded after a phase's last act, open to a stomp. */
export const SPIGOT_OPEN = 160
/** How long Teo's valve leaves her reeling. */
export const SPIGOT_REELING = 230
export const SPIGOT_GALE = 1.4
export const SPIGOT_BEAT = 22
export const SPIGOT_RING_DELAY = 26
export const SPIGOT_RING_REACH = 14
export const SPIGOT_FRUIT_SPEED = 4.6

type Grid = string[][]

function fill(
  grid: Grid,
  left: number,
  top: number,
  right: number,
  bottom: number,
  ch: string,
) {
  for (let row = Math.max(0, top); row <= Math.min(BOTTOM, bottom); row++)
    for (let col = left; col <= right; col++) grid[row]![col - SPINE_COLS] = ch
}

function put(grid: Grid, col: number, row: number, ch: string) {
  grid[row]![col - SPINE_COLS] = ch
}

function shell(
  grid: Grid,
  room: { from: number; to: number; floor: number },
  ceiling: number,
) {
  fill(grid, room.from, room.floor, room.to, BOTTOM, '#')
  fill(grid, room.from, ceiling - 2, room.to, ceiling, '#')
}

function heartGate(grid: Grid) {
  const gate = HEART_GATE
  shell(grid, gate, gate.floor - 18)
  put(grid, gate.checkpoint, gate.floor - 1, 'K')
  for (const col of gate.tokens) put(grid, col, gate.floor - 3, 'o')
}

type Artery = ReturnType<typeof artery> & {
  pits: readonly { from: number; to: number }[]
}

function channel(grid: Grid, room: Artery) {
  shell(grid, room, room.floor - 13)
  for (const pit of room.pits) {
    fill(grid, pit.from, room.floor, pit.to, room.floor + 1, '.')
    fill(grid, pit.from, room.floor + 2, pit.to, room.floor + 4, 'w')
  }
}

function arteries(grid: Grid) {
  const { floor } = MARINA_ARTERY
  channel(grid, MARINA_ARTERY)
  for (const col of MARINA_ARTERY.lifts) {
    put(grid, col, floor, 'L')
    for (const o of [-2, 0, 2]) put(grid, col + o, floor - 4, 'o')
  }
  for (const col of MARINA_ARTERY.crabs) put(grid, col, floor - 1, 'k')
  for (const col of MARINA_ARTERY.vents) put(grid, col, floor - 1, '^')

  channel(grid, CRYSTAL_ARTERY)
  const deck = CRYSTAL_ARTERY.floor
  for (const pit of CRYSTAL_ARTERY.pits) {
    fill(grid, pit.from, deck, pit.to, deck, ':')
    for (const o of [3, 6, 9]) put(grid, pit.from + o, deck - 3, 'o')
  }
  for (const col of CRYSTAL_ARTERY.sprites) put(grid, col, deck - 5, 'z')
  put(grid, CRYSTAL_ARTERY.golem, deck - 1, 'j')
  put(grid, CRYSTAL_ARTERY.checkpoint, deck - 1, 'K')

  channel(grid, SKY_ARTERY)
  for (const gust of SKY_ARTERY.wind) fill(grid, gust.from, 0, gust.to, 0, '~')
  for (const pit of SKY_ARTERY.pits)
    put(grid, pit.from + 2, SKY_ARTERY.floor - 5, 'o')
  for (const col of SKY_ARTERY.mites) put(grid, col, SKY_ARTERY.floor - 6, 'n')
}

function auricles(grid: Grid) {
  const room = HEART_AURICLES
  shell(grid, room, room.floor - 21)
  for (const block of room.blocks)
    fill(grid, block.from, room.floor - block.rise, block.to, BOTTOM, '#')
  for (const vent of room.vents)
    put(grid, vent.col, room.floor - vent.rise - 1, '^')
  for (const piston of room.pistons) {
    put(grid, piston.col, room.floor - piston.rise, 'P')
    put(grid, piston.col, room.floor - piston.rise - 3, 'o')
  }
}

function septumRoom(grid: Grid) {
  const room = HEART_SEPTUM
  shell(grid, room, room.floor - 21)
  for (const [step, tread] of room.treads.entries()) {
    const row = room.floor - tread.rise
    fill(grid, tread.from, row + 1, room.to, BOTTOM, '#')
    fill(grid, tread.from, row, tread.to, row, step % 2 ? '>' : '<')
    put(grid, tread.from + 3, row - 3, 'o')
    put(grid, tread.from + 5, row - 3, 'o')
  }
  for (const vent of room.vents)
    put(grid, vent.col, room.floor - vent.rise - 1, '^')
  fill(grid, room.landing, room.floor - RISE, room.to, BOTTOM, '#')
  put(grid, room.landing + 4, room.floor - RISE - 1, 'j')
}

function wheelRoom(grid: Grid) {
  const room = HEART_WHEEL
  shell(grid, room, room.floor - 24)
  fill(grid, room.pit.from, room.floor, room.pit.to, room.pit.floor - 1, '.')
  fill(grid, room.landing, room.floor - RISE, room.to, BOTTOM, '#')
  const { row, from, to } = room.shelf
  fill(grid, from, row, to, row, '#')
  fill(grid, room.pipe, row - 2, room.pipe, row - 1, 'D')
  for (const o of [6, 8, 10, 14, 17])
    put(grid, room.landing + o, room.floor - RISE - 3, 'o')
  put(grid, room.landing + 12, room.floor - RISE - 1, 'r')
}

function valveHall(grid: Grid) {
  const hall = VALVE_HALL
  shell(grid, { from: hall.from, to: hall.end, floor: hall.floor }, 5)
  put(grid, hall.checkpoint, hall.floor - 1, 'K')
  put(grid, hall.heart, hall.floor - 2, '+')
  put(grid, hall.gate, hall.floor - 1, 'X')
  put(grid, hall.boss, hall.floor - 1, 'M')
  fill(grid, hall.end, 6, hall.end, hall.floor - 1, 'B')
}

function teoCell(grid: Grid) {
  const cell = TEO_CELL
  fill(grid, cell.left, cell.top, cell.right, cell.floor + 1, 'B')
  fill(grid, cell.left + 1, cell.top + 1, cell.right - 1, cell.floor - 1, '.')
  fill(grid, cell.exit, cell.floor - 2, cell.exit, cell.floor - 1, 'E')
  for (const ledge of cell.ledges)
    fill(grid, ledge.from, ledge.row, ledge.to, ledge.row, '=')
  for (const col of cell.vents) put(grid, col, cell.floor - 1, '^')
  // Padlocked: there is no key on this course, so Teo stays on his side.
  fill(grid, cell.bars, cell.top + 1, cell.bars, cell.floor - 1, '[')
  put(grid, cell.gear.col, cell.gear.row, '*')
}

function terrace(grid: Grid, step: Terrace, index: number) {
  const { trial, from, to, floor } = step
  const roof = floor - DROP - 11
  if (index < TERRACES - 2) fill(grid, from, roof - 2, to, roof, '#')
  fill(grid, from, floor + 1, to, BOTTOM, '#')
  fill(grid, from, floor, to, floor, '>')
  for (const pit of terracePits(step)) {
    fill(grid, pit.from, floor, pit.to, floor + 1, '.')
    fill(grid, pit.from, floor + 2, pit.to, floor + 4, 'w')
    put(grid, pit.from + 1, floor - 4, 'o')
    put(grid, pit.to, floor - 4, 'o')
  }
  if (trial === 'span')
    fill(grid, from + 14, floor - 1, from + 16, floor - 1, '=')
  if (trial === 'beam') {
    fill(grid, from + 14, roof, from + 16, floor - 2, 'B')
    for (const o of [6, 8, 10, 20, 22]) put(grid, from + o, floor - 2, 'o')
  }
  if (trial === 'foes') {
    put(grid, from + 12, floor - 1, 'p')
    put(grid, from + 20, floor - 1, 'p')
  }
  if (trial === 'flag') put(grid, from + 8, floor - 1, 'K')
  if (trial === 'run' || trial === 'flag')
    for (const o of [12, 14, 16, 18, 20]) put(grid, from + o, floor - 3, 'o')
}

function outflow(grid: Grid) {
  const { from, to, floor } = HEART_OUTFLOW
  fill(grid, from, floor, to, BOTTOM, '#')
  put(grid, HEART_OUTFLOW.teo, floor - 1, 'G')
  for (const o of [22, 24, 26, 28]) put(grid, from + o, floor - 3, 'o')
}

function heartGrid(): Grid {
  const grid: Grid = Array.from({ length: VALVEHEART_ROWS }, () =>
    Array.from({ length: VALVEHEART_COLS - SPINE_COLS }, () => '.'),
  )
  heartGate(grid)
  arteries(grid)
  auricles(grid)
  septumRoom(grid)
  wheelRoom(grid)
  valveHall(grid)
  teoCell(grid)
  HEART_ESCAPE.terraces.forEach((step, index) => terrace(grid, step, index))
  outflow(grid)
  return grid
}

/** The Gen-1 spine, dropped to the citadel's foot, with the heart after it. */
export function valveheartRows(spine: readonly string[]): string[] {
  return heartGrid().map((line, row) => {
    const inherited = spine[row - VALVEHEART_LIFT]
    const approach = inherited
      ? // The Golden Gear moved to Teo's cell; its old room keeps a heart.
        inherited.slice(0, SPINE_COLS).replace('*', '+')
      : '.'.repeat(SPINE_COLS)
    return approach + line.join('')
  })
}

/** Everything 8-4 adds to its Gen-1 definition, apart from its rows. */
export const VALVEHEART_DEF: Omit<StageDef, 'code' | 'name' | 'rows'> = {
  pistonPhases: Object.fromEntries(
    HEART_AURICLES.pistons.map(({ col, phase }) => [col, phase]),
  ),
  spillwayFlow: HEART_PULSE,
  millWheels: [HEART_WHEEL.wheel],
  pilotLedges: HEART_WHEEL.pilotStair,
  spigot: { gate: VALVE_HALL.gate, end: VALVE_HALL.end, floor: HALL_FLOOR },
  autoScroll: {
    from: HEART_ESCAPE.from + 3,
    to: HEART_OUTFLOW.calm,
    speed: HEART_ESCAPE.speed,
  },
  wildwater: {
    name: "Teo's Tap",
    // Inside the wall by the hall's exit, out of her reach.
    tap: { col: VALVE_HALL.end, row: HALL_FLOOR },
    pearl: { col: HEART_OUTFLOW.pearl, row: HEART_OUTFLOW.floor },
    steps: [],
    teosTap: true,
  },
}

type Ink = CanvasRenderingContext2D

/** A wall valve: a pipe mouth and a wheel that spins while it hisses. */
export function drawHeartValve(
  g: Ink,
  x: number,
  floor: number,
  state: 'shut' | 'hiss' | 'open' | 'teo',
  tick: number,
  painted = false,
) {
  const y = floor - 34
  if (painted) {
    // The painted standpipe stands still; a lit ring says which valve moves.
    if (state === 'hiss' || state === 'teo') {
      g.strokeStyle = state === 'teo' ? '#8dffc4' : '#ff8a6b'
      g.lineWidth = 3
      g.beginPath()
      g.arc(x, y, 14 + Math.sin(tick / 4) * 1.5, 0, Math.PI * 2)
      g.stroke()
    }
    if (state === 'hiss') drawValveHiss(g, x, floor, tick)
    return
  }
  g.fillStyle = '#5c6f86'
  g.fillRect(x - 5, y, 10, 34)
  g.fillStyle = '#8fa5bb'
  g.fillRect(x - 5, y, 3, 34)
  g.fillStyle = '#3c4a60'
  g.fillRect(x - 13, floor - 7, 26, 7)
  const spin = state === 'shut' ? 0 : tick * (state === 'teo' ? 0.06 : 0.22)
  g.strokeStyle =
    state === 'hiss' ? '#ff8a6b' : state === 'teo' ? '#8dffc4' : '#e0b25c'
  g.lineWidth = 4
  g.beginPath()
  g.arc(x, y, 12, 0, Math.PI * 2)
  g.stroke()
  g.lineWidth = 3
  for (let spoke = 0; spoke < 3; spoke++) {
    const a = spin + (spoke * Math.PI) / 3
    g.beginPath()
    g.moveTo(x - Math.cos(a) * 12, y - Math.sin(a) * 12)
    g.lineTo(x + Math.cos(a) * 12, y + Math.sin(a) * 12)
    g.stroke()
  }
  if (state === 'hiss') drawValveHiss(g, x, floor, tick)
}

function drawValveHiss(g: Ink, x: number, floor: number, tick: number) {
  for (let puff = 0; puff < 5; puff++) {
    const rise = (tick * 1.8 + puff * 11) % 54
    g.fillStyle = `rgba(255, 255, 255, ${0.8 - rise / 70})`
    g.beginPath()
    g.arc(
      x + Math.sin(puff * 2 + rise / 9) * 9,
      floor - 10 - rise,
      4 + rise / 9,
      0,
      Math.PI * 2,
    )
    g.fill()
  }
}

/** The water an open valve throws to the ceiling. */
export function drawHeartGeyser(
  g: Ink,
  x: number,
  floor: number,
  reach: number,
  tick: number,
) {
  const top = floor - 240
  g.fillStyle = 'rgba(96, 188, 238, 0.66)'
  g.fillRect(x - reach, top, reach * 2, 240)
  g.fillStyle = 'rgba(232, 250, 255, 0.75)'
  for (let k = 0; k < reach; k += 6) {
    const rise = (tick * 9 + k * 23) % 224
    g.fillRect(x - reach + 3 + k * 2, floor - 16 - rise, 3, 16)
  }
  g.fillRect(x - reach - 4, floor - 5, reach * 2 + 8, 5)
}

/** Teo's knock on the quiet valve: rings that spread out of the pipe. */
export function drawTeoKnock(g: Ink, x: number, floor: number, tick: number) {
  const beat = tick % 40
  for (const start of [0, 9]) {
    const age = beat - start
    if (age < 0 || age > 18) continue
    g.strokeStyle = `rgba(141, 255, 196, ${1 - age / 18})`
    g.lineWidth = 2.5
    g.beginPath()
    g.arc(x, floor - 34, 15 + age, 0, Math.PI * 2)
    g.stroke()
  }
}

/** The heart gate: a round valve door that swings open as she arrives. */
export function drawHeartGate(g: Ink, x: number, floor: number, open: number) {
  g.fillStyle = '#2b3650'
  g.fillRect(x - 62, floor - 132, 124, 132)
  g.fillStyle = '#0f1628'
  g.beginPath()
  g.arc(x, floor - 58, 54, 0, Math.PI * 2)
  g.fill()
  g.strokeStyle = '#c99a4b'
  g.lineWidth = 8
  g.stroke()
  g.save()
  g.translate(x - 54, 0)
  g.scale(1 - open * 0.8, 1)
  g.fillStyle = '#7d3f4c'
  g.beginPath()
  g.arc(54, floor - 58, 48, 0, Math.PI * 2)
  g.fill()
  g.strokeStyle = '#ffcf82'
  g.lineWidth = 5
  g.beginPath()
  g.arc(54, floor - 58, 20, 0, Math.PI * 2)
  g.stroke()
  for (let spoke = 0; spoke < 4; spoke++) {
    const a = open * 3 + (spoke * Math.PI) / 4
    g.beginPath()
    g.moveTo(54 - Math.cos(a) * 34, floor - 58 - Math.sin(a) * 34)
    g.lineTo(54 + Math.cos(a) * 34, floor - 58 + Math.sin(a) * 34)
    g.stroke()
  }
  g.restore()
}

/** The bars of Teo's cell, between rows `top` and `bottom` (pixels). */
export function drawCellBars(g: Ink, x: number, top: number, bottom: number) {
  g.fillStyle = '#19233a'
  g.fillRect(x, top, 16, bottom - top)
  g.fillStyle = '#93a7bd'
  for (const o of [1, 6, 11]) g.fillRect(x + o, top, 3, bottom - top)
  g.fillStyle = '#c99a4b'
  for (let y = top + 24; y < bottom; y += 48) g.fillRect(x - 2, y, 20, 5)
}

/** The flood rolling in behind her, its crest at `x`, over the whole view. */
export function drawHeartFlood(
  g: Ink,
  x: number,
  top: number,
  height: number,
  tick: number,
) {
  g.fillStyle = 'rgba(58, 140, 206, 0.86)'
  g.beginPath()
  g.moveTo(x - 40, top)
  for (let y = 0; y <= height; y += 12)
    g.lineTo(x + Math.sin(tick / 5 + y / 21) * 5, top + y)
  g.lineTo(x - 40, top + height)
  g.closePath()
  g.fill()
  g.fillStyle = 'rgba(240, 252, 255, 0.92)'
  for (let y = 0; y < height; y += 13) {
    const lap = Math.sin(tick / 5 + y / 21) * 5
    g.beginPath()
    g.arc(x + lap, top + y, 5 + ((y + tick) % 7) / 2, 0, Math.PI * 2)
    g.fill()
  }
}
