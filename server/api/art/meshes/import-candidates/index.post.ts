import { createError, defineEventHandler, readBody, setHeader } from 'h3'
import prisma from '~/server/utils/prisma'
import { requireAdminApiUser } from '~/server/utils/authGuard'
import { errorHandler } from '~/server/utils/error'
import { serializeArtJobPayload } from '~/server/utils/artJobPayload'
import { meshDigest } from '~/server/utils/meshDeliveryReceipt'
import {
  importedMeshEntry,
  importedMeshFingerprint,
  importedMeshStorage,
  readImportedMesh,
  sameImportedReview,
} from '~/server/utils/meshImportReceipt'
import { studioRegistrationMatches } from '~/server/utils/studioMeshImport'

type LockRow = { acquired?: number | bigint | string | null }

export default defineEventHandler(async (event) => {
  setHeader(event, 'Cache-Control', 'private, no-store')
  try {
    const auth = await requireAdminApiUser(event)
    const body = await readBody<{
      sourceSha256?: unknown
      runtimeSha256?: unknown
      title?: unknown
      studio?: unknown
    }>(event)
    if (body?.studio === true && auth.kind !== 'jwt')
      throw createError({
        statusCode: 403,
        message: 'Studio sign-in required.',
      })
    const title = typeof body?.title === 'string' ? body.title.trim() : ''
    if (
      !meshDigest(body?.sourceSha256) ||
      !meshDigest(body.runtimeSha256) ||
      !title ||
      title.length > 80
    )
      throw createError({
        statusCode: 400,
        message: 'A reviewed source, runtime digest and title are required.',
      })
    const storage = importedMeshStorage()
    if (!storage)
      throw createError({
        statusCode: 503,
        message: 'Import storage is not configured.',
      })
    const result = await readImportedMesh(
      storage,
      body.sourceSha256,
      'approval',
    ).catch(() => null)
    if (!result?.data || result.review.runtimeSha256 !== body.runtimeSha256)
      throw createError({
        statusCode: 409,
        message: 'The reviewed runtime candidate or its entitlement changed.',
      })
    const review = result.review
    const fingerprint = importedMeshFingerprint(review.sourceSha256)
    const job = await prisma.$transaction(
      async (tx) => {
        const locks = await tx.$queryRaw<
          LockRow[]
        >`SELECT GET_LOCK(${fingerprint}, 3) AS acquired`
        if (Number(locks[0]?.acquired) !== 1)
          throw createError({
            statusCode: 409,
            message: 'Import registration already in progress.',
          })
        try {
          const existing = await tx.artJob.findFirst({
            where: { projectSlug: 'holodeck', attemptFingerprint: fingerprint },
            select: { id: true, status: true, payload: true, userId: true },
          })
          if (existing) {
            const item = importedMeshEntry(existing.payload)
            if (
              existing.status !== 'DONE' ||
              !item ||
              (body.studio === true &&
                !studioRegistrationMatches(existing, auth.user.id)) ||
              !sameImportedReview(review, item)
            )
              throw createError({
                statusCode: 409,
                message:
                  'The existing import record does not match the reviewed candidate.',
              })
            return { id: existing.id, reused: true }
          }
          const created = await tx.artJob.create({
            data: {
              userId: auth.user.id,
              projectSlug: 'holodeck',
              status: 'DONE',
              engine: 'CUSTOM',
              attemptFingerprint: fingerprint,
              payload: serializeArtJobPayload({
                media: 'mesh-import',
                attemptFingerprint: fingerprint,
                save: { isPublic: false, isMature: false },
                meshImport: {
                  ...review,
                  title,
                  approvedBy: auth.user.id,
                  approvedAt: new Date().toISOString(),
                  isPublic: false,
                },
              }),
            },
            select: { id: true },
          })
          return { id: created.id, reused: false }
        } finally {
          await tx.$queryRaw`SELECT RELEASE_LOCK(${fingerprint}) AS released`
        }
      },
      { timeout: 10_000 },
    )
    const statusCode = job.reused ? 200 : 201
    event.node.res.statusCode = statusCode
    return {
      success: true,
      data: { id: job.id, reused: job.reused },
      statusCode,
    }
  } catch (error: unknown) {
    const handled = errorHandler(error)
    event.node.res.statusCode = handled.statusCode || 500
    return handled
  }
})
