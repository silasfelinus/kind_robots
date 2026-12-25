import {
  createError,
  defineEventHandler,
  getQuery,
  setResponseHeader,
} from 'h3'
import { requireVoiceSettingUser } from '@/server/utils/characterVoiceSettings'
import { errorHandler } from '@/server/utils/error'
import { maybeAdvanceSerendipityNotebook } from '@/server/utils/serendipityNotebookRunner'
import { readNotebook } from '@/server/utils/serendipityNotes'

export default defineEventHandler(async (event) => {
  setResponseHeader(event, 'Cache-Control', 'private, no-store')
  try {
    const { user } = await requireVoiceSettingUser(event)
    const { before } = getQuery(event)
    if (
      before !== undefined &&
      (typeof before !== 'string' || !/^[1-9]\d{0,9}$/.test(before))
    )
      throw createError({ statusCode: 400, message: 'Invalid notebook page.' })
    void maybeAdvanceSerendipityNotebook()
    return {
      success: true,
      data: await readNotebook(user.id, before ? Number(before) : null),
    }
  } catch (error) {
    const handled = errorHandler(error)
    event.node.res.statusCode = handled.statusCode || 500
    return { success: false, message: 'Your notebook is unavailable.' }
  }
})
