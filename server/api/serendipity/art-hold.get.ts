import { defineEventHandler, setResponseHeader } from 'h3'
import { requireAdminApiUser } from '@/server/utils/authGuard'
import { chatArtHold } from '@/server/utils/chatArtHold'
import { errorHandler } from '@/server/utils/error'

export default defineEventHandler(async (event) => {
  setResponseHeader(event, 'Cache-Control', 'private, no-store')
  try {
    await requireAdminApiUser(event)
    return { success: true, data: await chatArtHold() }
  } catch (error) {
    const handled = errorHandler(error)
    event.node.res.statusCode = handled.statusCode || 500
    return {
      success: false,
      message: handled.message || 'Could not read the chat hold.',
      statusCode: event.node.res.statusCode,
    }
  }
})
