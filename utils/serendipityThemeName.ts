function themeSlug(name: string): string {
  return name
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '')
}

export function resolveVoiceTheme(
  spoken: string,
  names: readonly string[],
): string | null {
  const raw = spoken.trim()
  if (!raw) return null
  const unique = [...new Set(names.filter(Boolean))]
  // Preserve a registered theme whose real name starts with "to-" or "as-".
  if (unique.includes(raw)) return raw
  const slug = themeSlug(raw)
  const matches = unique.filter((name) => themeSlug(name) === slug)
  if (matches.length) return matches.length === 1 ? matches[0]! : null

  // Legacy relay receipts included a grammatical preposition in the slug.
  // Recover only if the remaining name is unambiguously registered.
  const legacy = slug.replace(/^(?:to|as)-/, '')
  if (legacy === slug || !legacy) return null
  const recovered = unique.filter((name) => themeSlug(name) === legacy)
  return recovered.length === 1 ? recovered[0]! : null
}
