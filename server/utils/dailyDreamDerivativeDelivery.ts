import { createError } from 'h3'
import prisma from './prisma'
import { readArtImageBytes } from './artImageBytes'
import { hashArtImageData } from './artJobProvenance'
import { getEntityArtRecord } from './entityArt'
import { viewerShowsMature } from './contentAccess'
import type { DailyDreamMemberAuth } from './dailyDreamRequests'
import { dreamArtSetAttachmentAllowed } from '~/utils/dreamArtSetAttachment'
import {
  dreamDerivativeCompletionMatches,
  type DreamDerivativeReceipt,
} from './dailyDreamDerivativeReceipt'

function unavailable(): never {
  throw createError({
    statusCode: 409,
    message: 'Derivative art or its original character is unavailable.',
  })
}
const imageSelect = {
  id: true,
  userId: true,
  isActive: true,
  isPublic: true,
  isMature: true,
  fileType: true,
  updatedAt: true,
} as const

/** Internal adapter only; expected must be read from the server's immutable
 * run receipt by the execution coordinator. Never expose as an arbitrary
 * client-controlled attachment endpoint. No primary art replacement. */
export async function appendDailyDreamDerivative(
  auth: DailyDreamMemberAuth,
  expected: DreamDerivativeReceipt,
  jobId: number,
) {
  const { scope, tag } = expected
  if (
    scope.userId !== auth.user.id ||
    (scope.isMature && !viewerShowsMature(auth.user))
  )
    unavailable()
  const owned = {
    userId: scope.userId,
    isActive: true,
    isPublic: scope.isPublic,
    isMature: scope.isMature,
  }
  const job = await prisma.artJob.findFirst({
    where: {
      id: jobId,
      userId: scope.userId,
      status: 'DONE',
      projectSlug: 'daily-dream-studio',
    },
  })
  if (!job || job.artImageId === null) unavailable()
  const [source, output] = await Promise.all([
    prisma.artImage.findFirst({
      where: { id: tag.sourceImageId, ...owned },
      select: imageSelect,
    }),
    prisma.artImage.findFirst({
      where: { id: job.artImageId, ...owned },
      select: imageSelect,
    }),
  ])
  if (!source || !output) unavailable()
  const [sourceBytes, outputBytes] = await Promise.all([
    readArtImageBytes(source.id),
    readArtImageBytes(output.id),
  ])
  if (
    !sourceBytes ||
    !outputBytes ||
    hashArtImageData(sourceBytes.base64) !== tag.sourceImageHash ||
    !dreamDerivativeCompletionMatches(expected, job, output, outputBytes.base64)
  )
    unavailable()

  return prisma.$transaction(
    async (tx) => {
      // Serialize with competing attachment/replacement of this owned target.
      const locked = await tx.$queryRaw<Array<{ id: number }>>`
      SELECT id FROM \`Character\` WHERE id = ${tag.characterId}
      AND userId = ${scope.userId} FOR UPDATE
    `
      if (locked.length !== 1) unavailable()
      const target = await getEntityArtRecord(tx, 'character', tag.characterId)
      if (!target || !dreamArtSetAttachmentAllowed(scope.userId, scope, target))
        unavailable()
      const primary = await tx.character.findUnique({
        where: { id: tag.characterId },
        select: { artImageId: true },
      })
      if (primary?.artImageId !== source.id) unavailable()
      const [freshSource, freshOutput, freshJob] = await Promise.all([
        tx.artImage.findFirst({
          where: { id: source.id, ...owned },
          select: imageSelect,
        }),
        tx.artImage.findFirst({
          where: { id: output.id, ...owned },
          select: imageSelect,
        }),
        tx.artJob.findFirst({ where: { id: job.id, userId: scope.userId } }),
      ])
      if (
        !freshSource ||
        !freshOutput ||
        !freshJob ||
        freshSource.updatedAt?.getTime() !== source.updatedAt?.getTime() ||
        freshOutput.updatedAt?.getTime() !== output.updatedAt?.getTime() ||
        !dreamDerivativeCompletionMatches(
          expected,
          freshJob,
          freshOutput,
          outputBytes.base64,
        )
      )
        unavailable()
      await tx.entityArtImage.createMany({
        data: [
          {
            entityType: 'character',
            entityId: tag.characterId,
            artImageId: output.id,
          },
        ],
        skipDuplicates: true,
      })
      return { jobId, characterId: tag.characterId, artImageId: output.id }
    },
    { isolationLevel: 'Serializable', timeout: 15000 },
  )
}
