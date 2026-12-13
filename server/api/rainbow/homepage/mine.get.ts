import { defineEventHandler, setHeader } from 'h3'
import { requireHumanOrRainbowApiUser } from '@/server/utils/authGuard'
import { errorHandler } from '@/server/utils/error'
import {
  canUseRainbowPageStudio,
  getOwnerRainbowPage,
} from '@/server/utils/rainbowPageQueue'

export default defineEventHandler(async (event) => {
  try {
    setHeader(event, 'Cache-Control', 'private, no-store')
    const auth = await requireHumanOrRainbowApiUser(event)
    return {
      success: true,
      ...(await getOwnerRainbowPage(
        auth.user.id,
        canUseRainbowPageStudio(auth),
      )),
    }
  } catch (error) {
    const { message, statusCode } = errorHandler(error)
    event.node.res.statusCode = statusCode || 500
    return {
      success: false,
      message: message || 'Failed to load your page style.',
    }
  }
})
