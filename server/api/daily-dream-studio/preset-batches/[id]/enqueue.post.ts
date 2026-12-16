import { defineEventHandler, getRouterParam, setHeader } from 'h3'
import { requireDailyDreamMember } from '~/server/utils/dailyDreamRequests'
import { enqueueDailyDreamPresetLine } from '~/server/utils/dailyDreamPresets'
import { errorHandler } from '~/server/utils/error'
import { dailyDreamRequestId } from '~/server/utils/dailyDreamWorkerInput'

export default defineEventHandler(async (event) => {
  setHeader(event, 'Cache-Control', 'private, no-store')
  try {
    const auth = await requireDailyDreamMember(event)
    const id = dailyDreamRequestId(getRouterParam(event, 'id'))
    return {
      success: true,
      data: await enqueueDailyDreamPresetLine(auth, id),
      statusCode: 200,
    }
  } catch (error: unknown) {
    const handled = errorHandler(error)
    event.node.res.statusCode = handled.statusCode || 500
    return { ...handled, data: null }
  }
})
