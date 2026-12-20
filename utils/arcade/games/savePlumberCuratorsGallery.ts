import type { MazeRoom, StageDef } from './savePlumberLevels'

// 8-h The Curator's Gallery (GEN2-WORLDS.md World 8): a node-bound Hush
// House built on memory. Every wing hangs two paintings of one world over
// its two doors: one painted with the river running downhill, one with it
// still running uphill. The door that leads on is the painting that matches
// her save: downhill for a world whose castle she has cleared (its river
// freed), uphill for one she has not. A wrong painting leads back a room.
// The sculpture hall (Mid) hangs World 8 itself, still uphill on a first
// visit. The Test is the Long Gallery: four rooms in a row where the
// curator's velvet ropes rehang the pair as she passes them.
const FLOOR = 21
/** The gallery rooms' floor row (the restoration studio's is its own). */
export const GALLERY_FLOOR = FLOOR
const CEILING = 7

export const CURATORS_GALLERY_NODE_ID = '8-h'
export const GALLERY_ROOM_WIDTH = 224
export const GALLERY_ENTRY = 112

type Wing = {
  name: string
  world: number
  drip: 'left' | 'right'
  hops: readonly number[]
  flips?: readonly number[]
  /** Room-relative columns of polishing pumpbugs, each caged by two plinths. */
  bugs?: readonly number[]
}

const WINGS: readonly Wing[] = [
  {
    name: 'Entrance Hall',
    world: 1,
    drip: 'right',
    hops: [30, 64, 94, 132, 160, 192],
  },
  {
    name: 'Marina Wing',
    world: 2,
    drip: 'left',
    hops: [26, 56, 86, 138, 168, 198],
    bugs: [72, 152],
  },
  {
    name: 'Orchard Wing',
    world: 3,
    drip: 'right',
    hops: [40, 70, 96, 130, 158, 188],
  },
  {
    name: 'Fair Wing',
    world: 4,
    drip: 'left',
    hops: [24, 50, 78, 100, 126, 150, 176, 202],
  },
  {
    name: 'Sculpture Hall',
    world: 8,
    drip: 'right',
    hops: [28, 60, 90, 136, 166, 196],
    bugs: [150, 180],
  },
  {
    name: 'Cloudrail Wing',
    world: 5,
    drip: 'right',
    hops: [32, 62, 92, 134, 164, 194],
  },
  {
    name: 'Crystal Wing',
    world: 6,
    drip: 'left',
    hops: [22, 52, 82, 142, 172, 200],
    bugs: [66],
  },
  {
    name: 'Night Market Wing',
    world: 7,
    drip: 'right',
    hops: [36, 66, 96, 128, 156, 186],
    bugs: [142, 170],
  },
  {
    name: 'Long Gallery I',
    world: 3,
    drip: 'left',
    hops: [28, 54, 150, 178, 200],
    flips: [80],
  },
  {
    name: 'Long Gallery II',
    world: 6,
    drip: 'right',
    hops: [26, 52, 140, 168, 196],
    flips: [84, 148],
    bugs: [154],
  },
  {
    name: 'Long Gallery III',
    world: 1,
    drip: 'right',
    hops: [30, 58, 154, 184],
    flips: [140],
  },
  {
    name: 'Long Gallery IV',
    world: 7,
    drip: 'left',
    hops: [24, 50, 144, 170, 198],
    flips: [76, 136],
    bugs: [38],
  },
]

export const CURATORS_GALLERY_ROOMS: readonly MazeRoom[] = WINGS.map(
  (wing, index) => ({
    name: wing.name,
    col: index * GALLERY_ROOM_WIDTH,
    width: GALLERY_ROOM_WIDTH,
    entry: GALLERY_ENTRY,
    hops: wing.hops,
    drip: wing.drip,
    ...(wing.flips ? { flips: wing.flips } : {}),
  }),
)

/** The world painted over each wing's doors, by maze room. */
export const CURATORS_GALLERY_WORLDS: readonly number[] = WINGS.map(
  (wing) => wing.world,
)

const wing = (name: string) => WINGS.findIndex((each) => each.name === name)
const roomCol = (name: string) => wing(name) * GALLERY_ROOM_WIDTH
const STUDIO_LEFT = WINGS.length * GALLERY_ROOM_WIDTH

/** Every authored place in the gallery, in absolute tile columns and rows. */
export const GALLERY = {
  start: GALLERY_ENTRY,
  /** Mid: the sculpture hall's pennant, where she arrives. */
  checkpoint: roomCol('Sculpture Hall') + GALLERY_ENTRY,
  test: [
    'Long Gallery I',
    'Long Gallery II',
    'Long Gallery III',
    'Long Gallery IV',
  ].map(wing),
  /** Wildwater, "Paint Runs": the Orchard Wing's back half floods with paint. */
  paint: {
    tap: roomCol('Orchard Wing') + 18,
    pearl: { col: roomCol('Orchard Wing') + 60, row: 9 },
    flood: {
      from: roomCol('Orchard Wing') + 1,
      to: roomCol('Orchard Wing') + GALLERY_ROOM_WIDTH - 2,
      top: 10,
      bottom: FLOOR - 1,
      rise: 360,
      flow: -0.6,
    },
  },
  /** Sub: the restoration studio, a sealed room reached by a floor pipe. */
  studio: {
    pipe: roomCol('Crystal Wing') + 150,
    left: STUDIO_LEFT,
    width: 34,
    top: 2,
    floor: 20,
    exit: STUDIO_LEFT + 3,
    ladder: { col: STUDIO_LEFT + 30, top: 8 },
    ledges: [
      { row: 16, from: STUDIO_LEFT + 4, to: STUDIO_LEFT + 14 },
      { row: 12, from: STUDIO_LEFT + 18, to: STUDIO_LEFT + 29 },
      { row: 8, from: STUDIO_LEFT + 6, to: STUDIO_LEFT + 29 },
    ],
    /** A ledge step from the floor up to the first ledge. */
    step: { row: 18, from: STUDIO_LEFT + 16, to: STUDIO_LEFT + 18 },
    heart: { col: STUDIO_LEFT + 6, row: 15 },
    gear: { col: STUDIO_LEFT + 20, row: 11 },
    /** The covered painting of Valveheart's service lift, on its easel. */
    lift: { col: STUDIO_LEFT + 9, row: 7 },
  },
} as const

function studioCell(col: number, row: number): string {
  const s = GALLERY.studio
  const local = col - s.left
  if (row < s.top) return '.'
  if (row === s.top || row > s.floor) return 'B'
  if (local === 0 || local === s.width - 1) return 'B'
  if (row === s.floor) return col === s.exit ? 'E' : '#'
  if (col === s.ladder.col && row >= s.ladder.top) return '|'
  for (const ledge of [...s.ledges, s.step])
    if (row === ledge.row && col >= ledge.from && col <= ledge.to) return '='
  if (row === s.heart.row && col === s.heart.col) return '+'
  if (row === s.gear.row && col === s.gear.col) return '*'
  for (const ledge of s.ledges)
    if (
      row === ledge.row - 1 &&
      col > ledge.from + 1 &&
      col < ledge.to - 1 &&
      (col - ledge.from) % 4 === 2 &&
      !(col === s.lift.col && row === s.lift.row)
    )
      return 'o'
  return '.'
}

function galleryCell(col: number, row: number): string {
  if (col >= STUDIO_LEFT) return studioCell(col, row)
  if (row >= FLOOR || row === CEILING) return 'B'
  if (row < CEILING) return '.'
  const index = Math.floor(col / GALLERY_ROOM_WIDTH)
  const local = col % GALLERY_ROOM_WIDTH
  const each = WINGS[index]!
  if (local === 0 || local === GALLERY_ROOM_WIDTH - 1) return 'B'
  if (row === FLOOR - 1) {
    if (each.hops.includes(local)) return 'B'
    if (index === 0 && local === GALLERY_ENTRY) return '@'
    if (col === GALLERY.checkpoint) return 'K'
    if (each.bugs?.includes(local)) return 'p'
    if (
      local > 8 &&
      local < GALLERY_ROOM_WIDTH - 8 &&
      local % 11 === 0 &&
      Math.abs(local - GALLERY_ENTRY) > 2 &&
      !each.hops.some((hop) => Math.abs(hop - local) < 2)
    )
      return 'o'
  }
  return '.'
}

export const CURATORS_GALLERY: StageDef = {
  code: CURATORS_GALLERY_NODE_ID,
  name: "The Curator's Gallery",
  mazeRooms: CURATORS_GALLERY_ROOMS,
  galleryWorlds: CURATORS_GALLERY_WORLDS,
  gurgleWaits: true,
  secretExit: { ...GALLERY.studio.lift },
  wildwater: {
    name: 'Paint Runs',
    tap: { col: GALLERY.paint.tap, row: FLOOR },
    pearl: { ...GALLERY.paint.pearl },
    steps: [],
    paintRuns: { ...GALLERY.paint.flood },
  },
  rows: Array.from({ length: 24 }, (_, row) => {
    const line = Array.from(
      { length: STUDIO_LEFT + GALLERY.studio.width },
      (_, col) => galleryCell(col, row),
    )
    if (row === FLOOR) line[GALLERY.studio.pipe] = 'D'
    return line.join('')
  }),
}
