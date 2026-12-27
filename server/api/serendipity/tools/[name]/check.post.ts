import {
  createError,
  defineEventHandler,
  getRouterParam,
  setResponseHeader,
} from 'h3'
import { requireVoiceSettingUser } from '@/server/utils/characterVoiceSettings'
import { checkSerendipityTool } from '@/server/utils/serendipityTools'
import { errorHandler } from '@/server/utils/error'

export default defineEventHandler(async (event) => {
  setResponseHeader(event, 'Cache-Control', 'private, no-store')
  try {
    const auth = await requireVoiceSettingUser(event)
    const name = getRouterParam(event, 'name') ?? ''
    const tool = await checkSerendipityTool(name, {
      userId: auth.user.id,
      isAdmin: auth.isAdmin,
    })
    if (!tool)
      throw createError({ statusCode: 404, message: 'Tool not available.' })
    const current = await requireVoiceSettingUser(event)
    if (
      current.user.id !== auth.user.id ||
      current.isAdmin !== auth.isAdmin
    )
      throw createError({ statusCode: 403, message: 'Access changed.' })
    return { success: true, data: { userId: auth.user.id, tool } }
  } catch (error) {
    const handled = errorHandler(error)
    event.node.res.statusCode = handled.statusCode || 500
    return { success: false, message: 'Connection check is unavailable.' }
  }
})

