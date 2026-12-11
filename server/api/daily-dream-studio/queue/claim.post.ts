import { defineEventHandler, readBody, setHeader } from 'h3'
import { errorHandler } from '~/server/utils/error'
import {
  claimDailyDreamWork,
  requireDailyDreamWorker,
} from '~/server/utils/dailyDreamQueue'
import { parseDailyDreamClaim } from '~/server/utils/dailyDreamWorkerInput'

// Worker pull: an agent (admin) or the render box (server key) claims the
// next request routed to its provider for one stage, under a lease.
export default defineEventHandler(async (event) => {
  try {
    await requireDailyDreamWorker(event)
    const input = parseDailyDreamClaim(await readBody(event))
    setHeader(event, 'Cache-Control', 'private, no-store')
    const result = await claimDailyDreamWork(input)
    return {
      success: true,
      data: result.claim,
      reason: result.reason,
      statusCode: 200,
      message: result.claim ? 'Claimed.' : 'Nothing to claim right now.',
    }
  } catch (error: unknown) {
    const handled = errorHandler(error)
    event.node.res.statusCode = handled.statusCode || 500
    return { ...handled, data: null }
  }
})
