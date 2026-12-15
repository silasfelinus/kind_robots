// POST /api/chat-threads/control — switch Chat Friend on or off (admin).
import {
  createError,
  defineEventHandler,
  readBody,
  setResponseHeader,
} from 'h3'
import { errorHandler } from '@/server/utils/error'
import {
  requireChatFriendUser,
  setChatFriendEnabled,
} from '@/server/utils/chatFriendService'

export default defineEventHandler(async (event) => {
  setResponseHeader(event, 'Cache-Control', 'private, no-store')
  try {
    const auth = await requireChatFriendUser(event)
    if (!auth.isAdmin)
      throw createError({ statusCode: 403, message: 'Admin access required.' })
    const body = (await readBody(event)) as { enabled?: unknown } | null
    if (typeof body?.enabled !== 'boolean')
      throw createError({
        statusCode: 400,
        message: 'enabled must be true or false.',
      })
    const enabled = await setChatFriendEnabled(
      body.enabled,
      auth.user.username || String(auth.user.id),
    )
    return {
      success: true,
      data: { enabled, canSwitch: true },
      statusCode: 200,
    }
  } catch (error) {
    const handled = errorHandler(error)
    event.node.res.statusCode = handled.statusCode || 500
    return {
      success: false,
      message: handled.message || 'Could not change the Chat Friend switch.',
      statusCode: event.node.res.statusCode,
    }
  }
})
