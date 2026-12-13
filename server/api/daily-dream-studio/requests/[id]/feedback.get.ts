import {
  createError,
  defineEventHandler,
  getQuery,
  getRouterParam,
  setHeader,
} from 'h3'
import { requireDailyDreamMember } from '~/server/utils/dailyDreamRequests'
import { dailyDreamRequestId } from '~/server/utils/dailyDreamWorkerInput'
import { readDailyDreamWorkshopFeedback } from '~/server/utils/dailyDreamWorkshopFeedback'
import { errorHandler } from '~/server/utils/error'

export default defineEventHandler(async (event) => {
  setHeader(event, 'Cache-Control', 'private, no-store')
  try {
    const auth = await requireDailyDreamMember(event)
    const id = dailyDreamRequestId(getRouterParam(event, 'id'))
    const raw = getQuery(event).before
    const before = Number(raw ?? 0)
    if (
      Array.isArray(raw) ||
      !Number.isSafeInteger(before) ||
      before < 0 ||
      before > 2147483647
    )
      throw createError({ statusCode: 400, message: 'Invalid comment cursor.' })
    return {
      success: true,
      data: await readDailyDreamWorkshopFeedback(id, auth, before),
      statusCode: 200,
    }
  } catch (error: unknown) {
    const handled = errorHandler(error)
    event.node.res.statusCode = handled.statusCode || 500
    return { ...handled, data: null }
  }
})
