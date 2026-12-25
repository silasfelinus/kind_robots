import {
  createError,
  defineEventHandler,
  readBody,
  setResponseHeader,
} from 'h3'
import { requireVoiceSettingUser } from '@/server/utils/characterVoiceSettings'
import { errorHandler } from '@/server/utils/error'
import { maybeAdvanceSerendipityNotebook } from '@/server/utils/serendipityNotebookRunner'
import { createNote } from '@/server/utils/serendipityNotes'
import { parseNoteRequest } from '@/utils/serendipityNotebook'

export default defineEventHandler(async (event) => {
  setResponseHeader(event, 'Cache-Control', 'private, no-store')
  try {
    const { user } = await requireVoiceSettingUser(event)
    const input = parseNoteRequest(await readBody(event))
    if (!input)
      throw createError({
        statusCode: 400,
        message: 'Write a note of up to 80 lines first.',
      })
    const { note, created } = await createNote(user.id, input)
    void maybeAdvanceSerendipityNotebook()
    event.node.res.statusCode = created ? 201 : 200
    return { success: true, data: { userId: user.id, note } }
  } catch (error) {
    const handled = errorHandler(error)
    event.node.res.statusCode = handled.statusCode || 500
    return {
      success: false,
      message:
        event.node.res.statusCode < 500
          ? handled.message
          : 'Your note was not saved. Try again.',
    }
  }
})
