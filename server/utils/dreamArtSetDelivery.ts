import { createError } from 'h3'
import prisma from './prisma'
import { artRequestKeyFingerprint } from './artRequestKey'
import { dreamArtSetRequestKey } from '~/utils/dreamArtSetReceipt'
import {
  dreamArtSetCompletionMatches,
  dreamArtSetAttachmentAllowed,
} from '~/utils/dreamArtSetAttachment'

export function artSetDeliveryUnavailable(): never {
  throw createError({ statusCode: 404, message: 'Art Set image unavailable.' })
}

export async function readArtSetDeliveryReceipt(
  setId: number,
  ordinal: number,
  viewer: { id: number; showMature: boolean },
) {
  const row = await prisma.dailyDreamArtSet.findFirst({
    where: {
      id: setId,
      userId: viewer.id,
      ...(viewer.showMature ? {} : { isMature: false }),
    },
    select: {
      id: true,
      userId: true,
      isPublic: true,
      isMature: true,
      input: true,
    },
  })
  if (!row) artSetDeliveryUnavailable()
  const input = row.input as {
    count?: unknown
    isPublic?: unknown
    isMature?: unknown
  } | null
  if (
    !input ||
    typeof input.count !== 'number' ||
    !Number.isInteger(ordinal) ||
    ordinal < 1 ||
    ordinal > 50 ||
    ordinal > input.count ||
    input.isPublic !== row.isPublic ||
    input.isMature !== row.isMature
  )
    artSetDeliveryUnavailable()
  const key = dreamArtSetRequestKey(setId, ordinal)
  const fingerprint = artRequestKeyFingerprint(key)
  const job = await prisma.artJob.findFirst({
    where: { userId: viewer.id, attemptFingerprint: fingerprint },
    orderBy: { id: 'desc' },
    select: {
      id: true,
      userId: true,
      status: true,
      artImageId: true,
      projectSlug: true,
      payload: true,
    },
  })
  if (!job || job.projectSlug !== 'daily-dream-studio')
    artSetDeliveryUnavailable()
  return { row, job, key, fingerprint }
}

export async function readArtSetDeliveredImage(
  setId: number,
  ordinal: number,
  viewer: { id: number; showMature: boolean },
) {
  const { row, job, key } = await readArtSetDeliveryReceipt(
    setId,
    ordinal,
    viewer,
  )
  if (
    !dreamArtSetCompletionMatches(job, setId, ordinal, key) ||
    !job.artImageId
  )
    artSetDeliveryUnavailable()
  const image = await prisma.artImage.findFirst({
    where: {
      id: job.artImageId,
      userId: viewer.id,
      isActive: true,
      isPublic: row.isPublic,
      isMature: row.isMature,
    },
    select: {
      id: true,
      userId: true,
      isPublic: true,
      isMature: true,
      isActive: true,
      fileType: true,
      imageData: true,
      imagePath: true,
      updatedAt: true,
    },
  })
  if (
    !image ||
    !dreamArtSetAttachmentAllowed(viewer.id, row, image) ||
    !['png', 'jpg', 'jpeg', 'webp'].includes(image.fileType.toLowerCase())
  )
    artSetDeliveryUnavailable()
  return image
}
