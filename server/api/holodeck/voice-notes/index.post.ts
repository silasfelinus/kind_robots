// POST /api/holodeck/voice-notes — save a voice note from the Holodeck tablet
// as its own conversation and queue its answer. Body: { companion, content,
// requestId, picture? }. Administrators only; a resent requestId returns the same note.
import {
  createError,
  defineEventHandler,
  readBody,
  setResponseHeader,
} from 'h3'
import { errorHandler } from '@/server/utils/error'
import { requireVoiceNoteUser, saveVoiceNote } from '@/server/utils/voiceNotes'
import { parseVoiceNote } from '@/utils/voiceNote'

export default defineEventHandler(async (event) => {
  setResponseHeader(event, 'Cache-Control', 'private, no-store')
  try {
    const auth = await requireVoiceNoteUser(event)
    const { picture, ...body } = ((await readBody(event)) ?? {}) as Record<
      string,
      unknown
    >
    const input = parseVoiceNote(body)
    if (!input)
      throw createError({
        statusCode: 400,
        message: 'A voice note needs some words, under 6,000 characters.',
      })
    const data = await saveVoiceNote(auth, input, picture)
    event.node.res.statusCode = data.created ? 201 : 200
    return { success: true, data, statusCode: event.node.res.statusCode }
  } catch (error) {
    const handled = errorHandler(error)
    event.node.res.statusCode = handled.statusCode || 500
    return {
      success: false,
      message: handled.message || 'Could not save the voice note.',
      statusCode: event.node.res.statusCode,
    }
  }
})
