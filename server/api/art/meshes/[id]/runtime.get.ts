import { createError, defineEventHandler, getRouterParam, setHeader } from 'h3'
import { errorHandler } from '~/server/utils/error'
import { findMeshShowcaseItem, isPublicMesh } from '~/server/utils/meshShowcase'
import { readMeshRuntimeCandidate } from '~/server/utils/meshRuntime'

// Public headset-budget version of a public catalog mesh, served only once an
// admin has recorded the reviewed candidate's digest.
export default defineEventHandler(async (event) => {
  try {
    const { item } = await findMeshShowcaseItem(
      Number(getRouterParam(event, 'id')),
    )
    if (!isPublicMesh(item) || !item.runtime)
      throw createError({ statusCode: 404, message: 'Mesh not found.' })
    const candidate = await readMeshRuntimeCandidate({
      jobId: item.jobId,
      attempt: item.attempt,
      sourceSha256: item.sha256,
    })
    if (
      candidate.sha256 !== item.runtime.sha256 ||
      candidate.bytes !== item.runtime.bytes
    )
      throw createError({
        statusCode: 409,
        message: 'Runtime mesh could not be verified.',
      })
    setHeader(event, 'Content-Type', 'model/gltf-binary')
    setHeader(event, 'Cache-Control', 'public, max-age=86400')
    setHeader(event, 'ETag', `"${candidate.sha256}"`)
    setHeader(event, 'X-Content-Type-Options', 'nosniff')
    return candidate.data
  } catch (error: unknown) {
    const handled = errorHandler(error)
    event.node.res.statusCode = handled.statusCode || 500
    return handled
  }
})
