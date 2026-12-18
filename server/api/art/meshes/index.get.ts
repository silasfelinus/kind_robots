import { defineEventHandler, setHeader } from 'h3'
import prisma from '~/server/utils/prisma'
import { errorHandler } from '~/server/utils/error'
import {
  isPublicMesh,
  MESH_SHOWCASE_SELECT,
  meshShowcaseItem,
} from '~/server/utils/meshShowcase'
import { MESH3D_FINGERPRINT_PREFIX } from '~/utils/mesh3dArtJob'

export default defineEventHandler(async (event) => {
  try {
    const jobs = await prisma.artJob.findMany({
      where: {
        projectSlug: 'holodeck',
        status: 'DONE',
        artImageId: null,
        attemptFingerprint: { startsWith: MESH3D_FINGERPRINT_PREFIX },
      },
      orderBy: { updatedAt: 'desc' },
      take: 48,
      select: MESH_SHOWCASE_SELECT,
    })
    const data = jobs.flatMap((job) => {
      const item = meshShowcaseItem(job)
      if (!item || !item.catalog || !isPublicMesh(item)) return []
      return [
        {
          id: item.jobId,
          title: item.catalog.title,
          bytes: item.bytes,
          sha256: item.sha256,
          approvedAt: item.catalog.approvedAt,
          runtime: item.runtime
            ? {
                bytes: item.runtime.bytes,
                sha256: item.runtime.sha256,
                triangles: item.runtime.triangles,
              }
            : null,
        },
      ]
    })
    setHeader(event, 'Cache-Control', 'public, max-age=60')
    return { success: true, data, statusCode: 200 }
  } catch (error: unknown) {
    const handled = errorHandler(error)
    event.node.res.statusCode = handled.statusCode || 500
    return handled
  }
})
