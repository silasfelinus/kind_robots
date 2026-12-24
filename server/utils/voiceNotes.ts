// server/utils/voiceNotes.ts
//
// Voice notes from the Holodeck tablet (utils/voiceNote.ts). A note is saved as
// its own ChatThread with one USER text, and its answer is queued at once. The
// note is something the administrator just asked for, so it is answered even
// while texting as a whole is resting, like the Talk card in the Holodeck.
import { createError, type H3Event } from 'h3'
import prisma from './prisma'
import { acceptChatPicture } from './chatPictures'
import {
  companionBotId,
  ensureReplyJob,
  loadChatPartner,
  requireChatFriendUser,
} from './chatFriendService'
import { requireWalkthroughOwner } from './holodeckWalkthrough'
import { viewerShowsMature } from './contentAccess'
import { namedChatThreadKey } from '@/utils/chatThreadProject'
import {
  VOICE_NOTE_ORIGIN,
  voiceNoteNonce,
  voiceNoteTitle,
  type VoiceNoteInput,
} from '@/utils/voiceNote'

/** Only a signed-in administrator's own session: no keys, guests or family. */
export async function requireVoiceNoteUser(event: H3Event) {
  await requireWalkthroughOwner(event)
  return requireChatFriendUser(event)
}

type VoiceNoteAuth = Awaited<ReturnType<typeof requireVoiceNoteUser>>

export async function saveVoiceNote(
  auth: VoiceNoteAuth,
  input: VoiceNoteInput,
  sent?: unknown,
) {
  if (input.companion === 'sabrina' && !viewerShowsMature(auth.user))
    throw createError({
      statusCode: 403,
      message: 'That companion is not available to this account.',
    })
  const botId = await companionBotId(input.companion)
  const partner = await loadChatPartner(auth, 'BOT', botId)
  if (!partner)
    throw createError({
      statusCode: 403,
      message: 'That companion is not available to this account.',
    })
  const identity = {
    userId: auth.user.id,
    partnerKey: namedChatThreadKey(
      'BOT',
      botId,
      voiceNoteNonce(input.requestId),
    ),
  }
  const picture = await acceptChatPicture(sent, {
    isAdmin: auth.isAdmin,
    eligible: viewerShowsMature(auth.user),
  })
  const now = new Date()
  let created = true
  const thread = await prisma.chatThread
    .create({
      data: {
        ...identity,
        partnerKind: 'BOT',
        botId,
        origin: VOICE_NOTE_ORIGIN,
        title: voiceNoteTitle(input.content),
        muteFirstTexts: true,
        lastMessageAt: now,
        messages: {
          create: {
            sender: 'USER',
            kind: 'TEXT',
            content: input.content,
            status: 'DELIVERED',
            clientId: input.requestId,
            createdAt: now,
            ...(picture ? { picture: { create: picture } } : {}),
          },
        },
      },
    })
    .catch(async (error: { code?: string }) => {
      if (error?.code !== 'P2002') throw error
      created = false
      return prisma.chatThread.findUniqueOrThrow({
        where: { userId_partnerKey: identity },
      })
    })
  if (!created) {
    const first = await prisma.chatMessage.findUnique({
      where: {
        threadId_clientId: { threadId: thread.id, clientId: input.requestId },
      },
      select: { content: true },
    })
    if (first?.content !== input.content)
      throw createError({
        statusCode: 409,
        message: 'That voice note was already saved with other words.',
      })
  }
  const queued = await ensureReplyJob(auth, thread, partner.system)
  return {
    threadId: thread.id,
    title: thread.title,
    created,
    issue: queued.issue,
  }
}
