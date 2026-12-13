import { defineEventHandler, getRouterParam, setHeader } from 'h3'
import { errorHandler } from '~/server/utils/error'
import { requireDailyDreamMember } from '~/server/utils/dailyDreamRequests'
import { dailyDreamRequestId } from '~/server/utils/dailyDreamWorkerInput'
import { reconcileDailyDreamDeliveryForMember } from '~/server/utils/dailyDreamDelivery'

export default defineEventHandler(async (event) => {
  setHeader(event, 'Cache-Control', 'private, no-store')
  try {
    const auth = await requireDailyDreamMember(event)
    const id = dailyDreamRequestId(getRouterParam(event, 'id'))
    return {
      success: true,
      data: await reconcileDailyDreamDeliveryForMember(id, auth),
      statusCode: 200,
    }
  } catch (error: unknown) {
    const handled = errorHandler(error)
    event.node.res.statusCode = handled.statusCode || 500
    return { ...handled, data: null }
  }
})
