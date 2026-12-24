// Turns the grid paper of an arena into walls, and works out once how much light
// falls on every point of them, so that the headset lights nothing itself. It
// also stands up what is not in the rules but in the air of the place: pipes,
// tubes of neon, floodlights, sponsors, and the glass box over the south wall
// where contestants grow back. Numbers only; wizBattle.ts makes meshes of them.
import { CEILING, DRAIN, TILE, WALL } from '../rules/arena'
import type { Arena, Vec3 } from '../rules/arena'

export type Rgb = [number, number, number]
export const rgb = (hex: string): Rgb => {
  const n = parseInt(hex.slice(1), 16)
  return [((n >> 16) & 255) / 255, ((n >> 8) & 255) / 255, (n & 255) / 255]
}
export type Cast = {
  positions: number[]
  normals: number[]
  colors: number[]
  lights: number[]
  faces: number[]
  rims: number[]
  indices: number[]
}
export type Lamp = { at: Vec3; tone: Rgb; reach: number }
export type Poster = {
  at: Vec3
  yaw: number
  width: number
  height: number
  cell: number
}
const LOOK = {
  brick: 0,
  floor: 1,
  crate: 2,
  goo: 3,
  neon: 4,
  vault: 5,
  plain: 6,
  stripes: 7,
  drain: 8,
} as const
type Look = keyof typeof LOOK

/** The glass box that looks in over the south wall. `floor` is under the feet, and the glass is the arena's own outer wall. */
export const BOX = {
  west: -6,
  east: 6,
  floor: 4.6,
  top: 8.6,
  deep: 7.5,
  sill: 5.2,
} as const
/** Where somebody stands in it, in the arena's metres. */
export const boxSpot = (arena: Arena): Vec3 => [
  0,
  BOX.floor,
  -arena.depth / 2 - 4.4,
]

export class Builder {
  readonly cast: Cast = {
    positions: [],
    normals: [],
    colors: [],
    lights: [],
    faces: [],
    rims: [],
    indices: [],
  }
  private seed = 1
  private readonly light: (at: Vec3, normal: Vec3) => Rgb
  constructor(light: (at: Vec3, normal: Vec3) => Rgb) {
    this.light = light
  }
  /** A flat piece from a corner, so far along two sides; ink runs round it unless it says not to. */
  flat(
    from: Vec3,
    along: Vec3,
    up: Vec3,
    w: number,
    h: number,
    look: Look,
    color: Rgb,
    more: {
      glow?: number
      ink?: boolean
      cell?: number
      skip?: (x: number, y: number) => boolean
    } = {},
  ) {
    const { positions, normals, colors, lights, faces, rims, indices } =
        this.cast,
      cell = more.cell ?? 1,
      nx = Math.max(1, Math.ceil(w / cell - 0.01)),
      ny = Math.max(1, Math.ceil(h / cell - 0.01)),
      seed = this.seed++ % 97
    const normal: Vec3 = [
        up[1] * along[2] - up[2] * along[1],
        up[2] * along[0] - up[0] * along[2],
        up[0] * along[1] - up[1] * along[0],
      ],
      base = positions.length / 3
    for (let j = 0; j <= ny; j++)
      for (let i = 0; i <= nx; i++) {
        const u = Math.min(w, i * cell),
          v = Math.min(h, j * cell),
          at: Vec3 = [
            from[0] + along[0] * u + up[0] * v,
            from[1] + along[1] * u + up[1] * v,
            from[2] + along[2] * u + up[2] * v,
          ]
        positions.push(...at)
        normals.push(...normal)
        colors.push(...color, more.glow ?? 0)
        // Looked at from just off the wall and in from its edges, or the wall would shade itself.
        const inU = Math.max(0.12, Math.min(w - 0.12, u)) - u,
          inV = Math.max(0.12, Math.min(h - 0.12, v)) - v
        const lit =
          more.glow === 1
            ? [1, 1, 1]
            : this.light(
                [
                  at[0] + normal[0] * 0.14 + along[0] * inU + up[0] * inV,
                  at[1] + normal[1] * 0.14 + along[1] * inU + up[1] * inV,
                  at[2] + normal[2] * 0.14 + along[2] * inU + up[2] * inV,
                ],
                normal,
              )
        lights.push(...lit, 1)
        faces.push(u, v, LOOK[look], seed)
        rims.push(...(more.ink === false ? [0, 0] : [w, h]))
      }
    for (let j = 0; j < ny; j++)
      for (let i = 0; i < nx; i++) {
        if (more.skip?.((i + 0.5) * cell, (j + 0.5) * cell)) continue
        const a = base + j * (nx + 1) + i,
          b = a + 1,
          c = a + nx + 1,
          d = c + 1
        indices.push(a, b, c, b, d, c)
      }
  }
  box(at: Vec3, size: Vec3, look: Look, color: Rgb, glow = 0, yaw = 0) {
    const [w, h, d] = size,
      c = Math.cos(yaw),
      s = Math.sin(yaw),
      x: Vec3 = [c, 0, -s],
      z: Vec3 = [s, 0, c],
      y: Vec3 = [0, 1, 0],
      cell = Math.max(1, w / 6, d / 6, h / 6)
    const corner = (i: number, j: number, k: number): Vec3 => [
        at[0] + (x[0] * i * w) / 2 + (z[0] * k * d) / 2,
        at[1] + (j * h) / 2,
        at[2] + (x[2] * i * w) / 2 + (z[2] * k * d) / 2,
      ],
      minus = (v: Vec3): Vec3 => [-v[0], -v[1], -v[2]],
      more = { glow, cell }
    this.flat(corner(-1, -1, -1), x, y, w, h, look, color, more)
    this.flat(corner(1, -1, 1), minus(x), y, w, h, look, color, more)
    this.flat(corner(-1, -1, 1), minus(z), y, d, h, look, color, more)
    this.flat(corner(1, -1, -1), z, y, d, h, look, color, more)
    this.flat(corner(-1, 1, -1), x, z, w, d, look, color, more)
    this.flat(corner(-1, -1, 1), x, minus(z), w, d, look, color, more)
  }
  /** A pipe between two points along x or z. */
  pipe(
    from: Vec3,
    to: Vec3,
    radius: number,
    color: Rgb,
    look: Look = 'plain',
    glow = 0,
  ) {
    const { positions, normals, colors, lights, faces, rims, indices } =
        this.cast,
      way: Vec3 = [to[0] - from[0], to[1] - from[1], to[2] - from[2]],
      long = Math.hypot(...way),
      n = 8,
      parts = Math.max(1, Math.round(long / 3)),
      seed = this.seed++ % 97
    const u: Vec3 = Math.abs(way[1]) > long * 0.9 ? [1, 0, 0] : [0, 1, 0],
      v: Vec3 = [
        (way[1] * u[2] - way[2] * u[1]) / long,
        (way[2] * u[0] - way[0] * u[2]) / long,
        (way[0] * u[1] - way[1] * u[0]) / long,
      ],
      base = positions.length / 3
    for (let j = 0; j <= parts; j++)
      for (let i = 0; i <= n; i++) {
        const turn = (i / n) * Math.PI * 2,
          c = Math.cos(turn),
          s = Math.sin(turn),
          normal: Vec3 = [
            u[0] * c + v[0] * s,
            u[1] * c + v[1] * s,
            u[2] * c + v[2] * s,
          ],
          k = j / parts
        const at: Vec3 = [
          from[0] + way[0] * k + normal[0] * radius,
          from[1] + way[1] * k + normal[1] * radius,
          from[2] + way[2] * k + normal[2] * radius,
        ]
        positions.push(...at)
        normals.push(...normal)
        colors.push(...color, glow)
        lights.push(
          ...(glow === 1
            ? [1, 1, 1]
            : this.light(
                [
                  at[0] + normal[0] * 0.2,
                  at[1] + normal[1] * 0.2,
                  at[2] + normal[2] * 0.2,
                ],
                normal,
              )),
          1,
        )
        faces.push(turn * radius, k * long, LOOK[look], seed)
        rims.push(0, 0)
      }
    for (let j = 0; j < parts; j++)
      for (let i = 0; i < n; i++) {
        const a = base + j * (n + 1) + i,
          b = a + 1,
          c = a + n + 1,
          d = c + 1
        indices.push(a, b, c, b, d, c)
      }
  }
}

const BRICK: readonly Rgb[] = [
  rgb('#5a6f86'),
  rgb('#7a5a86'),
  rgb('#4f7f78'),
  rgb('#86604f'),
]
const FLOOR = rgb('#6c7a72'),
  GOO = rgb('#9be316'),
  CRATE = rgb('#e0a13a'),
  LEDGE = rgb('#d9577f'),
  NEON = [
    rgb('#ff3fa0'),
    rgb('#38e8ff'),
    rgb('#ffb52e'),
    rgb('#c8ff3a'),
  ] as const
const X: Vec3 = [1, 0, 0],
  Y: Vec3 = [0, 1, 0],
  Z: Vec3 = [0, 0, 1],
  back = (v: Vec3): Vec3 => [-v[0], -v[1], -v[2]]

/** Tubes along the tops of walls, a glow over every pool, spring and jar, and floodlights for the cameras. */
export function lampsOf(arena: Arena): {
  lamps: Lamp[]
  tubes: { from: Vec3; to: Vec3; tone: Rgb }[]
} {
  const lamps: Lamp[] = [],
    tubes: { from: Vec3; to: Vec3; tone: Rgb }[] = [],
    { columns, rows } = arena
  let n = 0
  for (let r = 0; r < rows; r++)
    for (let c = 0; c < columns; c++) {
      if (arena.mark(c, r) === '~' && (c * 7 + r * 3) % 4 === 0) {
        const [x, , z] = arena.middle(c, r)
        lamps.push({ at: [x, 0.5, z], tone: [0.55, 0.95, 0.1], reach: 6 })
      }
      if (arena.mark(c, r) !== '#') continue
      // Every third stretch of open wall has a tube on it, high up.
      for (const [dc, dr] of [
        [1, 0],
        [-1, 0],
        [0, 1],
        [0, -1],
      ] as const) {
        if (
          arena.height(c + dc, r + dr) >= WALL ||
          (c * 5 + r * 11 + dc * 3 + dr) % 7 !== 0
        )
          continue
        const [x, , z] = arena.middle(c, r),
          tone = NEON[n++ % NEON.length]!,
          a: Vec3 = [x + dc * 1.12, 3.5, z - dr * 1.12],
          along = dc ? [0, 0.85] : [0.85, 0]
        tubes.push({
          from: [a[0] - along[0]!, a[1], a[2] - along[1]!],
          to: [a[0] + along[0]!, a[1], a[2] + along[1]!],
          tone,
        })
        lamps.push({
          at: [a[0] + dc * 0.5, a[1] - 0.1, a[2] - dr * 0.5],
          tone: [tone[0] * 1.6, tone[1] * 1.6, tone[2] * 1.6],
          reach: 9,
        })
      }
    }
  for (const [x, , z] of arena.springs)
    lamps.push({ at: [x, 0.8, z], tone: [0.2, 1.3, 1.5], reach: 6 })
  for (const [x, , z] of arena.jars)
    lamps.push({ at: [x, 1.2, z], tone: [1.3, 0.35, 0.5], reach: 5 })
  for (const x of [-1, 1])
    for (const z of [-1, 1])
      lamps.push({
        at: [x * arena.width * 0.26, 8.2, z * arena.depth * 0.25],
        tone: [1.15, 1.0, 0.85],
        reach: 24,
      })
  lamps.push({ at: [0, 8, 0], tone: [1.5, 0.9, 1.3], reach: 20 })
  return { lamps, tubes }
}
export function lightAt(
  arena: Arena,
  lamps: readonly Lamp[],
  at: Vec3,
  normal: Vec3 | null,
): Rgb {
  const out: Rgb = [0.13 + at[1] * 0.012, 0.13, 0.19 + at[1] * 0.012]
  for (const { at: from, tone, reach } of lamps) {
    const x = from[0] - at[0],
      y = from[1] - at[1],
      z = from[2] - at[2],
      far = Math.hypot(x, y, z)
    if (far > reach) continue
    const face = normal
      ? (x * normal[0] + y * normal[1] + z * normal[2]) / (far || 1)
      : 0.6
    if (face < -0.25) continue
    const k = (1 - far / reach) ** 2 * (0.25 + 0.75 * Math.max(0, face))
    if (k < 0.012 || (far > 0.8 && !arena.sees(at, from))) continue
    out[0] += tone[0] * k
    out[1] += tone[1] * k
    out[2] += tone[2] * k
  }
  return out
}

export type Stage = { maze: Cast; box: Cast; posters: Poster[]; lamps: Lamp[] }
/** The whole place, a little at a time: whoever is waiting outside keeps their frames. */
export function* castArena(arena: Arena): Generator<void, Stage> {
  const { lamps, tubes } = lampsOf(arena),
    { columns, rows, width, depth } = arena,
    light = (at: Vec3, normal: Vec3) => lightAt(arena, lamps, at, normal),
    b = new Builder(light),
    posters: Poster[] = []
  const left = (c: number) => c * TILE - width / 2,
    top = (r: number) => depth / 2 - r * TILE,
    tone = (c: number, r: number) =>
      BRICK[(c < columns / 2 ? 0 : 1) + (r < rows / 2 ? 0 : 2)]!
  // Floors and the tops of things, in the largest rectangles of one kind.
  const done = new Uint8Array(columns * rows),
    kind = (c: number, r: number) => {
      const m = arena.mark(c, r)
      return m === '~' || m === '1' || m === '2'
        ? m
        : m === '#'
          ? arena.height(c, r) > WALL
            ? 'x'
            : '#'
          : '.'
    }
  for (let r = 0; r < rows; r++)
    for (let c = 0; c < columns; c++) {
      if (done[r * columns + c]) continue
      const k = kind(c, r)
      if (k === 'x') continue
      let w = 1,
        h = 1
      while (
        c + w < columns &&
        kind(c + w, r) === k &&
        !done[r * columns + c + w] &&
        w < 8
      )
        w++
      while (
        r + h < rows &&
        h < 8 &&
        Array.from(
          { length: w },
          (_, i) =>
            kind(c + i, r + h) === k && !done[(r + h) * columns + c + i],
        ).every(Boolean)
      )
        h++
      for (let j = 0; j < h; j++)
        for (let i = 0; i < w; i++) done[(r + j) * columns + c + i] = 1
      const y = arena.height(c, r),
        at: Vec3 = [left(c), y, top(r + h)]
      if (k === '~')
        b.flat(at, X, Z, w * TILE, h * TILE, 'goo', GOO, { ink: false })
      else if (k === '.')
        b.flat(at, X, Z, w * TILE, h * TILE, 'floor', FLOOR, { ink: false })
      else if (k === '#')
        b.flat(at, X, Z, w * TILE, h * TILE, 'plain', rgb('#4a4463'))
      else
        b.flat(at, X, Z, w * TILE, h * TILE, 'crate', k === '1' ? CRATE : LEDGE)
      if (r % 3 === 0) yield
    }
  // Every upright: where one square stands higher than the next, in one run for as long as that is so.
  const upright = (c: number, r: number, dc: number, dr: number) => {
    const from =
        c < 0 || r < 0 || c >= columns || r >= rows ? 0 : arena.height(c, r),
      a = c + dc,
      d = r + dr,
      outside = a < 0 || d < 0 || a >= columns || d >= rows
    return outside ? null : { low: from, high: arena.height(a, d) }
  }
  for (const [dc, dr] of [
    [1, 0],
    [-1, 0],
    [0, 1],
    [0, -1],
  ] as const) {
    const across = dc ? columns : rows,
      length = dc ? rows : columns
    for (let i = 0; i < across; i++) {
      for (let j = 0; j < length;) {
        const at = (n: number) => upright(dc ? i : n, dc ? n : i, dc, dr),
          u = at(j)
        if (!u || u.high <= u.low) {
          j++
          continue
        }
        let n = 1
        while (
          j + n < length &&
          at(j + n)?.low === u.low &&
          at(j + n)?.high === u.high
        )
          n++
        // Seen from the low side, with its right to the right.
        const c = dc ? i : j,
          r = dc ? j : i,
          h = u.high - u.low,
          w = n * TILE,
          brick = u.high >= WALL,
          color = brick ? tone(c, r) : u.high === 1 ? CRATE : LEDGE
        const from: Vec3 =
          dc === 1
            ? [left(i + 1), u.low, top(j)]
            : dc === -1
              ? [left(i), u.low, top(j + n)]
              : dr === 1
                ? [left(j + n), u.low, top(i + 1)]
                : [left(j), u.low, top(i)]
        const along =
          dc === 1 ? back(Z) : dc === -1 ? Z : dr === 1 ? back(X) : X
        const south = dr === 1 && i + 1 === rows - 1 && u.high === CEILING
        const glass = south
          ? (x: number, y: number) => {
              const wx = from[0] - x,
                wy = u.low + y
              return (
                wx > BOX.west &&
                wx < BOX.east &&
                wy > BOX.sill - 0.2 &&
                wy < BOX.top + 0.4
              )
            }
          : undefined
        b.flat(from, along, Y, w, h, brick ? 'brick' : 'crate', color, {
          skip: glass,
        })
        if (
          brick &&
          !glass &&
          w >= 6 &&
          h >= WALL - 0.1 &&
          (c * 3 + r * 7 + dc + dr * 2) % 3 === 0
        ) {
          const mid = w / 2,
            x = from[0] + along[0] * mid + (dc ? -dc * 0.03 : 0),
            z = from[2] + along[2] * mid + (dr ? dr * 0.03 : 0)
          posters.push({
            at: [x, u.low + 2.05, z],
            yaw: Math.atan2(dc ? dc : 0, dr ? -dr : 0),
            width: 3.1,
            height: 1.55,
            cell: posters.length,
          })
        }
        j += n
      }
      if (i % 4 === 0) yield
    }
  }
  // The vault, its pipes, and what the neon hangs on.
  b.flat(
    [-width / 2, CEILING, depth / 2],
    X,
    back(Z),
    width,
    depth,
    'vault',
    rgb('#4b3d63'),
    { ink: false, cell: 2 },
  )
  yield
  for (const [z, r, color] of [
    [depth * 0.36, 0.42, '#7d5fa0'],
    [depth * 0.31, 0.2, '#c26a3a'],
    [-depth * 0.33, 0.36, '#4f8f86'],
    [0.9, 0.28, '#a8466e'],
  ] as const) {
    b.pipe([-width / 2, 7.4, z], [width / 2, 7.4, z], r, rgb(color))
    for (let x = -width / 2 + 5; x < width / 2; x += 10)
      b.pipe([x, 7.4, z], [x + 0.5, 7.4, z], r + 0.1, rgb('#d8c26a'))
  }
  yield
  for (const tube of tubes)
    b.pipe(tube.from, tube.to, 0.055, tube.tone, 'neon', 1)
  for (const x of [-1, 1])
    for (const z of [-1, 1]) {
      b.box(
        [x * width * 0.26, 8.35, z * depth * 0.25],
        [2.2, 0.35, 1.2],
        'plain',
        rgb('#3a3350'),
      )
      b.box(
        [x * width * 0.26, 8.12, z * depth * 0.25],
        [1.9, 0.12, 0.95],
        'neon',
        rgb('#fff1cf'),
        1,
      )
    }
  // Drains: a brow of stripes over each, and what turns in it.
  for (let c = 0; c < columns; c++)
    for (const r of [0, rows - 1])
      if (arena.isDrain(c, r) && !arena.isDrain(c - 1, r)) {
        let n = 1
        while (arena.isDrain(c + n, r)) n++
        const south = r > 0,
          z = south ? top(r) : top(r + 1),
          w = n * TILE,
          along = south ? back(X) : X,
          x = south ? left(c + n) : left(c),
          out = south ? top(r + 1) : top(r)
        b.flat([x, DRAIN, z], along, Y, w, 0.5, 'stripes', rgb('#ffd23f'))
        b.flat(
          [x, DRAIN + 0.5, z],
          along,
          Y,
          w,
          CEILING - DRAIN - 0.5,
          'brick',
          tone(c, r),
          {
            skip: south
              ? (_, y) =>
                  DRAIN + 0.5 + y > BOX.sill - 0.4 &&
                  DRAIN + 0.5 + y < BOX.top + 0.4
              : undefined,
          },
        )
        b.flat(
          [left(c), DRAIN, top(r)],
          X,
          back(Z),
          w,
          TILE,
          'plain',
          rgb('#2a2440'),
          { ink: false },
        )
        b.flat(
          [x, 0, out + (south ? 0.02 : -0.02)],
          along,
          Y,
          w,
          DRAIN,
          'drain',
          GOO,
          { glow: 1 },
        )
      }
  for (let r = 0; r < rows; r++)
    for (const c of [0, columns - 1])
      if (arena.isDrain(c, r) && !arena.isDrain(c, r - 1)) {
        let n = 1
        while (arena.isDrain(c, r + n)) n++
        const east = c > 0,
          x = east ? left(c) : left(c + 1),
          w = n * TILE,
          along = east ? back(Z) : Z,
          z = east ? top(r) : top(r + n),
          out = east ? left(c + 1) : left(c)
        b.flat([x, DRAIN, z], along, Y, w, 0.5, 'stripes', rgb('#ffd23f'))
        b.flat(
          [x, DRAIN + 0.5, z],
          along,
          Y,
          w,
          CEILING - DRAIN - 0.5,
          'brick',
          tone(c, r),
        )
        b.flat(
          [left(c), DRAIN, top(r)],
          X,
          back(Z),
          TILE,
          w,
          'plain',
          rgb('#2a2440'),
          { ink: false },
        )
        b.flat(
          [out + (east ? -0.02 : 0.02), 0, z],
          along,
          Y,
          w,
          DRAIN,
          'drain',
          rgb('#ff7ad0'),
          { glow: 1 },
        )
      }
  yield
  for (const [x, , z] of arena.springs) {
    b.box([x, 0.09, z], [1.7, 0.18, 1.7], 'stripes', rgb('#38e8ff'))
    b.box([x, 0.21, z], [1.25, 0.1, 1.25], 'neon', rgb('#38e8ff'), 1)
  }
  for (const [x, , z] of arena.jars)
    b.box([x, 0.12, z], [0.9, 0.24, 0.9], 'crate', rgb('#d9577f'))
  // The box: one room with a long window, three plinths to choose from, and a frame round the glass.
  const s = -depth / 2,
    inside: Lamp[] = [
      { at: [-3, 8, s - 3], tone: [1.5, 0.6, 1.2], reach: 9 },
      { at: [3, 8, s - 3], tone: [0.7, 1.3, 1.5], reach: 9 },
      { at: [0, 7.6, s - 5.5], tone: [1.0, 1.2, 0.5], reach: 8 },
    ]
  const booth = new Builder((at, normal) =>
      lightAt({ sees: () => true } as unknown as Arena, inside, at, normal),
    ),
    { west, east, floor, top: roof, deep, sill } = BOX,
    wide = east - west,
    far = s - deep,
    plum = rgb('#6b4a86')
  booth.flat([west, floor, far], X, Z, wide, deep, 'crate', rgb('#5d6f7d'))
  booth.flat([west, roof, s], X, back(Z), wide, deep, 'vault', plum, {
    ink: false,
  })
  booth.flat([east, floor, far], back(X), Y, wide, roof - floor, 'brick', plum)
  booth.flat(
    [west, floor, far],
    Z,
    Y,
    deep,
    roof - floor,
    'brick',
    rgb('#4f7f78'),
  )
  booth.flat(
    [east, floor, s],
    back(Z),
    Y,
    deep,
    roof - floor,
    'brick',
    rgb('#86604f'),
  )
  booth.flat(
    [west, floor, s],
    X,
    Y,
    wide,
    sill - floor,
    'plain',
    rgb('#4a4463'),
  )
  booth.box(
    [0, sill + 0.03, s - 0.06],
    [wide, 0.16, 0.3],
    'neon',
    rgb('#ff3fa0'),
    1,
  )
  booth.box(
    [0, roof - 0.1, s - 0.06],
    [wide, 0.2, 0.3],
    'stripes',
    rgb('#ffd23f'),
  )
  for (const x of [west + 0.1, -2, 2, east - 0.1])
    booth.box(
      [x, (sill + roof) / 2, s - 0.02],
      [0.12, roof - sill, 0.12],
      'plain',
      rgb('#3a3350'),
    )
  // What the arena sees of it: a gilded box with a lip.
  b.box(
    [0, sill - 0.12, s + 0.16],
    [wide + 0.6, 0.24, 0.32],
    'stripes',
    rgb('#ffd23f'),
  )
  b.box(
    [0, roof + 0.06, s + 0.16],
    [wide + 0.6, 0.24, 0.32],
    'neon',
    rgb('#ffb52e'),
    1,
  )
  return { maze: b.cast, box: booth.cast, posters, lamps }
}
/** The gate in Cube World's studio: a sewer mouth in its own metres, x to the right of whoever faces it, open towards -z. */
export function castGate(): Cast {
  const lamps: Lamp[] = [
    { at: [0, 1.6, -1.6], tone: [0.9, 1.4, 0.4], reach: 5 },
    { at: [-2.4, 3.4, -2], tone: [1.4, 0.5, 1.0], reach: 6 },
    { at: [2.4, 3.2, -2], tone: [0.5, 1.2, 1.4], reach: 6 },
  ]
  const b = new Builder((at, normal) =>
      lightAt({ sees: () => true } as unknown as Arena, lamps, at, normal),
    ),
    stone = rgb('#7a5a86'),
    amber = rgb('#ffd23f')
  for (const x of [-1.38, 1.38]) {
    b.box([x, 1.45, 0], [0.56, 2.9, 0.8], 'brick', stone)
    b.box([x, 0.12, -0.02], [0.7, 0.24, 0.94], 'crate', rgb('#d9577f'))
  }
  b.box([0, 3.42, 0], [3.4, 1.05, 0.8], 'brick', stone)
  b.box([0, 2.86, -0.05], [2.3, 0.18, 0.84], 'stripes', amber)
  b.box([0, 4.0, 0], [3.6, 0.14, 0.9], 'neon', rgb('#ff3fa0'), 1)
  b.flat([-1.1, 0, 0.3], X, Y, 2.2, 2.8, 'drain', rgb('#a8f020'), {
    glow: 1,
    ink: true,
  })
  b.flat([1.66, 0, 0.42], back(X), Y, 3.32, 3.9, 'brick', stone)
  // What has run out of it.
  b.flat([-1.3, 0.075, -1.35], X, Z, 2.6, 1.65, 'goo', GOO, {
    ink: false,
    glow: 0.6,
  })
  return b.cast
}
