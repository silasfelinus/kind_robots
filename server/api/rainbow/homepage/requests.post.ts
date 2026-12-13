import { defineEventHandler, readBody, setHeader } from 'h3'
import { requireHumanOrRainbowApiUser } from '@/server/utils/authGuard'
import { errorHandler } from '@/server/utils/error'
import {
  canUseRainbowPageStudio,
  fileRainbowPageRequest,
} from '@/server/utils/rainbowPageQueue'

export default defineEventHandler(async (event) => {
  try {
    setHeader(event, 'Cache-Control', 'private, no-store')
    const auth = await requireHumanOrRainbowApiUser(event)
    const body = (await readBody<{ note?: unknown }>(event)) ?? {}
    const request = await fileRainbowPageRequest(
      auth.user.id,
      canUseRainbowPageStudio(auth),
      body.note,
    )
    event.node.res.statusCode = 201
    return { success: true, request }
  } catch (error) {
    const { message, statusCode } = errorHandler(error)
    event.node.res.statusCode = statusCode || 500
    return { success: false, message: message || 'Failed to send your note.' }
  }
})
