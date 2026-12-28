import { defineEventHandler } from 'h3'
import prisma from '~/server/utils/prisma'
import { requireAdminApiUser } from '~/server/utils/authGuard'
import { errorHandler } from '~/server/utils/error'
import {
  MESH_NOT_DELETED,
  MESH_SHOWCASE_SELECT,
  meshLedgerKey,
  meshShowcaseItem,
} from '~/server/utils/meshShowcase'
import { MESH3D_FINGERPRINT_PREFIX } from '~/utils/mesh3dArtJob'

export default defineEventHandler(async (event) => {
  try {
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
