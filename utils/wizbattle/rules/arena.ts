// Where a match is fought: a maze drawn on grid paper, two metres to a square.
// Every square has one height, so walls, crates and ledges are all the same
// thing and one rule moves everybody and everything. The gaps in the outer wall
// are drains: what leaves by one comes in by the gap straight across, facing the
// same way. Pure numbers, for the server, the bots and whoever draws it.
export type Vec3 = [number, number, number]
export const TILE = 2
/** Metres to the top of a wall. A spring and a second jump get somebody up there. */
export const WALL = 4.5
/** Metres to the vault, which superballs bounce off too. */
export const CEILING = 9
/** How high the drains in the outer wall open. */
export const DRAIN = 3.4
/** Feet step up this much without a jump. */
export const STEP = 0.35

export type ArenaPlan = {
  id: string
  name: string
  line: string
  rows: readonly string[]
}
/** `#` wall, `1` and `2` ledges of so many metres, `o` spring, `~` goo underfoot, `S` a way in, `h` a jar of glop, `-` drain. */
const HEIGHT: Readonly<Record<string, number>> = { '#': WALL, 1: 1, 2: 2 }

/** The top half; the other half is the same maze turned round, so no corner is better than another. */
const undergloop = [
  '###########---###########',
  '#S....#...h..~.....#...S#',
  '#..1..#..1...~..1..#....#',
  '#..#S....#..#~#..#...#..#',
  '#..#..o..#..#~#..#..1#..#',
  '#..####..#...~......##..#',
  '#.....#..##..~.h##..#...#',
  '###...#......~..#..S#...#',
  '-~~~~~..#..1222.#~~~~~~~-',
]
const middle = '-~~~#~~.#..2#2..#.~~#~~~-'
const turned = (row: string) => [...row].reverse().join('')
export const ARENAS: readonly ArenaPlan[] = [
  {
    id: 'undergloop',
    name: 'The Undergloop',
    line: 'The drains under Slime City. What goes down one comes out of the other.',
    rows: [...undergloop, middle, ...[...undergloop].reverse().map(turned)],
  },
]

/** The Laboratory's own room (lab.ts). Nobody fights a match in it, so one half need not be like the other: a long line of sight, a cell for whatever bounces, ledges, goo and a pair of drains. `S` is where its visitor stands, and `d` where a dummy does. */
export const LABORATORY: ArenaPlan = {
  id: 'laboratory',
  name: 'The Mutation Laboratory',
  line: 'Try anything. None of it counts, and all of it washes off.',
  rows: [
    '###################',
    '#......#...#......#',
    '#..d...#...#...d..#',
    '#......#...#......#',
    '#..11..#.d.#..22..#',
    '#..11.........221.#',
    '#.................#',
    '-~~..d.......d..~~-',
    '-~~......o......~~-',
    '#.................#',
    '#....#.......#....#',
    '#.h..#.......#..h.#',
    '#.................#',
    '#........S........#',
    '###################',
  ],
}

export type Trace = { at: Vec3; distance: number; hit: boolean; normal: Vec3 }

export class Arena {
  readonly plan: ArenaPlan
  readonly columns: number
  readonly rows: number
  /** Metres east to west, and north to south. */
  readonly width: number
  readonly depth: number
  readonly heights: Float32Array
  readonly spawns: Vec3[] = []
  /** Which way somebody looks who has just come in there: down the longest open lane, never at a wall. */
  readonly views: number[] = []
  readonly springs: Vec3[] = []
  readonly jars: Vec3[] = []
  private readonly ways = new Map<number, Uint8Array>()

  constructor(plan: ArenaPlan) {
    this.plan = plan
    this.rows = plan.rows.length
    this.columns = plan.rows[0]!.length
    if (plan.rows.some((row) => row.length !== this.columns))
      throw Error('Uneven arena: ' + plan.id)
    this.width = this.columns * TILE
    this.depth = this.rows * TILE
    this.heights = new Float32Array(this.columns * this.rows)
    for (let r = 0; r < this.rows; r++)
      for (let c = 0; c < this.columns; c++) {
        const mark = plan.rows[r]![c]!
        // The outer wall goes all the way up to the vault: walls are for climbing, not for leaving.
        const outer =
          mark === '#' &&
          (c === 0 || r === 0 || c === this.columns - 1 || r === this.rows - 1)
        this.heights[r * this.columns + c] = outer
          ? CEILING
          : (HEIGHT[mark] ?? 0)
        const at = this.middle(c, r)
        if (mark === 'S') this.spawns.push(at)
        if (mark === 'o') this.springs.push(at)
        if (mark === 'h') this.jars.push(at)
      }
    for (const [x, y, z] of this.spawns) {
      const ways = 24,
        far = Array.from({ length: ways }, (_, i) =>
          Math.min(
            16,
            this.trace(
              [x, y + 1.6, z],
              [
                Math.sin((i / ways) * Math.PI * 2),
                0,
                Math.cos((i / ways) * Math.PI * 2),
              ],
              16,
            ).distance,
          ),
        )
      const open = far.map(
        (d, i) =>
          d + 0.7 * (far[(i + 1) % ways]! + far[(i + ways - 1) % ways]!),
      )
      this.views.push((open.indexOf(Math.max(...open)) / ways) * Math.PI * 2)
    }
  }
  mark(c: number, r: number) {
    return this.plan.rows[r]?.[c] ?? '#'
  }
  column(x: number) {
    return Math.floor((x + this.width / 2) / TILE)
  }
  row(z: number) {
    return Math.floor((this.depth / 2 - z) / TILE)
  }
  middle(c: number, r: number): Vec3 {
    return [
      (c + 0.5) * TILE - this.width / 2,
      HEIGHT[this.mark(c, r)] ?? 0,
      this.depth / 2 - (r + 0.5) * TILE,
    ]
  }
  height(c: number, r: number) {
    // Past a drain is the drain on the other side.
    if (c < 0 || c >= this.columns)
      return this.mark(c < 0 ? 0 : this.columns - 1, r) === '-' ? 0 : CEILING
    if (r < 0 || r >= this.rows)
      return this.mark(c, r < 0 ? 0 : this.rows - 1) === '-' ? 0 : CEILING
    return this.heights[r * this.columns + c]!
  }
  isDrain(c: number, r: number) {
    return (
      this.mark(
        Math.max(0, Math.min(this.columns - 1, c)),
        Math.max(0, Math.min(this.rows - 1, r)),
      ) === '-'
    )
  }
  /** Whether a point is inside something. */
  solid(x: number, y: number, z: number) {
    if (y < 0 || y > CEILING) return true
    const c = this.column(x),
      r = this.row(z),
      edge = c <= 0 || r <= 0 || c >= this.columns - 1 || r >= this.rows - 1
    if (edge) return !this.isDrain(c, r) || y > DRAIN
    return y < this.heights[r * this.columns + c]!
  }
  /** Down one drain and out of the one across. Says whether it did. */
  wrap(at: Vec3): boolean {
    let went = false
    for (const [axis, span] of [
      [0, this.width],
      [2, this.depth],
    ] as const) {
      if (at[axis] < -span / 2) {
        at[axis] += span
        went = true
      } else if (at[axis] >= span / 2) {
        at[axis] -= span
        went = true
      }
    }
    return went
  }
  /** The shorter way from one point to another on the floor plan, drains included. */
  apart(from: Vec3, to: Vec3): Vec3 {
    let x = to[0] - from[0],
      z = to[2] - from[2]
    if (Math.abs(x) > this.width / 2) x -= Math.sign(x) * this.width
    if (Math.abs(z) > this.depth / 2) z -= Math.sign(z) * this.depth
    return [x, to[1] - from[1], z]
  }
  /** What feet stand on at a point, for somebody this wide who can step up from `feet`. */
  floor(x: number, z: number, radius: number, feet: number) {
    let floor = 0
    for (let c = this.column(x - radius); c <= this.column(x + radius); c++)
      for (let r = this.row(z + radius); r <= this.row(z - radius); r++) {
        const h = this.height(c, r)
        if (h <= feet + STEP && h > floor) floor = h
      }
    return floor
  }
  /** Whether somebody this wide has a wall in them. */
  blocked(x: number, z: number, radius: number, feet: number) {
    for (let c = this.column(x - radius); c <= this.column(x + radius); c++)
      for (let r = this.row(z + radius); r <= this.row(z - radius); r++) {
        if (
          this.height(c, r) > feet + STEP ||
          (feet > DRAIN - 1.6 && this.isDrain(c, r))
        )
          return true
      }
    return false
  }
  /** A straight line until it meets something. */
  trace(from: Vec3, way: Vec3, reach: number): Trace {
    const at: Vec3 = [...from],
      pace = 0.2
    for (let gone = 0; gone < reach; gone += pace) {
      const step = Math.min(pace, reach - gone)
      for (const axis of [0, 1, 2] as const) {
        at[axis] += way[axis] * step
        if (this.solid(at[0], at[1], at[2])) {
          at[axis] -= way[axis] * step
          const normal: Vec3 = [0, 0, 0]
          normal[axis] = way[axis] > 0 ? -1 : 1
          return { at, distance: gone, hit: true, normal }
        }
      }
    }
    return { at, distance: reach, hit: false, normal: [0, 1, 0] }
  }
  /** Whether one point can be seen from another. Nobody sees through a drain. */
  sees(from: Vec3, to: Vec3) {
    const dx = to[0] - from[0],
      dy = to[1] - from[1],
      dz = to[2] - from[2],
      far = Math.hypot(dx, dy, dz),
      steps = Math.ceil(far / 0.4)
    for (let i = 1; i < steps; i++) {
      const k = i / steps
      if (this.solid(from[0] + dx * k, from[1] + dy * k, from[2] + dz * k))
        return false
    }
    return true
  }
  /** Steps between squares: up one ledge at a time, down any, and never across a corner. */
  next(c: number, r: number): [number, number][] {
    const out: [number, number][] = [],
      here = this.height(c, r),
      wrapped = (a: number, b: number): [number, number] => [
        (a + this.columns) % this.columns,
        (b + this.rows) % this.rows,
      ]
    const open = (a: number, b: number) => {
      const h = this.height(...wrapped(a, b))
      return (
        h < WALL &&
        h <= here + 1.05 &&
        ((a >= 0 && b >= 0 && a < this.columns && b < this.rows) ||
          (this.isDrain(c, r) && this.isDrain(...wrapped(a, b))))
      )
    }
    for (const [dc, dr] of [
      [1, 0],
      [-1, 0],
      [0, 1],
      [0, -1],
      [1, 1],
      [1, -1],
      [-1, 1],
      [-1, -1],
    ] as const) {
      if (!open(c + dc, r + dr)) continue
      if (
        dc &&
        dr &&
        (!open(c + dc, r) ||
          !open(c, r + dr) ||
          this.height(c + dc, r + dr) !== here ||
          this.isDrain(c, r))
      )
        continue
      out.push(wrapped(c + dc, r + dr))
    }
    return out
  }
  /** How many squares from every square to this one, by foot; 255 where there is no way. Worked out once for each. */
  distances(c: number, r: number): Uint8Array {
    const goal = r * this.columns + c,
      known = this.ways.get(goal)
    if (known) return known
    const far = new Uint8Array(this.columns * this.rows).fill(255),
      back = this.backward()
    far[goal] = 0
    const queue = [goal]
    for (let i = 0; i < queue.length; i++)
      for (const from of back[queue[i]!]!)
        if (far[from] === 255) {
          far[from] = Math.min(254, far[queue[i]!]! + 1)
          queue.push(from)
        }
    this.ways.set(goal, far)
    return far
  }
  private back?: number[][]
  private backward() {
    if (this.back) return this.back
    const back = Array.from(
      { length: this.columns * this.rows },
      () => [] as number[],
    )
    for (let r = 0; r < this.rows; r++)
      for (let c = 0; c < this.columns; c++)
        if (this.height(c, r) < WALL)
          for (const [a, b] of this.next(c, r))
            back[b * this.columns + a]!.push(r * this.columns + c)
    return (this.back = back)
  }
  /** Which way to walk from here to get there: the middle of the next square, or null once there. */
  toward(from: Vec3, to: Vec3): Vec3 | null {
    const c = this.column(from[0]),
      r = this.row(from[2]),
      far = this.distances(this.column(to[0]), this.row(to[2])),
      here = far[r * this.columns + c] ?? 255
    if (here === 0 || here === 255) return null
    let best: [number, number] | null = null,
      least = here
    for (const [a, b] of this.next(c, r)) {
      const d = far[b * this.columns + a]!
      if (d < least) {
        least = d
        best = [a, b]
      }
    }
    if (!best) return null
    const at = this.middle(...best),
      way = this.apart(from, at)
    return [from[0] + way[0], at[1], from[2] + way[2]]
  }
}
const made = new Map<string, Arena>()
export function arenaOf(id: string): Arena {
  const plan = [...ARENAS, LABORATORY].find((a) => a.id === id)
  if (!plan) throw Error('No such arena: ' + id)
  let arena = made.get(id)
  if (!arena) made.set(id, (arena = new Arena(plan)))
  return arena
}
