import { defineEventHandler, getRouterParam, setHeader } from 'h3'
import { requireHumanOrRainbowApiUser } from '@/server/utils/authGuard'
import { errorHandler } from '@/server/utils/error'
import {
  cancelRainbowPageRequest,
  parseRainbowPageRequestId,
} from '@/server/utils/rainbowPageQueue'

export default defineEventHandler(async (event) => {
  try {
    setHeader(event, 'Cache-Control', 'private, no-store')
    const auth = await requireHumanOrRainbowApiUser(event)
    const id = parseRainbowPageRequestId(getRouterParam(event, 'id'))
    return {
      success: true,
      request: await cancelRainbowPageRequest(auth.user.id, id),
    }
  } catch (error) {
    const { message, statusCode } = errorHandler(error)
    event.node.res.statusCode = statusCode || 500
    return { success: false, message: message || 'Failed to cancel your note.' }
  }
})
