import {
  createError,
  defineEventHandler,
  getQuery,
  getRouterParam,
  setHeader,
} from 'h3'
import { requireAdminApiUser } from '~/server/utils/authGuard'
import { errorHandler } from '~/server/utils/error'
import {
  findAdminMeshShowcaseItem,
  findOwnedMeshShowcaseItem,
} from '~/server/utils/meshShowcase'
import { readMeshRuntimeCandidate } from '~/server/utils/meshRuntime'

// Admin review of an unrecorded or recorded headset-budget candidate.
// ?receipt=1 returns its verified metrics instead of the GLB bytes.
export default defineEventHandler(async (event) => {
  setHeader(event, 'Cache-Control', 'private, no-store')
  try {
    const id = Number(getRouterParam(event, 'id'))
    const ownedReview = getQuery(event).review === 'owned'
    const review = () =>
      ownedReview
        ? findOwnedMeshShowcaseItem(event, id)
        : requireAdminApiUser(event).then((auth) =>
            findAdminMeshShowcaseItem(auth, id),
          )
    const { item } = await review()
    const candidate = await readMeshRuntimeCandidate({
      jobId: item.jobId,
      attempt: item.attempt,
      sourceSha256: item.sha256,
    })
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
    if (getQuery(event).receipt) {
      return {
        success: true,
        data: {
          jobId: item.jobId,
          sourceSha256: item.sha256,
          sha256: candidate.sha256,
          bytes: candidate.bytes,
          triangles: candidate.triangles,
          sourceTriangles: candidate.sourceTriangles,
          blenderVersion: candidate.blenderVersion,
          receiptSha256: candidate.receiptSha256,
          recorded: item.runtime?.sha256 === candidate.sha256,
        },
        statusCode: 200,
      }
    }
    setHeader(event, 'Content-Type', 'model/gltf-binary')
    setHeader(event, 'ETag', `"${candidate.sha256}"`)
    setHeader(event, 'X-Content-Type-Options', 'nosniff')
    return candidate.data
  } catch (error: unknown) {
    const handled = errorHandler(error)
    event.node.res.statusCode = handled.statusCode || 500
    return handled
  }
})
