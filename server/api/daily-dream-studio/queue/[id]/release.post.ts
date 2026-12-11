import { defineEventHandler, getRouterParam, readBody } from 'h3'
import { errorHandler } from '~/server/utils/error'
import {
  releaseDailyDreamLease,
  requireDailyDreamWorker,
} from '~/server/utils/dailyDreamQueue'
import {
  dailyDreamRequestId,
  parseDailyDreamRelease,
} from '~/server/utils/dailyDreamWorkerInput'

// Give a lease back without completing the stage: retry with backoff,
// provider unavailable (not counted as an attempt), or permanent failure.
export default defineEventHandler(async (event) => {
  try {
    await requireDailyDreamWorker(event)
    const id = dailyDreamRequestId(getRouterParam(event, 'id'))
    const release = parseDailyDreamRelease(await readBody(event))
    return {
      success: true,
      data: await releaseDailyDreamLease({ id, ...release }),
      statusCode: 200,
      message: 'Lease released.',
    }
  } catch (error: unknown) {
    const handled = errorHandler(error)
    event.node.res.statusCode = handled.statusCode || 500
    return { ...handled, data: null }
  }
})
