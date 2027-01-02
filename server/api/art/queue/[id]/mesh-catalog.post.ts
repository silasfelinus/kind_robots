import { createError, defineEventHandler, getRouterParam, readBody } from 'h3'
import prisma from '~/server/utils/prisma'
import { requireAdminApiUser } from '~/server/utils/authGuard'
import { errorHandler } from '~/server/utils/error'
import {
  parseArtJobPayload,
  serializeArtJobPayload,
} from '~/server/utils/artJobPayload'
import { meshDigest } from '~/server/utils/meshDeliveryReceipt'
import {
  recordedMeshRuntime,
  readMeshRuntimeCandidate,
} from '~/server/utils/meshRuntime'
import {
  findAdminMeshShowcaseItem,
  MESH_TITLE_MAX,
  readShowcaseMeshBytes,
  type MeshCatalogEntry,
} from '~/server/utils/meshShowcase'

export default defineEventHandler(async (event) => {
  try {
    const auth = await requireAdminApiUser(event)
    const body = await readBody<{
      title?: unknown
      isPublic?: unknown
      runtimeSha256?: unknown
    }>(event)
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

    const runtimeSha256 = body.runtimeSha256
    if (runtimeSha256 !== undefined && !meshDigest(runtimeSha256))
      throw createError({
        statusCode: 400,
        message: 'The reviewed headset copy is not identified.',
      })

    const { job, item } = await findAdminMeshShowcaseItem(
      auth,
      Number(getRouterParam(event, 'id')),
    )
    if (body.isPublic && item.isMature)
      throw createError({
        statusCode: 409,
        message: 'Mature meshes cannot be made public.',
      })
    await readShowcaseMeshBytes(item)
    const candidate =
      runtimeSha256 === undefined
        ? null
        : await readMeshRuntimeCandidate({
            jobId: item.jobId,
            attempt: item.attempt,
            sourceSha256: item.sha256,
          })
    if (candidate && candidate.sha256 !== runtimeSha256)
      throw createError({
        statusCode: 409,
        message: 'The stored headset copy is not the one reviewed.',
      })
    const runtime = candidate
      ? recordedMeshRuntime(candidate, item.sha256, auth.user.id)
      : item.runtime

    if (item.isMature)
      await findAdminMeshShowcaseItem(
        await requireAdminApiUser(event),
        item.jobId,
      )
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
          ...(runtime ? { meshRuntime: runtime } : {}),
        }),
      },
    })
    if (updated.count !== 1)
      throw createError({
        statusCode: 409,
        message: 'Mesh job changed; reload and try again.',
      })
    return {
      success: true,
      data: { jobId: job.id, catalog, runtime },
      statusCode: 200,
    }
  } catch (error: unknown) {
    const handled = errorHandler(error)
    event.node.res.statusCode = handled.statusCode || 500
    return handled
  }
})
