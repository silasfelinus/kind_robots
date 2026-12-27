import {
  createError,
  defineEventHandler,
  readBody,
  setResponseHeader,
} from 'h3'
import { requireVoiceSettingUser } from '@/server/utils/characterVoiceSettings'
import { errorHandler } from '@/server/utils/error'
import { maybeAdvanceSerendipityNotebook } from '@/server/utils/serendipityNotebookRunner'
import {
  createNote,
  importNotebookVoiceNote,
} from '@/server/utils/serendipityNotes'
import {
  parseNoteRequest,
  parseNotebookVoiceImport,
} from '@/utils/serendipityNotebook'

export default defineEventHandler(async (event) => {
  setResponseHeader(event, 'Cache-Control', 'private, no-store')
  try {
    const auth = await requireVoiceSettingUser(event)
    const { user } = auth
    const body = await readBody(event)
    const voiceThreadId = parseNotebookVoiceImport(body)
    const input = parseNoteRequest(body)
    if (!input && voiceThreadId === null)
      throw createError({
        statusCode: 400,
        message: 'Write a note of up to 80 lines first.',
      })
    const { note, created } = input
      ? await createNote(user.id, input)
      : await importNotebookVoiceNote(auth, voiceThreadId!)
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
