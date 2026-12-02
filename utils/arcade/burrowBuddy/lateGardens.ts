import type { Cell, GardenLayout, TerrainPatch } from './gardens'

type Spec = {
  id: string
  name: string
  season: 'autumn' | 'winter'
  par: number
  start: Cell
  enemies: readonly [number, number, string][]
  blocks: readonly [number, number][]
  turnips: readonly [number, number][]
  roots?: readonly Cell[]
  springs?: readonly Cell[]
  frost?: readonly TerrainPatch[]
  ice?: readonly Cell[]
  icicles?: readonly Cell[]
  objective?: GardenLayout['objective']
  targets?: readonly Cell[]
}
function garden(p: Spec): GardenLayout {
  const rows = Array.from({ length: 13 }, () => Array<string>(16).fill('.'))
  const put = (x: number, y: number, ch: string) => {
    rows[y - 1]![x] = ch
  }
  for (let y = 1; y <= p.start.y; y++) put(p.start.x, y, '#')
  for (const [x, y, k] of p.enemies) {
    put(x - 1, y, '#')
    put(x, y, k)
    put(x + 1, y, '#')
  }
  p.blocks.forEach(([x, y], i) => {
    for (let dy = 0; dy < 2; dy++)
      for (let dx = 0; dx < 2; dx++) put(x + dx, y + dy, String(i + 1))
  })
  for (const [x, y] of p.turnips) put(x, y, 'T')
  for (const c of [...(p.ice ?? []), ...(p.springs ?? [])]) put(c.x, c.y, '#')
  put(p.start.x, p.start.y, '@')
  return { ...p, rows: rows.map((r) => r.join('')), escapeAfter: 600 }
}
const c = (x: number, y: number) => ({ x, y })
const p = (x: number, y: number, width: number, height: number) => ({
  x,
  y,
  width,
  height,
})
export const LATE_GARDENS: readonly GardenLayout[] = [
  garden({
    id: 'root-cellar',
    name: 'ROOT CELLAR',
    season: 'autumn',
    par: 120,
    start: c(7, 6),
    enemies: [
      [3, 8, 'g'],
      [12, 10, 'b'],
      [11, 3, 'p'],
    ],
    blocks: [[3, 3]],
    turnips: [
      [2, 2],
      [12, 7],
      [5, 10],
    ],
    roots: [c(3, 5), c(4, 5), c(4, 6), c(4, 7)],
  }),
  garden({
    id: 'spring-mouth',
    name: 'SPRING MOUTH',
    season: 'autumn',
    par: 125,
    start: c(8, 5),
    enemies: [
      [4, 6, 'g'],
      [12, 8, 'b'],
      [10, 12, 'c'],
    ],
    blocks: [[2, 3]],
    turnips: [
      [3, 9],
      [13, 3],
    ],
    roots: [c(2, 5), c(3, 5)],
    springs: [c(5, 2)],
  }),
  garden({
    id: 'thirsty-orchard',
    name: 'THIRSTY ORCHARD',
    season: 'autumn',
    par: 150,
    start: c(7, 5),
    enemies: [
      [3, 8, 'g'],
      [12, 9, 'b'],
      [13, 4, 'n'],
    ],
    blocks: [
      [2, 3],
      [11, 6],
    ],
    turnips: [
      [2, 11],
      [13, 2],
    ],
    roots: [c(2, 5), c(3, 5), c(11, 8), c(12, 8)],
    springs: [c(7, 2)],
    objective: 'water-roots',
    targets: [c(4, 11), c(10, 12)],
  }),
  garden({
    id: 'root-weave',
    name: 'ROOT WEAVE',
    season: 'autumn',
    par: 145,
    start: c(6, 6),
    enemies: [
      [3, 9, 'c'],
      [11, 11, 'g'],
      [13, 5, 'b'],
      [9, 3, 'p'],
    ],
    blocks: [
      [2, 4],
      [11, 7],
    ],
    turnips: [
      [4, 2],
      [9, 9],
      [14, 3],
    ],
    roots: [c(2, 6), c(3, 6), c(11, 9), c(12, 9)],
    springs: [c(6, 1), c(13, 2)],
  }),
  garden({
    id: 'underground-creek',
    name: 'UNDERGROUND CREEK',
    season: 'autumn',
    par: 155,
    start: c(8, 6),
    enemies: [
      [3, 9, 'g'],
      [12, 11, 'b'],
      [11, 4, 'c'],
      [4, 3, 'p'],
    ],
    blocks: [
      [2, 5],
      [12, 6],
    ],
    turnips: [
      [5, 2],
      [10, 10],
    ],
    springs: [c(8, 2), c(14, 2)],
    roots: [c(2, 7), c(3, 7)],
    objective: 'water-roots',
    targets: [c(6, 12), c(10, 13)],
  }),
  garden({
    id: 'tangle-gate',
    name: 'TANGLE GATE',
    season: 'autumn',
    par: 165,
    start: c(7, 6),
    enemies: [
      [3, 10, 'b'],
      [12, 11, 'g'],
      [4, 3, 'c'],
      [12, 4, 'p'],
    ],
    blocks: [
      [2, 5],
      [11, 6],
    ],
    turnips: [
      [5, 2],
      [13, 3],
      [8, 11],
    ],
    springs: [c(7, 2)],
    roots: [c(2, 7), c(3, 7), c(11, 8), c(12, 8)],
    objective: 'water-roots',
    targets: [c(7, 13)],
  }),
  garden({
    id: 'first-frost',
    name: 'FIRST FROST',
    season: 'winter',
    par: 130,
    start: c(8, 5),
    enemies: [
      [3, 8, 'g'],
      [12, 10, 'p'],
      [12, 3, 'b'],
    ],
    blocks: [[3, 3]],
    turnips: [
      [5, 2],
      [11, 7],
    ],
    frost: [p(0, 6, 7, 7)],
    ice: [c(8, 6), c(8, 7), c(8, 8), c(8, 9)],
    icicles: [c(8, 2)],
  }),
  garden({
    id: 'glassy-shafts',
    name: 'GLASSY SHAFTS',
    season: 'winter',
    par: 140,
    start: c(7, 6),
    enemies: [
      [4, 9, 'c'],
      [12, 11, 'b'],
      [12, 4, 'n'],
    ],
    blocks: [
      [2, 4],
      [11, 6],
    ],
    turnips: [
      [4, 2],
      [13, 2],
    ],
    frost: [p(9, 8, 7, 6)],
    ice: [c(7, 7), c(7, 8), c(7, 9), c(8, 9), c(9, 9)],
    icicles: [c(7, 2), c(7, 5)],
  }),
  garden({
    id: 'mole-nursery',
    name: 'MOLE NURSERY',
    season: 'winter',
    par: 150,
    start: c(8, 6),
    enemies: [
      [3, 8, 'g'],
      [12, 10, 'b'],
      [12, 3, 'p'],
    ],
    blocks: [
      [2, 4],
      [11, 6],
    ],
    turnips: [
      [5, 2],
      [13, 2],
    ],
    frost: [p(0, 9, 6, 5), p(10, 9, 6, 5)],
    ice: [c(8, 7), c(8, 8), c(8, 9), c(8, 10)],
    icicles: [c(8, 2)],
    objective: 'rescue-moles',
    targets: [c(4, 12), c(11, 12), c(8, 13)],
  }),
  garden({
    id: 'snow-corridor',
    name: 'SNOW CORRIDOR',
    season: 'winter',
    par: 155,
    start: c(6, 6),
    enemies: [
      [3, 10, 'g'],
      [11, 12, 'b'],
      [12, 3, 'c'],
      [10, 6, 'p'],
    ],
    blocks: [
      [2, 4],
      [12, 7],
    ],
    turnips: [
      [4, 2],
      [14, 4],
      [8, 11],
    ],
    frost: [p(0, 7, 5, 6), p(9, 8, 7, 6)],
    ice: [c(6, 7), c(6, 8), c(6, 9), c(7, 9), c(8, 9)],
    icicles: [c(6, 2)],
  }),
  garden({
    id: 'frozen-lattice',
    name: 'FROZEN LATTICE',
    season: 'winter',
    par: 165,
    start: c(7, 5),
    enemies: [
      [3, 9, 'b'],
      [11, 11, 'p'],
      [13, 4, 'c'],
      [4, 3, 'n'],
    ],
    blocks: [
      [2, 5],
      [12, 7],
    ],
    turnips: [
      [5, 2],
      [10, 9],
    ],
    frost: [p(1, 8, 6, 6), p(11, 9, 5, 5)],
    ice: [c(7, 6), c(7, 7), c(7, 8), c(7, 9), c(8, 9), c(9, 9)],
    icicles: [c(7, 2)],
    objective: 'rescue-moles',
    targets: [c(5, 12), c(13, 12)],
  }),
  garden({
    id: 'glacier-gate',
    name: 'GLACIER GATE',
    season: 'winter',
    par: 180,
    start: c(8, 6),
    enemies: [
      [3, 10, 'c'],
      [12, 11, 'b'],
      [4, 3, 'p'],
      [13, 4, 'g'],
    ],
    blocks: [
      [2, 5],
      [11, 7],
    ],
    turnips: [
      [6, 2],
      [13, 2],
      [9, 11],
    ],
    frost: [p(0, 8, 6, 6), p(10, 10, 6, 4)],
    ice: [c(8, 7), c(8, 8), c(8, 9), c(8, 10)],
    icicles: [c(8, 2), c(8, 5)],
    objective: 'rescue-moles',
    targets: [c(6, 13), c(13, 13)],
  }),
]
