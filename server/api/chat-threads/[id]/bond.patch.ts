// PATCH /api/chat-threads/:id/bond — change what a partner calls the viewer
// or rewrite its summary of past chats. Body: any of { nickname, summary };
// an empty string clears either.
import {
  createError,
  defineEventHandler,
  getRouterParam,
  readBody,
  setResponseHeader,
} from 'h3'
import prisma from '@/server/utils/prisma'
import { errorHandler } from '@/server/utils/error'
import {
  findOwnThread,
  requireChatFriendUser,
} from '@/server/utils/chatFriendService'
import { ensureBond, publicBond } from '@/server/utils/chatFriendMemoryService'
import { cleanNickname, cleanSummary } from '@/utils/chatFriendMemory'

export default defineEventHandler(async (event) => {
  setResponseHeader(event, 'Cache-Control', 'private, no-store')
  try {
    const auth = await requireChatFriendUser(event)
    const thread = await findOwnThread(
      auth,
      Number(getRouterParam(event, 'id')),
    )
    if (!thread)
      throw createError({ statusCode: 404, message: 'Chat not found.' })
    const body = (await readBody(event)) as Record<string, unknown> | null
    const data: { nickname?: string | null; rollingSummary?: string | null } =
      {}
    if (typeof body?.nickname === 'string')
      data.nickname = cleanNickname(body.nickname)
    if (typeof body?.summary === 'string')
      data.rollingSummary = cleanSummary(body.summary)
    if (!Object.keys(data).length)
      throw createError({
        statusCode: 400,
        message: 'Send a nickname or a summary.',
      })
    const bond = await ensureBond(thread)
    const updated = await prisma.partnerBond.update({
      where: { id: bond.id },
      data,
    })
    return {
      success: true,
      data: { bond: publicBond(updated, thread.muteFirstTexts) },
      statusCode: 200,
    }
  } catch (error) {
    const handled = errorHandler(error)
    event.node.res.statusCode = handled.statusCode || 500
    return {
      success: false,
      message: handled.message || 'Could not save that.',
      statusCode: event.node.res.statusCode,
    }
  }
})
