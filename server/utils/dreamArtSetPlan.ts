import { createError } from 'h3'
import prisma from './prisma'
import type { DailyDreamMemberAuth } from './dailyDreamRequests'
import { viewerShowsMature, visibilityWhere } from './contentAccess'
import { resolveRandomCheckpointFamily } from './artRandomCheckpoint'
import { buildArtRandomPools } from './artRandomPools'
import { resolveArtFacetSelection } from './artFacetSelection'
import { extractPlaceholderKeys } from './promptVariants'
import {
  compactArtBatchReferenceBudget,
  compactArtReferenceBudget,
} from '~/utils/compactArtPrompt'
import {
  buildDreamArtSetChunks,
  type DreamArtSetInput,
} from '~/utils/dreamArtSet'

function unavailable(): never {
  throw createError({
    statusCode: 400,
    message: 'An art-set reference or checkpoint is unavailable.',
  })
}

export async function resolveDreamArtSetCheckpoint(
  input: DreamArtSetInput,
  auth: DailyDreamMemberAuth,
) {
  if (input.isMature && !viewerShowsMature(auth.user)) unavailable()
  let checkpoint: string | null = null
  if (input.checkpointId !== null) {
    const visibility = await visibilityWhere(
      auth.user,
      {
        isPublic: true,
        isMature: true,
        grantSubject: 'RESOURCE',
      },
      auth.isAdmin,
      input.isMature,
    )
    const resource = await prisma.resource.findFirst({
      where: {
        AND: [
          visibility,
          {
            id: input.checkpointId,
            isActive: true,
            resourceType: 'CHECKPOINT',
            localPath: { not: null },
            ...(input.isPublic ? { isPublic: true } : {}),
            ...(input.isMature ? {} : { isMature: false }),
          },
        ],
      },
      select: { localPath: true },
    })
    if (!resource?.localPath?.trim()) unavailable()
    checkpoint = resource.localPath
  }
  const family = await resolveRandomCheckpointFamily({
    engine: input.engine,
    checkpoint,
    user: auth.user,
    isAdmin: auth.isAdmin,
  })
  if (
    input.engine === 'comfy' &&
    !['sdxl', 'sdxl-distilled', 'pony', 'illustrious', 'sd15'].includes(family)
  )
    unavailable()
  return { checkpoint, family }
}

export async function resolveDreamArtSetPlan(
  input: DreamArtSetInput,
  auth: DailyDreamMemberAuth,
) {
  const { checkpoint, family } = await resolveDreamArtSetCheckpoint(input, auth)
  const keys = extractPlaceholderKeys(input.prompt, { allowSingleBrace: true })
  const occurrences =
    input.prompt.match(/\{\{?\s*[a-zA-Z0-9_:-]+\s*\}\}?/g)?.length ?? 0
  if (
    occurrences > 12 ||
    keys.some((key) => !key.startsWith('object:') && !key.startsWith('facet:'))
  )
    unavailable()
  const { referenceMaxChars, facetBudget } = compactArtBatchReferenceBudget(
    compactArtReferenceBudget(input.engine, family),
    occurrences,
    input.facetIds.length,
  )
  if (occurrences && referenceMaxChars < 8) unavailable()
  const facets = await resolveArtFacetSelection({
    facetIds: input.facetIds,
    userId: auth.user.id,
    includeMature: input.isMature,
  })
  if (
    facets.some(
      (facet) =>
        (input.isPublic && facet.isPublic !== true) ||
        (!input.isMature && facet.isMature !== false),
    )
  )
    unavailable()
  const pools = await buildArtRandomPools(keys, {
    engine: input.engine,
    checkpointFamily: family,
    sources: ['object', 'facet'],
    referenceMaxChars,
    user: auth.user,
    isAdmin: auth.isAdmin,
    showMature: input.isMature,
  })
  const scopedPool = (key: string) =>
    pools
      .getPool(key)
      ?.filter(
        (pick) =>
          (!input.isPublic || pick.isPublic === true) &&
          (input.isMature || pick.isMature === false),
      )
  let chunks
  try {
    chunks = buildDreamArtSetChunks(input, scopedPool, facets, facetBudget)
  } catch {
    unavailable()
  }
  return {
    version: 1,
    checkpoint,
    checkpointFamily: family,
    referenceMaxChars,
    facetBudget,
    chunks,
    // Store only compact Facet identity, not full art prompts or image paths.
    facets: facets.map(
      ({
        id,
        title,
        taxonomy,
        canonicalValue,
        compactArtPrompt,
        isPublic,
        isMature,
      }) => ({
        id,
        title,
        taxonomy,
        canonicalValue,
        compactArtPrompt,
        isPublic,
        isMature,
      }),
    ),
  }
}
