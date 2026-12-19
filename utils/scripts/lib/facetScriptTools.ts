// /utils/scripts/lib/facetScriptTools.ts
// Pure helpers shared by the facet catalog curate / merge / audit scripts.

type JsonObject = Record<string, unknown>

export function slugify(value: string): string {
  return value
    .normalize('NFKD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/&/g, ' and ')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 255)
}

export function parseMetadata(value: string | null | undefined): JsonObject {
  if (!value) return {}
  try {
    const parsed: unknown = JSON.parse(value)
    return parsed && typeof parsed === 'object' && !Array.isArray(parsed)
      ? (parsed as JsonObject)
      : {}
  } catch {
    return {}
  }
}

export function splitScalar(fieldKey: string, value: unknown): string[] {
  if (typeof value !== 'string' || !value.trim()) return []
  if (
    fieldKey === 'personality' ||
    fieldKey === 'quirks' ||
    fieldKey === 'genres'
  ) {
    return value
      .split(/\n---\n|\||\n|;|,/)
      .map((entry) => entry.trim())
      .filter(Boolean)
  }
  return [value.trim()]
}

export function bestSourceRank(
  ...values: Array<number | null | undefined>
): number {
  const ranks = values.filter(
    (value): value is number => Number.isInteger(value) && Number(value) >= 0,
  )
  return ranks.length ? Math.min(...ranks) : 100
}
