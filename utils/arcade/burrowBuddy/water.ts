import { COLS, ROWS, cellKey, type Cell } from './gardens'
export type WaterWorld = {
  open(x: number, y: number): boolean
  linked(ax: number, ay: number, bx: number, by: number): boolean
}
// Synchronous gravity-first flow; a severed channel drains and water never rises.
export function flowWater(
  previous: ReadonlySet<number>,
  springs: readonly Cell[],
  world: WaterWorld,
): Set<number> {
  const queue = springs
    .filter((c) => world.open(c.x, c.y))
    .map((c) => ({ ...c }))
  const next = new Set(queue.map((c) => cellKey(c.x, c.y)))
  for (let i = 0; i < queue.length; i++) {
    const c = queue[i]!
    if (!previous.has(cellKey(c.x, c.y))) continue
    for (const [dx, dy] of [
      [0, 1],
      [-1, 0],
      [1, 0],
    ] as const) {
      const x = c.x + dx,
        y = c.y + dy,
        k = cellKey(x, y)
      if (
        x < 0 ||
        x >= COLS ||
        y < 1 ||
        y >= ROWS ||
        next.has(k) ||
        !world.open(x, y) ||
        !world.linked(c.x, c.y, x, y)
      )
        continue
      next.add(k)
      queue.push({ x, y })
    }
  }
  return next
}
