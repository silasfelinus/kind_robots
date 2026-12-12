import { createError } from 'h3'
import type { DailyDreamMemberAuth } from './dailyDreamRequests'
import { loadOwnedDreamArtSet } from './dreamArtSetDispatch'
import {
  resolveDreamArtSetCheckpoint,
  type resolveDreamArtSetPlan,
} from './dreamArtSetPlan'
import { resolveArtFacetSelection } from './artFacetSelection'
import { buildArtRandomPools } from './artRandomPools'
import { extractPlaceholderKeys } from './promptVariants'
import {
  compactArtBatchReferenceBudget,
  compactArtReferenceBudget,
} from '~/utils/compactArtPrompt'
import { previewDreamArtSetChunk } from '~/utils/dreamArtSetPreview'

function unavailable(): never {
  throw createError({
    statusCode: 409,
    message: 'Saved Art Set or reference is unavailable. Rebuild the plan.',
  })
}

export async function readDreamArtSetPreview(
  id: number,
  chunkIndex: number,
  auth: DailyDreamMemberAuth,
) {
  const { row, input } = await loadOwnedDreamArtSet(id, auth)
  const plan = row.plan as unknown as Awaited<
    ReturnType<typeof resolveDreamArtSetPlan>
  >
  if (!plan || plan.version !== 1) unavailable()
  const { checkpoint, family } = await resolveDreamArtSetCheckpoint(input, auth)
  if (checkpoint !== plan.checkpoint || family !== plan.checkpointFamily)
    unavailable()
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
  if (
    plan.referenceMaxChars !== referenceMaxChars ||
    plan.facetBudget !== facetBudget ||
    (occurrences && referenceMaxChars < 8)
  )
    unavailable()
  const facets = await resolveArtFacetSelection({
    facetIds: input.facetIds,
    userId: auth.user.id,
    includeMature: input.isMature,
  })
  const pools = await buildArtRandomPools(keys, {
    engine: input.engine,
    checkpointFamily: family,
    sources: ['object', 'facet'],
    referenceMaxChars,
    user: auth.user,
    isAdmin: auth.isAdmin,
    showMature: input.isMature,
  })
  const preview = await previewDreamArtSetChunk(
    input,
    plan,
    chunkIndex,
    pools.getPool,
    facets,
    unavailable,
  )
  return {
    id,
    count: input.count,
    engine: input.engine,
    checkpointId: input.checkpointId,
    checkpointFamily: family,
    isPublic: input.isPublic,
    isMature: input.isMature,
    ...preview,
  }
}
