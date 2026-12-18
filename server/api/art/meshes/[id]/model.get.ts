import { createError, defineEventHandler, getRouterParam, setHeader } from 'h3'
import { errorHandler } from '~/server/utils/error'
import {
  findMeshShowcaseItem,
  isPublicMesh,
  readShowcaseMeshBytes,
} from '~/server/utils/meshShowcase'

export default defineEventHandler(async (event) => {
  try {
    const { item } = await findMeshShowcaseItem(
      Number(getRouterParam(event, 'id')),
    )
    if (!isPublicMesh(item))
      throw createError({ statusCode: 404, message: 'Mesh not found.' })
    const bytes = await readShowcaseMeshBytes(item)
    setHeader(event, 'Content-Type', 'model/gltf-binary')
    setHeader(event, 'Cache-Control', 'public, max-age=86400')
    setHeader(event, 'ETag', `"${item.sha256}"`)
    setHeader(event, 'X-Content-Type-Options', 'nosniff')
    return bytes
  } catch (error: unknown) {
    const handled = errorHandler(error)
    event.node.res.statusCode = handled.statusCode || 500
    return handled
  }
})
