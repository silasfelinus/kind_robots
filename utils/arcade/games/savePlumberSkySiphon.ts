import type { StageDef } from './savePlumberLevels'

// 8-3 The Sky Siphon (GEN2-WORLDS.md World 8): the inherited Gen-1 spine is
// the approach. The siphon itself rises east of it as twelve stacked
// chambers, each twelve rows above the last, so the course is LIFT rows
// taller than the spine and every inherited row moves down by LIFT.
const SPINE_COLS = 490
const CHAMBER_WIDTH = 48
const RISE = 12
const CEILING = 20

export type SiphonKind =
  'pistons' | 'belts' | 'updraft' | 'rose' | 'valve' | 'test'
const KINDS: readonly SiphonKind[] = [
  'pistons',
  'belts',
  'updraft',
  'rose',
  'pistons',
  'valve',
  'belts',
  'updraft',
  'pistons',
  'rose',
  'belts',
  'test',
]
export const SKY_SIPHON_LIFT = 66 + (KINDS.length - 6) * RISE
export const SKY_SIPHON_ROWS = SKY_SIPHON_LIFT + 24
const BOTTOM = SKY_SIPHON_ROWS - 1

export const SIPHON_CHAMBERS = KINDS.map((kind, index) => ({
  kind,
  index,
  from: SPINE_COLS + index * CHAMBER_WIDTH,
  to: SPINE_COLS + (index + 1) * CHAMBER_WIDTH - 1,
  floor: SKY_SIPHON_LIFT + 21 - index * RISE,
}))
type Chamber = (typeof SIPHON_CHAMBERS)[number]
const last = SIPHON_CHAMBERS[SIPHON_CHAMBERS.length - 1]!
export const SIPHON_SUMMIT = {
  from: last.to + 1,
  to: last.to + 24,
  floor: last.floor - RISE,
}
export const SKY_SIPHON_COLS = SIPHON_SUMMIT.to + 1
export const SIPHON_GOAL = {
  col: SIPHON_SUMMIT.from + 16,
  row: SIPHON_SUMMIT.floor,
}

/** Each chamber climbs to its landing, the floor of the next chamber. */
const LANDING: Record<SiphonKind, number> = {
  pistons: 26,
  belts: 32,
  updraft: 27,
  rose: 32,
  valve: 32,
  test: 29,
}
export const siphonLanding = (room: Chamber) => ({
  from: room.from + LANDING[room.kind],
  row: room.floor - RISE,
})

/** Steam vents scald the sump under the pistons. */
export const siphonVents = (room: Chamber) =>
  [15, 19, 23].map((offset) => room.from + offset)

/** Pistons: three of them lift her out of the sump, a wave apart. */
export const siphonPistons = (room: Chamber) =>
  [12, 17, 22].map((offset, step) => ({
    col: room.from + offset,
    row: room.floor - 4 * (step + 1),
    phase: (70 * step + 37 * room.index) % 220,
  }))

/** Belts: left-running belt treads climb to the landing; boots stand firm. */
export const siphonBelts = (room: Chamber) => ({
  boots: { col: room.from + 3, row: room.floor },
  treads: [3, 6, 9].map((rise, step) => ({
    from: room.from + 10 + step * 8,
    to: room.from + 15 + step * 8,
    row: room.floor - rise,
  })),
})

const updraftRooms = SIPHON_CHAMBERS.filter((room) => room.kind === 'updraft')
const WINDOW_ROOM = updraftRooms[updraftRooms.length - 1]!

/**
 * Updraft: a Sailwing waits by the door and the draught rises past the
 * landing. In the upper updraft chamber it carries on through a window in
 * the ceiling, and the course's only Gear is outside on a window ledge.
 */
export const siphonUpdraft = (room: Chamber) => ({
  wing: { col: room.from + 6, row: room.floor },
  draft: {
    from: room.from + 20,
    to: room.from + 23,
    top: room.floor - (room === WINDOW_ROOM ? 27 : 16),
    bottom: room.floor - 1,
  },
  landing: siphonLanding(room),
})
export const SIPHON_WINDOW = {
  room: WINDOW_ROOM.index,
  from: WINDOW_ROOM.from + 19,
  to: WINDOW_ROOM.from + 24,
  ledge: {
    row: WINDOW_ROOM.floor - 24,
    from: WINDOW_ROOM.from + 25,
    to: WINDOW_ROOM.from + 29,
  },
  gear: { col: WINDOW_ROOM.from + 27, row: WINDOW_ROOM.floor - 25 },
}

/** Rose rails bridge the sump; without them, ledges arch over it. */
export const siphonRose = (room: Chamber) => ({
  rail: { row: room.floor, from: room.from + 8, to: room.from + 19 },
  sump: room.floor + 6,
  arch: [
    { row: room.floor - 3, from: room.from + 9, to: room.from + 11 },
    { row: room.floor - 5, from: room.from + 13, to: room.from + 15 },
    { row: room.floor - 3, from: room.from + 17, to: room.from + 19 },
  ],
  sumpLedge: { row: room.floor + 2, from: room.from + 11, to: room.from + 15 },
  steps: [4, 8].map((rise, step) => ({
    from: room.from + 24 + step * 4,
    to: room.from + 27 + step * 4,
    row: room.floor - rise,
  })),
})
export const SIPHON_ROSE_RAILS = SIPHON_CHAMBERS.filter(
  (room) => room.kind === 'rose',
).map((room) => siphonRose(room).rail)

/** Mid: the halfway valve, a recovery flag in the valve hall at mid-climb. */
const VALVE = SIPHON_CHAMBERS.find((room) => room.kind === 'valve')!
export const SIPHON_HALFWAY_VALVE = { col: VALVE.from + 9, row: VALVE.floor }

/** One-way ledges climb the valve hall to its landing. */
export const SIPHON_VALVE_LEDGES = [3, 6, 9].map((rise, step) => ({
  row: VALVE.floor - rise,
  from: VALVE.from + 13 + step * 6,
  to: VALVE.from + 17 + step * 6,
}))

/**
 * Wildwater, "Siphon Stalls": turned, the siphon stalls and its water hangs
 * in a column at the valve hall's west wall, from the floor up through a
 * hatch in the ceiling. Any heroine swims up it to a perch outside the
 * siphon where the Pearl waits. The perch is Wildwater-only.
 */
export const SIPHON_STALLS = {
  tap: { col: VALVE.from + 6, row: VALVE.floor },
  column: {
    from: VALVE.from + 1,
    to: VALVE.from + 3,
    top: VALVE.floor - 26,
    bottom: VALVE.floor - 1,
  },
  perch: { row: VALVE.floor - 26, from: VALVE.from + 4, to: VALVE.from + 8 },
  pearl: { col: VALVE.from + 7, row: VALVE.floor - 26 },
}

/**
 * Test, a full-stack climb with no power booths: a piston, a belt tread, a
 * Sailwing updraft and the last landing, then the open summit.
 */
export const SIPHON_TEST = {
  piston: { col: last.from + 8, row: last.floor - 4, phase: 0 },
  tread: { from: last.from + 12, to: last.from + 18, row: last.floor - 6 },
  wing: { col: last.from + 15, row: last.floor - 6 },
  draft: {
    from: last.from + 22,
    to: last.from + 25,
    top: last.floor - 16,
    bottom: last.floor - 1,
  },
  landing: siphonLanding(last),
}

/** A recovery flag at the first updraft's door, before the halfway valve. */
export const SIPHON_FLAGS = [2].map((index) => ({
  col: SIPHON_CHAMBERS[index]!.from + 3,
  row: SIPHON_CHAMBERS[index]!.floor,
}))

/** Sub: three side chambers, pipe rooms carved into the siphon's footings. */
export const SIPHON_SIDE_CHAMBERS = [1, 6, 9].map((index) => {
  const room = SIPHON_CHAMBERS[index]!
  const left = room.from + (room.kind === 'rose' ? 21 : 2)
  return {
    chamber: index,
    pipe: room.from + (room.kind === 'rose' ? 21 : 6),
    floor: room.floor,
    left,
    right: left + 14,
    top: room.floor + 3,
    bottom: room.floor + 9,
    exit: left + 3,
  }
})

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

function set(grid: Grid, col: number, row: number, ch: string) {
  grid[row]![col - SPINE_COLS] = ch
}

function shell(grid: Grid, room: Chamber) {
  const ceiling = room.floor - CEILING
  fill(grid, room.from, room.floor, room.to, BOTTOM, '#')
  const landing = siphonLanding(room)
  fill(grid, landing.from, landing.row, room.to, BOTTOM, '#')
  fill(grid, room.from, ceiling - 1, room.to, ceiling, '#')
  const below = room.index === 0 ? room.floor - 7 : room.floor + RISE - CEILING
  fill(grid, room.from, ceiling - 1, room.from, below, '#')
  for (let col = room.from + 2; col < room.from + 30; col += 6)
    if (grid[room.floor - 1]![col - SPINE_COLS] === '.')
      set(grid, col, room.floor - 1, 'o')
}

function pistons(grid: Grid, room: Chamber) {
  for (const col of siphonVents(room)) set(grid, col, room.floor - 1, '^')
  for (const piston of siphonPistons(room)) {
    set(grid, piston.col, piston.row, 'P')
    set(grid, piston.col, piston.row - 2, 'o')
  }
}

function belts(grid: Grid, room: Chamber) {
  const stair = siphonBelts(room)
  set(grid, stair.boots.col, stair.boots.row - 1, '5')
  for (const tread of stair.treads) {
    fill(grid, tread.from, tread.row + 1, tread.to, room.floor - 1, '#')
    fill(grid, tread.from, tread.row, tread.to, tread.row, '<')
    set(grid, tread.from + 2, tread.row - 2, 'o')
  }
  set(grid, room.from + 38, room.floor - RISE - 1, 'z')
}

function updraft(grid: Grid, room: Chamber) {
  const draft = siphonUpdraft(room)
  set(grid, draft.wing.col, draft.wing.row - 1, '4')
  if (room !== WINDOW_ROOM) return
  const window = SIPHON_WINDOW
  const ceiling = room.floor - CEILING
  fill(grid, window.from, ceiling - 1, window.to, ceiling, '.')
  const ledge = window.ledge
  fill(grid, ledge.from, ledge.row, ledge.to, ledge.row, '=')
  set(grid, window.gear.col, window.gear.row, '*')
}

function rose(grid: Grid, room: Chamber) {
  const span = siphonRose(room)
  fill(grid, span.rail.from, span.rail.row, span.rail.to, span.sump - 1, '.')
  for (const arch of span.arch)
    fill(grid, arch.from, arch.row, arch.to, arch.row, '=')
  const ledge = span.sumpLedge
  fill(grid, ledge.from, ledge.row, ledge.to, ledge.row, '=')
  for (const step of span.steps)
    fill(grid, step.from, step.row, step.to, room.floor - 1, '#')
}

function valve(grid: Grid, room: Chamber) {
  set(grid, SIPHON_HALFWAY_VALVE.col, SIPHON_HALFWAY_VALVE.row - 1, 'K')
  for (const ledge of SIPHON_VALVE_LEDGES) {
    fill(grid, ledge.from, ledge.row, ledge.to, ledge.row, '=')
    set(grid, ledge.from + 2, ledge.row - 1, 'o')
  }
  const column = SIPHON_STALLS.column
  const ceiling = room.floor - CEILING
  fill(grid, column.from, ceiling - 1, column.to, ceiling, '.')
}

function test(grid: Grid, room: Chamber) {
  const t = SIPHON_TEST
  set(grid, t.piston.col, t.piston.row, 'P')
  fill(grid, t.tread.from, t.tread.row + 1, t.tread.to, room.floor - 1, '#')
  fill(grid, t.tread.from, t.tread.row, t.tread.to, t.tread.row, '<')
  set(grid, t.wing.col, t.wing.row - 1, '4')
}

const BUILD: Record<SiphonKind, (grid: Grid, room: Chamber) => void> = {
  pistons,
  belts,
  updraft,
  rose,
  valve,
  test,
}

function siphonGrid(): Grid {
  const grid: Grid = Array.from({ length: SKY_SIPHON_ROWS }, () =>
    Array.from({ length: SKY_SIPHON_COLS - SPINE_COLS }, () => '.'),
  )
  for (const room of SIPHON_CHAMBERS) {
    shell(grid, room)
    BUILD[room.kind](grid, room)
  }
  for (const flag of SIPHON_FLAGS) set(grid, flag.col, flag.row - 1, 'K')
  for (const room of SIPHON_SIDE_CHAMBERS) {
    fill(grid, room.left, room.top, room.right, room.bottom, 'B')
    fill(
      grid,
      room.left + 1,
      room.top + 1,
      room.right - 1,
      room.bottom - 1,
      '.',
    )
    fill(grid, room.pipe, room.floor - 2, room.pipe, room.floor - 1, 'D')
    fill(grid, room.exit, room.bottom - 2, room.exit, room.bottom - 1, 'E')
    for (let col = room.exit + 3; col < room.right - 1; col += 2)
      set(grid, col, room.bottom - 1, 'o')
    set(grid, room.right - 2, room.bottom - 1, '+')
  }
  const summit = SIPHON_SUMMIT
  fill(grid, summit.from, summit.floor, summit.to, BOTTOM, '#')
  set(grid, SIPHON_GOAL.col, SIPHON_GOAL.row - 1, 'G')
  for (let col = summit.from + 3; col < SIPHON_GOAL.col; col += 3)
    set(grid, col, summit.floor - 1, 'o')
  return grid
}

/** The full 8-3 course from the inherited 24-row Gen-1 spine. */
export function skySiphonRows(spine: readonly string[]): string[] {
  const sky = '.'.repeat(SPINE_COLS)
  const lifted = [
    ...Array.from({ length: SKY_SIPHON_LIFT }, () => sky),
    ...spine.map((line) => line.replace('G', '.').replace('*', '.')),
  ]
  const grid = siphonGrid()
  return lifted.map((line, row) => line + grid[row]!.join(''))
}

export const SKY_SIPHON_UPDRAFTS: NonNullable<StageDef['updrafts']> = [
  ...updraftRooms.map((room) => ({ ...siphonUpdraft(room).draft })),
  { ...SIPHON_TEST.draft },
]

export const SKY_SIPHON_PISTON_PHASES: Record<number, number> = {
  ...Object.fromEntries(
    SIPHON_CHAMBERS.filter((room) => room.kind === 'pistons').flatMap((room) =>
      siphonPistons(room).map((p) => [p.col, p.phase]),
    ),
  ),
  [SIPHON_TEST.piston.col]: SIPHON_TEST.piston.phase,
}
