import { createError, defineEventHandler, getQuery, setHeader } from 'h3'
import prisma from '~/server/utils/prisma'
import { requireAdminApiUser } from '~/server/utils/authGuard'
import { errorHandler } from '~/server/utils/error'
import { meshDigest } from '~/server/utils/meshDeliveryReceipt'
import {
  importedMeshEntry,
  importedMeshFingerprint,
  importedMeshStorage,
  sameImportedReview,
  listImportedMeshIds,
  readImportedMesh,
} from '~/server/utils/meshImportReceipt'

export default defineEventHandler(async (event) => {
  setHeader(event, 'Cache-Control', 'private, no-store')
  try {
    await requireAdminApiUser(event)
    const storage = importedMeshStorage()
    if (!storage)
      throw createError({
        statusCode: 503,
        message: 'Import storage is not configured.',
      })
    const cursor = getQuery(event).cursor
    if (cursor !== undefined && !meshDigest(cursor))
      throw createError({ statusCode: 400, message: 'Invalid import cursor.' })
    const ids = (await listImportedMeshIds(storage)).filter(
      (id) => !cursor || id > cursor,
    )
    const page = ids.slice(0, 32)
    const registered = await prisma.artJob.findMany({
      where: {
        projectSlug: 'holodeck',
        status: 'DONE',
        engine: 'CUSTOM',
        attemptFingerprint: { in: page.map(importedMeshFingerprint) },
      },
      select: { id: true, payload: true },
    })
    const data = []
    for (const id of page) {
      try {
        const { review } = await readImportedMesh(storage, id)
        const existing = registered.find((job) => {
          const item = importedMeshEntry(job.payload)
          return item && sameImportedReview(item, review)
        })
        data.push({
          id,
          status: existing ? 'registered' : 'ready-for-review',
          review,
          catalogId: existing?.id ?? null,
        })
      } catch {
        data.push({ id, status: 'held', review: null, catalogId: null })
      }
    }
    return {
      success: true,
      data,
      nextCursor: ids.length > page.length ? page.at(-1) : null,
      statusCode: 200,
    }
  } catch (error: unknown) {
    const handled = errorHandler(error)
    event.node.res.statusCode = handled.statusCode || 500
    return handled
  }
})
