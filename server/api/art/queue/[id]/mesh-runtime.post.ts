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
  findAdminMeshShowcaseItem,
  readShowcaseMeshBytes,
} from '~/server/utils/meshShowcase'
import {
  readMeshRuntimeCandidate,
  recordedMeshRuntime,
} from '~/server/utils/meshRuntime'

// Records a reviewed headset-budget candidate for a catalogued mesh. The body
// names the reviewed candidate's sha256 so approval binds to what was seen.
export default defineEventHandler(async (event) => {
  try {
    const auth = await requireAdminApiUser(event)
    const body = await readBody<{ sha256?: unknown }>(event)
    if (!meshDigest(body?.sha256))
      throw createError({
        statusCode: 400,
        message: 'The reviewed candidate sha256 is required.',
      })
    const { job, item } = await findAdminMeshShowcaseItem(
      auth,
      Number(getRouterParam(event, 'id')),
    )
    if (!item.catalog)
      throw createError({
        statusCode: 409,
        message: 'Catalogue the mesh before recording a runtime version.',
      })
    await readShowcaseMeshBytes(item)
    const candidate = await readMeshRuntimeCandidate({
      jobId: item.jobId,
      attempt: item.attempt,
      sourceSha256: item.sha256,
    })
    if (candidate.sha256 !== body.sha256)
      throw createError({
        statusCode: 409,
        message: 'The stored candidate is not the one reviewed.',
      })

    if (item.isMature)
      await findAdminMeshShowcaseItem(
        await requireAdminApiUser(event),
        item.jobId,
      )
    const runtime = recordedMeshRuntime(candidate, item.sha256, auth.user.id)
    const updated = await prisma.artJob.updateMany({
      where: { id: job.id, status: 'DONE', payload: job.payload },
      data: {
        payload: serializeArtJobPayload({
          ...parseArtJobPayload(job.payload),
          meshRuntime: runtime,
        }),
      },
    })
    if (updated.count !== 1)
      throw createError({
        statusCode: 409,
        message: 'Mesh job changed; reload and try again.',
      })
    return { success: true, data: { jobId: job.id, runtime }, statusCode: 200 }
  } catch (error: unknown) {
    const handled = errorHandler(error)
    event.node.res.statusCode = handled.statusCode || 500
    return handled
  }
})
