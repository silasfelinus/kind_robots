import { createError, defineEventHandler, getQuery, setHeader } from 'h3'
import prisma from '~/server/utils/prisma'
import { requireAdminApiUser } from '~/server/utils/authGuard'
import { errorHandler } from '~/server/utils/error'
import {
  isPublicMesh,
  MESH_NOT_DELETED,
  MESH_SHOWCASE_SELECT,
  meshShowcaseItem,
} from '~/server/utils/meshShowcase'
import {
  InvalidRuntimeMeshQuery,
  runtimeMeshCatalogPage,
} from '~/server/utils/runtimeMeshCatalogPage'
import { MESH3D_FINGERPRINT_PREFIX } from '~/utils/mesh3dArtJob'

// Converted private packs stay in the separately entitled Unreal media library.
export default defineEventHandler(async (event) => {
  setHeader(event, 'Cache-Control', 'private, no-store')
  try {
    const page = await runtimeMeshCatalogPage(
      getQuery(event),
      () => requireAdminApiUser(event),
      ({ id, before, take }) =>
        prisma.artJob.findMany({
          where: {
            projectSlug: 'holodeck',
            status: 'DONE',
            artImageId: null,
            ...MESH_NOT_DELETED,
            attemptFingerprint: { startsWith: MESH3D_FINGERPRINT_PREFIX },
            ...(id !== undefined
              ? { id }
              : before !== undefined
                ? { id: { lt: before } }
                : {}),
          },
          orderBy: { id: 'desc' },
          take,
          select: MESH_SHOWCASE_SELECT,
        }),
      (job) => {
        const item = meshShowcaseItem(job)
        return item?.catalog
          ? {
              id: item.jobId,
              title: item.catalog.title,
              eligible: isPublicMesh(item),
              runtime: item.runtime ?? null,
            }
          : null
      },
    )
    return { success: true, ...page, statusCode: 200 }
  } catch (error: unknown) {
    const handled = errorHandler(
      error instanceof InvalidRuntimeMeshQuery
        ? createError({ statusCode: 400, message: error.message })
        : error,
    )
    event.node.res.statusCode = handled.statusCode || 500
    return handled
  }
})
