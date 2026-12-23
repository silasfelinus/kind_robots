/** Solid walls. They never hurt; they stop whoever runs into them. */
import type { Body } from './movement'

export type Wall = {
  id: number
  /** The enemy that owns it, so a turning gate can move its own pieces. */
  owner: number
  x: number
  z: number
  /** Direction of its length: 0 runs along x. */
  angle: number
  /** Half the length and half the thickness. */
  half: number
  thick: number
  height: number
  /** 0 is under the floor, 1 is all the way up. */
  rise: number
  life: number
}

type Point = { x: number; z: number }

/** How far to push a circle out of a wall, or null when they do not touch. */
export function pushOut(wall: Wall, point: Point, radius: number) {
  const sin = Math.sin(wall.angle)
  const cos = Math.cos(wall.angle)
  const dx = point.x - wall.x
  const dz = point.z - wall.z
  const along = dx * cos - dz * sin
  const across = dx * sin + dz * cos
  const overAlong = wall.half + radius - Math.abs(along)
  const overAcross = wall.thick + radius - Math.abs(across)
  if (overAlong <= 0 || overAcross <= 0) return null
  if (overAcross <= overAlong) {
    const side = across < 0 ? -1 : 1
    return { nx: sin * side, nz: cos * side, depth: overAcross }
  }
  const side = along < 0 ? -1 : 1
  return { nx: cos * side, nz: -sin * side, depth: overAlong }
}

export const topOf = (wall: Wall) => wall.height * wall.rise

/** Keeps a moving thing out of every wall it is not above. True on a bump. */
export function blockByWalls(
  walls: readonly Wall[],
  mover: Pick<Body, 'x' | 'z' | 'vx' | 'vz'>,
  radius: number,
  y = 0,
): boolean {
  let bumped = false
  for (const wall of walls) {
    if (y >= topOf(wall)) continue
    const push = pushOut(wall, mover, radius)
    if (!push) continue
    mover.x += push.nx * push.depth
    mover.z += push.nz * push.depth
    const into = mover.vx * push.nx + mover.vz * push.nz
    if (into < 0) {
      mover.vx -= push.nx * into
      mover.vz -= push.nz * into
      if (into < -4) bumped = true
    }
  }
  return bumped
}
