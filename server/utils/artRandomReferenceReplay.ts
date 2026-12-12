import { createError } from 'h3'
import prisma from './prisma'
import { userIsAdmin } from './authUser'
import { viewerShowsMature } from './contentAccess'
import { resolveRandomCheckpointFamily } from './artRandomCheckpoint'
import {
  buildArtRandomPools,
  ART_RANDOM_POOL_SOURCES,
  type ArtRandomPoolSource,
} from './artRandomPools'
import {
  extractPlaceholderKeys,
  generateStructuredPromptVariants,
  type VariantPick,
} from './promptVariants'
import {
  compactArtBatchReferenceBudget,
  compactArtReferenceBudget,
  randomCheckpointBudgetFamily,
} from '~/utils/compactArtPrompt'
import {
  MAX_RANDOM_BATCH,
  randomVariantVisibility,
  storedArtRandomReferenceMatches,
} from '~/utils/artRandomBatch'
import type {
  ArtGeneratorEngine,
  CheckpointFamily,
} from '~/utils/artGeneratorPresets'
import {
  fixedArtObjectKey,
  isArtRandomObjectType,
} from '~/utils/artRandomOptions'
import { artReferenceVisibility } from '~/utils/artFacetPrompt'

const ENGINES = ['krea2', 'flux2', 'flux', 'comfy', 'sdxl-img2img']
const FAMILIES = [
  'sdxl',
  'sdxl-distilled',
  'pony',
  'illustrious',
  'sd15',
  'archive',
  'unknown',
]
const normalizePrompt = (value: string) => value.replace(/\s+/g, ' ').trim()
function invalid(): never {
  throw createError({
    statusCode: 400,
    message:
      'Randomized reference plan changed or is unavailable. Roll the batch again.',
  })
}
function record(value: unknown): Record<string, unknown> {
  if (!value || typeof value !== 'object' || Array.isArray(value)) invalid()
  return value as Record<string, unknown>
}

/** Rebuild from current catalog authority, not client-supplied clauses or
 * maturity flags. The seed/index are provenance of the caller's roll, not
 * an attestation that a particular random draw was used. */
export async function resolveArtRandomReferenceReplay(options: {
  raw: unknown
  engine: string
  checkpoint?: string | null
  userId: number
  isAdmin: boolean
  prompt: string
  facetIds: number[]
  facetBasePrompt: string
  isMature: boolean
  isPublic: boolean
}) {
  const replay = record(options.raw)
  if (
    typeof replay.template !== 'string' ||
    !replay.template.trim() ||
    replay.template.length > 12000 ||
    replay.engine !== options.engine ||
    typeof replay.checkpointFamily !== 'string' ||
    !FAMILIES.includes(replay.checkpointFamily) ||
    typeof replay.seed !== 'number' ||
    !Number.isSafeInteger(replay.seed) ||
    replay.seed < 0 ||
    typeof replay.variantKey !== 'string' ||
    !/^random-[1-9][0-9]?$/.test(replay.variantKey) ||
    Number(replay.variantKey.slice(7)) > MAX_RANDOM_BATCH ||
    typeof replay.showMature !== 'boolean' ||
    typeof replay.loraStrength !== 'number' ||
    !Number.isFinite(replay.loraStrength) ||
    replay.loraStrength <= 0 ||
    !Array.isArray(replay.sources) ||
    !replay.sources.length ||
    replay.sources.length > 3 ||
    replay.sources.some(
      (source) =>
        !ART_RANDOM_POOL_SOURCES.includes(source as ArtRandomPoolSource),
    )
  )
    invalid()
  const selections = record(replay.selections)
  const keys = extractPlaceholderKeys(replay.template, {
    allowSingleBrace: true,
  })
  if (Object.keys(selections).some((key) => !keys.includes(key))) invalid()
  const occurrences =
    replay.template.match(/\{\{?\s*[a-zA-Z0-9_:-]+\s*\}\}?/g)?.length ?? 0
  const engine = ENGINES.includes(options.engine)
    ? (options.engine as ArtGeneratorEngine)
    : null
  const user = await prisma.user.findUnique({
    where: { id: options.userId },
    select: {
      id: true,
      Role: true,
      isActive: true,
      showMature: true,
      UserRoles: { select: { role: true } },
    },
  })
  if (!user?.isActive) invalid()
  const checkpointFamily = await resolveRandomCheckpointFamily({
    engine: options.engine,
    checkpoint: options.checkpoint,
    user,
    isAdmin: options.isAdmin,
  })
  if (replay.checkpointFamily !== checkpointFamily) invalid()
  const { referenceMaxChars, facetBudget } = compactArtBatchReferenceBudget(
    compactArtReferenceBudget(
      engine,
      randomCheckpointBudgetFamily(options.engine, checkpointFamily),
    ),
    occurrences,
    options.facetIds.length,
  )
  if (occurrences && referenceMaxChars < 8) invalid()
  const showMature = viewerShowsMature(user, replay.showMature)
  if (options.isMature && !viewerShowsMature(user)) invalid()
  const pools = await buildArtRandomPools(keys, {
    engine,
    checkpointFamily,
    referenceMaxChars,
    sources: replay.sources as ArtRandomPoolSource[],
    loraStrength: replay.loraStrength,
    user,
    isAdmin: options.isAdmin,
    showMature,
  })
  const picks = new Map<string, VariantPick>()
  for (const key of keys) {
    const pool = pools.getPool(key) ?? []
    if (!Object.prototype.hasOwnProperty.call(selections, key)) {
      if (pool.length) invalid()
      continue
    }
    const selection = record(selections[key])
    if (
      typeof selection.kind !== 'string' ||
      typeof selection.sourceId !== 'number' ||
      !Number.isSafeInteger(selection.sourceId) ||
      selection.sourceId <= 0
    )
      invalid()
    const chosen = pool.find(
      (pick) =>
        pick.kind === selection.kind && pick.sourceId === selection.sourceId,
    )
    if (!chosen) invalid()
    picks.set(key, chosen)
  }
  const variant = generateStructuredPromptVariants(
    replay.template,
    1,
    (key) => {
      const pick = picks.get(key)
      return pick ? [pick] : undefined
    },
    { allowSingleBrace: true, lenient: true, seed: replay.seed },
  )[0]!
  const prompt = normalizePrompt(variant.promptUsed)
  if (
    prompt !== normalizePrompt(options.prompt) ||
    (options.facetBasePrompt &&
      prompt !== normalizePrompt(options.facetBasePrompt))
  )
    invalid()
  const visibility = randomVariantVisibility(
    { selections: variant.picks },
    options,
  )
  return {
    ...visibility,
    facetBudget,
    loraIds: variant.loraPicks.map((pick) => pick.resourceId),
    provenance: {
      version: 1,
      template: replay.template,
      seed: replay.seed,
      variantKey: replay.variantKey,
      checkpointFamily,
      engine: options.engine,
      selections: variant.picks,
      unresolvedKeys: variant.unresolvedKeys,
      referenceMaxChars,
      facetBudget,
      verifiedAt: new Date().toISOString(),
    },
  }
}

/** Revalidate server-stored provenance before any relay claim, including a
 * retry after a stale claim or a manual requeue. Never use relay privileges
 * to resolve a reference belonging to the original job owner. */
export async function revalidateArtRandomJobReferences(
  payload: Record<string, unknown>,
  userId: number | null,
): Promise<void> {
  if (payload.randomReferenceProvenance == null) return
  const replay = record(payload.randomReferenceProvenance)
  const selections = Object.entries(record(replay.selections))
  if (
    replay.version !== 1 ||
    typeof replay.engine !== 'string' ||
    typeof replay.checkpointFamily !== 'string' ||
    !FAMILIES.includes(replay.checkpointFamily) ||
    typeof replay.referenceMaxChars !== 'number' ||
    !Number.isInteger(replay.referenceMaxChars) ||
    replay.referenceMaxChars < 0 ||
    replay.referenceMaxChars > 480 ||
    selections.length > 48
  )
    invalid()
  if (!selections.length) return
  if (userId == null) invalid()

  const owner = await prisma.user.findUnique({
    where: { id: userId },
    select: {
      id: true,
      Role: true,
      isActive: true,
      showMature: true,
      UserRoles: { select: { role: true } },
    },
  })
  if (!owner?.isActive) invalid()
  const engine = ENGINES.includes(replay.engine)
    ? (replay.engine as ArtGeneratorEngine)
    : null
  const options = {
    engine,
    checkpointFamily: replay.checkpointFamily as CheckpointFamily,
    referenceMaxChars: replay.referenceMaxChars,
    user: owner,
    isAdmin: userIsAdmin(owner),
    showMature: viewerShowsMature(owner),
  }
  const verified: VariantPick[] = []
  for (const [key, raw] of selections) {
    const stored = record(raw)
    const kind = stored.kind
    const id = stored.sourceId
    if (
      typeof kind !== 'string' ||
      typeof id !== 'number' ||
      !Number.isSafeInteger(id) ||
      id <= 0 ||
      id > 2147483647
    )
      invalid()
    const object = isArtRandomObjectType(kind)
    if (!object && kind !== 'facet' && kind !== 'lora') invalid()
    const source: ArtRandomPoolSource = object
      ? 'object'
      : (kind as 'facet' | 'lora')
    const poolKey = isArtRandomObjectType(kind)
      ? fixedArtObjectKey(kind, id)
      : key
    const pools = await buildArtRandomPools([poolKey], {
      ...options,
      sources: [source],
    })
    const current = pools
      .getPool(poolKey)
      ?.find((pick) => pick.kind === kind && pick.sourceId === id)
    if (!current || !storedArtRandomReferenceMatches(stored, current)) invalid()
    verified.push(current)
  }
  const save = record(payload.save)
  payload.save = { ...save, ...artReferenceVisibility(save, verified) }
}
