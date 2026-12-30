// server/utils/chatDrawings.ts
//
// Pictures Serendipity and Sabrina draw because a text asked for one. The text
// itself is the go-ahead, for one picture. It becomes one private ArtJob on
// the account's own art queue, her answer in the thread shows how far that job
// is, and the finished picture arrives there as a text of its own. Which words
// ask for one, and what is never drawn from chat, is in utils/chatDrawing.ts.
import sharp from 'sharp'
import type { Prisma } from '~/prisma/generated/prisma/client'
import prisma from './prisma'
import {
  ChatArtCheckpointUnavailable,
  splitChatArtModel,
} from '@/utils/chatArtPreferences'
import { chatArtPayload } from './chatArtPreferences'
import { enqueueArtForUser } from './artEnqueueForUser'
import { readArtImageBytes } from './artImageBytes'
import { chatArtHold } from './chatArtHold'
import { artHeldForCall } from './chatFriendCallService'
import { isQueuePaused } from './queueControl'
import { chatWorkerProblem } from './serendipityChatTurn'
import {
  CHAT_DRAWING_LIMIT,
  DRAWING_FAILED,
  DRAWING_FULL,
  DRAWING_NOTHING_BEFORE,
  DRAWING_VIEWER,
  DRAWING_WHAT,
  NO_PICTURE_STARTED,
  chatDrawing,
  claimsPicture,
  drawingAsk,
  drawingLabel,
  drawingLandedText,
  drawingPrompt,
  drawingRefusal,
  drawingSize,
  drawingStartedText,
  namedSubject,
  surpriseSubject,
  type ChatDrawing,
  type ChatDrawingWait,
  type DrawingAsk,
} from '@/utils/chatDrawing'
import {
  COMPANION_BOTS,
  companionOfSlug,
  type Companion,
} from '@/utils/voiceNote'

/** Someone is looking at the chat for it, so it goes first. */
const DRAWING_PRIORITY = 950
/** A picture still not drawn after this long no longer arrives by itself. */
const LANDING_MS = 30 * 24 * 60 * 60_000
/** How long her words may still be about a picture that was started. */
const RECENT_MS = 15 * 60_000
const PREVIEW = 768
const FULL = 2048

export type DrawingStep = {
  content: string
  /** The picture that was started, saved along with the answer that says so. */
  drawing?: Omit<Prisma.ChatDrawingUncheckedCreateInput, 'messageId'>
}

/** The picture an "again" or a "make it blue" is about, if there is one. */
async function lastSubject(
  threadId: number,
  messageId: number,
  ask: Extract<DrawingAsk, { kind: 'again' }>,
  text: string,
): Promise<string | null> {
  const [last, said] = await Promise.all([
    prisma.chatDrawing.findFirst({
      where: { threadId },
      orderBy: { id: 'desc' },
    }),
    prisma.chatMessage.findFirst({
      where: { threadId, sender: 'PARTNER', id: { lt: messageId } },
      orderBy: { id: 'desc' },
      select: { id: true },
    }),
  ])
  if (!last) return null
  const justShown =
    !!said && [last.messageId, last.pictureMessageId].includes(said.id)
  if (!justShown && (ask.loose || !/\bagain\b|\bsame\b|\bre-?draw/i.test(text)))
    return null
  return ask.change ? `${last.subject}, ${ask.change}` : last.subject
}

/** What to answer when a text asks for a picture. Null when it does not. */
export async function drawingStep(
  userId: number,
  companion: Companion,
  threadId: number,
  message: { id: number; content: string },
): Promise<DrawingStep | null> {
  const requested = splitChatArtModel(message.content)
  const ask = drawingAsk(requested.subject)
  if (!ask) return null
  if (ask.kind === 'what') return { content: DRAWING_WHAT }
  if (ask.kind === 'viewer') return { content: DRAWING_VIEWER }
  let subject: string
  if (ask.kind === 'surprise') subject = surpriseSubject(message.id, ask.extra)
  else if (ask.kind === 'draw') subject = namedSubject(ask.subject, companion)
  else {
    const again = await lastSubject(threadId, message.id, ask, message.content)
    if (!again) return ask.loose ? null : { content: DRAWING_NOTHING_BEFORE }
    subject = namedSubject(again, companion)
  }
  const refusal = drawingRefusal(subject)
  if (refusal) return { content: refusal }
  const waiting = await prisma.artJob.count({
    where: {
      userId,
      status: { in: ['PENDING', 'RUNNING'] },
      id: { in: await openJobIds({ userId }) },
    },
  })
  if (waiting >= CHAT_DRAWING_LIMIT) return { content: DRAWING_FULL }
  const { name, mature } = COMPANION_BOTS.find(
    (bot) => bot.companion === companion,
  )!
  let jobId: number
  let skippedArtPresets = false
  try {
    const { skippedLoras, settingsApplied, ...art } = await chatArtPayload(
      userId,
      drawingPrompt(subject),
      requested.model,
      mature,
    )
    skippedArtPresets = skippedLoras
    const refused = settingsApplied && drawingRefusal(art.promptString)
    if (refused) return { content: refused }
    const job = await enqueueArtForUser(
      userId,
      {
        ...art,
        ...drawingSize(subject),
        isPublic: false,
        isMature: mature,
        designer: name,
        priority: DRAWING_PRIORITY,
        projectSlug: 'serendipity',
        requestKey: `chat-drawing:${message.id}`,
      },
      { chatDrawing: { askedById: message.id } },
      settingsApplied ? { refuses: drawingRefusal } : {},
    )
    jobId = job.jobId
  } catch (error) {
    if (error instanceof ChatArtCheckpointUnavailable)
      return {
        content: `${error.message} Pick an available checkpoint in Art settings, or ask for Krea 2.`,
      }
    console.error('[chat drawing] not queued:', (error as Error)?.message)
    return { content: DRAWING_FAILED }
  }
  return {
    content:
      drawingStartedText(subject) +
      (skippedArtPresets
        ? ' I skipped LoRA presets that are incompatible or unavailable for this picture.'
        : ''),
    drawing: {
      userId,
      threadId,
      askedById: message.id,
      artJobId: jobId,
      subject,
      isMature: mature,
    },
  }
}

async function openJobIds(where: { userId?: number } = {}) {
  const rows = await prisma.chatDrawing.findMany({
    where: {
      ...where,
      landedAt: null,
      createdAt: { gt: new Date(Date.now() - LANDING_MS) },
    },
    orderBy: { id: 'desc' },
    take: 50,
    select: { artJobId: true },
  })
  return rows.map((row) => row.artJobId)
}

/** Pictures asked for in a chat that nothing has started drawing yet. The art
 * delay lets these through, and only these. Any error lets none through. */
export async function waitingChatDrawingJobs(): Promise<number[]> {
  try {
    const ids = await openJobIds()
    if (!ids.length) return []
    const jobs = await prisma.artJob.findMany({
      where: { id: { in: ids }, status: 'PENDING' },
      select: { id: true },
    })
    return jobs.map((job) => job.id)
  } catch {
    return []
  }
}

/** Whether the home computer should let go of the chat model for a picture
 * that was asked for and may be drawn now. */
export async function chatDrawingIsNext(): Promise<boolean> {
  const jobs = await waitingChatDrawingJobs()
  if (!jobs.length) return false
  const stopped = await Promise.all([
    isQueuePaused(),
    chatArtHold().then((hold) => hold.held),
    artHeldForCall(),
  ])
  return !stopped.includes(true)
}

/** Sends each finished picture into the thread that asked for it, once. */
export async function landChatDrawings(userId: number, threadId?: number) {
  try {
    await landFinished(userId, threadId)
  } catch (error) {
    // The chat itself still opens; the next look tries again.
    console.error('[chat drawing] not landed:', (error as Error)?.message)
  }
}

async function landFinished(userId: number, threadId?: number) {
  const open = await prisma.chatDrawing.findMany({
    where: {
      userId,
      landedAt: null,
      createdAt: { gt: new Date(Date.now() - LANDING_MS) },
      ...(threadId ? { threadId } : {}),
    },
    orderBy: { id: 'asc' },
    take: 50,
  })
  if (!open.length) return
  const jobs = await prisma.artJob.findMany({
    where: {
      id: { in: open.map((row) => row.artJobId) },
      userId,
      status: 'DONE',
      artImageId: { not: null },
    },
    select: { id: true, artImageId: true },
  })
  for (const drawing of open) {
    const job = jobs.find((row) => row.id === drawing.artJobId)
    if (!job) continue
    // Whoever deleted the request, or her answer to it, took it back.
    const asked = [drawing.askedById, drawing.messageId]
    const kept = await prisma.chatMessage.count({
      where: { id: { in: asked }, threadId: drawing.threadId },
    })
    if (kept < asked.length) {
      await prisma.chatDrawing.deleteMany({
        where: { id: drawing.id, landedAt: null },
      })
      continue
    }
    await prisma.$transaction(async (tx) => {
      const now = new Date()
      const claimed = await tx.chatDrawing.updateMany({
        where: { id: drawing.id, landedAt: null },
        data: { landedAt: now, artImageId: job.artImageId },
      })
      if (claimed.count !== 1) return
      const message = await tx.chatMessage.create({
        data: {
          threadId: drawing.threadId,
          sender: 'PARTNER',
          kind: 'TEXT',
          content: drawingLandedText(drawing.subject),
          status: 'DONE',
          clientId: 'drawn:' + drawing.id,
          createdAt: now,
        },
        select: { id: true },
      })
      await tx.chatDrawing.update({
        where: { id: drawing.id },
        data: { pictureMessageId: message.id },
      })
      await tx.chatThread.update({
        where: { id: drawing.threadId },
        data: { lastMessageAt: now, unreadCount: { increment: 1 } },
      })
    })
  }
}

async function waitReason(): Promise<ChatDrawingWait> {
  const [paused, hold, call, running] = await Promise.all([
    isQueuePaused(),
    chatArtHold(),
    artHeldForCall(),
    prisma.artJob.count({ where: { status: 'RUNNING' } }),
  ])
  if (paused) return 'paused'
  if (call) return 'call'
  if (hold.held) return 'held'
  if (running) return 'others'
  return chatWorkerProblem(0, null) === 'away' ? 'away' : 'soon'
}

export type ShownDrawing = {
  drawing?: ChatDrawing
  picture?: { isMature: boolean; drawn: string }
}

/** What each text shows of a picture she drew or is drawing. A copy in a
 * thread carried on from this one shows the same as the original. */
export async function chatDrawingsOf(
  userId: number,
  messages: readonly { id: number; sourceMessageId: number | null }[],
): Promise<Map<number, ShownDrawing>> {
  const shown = new Map<number, ShownDrawing>()
  const origin = (row: { id: number; sourceMessageId: number | null }) =>
    row.sourceMessageId ?? row.id
  const ids = messages.map(origin)
  if (!ids.length) return shown
  const rows = await prisma.chatDrawing.findMany({
    where: {
      userId,
      OR: [{ messageId: { in: ids } }, { pictureMessageId: { in: ids } }],
    },
  })
  if (!rows.length) return shown
  const open = rows.filter((row) => !row.landedAt)
  const jobs = open.length
    ? await prisma.artJob.findMany({
        where: { id: { in: open.map((row) => row.artJobId) } },
        select: { id: true, status: true },
      })
    : []
  const wait = jobs.some((job) => job.status === 'PENDING')
    ? await waitReason()
    : 'soon'
  for (const message of messages) {
    const id = origin(message)
    const arrived = rows.find((row) => row.pictureMessageId === id)
    const asked = rows.find((row) => row.messageId === id)
    if (arrived)
      shown.set(message.id, {
        picture: {
          isMature: arrived.isMature,
          drawn: drawingLabel(arrived.subject),
        },
      })
    else if (asked)
      shown.set(message.id, {
        drawing: chatDrawing(
          jobs.find((job) => job.id === asked.artJobId),
          !!asked.landedAt,
          wait,
        ),
      })
  }
  return shown
}

/** The picture a text of hers carries, sized for the chat or for a full look. */
export async function readChatDrawing(
  userId: number,
  message: { id: number; sourceMessageId: number | null },
  full: boolean,
) {
  const row = await prisma.chatDrawing.findFirst({
    where: { userId, pictureMessageId: message.sourceMessageId ?? message.id },
    select: { artImageId: true, isMature: true },
  })
  const image = row?.artImageId
    ? await prisma.artImage.findFirst({
        where: { id: row.artImageId, userId, isActive: true },
        select: { isMature: true },
      })
    : null
  const bytes = image ? await readArtImageBytes(row!.artImageId) : null
  if (!row || !image || !bytes) return null
  const size = full ? FULL : PREVIEW
  const { data, info } = await sharp(Buffer.from(bytes.base64, 'base64'))
    .resize(size, size, { fit: 'inside', withoutEnlargement: true })
    .jpeg({ quality: full ? 92 : 82 })
    .toBuffer({ resolveWithObject: true })
  return {
    jpeg: data.toString('base64'),
    width: info.width,
    height: info.height,
    isMature: row.isMature || image.isMature === true,
  }
}

/** Her words, with the truth added when they promise a picture that nobody
 * started. A small chat model says so whatever its instructions are. */
export async function honestAboutPictures<T extends { content: string }>(
  threadId: number,
  parts: readonly T[],
): Promise<T[]> {
  if (!parts.some((part) => claimsPicture(part.content))) return [...parts]
  const thread = await prisma.chatThread.findUnique({
    where: { id: threadId },
    select: { botId: true },
  })
  const bot = thread?.botId
    ? await prisma.bot.findUnique({
        where: { id: thread.botId },
        select: { slug: true },
      })
    : null
  if (!companionOfSlug(bot?.slug)) return [...parts]
  const started = await prisma.chatDrawing.count({
    where: {
      threadId,
      OR: [
        { createdAt: { gt: new Date(Date.now() - RECENT_MS) } },
        { landedAt: { gt: new Date(Date.now() - RECENT_MS) } },
      ],
    },
  })
  if (started) return [...parts]
  return parts.map((part, index) =>
    index === parts.length - 1
      ? { ...part, content: `${part.content}\n\n${NO_PICTURE_STARTED}` }
      : part,
  )
}
