import prisma from './prisma'
import { userHasRole, withAdminFlag } from './authUser'
import { viewerShowsMature } from './contentAccess'
import { serendipityChatModels } from './serendipityChatModels'
import {
  liveConductorProjects,
  runSerendipityTool,
  serendipityToolOffers,
} from './serendipityTools'
import { parseTextJobEnqueue, textJobDefaultsFromEnv } from './textJobContract'
import {
  CHAT_TOOL_CHOICE_TOKENS,
  CHAT_TOOL_HONESTY,
  CHAT_TOOL_JOB_PREFIX,
  chatToolChangeText,
  chatToolChoicePrompt,
  chatToolReceiptText,
  chatToolTurn,
  maybeToolQuestion,
  parseChatToolChoice,
  soundsOperational,
  type ChatToolContext,
  type ChatToolTurn,
} from '@/utils/serendipityChatTools'
import { CHAT_FRIEND_REPLY_PRIORITY } from '@/utils/chatFriend'
import { companionOfSlug } from '@/utils/voiceNote'
import { CHAT_CALL_TURN_KIND } from '@/utils/chatFriendCall'

type Caller = { user: { id: number }; isAdmin: boolean }
type Target = { id: number; content: string; kind: string }

const roles = { UserRoles: { select: { role: true } } } as const
const RECEIPT_ID = 'tool:'
/** How long "check again" and "what about Sonarr" still mean the last look. */
const FOLLOW_UP_MS = 30 * 60_000
const CHOICE_DEADLINE_MS = 5 * 60_000

async function freshCaller(auth: Caller) {
  const row = await prisma.user.findUnique({
    where: { id: auth.user.id },
    include: roles,
  })
  if (!row?.isActive) return null
  const user = withAdminFlag(row, row.UserRoles)
  if (
    (!user.isAdmin && !userHasRole(user, 'FAMILY')) ||
    user.isAdmin !== auth.isAdmin
  )
    return null
  return user
}

async function projectNames(isAdmin: boolean) {
  if (!isAdmin) return []
  try {
    return (await liveConductorProjects()).map(({ slug }) => slug)
  } catch {
    return []
  }
}

/** Runs what a text asked for and says it in plain sentences. The role is
 * read again before each look, and once more before anything is handed over. */
async function answerTurn(
  auth: Caller,
  turn: ChatToolTurn,
  options: { details: boolean; allowed: () => Promise<boolean> },
): Promise<string | null> {
  const parts = await Promise.all(
    turn.reads.map(async ({ name, arg, text }) => {
      const current = (await options.allowed()) ? await freshCaller(auth) : null
      if (!current) return null
      return chatToolReceiptText(
        await runSerendipityTool(
          name,
          arg,
          { userId: current.id, isAdmin: current.isAdmin },
          text,
        ),
        options.details,
      )
    }),
  )
  if (parts.some((part) => part === null)) return null
  return [...parts, chatToolChangeText(turn.changes, turn.reads.length > 0)]
    .filter(Boolean)
    .join('\n\n')
}

/** Asks the local model which look-up a question means, once per text. The
 * text waits on that small job first and gets its real answer right after. */
async function chooseWithModel(
  auth: Caller & { user: Parameters<typeof viewerShowsMature>[0] },
  threadId: number,
  target: Target,
): Promise<ChatToolTurn | 'waiting' | null> {
  const key = `${CHAT_TOOL_JOB_PREFIX}${threadId}:${target.id}`
  const offers = serendipityToolOffers({
    userId: auth.user.id,
    isAdmin: auth.isAdmin,
  })
  const asked = await prisma.textJob.findUnique({
    where: {
      userId_idempotencyKey: { userId: auth.user.id, idempotencyKey: key },
    },
    select: { status: true, result: true },
  })
  if (asked) {
    if (asked.status === 'PENDING' || asked.status === 'CLAIMED')
      return 'waiting'
    try {
      const text = (JSON.parse(asked.result ?? 'null') as { text?: unknown })
        ?.text
      const reads = parseChatToolChoice(
        JSON.parse(String(text)),
        offers,
        target.content,
      )
      return reads.length ? { reads, changes: [] } : null
    } catch {
      return null
    }
  }
  const model = (await serendipityChatModels(viewerShowsMature(auth.user)))
    .standard
  if (!model) return null
  const now = new Date()
  const parsed = parseTextJobEnqueue(
    {
      provider: 'ollama',
      model,
      messages: [
        {
          role: 'system',
          content: chatToolChoicePrompt(
            offers,
            await projectNames(auth.isAdmin),
          ),
        },
        { role: 'user', content: target.content },
      ],
      format: 'json',
      maxTokens: CHAT_TOOL_CHOICE_TOKENS,
      maxAttempts: 1,
      priority: CHAT_FRIEND_REPLY_PRIORITY,
      deadlineAt: new Date(now.getTime() + CHOICE_DEADLINE_MS).toISOString(),
      idempotencyKey: key,
    },
    textJobDefaultsFromEnv(process.env),
    now,
  )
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
          request: JSON.stringify(parsed.request),
        },
        select: { id: true },
      })
      const linked = await tx.chatMessage.updateMany({
        where: { id: target.id, status: 'DELIVERED', textJobId: null },
        data: { textJobId: job.id },
      })
      if (linked.count !== 1) throw new Error('text already taken')
    })
    return 'waiting'
  } catch (error) {
    if (
      (error as { code?: string } | null)?.code === 'P2002' ||
      (error as Error | null)?.message === 'text already taken'
    )
      return 'waiting'
    throw error
  }
}

const running = new Map<number, Promise<boolean>>()

/** Answers a text or call turn from the tools when it asks for one. True
 * means the text is taken care of: answered here, or waiting on the model to
 * say which look-up it means. False leaves it to the partner. */
export function answerCompanionToolQuestion(
  auth: Caller & { user: Parameters<typeof viewerShowsMature>[0] },
  threadId: number,
  target: Target,
  callId?: number,
): Promise<boolean> {
  const busy = running.get(target.id)
  if (busy) return busy
  const work = answerOnce(auth, threadId, target, callId).finally(() =>
    running.delete(target.id),
  )
  running.set(target.id, work)
  return work
}

async function answerOnce(
  auth: Caller & { user: Parameters<typeof viewerShowsMature>[0] },
  threadId: number,
  target: Target,
  callId?: number,
): Promise<boolean> {
  const kind = callId === undefined ? 'TEXT' : CHAT_CALL_TURN_KIND
  if (target.kind !== kind) return false
  const thread = await prisma.chatThread.findFirst({
    where: { id: threadId, userId: auth.user.id },
    select: { botId: true, characterId: true, origin: true },
  })
  if (!thread || !['DIRECT', 'VOICE_NOTE'].includes(thread.origin)) return false
  // "Is this stuck?" with a picture is about the picture.
  if (
    await prisma.chatMessagePicture.count({ where: { messageId: target.id } })
  )
    return false
  const bot = thread.botId
    ? await prisma.bot.findUnique({
        where: { id: thread.botId },
        select: { slug: true, isActive: true },
      })
    : null
  if (thread.botId && !bot?.isActive) return false
  const companion = companionOfSlug(bot?.slug)

  const context: ChatToolContext = {
    namedOnly: !companion,
    projects: companion ? await projectNames(auth.isAdmin) : [],
    previous: await recentQuestions(threadId),
  }
  let turn = chatToolTurn(target.content, context)
  if (
    !turn &&
    companion &&
    callId === undefined &&
    maybeToolQuestion(target.content)
  ) {
    const choice = await chooseWithModel(auth, threadId, target)
    if (choice === 'waiting') return true
    turn = choice
  }
  if (!turn) return false

  const caller = await freshCaller(auth)
  const mature = companion === 'sabrina'
  if (!caller || (mature && !viewerShowsMature(caller))) return true
  const content = await answerTurn(auth, turn, {
    details: callId === undefined,
    allowed: async () => {
      if (!mature) return true
      const current = await freshCaller(auth)
      return !!current && viewerShowsMature(current)
    },
  })
  if (!content) return true

  await prisma.$transaction(async (tx) => {
    const row = await tx.user.findUnique({
      where: { id: auth.user.id },
      include: roles,
    })
    if (!row?.isActive) return
    const current = withAdminFlag(row, row.UserRoles)
    if (
      current.isAdmin !== caller.isAdmin ||
      (!current.isAdmin && !userHasRole(current, 'FAMILY')) ||
      (mature && !viewerShowsMature(current))
    )
      return
    const owned = await tx.chatThread.findFirst({
      where: {
        id: threadId,
        userId: current.id,
        botId: thread.botId,
        characterId: thread.characterId,
      },
      select: { origin: true },
    })
    if (!owned || owned.origin !== thread.origin) return
    if (
      callId !== undefined &&
      !(await tx.chatCall.findFirst({
        where: {
          id: callId,
          threadId,
          userId: current.id,
          status: 'CONNECTED',
        },
        select: { id: true },
      }))
    )
      return
    const claimed = await tx.chatMessage.updateMany({
      where: {
        id: target.id,
        threadId,
        sender: 'USER',
        kind,
        status: 'DELIVERED',
        textJobId: null,
      },
      data: { status: 'DONE' },
    })
    if (claimed.count !== 1) return
    const now = new Date()
    await tx.chatMessage.create({
      data: {
        threadId,
        sender: 'PARTNER',
        kind,
        content,
        status: 'DONE',
        replyToId: target.id,
        clientId: RECEIPT_ID + target.id,
        createdAt: now,
      },
    })
    await tx.chatThread.update({
      where: { id: threadId },
      data: {
        lastMessageAt: now,
        ...(callId === undefined ? { unreadCount: { increment: 1 } } : {}),
      },
    })
  })
  return true
}

/** The questions tools answered here lately, newest first. */
async function recentQuestions(threadId: number) {
  const receipts = await prisma.chatMessage.findMany({
    where: {
      threadId,
      sender: 'PARTNER',
      clientId: { startsWith: RECEIPT_ID },
      createdAt: { gte: new Date(Date.now() - FOLLOW_UP_MS) },
    },
    orderBy: { id: 'desc' },
    take: 5,
    select: { replyToId: true },
  })
  const ids = receipts.flatMap(({ replyToId }) => replyToId ?? [])
  if (!ids.length) return []
  const asked = await prisma.chatMessage.findMany({
    where: { id: { in: ids } },
    orderBy: { id: 'desc' },
    select: { content: true },
  })
  return asked.map(({ content }) => content)
}

/** A quick chat turn's answer from the tools, or null to let the model talk. */
export async function answerQuickToolQuestion(
  auth: Caller,
  message: string,
): Promise<string | null> {
  const turn = chatToolTurn(message, {
    projects: await projectNames(auth.isAdmin),
  })
  return turn
    ? answerTurn(auth, turn, { details: true, allowed: async () => true })
    : null
}

/** Told to a companion's chat model when a text sounds like it wants a live
 * answer that no tool gave, so that it does not invent one. */
export async function chatToolHonesty(
  thread: { botId: number | null; origin?: string },
  lines: readonly string[],
) {
  if (
    !thread.botId ||
    thread.origin === 'CROSSOVER' ||
    !lines.some(soundsOperational)
  )
    return ''
  const bot = await prisma.bot.findUnique({
    where: { id: thread.botId },
    select: { slug: true },
  })
  return companionOfSlug(bot?.slug) ? CHAT_TOOL_HONESTY : ''
}
