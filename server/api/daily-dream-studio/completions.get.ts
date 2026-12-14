import { createError, defineEventHandler, getQuery, setHeader } from 'h3'
import { errorHandler } from '~/server/utils/error'
import { requireDailyDreamMember } from '~/server/utils/dailyDreamRequests'
import { readDailyDreamCompletionFeed } from '~/server/utils/dailyDreamCompletionFeed'
import { readDailyDreamArtSetCompletionFeed } from '~/server/utils/dailyDreamArtSetCompletionFeed'
import { studioCompletionDayRange } from '~/utils/dailyDreamCompletionFeed'
import { pacificDayKey } from '~/utils/dailyDreamQueue'

export default defineEventHandler(async (event) => {
  setHeader(event, 'Cache-Control', 'private, no-store')
  try {
    const auth = await requireDailyDreamMember(event)
    const query = getQuery(event)
    const day = query.day ?? pacificDayKey(new Date())
    const kind = query.kind ?? 'catalog'
    if (kind !== 'catalog' && kind !== 'art-set')
      throw createError({
        statusCode: 400,
        message: 'Invalid completion kind.',
      })
    const before = Number(query.before ?? 0)
    if (
      typeof day !== 'string' ||
      !Number.isSafeInteger(before) ||
      before < 0 ||
      before > 2147483647
    )
      throw createError({
        statusCode: 400,
        message: 'Invalid completion feed cursor.',
      })
    try {
      if (day !== 'all') studioCompletionDayRange(day)
    } catch {
      throw createError({
        statusCode: 400,
        message: 'Invalid Pacific completion day.',
      })
    }
    return {
      success: true,
      data:
        kind === 'catalog'
          ? await readDailyDreamCompletionFeed(auth, day, before)
          : await readDailyDreamArtSetCompletionFeed(auth, day, before),
      statusCode: 200,
    }
  } catch (error: unknown) {
    const handled = errorHandler(error)
    event.node.res.statusCode = handled.statusCode || 500
    return { ...handled, data: null }
  }
})
