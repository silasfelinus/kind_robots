import { createError } from 'h3'
import prisma from './prisma'
import type { Prisma } from '~/prisma/generated/prisma/client'
import type { DailyDreamMemberAuth } from './dailyDreamRequests'
import { viewerShowsMature } from './contentAccess'
import {
  resolveDreamArtSetCheckpoint,
  type resolveDreamArtSetPlan,
} from './dreamArtSetPlan'
import type { resolveArtRandomReferenceReplay } from './artRandomReferenceReplay'
import type { ArtFacetSnapshot } from './artFacetSelection'
import {
  verifyStoredFixedFacets,
  verifyStoredRandomReferences,
} from '~/utils/artReferenceClaim'
import {
  composeArtPromptWithFacets,
  artReferenceVisibility,
} from '~/utils/artFacetPrompt'
import { normalizeDreamArtSet } from '~/utils/dreamArtSet'
import {
  dreamArtSetRequestKey,
  dreamArtSetReceiptDecision,
  parseDreamArtSetDispatch,
} from '~/utils/dreamArtSetReceipt'
import { artRequestKeyFingerprint } from './artRequestKey'

type Plan = Awaited<ReturnType<typeof resolveDreamArtSetPlan>>
type Replay = Awaited<ReturnType<typeof resolveArtRandomReferenceReplay>>

function invalid(): never {
  throw createError({
    statusCode: 400,
    message: 'Saved Art Set or reference changed. Rebuild the plan.',
  })
}

export async function loadOwnedDreamArtSet(
  id: number,
  auth: DailyDreamMemberAuth,
) {
  const row = await prisma.dailyDreamArtSet.findFirst({
    where: {
      id,
      userId: auth.user.id,
      ...(viewerShowsMature(auth.user) ? {} : { isMature: false }),
    },
  })
  if (!row)
    throw createError({ statusCode: 404, message: 'Art Set unavailable.' })
  let input
  try {
    input = normalizeDreamArtSet(row.input)
  } catch {
    invalid()
  }
  if (input.isPublic !== row.isPublic || input.isMature !== row.isMature)
    invalid()
  return { row, input }
}

export async function prepareDreamArtSetDispatch(
  raw: unknown,
  auth: DailyDreamMemberAuth,
) {
  let request
  try {
    request = parseDreamArtSetDispatch(raw)
  } catch {
    invalid()
  }
  const { row, input } = await loadOwnedDreamArtSet(request.setId, auth)
  if (request.ordinal > input.count) invalid()
  // Only server-written snapshots are read. A caller cannot supply an engine,
  // prompt, Facet, reference, priority or replacement seed at dispatch.
  const plan = row.plan as unknown as Plan
  if (
    !plan ||
    plan.version !== 1 ||
    !Array.isArray(plan.chunks) ||
    !Array.isArray(plan.facets)
  )
    invalid()
  const chunk = plan.chunks[Math.floor((request.ordinal - 1) / 25)]
  const image = chunk?.images?.[(request.ordinal - 1) % 25]
  if (
    !image ||
    image.ordinal !== request.ordinal ||
    typeof image.basePrompt !== 'string' ||
    typeof image.prompt !== 'string' ||
    !Number.isInteger(image.seed) ||
    image.seed < 0 ||
    !image.selections ||
    typeof image.selections !== 'object' ||
    Array.isArray(image.selections) ||
    typeof image.isPublic !== 'boolean' ||
    typeof image.isMature !== 'boolean' ||
    image.isPublic !== input.isPublic ||
    image.isMature !== input.isMature
  )
    invalid()
  const { checkpoint, family } = await resolveDreamArtSetCheckpoint(input, auth)
  if (checkpoint !== plan.checkpoint || family !== plan.checkpointFamily)
    invalid()
  const selections = Object.fromEntries(
    Object.entries(image.selections).map(([key, pick]) => {
      if (
        !pick ||
        typeof pick.kind !== 'string' ||
        typeof pick.sourceId !== 'number'
      )
        invalid()
      return [key, { kind: pick.kind, sourceId: pick.sourceId }]
    }),
  )
  const requestKey = dreamArtSetRequestKey(row.id, image.ordinal)
  return {
    ...request,
    userId: row.userId,
    plan,
    image,
    body: {
      engine: input.engine,
      promptString: image.basePrompt,
      basePromptString: image.basePrompt,
      facetIds: input.facetIds,
      checkpoint,
      checkpointResourceId: input.checkpointId,
      seed: image.seed,
      isPublic: image.isPublic,
      isMature: image.isMature,
      projectSlug: 'daily-dream-studio',
      requestKey,
      randomReferenceReplay: {
        template: input.prompt,
        engine: input.engine,
        checkpointFamily: family,
        sources: ['object', 'facet'],
        seed: input.seed,
        variantKey: image.variantKey,
        selections,
        showMature: input.isMature,
        loraStrength: 1,
      },
    },
  }
}
export type DreamArtSetDispatch = Awaited<
  ReturnType<typeof prepareDreamArtSetDispatch>
>

/** The existing enqueue resolver has just consulted current owner ACL. Compare
 * its exact picks and fixed Facets with the saved snapshot; never reroll or
 * accept a changed clause/visibility merely because the ID is still visible. */
export async function assertDreamArtSetReplay(
  dispatch: DreamArtSetDispatch,
  replay: Replay | null,
  facets: readonly ArtFacetSnapshot[],
) {
  if (
    !replay ||
    replay.facetBudget !== dispatch.plan.facetBudget ||
    replay.provenance.referenceMaxChars !== dispatch.plan.referenceMaxChars
  )
    invalid()
  const selections = dispatch.image.selections as Record<
    string,
    Record<string, unknown>
  >
  const current = replay.provenance.selections
  if (Object.keys(selections).length !== Object.keys(current).length) invalid()
  const verified = await verifyStoredRandomReferences(
    selections,
    async ({ key }) => current[key],
    invalid,
  )
  if (dispatch.plan.facets.length !== facets.length) invalid()
  verifyStoredFixedFacets(dispatch.plan.facets, facets, invalid)
  const visibility = artReferenceVisibility(dispatch.body, [
    ...verified,
    ...facets,
  ])
  if (
    visibility.isPublic !== dispatch.image.isPublic ||
    visibility.isMature !== dispatch.image.isMature ||
    composeArtPromptWithFacets(
      dispatch.image.basePrompt,
      facets,
      replay.facetBudget,
    ) !== dispatch.image.prompt
  )
    invalid()
}

/** Lock the immutable parent row until the ArtJob transaction commits. A
 * concurrent browser, lost HTTP response, or repeated failed-job retry cannot
 * create duplicate jobs for one ordinal. No second render queue/table. */
export async function createDreamArtSetJob(
  dispatch: DreamArtSetDispatch,
  data: Prisma.ArtJobUncheckedCreateInput,
) {
  const fingerprint = artRequestKeyFingerprint(dispatch.body.requestKey)
  return prisma.$transaction(
    async (tx) => {
      const locked = await tx.$queryRaw<Array<{ id: number }>>`
      SELECT id FROM DailyDreamArtSet
      WHERE id = ${dispatch.setId} AND userId = ${dispatch.userId}
      FOR UPDATE
    `
      if (locked.length !== 1) invalid()
      const latest = await tx.artJob.findFirst({
        where: { userId: dispatch.userId, attemptFingerprint: fingerprint },
        orderBy: { id: 'desc' },
      })
      const decision = dreamArtSetReceiptDecision(latest, dispatch.retryJobId)
      if (decision === 'conflict')
        throw createError({
          statusCode: 409,
          message: 'Retry receipt no longer exists.',
        })
      if (decision === 'reuse' && latest)
        return { job: latest, deduplicated: true }
      const job = await tx.artJob.create({
        data: {
          ...data,
          userId: dispatch.userId,
          attemptFingerprint: fingerprint,
        },
      })
      return { job, deduplicated: false }
    },
    { timeout: 10000 },
  )
}

export async function dreamArtSetReceipts(
  setId: number,
  auth: DailyDreamMemberAuth,
) {
  const { input } = await loadOwnedDreamArtSet(setId, auth)
  const keys = Array.from({ length: input.count }, (_, i) =>
    artRequestKeyFingerprint(dreamArtSetRequestKey(setId, i + 1)),
  )
  const where = { userId: auth.user.id, attemptFingerprint: { in: keys } }
  const latest = await prisma.artJob.groupBy({
    by: ['attemptFingerprint'],
    where,
    _max: { id: true },
  })
  const ids = latest.flatMap((row) =>
    row._max.id === null ? [] : [row._max.id],
  )
  const jobs = await prisma.artJob.findMany({
    where: { ...where, id: { in: ids } },
    select: { id: true, status: true, attemptFingerprint: true },
  })
  const byKey = new Map(jobs.map((job) => [job.attemptFingerprint, job]))
  // Receipt-only: no prompt, workflow, private catalog clause or media URL.
  return {
    id: setId,
    count: input.count,
    images: keys.map((key, index) => {
      const job = byKey.get(key)
      return {
        ordinal: index + 1,
        jobId: job?.id ?? null,
        status: job?.status ?? 'NOT_QUEUED',
      }
    }),
  }
}
