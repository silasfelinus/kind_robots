/** Return a focus-trap target, or undefined for ordinary browser traversal. */
export function modalTabTarget(
  count: number,
  focused: number,
  backwards: boolean,
): number | undefined {
  if (count <= 0) return -1
  if (focused < 0 || focused >= count) return backwards ? count - 1 : 0
  if (backwards && focused === 0) return count - 1
  if (!backwards && focused === count - 1) return 0
  return undefined
}
