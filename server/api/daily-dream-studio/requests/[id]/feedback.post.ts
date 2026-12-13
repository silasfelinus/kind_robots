import {
  createError,
  defineEventHandler,
  getRouterParam,
  readBody,
  setHeader,
} from 'h3'
import { requireDailyDreamMember } from '~/server/utils/dailyDreamRequests'
import { dailyDreamRequestId } from '~/server/utils/dailyDreamWorkerInput'
import { writeDailyDreamWorkshopFeedback } from '~/server/utils/dailyDreamWorkshopFeedback'
import { parseDreamWorkshopAction } from '~/utils/dailyDreamWorkshopFeedback'
import { errorHandler } from '~/server/utils/error'

export default defineEventHandler(async (event) => {
  setHeader(event, 'Cache-Control', 'private, no-store')
  try {
    const auth = await requireDailyDreamMember(event)
    const id = dailyDreamRequestId(getRouterParam(event, 'id'))
    let action
    try {
      action = parseDreamWorkshopAction(await readBody(event))
    } catch {
      throw createError({
        statusCode: 400,
        message: 'Invalid workshop feedback.',
      })
    }
    return {
      success: true,
      data: await writeDailyDreamWorkshopFeedback(id, auth, action),
      statusCode: 200,
    }
  } catch (error: unknown) {
    const handled = errorHandler(error)
    event.node.res.statusCode = handled.statusCode || 500
    return { ...handled, data: null }
  }
})
