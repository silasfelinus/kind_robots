// What a ray meets of a body, exactly: for a pointer, which has no other way of touching.
import type { Cast } from './mold'
import { KIND } from './mold'
import { ROW } from './paint'
import type { Vec3 } from './math'

const CLUSTER = 48
/** The triangles of one part of a mesh, in bunches that can be skipped. */
export class Skin {
  private readonly tri: Float32Array
  private readonly balls: Float32Array
  private readonly part: number
  constructor(mesh: Cast, part: number) {
    this.part = part
    const out: number[] = [],
      { positions: p, indices: x, looks, parts } = mesh
    for (let i = 0; i < x.length; i += 3) {
      const v = x[i]!
      if (parts[v] !== part || Math.round(looks[v * 4 + 3]!) !== KIND.solid)
        continue
      for (let k = 0; k < 3; k++) {
        const w = x[i + k]! * 3
        out.push(p[w]!, p[w + 1]!, p[w + 2]!)
      }
    }
    this.tri = Float32Array.from(out)
    const n = Math.ceil(out.length / 9 / CLUSTER)
    this.balls = new Float32Array(n * 4)
    for (let b = 0; b < n; b++) {
      const from = b * CLUSTER * 9,
        to = Math.min(out.length, from + CLUSTER * 9),
        low = [9, 9, 9],
        high = [-9, -9, -9]
      for (let i = from; i < to; i++) {
        low[i % 3] = Math.min(low[i % 3]!, out[i]!)
        high[i % 3] = Math.max(high[i % 3]!, out[i]!)
      }
      const c = low.map((l, i) => (l + high[i]!) / 2)
      this.balls.set(
        [
          c[0]!,
          c[1]!,
          c[2]!,
          Math.hypot(high[0]! - c[0]!, high[1]! - c[1]!, high[2]! - c[2]!),
        ],
        b * 4,
      )
    }
  }
  /** How far along the ray it is met, or Infinity. The part is where the sheet's numbers say, turned but not stretched. */
  meets(
    places: Float32Array,
    from: Readonly<Vec3>,
    ahead: Readonly<Vec3>,
  ): number {
    const o = this.part * ROW,
      m = places,
      t = [from[0] - m[o + 3]!, from[1] - m[o + 7]!, from[2] - m[o + 11]!],
      back = (v: readonly number[], i: number) =>
        m[o + i]! * v[0]! + m[o + 4 + i]! * v[1]! + m[o + 8 + i]! * v[2]!
    const ox = back(t, 0),
      oy = back(t, 1),
      oz = back(t, 2),
      dx = back(ahead, 0),
      dy = back(ahead, 1),
      dz = back(ahead, 2),
      { tri, balls } = this
    let best = Infinity
    for (let b = 0; b < balls.length / 4; b++) {
      const cx = balls[b * 4]! - ox,
        cy = balls[b * 4 + 1]! - oy,
        cz = balls[b * 4 + 2]! - oz,
        r = balls[b * 4 + 3]!,
        along = cx * dx + cy * dy + cz * dz
      if (
        along < -r ||
        along - r > best ||
        cx * cx + cy * cy + cz * cz - along * along > r * r
      )
        continue
      for (
        let i = b * CLUSTER * 9, end = Math.min(tri.length, i + CLUSTER * 9);
        i < end;
        i += 9
      ) {
        const ax = tri[i]!,
          ay = tri[i + 1]!,
          az = tri[i + 2]!,
          ux = tri[i + 3]! - ax,
          uy = tri[i + 4]! - ay,
          uz = tri[i + 5]! - az,
          vx = tri[i + 6]! - ax,
          vy = tri[i + 7]! - ay,
          vz = tri[i + 8]! - az
        const px = dy * vz - dz * vy,
          py = dz * vx - dx * vz,
          pz = dx * vy - dy * vx,
          det = ux * px + uy * py + uz * pz
        if (Math.abs(det) < 1e-12) continue
        const sx = ox - ax,
          sy = oy - ay,
          sz = oz - az,
          u = (sx * px + sy * py + sz * pz) / det
        if (u < 0 || u > 1) continue
        const qx = sy * uz - sz * uy,
          qy = sz * ux - sx * uz,
          qz = sx * uy - sy * ux,
          v = (dx * qx + dy * qy + dz * qz) / det
        if (v < 0 || u + v > 1) continue
        const far = (vx * qx + vy * qy + vz * qz) / det
        if (far > 0.02 && far < best) best = far
      }
    }
    return best
  }
}
