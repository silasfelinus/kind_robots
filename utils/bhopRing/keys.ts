/** The keys that open the middle. They make a round use the whole ring. */
import type { Random } from './random'

export const KEY_COUNT = 3
export const KEY_REACH = 12
/** Keys sit low, so nobody collects them from high in the sky. */
export const KEY_HEIGHT = 6
export const KEY_COLOR = '#ffd400'

export type RingKey = { id: number; x: number; z: number; taken: boolean }

/** One key in each third of the ring, none of them near the start. */
export function placeKeys(
  arena: number,
  bearing: number,
  random: Random,
): RingKey[] {
  return Array.from({ length: KEY_COUNT }, (_, n) => {
    const third = (Math.PI * 2) / KEY_COUNT
    const angle = bearing + third * (n + 0.5) + (random() - 0.5) * 0.7
    const out = arena * (0.5 + 0.35 * random())
    return {
      id: -1 - n,
      x: Math.sin(angle) * out,
      z: Math.cos(angle) * out,
      taken: false,
    }
  })
}

/** What the player heads for next: the nearest key left, then the middle. */
export function nextStop(
  keys: readonly RingKey[],
  from: { x: number; z: number },
) {
  const away = (key: RingKey) => Math.hypot(key.x - from.x, key.z - from.z)
  const [nearest] = keys
    .filter((key) => !key.taken)
    .sort((a, b) => away(a) - away(b))
  return nearest ?? { x: 0, z: 0 }
}
