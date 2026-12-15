import { createHash } from 'node:crypto'
import { createError, defineEventHandler, readBody, setHeader } from 'h3'
import prisma from '~/server/utils/prisma'
import { requireMachineUser } from '~/server/utils/authGuard'
import { errorHandler } from '~/server/utils/error'
import { effectiveShowMature } from '~/server/utils/contentAccess'
import {
  parseArtJobPayload,
  serializeArtJobPayload,
} from '~/server/utils/artJobPayload'
import {
  meshReferenceVisible,
  parseMesh3dSubmission,
  sameMesh3dSubmission,
} from '~/utils/mesh3dArtJob'

type LockRow = { acquired?: number | bigint | string | null }

export default defineEventHandler(async (event) => {
  setHeader(event, 'Cache-Control', 'private, no-store')
  try {
    const auth = await requireMachineUser(event)
    if (!auth.isAdmin || auth.user.isActive !== true)
      throw createError({ statusCode: 403, message: 'Admin access required.' })

    const submission = parseMesh3dSubmission(await readBody(event))
    if (!submission)
      throw createError({
        statusCode: 400,
        message: 'Invalid versioned mesh request or request key.',
      })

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
      !meshReferenceVisible(image, {
        id: auth.user.id,
        isActive: auth.user.isActive,
        showMature: effectiveShowMature(auth.user),
      }) ||
      !['png', 'jpg', 'jpeg', 'webp'].includes(image.fileType.toLowerCase())
    )
      throw createError({
        statusCode: 404,
        message: 'Mesh reference unavailable.',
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

    const statusCode = result.reused ? 200 : 201
    event.node.res.statusCode = statusCode
    return {
      success: true,
      message: result.reused ? 'Existing mesh job reused.' : 'Mesh job queued.',
      data: {
        jobId: result.id,
        status: result.status,
        deduplicated: result.reused,
      },
      statusCode,
    }
  } catch (error: unknown) {
    const handled = errorHandler(error)
    event.node.res.statusCode = handled.statusCode || 500
    return handled
  }
})
