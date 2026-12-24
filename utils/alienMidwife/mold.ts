// Makes everything there is to see, on the device, out of numbers. A creature is a handful of
// soft volumes that run into each other, skinned with one smooth net; the rest is lathe work, hoses,
// boxes with the corners taken off, and ink. All of it is one kind of mesh, whose vertices say
// which moving part they hang from, so that a whole character is one thing to draw.
import type { Vec3 } from './math'
import { add, cross, sub, unit } from './math'

/** What a vertex is made of. */
export type Look = {
  /** 0 enamel to 1 skin: veins, and light that comes through. */
  flesh?: number
  /** How wet or polished. */
  shine?: number
  /** How much it gives when it is pushed, and wobbles after. */
  give?: number
  /** Light of its own. */
  glow?: number
}
/** Lit as a solid; the pen line round one; print, which no light falls on; the floor, which shadows fall on; glass. */
export const KIND = { solid: 0, ink: 1, print: 2, floor: 3, glass: 4 } as const
/** Added to a kind for a hose: its part holds four points to bend along, and not a place and a turn. */
export const HOSE = 8
export type Mesh = {
  positions: number[]
  normals: number[]
  colors: number[]
  looks: number[]
  parts: number[]
  indices: number[]
}
/** The same, packed for keeps. */
export type Cast = {
  positions: Float32Array
  normals: Float32Array
  colors: Float32Array
  looks: Float32Array
  parts: Float32Array
  indices: Uint32Array
}
export const cast = (m: Mesh): Cast => ({
  positions: Float32Array.from(m.positions),
  normals: Float32Array.from(m.normals),
  colors: Float32Array.from(m.colors),
  looks: Float32Array.from(m.looks),
  parts: Float32Array.from(m.parts),
  indices: Uint32Array.from(m.indices),
})
export const blank = (): Mesh => ({
  positions: [],
  normals: [],
  colors: [],
  looks: [],
  parts: [],
  indices: [],
})
export const INK: Vec3 = [0.105, 0.055, 0.145]

export const rgb = (hex: string): Vec3 =>
  [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255) as Vec3
type Paint = { color: string | Vec3 } & Look
const tone = (color: string | Vec3): Vec3 =>
  typeof color === 'string' ? rgb(color) : color

/** One soft volume. `k` is how far it melts into its neighbours; `cut` takes it away instead. */
export type Lump = Paint & {
  at: Vec3
  /** Half its width, height and depth, or a ball's radius. */ r: Vec3 | number
  /** A sausage from `at` to here. */ to?: Vec3
  /** Its thickness at that end. */ end?: number
  k?: number
  cut?: boolean
}

const measure = (l: Lump, x: number, y: number, z: number): number => {
  const px = x - l.at[0],
    py = y - l.at[1],
    pz = z - l.at[2]
  if (l.to) {
    const bx = l.to[0] - l.at[0],
      by = l.to[1] - l.at[1],
      bz = l.to[2] - l.at[2],
      r = l.r as number
    let t = (px * bx + py * by + pz * bz) / (bx * bx + by * by + bz * bz)
    t = t < 0 ? 0 : t > 1 ? 1 : t
    return (
      Math.sqrt((px - bx * t) ** 2 + (py - by * t) ** 2 + (pz - bz * t) ** 2) -
      (r + ((l.end ?? r) - r) * t)
    )
  }
  if (typeof l.r === 'number')
    return Math.sqrt(px * px + py * py + pz * pz) - l.r
  const [a, b, c] = l.r,
    u = Math.sqrt((px / a) ** 2 + (py / b) ** 2 + (pz / c) ** 2),
    v = Math.sqrt(
      (px / (a * a)) ** 2 + (py / (b * b)) ** 2 + (pz / (c * c)) ** 2,
    )
  return v < 1e-6 ? -Math.min(a, b, c) : (u * (u - 1)) / v
}

/** One makes everything as it was drawn; more makes it out of fewer, bigger pieces, for a headset that has to hurry. */
let rough = 1
export const roughly = (much: number) => {
  rough = Math.max(1, much)
}
const round_ = (sides: number) =>
  rough === 1 ? sides : Math.max(Math.min(sides, 6), Math.round(sides / rough))

export class Mold {
  readonly mesh = blank()
  private part = 0
  /** Everything made from here on hangs from this part. */
  on(part: number): this {
    this.part = part
    return this
  }
  private put(p: Vec3, n: Vec3, color: Vec3, look: Look, kind: number): number {
    const m = this.mesh
    m.positions.push(p[0], p[1], p[2])
    m.normals.push(n[0], n[1], n[2])
    m.colors.push(color[0], color[1], color[2], look.glow ?? 0)
    m.looks.push(look.flesh ?? 0, look.shine ?? 0.3, look.give ?? 0, kind)
    m.parts.push(this.part)
    return m.positions.length / 3 - 1
  }
  /** The same skin again, inside out and in ink: the shader pushes it out as far as a pen line is wide. */
  private ink(from: number, first: number, bend = 0) {
    const m = this.mesh,
      count = m.positions.length / 3 - from,
      until = m.indices.length,
      start = m.positions.length / 3
    for (let i = from; i < from + count; i++) {
      m.positions.push(
        m.positions[i * 3]!,
        m.positions[i * 3 + 1]!,
        m.positions[i * 3 + 2]!,
      )
      m.normals.push(
        m.normals[i * 3]!,
        m.normals[i * 3 + 1]!,
        m.normals[i * 3 + 2]!,
      )
      m.colors.push(...INK, 0)
      m.looks.push(0, 0, m.looks[i * 4 + 2]!, KIND.ink + bend)
      m.parts.push(this.part)
    }
    for (let i = first; i < until; i += 3)
      m.indices.push(
        m.indices[i]! - from + start,
        m.indices[i + 2]! - from + start,
        m.indices[i + 1]! - from + start,
      )
  }

  /** Skins soft volumes with a net whose squares are `cell` wide. */
  soft(lumps: readonly Lump[], cell: number, ink = true): this {
    cell *= 1 + (rough - 1) * 0.8
    const m = this.mesh,
      from = m.positions.length / 3,
      first = m.indices.length
    const low: Vec3 = [Infinity, Infinity, Infinity],
      high: Vec3 = [-Infinity, -Infinity, -Infinity]
    for (const l of lumps)
      if (!l.cut)
        for (const p of l.to ? [l.at, l.to] : [l.at])
          for (let i = 0; i < 3; i++) {
            const r =
              (typeof l.r === 'number' ? Math.max(l.r, l.end ?? 0) : l.r[i]!) +
              (l.k ?? 0) * 0.5 +
              cell * 2
            low[i] = Math.min(low[i]!, p[i]! - r)
            high[i] = Math.max(high[i]!, p[i]! + r)
          }
    const nx = Math.ceil((high[0] - low[0]) / cell) + 1,
      ny = Math.ceil((high[1] - low[1]) / cell) + 1,
      nz = Math.ceil((high[2] - low[2]) / cell) + 1
    const field = (x: number, y: number, z: number) => {
      let d = 1e3
      for (const l of lumps) {
        const e = measure(l, x, y, z),
          k = l.k ?? 0
        if (l.cut) {
          const h = k ? clamp01(0.5 - (0.5 * (d + e)) / k) : d > -e ? 0 : 1
          d = k ? d + (-e - d) * h + k * h * (1 - h) : Math.max(d, -e)
        } else if (k) {
          const h = clamp01(0.5 + (0.5 * (d - e)) / k)
          d = d + (e - d) * h - k * h * (1 - h)
        } else d = Math.min(d, e)
      }
      return d
    }
    // Most of the box is nowhere near the skin: whole blocks of it are passed over.
    const B = 4,
      values = new Float32Array(nx * ny * nz).fill(1e3),
      at = (i: number, j: number, k: number) => i + nx * (j + ny * k)
    const wide = cell * B * 0.87 + cell * 1.8
    for (let bk = 0; bk < nz; bk += B)
      for (let bj = 0; bj < ny; bj += B)
        for (let bi = 0; bi < nx; bi += B) {
          const mid = field(
              low[0] + (bi + B / 2) * cell,
              low[1] + (bj + B / 2) * cell,
              low[2] + (bk + B / 2) * cell,
            ),
            empty = Math.abs(mid) > wide * 1.35
          for (let k = bk; k < Math.min(nz, bk + B); k++)
            for (let j = bj; j < Math.min(ny, bj + B); j++)
              for (let i = bi; i < Math.min(nx, bi + B); i++)
                values[at(i, j, k)] = empty
                  ? mid
                  : field(
                      low[0] + i * cell,
                      low[1] + j * cell,
                      low[2] + k * cell,
                    )
        }
    const net = new Int32Array(nx * ny * nz).fill(-1),
      e = cell * 0.4
    for (let k = 0; k < nz - 1; k++)
      for (let j = 0; j < ny - 1; j++)
        for (let i = 0; i < nx - 1; i++) {
          const v = [
            values[at(i, j, k)]!,
            values[at(i + 1, j, k)]!,
            values[at(i, j + 1, k)]!,
            values[at(i + 1, j + 1, k)]!,
            values[at(i, j, k + 1)]!,
            values[at(i + 1, j, k + 1)]!,
            values[at(i, j + 1, k + 1)]!,
            values[at(i + 1, j + 1, k + 1)]!,
          ]
          let inside = 0
          for (let c = 0; c < 8; c++) if (v[c]! < 0) inside++
          if (!inside || inside === 8) continue
          let sx = 0,
            sy = 0,
            sz = 0,
            n = 0
          for (const [a, b] of EDGES) {
            const p = v[a]!,
              q = v[b]!
            if (p < 0 === q < 0) continue
            const t = p / (p - q)
            sx += (a & 1) + ((b & 1) - (a & 1)) * t
            sy += ((a >> 1) & 1) + (((b >> 1) & 1) - ((a >> 1) & 1)) * t
            sz += (a >> 2) + ((b >> 2) - (a >> 2)) * t
            n++
          }
          const x = low[0] + (i + sx / n) * cell,
            y = low[1] + (j + sy / n) * cell,
            z = low[2] + (k + sz / n) * cell
          const normal = unit([
            field(x + e, y, z) - field(x - e, y, z),
            field(x, y + e, z) - field(x, y - e, z),
            field(x, y, z + e) - field(x, y, z - e),
          ])
          // Its colour is its nearest volumes', as wet paint would run.
          let r = 0,
            g = 0,
            b = 0,
            glow = 0,
            flesh = 0,
            shine = 0,
            give = 0,
            all = 0
          for (const l of lumps) {
            const near = l.cut
                ? Math.abs(measure(l, x, y, z)) + cell * 0.2
                : Math.max(0, measure(l, x, y, z)),
              w =
                Math.exp(-near / Math.max(cell * 0.9, (l.k ?? 0) * 0.22)) *
                (l.cut ? 1.6 : 1),
              c = tone(l.color)
            r += c[0] * w
            g += c[1] * w
            b += c[2] * w
            glow += (l.glow ?? 0) * w
            flesh += (l.flesh ?? 1) * w
            shine += (l.shine ?? 0.5) * w
            give += (l.give ?? 1) * w
            all += w
          }
          net[at(i, j, k)] = this.put(
            [x, y, z],
            normal,
            [r / all, g / all, b / all],
            {
              glow: glow / all,
              flesh: flesh / all,
              shine: shine / all,
              give: give / all,
            },
            KIND.solid,
          )
        }
    const quad = (
      a: number,
      b: number,
      c: number,
      d: number,
      flip: boolean,
    ) => {
      if (a < 0 || b < 0 || c < 0 || d < 0) return
      if (flip) m.indices.push(a, c, b, a, d, c)
      else m.indices.push(a, b, c, a, c, d)
    }
    for (let k = 1; k < nz - 1; k++)
      for (let j = 1; j < ny - 1; j++)
        for (let i = 1; i < nx - 1; i++) {
          const here = values[at(i, j, k)]! < 0
          if (here !== values[at(i + 1, j, k)]! < 0)
            quad(
              net[at(i, j - 1, k - 1)]!,
              net[at(i, j, k - 1)]!,
              net[at(i, j, k)]!,
              net[at(i, j - 1, k)]!,
              !here,
            )
          if (here !== values[at(i, j + 1, k)]! < 0)
            quad(
              net[at(i - 1, j, k - 1)]!,
              net[at(i - 1, j, k)]!,
              net[at(i, j, k)]!,
              net[at(i, j, k - 1)]!,
              !here,
            )
          if (here !== values[at(i, j, k + 1)]! < 0)
            quad(
              net[at(i - 1, j - 1, k)]!,
              net[at(i, j - 1, k)]!,
              net[at(i, j, k)]!,
              net[at(i - 1, j, k)]!,
              !here,
            )
        }
    if (ink) this.ink(from, first)
    return this
  }

  /** Turned on a lathe: `[radius, height]` from the bottom up, about `axis` through `at`. */
  lathe(
    at: Vec3,
    outline: readonly (readonly [number, number])[],
    paint: Paint & {
      sides?: number
      axis?: Vec3
      ink?: boolean
      kind?: number
      /** Pushes the radius in and out this many times round, by this share. */ lobes?: readonly [
        number,
        number,
      ]
      open?: boolean
    },
  ): this {
    const m = this.mesh,
      from = m.positions.length / 3,
      first = m.indices.length,
      sides = paint.lobes ? (paint.sides ?? 20) : round_(paint.sides ?? 20),
      y = unit(paint.axis ?? [0, 1, 0]),
      x = unit(cross(Math.abs(y[1]) > 0.9 ? [0, 0, 1] : [0, 1, 0], y)),
      z = cross(x, y),
      color = tone(paint.color)
    // A point given twice is a corner, and stays sharp.
    const rows = outline.map(([r, h], i) => {
      const before = outline[i - 1],
        after = outline[i + 1],
        sharpBefore = before && before[0] === r && before[1] === h,
        sharpAfter = after && after[0] === r && after[1] === h
      const a = sharpBefore || !before ? ([r, h] as const) : before,
        b = sharpAfter || !after ? ([r, h] as const) : after,
        dr = b[0] - a[0],
        dh = b[1] - a[1],
        l = Math.hypot(dr, dh) || 1
      return { r, h, nr: dh / l, nh: -dr / l, cut: !!sharpAfter }
    })
    for (const row of rows)
      for (let s = 0; s <= sides; s++) {
        const a = (s / sides) * Math.PI * 2,
          wave = paint.lobes
            ? 1 + paint.lobes[1] * Math.cos(a * paint.lobes[0])
            : 1,
          c = Math.cos(a),
          d = Math.sin(a),
          r = row.r * wave
        const out: Vec3 = [
          x[0] * c + z[0] * d,
          x[1] * c + z[1] * d,
          x[2] * c + z[2] * d,
        ]
        this.put(
          [
            at[0] + out[0] * r + y[0] * row.h,
            at[1] + out[1] * r + y[1] * row.h,
            at[2] + out[2] * r + y[2] * row.h,
          ],
          [
            out[0] * row.nr + y[0] * row.nh,
            out[1] * row.nr + y[1] * row.nh,
            out[2] * row.nr + y[2] * row.nh,
          ],
          color,
          paint,
          paint.kind ?? KIND.solid,
        )
      }
    const n = sides + 1
    for (let r = 0; r < rows.length - 1; r++) {
      if (rows[r]!.cut) continue
      for (let s = 0; s < sides; s++) {
        const a = from + r * n + s,
          b = a + 1,
          c = a + n,
          d = c + 1
        if (rows[r]!.r > 1e-5) m.indices.push(a, c, b)
        if (rows[r + 1]!.r > 1e-5) m.indices.push(b, c, d)
      }
    }
    if (paint.ink !== false && (paint.kind ?? 0) === KIND.solid)
      this.ink(from, first)
    return this
  }
  ball(
    at: Vec3,
    r: number | Vec3,
    paint: Paint & {
      sides?: number
      ink?: boolean
      kind?: number
      /** Only this much of it, from the bottom of the axis up. */ from?: number
      until?: number
      axis?: Vec3
    },
  ): this {
    const size: Vec3 = typeof r === 'number' ? [r, r, r] : r,
      sides = paint.sides ?? 16,
      rows = Math.max(4, Math.round(round_(sides) * 0.6)),
      a = (paint.from ?? 0) * Math.PI,
      b = (paint.until ?? 1) * Math.PI
    const start = this.mesh.positions.length
    this.lathe(
      [0, 0, 0],
      Array.from({ length: rows + 1 }, (_, i) => {
        const t = a + ((b - a) * i) / rows
        return [
          (i === 0 && a === 0) || (i === rows && b === Math.PI)
            ? 0
            : Math.sin(t),
          -Math.cos(t),
        ] as const
      }),
      { ...paint, sides },
    )
    const m = this.mesh
    for (let i = start; i < m.positions.length; i += 3) {
      const n = unit([
        m.positions[i]! / size[0],
        m.positions[i + 1]! / size[1],
        m.positions[i + 2]! / size[2],
      ])
      for (let k = 0; k < 3; k++) {
        m.positions[i + k] = m.positions[i + k]! * size[k]! + at[k]!
        m.normals[i + k] = n[k]!
      }
    }
    return this
  }
  /** A box with its edges taken off by `round`. */
  box(
    at: Vec3,
    size: Vec3,
    paint: Paint & {
      round?: number
      ink?: boolean
      kind?: number
      yaw?: number
      pitch?: number
      roll?: number
    },
  ): this {
    const m = this.mesh,
      from = m.positions.length / 3,
      first = m.indices.length,
      round = Math.min(paint.round ?? 0.008, ...size.map((s) => s * 0.49)),
      color = tone(paint.color)
    const [cy, sy, cp, sp, cr, sr] = [
      Math.cos(paint.yaw ?? 0),
      Math.sin(paint.yaw ?? 0),
      Math.cos(paint.pitch ?? 0),
      Math.sin(paint.pitch ?? 0),
      Math.cos(paint.roll ?? 0),
      Math.sin(paint.roll ?? 0),
    ]
    const spin = ([x, y, z]: Vec3): Vec3 => {
      ;[x, y] = [x * cr - y * sr, x * sr + y * cr]
      ;[y, z] = [y * cp - z * sp, y * sp + z * cp]
      ;[x, z] = [x * cy + z * sy, -x * sy + z * cy]
      return [x, y, z]
    }
    // Every corner three times over, each a little in along one axis: flat faces, and edges that catch the light.
    const corner: number[][] = []
    for (let c = 0; c < 8; c++)
      corner.push(
        [0, 1, 2].map((axis) => {
          const s = [c & 1 ? 1 : -1, c & 2 ? 1 : -1, c & 4 ? 1 : -1],
            p = s.map(
              (q, i) => q * (size[i]! / 2 - (i === axis ? 0 : round)),
            ) as Vec3,
            n: Vec3 = [0, 0, 0]
          n[axis] = s[axis]!
          return this.put(
            add(at, spin(p)),
            spin(n),
            color,
            paint,
            paint.kind ?? KIND.solid,
          )
        }),
      )
    const face = (a: number, b: number, c: number, d: number, out: Vec3) => {
      const p = [a, b, c].map(
          (i) =>
            [
              m.positions[i * 3]!,
              m.positions[i * 3 + 1]!,
              m.positions[i * 3 + 2]!,
            ] as Vec3,
        ),
        n = cross(sub(p[1]!, p[0]!), sub(p[2]!, p[0]!))
      if (n[0] * out[0] + n[1] * out[1] + n[2] * out[2] > 0)
        m.indices.push(a, b, c, a, c, d)
      else m.indices.push(a, c, b, a, d, c)
    }
    const s = (c: number): Vec3 => [
      c & 1 ? 1 : -1,
      c & 2 ? 1 : -1,
      c & 4 ? 1 : -1,
    ]
    for (let axis = 0; axis < 3; axis++) {
      const u = 1 << ((axis + 1) % 3),
        v = 1 << ((axis + 2) % 3)
      for (const side of [0, 1 << axis])
        face(
          corner[side]![axis]!,
          corner[side | u]![axis]!,
          corner[side | u | v]![axis]!,
          corner[side | v]![axis]!,
          spin(s(side).map((q, i) => (i === axis ? q : 0)) as Vec3),
        )
    }
    for (let axis = 0; axis < 3; axis++) {
      const a = (axis + 1) % 3,
        b = (axis + 2) % 3,
        along = 1 << axis
      for (const p of [0, 1 << a])
        for (const q of [0, 1 << b]) {
          const c = p | q
          face(
            corner[c]![a]!,
            corner[c | along]![a]!,
            corner[c | along]![b]!,
            corner[c]![b]!,
            spin(s(c).map((k, i) => (i === axis ? 0 : k)) as Vec3),
          )
        }
    }
    for (let c = 0; c < 8; c++) {
      const [a, b, d] = corner[c]!,
        out = spin(s(c))
      const p = [a!, b!, d!].map(
          (i) =>
            [
              m.positions[i * 3]!,
              m.positions[i * 3 + 1]!,
              m.positions[i * 3 + 2]!,
            ] as Vec3,
        ),
        n = cross(sub(p[1]!, p[0]!), sub(p[2]!, p[0]!))
      if (n[0] * out[0] + n[1] * out[1] + n[2] * out[2] > 0)
        m.indices.push(a!, b!, d!)
      else m.indices.push(a!, d!, b!)
    }
    if (paint.ink !== false && (paint.kind ?? 0) === KIND.solid)
      this.ink(from, first)
    return this
  }
  /** A pipe that stays put, through these points, as thick as said at each end. */
  pipe(
    points: readonly Vec3[],
    r: number | readonly number[],
    paint: Paint & {
      sides?: number
      ink?: boolean
      kind?: number
      caps?: boolean
      straight?: boolean
    },
  ): this {
    const m = this.mesh,
      from = m.positions.length / 3,
      first = m.indices.length,
      sides = round_(paint.sides ?? 10),
      color = tone(paint.color),
      given = points,
      cuts = paint.straight || given.length < 3 || given.length > 9 ? 1 : 4
    // A few points are the bends of a curve, not corners.
    if (cuts > 1)
      points = Array.from({ length: (given.length - 1) * cuts + 1 }, (_, n) => {
        const i = Math.min(given.length - 2, Math.floor(n / cuts)),
          t = n / cuts - i,
          b = given[i]!,
          c = given[i + 1]!,
          a = given[i - 1] ?? b,
          d = given[i + 2] ?? c
        return [0, 1, 2].map(
          (k) =>
            0.5 *
            (2 * b[k]! +
              (c[k]! - a[k]!) * t +
              (2 * a[k]! - 5 * b[k]! + 4 * c[k]! - d[k]!) * t * t +
              (3 * b[k]! - a[k]! - 3 * c[k]! + d[k]!) * t * t * t),
        ) as Vec3
      })
    const radius = (n: number) => {
      if (typeof r === 'number') return r
      const x = n / cuts,
        i = Math.floor(x),
        p = r[Math.min(r.length - 1, i)]!,
        q = r[Math.min(r.length - 1, i + 1)]!
      return p + (q - p) * (x - i)
    }
    let side: Vec3 | null = null
    const rows: number[] = []
    const ring = (p: Vec3, ahead: Vec3, wide: number, lean: number) => {
      side = unit(
        side
          ? sub(
              side,
              ahead.map(
                (q) =>
                  q *
                  (side![0] * ahead[0] +
                    side![1] * ahead[1] +
                    side![2] * ahead[2]),
              ) as Vec3,
            )
          : cross(Math.abs(ahead[1]) > 0.9 ? [1, 0, 0] : [0, 1, 0], ahead),
      )
      const other = cross(ahead, side)
      rows.push(m.positions.length / 3)
      for (let s = 0; s <= sides; s++) {
        const a = (s / sides) * Math.PI * 2,
          c = Math.cos(a),
          d = Math.sin(a),
          out: Vec3 = [
            side[0] * c + other[0] * d,
            side[1] * c + other[1] * d,
            side[2] * c + other[2] * d,
          ]
        this.put(
          [p[0] + out[0] * wide, p[1] + out[1] * wide, p[2] + out[2] * wide],
          unit([
            out[0] + ahead[0] * lean,
            out[1] + ahead[1] * lean,
            out[2] + ahead[2] * lean,
          ]),
          color,
          paint,
          paint.kind ?? KIND.solid,
        )
      }
    }
    points.forEach((p, i) => {
      const ahead = unit(
          sub(
            points[Math.min(points.length - 1, i + 1)]!,
            points[Math.max(0, i - 1)]!,
          ),
        ),
        wide = radius(i)
      if (i === 0 && paint.caps !== false) {
        ring(
          [
            p[0] - ahead[0] * wide * 0.7,
            p[1] - ahead[1] * wide * 0.7,
            p[2] - ahead[2] * wide * 0.7,
          ],
          ahead,
          0.0004,
          -8,
        )
        ring(
          [
            p[0] - ahead[0] * wide * 0.45,
            p[1] - ahead[1] * wide * 0.45,
            p[2] - ahead[2] * wide * 0.45,
          ],
          ahead,
          wide * 0.75,
          -1,
        )
      }
      ring(p, ahead, wide, 0)
      if (i === points.length - 1 && paint.caps !== false) {
        ring(
          [
            p[0] + ahead[0] * wide * 0.45,
            p[1] + ahead[1] * wide * 0.45,
            p[2] + ahead[2] * wide * 0.45,
          ],
          ahead,
          wide * 0.75,
          1,
        )
        ring(
          [
            p[0] + ahead[0] * wide * 0.7,
            p[1] + ahead[1] * wide * 0.7,
            p[2] + ahead[2] * wide * 0.7,
          ],
          ahead,
          0.0004,
          8,
        )
      }
    })
    for (let i = 0; i < rows.length - 1; i++)
      for (let s = 0; s < sides; s++) {
        const a = rows[i]! + s,
          b = a + 1,
          c = rows[i + 1]! + s,
          d = c + 1
        m.indices.push(a, b, c, b, d, c)
      }
    if (paint.ink !== false && (paint.kind ?? 0) === KIND.solid)
      this.ink(from, first)
    return this
  }
  /** A limb: bent every frame along the four points its part holds. Thickness and colour go along it. */
  hose(
    r: readonly number[],
    paint: Paint & {
      sides?: number
      rows?: number
      ink?: boolean
      /** Bands of a second colour. */ bands?: readonly [string, number]
    },
  ): this {
    const m = this.mesh,
      from = m.positions.length / 3,
      first = m.indices.length,
      sides = round_(paint.sides ?? 9),
      rows = round_(paint.rows ?? 14),
      color = tone(paint.color),
      band = paint.bands ? rgb(paint.bands[0]) : color
    const wide = (t: number) => {
      const at = t * (r.length - 1),
        i = Math.min(r.length - 2, Math.floor(at)),
        k = at - i
      return r[i]! + (r[i + 1]! - r[i]!) * k
    }
    for (let i = -1; i <= rows + 1; i++) {
      const cap = i < 0 || i > rows,
        t = clamp01(i / rows),
        w = wide(t),
        c = paint.bands && Math.floor(t * paint.bands[1] * 2) % 2 ? band : color
      for (let s = 0; s <= sides; s++) {
        const a = (s / sides) * Math.PI * 2
        this.put(
          [
            cap ? 0 : Math.cos(a) * w,
            i < 0 ? -0.02 : i > rows ? 1.02 : t,
            cap ? 0 : Math.sin(a) * w,
          ],
          cap ? [0, i < 0 ? -1 : 1, 0] : [Math.cos(a), 0, Math.sin(a)],
          c,
          paint,
          KIND.solid + HOSE,
        )
      }
    }
    for (let i = 0; i < rows + 2; i++)
      for (let s = 0; s < sides; s++) {
        const a = from + i * (sides + 1) + s,
          b = a + 1,
          c = a + sides + 1,
          d = c + 1
        m.indices.push(a, b, c, b, d, c)
      }
    if (paint.ink !== false) this.ink(from, first, HOSE)
    return this
  }

  // ---- Print: flat shapes on a sheet, a hair above it, so that writing is as sharp as the eye is.

  /** Where print goes: the middle of a sheet, its right, its up, and how high one unit is. */
  private sheet = {
    at: [0, 0, 0] as Vec3,
    right: [1, 0, 0] as Vec3,
    up: [0, 1, 0] as Vec3,
    out: [0, 0, -1] as Vec3,
    unit: 1,
    lift: 0,
  }
  onSheet(at: Vec3, right: Vec3, up: Vec3, unit_ = 1): this {
    this.sheet = {
      at,
      right: unit(right),
      up: unit(up),
      out: unit(cross(up, right)),
      unit: unit_,
      lift: 0.0012,
    }
    this.layer = 0
    this.last = [-1, 0, 0]
    return this
  }
  private flat([x, y]: readonly [number, number]): Vec3 {
    const { at, right, up, out, unit: u, lift } = this.sheet
    return [0, 1, 2].map(
      (i) => at[i]! + right[i]! * x * u + up[i]! * y * u + out[i]! * lift,
    ) as Vec3
  }
  /** Every layer lies over the last one. */
  over(by = 0.0008): this {
    this.sheet.lift += by
    return this
  }
  /** Whatever changes colour goes on top of what was there. */
  private pile(color: Vec3): number {
    const same = color.every((v, i) => v === this.last[i])
    if (!same) {
      this.last = color
      this.layer = Math.min(48, this.layer + 1)
    }
    return this.layer
  }
  private last: Vec3 = [-1, 0, 0]
  private layer = 0
  /** A new pile beside the last, `from` this many sheets up. */
  afresh(from: number): this {
    this.layer = from
    return this
  }
  /** A filled shape without dents in it. */
  fill(
    points: readonly (readonly [number, number])[],
    color: string | Vec3,
    glow = 0,
  ): this {
    const m = this.mesh,
      c = tone(color),
      n = this.sheet.out,
      first = m.positions.length / 3,
      flesh = this.pile(c)
    for (const p of points)
      this.put(this.flat(p), n, c, { glow, shine: 0, flesh }, KIND.print)
    let area = 0
    points.forEach((p, i) => {
      const q = points[(i + 1) % points.length]!
      area += p[0] * q[1] - q[0] * p[1]
    })
    for (let i = 1; i < points.length - 1; i++)
      if (area > 0) m.indices.push(first, first + i + 1, first + i)
      else m.indices.push(first, first + i, first + i + 1)
    return this
  }
  disc(
    at: readonly [number, number],
    r: number,
    color: string | Vec3,
    glow = 0,
    sides = 18,
  ): this {
    return this.fill(
      Array.from(
        { length: sides },
        (_, i) =>
          [
            at[0] + Math.cos((i / sides) * Math.PI * 2) * r,
            at[1] + Math.sin((i / sides) * Math.PI * 2) * r,
          ] as const,
      ),
      color,
      glow,
    )
  }
  /** A line drawn with a round nib. */
  line(
    points: readonly (readonly [number, number])[],
    width: number,
    color: string | Vec3,
    glow = 0,
    closed = false,
  ): this {
    const all = closed ? [...points, points[0]!] : points,
      m = this.mesh,
      c = tone(color),
      n = this.sheet.out,
      w = width / 2,
      flesh = this.pile(c)
    const rows = all.map((p, i) => {
      const a = all[i - 1] ?? (closed ? all[all.length - 2]! : p),
        b = all[i + 1] ?? (closed ? all[1]! : p),
        d1 = norm(p[0] - a[0], p[1] - a[1]),
        d2 = norm(b[0] - p[0], b[1] - p[1]),
        one = d1 ?? d2 ?? [1, 0],
        two = d2 ?? d1 ?? [1, 0]
      const t = norm(one[0] + two[0], one[1] + two[1]) ?? one,
        k = Math.min(1.6, 1 / Math.max(0.5, t[0] * one[0] + t[1] * one[1]))
      return [
        this.put(
          this.flat([p[0] - t[1] * w * k, p[1] + t[0] * w * k]),
          n,
          c,
          { glow, shine: 0, flesh },
          KIND.print,
        ),
        this.put(
          this.flat([p[0] + t[1] * w * k, p[1] - t[0] * w * k]),
          n,
          c,
          { glow, shine: 0, flesh },
          KIND.print,
        ),
      ] as const
    })
    for (let i = 0; i < rows.length - 1; i++) {
      const [a, b] = rows[i]!,
        [d, e] = rows[i + 1]!
      m.indices.push(a, d, b, b, d, e)
    }
    if (!closed) {
      this.disc(all[0]!, w, color, glow, 8)
      this.disc(all[all.length - 1]!, w, color, glow, 8)
    }
    return this
  }
}
const norm = (x: number, y: number): readonly [number, number] | null => {
  const l = Math.hypot(x, y)
  return l > 1e-9 ? [x / l, y / l] : null
}
const clamp01 = (x: number) => (x < 0 ? 0 : x > 1 ? 1 : x)
const EDGES = [
  [0, 1],
  [2, 3],
  [4, 5],
  [6, 7],
  [0, 2],
  [1, 3],
  [4, 6],
  [5, 7],
  [0, 4],
  [1, 5],
  [2, 6],
  [3, 7],
] as const
export const triangles = (mesh: Mesh) => mesh.indices.length / 3
