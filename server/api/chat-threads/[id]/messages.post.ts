// POST /api/chat-threads/:id/messages — send a text. Body: { content,
// requestId, picture? }, or a form with the same and a file. The text is saved as Delivered and a reply job is queued for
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
  CHAT_MESSAGE_EXTRAS,
  ensureReplyJob,
  findOwnThread,
  loadChatPartner,
  publicChatMessage,
  requireChatFriendUser,
  threadPartnerRef,
} from '@/server/utils/chatFriendService'
import { acceptChatFile, removeChatFiles } from '@/server/utils/chatFileFolder'
import { keepChatFile } from '@/server/utils/chatFiles'
import { acceptChatPicture } from '@/server/utils/chatPictures'
import { viewerShowsMature } from '@/server/utils/contentAccess'
import { CHAT_FILE_ONLY_TEXT } from '@/utils/chatFile'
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
    const body = await readChatMessageBody(event, {
      mayAttachFiles: auth.isAdmin,
    })
    const eligible = viewerShowsMature(auth.user)
    const pictureInput = body?.picture
    const input = parseChatText(
      (pictureInput || body?.file) && body?.content === ''
        ? {
            ...body,
            content: body.file ? CHAT_FILE_ONLY_TEXT : CHAT_PICTURE_ONLY_TEXT,
          }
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
      include: CHAT_MESSAGE_EXTRAS,
    })
    if (existing) {
      if (existing.content !== input.content)
        throw createError({
          statusCode: 409,
          message: 'That request id already belongs to another text.',
        })
      return {
        success: true,
        data: {
          message: publicChatMessage(existing, eligible),
          created: false,
        },
        statusCode: 200,
      }
    }
    const picture = await acceptChatPicture(pictureInput, {
      isAdmin: auth.isAdmin,
      eligible,
      responder: thread.responder,
    })
    const file = acceptChatFile(body?.file, { isAdmin: auth.isAdmin, eligible })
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
    const attachment = file ? await keepChatFile(auth.user.id, file) : null
    const message = await prisma.chatMessage
      .create({
        data: {
          threadId: thread.id,
          sender: 'USER',
          kind: 'TEXT',
          content: input.content,
          status: 'DELIVERED',
          clientId: input.requestId,
          createdAt: now,
          ...(picture ? { picture: { create: picture } } : {}),
          ...(attachment ? { attachment: { create: attachment } } : {}),
        },
      })
      .catch(async (error) => {
        if (attachment) await removeChatFiles([attachment.storageKey])
        throw error
      })
    await prisma.chatThread.update({
      where: { id: thread.id },
      data: { lastMessageAt: now },
    })
    const queued = await ensureReplyJob(auth, thread, partner.system)
    const saved = await prisma.chatMessage.findUniqueOrThrow({
      where: { id: message.id },
      include: CHAT_MESSAGE_EXTRAS,
    })
    event.node.res.statusCode = 201
    return {
      success: true,
      data: {
        message: publicChatMessage(saved, eligible),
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
