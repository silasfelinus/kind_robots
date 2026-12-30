import { defineEventHandler, getQuery, getRouterParam, setHeader } from 'h3'
import { requireAdminApiUser } from '~/server/utils/authGuard'
import { errorHandler } from '~/server/utils/error'
import {
  findMeshShowcaseItem,
  findOwnedMeshShowcaseItem,
  readShowcaseMeshBytes,
} from '~/server/utils/meshShowcase'

export default defineEventHandler(async (event) => {
  try {
    const id = Number(getRouterParam(event, 'id'))
    const ownedReview = getQuery(event).review === 'owned'
    if (ownedReview) setHeader(event, 'Cache-Control', 'private, no-store')
    else await requireAdminApiUser(event)
    const { item } = ownedReview
      ? await findOwnedMeshShowcaseItem(event, id)
      : await findMeshShowcaseItem(id)
    const bytes = await readShowcaseMeshBytes(item)
    setHeader(event, 'Content-Type', 'model/gltf-binary')
    if (!ownedReview) setHeader(event, 'Cache-Control', 'private, max-age=3600')
    setHeader(event, 'ETag', `"${item.sha256}"`)
    setHeader(event, 'X-Content-Type-Options', 'nosniff')
    return bytes
  } catch (error: unknown) {
    const handled = errorHandler(error)
    event.node.res.statusCode = handled.statusCode || 500
    return handled
  }
})
