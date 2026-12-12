import { defineEventHandler, readBody, setHeader } from 'h3'
import { requireHumanOrRainbowApiUser } from '@/server/utils/authGuard'
import { errorHandler } from '@/server/utils/error'
import { revertRainbowPage } from '@/server/utils/rainbowPageQueue'

export default defineEventHandler(async (event) => {
  try {
    setHeader(event, 'Cache-Control', 'private, no-store')
    const auth = await requireHumanOrRainbowApiUser(event)
    const body = (await readBody<{ to?: unknown }>(event)) ?? {}
    return {
      success: true,
      ...(await revertRainbowPage(auth.user.id, body.to ?? 'previous')),
    }
  } catch (error) {
    const { message, statusCode } = errorHandler(error)
    event.node.res.statusCode = statusCode || 500
    return {
      success: false,
      message: message || 'Failed to restore that look.',
    }
  }
})
