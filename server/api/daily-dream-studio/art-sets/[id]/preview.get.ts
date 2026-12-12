import {
  createError,
  defineEventHandler,
  getQuery,
  getRouterParam,
  setHeader,
} from 'h3'
import { errorHandler } from '~/server/utils/error'
import { requireDailyDreamMember } from '~/server/utils/dailyDreamRequests'
import { dailyDreamRequestId } from '~/server/utils/dailyDreamWorkerInput'
import { readDreamArtSetPreview } from '~/server/utils/dreamArtSetPreview'
import { parseDreamArtSetPreviewChunk } from '~/utils/dreamArtSetPreview'

export default defineEventHandler(async (event) => {
  setHeader(event, 'Cache-Control', 'private, no-store')
  try {
    const auth = await requireDailyDreamMember(event)
    const id = dailyDreamRequestId(getRouterParam(event, 'id'))
    let chunk
    try {
      chunk = parseDreamArtSetPreviewChunk(getQuery(event).chunk)
    } catch {
      throw createError({
        statusCode: 400,
        message: 'Invalid Art Set preview chunk.',
      })
    }
    return {
      success: true,
      data: await readDreamArtSetPreview(id, chunk, auth),
      statusCode: 200,
    }
  } catch (error: unknown) {
    const handled = errorHandler(error)
    event.node.res.statusCode = handled.statusCode || 500
    return { ...handled, data: null }
  }
})
