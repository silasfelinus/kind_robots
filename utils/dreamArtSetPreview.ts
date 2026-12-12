import { MAX_RANDOM_BATCH } from './artRandomBatch'
import {
  verifyStoredFixedFacets,
  verifyStoredRandomReferences,
} from './artReferenceClaim'
import {
  artReferenceVisibility,
  composeArtPromptWithFacets,
  type ArtFacetPromptEntry,
} from './artFacetPrompt'
import {
  extractPlaceholderKeys,
  generateStructuredPromptVariants,
  type StructuredVariantPoolProvider,
  type VariantPick,
} from '../server/utils/promptVariants'
import type { DreamArtSetInput, buildDreamArtSetChunks } from './dreamArtSet'

type Facet = ArtFacetPromptEntry & { isPublic?: boolean; isMature?: boolean }
type Chunks = ReturnType<typeof buildDreamArtSetChunks>
type Plan = { chunks: Chunks; facets: Facet[]; facetBudget: number }

export function parseDreamArtSetPreviewChunk(raw: unknown): number {
  if (raw === undefined || raw === '0') return 0
  if (raw === '1') return 1
  throw new Error('Invalid Art Set chunk.')
}

/** Rebuild a bounded preview from current scoped pools, without rerolling.
 * Do not return a partial page if any frozen reference is revoked or changed.
 * Return only the fields the member console needs, never checkpoint paths,
 * raw catalog rows, stored plan JSON, or worker workflow details. */
export async function previewDreamArtSetChunk(
  input: DreamArtSetInput,
  plan: Plan,
  chunkIndex: number,
  pools: StructuredVariantPoolProvider,
  facets: readonly Facet[],
  invalid: () => never,
) {
  if (
    !Array.isArray(plan.chunks) ||
    plan.chunks.length !== Math.ceil(input.count / MAX_RANDOM_BATCH) ||
    !Array.isArray(plan.facets) ||
    plan.facets.length !== facets.length ||
    !Number.isInteger(plan.facetBudget) ||
    plan.facetBudget < 0 ||
    plan.facetBudget > 480
  )
    invalid()
  const currentFacets = verifyStoredFixedFacets(plan.facets, facets, invalid)
  if (
    currentFacets.some(
      (facet) =>
        typeof facet.isPublic !== 'boolean' ||
        typeof facet.isMature !== 'boolean' ||
        (input.isPublic && !facet.isPublic) ||
        (!input.isMature && facet.isMature),
    )
  )
    invalid()
  const chunk = plan.chunks[chunkIndex]
  const expected = Math.min(
    MAX_RANDOM_BATCH,
    input.count - chunkIndex * MAX_RANDOM_BATCH,
  )
  if (
    !chunk ||
    chunk.index !== chunkIndex ||
    !Array.isArray(chunk.images) ||
    expected <= 0 ||
    chunk.images.length !== expected
  )
    invalid()
  const keys = extractPlaceholderKeys(input.prompt, { allowSingleBrace: true })
  const images = []
  for (const [index, image] of chunk.images.entries()) {
    if (
      !image ||
      image.ordinal !== chunkIndex * MAX_RANDOM_BATCH + index + 1 ||
      !Number.isInteger(image.seed) ||
      image.seed < 0 ||
      image.seed > 2147483647 ||
      typeof image.basePrompt !== 'string' ||
      typeof image.prompt !== 'string' ||
      !image.selections ||
      typeof image.selections !== 'object' ||
      Array.isArray(image.selections) ||
      keys.length !== Object.keys(image.selections).length ||
      keys.some(
        (key) => !Object.prototype.hasOwnProperty.call(image.selections, key),
      )
    )
      invalid()
    const picks = new Map<string, VariantPick>()
    const verified = await verifyStoredRandomReferences(
      image.selections,
      async ({ key, kind, id }) => {
        if (kind === 'lora') invalid()
        const pick = pools(key)?.find(
          (p) => p.kind === kind && p.sourceId === id,
        )
        if (pick) picks.set(key, pick)
        return pick
      },
      invalid,
    )
    const variant = generateStructuredPromptVariants(
      input.prompt,
      1,
      (key) => (picks.has(key) ? [picks.get(key)!] : undefined),
      { seed: input.seed, allowSingleBrace: true, lenient: true },
    )[0]
    if (
      !variant ||
      variant.unresolvedKeys.length ||
      variant.promptUsed !== image.basePrompt
    )
      invalid()
    const prompt = composeArtPromptWithFacets(
      variant.promptUsed,
      currentFacets,
      plan.facetBudget,
    )
    const visibility = artReferenceVisibility(input, [
      ...verified,
      ...currentFacets,
    ])
    if (
      prompt !== image.prompt ||
      visibility.isPublic !== input.isPublic ||
      visibility.isMature !== input.isMature ||
      visibility.isPublic !== image.isPublic ||
      visibility.isMature !== image.isMature
    )
      invalid()
    images.push({
      ordinal: image.ordinal,
      seed: image.seed,
      prompt,
      references: [...picks].map(([key, pick]) => ({
        key,
        kind: pick.kind,
        id: pick.sourceId,
        label: pick.label ?? pick.value,
      })),
      ...visibility,
    })
  }
  return { chunkIndex, chunkCount: plan.chunks.length, images }
}
