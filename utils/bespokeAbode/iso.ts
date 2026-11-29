export const TILE_W = 128
export const TILE_H = 64
export const WALL_H = 236

export type Facing = 0 | 1 | 2 | 3

export interface PlacedFootprint {
  x: number
  y: number
  w: number
  d: number
}

export interface Point {
  x: number
  y: number
}

export function isoToScreen(x: number, y: number): Point {
  return { x: ((x - y) * TILE_W) / 2, y: ((x + y) * TILE_H) / 2 }
}

export function screenToIso(sx: number, sy: number): Point {
  const a = sx / (TILE_W / 2)
  const b = sy / (TILE_H / 2)
  return { x: (a + b) / 2, y: (b - a) / 2 }
}

export function footprintFor(
  footprint: [number, number],
  facing: Facing,
): [number, number] {
  return facing % 2 === 0 ? footprint : [footprint[1], footprint[0]]
}

export function overlaps(a: PlacedFootprint, b: PlacedFootprint): boolean {
  return (
    a.x < b.x + b.w && b.x < a.x + a.w && a.y < b.y + b.d && b.y < a.y + a.d
  )
}

export function insideRoom(
  footprint: PlacedFootprint,
  width: number,
  depth: number,
): boolean {
  return (
    footprint.x >= 0 &&
    footprint.y >= 0 &&
    footprint.x + footprint.w <= width &&
    footprint.y + footprint.d <= depth
  )
}

export function canPlace(
  candidate: PlacedFootprint,
  others: PlacedFootprint[],
  width: number,
  depth: number,
): boolean {
  return (
    insideRoom(candidate, width, depth) &&
    others.every((other) => !overlaps(candidate, other))
  )
}

export function depthKey(footprint: PlacedFootprint): number {
  return footprint.x + footprint.w / 2 + (footprint.y + footprint.d / 2)
}

function drawsBefore(a: PlacedFootprint, b: PlacedFootprint): boolean {
  const shareX = Math.min(a.x + a.w, b.x + b.w) > Math.max(a.x, b.x)
  const shareY = Math.min(a.y + a.d, b.y + b.d) > Math.max(a.y, b.y)
  return (shareY && a.x + a.w <= b.x) || (shareX && a.y + a.d <= b.y)
}

export function sortByDepth<T extends PlacedFootprint>(items: T[]): T[] {
  const pending = [...items].sort((a, b) => depthKey(a) - depthKey(b))
  const ordered: T[] = []
  while (pending.length) {
    const index = pending.findIndex((candidate) =>
      pending.every(
        (other) => other === candidate || !drawsBefore(other, candidate),
      ),
    )
    const [next] = pending.splice(index === -1 ? 0 : index, 1)
    if (next) ordered.push(next)
  }
  return ordered
}

export function clampToRoom(
  x: number,
  y: number,
  w: number,
  d: number,
  width: number,
  depth: number,
): Point {
  return {
    x: Math.max(0, Math.min(width - w, x)),
    y: Math.max(0, Math.min(depth - d, y)),
  }
}

export function roomBounds(width: number, depth: number) {
  const left = isoToScreen(0, depth).x
  const right = isoToScreen(width, 0).x
  const top = -WALL_H
  const bottom = isoToScreen(width, depth).y
  return { left, right, top, bottom, w: right - left, h: bottom - top }
}

export function spriteRect(
  footprint: PlacedFootprint,
  imageWidth: number,
  imageHeight: number,
  fit: number,
  scale: number,
) {
  const centre = isoToScreen(
    footprint.x + footprint.w / 2,
    footprint.y + footprint.d / 2,
  )
  const bottom = isoToScreen(
    footprint.x + footprint.w,
    footprint.y + footprint.d,
  )
  const baseWidth = ((footprint.w + footprint.d) * TILE_W) / 2
  const width = baseWidth * fit * scale
  const height = width * (imageHeight / Math.max(1, imageWidth))
  const footY = bottom.y - TILE_H * 0.18
  return {
    x: centre.x - width / 2,
    y: footY - height,
    w: width,
    h: height,
    footX: centre.x,
    footY,
  }
}
