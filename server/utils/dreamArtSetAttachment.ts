import { createError } from 'h3'
import prisma from './prisma'
import type { DailyDreamMemberAuth } from './dailyDreamRequests'
import { getEntityArtRecord } from './entityArt'
import { loadOwnedDreamArtSet } from './dreamArtSetDispatch'
import { artRequestKeyFingerprint } from './artRequestKey'
import { dreamArtSetRequestKey } from '~/utils/dreamArtSetReceipt'
import {
  parseDreamArtSetAttachment,
  dreamArtSetAttachmentAllowed,
  dreamArtSetCompletionMatches,
} from '~/utils/dreamArtSetAttachment'

function unavailable(): never {
  throw createError({
    statusCode: 409,
    message:
      'Attachment requires completed images and an active gallery you own with matching visibility and maturity.',
  })
}

/** Append an explicitly selected subset of completed images. All links are
 * idempotent and committed together; no primary art or visibility is changed.
 * A destination or image that changed since the request fails closed. */
export async function appendDreamArtSetImages(
  setId: number,
  raw: unknown,
  auth: DailyDreamMemberAuth,
) {
  let selection
  try {
    selection = parseDreamArtSetAttachment(raw)
  } catch {
    throw createError({
      statusCode: 400,
      message: 'Invalid Art Set attachment.',
    })
  }
  const { row, input } = await loadOwnedDreamArtSet(setId, auth)
  if (selection.ordinals.some((ordinal) => ordinal > input.count)) unavailable()
  const ownerId = auth.user.id
  const scope = { isPublic: input.isPublic, isMature: input.isMature }
  const entityType =
    selection.targetType === 'location' ? 'dream' : selection.targetType
  const entityId = selection.targetId
  const requested = selection.ordinals.map((ordinal) => {
    const requestKey = dreamArtSetRequestKey(setId, ordinal)
    return {
      ordinal,
      requestKey,
      fingerprint: artRequestKeyFingerprint(requestKey),
    }
  })

  return prisma.$transaction(
    async (tx) => {
      const parents = await tx.$queryRaw<Array<{ id: number }>>`
      SELECT id FROM DailyDreamArtSet
      WHERE id = ${setId} AND userId = ${ownerId}
      FOR UPDATE
    `
      if (parents.length !== 1) unavailable()
      const parent = await tx.dailyDreamArtSet.findFirst({
        where: { id: setId, userId: ownerId, ...scope },
        select: { id: true },
      })
      if (!parent || row.id !== parent.id) unavailable()

      const target = await getEntityArtRecord(tx, entityType, entityId)
      if (
        !target ||
        !dreamArtSetAttachmentAllowed(ownerId, scope, target) ||
        (selection.targetType === 'location' && target.dreamType !== 'LOCATION')
      )
        unavailable()
      // If a destination already has a primary collection, append only when
      // that collection is also independently authorized. Never replace it.
      const collectionId =
        typeof target.artCollectionId === 'number'
          ? target.artCollectionId
          : null
      if (collectionId !== null) {
        const collection = await tx.artCollection.findUnique({
          where: { id: collectionId },
          select: {
            userId: true,
            isActive: true,
            isPublic: true,
            isMature: true,
          },
        })
        if (!dreamArtSetAttachmentAllowed(ownerId, scope, collection))
          unavailable()
      }

      const where = {
        userId: ownerId,
        attemptFingerprint: { in: requested.map((item) => item.fingerprint) },
      }
      const latest = await tx.artJob.groupBy({
        by: ['attemptFingerprint'],
        where,
        _max: { id: true },
      })
      const jobs = await tx.artJob.findMany({
        where: {
          ...where,
          id: {
            in: latest.flatMap((item) =>
              item._max.id === null ? [] : [item._max.id],
            ),
          },
        },
        select: {
          id: true,
          status: true,
          artImageId: true,
          attemptFingerprint: true,
          payload: true,
        },
      })
      const byKey = new Map(jobs.map((job) => [job.attemptFingerprint, job]))
      const ids = requested.map((item) => {
        const job = byKey.get(item.fingerprint)
        if (
          !job ||
          !dreamArtSetCompletionMatches(
            job,
            setId,
            item.ordinal,
            item.requestKey,
          ) ||
          job.artImageId === null
        )
          unavailable()
        return job.artImageId
      })
      const imageIds = [...new Set(ids)]
      const images = await tx.artImage.findMany({
        where: {
          id: { in: imageIds },
          userId: ownerId,
          isActive: true,
          ...scope,
        },
        select: {
          id: true,
          userId: true,
          isActive: true,
          isPublic: true,
          isMature: true,
          fileType: true,
        },
      })
      if (
        images.length !== imageIds.length ||
        images.some(
          (image) =>
            !dreamArtSetAttachmentAllowed(ownerId, scope, image) ||
            !['png', 'jpg', 'jpeg', 'webp'].includes(
              image.fileType.toLowerCase(),
            ),
        )
      )
        unavailable()

      await tx.entityArtImage.createMany({
        data: imageIds.map((artImageId) => ({
          entityType,
          entityId,
          artImageId,
        })),
        skipDuplicates: true,
      })
      if (entityType === 'project') {
        await tx.projectArtImage.createMany({
          data: imageIds.map((artImageId) => ({
            projectId: entityId,
            artImageId,
          })),
          skipDuplicates: true,
        })
      } else if (entityType === 'facet') {
        await tx.facetArtImage.createMany({
          data: imageIds.map((artImageId) => ({
            facetId: entityId,
            artImageId,
          })),
          skipDuplicates: true,
        })
      } else if (entityType === 'dream') {
        await tx.dream.update({
          where: { id: entityId },
          data: { ArtImages: { connect: imageIds.map((id) => ({ id })) } },
        })
      }
      if (collectionId !== null) {
        await tx.artCollection.update({
          where: { id: collectionId },
          data: { ArtImages: { connect: imageIds.map((id) => ({ id })) } },
        })
      }
      return {
        setId,
        targetType: selection.targetType,
        targetId: entityId,
        artImageIds: imageIds,
      }
    },
    { isolationLevel: 'Serializable', timeout: 15000 },
  )
}
