import { createError, defineEventHandler, getQuery, setHeader } from 'h3'
import prisma from '~/server/utils/prisma'
import { requireAdminApiUser } from '~/server/utils/authGuard'
import { errorHandler } from '~/server/utils/error'
import {
  MESH_NOT_DELETED,
  MESH_SHOWCASE_SELECT,
  findOwnedMeshShowcaseItem,
  meshLedgerKey,
  meshShowcaseItem,
} from '~/server/utils/meshShowcase'
import { MESH3D_FINGERPRINT_PREFIX } from '~/utils/mesh3dArtJob'

export default defineEventHandler(async (event) => {
  try {
    const { jobId } = getQuery(event)
    if (jobId !== undefined) {
      setHeader(event, 'Cache-Control', 'private, no-store')
      if (typeof jobId !== 'string' || !/^[1-9][0-9]*$/.test(jobId))
        throw createError({ statusCode: 400, message: 'Invalid mesh job.' })
      const { item } = await findOwnedMeshShowcaseItem(event, Number(jobId))
      return {
        success: true,
        data: [{ ...item, key: meshLedgerKey(item.requestKey) }],
        statusCode: 200,
      }
    }
    await requireAdminApiUser(event)
    const jobs = await prisma.artJob.findMany({
      where: {
        projectSlug: 'holodeck',
        status: 'DONE',
        artImageId: null,
        ...MESH_NOT_DELETED,
        attemptFingerprint: { startsWith: MESH3D_FINGERPRINT_PREFIX },
      },
      orderBy: { updatedAt: 'desc' },
      take: 48,
      select: MESH_SHOWCASE_SELECT,
    })
    const data = jobs.flatMap((job) => {
      const item = meshShowcaseItem(job)
      return item ? [{ ...item, key: meshLedgerKey(item.requestKey) }] : []
    })
    return { success: true, data, statusCode: 200 }
  } catch (error: unknown) {
    const handled = errorHandler(error)
    event.node.res.statusCode = handled.statusCode || 500
    return handled
  }
})
