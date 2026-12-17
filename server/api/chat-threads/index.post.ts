// POST /api/chat-threads — open (or reopen) the viewer's thread with a
// preset bot or a Character. Body: { partnerKind, partnerId }.
import {
  createError,
  defineEventHandler,
  readBody,
  setResponseHeader,
} from 'h3'
import prisma from '@/server/utils/prisma'
import { errorHandler } from '@/server/utils/error'
import {
  loadChatPartner,
  requireChatFriendUser,
} from '@/server/utils/chatFriendService'
import { parsePartnerRef, partnerKey } from '@/utils/chatFriend'

export default defineEventHandler(async (event) => {
  setResponseHeader(event, 'Cache-Control', 'private, no-store')
  try {
    const auth = await requireChatFriendUser(event)
    const ref = parsePartnerRef(await readBody(event))
    if (!ref)
      throw createError({ statusCode: 400, message: 'Pick a chat partner.' })
    const partner = await loadChatPartner(auth, ref.kind, ref.id)
    if (!partner)
      throw createError({ statusCode: 404, message: 'Chat partner not found.' })
    const key = partnerKey(ref.kind, ref.id)
    const existing = await prisma.chatThread.findUnique({
      where: { userId_partnerKey: { userId: auth.user.id, partnerKey: key } },
    })
    if (existing?.passedAt)
      await prisma.chatThread.update({
        where: { id: existing.id },
        data: { passedAt: null },
      })
    const thread =
      existing ??
      (await prisma.chatThread
        .create({
          data: {
            userId: auth.user.id,
            partnerKey: key,
            partnerKind: ref.kind,
            botId: ref.kind === 'BOT' ? ref.id : null,
            characterId: ref.kind === 'CHARACTER' ? ref.id : null,
          },
        })
        .catch(async (error: { code?: string }) => {
          if (error?.code !== 'P2002') throw error
          return prisma.chatThread.findUniqueOrThrow({
            where: {
              userId_partnerKey: { userId: auth.user.id, partnerKey: key },
            },
          })
        }))
    const opener = partner.openers.length
      ? partner.openers[thread.id % partner.openers.length]
      : null
    if (!existing && opener && !thread.muteFirstTexts) {
      const now = new Date()
      await prisma.$transaction([
        prisma.chatMessage.create({
          data: {
            threadId: thread.id,
            sender: 'PARTNER',
            content: opener,
            status: 'DONE',
            readByUserAt: now,
          },
        }),
        prisma.chatThread.update({
          where: { id: thread.id },
          data: { lastMessageAt: now },
        }),
      ])
    }
    event.node.res.statusCode = existing ? 200 : 201
    return {
      success: true,
      data: { threadId: thread.id, created: !existing },
      statusCode: event.node.res.statusCode,
    }
  } catch (error) {
    const handled = errorHandler(error)
    event.node.res.statusCode = handled.statusCode || 500
    return {
      success: false,
      message: handled.message || 'Could not open the chat.',
      statusCode: event.node.res.statusCode,
    }
  }
})
