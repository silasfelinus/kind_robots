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

export function compactArtReferenceBudget(
  engine?: string | null,
  checkpointFamily?: string | null,
): number {
  if (checkpointFamily === 'sd15') return 240
  if (engine === 'comfy' || engine === 'sdxl-img2img') return 360
  return 480
}

export function compactArtReferenceClause(
  label: string | null | undefined,
  compactPrompt: string | null | undefined,
  fallback?: string | null,
  maxChars = COMPACT_ART_PROMPT_MAX,
): string {
  const limit = Math.max(
    0,
    Math.min(COMPACT_ART_PROMPT_MAX, Math.floor(maxChars)),
  )
  if (!limit) return ''
  const clean = (value: string | null | undefined) =>
    (value ?? '').replace(/\s+/g, ' ').trim()
  const value = clean(compactPrompt) || clean(fallback) || clean(label)
  const chars = [...value]
  if (chars.length <= limit) return value
  const prefix = chars.slice(0, limit).join('')
  const boundary = prefix.lastIndexOf(' ')
  return (
    boundary >= prefix.length * 0.6 ? prefix.slice(0, boundary) : prefix
  ).trim()
}

export function compactArtReferenceAllowance(
  budget: number,
  count: number,
): number {
  if (count <= 0) return COMPACT_ART_PROMPT_MAX
  return Math.max(0, Math.floor((budget - 2 * (count - 1)) / count))
}

export const ART_FACET_DIRECTION_PREFIX = 'Facet direction: '

export function compactArtBatchReferenceBudget(
  budget: number,
  occurrences: number,
  facetCount: number,
): { referenceMaxChars: number; facetBudget: number } {
  if (!occurrences || !facetCount) {
    return {
      referenceMaxChars: compactArtReferenceAllowance(budget, occurrences),
      facetBudget: facetCount ? budget : 0,
    }
  }
  const prefix = ART_FACET_DIRECTION_PREFIX.length
  const allowance = compactArtReferenceAllowance(
    budget - prefix,
    occurrences + facetCount,
  )
  return {
    referenceMaxChars: allowance,
    facetBudget: Math.min(
      budget,
      prefix + facetCount * allowance + 2 * (facetCount - 1),
    ),
  }
}

/** Unknown named checkpoints may be SD 1.5. Use its smaller allowance until
 * the server can establish a family; keep the compatibility family separate. */
export function randomCheckpointBudgetFamily<T extends string>(
  engine: string,
  family: T,
): T | 'sd15' {
  const named =
    engine === 'comfy' || engine === 'sdxl-img2img' || engine === 'a1111'
  return named && (family === 'unknown' || family === 'archive')
    ? 'sd15'
    : family
}
