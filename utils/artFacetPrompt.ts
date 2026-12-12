// /utils/artFacetPrompt.ts

import {
  ART_FACET_DIRECTION_PREFIX,
  compactArtReferenceAllowance,
  compactArtReferenceBudget,
  compactArtReferenceClause,
} from './compactArtPrompt'

export type ArtFacetPromptEntry = {
  id: number
  title: string
  taxonomy: string
  canonicalValue?: string | null
  artPrompt?: string | null
  compactArtPrompt?: string | null
}

export function artFacetPromptValue(
  entry: ArtFacetPromptEntry,
  maxChars?: number,
): string {
  return compactArtReferenceClause(
    entry.title,
    entry.compactArtPrompt,
    entry.canonicalValue,
    maxChars,
  )
}

// Order facets so a composed prompt reads coherently: subject/identity first,
// then descriptive qualities, then stylistic direction, and enhancement/quality
// tags last (where diffusion models weight them best). Unlisted taxonomies keep
// their original relative position in the middle band.
// Scaled by 10 relative to the original spacing (2026-09-15) purely to make
// room inside the identity band for the four embodiment axes. Every existing
// taxonomy keeps its exact relative position; nothing reorders.
const TAXONOMY_PROMPT_PRIORITY: Record<string, number> = {
  SPECIES: 100,
  ANIMAL: 100,
  ARCHETYPE: 110,
  OCCUPATION: 110,
  ROLE: 110,
  CORE: 120,
  GENDER: 130,
  // Embodiment sits with the subject, immediately after gender and before
  // disposition. This placement is load-bearing, not cosmetic: a diffusion
  // model weights the head of the prompt most, so "silver-locked, broad
  // through the shoulders, late sixties" has to arrive while it is still
  // deciding what body to paint. Left at DEFAULT_TAXONOMY_PRIORITY these
  // would land AFTER style and art direction, where they read as afterthoughts
  // and get overridden by the style tail -- the same failure that once turned
  // a reward's `look` into a crowd of people.
  AGE: 132,
  BUILD: 134,
  HAIR: 136,
  // ORIGIN is culture, so it trails the physical axes and informs dress,
  // ornament and craft rather than face or frame.
  ORIGIN: 138,
  ALIGNMENT: 140,
  PERSONALITY: 150,
  QUIRK: 160,
  BACKSTORY: 170,
  GENRE: 200,
  THEME: 210,
  SETTING: 220,
  MOOD: 230,
  COLOR: 240,
  MATERIAL: 250,
  STYLE: 300,
  ART_DIRECTION: 310,
  PROMPT_ENHANCEMENT: 900,
}
const DEFAULT_TAXONOMY_PRIORITY = 500

function taxonomyPriority(taxonomy: string): number {
  return (
    TAXONOMY_PROMPT_PRIORITY[String(taxonomy || '').toUpperCase()] ??
    DEFAULT_TAXONOMY_PRIORITY
  )
}

export function orderArtFacetEntries(
  entries: readonly ArtFacetPromptEntry[],
): ArtFacetPromptEntry[] {
  return entries
    .map((entry, index) => ({ entry, index }))
    .sort(
      (a, b) =>
        taxonomyPriority(a.entry.taxonomy) - taxonomyPriority(b.entry.taxonomy) ||
        a.index - b.index,
    )
    .map((item) => item.entry)
}

/** Comparable form for "is this direction already in the prompt?". */
function normalizedForDedupe(value: string): string {
  return value.replace(/\s+/g, ' ').trim().toLowerCase()
}

export function buildArtFacetPromptAddon(
  entries: readonly ArtFacetPromptEntry[],
  basePrompt = '',
  referenceBudget = compactArtReferenceBudget(),
): string {
  const base = normalizedForDedupe(basePrompt)
  const unique = new Map<number, ArtFacetPromptEntry>()
  for (const entry of orderArtFacetEntries(entries)) {
    if (!unique.has(entry.id)) unique.set(entry.id, entry)
  }
  const ordered = [...unique.values()]
  const allowance = compactArtReferenceAllowance(
    Math.min(referenceBudget, compactArtReferenceBudget()) -
      ART_FACET_DIRECTION_PREFIX.length,
    ordered.length,
  )
  const seen = new Set<string>()
  const values = ordered
    .map((entry) => artFacetPromptValue(entry, allowance))
    .filter((value) => {
      const key = normalizedForDedupe(value)
      if (!key || seen.has(key) || base.includes(key)) return false
      seen.add(key)
      return true
    })
  return values.length
    ? `${ART_FACET_DIRECTION_PREFIX}${values.join(', ')}`
    : ''
}

export function composeArtPromptWithFacets(
  basePrompt: string,
  entries: readonly ArtFacetPromptEntry[],
  referenceBudget?: number,
): string {
  const base = String(basePrompt || '').replace(/\s+/g, ' ').trim()
  const addon = buildArtFacetPromptAddon(entries, base, referenceBudget)
  return [base, addon].filter(Boolean).join(', ')
}

export type ArtReferenceVisibility = { isPublic?: unknown; isMature?: unknown }

/** A reference may only narrow the requested visibility. Explicit mature
 * public generation remains possible when all sources are public and the
 * owner has opted in. A previously general request upgraded by a mature
 * source defaults private. */
export function artReferenceVisibility(base: ArtReferenceVisibility, references: readonly ArtReferenceVisibility[]): { isPublic: boolean; isMature: boolean } {
  const baseMature = base.isMature === true
  const isMature = baseMature || references.some((reference) => reference.isMature === true)
  const isPublic = (typeof base.isPublic === 'boolean' ? base.isPublic : !isMature) && !(isMature && !baseMature) && !references.some((reference) => reference.isPublic === false)
  return { isPublic, isMature }
}
