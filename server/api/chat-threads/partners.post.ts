// POST /api/chat-threads/partners — save a fresh partner the viewer designed
// (name, who they are, personality, how they text, how they look). It is a
// private CHATBOT owned by the viewer; mature only when they asked for it and
// may see mature content. Its avatar is drawn by a separate art request.
import {
  createError,
  defineEventHandler,
  readBody,
  setResponseHeader,
} from 'h3'
import { errorHandler } from '@/server/utils/error'
import {
  createFreshPartner,
  requireChatFriendUser,
} from '@/server/utils/chatFriendService'
import {
  FRESH_PARTNER_LIMIT,
  normalizeFreshPartner,
} from '@/utils/chatFriendPartners'

export default defineEventHandler(async (event) => {
  setResponseHeader(event, 'Cache-Control', 'private, no-store')
  try {
    const auth = await requireChatFriendUser(event)
    const input = normalizeFreshPartner(await readBody(event))
    if (!input)
      throw createError({
        statusCode: 400,
        message:
          'Give your partner a name and a line about who they are, and keep each field short.',
      })
    const partner = await createFreshPartner(auth, input)
    if (!partner)
      throw createError({
        statusCode: 409,
        message: `You already have ${FRESH_PARTNER_LIMIT} partners you designed.`,
      })
    return { success: true, data: { partner }, statusCode: 200 }
  } catch (error) {
    const handled = errorHandler(error)
    event.node.res.statusCode = handled.statusCode || 500
    return {
      success: false,
      message: handled.message || 'Could not save the new partner.',
      statusCode: event.node.res.statusCode,
    }
  }
})
