import { createError, defineEventHandler, getRouterParam, readBody } from 'h3'
import type { H3Event } from 'h3'
import { syncDreamStudioAgentTodo } from '~/server/utils/dreamStudioAgentTodo'
import { errorHandler } from '~/server/utils/error'
import { requireDailyDreamMember } from '~/server/utils/dailyDreamRequests'
import { selectDailyDreamPitch } from '~/server/utils/dailyDreamRequestState'
import { normalizeDailyDreamSelection } from '~/utils/dailyDreamLifecycle'
import { dailyDreamKey } from '~/utils/dailyDreamRequest'

// Owner-only: choose or change the pitch for one output, with an optional
// comment. Social reactions never reach this route; only the owner selects.
async function handle(event: H3Event) {
  try {
    const auth = await requireDailyDreamMember(event)
    const id = Number(getRouterParam(event, 'id'))
    if (!Number.isSafeInteger(id) || id <= 0) {
      throw createError({ statusCode: 400, message: 'Invalid request.' })
    }
    let outputKey: string
    let selection: ReturnType<typeof normalizeDailyDreamSelection>
    try {
      outputKey = dailyDreamKey(getRouterParam(event, 'key'))
      selection = normalizeDailyDreamSelection(await readBody(event))
    } catch (error) {
      throw createError({
        statusCode: 400,
        message: error instanceof Error ? error.message : 'Invalid selection.',
      })
    }
    return {
      success: true,
      data: await selectDailyDreamPitch(id, outputKey, selection, auth),
      statusCode: 200,
      message: 'Pitch selected.',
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
