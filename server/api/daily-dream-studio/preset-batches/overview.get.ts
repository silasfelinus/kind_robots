import { defineEventHandler, setHeader } from 'h3'
import { requireDailyDreamMember } from '~/server/utils/dailyDreamRequests'
import { dailyDreamQueueOverview } from '~/server/utils/dailyDreamQueue'
import { errorHandler } from '~/server/utils/error'

export default defineEventHandler(async (event) => {
  setHeader(event, 'Cache-Control', 'private, no-store')
  try {
    await requireDailyDreamMember(event)
    return {
      success: true,
      data: await dailyDreamQueueOverview(),
      statusCode: 200,
    }
  } catch (error: unknown) {
    const handled = errorHandler(error)
    event.node.res.statusCode = handled.statusCode || 500
    return { ...handled, data: null }
  }
})
