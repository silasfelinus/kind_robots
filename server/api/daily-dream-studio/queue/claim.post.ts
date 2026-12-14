import { createError, defineEventHandler, readBody, setHeader } from 'h3'
import { errorHandler } from '~/server/utils/error'
import {
  claimDailyDreamWork,
  requireDailyDreamWorker,
} from '~/server/utils/dailyDreamQueue'
import { parseDailyDreamClaim } from '~/server/utils/dailyDreamWorkerInput'
import {
  syncDreamStudioAgentTodo,
  sweepDreamStudioAgentTodos,
} from '~/server/utils/dreamStudioAgentTodo'

// Worker pull: an agent (admin) or the render box (server key) claims the
// next request routed to its provider for one stage, under a lease.
export default defineEventHandler(async (event) => {
  try {
    const auth = await requireDailyDreamWorker(event)
    const input = parseDailyDreamClaim(await readBody(event))
    if (input.provider === 'agent' && auth.isServerKey)
      throw createError({
        statusCode: 403,
        message: 'Trusted admin agent required.',
      })
    if (input.provider === 'local' && !auth.isServerKey)
      throw createError({
        statusCode: 403,
        message: 'Render-box credentials required.',
      })
    if (input.stage === 'create' && input.provider === 'local')
      throw createError({
        statusCode: 503,
        message: 'Creation worker unavailable.',
      })
    setHeader(event, 'Cache-Control', 'private, no-store')
    const result = await claimDailyDreamWork(input)
    if (input.provider === 'agent') await sweepDreamStudioAgentTodos()
    else if (result.claim)
      await syncDreamStudioAgentTodo(result.claim.request.id)
    return {
      success: true,
      data: result.claim
        ? {
            requestId: result.claim.request.id,
            leaseToken: result.claim.leaseToken,
            leaseExpiresAt: result.claim.leaseExpiresAt,
            stage: result.claim.stage,
          }
        : null,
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
