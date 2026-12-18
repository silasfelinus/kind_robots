import { createError, defineEventHandler, getRouterParam, readBody } from 'h3'
import prisma from '~/server/utils/prisma'
import { requireAdminApiUser } from '~/server/utils/authGuard'
import { errorHandler } from '~/server/utils/error'
import {
  parseArtJobPayload,
  serializeArtJobPayload,
} from '~/server/utils/artJobPayload'
import {
  findMeshShowcaseItem,
  MESH_TITLE_MAX,
  readShowcaseMeshBytes,
  type MeshCatalogEntry,
} from '~/server/utils/meshShowcase'

export default defineEventHandler(async (event) => {
  try {
    const auth = await requireAdminApiUser(event)
    const body = await readBody<{ title?: unknown; isPublic?: unknown }>(event)
    const title = typeof body?.title === 'string' ? body.title.trim() : ''
    if (
      !title ||
      title.length > MESH_TITLE_MAX ||
      typeof body?.isPublic !== 'boolean'
    )
      throw createError({
        statusCode: 400,
        message: 'A title and an explicit public choice are required.',
      })

    const { job, item } = await findMeshShowcaseItem(
      Number(getRouterParam(event, 'id')),
    )
    if (body.isPublic && item.isMature)
      throw createError({
        statusCode: 409,
        message: 'Mature meshes cannot be made public.',
      })
    await readShowcaseMeshBytes(item)

    const catalog: MeshCatalogEntry = {
      schemaVersion: 1,
      status: 'approved',
      title,
      isPublic: body.isPublic,
      sha256: item.sha256,
      approvedBy: auth.user.id,
      approvedAt: new Date().toISOString(),
    }
    const updated = await prisma.artJob.updateMany({
      where: { id: job.id, status: 'DONE', payload: job.payload },
      data: {
        payload: serializeArtJobPayload({
          ...parseArtJobPayload(job.payload),
          meshCatalog: catalog,
        }),
      },
    })
    if (updated.count !== 1)
      throw createError({
        statusCode: 409,
        message: 'Mesh job changed; reload and try again.',
      })
    return { success: true, data: { jobId: job.id, catalog }, statusCode: 200 }
  } catch (error: unknown) {
    const handled = errorHandler(error)
    event.node.res.statusCode = handled.statusCode || 500
    return handled
  }
})
