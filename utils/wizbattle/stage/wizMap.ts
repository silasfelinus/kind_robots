// The little map of the arena: the walls round its owner, their own plants, and
// whoever could be heard or seen from anywhere just now. The same for everybody,
// on a screen and on a wrist, so that no device knows more than another. Paint
// only; wizBattle.ts decides what goes on it.
import { WALL } from '../rules/arena'
import type { Arena, Vec3 } from '../rules/arena'

export const MAP = { width: 256, height: 256 } as const
/** Metres from the middle to the edge. */
export const MAP_REACH = 15
export type Dot = {
  at: Vec3
  tone: string
  kind: 'foe' | 'plant' | 'jar' | 'spring'
}

/** Where a place comes on the map, from its middle, up being the way its owner looks: pixels right and down. */
export function onMap(
  from: Vec3,
  yaw: number,
  at: Vec3,
  scale: number,
): [number, number] {
  const dx = at[0] - from[0],
    dz = at[2] - from[2],
    s = Math.sin(yaw),
    c = Math.cos(yaw)
  return [(dx * c - dz * s) * scale, -(dx * s + dz * c) * scale]
}
export function paintMap(
  c: CanvasRenderingContext2D,
  arena: Arena,
  from: Vec3,
  yaw: number,
  dots: readonly Dot[],
  own: string,
) {
  const { width } = MAP,
    half = width / 2,
    round = half - 9,
    scale = round / MAP_REACH,
    s = Math.sin(yaw) * scale,
    k = Math.cos(yaw) * scale
  c.clearRect(0, 0, width, width)
  c.save()
  c.beginPath()
  c.arc(half, half, round, 0, 7)
  c.fillStyle = '#1b1029d9'
  c.fill()
  c.clip()
  // Everything of the arena in its own metres, turned under the owner.
  c.setTransform(
    k,
    -s,
    -s,
    -k,
    half - (from[0] * k - from[2] * s),
    half + from[0] * s + from[2] * k,
  )
  const c0 = Math.max(0, arena.column(from[0] - MAP_REACH * 1.05)),
    c1 = Math.min(arena.columns - 1, arena.column(from[0] + MAP_REACH * 1.05)),
    r0 = Math.max(0, arena.row(from[2] + MAP_REACH * 1.05)),
    r1 = Math.min(arena.rows - 1, arena.row(from[2] - MAP_REACH * 1.05))
  for (let r = r0; r <= r1; r++)
    for (let q = c0; q <= c1; q++) {
      const h = arena.height(q, r),
        drain = arena.isDrain(q, r)
      if (!h && !drain) continue
      c.fillStyle = drain
        ? '#9fe01c'
        : h >= WALL
          ? '#b49be0'
          : h > 1.5
            ? '#7d62a6'
            : '#5a4480'
      const [x, , z] = arena.middle(q, r)
      // A hair over the edge, or the seams between squares show.
      c.fillRect(x - 1.03, z - 1.03, 2.06, 2.06)
    }
  c.setTransform(1, 0, 0, 1, half, half)
  for (const { at, tone, kind } of dots) {
    let [x, y] = onMap(from, yaw, at, scale)
    const far = Math.hypot(x, y),
      rim = round - 13
    // Somebody further off than the map goes shows on its edge, in their direction.
    if (far > rim) {
      if (kind !== 'foe') continue
      x *= rim / far
      y *= rim / far
    }
    c.beginPath()
    if (kind === 'foe') {
      c.arc(x, y, 10, 0, 7)
      c.fillStyle = tone
      c.fill()
      c.lineWidth = 4
      c.strokeStyle = '#ff3b4a'
      c.stroke()
    } else if (kind === 'plant') {
      c.rect(x - 6, y - 6, 12, 12)
      c.fillStyle = tone
      c.fill()
      c.lineWidth = 3
      c.strokeStyle = '#120a1c'
      c.stroke()
    } else {
      c.arc(x, y, kind === 'jar' ? 6 : 7, 0, 7)
      if (kind === 'jar') {
        c.fillStyle = tone
        c.fill()
      } else {
        c.lineWidth = 4
        c.strokeStyle = tone
        c.stroke()
      }
    }
  }
  c.beginPath()
  c.moveTo(0, -15)
  c.lineTo(11, 12)
  c.lineTo(0, 6)
  c.lineTo(-11, 12)
  c.closePath()
  c.fillStyle = own
  c.fill()
  c.lineWidth = 4
  c.lineJoin = 'round'
  c.strokeStyle = '#ffffff'
  c.stroke()
  c.restore()
  c.beginPath()
  c.arc(half, half, round, 0, 7)
  c.lineWidth = 9
  c.strokeStyle = '#120a1c'
  c.stroke()
  c.lineWidth = 3
  c.strokeStyle = '#c8ff3a'
  c.stroke()
}
