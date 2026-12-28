// GET /api/serendipity/folders — the folders the home computer offers this
// administrator, and which of them are open (serendipity/t-067).
import { createError, defineEventHandler, setResponseHeader } from 'h3'
import { requireVoiceSettingUser } from '@/server/utils/characterVoiceSettings'
import { errorHandler } from '@/server/utils/error'
import { folderHosts } from '@/server/utils/serendipityHost'

export default defineEventHandler(async (event) => {
  setResponseHeader(event, 'Cache-Control', 'private, no-store')
  try {
    const auth = await requireVoiceSettingUser(event)
    if (!auth.isAdmin)
      throw createError({ statusCode: 403, message: 'Admin access required.' })
    return {
      success: true,
      data: {
        userId: auth.user.id,
        hosts: await folderHosts(auth.user.id),
      },
    }
  } catch (error) {
    const handled = errorHandler(error)
    event.node.res.statusCode = handled.statusCode || 500
    return { success: false, message: 'The folders are unavailable.' }
  }
})
