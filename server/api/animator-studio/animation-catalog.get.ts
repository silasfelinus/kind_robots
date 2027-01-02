import { createError, defineEventHandler, setResponseHeader } from 'h3'
import { requireAdminApiUser } from '~/server/utils/authGuard'
import { errorHandler } from '~/server/utils/error'
import { studioMotionLibraries } from '~/utils/studioMotionCatalog'

export default defineEventHandler(async (event) => {
  setResponseHeader(event, 'Cache-Control', 'private, no-store')
  try {
    const auth = await requireAdminApiUser(event)
    if (auth.kind !== 'jwt' || auth.user.isGuest || auth.user.isRestricted)
      throw createError({
        statusCode: 403,
        message: 'Administrator session required.',
      })
    return {
      success: true,
      data: { libraries: studioMotionLibraries },
      statusCode: 200,
    }
  } catch (error: unknown) {
    const handled = errorHandler(error)
    event.node.res.statusCode = handled.statusCode || 500
    return handled
  }
})
