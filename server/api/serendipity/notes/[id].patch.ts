import {
  createError,
  defineEventHandler,
  getRouterParam,
  readBody,
  setResponseHeader,
} from 'h3'
import { requireVoiceSettingUser } from '@/server/utils/characterVoiceSettings'
import { errorHandler } from '@/server/utils/error'
import { maybeAdvanceSerendipityNotebook } from '@/server/utils/serendipityNotebookRunner'
import { changeNote } from '@/server/utils/serendipityNotes'

export default defineEventHandler(async (event) => {
  setResponseHeader(event, 'Cache-Control', 'private, no-store')
  try {
    const { user } = await requireVoiceSettingUser(event)
    const id = getRouterParam(event, 'id') ?? ''
    const body = await readBody<{ action?: unknown } | null>(event)
    const action = body?.action
    if (
      !/^[1-9]\d{0,9}$/.test(id) ||
      (action !== 'archive' && action !== 'retry')
    )
      throw createError({ statusCode: 400, message: 'Invalid note change.' })
    const note = await changeNote(user.id, Number(id), action)
    void maybeAdvanceSerendipityNotebook()
    return { success: true, data: { userId: user.id, note } }
  } catch (error) {
    const handled = errorHandler(error)
    event.node.res.statusCode = handled.statusCode || 500
    return {
      success: false,
      message:
        event.node.res.statusCode < 500
          ? handled.message
          : 'The change was not saved. Try again.',
    }
  }
})
