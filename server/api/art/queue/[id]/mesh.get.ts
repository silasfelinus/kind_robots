import {
  createError,
  defineEventHandler,
  getQuery,
  getRouterParam,
  setHeader,
} from 'h3'
import { requireAdminApiUser } from '~/server/utils/authGuard'
import { readMeshRuntimeCandidate } from '~/server/utils/meshRuntime'
import { errorHandler } from '~/server/utils/error'
import {
  findMeshShowcaseItem,
  findOwnedMeshShowcaseItem,
  readShowcaseMeshBytes,
} from '~/server/utils/meshShowcase'

export default defineEventHandler(async (event) => {
  try {
    const id = Number(getRouterParam(event, 'id'))
    const query = getQuery(event)
    const ownedReview = query.review === 'owned'
    const optimized = ownedReview && query.variant === 'optimized'
    if (ownedReview) setHeader(event, 'Cache-Control', 'private, no-store')
    else await requireAdminApiUser(event)
    const { item } = ownedReview
      ? await findOwnedMeshShowcaseItem(event, id)
      : await findMeshShowcaseItem(id)
    const runtime = optimized
      ? await readMeshRuntimeCandidate({
          jobId: item.jobId,
          attempt: item.attempt,
          sourceSha256: item.sha256,
        })
      : null
    const bytes = runtime?.data ?? (await readShowcaseMeshBytes(item))
    if (ownedReview) {
      const latest = (await findOwnedMeshShowcaseItem(event, id)).item
      if (
        latest.sha256 !== item.sha256 ||
        latest.deliveryReceiptSha256 !== item.deliveryReceiptSha256
      )
        throw createError({
          statusCode: 404,
          message: 'No delivered mesh for this job.',
        })
    }
    setHeader(event, 'Content-Type', 'model/gltf-binary')
    if (!ownedReview) setHeader(event, 'Cache-Control', 'private, max-age=3600')
    setHeader(event, 'ETag', `"${runtime?.sha256 ?? item.sha256}"`)
    setHeader(event, 'X-Content-Type-Options', 'nosniff')
    return bytes
  } catch (error: unknown) {
    const handled = errorHandler(error)
    event.node.res.statusCode = handled.statusCode || 500
    return handled
  }
})
