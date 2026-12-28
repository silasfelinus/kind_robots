// POST /api/chat-threads — open (or reopen) the viewer's thread with a
// preset bot, a Character or a Rainbow bot. Body: { partnerKind, partnerId }.
// A Rainbow bot that is a character's creative profile opens the character.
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
import { characterBehindBot } from '@/server/utils/chatForumBots'
import {
  chatPartnerColumns,
  parsePartnerRef,
  partnerKey,
} from '@/utils/chatFriend'
import {
  namedChatThreadKey,
  parseNamedChatThread,
} from '@/utils/chatThreadProject'
import { projectForChatThread } from '@/server/utils/chatThreadProject'

export default defineEventHandler(async (event) => {
  setResponseHeader(event, 'Cache-Control', 'private, no-store')
  try {
    const auth = await requireChatFriendUser(event)
    const body: unknown = await readBody(event)
    const asked = parsePartnerRef(body)
    const ref =
      (asked?.kind === 'FORUM_BOT' &&
        (await characterBehindBot(auth, asked.id))) ||
      asked
    const named = parseNamedChatThread(body)
    if (!ref)
      throw createError({ statusCode: 400, message: 'Pick a chat partner.' })
    if (named.kind === 'invalid')
      throw createError({
        statusCode: 400,
        message:
          'Choose a valid thread name or leave it blank, and choose a valid project.',
      })
    const partner = await loadChatPartner(auth, ref.kind, ref.id)
    if (!partner)
      throw createError({ statusCode: 404, message: 'Chat partner not found.' })
    if (named.kind === 'named') {
      const projectId = named.projectSlug
        ? await projectForChatThread(auth, named.projectSlug)
        : null
      const identity = {
        userId: auth.user.id,
        partnerKey: namedChatThreadKey(ref.kind, ref.id, named.nonce),
      }
      const participant = {
        partnerKind: ref.kind,
        ...chatPartnerColumns(ref.kind, ref.id),
      }
      let created = true
      const thread = await prisma.chatThread
        .create({
          data: {
            ...identity,
            ...participant,
            title: named.title,
            projectId,
            muteFirstTexts: true,
          },
        })
        .catch(async (error: { code?: string }) => {
          if (error?.code !== 'P2002') throw error
          created = false
          return prisma.chatThread.findUniqueOrThrow({
            where: { userId_partnerKey: identity },
          })
        })
      if (
        thread.partnerKind !== participant.partnerKind ||
        thread.botId !== participant.botId ||
        thread.characterId !== participant.characterId ||
        thread.forumBotId !== participant.forumBotId ||
        (named.title !== null && thread.title !== named.title) ||
        thread.projectId !== projectId
      )
        throw createError({
          statusCode: 409,
          message: 'That conversation request was already used.',
        })
      event.node.res.statusCode = created ? 201 : 200
      return {
        success: true,
        data: { threadId: thread.id, created },
        statusCode: event.node.res.statusCode,
      }
    }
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
            ...chatPartnerColumns(ref.kind, ref.id),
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
