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
  findAdminMeshShowcaseItem,
  findOwnedMeshShowcaseItem,
  readShowcaseMeshBytes,
} from '~/server/utils/meshShowcase'

export default defineEventHandler(async (event) => {
  setHeader(event, 'Cache-Control', 'private, no-store')
  try {
    const id = Number(getRouterParam(event, 'id'))
    const query = getQuery(event)
    const ownedReview = query.review === 'owned'
    const optimized = ownedReview && query.variant === 'optimized'
    const review = () =>
      ownedReview
        ? findOwnedMeshShowcaseItem(event, id)
        : requireAdminApiUser(event).then((auth) =>
            findAdminMeshShowcaseItem(auth, id),
          )
    const { item } = await review()
    const runtime = optimized
      ? await readMeshRuntimeCandidate({
          jobId: item.jobId,
          attempt: item.attempt,
          sourceSha256: item.sha256,
        })
      : null
    const bytes = runtime?.data ?? (await readShowcaseMeshBytes(item))
    if (ownedReview || item.isMature) {
      const latest = (await review()).item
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
    setHeader(event, 'ETag', `"${runtime?.sha256 ?? item.sha256}"`)
    setHeader(event, 'X-Content-Type-Options', 'nosniff')
    return bytes
  } catch (error: unknown) {
    const handled = errorHandler(error)
    event.node.res.statusCode = handled.statusCode || 500
    return handled
  }
})
