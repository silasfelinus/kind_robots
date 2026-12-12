import { defineEventHandler, getRouterParam, readBody, setHeader } from 'h3'
import { errorHandler } from '@/server/utils/error'
import {
  applyRainbowPageRequest,
  parseRainbowPageRequestId,
  requireRainbowPageWorker,
  type RainbowPageApplyInput,
} from '@/server/utils/rainbowPageQueue'

export default defineEventHandler(async (event) => {
  try {
    setHeader(event, 'Cache-Control', 'private, no-store')
    const worker = await requireRainbowPageWorker(event)
    const id = parseRainbowPageRequestId(getRouterParam(event, 'id'))
    const body = (await readBody<RainbowPageApplyInput>(event)) ?? {}
    return {
      success: true,
      data: await applyRainbowPageRequest(worker, id, body),
    }
  } catch (error) {
    const { message, statusCode } = errorHandler(error)
    event.node.res.statusCode = statusCode || 500
    return {
      success: false,
      message: message || 'Failed to apply the page style.',
    }
  }
})
