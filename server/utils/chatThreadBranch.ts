// server/utils/chatThreadBranch.ts
//
// One text in a viewer's own thread: its reaction, how it was written, and a
// new thread that carries on from it. The new thread gets copies of the texts
// up to that reply, and the original is left as it is.
import prisma from './prisma'
import { openTextJobRequest, openTextJobResult } from './sealedJob'
import type { requireChatFriendUser } from './chatFriendService'
import { CHAT_CALL_TURN_KIND } from '@/utils/chatFriendCall'
import type { ChatPartnerKind } from '@/utils/chatFriend'
import { namedChatThreadKey } from '@/utils/chatThreadProject'
import { isUnnamedThread } from '@/utils/chatThreadTitle'
import {
  NO_REPLY_DETAILS,
  replyDetailsFromJob,
  type ChatReplyDetails,
} from '@/utils/chatReplyDetails'
import { VOICE_NOTE_ORIGIN } from '@/utils/voiceNote'

type ChatAuth = Awaited<ReturnType<typeof requireChatFriendUser>>
type OwnThread = NonNullable<
  Awaited<ReturnType<typeof prisma.chatThread.findFirst>>
>

export const CHAT_BRANCH_KIND = 'BRANCH'
const BRANCH_TEXTS = 200

export async function findThreadText(threadId: number, id: number) {
  if (!Number.isSafeInteger(id) || id <= 0) return null
  return prisma.chatMessage.findFirst({ where: { id, threadId } })
}

/** The viewer's text a partner text answered. A reply split into several
 * texts is linked on the first one only. */
async function answeredText(message: {
  id: number
  threadId: number
  replyToId: number | null
}) {
  if (message.replyToId)
    return prisma.chatMessage.findUnique({ where: { id: message.replyToId } })
  const before = await prisma.chatMessage.findMany({
    where: { threadId: message.threadId, id: { lt: message.id } },
    orderBy: { id: 'desc' },
    take: 3,
    select: { sender: true, replyToId: true, createdAt: true },
  })
  for (const row of before) {
    if (row.sender !== 'PARTNER') return null
    if (row.replyToId)
      return prisma.chatMessage.findUnique({ where: { id: row.replyToId } })
  }
  return null
}

export async function replyDetails(
  auth: ChatAuth,
  copy: { id: number; sourceMessageId: number | null },
): Promise<ChatReplyDetails> {
  const message = await prisma.chatMessage.findFirst({
    where: {
      id: copy.sourceMessageId ?? copy.id,
      sender: 'PARTNER',
      thread: { userId: auth.user.id },
    },
  })
  const answered = message ? await answeredText(message) : null
  if (!answered) return NO_REPLY_DETAILS
  if (!answered.textJobId)
    return answered.status === 'DONE'
      ? { ...NO_REPLY_DETAILS, source: 'service' }
      : NO_REPLY_DETAILS
  const job = await prisma.textJob.findFirst({
    where: { id: answered.textJobId, userId: auth.user.id },
  })
  return job
    ? replyDetailsFromJob(
        {
          ...job,
          request: openTextJobRequest(job.request),
          result: openTextJobResult(job.result),
        },
        auth.isAdmin,
      )
    : NO_REPLY_DETAILS
}

export async function branchThread(
  auth: ChatAuth,
  thread: OwnThread,
  partner: { kind: ChatPartnerKind; id: number },
  reply: { id: number },
  nonce: string,
) {
  const identity = {
    userId: auth.user.id,
    partnerKey: namedChatThreadKey(partner.kind, partner.id, nonce),
  }
  const again = await prisma.chatThread.findUnique({
    where: { userId_partnerKey: identity },
    select: { id: true },
  })
  if (again) return { threadId: again.id, created: false }
  const carried = (
    await prisma.chatMessage.findMany({
      where: {
        threadId: thread.id,
        id: { lte: reply.id },
        sender: { in: ['USER', 'PARTNER'] },
        kind: { not: 'CALL_SUMMARY' },
      },
      orderBy: { id: 'desc' },
      take: BRANCH_TEXTS,
    })
  ).reverse()
  const now = new Date()
  const from = isUnnamedThread(thread) ? 'an earlier chat' : `“${thread.title}”`
  const id = await prisma.$transaction(async (tx) => {
    const created = await tx.chatThread.create({
      data: {
        ...identity,
        partnerKind: thread.partnerKind,
        botId: thread.botId,
        characterId: thread.characterId,
        forumBotId: thread.forumBotId,
        origin: thread.origin === VOICE_NOTE_ORIGIN ? 'DIRECT' : thread.origin,
        scene: thread.origin === VOICE_NOTE_ORIGIN ? null : thread.scene,
        projectId: thread.projectId,
        responder: thread.responder,
        replyTokens: thread.replyTokens,
        callVoice: thread.callVoice,
        muteFirstTexts: true,
        lastMessageAt: now,
      },
    })
    await tx.chatMessage.createMany({
      data: carried.map((row) => ({
        threadId: created.id,
        createdAt: row.createdAt,
        sender: row.sender,
        kind: row.kind === CHAT_CALL_TURN_KIND ? 'TEXT' : row.kind,
        content: row.content,
        expression: row.expression,
        status: row.status === 'FAILED' ? 'FAILED' : 'DONE',
        error: row.error,
        speaker: row.speaker,
        reaction: row.reaction,
        choices: row.choices,
        readByUserAt: row.sender === 'PARTNER' ? now : null,
        sourceMessageId: row.sourceMessageId ?? row.id,
      })),
    })
    await tx.chatMessage.create({
      data: {
        threadId: created.id,
        sender: 'SYSTEM',
        kind: CHAT_BRANCH_KIND,
        content: `Carried on from ${from}`,
        linkThreadId: thread.id,
        createdAt: now,
      },
    })
    const pictures = await tx.chatMessagePicture.findMany({
      where: { messageId: { in: carried.map((row) => row.id) } },
    })
    if (pictures.length) {
      const copies = await tx.chatMessage.findMany({
        where: { threadId: created.id, sourceMessageId: { not: null } },
        orderBy: { id: 'asc' },
        select: { id: true },
      })
      for (const picture of pictures) {
        const at = carried.findIndex((row) => row.id === picture.messageId)
        await tx.chatMessagePicture.create({
          data: {
            messageId: copies[at]!.id,
            width: picture.width,
            height: picture.height,
            isMature: picture.isMature,
            jpeg: picture.jpeg,
          },
        })
      }
    }
    return created.id
  })
  return { threadId: id, created: true }
}
