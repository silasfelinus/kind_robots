import { createError } from 'h3'
import prisma from './prisma'
import { userHasRole, userIsAdmin } from './authUser'
import { viewerShowsMature } from './contentAccess'
import { resolveDailyDreamWorkerContext } from './dailyDreamWorkerContext'
import { artRequestKeyFingerprint } from './artRequestKey'
import { dailyDreamCreationArtKey } from './dailyDreamCreationPlan'
import {
  buildDailyDreamCreationArt,
  creationArtContextDigest,
  creationArtWorkflowMatches,
  DREAM_CREATION_PROJECT,
  isDreamCreationArtKey,
} from './dailyDreamCreationArtPayload'

type CreationTransaction = Parameters<
  Parameters<typeof prisma.$transaction>[0]
>[0]

/** Called inside the catalog writer's transaction. Free Family/Admin scope
 * is rechecked against the actual owner, never the machine credential. */
export async function enqueueDailyDreamCreationArt(
  tx: CreationTransaction,
  input: Parameters<typeof buildDailyDreamCreationArt>[0],
): Promise<number> {
  const owner = await tx.user.findUnique({
    where: { id: input.scope.userId },
    select: {
      id: true,
      isActive: true,
      Role: true,
      showMature: true,
      UserRoles: { select: { role: true } },
    },
  })
  if (
    !owner?.isActive ||
    (!userIsAdmin(owner) && !userHasRole(owner, 'FAMILY')) ||
    (input.scope.isMature && !viewerShowsMature(owner))
  )
    throw createError({
      statusCode: 403,
      message: 'Creation owner is unavailable.',
    })
  const data = buildDailyDreamCreationArt(input)
  const job = await tx.artJob.create({ data, select: { id: true } })
  return job.id
}

function invalid(): never {
  throw createError({
    statusCode: 400,
    message:
      'Dream Studio creation reference or receipt is no longer available.',
  })
}

function record(value: unknown): Record<string, unknown> {
  return value && typeof value === 'object' && !Array.isArray(value)
    ? (value as Record<string, unknown>)
    : {}
}

/** Re-resolve the original owner's pinned references and Facets immediately
 * before claim, not under the relay's elevated credentials. A changed
 * context fails rather than rerolling or broadening the save policy.
 * The image is intentionally not auto-attached by the ordinary entity-art
 * completion hook: the Studio delivery reconciler will check the receipt
 * and current target scope before linking. */
export async function revalidateDailyDreamCreationArt(
  payload: Record<string, unknown>,
  jobId: number,
  userId: number,
) {
  if (
    !isDreamCreationArtKey(payload.requestKey) &&
    payload.dreamStudioCreation == null
  )
    return
  const tag = record(payload.dreamStudioCreation)
  const requestId = tag.requestId
  const outputId = tag.outputId
  if (
    tag.version !== 1 ||
    typeof requestId !== 'number' ||
    !Number.isInteger(requestId) ||
    requestId < 1 ||
    requestId > 2147483647 ||
    typeof outputId !== 'number' ||
    !Number.isInteger(outputId) ||
    outputId < 1 ||
    outputId > 2147483647 ||
    typeof tag.contextDigest !== 'string' ||
    !/^[a-f0-9]{64}$/.test(tag.contextDigest) ||
    payload.requestKey !== dailyDreamCreationArtKey(requestId, outputId) ||
    payload.entityArt != null
  )
    invalid()
  const job = await prisma.artJob.findFirst({
    where: {
      id: jobId,
      userId,
      projectSlug: DREAM_CREATION_PROJECT,
      attemptFingerprint: artRequestKeyFingerprint(
        payload.requestKey as string,
      ),
    },
    select: { id: true },
  })
  if (!job) invalid()
  const request = await prisma.dailyDreamRequest.findFirst({
    where: { id: requestId, userId, status: 'RENDERING' },
    include: { Outputs: { where: { id: outputId } } },
  })
  const output = request?.Outputs[0]
  if (
    !request ||
    !output ||
    output.status !== 'RENDERING' ||
    output.outputKey !== tag.outputKey ||
    output.entityId !== tag.entityId ||
    output.entityType !== tag.entityType
  )
    invalid()
  const { context } = await resolveDailyDreamWorkerContext(request)
  const spec = context.outputs.find((entry) => entry.key === output.outputKey)
  const scope = {
    userId,
    isPublic: request.isPublic,
    isMature: request.isMature,
  }
  const save = record(payload.save)
  if (
    !spec ||
    creationArtContextDigest(scope, spec) !== tag.contextDigest ||
    !creationArtWorkflowMatches(payload, spec.imageModel) ||
    save.isPublic !== scope.isPublic ||
    save.isMature !== scope.isMature ||
    !Array.isArray(save.artCollectionIds) ||
    save.artCollectionIds.length
  )
    invalid()
}
