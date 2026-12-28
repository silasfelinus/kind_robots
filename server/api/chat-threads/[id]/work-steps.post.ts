import {
  defineEventHandler,
  getRouterParam,
  setResponseHeader,
  readBody,
  createError,
} from 'h3'
import { errorHandler } from '@/server/utils/error'
import { maybeAdvanceSerendipityNotebook } from '@/server/utils/serendipityNotebookRunner'
import {
  beginWorkRun,
  requireWorkThread,
} from '@/server/utils/serendipityWorkSteps'
import { parseWorkRequest } from '@/utils/serendipityWorkSteps'

export default defineEventHandler(async (event) => {
  setResponseHeader(event, 'Cache-Control', 'private, no-store')
  try {
    const id = Number(getRouterParam(event, 'id'))
    const userId = await requireWorkThread(event, id)
    const input = parseWorkRequest(await readBody(event))
    if (!input)
      throw createError({
        statusCode: 400,
        message: 'Write a request under 1,200 characters first.',
      })
    const result = await beginWorkRun(userId, id, input)
    if (result.run?.state === 'planning' || result.run?.state === 'active')
      void maybeAdvanceSerendipityNotebook()
    return { success: true, data: result }
  } catch (error) {
    const failure = errorHandler(error)
    event.node.res.statusCode = failure.statusCode || 500
    return {
      success: false,
      message:
        event.node.res.statusCode < 500
          ? failure.message
          : 'Work steps are unavailable.',
    }
  }
})
