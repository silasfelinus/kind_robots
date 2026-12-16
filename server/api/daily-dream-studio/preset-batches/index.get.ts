import { defineEventHandler, getQuery, setHeader } from 'h3'
import { requireDailyDreamMember } from '~/server/utils/dailyDreamRequests'
import { listDailyDreamPresetLines } from '~/server/utils/dailyDreamPresets'
import { errorHandler } from '~/server/utils/error'

export default defineEventHandler(async (event) => {
  setHeader(event, 'Cache-Control', 'private, no-store')
  try {
    const auth = await requireDailyDreamMember(event)
    const query = getQuery(event)
    return {
      success: true,
      data: await listDailyDreamPresetLines(auth, query.before, query.batchKey),
      statusCode: 200,
    }
  } catch (error: unknown) {
    const handled = errorHandler(error)
    event.node.res.statusCode = handled.statusCode || 500
    return { ...handled, data: null }
  }
})
