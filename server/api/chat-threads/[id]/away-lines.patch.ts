// PATCH /api/chat-threads/:id/away-lines — admin edit of the thread
// partner's in-character "busy, will text back" lines. Body: { lines }.
// An empty list goes back to the shared default lines.
import {
  createError,
  defineEventHandler,
  getRouterParam,
  readBody,
  setResponseHeader,
} from 'h3'
import { errorHandler } from '@/server/utils/error'
import {
  findOwnThread,
  requireChatFriendUser,
  setPartnerAwayLines,
  threadPartnerRef,
} from '@/server/utils/chatFriendService'
import { normalizeAwayLines } from '@/utils/chatFriend'

export default defineEventHandler(async (event) => {
  setResponseHeader(event, 'Cache-Control', 'private, no-store')
  try {
    const auth = await requireChatFriendUser(event)
    if (!auth.isAdmin)
      throw createError({
        statusCode: 403,
        message: 'Only an admin can edit away lines.',
      })
    const thread = await findOwnThread(
      auth,
      Number(getRouterParam(event, 'id')),
    )
    const ref = thread ? threadPartnerRef(thread) : null
    if (!thread || !ref || ref.kind === 'FORUM_BOT')
      throw createError({ statusCode: 404, message: 'Chat not found.' })
    const body = (await readBody(event)) as { lines?: unknown } | null
    const lines = normalizeAwayLines(body?.lines)
    if (!lines)
      throw createError({
        statusCode: 400,
        message: 'Send up to 8 away lines of 120 characters or fewer.',
      })
    await setPartnerAwayLines(ref.kind, ref.id, lines)
    return { success: true, data: { awayLines: lines }, statusCode: 200 }
  } catch (error) {
    const handled = errorHandler(error)
    event.node.res.statusCode = handled.statusCode || 500
    return {
      success: false,
      message: handled.message || 'Could not save the away lines.',
      statusCode: event.node.res.statusCode,
    }
  }
})
