export const COMPACT_ART_PROMPT_MAX = 280

export const COMPACT_ART_ENTITY_TYPES = [
  'bot',
  'character',
  'dream',
  'facet',
  'project',
  'reward',
  'scenario',
] as const

export type CompactArtEntityType = (typeof COMPACT_ART_ENTITY_TYPES)[number]

export function isCompactArtEntityType(
  value: unknown,
): value is CompactArtEntityType {
  return COMPACT_ART_ENTITY_TYPES.some((type) => type === value)
}

export function normalizeCompactArtPrompt(value: unknown): string | null {
  if (value === null) return null
  if (typeof value !== 'string') {
    throw new Error('Compact art prompt must be text or null.')
  }
  const prompt = value.replace(/\s+/g, ' ').trim()
  if ([...prompt].length > COMPACT_ART_PROMPT_MAX) {
    throw new Error(
      `Compact art prompt must be at most ${COMPACT_ART_PROMPT_MAX} characters.`,
    )
  }
  return prompt || null
}

export function compactArtIdentityCandidate(
  label: string,
  traits: readonly (string | null | undefined)[],
): string | null {
  const parts: string[] = []
  const seen = new Set<string>()
  for (const raw of [label, ...traits]) {
    const part = raw?.replace(/\s+/g, ' ').trim()
    if (!part || [...part].length > 100) continue
    const key = part.toLocaleLowerCase('en-US')
    if (seen.has(key)) continue
    const next = [...parts, part].join(', ')
    if ([...next].length > COMPACT_ART_PROMPT_MAX) continue
    seen.add(key)
    parts.push(part)
  }
  return parts.length > 1 ? parts.join(', ') : null
}
