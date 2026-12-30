import { createError, defineEventHandler, getQuery, setHeader } from 'h3'
import { getOptionalApiUser } from '~/server/utils/authGuard'
import { errorHandler } from '~/server/utils/error'
import { listPublicFixedArtReferences } from '~/server/utils/artFixedReferences'
import { isArtRandomObjectType } from '~/utils/artRandomOptions'
import { isForgeGalleryKind } from '~/utils/figureForgeGallery'

export default defineEventHandler(async (event) => {
  try {
    const auth = await getOptionalApiUser(event)
    if (!auth?.user) {
      throw createError({
        statusCode: 401,
        message: 'Authentication required.',
      })
    }
    const query = getQuery(event)
    const type = typeof query.type === 'string' ? query.type : ''
    const search = query.search ?? ''
    const figure = query.scope === 'figure'
    if (
      figure &&
      (!auth.isAdmin || auth.kind !== 'jwt' || auth.user.isActive !== true)
    )
      throw createError({
        statusCode: 403,
        message: 'Administrator session required.',
      })
    const after = query.after === undefined ? 0 : Number(query.after)
    if (
      !isArtRandomObjectType(type) ||
      (figure && !isForgeGalleryKind(type)) ||
      (query.scope !== undefined &&
        query.scope !== 'public' &&
        query.scope !== 'visible' &&
        query.scope !== 'figure') ||
      (query.showMature !== undefined &&
        query.showMature !== 'true' &&
        query.showMature !== 'false') ||
      typeof search !== 'string' ||
      [...search].length > 80 ||
      Array.isArray(query.after) ||
      !Number.isInteger(after) ||
      after < 0 ||
      after > 2147483647
    ) {
      throw createError({
        statusCode: 400,
        message: 'Invalid catalog search.',
      })
    }
    setHeader(event, 'Cache-Control', 'private, no-store')
    return {
      success: true,
      data: await listPublicFixedArtReferences(
        type,
        search.trim(),
        after,
        query.scope === 'visible'
          ? {
              user: auth.user,
              isAdmin: auth.isAdmin,
              showMature: query.showMature === 'true',
            }
          : undefined,
        figure ? auth.user.id : undefined,
      ),
      statusCode: 200,
    }
  } catch (error) {
    const handled = errorHandler(error)
    event.node.res.statusCode = handled.statusCode ?? 500
    return { ...handled, data: null }
  }
})
