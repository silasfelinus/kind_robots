import { createError } from 'h3'
import prisma from './prisma'
import { resolveDailyDreamWorkerContext } from './dailyDreamWorkerContext'
import {
  dailyDreamDraftWhere,
  type DailyDreamMemberAuth,
} from './dailyDreamRequests'
import { artRequestKeyFingerprint } from './artRequestKey'
import { dailyDreamCreationArtKey } from './dailyDreamCreationPlan'
import {
  creationArtContextDigest,
  creationArtWorkflowMatches,
  isDreamCreationArtKey,
} from './dailyDreamCreationArtPayload'
import { getEntityArtRecord, applyEntityArtImage } from './entityArt'
import { parseArtJobPayload } from './artJobPayload'
import {
  studioDeliveryEntityType,
  studioDeliveryScopeMatches,
  studioDeliveryReceiptMatches,
  studioDeliveryStatus,
} from '~/utils/dailyDreamDelivery'

const unavailable = 'Artwork or its destination is no longer eligible.'
const failed =
  'Artwork failed to render. Retry the existing artwork, not the resource.'
function changed(): never {
  throw createError({
    statusCode: 409,
    message: 'Creation changed; reload the request.',
  })
}

type Scope = { userId: number; isMature?: boolean }

/** Serialized on the existing request, with no second delivery ledger. The
 * exact completed job can only attach to its own still-unmodified resource. */
export async function reconcileDailyDreamDelivery(id: number, scope: Scope) {
  const parent = await prisma.dailyDreamRequest.findFirst({
    where: { id, ...scope },
    include: { Outputs: { orderBy: { id: 'asc' } } },
  })
  if (!parent)
    throw createError({ statusCode: 404, message: 'Request not found.' })
  if (parent.status !== 'RENDERING')
    return { requestId: id, status: parent.status, changed: false }
  let resolved: Awaited<
    ReturnType<typeof resolveDailyDreamWorkerContext>
  > | null = null
  try {
    resolved = await resolveDailyDreamWorkerContext(parent)
  } catch (error) {
    const code = (error as { statusCode?: number })?.statusCode
    if (code !== 400 && code !== 403 && code !== 404) throw error
  }
  const ownerScope = {
    userId: parent.userId,
    isPublic: parent.isPublic,
    isMature: parent.isMature,
  }

  return prisma.$transaction(
    async (tx) => {
      const locked = await tx.$queryRaw<Array<{ id: number }>>`
      SELECT id FROM DailyDreamRequest WHERE id = ${id}
      AND userId = ${parent.userId} FOR UPDATE
    `
      if (locked.length !== 1) changed()
      const current = await tx.dailyDreamRequest.findFirst({
        where: {
          id,
          ...ownerScope,
          revision: parent.revision,
          status: 'RENDERING',
        },
        include: { Outputs: { orderBy: { id: 'asc' } } },
      })
      if (!current) return { requestId: id, status: 'CHANGED', changed: false }
      let count = 0
      for (const output of current.Outputs) {
        if (output.status !== 'RENDERING') continue
        const fingerprint = artRequestKeyFingerprint(
          dailyDreamCreationArtKey(id, output.id),
        )
        const job = await tx.artJob.findFirst({
          where: {
            userId: current.userId,
            projectSlug: 'daily-dream-studio',
            attemptFingerprint: fingerprint,
          },
          orderBy: { id: 'desc' },
          select: {
            id: true,
            userId: true,
            projectSlug: true,
            status: true,
            artImageId: true,
            attemptFingerprint: true,
            payload: true,
          },
        })
        if (job && ['PENDING', 'RUNNING'].includes(job.status)) continue
        const spec = resolved?.context.outputs.find(
          (spec) => spec.key === output.outputKey,
        )
        let error: string | null = unavailable
        if (
          job &&
          spec &&
          studioDeliveryReceiptMatches(
            job,
            current,
            output,
            fingerprint,
            creationArtContextDigest(ownerScope, spec),
          ) &&
          creationArtWorkflowMatches(
            parseArtJobPayload(job.payload),
            spec.imageModel,
          )
        ) {
          if (job.status === 'FAILED' || job.status === 'CANCELLED')
            error = failed
          if (
            job.status === 'DONE' &&
            job.artImageId &&
            output.entityId &&
            studioDeliveryEntityType(output.entityType)
          ) {
            const image = await tx.artImage.findUnique({
              where: { id: job.artImageId },
              select: {
                id: true,
                userId: true,
                isPublic: true,
                isMature: true,
                isActive: true,
                fileType: true,
                imagePath: true,
              },
            })
            const entity = await getEntityArtRecord(
              tx,
              output.entityType,
              output.entityId,
            )
            const expectedSlug = 'dream-studio-' + id + '-' + output.id
            if (
              image &&
              entity &&
              studioDeliveryScopeMatches(ownerScope, image) &&
              studioDeliveryScopeMatches(ownerScope, entity) &&
              ['png', 'jpeg', 'jpg', 'webp'].includes(
                image.fileType.toLowerCase(),
              ) &&
              entity.slug === expectedSlug &&
              (!entity.artImageId || entity.artImageId === image.id) &&
              (!entity.imagePath || entity.artImageId === image.id)
            ) {
              if (entity.artImageId !== image.id) {
                await applyEntityArtImage(tx, {
                  entityType: output.entityType,
                  entityId: output.entityId,
                  field: 'imagePath',
                  artImageId: image.id,
                  preserveOriginal: true,
                })
              }
              error = null
            }
          }
        }
        const update = await tx.dailyDreamOutput.updateMany({
          where: {
            id: output.id,
            requestId: id,
            status: 'RENDERING',
            revision: output.revision,
          },
          data: {
            status: error ? 'FAILED' : 'DELIVERED',
            lastError: error,
            revision: { increment: 1 },
          },
        })
        if (update.count !== 1) changed()
        count++
      }
      if (!count)
        return { requestId: id, status: current.status, changed: false }
      const siblings = await tx.dailyDreamOutput.findMany({
        where: { requestId: id },
        select: { status: true },
      })
      const status = studioDeliveryStatus(siblings.map((row) => row.status))
      await tx.dailyDreamRequest.update({
        where: { id },
        data: {
          status,
          revision: { increment: 1 },
          lastError:
            status === 'FAILED' ? 'One or more artworks need attention.' : null,
        },
      })
      return { requestId: id, status, changed: true }
    },
    { isolationLevel: 'Serializable', timeout: 15000 },
  )
}

export async function reconcileDailyDreamDeliveryForMember(
  id: number,
  auth: DailyDreamMemberAuth,
) {
  return reconcileDailyDreamDelivery(id, dailyDreamDraftWhere(auth))
}

/** Retry only the failed artwork receipt; do not recreate the resource or
 * alter a successful sibling. Old completed-but-revoked images are not
 * regenerated or attached by this action. */
export async function retryDailyDreamDelivery(
  id: number,
  revision: number,
  auth: DailyDreamMemberAuth,
) {
  const parent = await prisma.dailyDreamRequest.findFirst({
    where: { id, ...dailyDreamDraftWhere(auth), status: 'FAILED', revision },
    include: { Outputs: true },
  })
  if (!parent) changed()
  const resolved = await resolveDailyDreamWorkerContext(parent)
  const scope = {
    userId: parent.userId,
    isPublic: parent.isPublic,
    isMature: parent.isMature,
  }
  return prisma.$transaction(
    async (tx) => {
      const won = await tx.dailyDreamRequest.updateMany({
        where: { id, ...scope, status: 'FAILED', revision },
        data: { revision: { increment: 1 } },
      })
      if (won.count !== 1) changed()
      const outputs = await tx.dailyDreamOutput.findMany({
        where: { requestId: id, status: 'FAILED' },
      })
      if (!outputs.length) changed()
      for (const output of outputs) {
        const spec = resolved.context.outputs.find(
          (spec) => spec.key === output.outputKey,
        )
        const fingerprint = artRequestKeyFingerprint(
          dailyDreamCreationArtKey(id, output.id),
        )
        const job = await tx.artJob.findFirst({
          where: {
            userId: scope.userId,
            projectSlug: 'daily-dream-studio',
            attemptFingerprint: fingerprint,
          },
          orderBy: { id: 'desc' },
        })
        if (
          !spec ||
          !job ||
          !['FAILED', 'CANCELLED'].includes(job.status) ||
          !studioDeliveryReceiptMatches(
            job,
            parent,
            output,
            fingerprint,
            creationArtContextDigest(scope, spec),
          ) ||
          !creationArtWorkflowMatches(
            parseArtJobPayload(job.payload),
            spec.imageModel,
          ) ||
          !studioDeliveryEntityType(output.entityType) ||
          !output.entityId
        )
          changed()
        const target = await getEntityArtRecord(
          tx,
          output.entityType,
          output.entityId,
        )
        if (
          !target ||
          !studioDeliveryScopeMatches(scope, target) ||
          target.slug !== 'dream-studio-' + id + '-' + output.id ||
          target.artImageId ||
          target.imagePath
        )
          changed()
        const payload = parseArtJobPayload(job.payload)
        delete payload.processingStartedAt
        const reset = await tx.artJob.updateMany({
          where: { id: job.id, status: job.status, userId: scope.userId },
          data: {
            status: 'PENDING',
            attempts: 0,
            error: null,
            claimedAt: null,
            claimedBy: null,
            artImageId: null,
            payload: JSON.stringify(payload),
          },
        })
        if (reset.count !== 1) changed()
        const updated = await tx.dailyDreamOutput.updateMany({
          where: {
            id: output.id,
            requestId: id,
            status: 'FAILED',
            revision: output.revision,
          },
          data: {
            status: 'RENDERING',
            lastError: null,
            revision: { increment: 1 },
          },
        })
        if (updated.count !== 1) changed()
      }
      await tx.dailyDreamRequest.update({
        where: { id },
        data: { status: 'RENDERING', lastError: null, attempts: 0 },
      })
      return { requestId: id, status: 'RENDERING' }
    },
    { isolationLevel: 'Serializable', timeout: 15000 },
  )
}

/** Best-effort post-commit callback. A lost callback is recoverable through
 * the owner reconciliation endpoint; never fail a durable art completion. */
export async function notifyDailyDreamDelivery(job: {
  userId: number
  payload: string
  status: string
}) {
  const payload = parseArtJobPayload(job.payload)
  if (
    !isDreamCreationArtKey(payload.requestKey) ||
    !['DONE', 'FAILED', 'CANCELLED'].includes(job.status)
  )
    return
  const tag = payload.dreamStudioCreation as { requestId?: unknown } | undefined
  const id = tag?.requestId
  if (
    typeof id !== 'number' ||
    !Number.isSafeInteger(id) ||
    id <= 0 ||
    id > 2147483647
  )
    return
  try {
    await reconcileDailyDreamDelivery(id, { userId: job.userId })
  } catch {
    console.warn('[dream-studio] delivery reconciliation deferred')
  }
}
