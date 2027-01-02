import { createError, defineEventHandler, getRouterParam } from 'h3'
import prisma from '~/server/utils/prisma'
import { requireAdminApiUser } from '~/server/utils/authGuard'
import { errorHandler } from '~/server/utils/error'
import {
  parseArtJobPayload,
  serializeArtJobPayload,
} from '~/server/utils/artJobPayload'
import { findAdminMeshShowcaseItem } from '~/server/utils/meshShowcase'

// Admin action: take a delivered model out of the review list, the 3D catalog
// and every room. The job and the private file stay, so it can be brought back.
export default defineEventHandler(async (event) => {
  try {
    const auth = await requireAdminApiUser(event)
    const { job } = await findAdminMeshShowcaseItem(
      auth,
      Number(getRouterParam(event, 'id')),
    )
    const updated = await prisma.artJob.updateMany({
      where: { id: job.id, status: 'DONE', payload: job.payload },
      data: {
        payload: serializeArtJobPayload({
          ...parseArtJobPayload(job.payload),
          meshDeleted: {
            by: auth.user.id,
            at: new Date().toISOString(),
          },
        }),
      },
    })
    if (updated.count !== 1)
      throw createError({
        statusCode: 409,
        message: 'Mesh job changed; reload and try again.',
      })
    return { success: true, data: { jobId: job.id }, statusCode: 200 }
  } catch (error: unknown) {
    const handled = errorHandler(error)
    event.node.res.statusCode = handled.statusCode || 500
    return handled
  }
})
