export function isChatDeleteSwipe(dx: number, dy: number): boolean {
  const left = -dx
  return left >= 64 && left >= 1.5 * Math.abs(dy)
}
