// server/utils/serendipityFolderAnswer.ts
//
// Turns what was found in the person's files into an answer in a chat thread
// (serendipity/t-067). The pieces go to the chat model on the home computer in
// a TextJob that is sealed from its first moment and emptied once it is
// answered, so file text never sits readable in the job tables. The model gets
// no tools and no chat history. Before its answer is shown, every drive it
// came from is checked once more.
import {
  FOLDER_ANSWER_TOKENS,
  folderAnswerMessages,
  folderAnswerSources,
  folderAnswerText,
} from '@/utils/serendipityFolders'
import { CHAT_TOOL_JOB_PREFIX } from '@/utils/serendipityChatTools'
import { CHAT_FRIEND_REPLY_PRIORITY } from '@/utils/chatFriend'
import { withoutReasoning } from '@/utils/replyReasoning'
import { replyTokenBudget } from '@/utils/serendipityChatPreset'
import prisma from './prisma'
import {
  openTextJobRequest,
  openTextJobResult,
  sealTextJobRequest,
} from './sealedJob'
import type { FolderPassage } from './serendipityFolderTool'
import { fileJobKeys } from './serendipityFileChange'
import { placesStillOpen } from './serendipityHost'
import { parseTextJobEnqueue, textJobDefaultsFromEnv } from './textJobContract'

const DEADLINE_MS = 10 * 60_000

const jobKey = (messageId: number) =>
  `${CHAT_TOOL_JOB_PREFIX}files:${messageId}`

/** Queues the answer and ties the waiting text to it. */
export async function askForFolderAnswer(
  userId: number,
  model: string,
  target: { id: number; content: string },
  passages: readonly FolderPassage[],
) {
  const now = new Date()
  const parsed = parseTextJobEnqueue(
    {
      provider: 'ollama',
      model,
      messages: folderAnswerMessages(target.content, passages),
      format: 'text',
      temperature: 0.2,
      maxTokens: replyTokenBudget(model, FOLDER_ANSWER_TOKENS),
      maxAttempts: 2,
      priority: CHAT_FRIEND_REPLY_PRIORITY,
      deadlineAt: new Date(now.getTime() + DEADLINE_MS).toISOString(),
      idempotencyKey: jobKey(target.id),
    },
    textJobDefaultsFromEnv(process.env),
    now,
  )
  await prisma.$transaction(async (tx) => {
    const job = await tx.textJob.create({
      data: {
        userId,
        provider: parsed.provider,
        model: parsed.model,
        priority: parsed.priority,
        deadlineAt: parsed.deadlineAt,
        maxAttempts: parsed.maxAttempts,
        idempotencyKey: parsed.idempotencyKey,
        request: sealTextJobRequest(parsed.request),
      },
      select: { id: true },
    })
    const linked = await tx.chatMessage.updateMany({
      where: { id: target.id, status: 'DELIVERED', textJobId: null },
      data: { textJobId: job.id },
    })
    if (linked.count !== 1) throw new Error('text already taken')
  })
}

/** The answer to a text whose job has ended, 'waiting' while it runs, or null
 * when none was asked for. A failed job still names the files. */
export async function folderAnswer(
  userId: number,
  persona: string,
  messageId: number,
): Promise<'waiting' | string | null> {
  const job = await prisma.textJob.findUnique({
    where: {
      userId_idempotencyKey: { userId, idempotencyKey: jobKey(messageId) },
    },
    select: { status: true, request: true, result: true },
  })
  if (!job) return null
  if (job.status === 'PENDING' || job.status === 'CLAIMED') return 'waiting'
  let sources: ReturnType<typeof folderAnswerSources> = []
  let answer = ''
  try {
    const request = JSON.parse(openTextJobRequest(job.request)) as {
      messages?: { content?: unknown }[]
    }
    sources = folderAnswerSources(String(request.messages?.[0]?.content ?? ''))
    const result = JSON.parse(openTextJobResult(job.result) ?? '{}') as {
      text?: unknown
    }
    answer =
      typeof result.text === 'string' ? withoutReasoning(result.text) : ''
  } catch {
    // Named below as a look that did not finish.
  }
  const ids = [...new Set(sources.map(({ id }) => id))]
  if (ids.length && !(await placesStillOpen(userId, persona, ids)))
    return 'You stopped me from reading that drive while I was at it, so I dropped what I found there.'
  if (!sources.length)
    return 'I couldn’t finish reading those files. Ask me again.'
  if (answer.trim()) return folderAnswerText(answer, sources)
  return [
    'I found files about that, but my chat model on the home computer didn’t get to read them. Ask me again in a minute.',
    folderAnswerText('', sources),
  ].join('\n')
}

/** Once a text is answered, nothing of the files is left in its job. */
export async function emptyFolderJob(
  tx: Pick<typeof prisma, 'textJob'>,
  userId: number,
  messageId: number,
) {
  await tx.textJob.updateMany({
    where: {
      userId,
      idempotencyKey: { in: [jobKey(messageId), ...fileJobKeys(messageId)] },
    },
    data: {
      request: sealTextJobRequest({
        messages: [],
        maxTokens: 1,
        temperature: null,
        format: 'text',
      }),
      result: null,
    },
  })
}
