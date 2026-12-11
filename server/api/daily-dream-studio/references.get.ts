import { createError, defineEventHandler, getQuery, setHeader } from 'h3'
import { errorHandler } from '~/server/utils/error'
import { requireDailyDreamMember } from '~/server/utils/dailyDreamRequests'
import { viewerShowsMature } from '~/server/utils/contentAccess'
import { listDailyDreamReferenceCards } from '~/server/utils/dailyDreamReferences'
import { DAILY_DREAM_REFERENCE_KINDS } from '~/utils/dailyDreamRequest'

export default defineEventHandler(async (event) => {
  try {
    const auth = await requireDailyDreamMember(event)
    setHeader(event, 'Cache-Control', 'private, no-store')
    const query = getQuery(event)
    const kind = DAILY_DREAM_REFERENCE_KINDS.find(
      (value) => value === query.kind,
    )
    const search = query.search ?? ''
    const after = query.after === undefined ? 0 : Number(query.after)
    if (
      !kind ||
      typeof search !== 'string' ||
      [...search].length > 80 ||
      Array.isArray(query.after) ||
      !Number.isInteger(after) ||
      after < 0 ||
      after > 2147483647 ||
      !['true', 'false'].includes(String(query.isPublic)) ||
      !['true', 'false'].includes(String(query.isMature)) ||
      Array.isArray(query.isPublic) ||
      Array.isArray(query.isMature)
    ) {
      throw createError({
        statusCode: 400,
        message: 'Invalid resource search.',
      })
    }
    const isMature = query.isMature === 'true'
    if (isMature && !viewerShowsMature(auth.user)) {
      throw createError({
        statusCode: 403,
        message: 'Mature requests unavailable.',
      })
    }
    return {
      success: true,
      data: await listDailyDreamReferenceCards(
        kind,
        {
          user: auth.user,
          isAdmin: auth.isAdmin,
          isPublic: query.isPublic === 'true',
          isMature,
        },
        search.trim(),
        after,
      ),
      statusCode: 200,
    }
  } catch (error: unknown) {
    const handled = errorHandler(error)
    event.node.res.statusCode = handled.statusCode || 500
    return { ...handled, data: null }
  }
})
