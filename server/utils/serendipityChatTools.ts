import prisma from './prisma'
import { userHasRole, withAdminFlag } from './authUser'
import { viewerShowsMature } from './contentAccess'
import { serendipityChatModels } from './serendipityChatModels'
import {
  liveConductorProjects,
  runSerendipityTool,
  serendipityToolIsIdle,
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
import {
  claimsALook,
  lookAsked,
  NOT_LOOKED,
  NOT_LOOKED_ALOUD,
  TOOK_IT_BACK,
} from '@/utils/serendipityUnlooked'
import { SERENDIPITY_PERSONA } from '@/utils/serendipityFolders'
import { asksToUndo, FILE_CHANGE_TOOL } from '@/utils/serendipityFileChange'
import {
  askForFolderAnswer,
  emptyFolderJob,
  folderAnswer,
} from './serendipityFolderAnswer'
import { fileChangeStep } from './serendipityFileChange'
import { mediaRequestStep, mediaStep } from './serendipityMediaRequest'
import { drawingStep, type DrawingStep } from './chatDrawings'
import { DRAWING_ON_A_CALL, drawingAsk } from '@/utils/chatDrawing'
import type { SerendipityChatMode } from '@/utils/serendipityChatPreset'
import { CHAT_FRIEND_REPLY_PRIORITY } from '@/utils/chatFriend'
import { companionOfSlug, type Companion } from '@/utils/voiceNote'
import { CHAT_CALL_TURN_KIND } from '@/utils/chatFriendCall'
import {
  parseChoices,
  pickedModelChoice,
  serializeChoices,
  type ChatChoices,
} from '@/utils/chatChoices'

type Caller = { user: { id: number }; isAdmin: boolean }
type Target = { id: number; content: string; kind: string }

const roles = { UserRoles: { select: { role: true } } } as const
const RECEIPT_ID = 'tool:'
/** An answer about a picture, which is no look at anything. */
const DRAWING_ID = 'draw:'
/** How long "check again" and "what about Sonarr" still mean the last look. */
const FOLLOW_UP_MS = 30 * 60_000
/** How long "undo that" reaches back in a chat. */
const UNDO_MS = 24 * 60 * 60_000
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

/** A question that only sounded like an app nobody set up goes back to
 * ordinary chat, or to whatever else it asked for. */
function withoutIdle(
  turn: ChatToolTurn | null,
  auth: Caller,
): ChatToolTurn | null {
  if (!turn?.reads.some(({ loose }) => loose)) return turn
  const caller = { userId: auth.user.id, isAdmin: auth.isAdmin }
  const reads = turn.reads.filter(
    ({ name, loose }) => !loose || !serendipityToolIsIdle(name, caller),
  )
  return reads.length || turn.changes.length ? { ...turn, reads } : null
}

/** Runs what a text asked for and says it in plain sentences. The role is
 * read again before each look, and once more before anything is handed over. */
async function answerTurn(
  auth: Caller,
  turn: ChatToolTurn,
  options: {
    details: boolean
    persona: string
    allowed: () => Promise<boolean>
  },
): Promise<string | null> {
  const parts = await Promise.all(
    turn.reads.map(async ({ name, arg, text }) => {
      const current = (await options.allowed()) ? await freshCaller(auth) : null
      if (!current) return null
      return chatToolReceiptText(
        await runSerendipityTool(
          name,
          arg,
          {
            userId: current.id,
            isAdmin: current.isAdmin,
            persona: options.persona,
          },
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
  persona: string,
): Promise<ChatToolTurn | 'waiting' | null> {
  const key = `${CHAT_TOOL_JOB_PREFIX}${threadId}:${target.id}`
  const offers = serendipityToolOffers({
    userId: auth.user.id,
    isAdmin: auth.isAdmin,
    persona,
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

  if (companion && drawingAsk(target.content)) {
    const drew = await drawPicture(auth, threadId, target, thread, {
      companion,
      callId,
    })
    if (drew) return true
  }

  const wanted = companion ? mediaStep(auth, target.content) : null
  if (wanted) {
    const said = await requestMedia(auth, threadId, target, thread, wanted, {
      mature: companion === 'sabrina',
      callId,
    })
    if (said) return true
  }

  const context: ChatToolContext = {
    namedOnly: !companion,
    projects: companion ? await projectNames(auth.isAdmin) : [],
    previous: await recentQuestions(threadId),
    changedFiles:
      !!companion &&
      auth.isAdmin &&
      asksToUndo(target.content) &&
      (await recentReceipts(threadId, UNDO_MS)).length > 0,
  }
  let turn = withoutIdle(chatToolTurn(target.content, context), auth)
  if (
    !turn &&
    companion &&
    callId === undefined &&
    maybeToolQuestion(target.content)
  ) {
    const choice = await chooseWithModel(
      auth,
      threadId,
      target,
      `companion:${companion}`,
    )
    if (choice === 'waiting') return true
    turn = choice
  }
  const unlooked =
    !turn &&
    !!companion &&
    !!lookAsked(target.content) &&
    !(await isWholeVoiceNote(threadId, thread.origin, target))
  if (!turn && !unlooked) return false

  const caller = await freshCaller(auth)
  const mature = companion === 'sabrina'
  if (!caller || (mature && !viewerShowsMature(caller))) return true
  const persona = companion
    ? `companion:${companion}`
    : thread.botId
      ? `bot:${thread.botId}`
      : thread.characterId
        ? `character:${thread.characterId}`
        : `forum:${threadId}`
  const allowed = async () => {
    if (!mature) return true
    const current = await freshCaller(auth)
    return !!current && viewerShowsMature(current)
  }
  const write = (content: string) =>
    writeAnswer(auth, caller, threadId, target, thread, {
      content,
      mature,
      callId,
    })
  if (!turn) {
    await write(callId === undefined ? NOT_LOOKED : NOT_LOOKED_ALOUD)
    return true
  }
  const aboutFiles =
    turn.reads.length === 1 && turn.reads[0]!.name === 'folder_files'
  if (aboutFiles && callId === undefined && caller.isAdmin) {
    const ready = await folderAnswer(caller.id, persona, target.id)
    if (ready === 'waiting') return true
    if (ready) await write(ready)
    else readInBackground(caller.id, persona, target, allowed, write)
    return true
  }
  if (turn.reads[0]?.name === FILE_CHANGE_TOOL) {
    if (callId === undefined && caller.isAdmin) {
      if (await tappedModelChoice(threadId, target)) {
        await write(IN_YOUR_WORDS)
        return true
      }
      return changeFiles(caller.id, persona, target, threadId, allowed, write)
    }
    turn = { reads: [], changes: ['folder_files'] }
  }
  const content = await answerTurn(auth, turn, {
    details: callId === undefined,
    persona,
    allowed,
  })
  if (content)
    await write(
      aboutFiles && callId !== undefined && content.startsWith('I found')
        ? `${content} Text me the same question and I’ll write out what it says.`
        : content,
    )
  return true
}

const IN_YOUR_WORDS =
  'That would change something on your computer, and those were my words, so I did nothing. Text me what you want in your own words and I’ll do it.'

/** Whether a text is the answer to a question, in words her chat model wrote.
 * That never counts as asking for a file to be changed or a program to be
 * run. The same words typed again after that are the person's own. */
async function tappedModelChoice(threadId: number, target: Target) {
  const before = await prisma.chatMessage.findMany({
    where: { threadId, id: { lt: target.id } },
    orderBy: { id: 'desc' },
    take: 10,
    select: { sender: true, choices: true },
  })
  const asked = before.find(
    ({ sender, choices }) => sender === 'USER' || choices,
  )
  return pickedModelChoice(parseChoices(asked?.choices), target.content)
}

/** A spoken note of several sentences gets its own answer, even when one of
 * them mentions something to check. */
async function isWholeVoiceNote(
  threadId: number,
  origin: string,
  target: Target,
) {
  return (
    origin === 'VOICE_NOTE' &&
    /[.?!]\s+\S/.test(target.content) &&
    !(await prisma.chatMessage.count({
      where: { threadId, id: { lt: target.id } },
    }))
  )
}

/** Starts the one picture a text asked for, or says plainly why not. False
 * when the text was about something else. */
async function drawPicture(
  auth: Caller,
  threadId: number,
  target: Target,
  thread: { botId: number | null; characterId: number | null; origin: string },
  { companion, callId }: { companion: Companion; callId?: number },
) {
  const mature = companion === 'sabrina'
  const caller = await freshCaller(auth)
  if (!caller || (mature && !viewerShowsMature(caller))) return false
  const step =
    callId === undefined
      ? await drawingStep(caller.id, companion, threadId, target)
      : { content: DRAWING_ON_A_CALL }
  if (!step) return false
  await writeAnswer(auth, caller, threadId, target, thread, {
    ...step,
    mature,
    callId,
    clientId: DRAWING_ID + target.id,
  })
  return true
}

const TEXT_ME_THAT =
  'Text me that, and I’ll show you the exact one to confirm before I request it.'

/** Requests a film, show or audiobook once the owner confirmed the exact one
 * in a text of its own. False when the text was about something else. */
async function requestMedia(
  auth: Caller,
  threadId: number,
  target: Target,
  thread: { botId: number | null; characterId: number | null; origin: string },
  step: NonNullable<ReturnType<typeof mediaStep>>,
  { mature, callId }: { mature: boolean; callId?: number },
) {
  const typed = callId === undefined && thread.origin === 'DIRECT'
  if (!typed && 'answer' in step) return false
  const allowed = async () => {
    const current = await freshCaller(auth)
    return !!current && (!mature || viewerShowsMature(current))
  }
  const caller = await freshCaller(auth)
  if (!caller || (mature && !viewerShowsMature(caller))) return false
  const said = typed
    ? await mediaRequestStep(caller.id, threadId, target.id, step, allowed)
    : TEXT_ME_THAT
  if (!said) return false
  await writeAnswer(auth, caller, threadId, target, thread, {
    ...(typeof said === 'string' ? { content: said } : said),
    mature,
    callId,
  })
  return true
}

const reading = new Set<number>()
/** Texts about files that turned out to be ordinary chat. */
const passed = new Set<number>()

/** Moves one change along in the background. False only once it turned out
 * that the text wasn't about a change at all. */
function changeFiles(
  userId: number,
  persona: string,
  target: Target,
  threadId: number,
  allowed: () => Promise<boolean>,
  write: (content: string) => Promise<void>,
) {
  if (passed.has(target.id)) return false
  if (reading.has(target.id)) return true
  reading.add(target.id)
  let again = 10_000
  void (async () => {
    if (!(await allowed())) return
    const step = await fileChangeStep(
      userId,
      persona,
      target,
      (await serendipityChatModels(false)).standard,
      asksToUndo(target.content)
        ? await recentReceipts(threadId, UNDO_MS, 40)
        : [],
    )
    if (step === 'waiting') again = 0
    else if (step === 'pass') {
      if (passed.size > 500) passed.clear()
      passed.add(target.id)
      again = 0
    } else await write(step.say)
  })()
    .catch(async (error) => {
      if (
        (error as Error | null)?.message === 'text already taken' ||
        (error as { code?: string } | null)?.code === 'P2002'
      )
        return
      await write(
        'Something went wrong on my side before I finished. Look at the file before you ask me again.',
      )
    })
    .catch(() => {})
    .finally(() => setTimeout(() => reading.delete(target.id), again))
  return true
}

/** Looking through folders can take a quarter of a minute, so the text that
 * asked is not held up: the thread's next look finds the answer, or finds it
 * being written. */
function readInBackground(
  userId: number,
  persona: string,
  target: Target,
  allowed: () => Promise<boolean>,
  write: (content: string) => Promise<void>,
) {
  if (reading.has(target.id)) return
  reading.add(target.id)
  void (async () => {
    if (!(await allowed())) return
    const outcome = await runSerendipityTool(
      'folder_files',
      null,
      { userId, isAdmin: true, persona },
      target.content,
    )
    const model =
      outcome.state === 'ok' && outcome.passages?.length
        ? (await serendipityChatModels(false)).standard
        : null
    if (model && outcome.state === 'ok')
      await askForFolderAnswer(userId, model, target, outcome.passages ?? [])
    else await write(chatToolReceiptText(outcome))
  })()
    .catch(async (error) => {
      if ((error as Error | null)?.message === 'text already taken') return
      await write('I couldn’t finish looking in your folders. Ask me again.')
    })
    .catch(() => {})
    // Kept a moment longer, for a look that began before the answer landed.
    .finally(() => setTimeout(() => reading.delete(target.id), 10_000))
}

/** Puts one answer into the thread, unless the text was taken care of, the
 * thread changed hands or the account's role changed meanwhile. */
async function writeAnswer(
  auth: Caller,
  caller: { isAdmin: boolean },
  threadId: number,
  target: Target,
  thread: { botId: number | null; characterId: number | null; origin: string },
  answer: {
    content: string
    mature: boolean
    callId?: number
    drawing?: DrawingStep['drawing']
    clientId?: string
    choices?: ChatChoices | null
  },
) {
  const { content, mature, callId, drawing } = answer
  const kind = callId === undefined ? 'TEXT' : CHAT_CALL_TURN_KIND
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
    const said = await tx.chatMessage.create({
      data: {
        threadId,
        sender: 'PARTNER',
        kind,
        content,
        choices: serializeChoices(answer.choices),
        status: 'DONE',
        replyToId: target.id,
        clientId: answer.clientId ?? RECEIPT_ID + target.id,
        createdAt: now,
      },
      select: { id: true },
    })
    if (drawing)
      await tx.chatDrawing.create({
        data: { ...drawing, messageId: said.id },
      })
    await tx.chatThread.update({
      where: { id: threadId },
      data: {
        lastMessageAt: now,
        ...(callId === undefined ? { unreadCount: { increment: 1 } } : {}),
      },
    })
    await emptyFolderJob(tx, auth.user.id, target.id)
  })
}

/** The texts tools answered here lately, newest first. */
async function recentReceipts(threadId: number, within: number, take = 5) {
  const receipts = await prisma.chatMessage.findMany({
    where: {
      threadId,
      sender: 'PARTNER',
      clientId: { startsWith: RECEIPT_ID },
      createdAt: { gte: new Date(Date.now() - within) },
    },
    orderBy: { id: 'desc' },
    take,
    select: { replyToId: true },
  })
  return receipts.flatMap(({ replyToId }) => replyToId ?? [])
}

async function recentQuestions(threadId: number) {
  const ids = await recentReceipts(threadId, FOLLOW_UP_MS)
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
  mode: SerendipityChatMode,
): Promise<string | null> {
  const turn = withoutIdle(
    chatToolTurn(message, { projects: await projectNames(auth.isAdmin) }),
    auth,
  )
  if (turn?.reads[0]?.name === FILE_CHANGE_TOOL)
    return chatToolChangeText(['folder_files'], false)
  const wanted = mediaStep(auth, message)
  if (wanted && 'ask' in wanted && wanted.ask.kind) return TEXT_ME_THAT
  return turn
    ? answerTurn(auth, turn, {
        details: true,
        persona: mode === 'mature' ? 'companion:sabrina' : SERENDIPITY_PERSONA,
        allowed: async () => true,
      })
    : lookAsked(message)
      ? NOT_LOOKED
      : null
}

/** What lands in place of a companion's reply that says it looked at something
 * when no tool did, or null when the reply may stand. A look that did happen
 * here lately may be talked about. */
export async function unlookedReply(
  threadId: number,
  answered: { id: number; onCall: boolean },
  reply: string,
): Promise<string | null> {
  if (!claimsALook(reply)) return null
  const thread = await prisma.chatThread.findUnique({
    where: { id: threadId },
    select: { botId: true, origin: true },
  })
  if (!thread?.botId || !['DIRECT', 'VOICE_NOTE'].includes(thread.origin))
    return null
  const [bot, pictures, looks] = await Promise.all([
    prisma.bot.findUnique({
      where: { id: thread.botId },
      select: { slug: true },
    }),
    prisma.chatMessagePicture.count({
      where: { message: { threadId }, messageId: { lte: answered.id } },
    }),
    prisma.chatMessage.count({
      where: {
        threadId,
        sender: 'PARTNER',
        clientId: { startsWith: RECEIPT_ID },
        content: { notIn: [NOT_LOOKED, NOT_LOOKED_ALOUD] },
        createdAt: { gte: new Date(Date.now() - FOLLOW_UP_MS) },
      },
    }),
  ])
  if (!companionOfSlug(bot?.slug) || pictures || looks) return null
  return answered.onCall ? NOT_LOOKED_ALOUD : TOOK_IT_BACK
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
