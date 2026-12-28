// POST /api/serendipity/folders/browse — the folders inside one folder on the
// home computer, so that its owner can pick one for full access
// (serendipity/t-067). The names come from the computer as they are now and
// are not kept here. A signed-in administrator only.
import {
  createError,
  defineEventHandler,
  readBody,
  setResponseHeader,
} from 'h3'
import { requireVoiceSettingUser } from '@/server/utils/characterVoiceSettings'
import { errorHandler } from '@/server/utils/error'
import { browseHost } from '@/server/utils/serendipityHost'
import { cleanSpot } from '@/utils/serendipityFolders'

export default defineEventHandler(async (event) => {
  setResponseHeader(event, 'Cache-Control', 'private, no-store')
  try {
    const auth = await requireVoiceSettingUser(event)
    if (!auth.isAdmin)
      throw createError({ statusCode: 403, message: 'Admin access required.' })
    const body = await readBody<{ host?: unknown; spot?: unknown }>(event)
    const spot = cleanSpot(body?.spot)
    if (typeof body?.host !== 'string' || !spot)
      throw createError({ statusCode: 400, message: 'Invalid folder.' })
    return {
      success: true,
      data: {
        userId: auth.user.id,
        spot,
        ...(await browseHost(auth.user.id, body.host, spot)),
      },
    }
  } catch (error) {
    const handled = errorHandler(error)
    event.node.res.statusCode = handled.statusCode || 500
    return { success: false, message: 'That folder can’t be shown right now.' }
  }
})
