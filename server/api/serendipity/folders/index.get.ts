// GET /api/serendipity/folders — the drives and shares of this
// administrator's home computer, and what Serendipity may do there
// (serendipity/t-067).
import { createError, defineEventHandler, setResponseHeader } from 'h3'
import { requireVoiceSettingUser } from '@/server/utils/characterVoiceSettings'
import { errorHandler } from '@/server/utils/error'
import { computerElsewhere, folderHosts } from '@/server/utils/serendipityHost'

export default defineEventHandler(async (event) => {
  setResponseHeader(event, 'Cache-Control', 'private, no-store')
  try {
    const auth = await requireVoiceSettingUser(event)
    if (!auth.isAdmin)
      throw createError({ statusCode: 403, message: 'Admin access required.' })
    const hosts = await folderHosts(auth.user.id)
    return {
      success: true,
      data: {
        userId: auth.user.id,
        hosts,
        elsewhere: hosts.length ? null : await computerElsewhere(auth.user.id),
      },
    }
  } catch (error) {
    const handled = errorHandler(error)
    event.node.res.statusCode = handled.statusCode || 500
    return { success: false, message: 'The folders are unavailable.' }
  }
})
