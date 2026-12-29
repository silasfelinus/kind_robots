// A small seeded generator whose whole memory is one number, so a match can be
// saved as JSON and played again exactly.
export function nextRandom(memory: number): { value: number; memory: number } {
  const next = (memory + 0x6d2b79f5) | 0
  let mixed = Math.imul(next ^ (next >>> 15), 1 | next)
  mixed = (mixed + Math.imul(mixed ^ (mixed >>> 7), 61 | mixed)) ^ mixed
  return { value: ((mixed ^ (mixed >>> 14)) >>> 0) / 4294967296, memory: next }
}

export function dice(seed: number): () => number {
  let memory = seed | 0
  return () => {
    const rolled = nextRandom(memory)
    memory = rolled.memory
    return rolled.value
  }
}

export function shuffled<T>(
  items: readonly T[],
  memory: number,
): { items: T[]; memory: number } {
  const result = [...items]
  let current = memory
  for (let index = result.length - 1; index > 0; index -= 1) {
    const rolled = nextRandom(current)
    current = rolled.memory
    const other = Math.floor(rolled.value * (index + 1))
    ;[result[index], result[other]] = [result[other] as T, result[index] as T]
  }
  return { items: result, memory: current }
}
