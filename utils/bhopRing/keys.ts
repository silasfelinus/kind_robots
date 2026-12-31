/** Three spots around the ring, used to spread extra hazards. */
import type { Random } from './random'

export const RING_SPOTS = 3

export type RingSpot = { id: number; x: number; z: number }

/** One spot in each third of the ring, none of them near the start. */
export function placeRingSpots(
  arena: number,
  bearing: number,
  random: Random,
): RingSpot[] {
  return Array.from({ length: RING_SPOTS }, (_, n) => {
    const third = (Math.PI * 2) / RING_SPOTS
    const angle = bearing + third * (n + 0.5) + (random() - 0.5) * 0.7
    const out = arena * (0.5 + 0.35 * random())
    return {
      id: -1 - n,
      x: Math.sin(angle) * out,
      z: Math.cos(angle) * out,
    }
  })
}

/** What the player heads for: the light in the middle. */
export function nextStop() {
  return { x: 0, z: 0 }
}
