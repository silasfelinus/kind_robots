import { defineEventHandler, setHeader } from 'h3'
import { requireAdminApiUser } from '~/server/utils/authGuard'
import { errorHandler } from '~/server/utils/error'
import { ARCADE_EXTERIOR_ART } from '~/server/utils/arcadeExteriorArt'

export default defineEventHandler(async (event) => {
  setHeader(event, 'Cache-Control', 'private, no-store')
  try {
    await requireAdminApiUser(event)
    return { success: true, data: ARCADE_EXTERIOR_ART, statusCode: 200 }
  } catch (error: unknown) {
    const handled = errorHandler(error)
    event.node.res.statusCode = handled.statusCode || 500
    return handled
  }
})
