import { createError, defineEventHandler, getRouterParam, setHeader } from 'h3'
import prisma from '~/server/utils/prisma'
import { requireAdminApiUser } from '~/server/utils/authGuard'
import { errorHandler } from '~/server/utils/error'
import { readVerifiedMeshDelivery } from '~/server/utils/meshDeliveryReceipt'
import { meshShowcaseItem } from '~/server/utils/meshShowcase'

export default defineEventHandler(async (event) => {
  try {
    await requireAdminApiUser(event)
    const root = process.env.KR_MESH_PRIVATE_DELIVERY_ROOT
    if (!root)
      throw createError({
        statusCode: 503,
        message: 'Private mesh storage is not configured.',
      })

    const id = Number(getRouterParam(event, 'id'))
    if (!Number.isSafeInteger(id) || id <= 0)
      throw createError({ statusCode: 400, message: 'Invalid mesh job.' })

    const job = await prisma.artJob.findUnique({
      where: { id },
      select: {
        id: true,
        status: true,
        attempts: true,
        artImageId: true,
        attemptFingerprint: true,
        updatedAt: true,
        payload: true,
      },
    })
    const item = job ? meshShowcaseItem(job) : null
    if (!item)
      throw createError({
        statusCode: 404,
        message: 'No delivered mesh for this job.',
      })

    let bytes: Buffer
    try {
      const verified = await readVerifiedMeshDelivery(
        root,
        {
          jobId: item.jobId,
          attempt: item.attempt,
          referenceArtImageId: item.referenceArtImageId,
        },
        item.deliveryReceiptSha256,
      )
      if (verified.receipt.artifact.sha256 !== item.sha256)
        throw new Error('Stored and delivered mesh differ.')
      bytes = verified.bytes
    } catch {
      throw createError({
        statusCode: 409,
        message: 'Private mesh delivery could not be verified.',
      })
    }

    setHeader(event, 'Content-Type', 'model/gltf-binary')
    setHeader(event, 'Cache-Control', 'private, max-age=3600')
    setHeader(event, 'ETag', `"${item.sha256}"`)
    setHeader(event, 'X-Content-Type-Options', 'nosniff')
    return bytes
  } catch (error: unknown) {
    const handled = errorHandler(error)
    event.node.res.statusCode = handled.statusCode || 500
    return handled
  }
})
