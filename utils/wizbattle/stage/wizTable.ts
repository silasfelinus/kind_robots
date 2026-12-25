// WizBattle in third person in a headset: the arena is a model on a table, and
// one's own mutant a hand high in it. A picture that follows somebody through a
// maze moves everything the wearer sees while they stand still, which is what
// upsets a stomach most. Here nothing moves but what is on the table: the room
// round it, the floor and the wearer stay where they are from the first round to
// the last, and the maze slides under its rim only when their mutant comes near
// it. Pure numbers; wizBattle.ts draws it.
import { WALL } from '../rules/arena'
import type { Arena, Vec3 } from '../rules/arena'
import { BODY } from '../rules/match'
import { ease } from './wizThird'
import type { Target } from './wizThird'

export const TABLE = {
  /** One metre of the arena on the table, in metres. */
  scale: 1 / 9,
  /** Metres from the middle to the rim, from the wearer to the middle, and from their eyes down to it. */
  round: 1.1,
  ahead: 1.45,
  under: 0.82,
  /** As high as walls are drawn, in the arena's own metres: enough to see where they are, and over them. */
  low: 0.9,
  /** Metres of the arena that a mutant may go from the middle before the maze follows, and seconds it takes to. */
  play: 2.6,
  time: 0.3,
  /** How much of the way to the rim is arena at least, in a corner of it. */
  shown: 0.6,
} as const
/** The arena's metres from the middle to the rim. */
export const REACH = TABLE.round / TABLE.scale

export class Table {
  /** Which place of the arena lies in the middle. */
  middle: [x: number, z: number] | null = null
  /** How far round it has been turned, from above. */
  turn = 0
  private speed: [number, number] = [0, 0]
  /** The middle of it, in the room. */
  at: Vec3 = [0, 0, 0]
  /** Follows a body, as far as there is arena to show: in a corner it is the body that goes to the rim. Says whether it had to start somewhere else at once. */
  step(
    body: Vec3,
    arena: { width: number; depth: number },
    seconds: number,
  ): boolean {
    const { middle, speed } = this,
      within = (v: number, span: number) => {
        const most = Math.max(0, span / 2 - REACH * TABLE.shown)
        return Math.max(-most, Math.min(most, v))
      }
    const dx = middle ? body[0] - middle[0] : 0,
      dz = middle ? body[2] - middle[1] : 0,
      off = Math.hypot(dx, dz),
      k = off > TABLE.play ? 1 - TABLE.play / off : 0
    const goal = middle
      ? ([
          within(middle[0] + dx * k, arena.width),
          within(middle[1] + dz * k, arena.depth),
        ] as const)
      : null
    if (
      !middle ||
      !goal ||
      Math.hypot(goal[0] - middle[0], goal[1] - middle[1]) > REACH * 0.7
    ) {
      this.middle = [within(body[0], arena.width), within(body[2], arena.depth)]
      this.speed = [0, 0]
      return true
    }
    for (const i of [0, 1] as const)
      [middle[i], speed[i]] = ease(
        middle[i],
        goal[i],
        speed[i],
        TABLE.time,
        seconds,
      )
    return false
  }
  rest() {
    this.middle = null
  }
  /** From the arena to the room round the table, and back; `way` for directions, which have a length but no place. */
  out([x, y, z]: Vec3): Vec3 {
    const [mx, mz] = this.middle ?? [0, 0],
      s = Math.sin(this.turn),
      c = Math.cos(this.turn),
      k = TABLE.scale,
      a = (x - mx) * k,
      b = (z - mz) * k
    return [
      this.at[0] + a * c + b * s,
      this.at[1] + y * k,
      this.at[2] + b * c - a * s,
    ]
  }
  in([x, y, z]: Vec3): Vec3 {
    const [mx, mz] = this.middle ?? [0, 0],
      [a, h, b] = this.way([x - this.at[0], y - this.at[1], z - this.at[2]]),
      k = TABLE.scale
    return [a / k + mx, h / k, b / k + mz]
  }
  way([x, y, z]: Vec3): Vec3 {
    const s = Math.sin(this.turn),
      c = Math.cos(this.turn)
    return [x * c - z * s, y, z * c + x * s]
  }
  /** Whether a place of the arena is on it. */
  holds(at: Vec3, spare = 0) {
    const { middle } = this
    return (
      !!middle &&
      Math.hypot(at[0] - middle[0], at[2] - middle[1]) < REACH - spare
    )
  }
}

/** How high the top of a square is drawn. */
export const drawn = (arena: Arena, x: number, z: number) => {
  const h = arena.height(arena.column(x), arena.row(z))
  return h >= WALL ? TABLE.low : h
}
/** What a hand points at on the table, in the arena's own metres: somebody, or the floor or the top of something, and how far along the line that is. */
export function pointAt(
  arena: Arena,
  from: Vec3,
  way: Vec3,
  bodies: readonly Target[],
): { at: Vec3; body: boolean; far: number } | null {
  if (way[1] > -0.03) return null
  // Nothing stands higher than this, so nothing before it counts.
  const top = 7,
    first = Math.max(0, (top - from[1]) / way[1])
  for (let gone = first; gone < first + 160; gone += 0.12) {
    const x = from[0] + way[0] * gone,
      y = from[1] + way[1] * gone,
      z = from[2] + way[2] * gone
    for (const { at, size } of bodies)
      if (
        Math.hypot(x - at[0], z - at[2]) < 0.75 * size &&
        y > at[1] &&
        y < at[1] + (BODY.height + 0.3) * size
      )
        return {
          at: [at[0], at[1] + BODY.height * 0.55 * size, at[2]],
          body: true,
          far: gone,
        }
    const floor = drawn(arena, x, z)
    if (y <= floor) return { at: [x, floor, z], body: false, far: gone }
  }
  return null
}
/** Where a gun has to point for that: somebody's middle, or as high over a floor as a middle is, for whoever steps there. */
export function aimAt(pointed: { at: Vec3; body: boolean }): Vec3 {
  return pointed.body
    ? pointed.at
    : [pointed.at[0], pointed.at[1] + BODY.height * 0.5, pointed.at[2]]
}
