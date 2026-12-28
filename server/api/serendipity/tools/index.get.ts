import { defineEventHandler, setResponseHeader } from 'h3'
import { requireVoiceSettingUser } from '@/server/utils/characterVoiceSettings'
import { serendipityToolHealth } from '@/server/utils/serendipityTools'
import { errorHandler } from '@/server/utils/error'

export default defineEventHandler(async (event) => {
  setResponseHeader(event, 'Cache-Control', 'private, no-store')
  try {
    const auth = await requireVoiceSettingUser(event)
    return {
      success: true,
      data: {
        userId: auth.user.id,
        tools: await serendipityToolHealth({
          userId: auth.user.id,
          isAdmin: auth.isAdmin,
        }),
      },
    }
  } catch (error) {
    const handled = errorHandler(error)
    event.node.res.statusCode = handled.statusCode || 500
    return { success: false, message: 'Connection status is unavailable.' }
  }
})
