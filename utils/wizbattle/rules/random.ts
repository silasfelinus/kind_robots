// Every roll of a match comes from here, so that the same seed and the same
// inputs always play the same match. The state is one number and travels with
// the match when it is saved or sent.
export type Dice = { state: number }
export const dice = (seed: number): Dice => ({ state: seed >>> 0 })
/** 0 up to, but never, 1. */
export function roll(d: Dice): number {
  d.state = (d.state + 0x6d2b79f5) >>> 0
  let t = d.state
  t = Math.imul(t ^ (t >>> 15), t | 1)
  t ^= t + Math.imul(t ^ (t >>> 7), t | 61)
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296
}
export const between = (d: Dice, low: number, high: number) =>
  low + (high - low) * roll(d)
export const pickOf = <T>(d: Dice, list: readonly T[]): T =>
  list[Math.floor(roll(d) * list.length)]!
/** One of a list, each as likely as its weight. */
export function weighted<T>(
  d: Dice,
  list: readonly T[],
  weight: (item: T) => number,
): T | undefined {
  let sum = 0
  for (const item of list) sum += Math.max(0, weight(item))
  if (sum <= 0) return undefined
  let at = roll(d) * sum
  for (const item of list) {
    at -= Math.max(0, weight(item))
    if (at < 0) return item
  }
  return list[list.length - 1]
}
