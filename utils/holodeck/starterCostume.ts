// Stable IDs for the original, built-in humanoid starter wardrobe.
// Imported candidate assets do not become wearable through this allowlist.
export const STARTER_COSTUME = {
  top: ['jacket', 'tunic', 'tailcoat'],
  bottom: ['trousers', 'skirt'],
  footwear: ['shoes', 'boots'],
  headwear: ['none', 'beret', 'top-hat'],
} as const
export type StarterSlot = keyof typeof STARTER_COSTUME
export type StarterPieces = {
  [S in StarterSlot]: (typeof STARTER_COSTUME)[S][number]
}
export const DEFAULT_STARTER_PIECES: StarterPieces = {
  top: 'jacket',
  bottom: 'trousers',
  footwear: 'shoes',
  headwear: 'none',
}

export function parseStarterPieces(value: unknown): StarterPieces {
  if (!value || typeof value !== 'object' || Array.isArray(value))
    throw new Error('Invalid costume pieces.')
  const row = value as Record<string, unknown>
  const slots = Object.keys(STARTER_COSTUME) as StarterSlot[]
  if (
    Object.keys(row).length !== slots.length ||
    slots.some(
      (slot) =>
        !Object.hasOwn(row, slot) ||
        !(STARTER_COSTUME[slot] as readonly unknown[]).includes(row[slot]),
    )
  )
    throw new Error('Unsupported costume piece.')
  return {
    top: row.top as StarterPieces['top'],
    bottom: row.bottom as StarterPieces['bottom'],
    footwear: row.footwear as StarterPieces['footwear'],
    headwear: row.headwear as StarterPieces['headwear'],
  }
}
