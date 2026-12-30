// POST /api/chat-threads/:id/messages — send a text. Body: { content,
// requestId }. The text is saved as Delivered and a reply job is queued for
// the next art boundary; a resent requestId returns the same text.
import {
  createError,
  defineEventHandler,
  getRouterParam,
  setResponseHeader,
} from 'h3'
import prisma from '@/server/utils/prisma'
import { errorHandler } from '@/server/utils/error'
import {
  chatFriendEnabled,
  ensureReplyJob,
  findOwnThread,
  loadChatPartner,
  publicChatMessage,
  requireChatFriendUser,
  threadPartnerRef,
} from '@/server/utils/chatFriendService'
import { acceptChatPicture } from '@/server/utils/chatPictures'
import { viewerShowsMature } from '@/server/utils/contentAccess'
import { parseChatText } from '@/utils/chatFriend'
import { CHAT_PICTURE_ONLY_TEXT } from '@/utils/chatPicture'
import { readChatMessageBody } from '@/server/utils/chatMessageBody'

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
    const body = await readChatMessageBody(event)
    const pictureInput = body?.picture
    const input = parseChatText(
      pictureInput && body?.content === ''
        ? { ...body, content: CHAT_PICTURE_ONLY_TEXT }
        : body,
    )
    if (!input)
      throw createError({
        statusCode: 400,
        message: 'Texts need some words and must be under 1,200 characters.',
      })
    const existing = await prisma.chatMessage.findUnique({
      where: {
        threadId_clientId: { threadId: thread.id, clientId: input.requestId },
      },
      include: { picture: { select: { isMature: true } } },
    })
    if (existing) {
      if (existing.content !== input.content)
        throw createError({
          statusCode: 409,
          message: 'That request id already belongs to another text.',
        })
      return {
        success: true,
        data: { message: publicChatMessage(existing), created: false },
        statusCode: 200,
      }
    }
    const picture = await acceptChatPicture(
      pictureInput,
      {
        isAdmin: auth.isAdmin,
        eligible: viewerShowsMature(auth.user),
        responder: thread.responder,
      },
    )
    const recent = await prisma.chatMessage.count({
      where: {
        threadId: thread.id,
        sender: 'USER',
        createdAt: { gt: new Date(Date.now() - 1500) },
      },
    })
    if (recent)
      throw createError({
        statusCode: 429,
        message: 'Slow down a little between texts.',
      })
    const now = new Date()
    const message = await prisma.chatMessage.create({
      data: {
        threadId: thread.id,
        sender: 'USER',
        kind: 'TEXT',
        content: input.content,
        status: 'DELIVERED',
        clientId: input.requestId,
        createdAt: now,
        ...(picture ? { picture: { create: picture } } : {}),
      },
    })
    await prisma.chatThread.update({
      where: { id: thread.id },
      data: { lastMessageAt: now },
    })
    const queued = await ensureReplyJob(auth, thread, partner.system)
    const saved = await prisma.chatMessage.findUniqueOrThrow({
      where: { id: message.id },
      include: { picture: { select: { isMature: true } } },
    })
    event.node.res.statusCode = 201
    return {
      success: true,
      data: {
        message: publicChatMessage(saved),
        created: true,
        issue: queued.issue,
      },
      statusCode: 201,
    }
  } catch (error) {
    const handled = errorHandler(error)
    event.node.res.statusCode = handled.statusCode || 500
    return {
      success: false,
      message: handled.message || 'Could not send the text.',
      statusCode: event.node.res.statusCode,
    }
  }
})
