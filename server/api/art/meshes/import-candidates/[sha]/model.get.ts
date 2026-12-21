import { createError, defineEventHandler, getRouterParam, setHeader } from 'h3'
import { requireAdminApiUser } from '~/server/utils/authGuard'
import { errorHandler } from '~/server/utils/error'
import { meshDigest } from '~/server/utils/meshDeliveryReceipt'
import {
  importedMeshStorage,
  readImportedMesh,
} from '~/server/utils/meshImportReceipt'

export default defineEventHandler(async (event) => {
  setHeader(event, 'Cache-Control', 'private, no-store')
  try {
    await requireAdminApiUser(event)
    const storage = importedMeshStorage()
    const sha = getRouterParam(event, 'sha')
    if (!storage || !meshDigest(sha))
      throw createError({ statusCode: 404, message: 'Import unavailable.' })
    const result = await readImportedMesh(storage, sha, 'runtime').catch(
      () => null,
    )
    if (!result?.data)
      throw createError({ statusCode: 404, message: 'Import unavailable.' })
    setHeader(event, 'Content-Type', 'model/gltf-binary')
    setHeader(event, 'ETag', `"${result.review.runtimeSha256}"`)
    setHeader(event, 'X-Content-Type-Options', 'nosniff')
    return result.data
  } catch (error: unknown) {
    const handled = errorHandler(error)
    event.node.res.statusCode = handled.statusCode || 500
    return handled
  }
})
