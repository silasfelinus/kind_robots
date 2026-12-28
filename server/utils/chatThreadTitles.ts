// server/utils/chatThreadTitles.ts
//
// Names a thread nobody named, once a partner has answered in it. Reads of the
// thread land the naming job and queue it, like replies. The rules are in
// utils/chatThreadTitle.ts.
import prisma from './prisma'
import { chatJobRequest } from './chatForumBots'
import { chatFriendModel, jobText } from './chatFriendService'
import type { requireChatFriendUser } from './chatFriendService'
import { parseTextJobEnqueue, textJobDefaultsFromEnv } from './textJobContract'
import { CHAT_CALL_TURN_KIND } from '@/utils/chatFriendCall'
import { replyTokenBudget } from '@/utils/serendipityChatPreset'
import {
  CHAT_TITLE_DEADLINE_MS,
  CHAT_TITLE_JOB_PREFIX,
  CHAT_TITLE_PRIORITY,
  CHAT_TITLE_TOKENS,
  isUnnamedThread,
  parseSuggestedTitle,
  titleFromWords,
  titleMessages,
} from '@/utils/chatThreadTitle'

type ChatAuth = Awaited<ReturnType<typeof requireChatFriendUser>>

const texts = (threadId: number) => ({
  threadId,
  sender: { in: ['USER', 'PARTNER'] },
  kind: { not: CHAT_CALL_TURN_KIND },
})

async function landTitle(threadId: number, jobId: number) {
  const job = await prisma.textJob.findUnique({
    where: { id: jobId },
    select: { status: true, result: true },
  })
  if (job?.status === 'PENDING' || job?.status === 'CLAIMED') return
  const suggested =
    job?.status === 'DONE' ? parseSuggestedTitle(jobText(job.result)) : null
  const opening = suggested
    ? []
    : await prisma.chatMessage.findMany({
        where: { ...texts(threadId), sender: 'USER', sourceMessageId: null },
        orderBy: { id: 'asc' },
        take: 3,
        select: { content: true },
      })
  const title = suggested ?? titleFromWords(opening.map((row) => row.content))
  await prisma.chatThread.updateMany({
    where: { id: threadId, titleJobId: jobId },
    data: { titleJobId: null, ...(title ? { title } : {}) },
  })
}

export async function syncThreadTitle(
  auth: ChatAuth,
  opened: {
    id: number
    botId: number | null
    characterId: number | null
    forumBotId?: number | null
    responder: string | null
  },
) {
  const thread = await prisma.chatThread.findUnique({
    where: { id: opened.id },
    select: { id: true, title: true, titleJobId: true, origin: true },
  })
  if (!thread || thread.origin !== 'DIRECT' || !isUnnamedThread(thread)) return
  if (thread.titleJobId) return landTitle(thread.id, thread.titleJobId)
  const lines = await prisma.chatMessage.findMany({
    where: texts(thread.id),
    orderBy: { id: 'desc' },
    take: 8,
    select: { id: true, sender: true, content: true, replyToId: true },
  })
  const newest = lines[0]
  if (newest?.sender !== 'PARTNER' || !lines.some((row) => row.replyToId))
    return
  const model = await chatFriendModel(auth, opened)
  if (!model) return
  const now = new Date()
  const key = CHAT_TITLE_JOB_PREFIX + thread.id + ':' + newest.id
  const parsed = parseTextJobEnqueue(
    {
      provider: 'ollama',
      model,
      messages: titleMessages(lines.reverse()),
      format: 'text',
      maxTokens: replyTokenBudget(model, CHAT_TITLE_TOKENS),
      maxAttempts: 1,
      priority: CHAT_TITLE_PRIORITY,
      deadlineAt: new Date(
        now.getTime() + CHAT_TITLE_DEADLINE_MS,
      ).toISOString(),
      idempotencyKey: key,
    },
    textJobDefaultsFromEnv(process.env),
    now,
  )
  const request = await chatJobRequest(opened, parsed.request)
  try {
    await prisma.$transaction(async (tx) => {
      const job = await tx.textJob.create({
        data: {
          userId: auth.user.id,
          provider: parsed.provider,
          model: parsed.model,
          priority: parsed.priority,
          deadlineAt: parsed.deadlineAt,
          maxAttempts: parsed.maxAttempts,
          idempotencyKey: key,
          request,
        },
      })
      const linked = await tx.chatThread.updateMany({
        where: { id: thread.id, titleJobId: null, title: thread.title },
        data: { titleJobId: job.id },
      })
      if (linked.count !== 1) throw new Error('thread already named')
    })
  } catch (error) {
    if (
      (error as { code?: string } | null)?.code !== 'P2002' &&
      (error as Error | null)?.message !== 'thread already named'
    )
      throw error
  }
}
