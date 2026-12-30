import { createHash } from 'node:crypto'
import { createError } from 'h3'
import prisma from '~/server/utils/prisma'
import type { AuthGuardResult } from '~/server/utils/authGuard'
import { effectiveShowMature } from '~/server/utils/contentAccess'
import {
  parseArtJobPayload,
  serializeArtJobPayload,
} from '~/server/utils/artJobPayload'
import type { parseMesh3dSubmission } from '~/utils/mesh3dArtJob'
import { meshReferenceUsable, sameMesh3dSubmission } from '~/utils/mesh3dArtJob'
import { isFigureExpressionReceipt } from '~/utils/figureExpressionSheet'

type LockRow = { acquired?: number | bigint | string | null }

export async function admitMesh3d(
  auth: AuthGuardResult,
  submission: NonNullable<ReturnType<typeof parseMesh3dSubmission>>,
  ownerOnly = false,
) {
  if (!auth.isAdmin || auth.user.isActive !== true)
    throw createError({ statusCode: 403, message: 'Admin access required.' })
  // Keep production admission closed until the lease-aware relay is ready.
  if (process.env.KR_MESH3D_QUEUE_ENABLED !== 'true')
    throw createError({
      statusCode: 503,
      message: 'Mesh job admission is not enabled.',
    })

  const image = await prisma.artImage.findUnique({
    where: { id: submission.payload.mesh3d.referenceArtImageId },
    select: {
      userId: true,
      isActive: true,
      isPublic: true,
      isMature: true,
      fileType: true,
    },
  })
  if (
    !image ||
    !meshReferenceUsable(
      image,
      {
        id: auth.user.id,
        isActive: auth.user.isActive,
        showMature: effectiveShowMature(auth.user),
      },
      ownerOnly,
    )
  )
    throw createError({
      statusCode: 404,
      message: 'Mesh reference unavailable.',
    })

  const expressionSource = await prisma.artJob.findFirst({
    where: {
      userId: image.userId ?? undefined,
      projectSlug: 'holodeck',
      status: 'DONE',
      artImageId: submission.payload.mesh3d.referenceArtImageId,
      payload: { contains: '"figureExpression":{"kind":"expression-sheet"' },
    },
    select: { payload: true },
  })
  if (isFigureExpressionReceipt(parseArtJobPayload(expressionSource?.payload)))
    throw createError({
      statusCode: 400,
      message: 'Choose a body pose for the mesh, not an expression sheet.',
    })

  const digest = createHash('sha256')
    .update(`mesh3d:v1:${submission.requestKey}`)
    .digest('hex')
  const fingerprint = `mesh3d:${digest}`.slice(0, 64)
  const lockName = `mesh3d:${auth.user.id}:${digest}`.slice(0, 64)
  const result = await prisma.$transaction(
    async (tx) => {
      const locks = await tx.$queryRaw<LockRow[]>`
        SELECT GET_LOCK(${lockName}, 3) AS acquired
      `
      if (Number(locks[0]?.acquired) !== 1)
        throw createError({
          statusCode: 409,
          message: 'Mesh submission already in progress; retry the same key.',
        })
      try {
        const existing = await tx.artJob.findFirst({
          where: {
            userId: auth.user.id,
            attemptFingerprint: fingerprint,
          },
          orderBy: { id: 'desc' },
          select: {
            id: true,
            engine: true,
            projectSlug: true,
            status: true,
            payload: true,
          },
        })
        if (existing) {
          if (
            existing.engine !== 'COMFY' ||
            existing.projectSlug !== 'holodeck' ||
            !sameMesh3dSubmission(
              parseArtJobPayload(existing.payload),
              submission,
            )
          )
            throw createError({
              statusCode: 409,
              message: 'Mesh request key already names a different request.',
            })
          return { id: existing.id, status: existing.status, reused: true }
        }

        const job = await tx.artJob.create({
          data: {
            userId: auth.user.id,
            engine: 'COMFY',
            projectSlug: 'holodeck',
            priority: submission.priority,
            attemptFingerprint: fingerprint,
            payload: serializeArtJobPayload({
              ...submission.payload,
              meshRequestKey: submission.requestKey,
              attemptFingerprint: fingerprint,
              save: {
                isPublic: false,
                isMature: image.isMature !== false,
              },
            }),
          },
          select: { id: true, status: true },
        })
        return { ...job, reused: false }
      } finally {
        await tx.$queryRaw`SELECT RELEASE_LOCK(${lockName}) AS released`
      }
    },
    { timeout: 10_000 },
  )

  return result
}
