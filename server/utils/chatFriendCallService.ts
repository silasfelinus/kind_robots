// server/utils/chatFriendCallService.ts
//
// Chat Friend voice calls (chat-friend phase 4). A call is a lease on the
// home GPU for conversation: while one is RINGING or CONNECTED the art claim
// hands out no new work (artHeldForCall), so the running art job finishes and
// the next call turn gets the GPU. The art queue's own pause row is never
// touched, because the home scheduler holds text too while art is paused.
// Speech runs in the caller's browser; the server only sees call turns as
// text. Protect art (QueueControl row 4) keeps calls from pausing art, and a
// call ends on its own after it goes quiet or the caller's tab stops polling.
import { createError } from 'h3'
import prisma from './prisma'
import { userHasRole, userIsAdmin } from './authUser'
import type { requireVoiceSettingUser } from './characterVoiceSettings'
import { chatArtDelay } from './chatArtDelay'
import { chatArtHold } from './chatArtHold'
import { recentChatFile } from './chatFiles'
import { recallForPrompt, ensureBond } from './chatFriendMemoryService'
import { parseTextJobEnqueue, textJobDefaultsFromEnv } from './textJobContract'
import { replyTokenBudget } from '@/utils/serendipityChatPreset'
import { companionOfSlug } from '@/utils/voiceNote'
import { chatFriendEnabled, chatFriendModel } from './chatFriendService'
import { chatJobRequest } from './chatForumBots'
import {
  answerCompanionToolQuestion,
  chatToolHonesty,
} from './serendipityChatTools'
import { fileInstruction } from '@/utils/chatFile'
import { historyMessages } from '@/utils/chatFriend'
import {
  CHAT_CALL_HISTORY,
  CHAT_CALL_SUMMARY_KIND,
  CHAT_CALL_TURN_DEADLINE_MS,
  CHAT_CALL_TURN_KIND,
  CHAT_CALL_TURN_PRIORITY,
  CHAT_CALL_TURN_TOKENS,
  PROTECT_ART_CONTROL_ID,
  callExpiry,
  callInstruction,
  callJobKey,
  callSummaryLine,
  callVoiceFor,
  conversationHint,
  isLiveCallStatus,
  pickupLine,
  type ChatCallEndReason,
} from '@/utils/chatFriendCall'
import {
  characterVoiceKey,
  profileCallVoice,
} from '@/utils/characterVoiceProfile'
import { decodeVoiceSetting } from '@/utils/characterVoiceStorage'

type ChatAuth = Awaited<ReturnType<typeof requireVoiceSettingUser>>

type CallThread = {
  id: number
  userId: number
  partnerKey: string
  botId: number | null
  characterId: number | null
  forumBotId?: number | null
  callVoice?: string | null
}

type CallRow = NonNullable<Awaited<ReturnType<typeof findLiveCallRow>>>

const LIVE = { in: ['RINGING', 'CONNECTED'] }

function findLiveCallRow() {
  return prisma.chatCall.findFirst({
    where: { status: LIVE },
    orderBy: { id: 'desc' },
  })
}

export async function protectArtState() {
  try {
    const row = await prisma.queueControl.findUnique({
      where: { id: PROTECT_ART_CONTROL_ID },
    })
    return {
      protected: row?.paused === true,
      by: row?.paused ? (row.pausedBy ?? null) : null,
      at: row?.paused && row.pausedAt ? row.pausedAt.toISOString() : null,
    }
  } catch {
    return { protected: false, by: null, at: null }
  }
}

export async function setProtectArt(on: boolean, by: string) {
  const data = {
    paused: on,
    pausedBy: on ? by : null,
    pausedAt: on ? new Date() : null,
    note: on ? 'Art protected from voice calls' : 'Voice calls may pause art',
  }
  await prisma.queueControl.upsert({
    where: { id: PROTECT_ART_CONTROL_ID },
    create: { id: PROTECT_ART_CONTROL_ID, ...data },
    update: data,
  })
  if (on) {
    const live = await findLiveCallRow()
    if (live) await endCall(live, 'ART_PROTECTED', by)
  }
  return protectArtState()
}

async function artRunning(): Promise<boolean> {
  try {
    return (await prisma.artJob.count({ where: { status: 'RUNNING' } })) > 0
  } catch {
    return false
  }
}

/** Ends a live call: the thread gets one summary line and the bond counts
 * the call. Safe to call twice; only the first end writes anything. */
export async function endCall(
  call: CallRow,
  reason: ChatCallEndReason,
  by: string | null = null,
) {
  const now = new Date()
  const claimed = await prisma.chatCall.updateMany({
    where: { id: call.id, status: LIVE },
    data: {
      status: 'ENDED',
      endedAt: now,
      endReason: reason,
      endedBy: by ? by.slice(0, 255) : null,
    },
  })
  if (claimed.count !== 1) return false
  const connected = call.connectedAt !== null
  await prisma.chatMessage.create({
    data: {
      threadId: call.threadId,
      sender: 'SYSTEM',
      kind: CHAT_CALL_SUMMARY_KIND,
      content: callSummaryLine({
        connected,
        lengthMs: connected ? now.getTime() - call.connectedAt!.getTime() : 0,
        turnCount: call.turnCount,
        reason,
      }),
      status: 'DONE',
      createdAt: now,
    },
  })
  await prisma.chatThread.updateMany({
    where: { id: call.threadId },
    data: { lastMessageAt: now },
  })
  if (connected)
    await prisma.partnerBond.updateMany({
      where: { userId: call.userId, partnerKey: call.partnerKey },
      data: { callCount: { increment: 1 }, lastSeenAt: now },
    })
  return true
}

/** The one live call, after ending it if it went quiet or lost its caller. */
export async function liveCall(now = new Date()) {
  const call = await findLiveCallRow()
  if (!call) return null
  const expired = callExpiry(call, now)
  if (!expired) return call
  await endCall(call, expired)
  return null
}

/** True while a voice call holds the GPU, so the art claim hands out nothing.
 * A missing table or any read error never holds art. */
export async function artHeldForCall(): Promise<boolean> {
  try {
    return (await liveCall()) !== null
  } catch {
    return false
  }
}

export function publicCall(
  call: CallRow,
  extra: { voice: string; protectArt: boolean },
) {
  return {
    id: call.id,
    threadId: call.threadId,
    status: call.status,
    artWasBusy: call.artWasBusy,
    createdAt: call.createdAt,
    connectedAt: call.connectedAt,
    endedAt: call.endedAt,
    endReason: call.endReason,
    turnCount: call.turnCount,
    voice: extra.voice,
    protectArt: extra.protectArt,
  }
}

export async function findOwnCall(auth: ChatAuth, id: number) {
  if (!Number.isSafeInteger(id) || id <= 0) return null
  return prisma.chatCall.findFirst({ where: { id, userId: auth.user.id } })
}

/** Starts a call on a thread, or returns the caller's own live call. */
export async function startCall(auth: ChatAuth, thread: CallThread) {
  if (!(await chatFriendEnabled()))
    throw createError({ statusCode: 409, message: 'Chat is resting.' })
  if ((await protectArtState()).protected)
    throw createError({
      statusCode: 409,
      message: 'Art is protected right now, so calls are off. Texting works.',
    })
  const live = await liveCall()
  if (live) {
    if (live.userId === auth.user.id && live.threadId === thread.id) return live
    if (live.userId === auth.user.id) await endCall(live, 'HUNG_UP')
    else
      throw createError({
        statusCode: 409,
        message: 'Someone else is on a call right now. Texting works.',
      })
  }
  await ensureBond(thread)
  const busy = await artRunning()
  const now = new Date()
  return prisma.chatCall.create({
    data: {
      threadId: thread.id,
      userId: auth.user.id,
      partnerKey: thread.partnerKey,
      status: busy ? 'RINGING' : 'CONNECTED',
      artWasBusy: busy,
      connectedAt: busy ? null : now,
      heartbeatAt: now,
    },
  })
}

/** One caller poll: keeps the call alive, ends it when it should end, and
 * connects a ringing call once the running art job has finished. */
export async function touchCall(call: CallRow, partnerName: string) {
  const now = new Date()
  if (!isLiveCallStatus(call.status)) return call
  const expired = callExpiry(call, now)
  if (expired) {
    await endCall(call, expired)
    return (await prisma.chatCall.findUnique({ where: { id: call.id } }))!
  }
  if (call.status === 'RINGING' && !(await artRunning())) {
    const connected = await prisma.chatCall.updateMany({
      where: { id: call.id, status: 'RINGING' },
      data: { status: 'CONNECTED', connectedAt: now, heartbeatAt: now },
    })
    if (connected.count === 1)
      await prisma.chatMessage.create({
        data: {
          threadId: call.threadId,
          sender: 'PARTNER',
          kind: CHAT_CALL_TURN_KIND,
          content: pickupLine(call.id + partnerName.length),
          expression: 'JOYFUL',
          status: 'DONE',
          createdAt: now,
        },
      })
  } else {
    await prisma.chatCall.updateMany({
      where: { id: call.id, status: LIVE },
      data: { heartbeatAt: now },
    })
  }
  return (await prisma.chatCall.findUnique({ where: { id: call.id } }))!
}

/** Saves one spoken turn. The reply job is queued by ensureCallReplyJob. */
export async function addCallTurn(
  call: CallRow,
  turn: { content: string; requestId: string },
) {
  if (call.status !== 'CONNECTED')
    throw createError({
      statusCode: 409,
      message:
        call.status === 'RINGING'
          ? 'Still ringing. The call connects when art finishes its current picture.'
          : 'This call has ended.',
    })
  const now = new Date()
  try {
    await prisma.chatMessage.create({
      data: {
        threadId: call.threadId,
        sender: 'USER',
        kind: CHAT_CALL_TURN_KIND,
        content: turn.content,
        status: 'DELIVERED',
        clientId: turn.requestId,
        createdAt: now,
      },
    })
  } catch (error) {
    if ((error as { code?: string } | null)?.code === 'P2002') return false
    throw error
  }
  await prisma.chatCall.updateMany({
    where: { id: call.id, status: 'CONNECTED' },
    data: {
      turnCount: { increment: 1 },
      lastTurnAt: now,
      heartbeatAt: now,
    },
  })
  await prisma.chatThread.updateMany({
    where: { id: call.threadId },
    data: { lastMessageAt: now },
  })
  return true
}

/** Queues one fast reply job for the newest unanswered call turn, unless a
 * reply is already on its way. Texts and earlier calls ride along as
 * history, so the call picks up where the texting left off. */
export async function ensureCallReplyJob(
  auth: ChatAuth,
  thread: CallThread,
  call: CallRow,
  system: string,
) {
  if (call.status !== 'CONNECTED') return false
  const inFlight = await prisma.chatMessage.count({
    where: {
      threadId: thread.id,
      sender: 'USER',
      status: { in: ['DELIVERED', 'READ'] },
      textJobId: { not: null },
    },
  })
  if (inFlight) return false
  const target = await prisma.chatMessage.findFirst({
    where: {
      threadId: thread.id,
      sender: 'USER',
      kind: CHAT_CALL_TURN_KIND,
      status: 'DELIVERED',
      textJobId: null,
      createdAt: { gte: call.createdAt },
    },
    orderBy: { id: 'desc' },
    select: { id: true, content: true, kind: true },
  })
  if (!target) return false
  if (await answerCompanionToolQuestion(auth, thread.id, target, call.id))
    return false
  const model = await chatFriendModel(auth, thread)
  if (!model) {
    await prisma.chatMessage.updateMany({
      where: { id: target.id, status: 'DELIVERED', textJobId: null },
      data: {
        status: 'FAILED',
        error: 'No verified local text model is set up yet.',
      },
    })
    return false
  }
  const recent = await prisma.chatMessage.findMany({
    where: { threadId: thread.id, sender: { in: ['USER', 'PARTNER'] } },
    orderBy: { id: 'desc' },
    take: CHAT_CALL_HISTORY + 8,
    select: { id: true, sender: true, content: true, status: true },
  })
  const ordered = recent.reverse()
  const unanswered = ordered.filter(
    (row) => row.sender === 'USER' && row.status === 'DELIVERED',
  )
  const answered = ordered.filter(
    (row) => !(row.sender === 'USER' && row.status === 'DELIVERED'),
  )
  const turns = historyMessages([...answered, ...unanswered], CHAT_CALL_HISTORY)
  if (!turns.length || turns[turns.length - 1]!.role !== 'user') return false
  const viewerName = auth.user.username?.trim() || 'a friend'
  const memory = await recallForPrompt(
    auth,
    thread,
    unanswered.map((row) => row.content),
  )
  const hasFile = await recentChatFile(thread.id)
  const honesty = await chatToolHonesty(
    { ...thread, origin: 'DIRECT' },
    unanswered.map((row) => row.content),
  )
  const now = new Date()
  const key = callJobKey(thread.id, target.id) + ':' + now.getTime()
  const parsed = parseTextJobEnqueue(
    {
      provider: 'ollama',
      model,
      messages: [
        {
          role: 'system',
          content: [
            system,
            memory,
            callInstruction(viewerName),
            hasFile ? fileInstruction(viewerName) : '',
            honesty,
          ]
            .filter(Boolean)
            .join('\n\n'),
        },
        ...turns,
      ],
      format: 'text',
      maxTokens: replyTokenBudget(model, CHAT_CALL_TURN_TOKENS),
      maxAttempts: 2,
      priority: CHAT_CALL_TURN_PRIORITY,
      deadlineAt: new Date(
        now.getTime() + CHAT_CALL_TURN_DEADLINE_MS,
      ).toISOString(),
      idempotencyKey: key,
    },
    textJobDefaultsFromEnv(process.env),
    now,
  )
  const request = await chatJobRequest(thread, parsed.request)
  try {
    await prisma.$transaction(async (tx) => {
      const job = await tx.textJob.create({
        data: {
          userId: auth.user.id,
          provider: parsed.provider,
          model: parsed.model,
          priority: parsed.priority,
          deadlineAt: parsed.deadlineAt,
          notBefore: parsed.notBefore,
          maxAttempts: parsed.maxAttempts,
          idempotencyKey: key,
          request,
        },
      })
      const linked = await tx.chatMessage.updateMany({
        where: { id: target.id, status: 'DELIVERED', textJobId: null },
        data: { textJobId: job.id },
      })
      if (linked.count !== 1) throw new Error('call turn already linked')
    })
    return true
  } catch (error) {
    if (
      (error as { code?: string } | null)?.code === 'P2002' ||
      (error as Error | null)?.message === 'call turn already linked'
    )
      return false
    throw error
  }
}

/** The call's own turns, oldest first, after the last one the caller has. */
export async function callMessages(call: CallRow, after: number) {
  return prisma.chatMessage.findMany({
    where: {
      threadId: call.threadId,
      kind: CHAT_CALL_TURN_KIND,
      createdAt: { gte: call.createdAt },
      ...(after > 0 ? { id: { gt: after } } : {}),
    },
    orderBy: { id: 'asc' },
    take: 60,
  })
}

/** Whether the partner is thinking about the newest call turn right now. */
export async function callThinking(call: CallRow) {
  const waiting = await prisma.chatMessage.count({
    where: {
      threadId: call.threadId,
      sender: 'USER',
      kind: CHAT_CALL_TURN_KIND,
      status: { in: ['DELIVERED', 'READ'] },
      createdAt: { gte: call.createdAt },
    },
  })
  return waiting > 0
}

/** Why the newest call turn got no reply, or null while nothing is wrong. */
export async function callProblem(call: CallRow) {
  const newest = await prisma.chatMessage.findFirst({
    where: {
      threadId: call.threadId,
      sender: 'USER',
      kind: CHAT_CALL_TURN_KIND,
      createdAt: { gte: call.createdAt },
    },
    orderBy: { id: 'desc' },
    select: { status: true, error: true },
  })
  return newest?.status === 'FAILED'
    ? newest.error || 'That one got no reply. Say it again.'
    : null
}

export async function setCallVoice(thread: CallThread, voice: string) {
  await prisma.chatThread.update({
    where: { id: thread.id },
    data: { callVoice: voice },
  })
  return callVoiceFor(thread.partnerKey, voice)
}

/** Whose voice settings a chat uses, or null for a partner without a slug. */
export async function partnerVoiceSubject(
  thread: Pick<CallThread, 'botId' | 'characterId'>,
): Promise<{ kind: 'bot' | 'character' | 'assistant'; id: string } | null> {
  const row = thread.botId
    ? await prisma.bot.findUnique({
        where: { id: thread.botId },
        select: { slug: true },
      })
    : thread.characterId
      ? await prisma.character.findUnique({
          where: { id: thread.characterId },
          select: { slug: true },
        })
      : null
  const companion = thread.botId ? companionOfSlug(row?.slug) : null
  if (companion) return { kind: 'assistant', id: companion }
  return row?.slug
    ? { kind: thread.botId ? 'bot' : 'character', id: row.slug }
    : null
}

/** The Kokoro voice saved on the partner's shared character voice profile. */
export async function sharedCallVoice(thread: CallThread) {
  const subject = await partnerVoiceSubject(thread)
  if (!subject) return null
  const setting = await prisma.characterVoiceSetting.findUnique({
    where: {
      userId_subjectKey: {
        userId: thread.userId,
        subjectKey: characterVoiceKey(subject),
      },
    },
    select: { subjectKey: true, revision: true, profileJson: true },
  })
  if (!setting) return null
  try {
    return profileCallVoice(decodeVoiceSetting(setting))
  } catch {
    return null
  }
}

export async function threadCallVoice(thread: CallThread) {
  return callVoiceFor(
    thread.partnerKey,
    thread.callVoice,
    thread.callVoice ? null : await sharedCallVoice(thread),
  )
}

/** Who holds the GPU for a call, for the art queue page. */
export async function artHoldSummary() {
  const [call, protect, chat, delay] = await Promise.all([
    liveCall(),
    protectArtState(),
    chatArtHold(),
    chatArtDelay(),
  ])
  if (!call) return { protectArt: protect, chat, delay, call: null }
  const owner = await prisma.user.findUnique({
    where: { id: call.userId },
    select: { username: true },
  })
  return {
    protectArt: protect,
    chat,
    delay,
    call: {
      id: call.id,
      status: call.status,
      createdAt: call.createdAt,
      connectedAt: call.connectedAt,
      caller: owner?.username ?? 'someone',
    },
  }
}

/** Ends whichever call holds the GPU, from the art queue page's Unpause. */
export async function endLiveCallForArt(by: string) {
  const call = await findLiveCallRow()
  if (!call) return false
  return endCall(call, 'ART_UNPAUSED', by)
}

/** The text worker summary hint while a call holds the GPU. */
export async function callConversationHint() {
  try {
    const call = await liveCall()
    if (!call) return null
    const [user, thread] = await Promise.all([
      prisma.user.findUnique({
        where: { id: call.userId },
        select: {
          id: true,
          isActive: true,
          Role: true,
          showMature: true,
          UserRoles: { select: { role: true } },
        },
      }),
      prisma.chatThread.findFirst({
        where: {
          id: call.threadId,
          userId: call.userId,
          partnerKey: call.partnerKey,
        },
        select: { botId: true, characterId: true, forumBotId: true },
      }),
    ])
    if (
      !user ||
      !user.isActive ||
      (!userIsAdmin(user) && !userHasRole(user, 'FAMILY')) ||
      !thread
    )
      return null
    const model = await chatFriendModel({ user }, thread)
    return conversationHint(model, call.heartbeatAt)
  } catch {
    return null
  }
}
