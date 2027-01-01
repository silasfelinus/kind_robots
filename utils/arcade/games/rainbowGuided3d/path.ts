import { GUIDED3D_PATH_TICKS, type Vec3 } from './types'

export function clamp(value: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, value))
}

export function length3(v: Vec3): number {
  return Math.hypot(v.x, v.y, v.z)
}

export function normalize3(v: Vec3): Vec3 {
  const len = length3(v) || 1
  return { x: v.x / len, y: v.y / len, z: v.z / len }
}

export function guided3dProgress(pathTick: number): number {
  return clamp(pathTick / GUIDED3D_PATH_TICKS, 0, 1)
}

/** Gentle S-curve shoal. The ship rides this rail; aim stays independent. */
export function guided3dPoint(pathTick: number): Vec3 {
  const t = guided3dProgress(pathTick)
  return {
    x: Math.sin(t * Math.PI * 2) * 7.5,
    y: Math.sin(t * Math.PI) * 1.4,
    z: t * 120,
  }
}

export function guided3dTangent(pathTick: number): Vec3 {
  const from = Math.min(pathTick, GUIDED3D_PATH_TICKS - 1)
  const a = guided3dPoint(from)
  const b = guided3dPoint(from + 1)
  const delta = { x: b.x - a.x, y: b.y - a.y, z: b.z - a.z }
  if (length3(delta) < 1e-6) return { x: 0, y: 0, z: 1 }
  return normalize3(delta)
}

export function guided3dHeading(pathTick: number): number {
  const tangent = guided3dTangent(pathTick)
  return Math.atan2(tangent.x, tangent.z)
}

export function offsetAlongRail(
  pathTick: number,
  lateral: number,
  lift: number,
  ahead: number,
): Vec3 {
  const origin = guided3dPoint(pathTick)
  const tangent = guided3dTangent(pathTick)
  const right = normalize3({ x: tangent.z, y: 0, z: -tangent.x })
  return {
    x: origin.x + right.x * lateral + tangent.x * ahead,
    y: origin.y + lift,
    z: origin.z + right.z * lateral + tangent.z * ahead,
  }
}

/** The pilot's eye stays over the ship, not behind its exterior sprite. */
export function guided3dCockpitPose(
  ship: Vec3,
  pathTick: number,
  seated: boolean,
) {
  const direction = guided3dTangent(pathTick)
  const eye = { ...ship, y: ship.y + (seated ? 0.34 : 0.68) }
  return {
    eye,
    ahead: {
      x: eye.x + direction.x,
      y: eye.y + direction.y,
      z: eye.z + direction.z,
    },
  }
}
