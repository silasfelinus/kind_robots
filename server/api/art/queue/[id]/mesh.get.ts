import { defineEventHandler, getRouterParam, setHeader } from 'h3'
import { requireAdminApiUser } from '~/server/utils/authGuard'
import { errorHandler } from '~/server/utils/error'
import {
  findMeshShowcaseItem,
  readShowcaseMeshBytes,
} from '~/server/utils/meshShowcase'

export default defineEventHandler(async (event) => {
  try {
    await requireAdminApiUser(event)
    const { item } = await findMeshShowcaseItem(
      Number(getRouterParam(event, 'id')),
    )
    const bytes = await readShowcaseMeshBytes(item)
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
