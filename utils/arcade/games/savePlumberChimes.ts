import type { PlumberTool } from './savePlumberSave'

export const PROSPECTORS_CABIN_NODE = '6-b'
export const CHIME_KEYS = ['left', 'up', 'right', 'down'] as const
export const CHIME_FREQUENCIES = [392, 523, 659, 784] as const
export const CHIME_ROUNDS = 3

export function chimePattern(stock: number, round: number): number[] {
  let seed = (stock * 7919 + round * 104729 + 17) >>> 0
  const notes: number[] = []
  for (let i = 0; i < 3 + round; i++) {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0
    let note = (seed >>> 16) % CHIME_KEYS.length
    if (notes.at(-1) === note) note = (note + 1) % CHIME_KEYS.length
    notes.push(note)
  }
  return notes
}

export function chimePrizes(solved: number): PlumberTool[] {
  return [
    ...(solved >= 2 ? (['bottled-storm'] as const) : []),
    ...(solved >= 3 ? (['spare-heart'] as const) : []),
  ]
}

export type ChimeRound = {
  phase: 'listen' | 'echo' | 'result'
  round: number
  frame: number
  pattern: number[]
  matched: number
  highlight: number | null
  highlightUntil: number
  solved: number
  items: PlumberTool[]
  result: 'paid' | 'quiet' | 'full' | null
}

export function beginChimes(stock: number, round = 0): ChimeRound {
  return {
    phase: 'listen',
    round,
    frame: -30,
    pattern: chimePattern(stock, round),
    matched: 0,
    highlight: null,
    highlightUntil: 0,
    solved: round,
    items: [],
    result: null,
  }
}
