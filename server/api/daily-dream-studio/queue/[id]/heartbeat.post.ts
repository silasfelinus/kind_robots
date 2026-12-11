import { defineEventHandler, getRouterParam, readBody } from 'h3'
import { errorHandler } from '~/server/utils/error'
import {
  heartbeatDailyDreamLease,
  requireDailyDreamWorker,
} from '~/server/utils/dailyDreamQueue'
import {
  dailyDreamRequestId,
  parseDailyDreamHeartbeat,
} from '~/server/utils/dailyDreamWorkerInput'

export default defineEventHandler(async (event) => {
  try {
    await requireDailyDreamWorker(event)
    const id = dailyDreamRequestId(getRouterParam(event, 'id'))
    const leaseToken = parseDailyDreamHeartbeat(await readBody(event))
    return {
      success: true,
      data: await heartbeatDailyDreamLease(id, leaseToken),
      statusCode: 200,
      message: 'Lease extended.',
    }
  } catch (error: unknown) {
    const handled = errorHandler(error)
    event.node.res.statusCode = handled.statusCode || 500
    return { ...handled, data: null }
  }
})
