// What a renderer is given: a dozen or so meshes, and for each the places of its moving
// parts this frame. Nothing here says how it gets onto a screen.
import type { Cast } from './mold'
import type { Quat, Vec3 } from './math'
import { DENTS, LAMPS, PARTS, ROW, SHADOWS } from './paint'

/** One thing to draw, whatever number of moving parts it has. */
export class Sheet {
  readonly parts = new Float32Array(PARTS * ROW)
  readonly name: string
  readonly glass: boolean
  mesh: Cast
  shown = true
  constructor(name: string, mesh: Cast, glass = false) {
    this.name = name
    this.mesh = mesh
    this.glass = glass
    for (let i = 0; i < PARTS; i++) this.put(i, [0, 0, 0])
  }
  put(
    part: number,
    at: Readonly<Vec3>,
    turn: Readonly<Quat> = [0, 0, 0, 1],
    size: number | Readonly<Vec3> = 1,
  ): this {
    const [x, y, z, w] = turn,
      sx = typeof size === 'number' ? size : size[0],
      sy = typeof size === 'number' ? size : size[1],
      sz = typeof size === 'number' ? size : size[2],
      m = this.parts,
      o = part * ROW
    m[o] = (1 - 2 * (y * y + z * z)) * sx
    m[o + 1] = 2 * (x * y - z * w) * sy
    m[o + 2] = 2 * (x * z + y * w) * sz
    m[o + 3] = at[0]
    m[o + 4] = 2 * (x * y + z * w) * sx
    m[o + 5] = (1 - 2 * (x * x + z * z)) * sy
    m[o + 6] = 2 * (y * z - x * w) * sz
    m[o + 7] = at[1]
    m[o + 8] = 2 * (x * z - y * w) * sx
    m[o + 9] = 2 * (y * z + x * w) * sy
    m[o + 10] = (1 - 2 * (x * x + y * y)) * sz
    m[o + 11] = at[2]
    if (m[o + 12] === 0 && m[o + 13] === 0 && m[o + 14] === 0) this.tint(part)
    return this
  }
  hide(part: number): this {
    const o = part * ROW
    for (let i = 0; i < 12; i++) this.parts[o + i] = 0
    this.parts[o + 7] = -50
    return this
  }
  bend(part: number, p: readonly [Vec3, Vec3, Vec3, Vec3]): this {
    const o = part * ROW
    for (let i = 0; i < 4; i++)
      for (let k = 0; k < 3; k++) this.parts[o + i * 3 + k] = p[i]![k]!
    if (
      this.parts[o + 12] === 0 &&
      this.parts[o + 13] === 0 &&
      this.parts[o + 14] === 0
    )
      this.tint(part)
    return this
  }
  tint(part: number, color: Readonly<Vec3> = [1, 1, 1], glow = 0): this {
    const o = part * ROW + 12
    this.parts[o] = color[0]
    this.parts[o + 1] = color[1]
    this.parts[o + 2] = color[2]
    this.parts[o + 3] = glow
    return this
  }
  glow(part: number, glow: number): this {
    this.parts[part * ROW + 15] = glow
    return this
  }
}
/** What every mesh shares. */
export class Air {
  time = 0
  readonly dents = new Float32Array(DENTS * 4)
  readonly pushes = new Float32Array(DENTS * 4)
  /** Place and reach, then colour, for each lamp. */
  readonly lamps = new Float32Array(LAMPS * 8)
  /** x, z, radius, darkness. */
  readonly shadows = new Float32Array(SHADOWS * 4)
  private nextDent = 0
  clear() {
    this.pushes.fill(0)
    this.nextDent = 0
  }
  dent(at: Readonly<Vec3>, radius: number, push: Readonly<Vec3>) {
    if (this.nextDent >= DENTS) return
    const o = this.nextDent++ * 4
    this.dents.set([at[0], at[1], at[2], radius], o)
    this.pushes.set([push[0], push[1], push[2], 0], o)
  }
  lamp(
    i: number,
    at: Readonly<Vec3>,
    reach: number,
    color: Readonly<Vec3>,
    power: number,
  ) {
    this.lamps.set(
      [
        at[0],
        at[1],
        at[2],
        reach,
        color[0] * power,
        color[1] * power,
        color[2] * power,
        0,
      ],
      i * 8,
    )
  }
  shade(i: number, x: number, z: number, r: number, dark: number) {
    this.shadows.set([x, z, r, dark], i * 4)
  }
}
/** Wobble of a whole body: x, y, z and how deep it breathes. */
export type Shake = [number, number, number, number]
export type Show = { sheet: Sheet; shake: Shake }
