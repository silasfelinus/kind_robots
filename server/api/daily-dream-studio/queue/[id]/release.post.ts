import { defineEventHandler, getRouterParam, readBody } from 'h3'
import type { H3Event } from 'h3'
import { syncDreamStudioAgentTodo } from '~/server/utils/dreamStudioAgentTodo'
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
async function handle(event: H3Event) {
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
}

// Keep the Conductor agent to-do in step with whatever this call changed.
export default defineEventHandler(async (event) => {
  const result = await handle(event)
  const id = Number(getRouterParam(event, 'id'))
  if (result?.success && Number.isSafeInteger(id) && id > 0)
    await syncDreamStudioAgentTodo(id)
  return result
})
