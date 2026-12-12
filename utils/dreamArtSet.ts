import { MAX_RANDOM_BATCH } from './artRandomBatch'
import { dailyDreamKey } from './dailyDreamRequest'
import {
  artReferenceVisibility,
  composeArtPromptWithFacets,
  type ArtFacetPromptEntry,
} from './artFacetPrompt'
import {
  generateStructuredPromptVariants,
  seededRandom,
  type VariantPick,
  type StructuredVariantPoolProvider,
} from '../server/utils/promptVariants'

export const DREAM_ART_SET_MAX = 50
const ENGINES = ['krea2', 'flux2', 'flux', 'comfy'] as const
export type DreamArtSetEngine = (typeof ENGINES)[number]

export function normalizeDreamArtSet(value: unknown) {
  if (!value || typeof value !== 'object' || Array.isArray(value))
    throw new Error('Invalid art-set request.')
  const raw = value as Record<string, unknown>
  if (
    Object.keys(raw).some(
      (key) =>
        ![
          'requestKey',
          'version',
          'engine',
          'checkpointId',
          'prompt',
          'count',
          'seed',
          'facetIds',
          'isPublic',
          'isMature',
        ].includes(key),
    )
  )
    throw new Error('Unexpected art-set field.')
  const requestKey = dailyDreamKey(raw.requestKey)
  const engine = ENGINES.find((value) => value === raw.engine)
  const checkpointId = raw.checkpointId ?? null
  if (
    raw.version !== 1 ||
    !engine ||
    (engine === 'comfy'
      ? typeof checkpointId !== 'number' ||
        !Number.isInteger(checkpointId) ||
        checkpointId <= 0 ||
        checkpointId > 2147483647
      : checkpointId !== null)
  )
    throw new Error('Choose an explicit compatible art engine/checkpoint.')
  if (
    typeof raw.prompt !== 'string' ||
    !raw.prompt.trim() ||
    [...raw.prompt].length > 2000
  )
    throw new Error('A prompt of 1–2000 characters is required.')
  const count = raw.count
  const seed = raw.seed
  if (
    typeof count !== 'number' ||
    !Number.isInteger(count) ||
    count < 1 ||
    count > DREAM_ART_SET_MAX ||
    typeof seed !== 'number' ||
    !Number.isInteger(seed) ||
    seed < 0 ||
    seed > 2147483647
  )
    throw new Error('Choose 1–50 images and a valid seed.')
  const ids = raw.facetIds ?? []
  if (
    !Array.isArray(ids) ||
    ids.length > 50 ||
    ids.some(
      (id) =>
        typeof id !== 'number' ||
        !Number.isInteger(id) ||
        id < 1 ||
        id > 2147483647,
    )
  )
    throw new Error('Invalid Facet selection.')
  for (const flag of ['isPublic', 'isMature'])
    if (raw[flag] !== undefined && typeof raw[flag] !== 'boolean')
      throw new Error('Invalid visibility selection.')
  return {
    version: 1 as const,
    requestKey,
    engine,
    checkpointId: checkpointId as number | null,
    prompt: raw.prompt.replace(/\s+/g, ' ').trim(),
    count,
    seed,
    facetIds: [...new Set(ids as number[])].sort((a, b) => a - b),
    isPublic: raw.isPublic === true,
    isMature: raw.isMature === true,
  }
}

export type DreamArtSetInput = ReturnType<typeof normalizeDreamArtSet>
type Facet = ArtFacetPromptEntry & { isPublic?: boolean; isMature?: boolean }

export function buildDreamArtSetChunks(
  input: DreamArtSetInput,
  pools: StructuredVariantPoolProvider,
  facets: readonly Facet[],
  facetBudget: number,
) {
  // Deal across the entire set once, so a 50-image set doesn't repeat a
  // 25-image pool just because dispatch must be divided into chunks.
  const variants = generateStructuredPromptVariants(
    input.prompt,
    input.count,
    pools,
    { seed: input.seed, allowSingleBrace: true, lenient: true },
  )
  const random = seededRandom(input.seed ^ 0x51a78c)
  const seeds = new Set<number>()
  const images = variants.map((variant, index) => {
    if (variant.unresolvedKeys.length)
      throw new Error('A selected reference pool is unavailable.')
    const picks = Object.values(variant.picks)
    if (
      picks.some(
        (pick: VariantPick) =>
          !pick.kind ||
          typeof pick.sourceId !== 'number' ||
          !Number.isSafeInteger(pick.sourceId) ||
          pick.sourceId <= 0 ||
          typeof pick.isPublic !== 'boolean' ||
          typeof pick.isMature !== 'boolean',
      )
    )
      throw new Error('A selected reference is unavailable.')
    const visibility = artReferenceVisibility(input, [...picks, ...facets])
    if (
      (input.isPublic && !visibility.isPublic) ||
      (!input.isMature && visibility.isMature)
    )
      throw new Error(
        'A selected reference is outside the requested visibility.',
      )
    let seed: number
    do {
      seed = Math.floor(random() * 2147483648)
    } while (seeds.has(seed))
    seeds.add(seed)
    return {
      ordinal: index + 1,
      variantKey: 'random-' + ((index % MAX_RANDOM_BATCH) + 1),
      seed,
      basePrompt: variant.promptUsed,
      prompt: composeArtPromptWithFacets(
        variant.promptUsed,
        facets,
        facetBudget,
      ),
      selections: variant.picks,
      ...visibility,
    }
  })
  return Array.from(
    { length: Math.ceil(images.length / MAX_RANDOM_BATCH) },
    (_, index) => ({
      index,
      images: images.slice(
        index * MAX_RANDOM_BATCH,
        (index + 1) * MAX_RANDOM_BATCH,
      ),
    }),
  )
}
