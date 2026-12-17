// POST /api/chat-threads/:id/drift — someone new walks in now. The new
// Character gets the end of this conversation as a handoff and texts first
// in a chat of their own.
import {
  createError,
  defineEventHandler,
  getRouterParam,
  setResponseHeader,
} from 'h3'
import { errorHandler } from '@/server/utils/error'
import {
  chatFriendEnabled,
  findOwnThread,
  loadChatPartner,
  requireChatFriendUser,
  threadPartnerRef,
} from '@/server/utils/chatFriendService'
import { walkIn } from '@/server/utils/chatFriendEncounterService'

export default defineEventHandler(async (event) => {
  setResponseHeader(event, 'Cache-Control', 'private, no-store')
  try {
    const auth = await requireChatFriendUser(event)
    if (!(await chatFriendEnabled()))
      throw createError({
        statusCode: 409,
        message: 'Chat is resting right now.',
      })
    const thread = await findOwnThread(
      auth,
      Number(getRouterParam(event, 'id')),
    )
    const ref = thread ? threadPartnerRef(thread) : null
    const partner = ref ? await loadChatPartner(auth, ref.kind, ref.id) : null
    if (!thread || !partner)
      throw createError({ statusCode: 404, message: 'Chat not found.' })
    if (thread.origin === 'CROSSOVER')
      throw createError({
        statusCode: 409,
        message: 'Nobody else can walk into a crossover.',
      })
    const walked = await walkIn(auth, thread, partner.card, null)
    if (!walked)
      throw createError({
        statusCode: 404,
        message: 'Nobody new is around to walk in right now.',
      })
    event.node.res.statusCode = 201
    return { success: true, data: walked, statusCode: 201 }
  } catch (error) {
    const handled = errorHandler(error)
    event.node.res.statusCode = handled.statusCode || 500
    return {
      success: false,
      message: handled.message || 'Nobody could walk in.',
      statusCode: event.node.res.statusCode,
    }
  }
})
