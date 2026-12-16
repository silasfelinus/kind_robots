import { createError, defineEventHandler, getQuery, setHeader } from 'h3'
import { requireDailyDreamMember } from '~/server/utils/dailyDreamRequests'
import { listDailyDreamImageModels } from '~/server/utils/dailyDreamImageModels'
import { errorHandler } from '~/server/utils/error'

export default defineEventHandler(async (event) => {
  setHeader(event, 'Cache-Control', 'private, no-store')
  try {
    const auth = await requireDailyDreamMember(event)
    const query = getQuery(event)
    const after = Number(query.after ?? 0)
    if (!Number.isSafeInteger(after) || after < 0 || after > 2147483647)
      throw createError({
        statusCode: 400,
        message: 'Invalid checkpoint cursor.',
      })
    return {
      success: true,
      data: await listDailyDreamImageModels(
        auth,
        {
          isPublic: query.public === 'true',
          isMature: query.mature === 'true',
        },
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
