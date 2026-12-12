import {
  createError,
  defineEventHandler,
  getRouterParam,
  readBody,
  setHeader,
} from 'h3'
import { errorHandler } from '~/server/utils/error'
import { requireDailyDreamWorker } from '~/server/utils/dailyDreamQueue'
import { advanceDailyDreamLocalPitch } from '~/server/utils/dailyDreamTextJobAdapter'
import {
  dailyDreamRequestId,
  parseDailyDreamHeartbeat,
} from '~/server/utils/dailyDreamWorkerInput'

/** The existing home scheduler invokes this once per parent lease pass.
 * Only the render-box credential can call it. The deployment opt-in is
 * intentionally disabled until shared GPU arbitration is verified. */
export default defineEventHandler(async (event) => {
  setHeader(event, 'Cache-Control', 'private, no-store')
  try {
    const auth = await requireDailyDreamWorker(event)
    if (!auth.isServerKey) {
      throw createError({
        statusCode: 403,
        message: 'Render-box credentials required.',
      })
    }
    if (process.env.DAILY_DREAM_LOCAL_PITCH_ENABLED !== 'true') {
      throw createError({
        statusCode: 503,
        message: 'Shared text scheduler unavailable.',
      })
    }
    const id = dailyDreamRequestId(getRouterParam(event, 'id'))
    const leaseToken = parseDailyDreamHeartbeat(await readBody(event))
    const pass = await advanceDailyDreamLocalPitch(id, leaseToken, {
      sharedSchedulerReady: true,
    })
    return {
      success: true,
      data: {
        status: pass.status === 'already-complete' ? 'complete' : pass.status,
      },
      statusCode: 200,
      message: 'Local pitch pass reconciled.',
    }
  } catch (error: unknown) {
    const handled = errorHandler(error)
    event.node.res.statusCode = handled.statusCode || 500
    return { ...handled, data: null }
  }
})
