import prisma from './prisma'
import { userHasRole, withAdminFlag } from './authUser'
import { viewerShowsMature } from './contentAccess'
import { runSerendipityTool } from './serendipityTools'
import {
  chatToolReadPlan,
  chatToolReadReceipt,
} from '@/utils/serendipityChatTools'
import { companionOfSlug } from '@/utils/voiceNote'
import { defaultThreadTitle } from '@/utils/chatPartnerThreadHistory'
import { CHAT_CALL_TURN_KIND } from '@/utils/chatFriendCall'

type Caller = { user: { id: number }; isAdmin: boolean }
type Target = { id: number; content: string; kind: string }

const roles = { UserRoles: { select: { role: true } } } as const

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

/** A deterministic tool receipt, not an LLM reply. Only a direct companion
 * thread can dispatch it. Do not copy upstream titles, logs or page text
 * into chat history (which is subsequently sent to the model). */
export async function answerCompanionToolQuestion(
  auth: Caller,
  threadId: number,
  target: Target,
  callId?: number,
): Promise<boolean> {
  const kind = callId === undefined ? 'TEXT' : CHAT_CALL_TURN_KIND
  if (target.kind !== kind) return false
  const plan = chatToolReadPlan(target.content)
  if (!plan) return false
  const thread = await prisma.chatThread.findFirst({
    where: { id: threadId, userId: auth.user.id },
    select: { botId: true, origin: true },
  })
  if (!thread?.botId || !['DIRECT', 'VOICE_NOTE'].includes(thread.origin))
    return false
  const bot = await prisma.bot.findUnique({
    where: { id: thread.botId },
    select: { slug: true, isActive: true },
  })
  const companion = companionOfSlug(bot?.slug)
  if (!bot?.isActive || !companion) return false

  const caller = await freshCaller(auth)
  if (!caller || (companion === 'sabrina' && !viewerShowsMature(caller)))
    return true
  const receipts = await Promise.all(
    plan.map(async (read) => {
      // Recheck before each dispatch, not just before creating the plan.
      const current = await freshCaller(auth)
      if (
        !current ||
        (companion === 'sabrina' && !viewerShowsMature(current))
      )
        return null
      const outcome = await runSerendipityTool(
        read.name,
        read.arg,
        { userId: current.id, isAdmin: current.isAdmin },
        read.text,
      )
      return chatToolReadReceipt(read, outcome)
    }),
  )
  if (receipts.some((receipt) => receipt === null)) return true
  const content = receipts.join('\n\n')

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
      (companion === 'sabrina' && !viewerShowsMature(current))
    )
      return
    const owned = await tx.chatThread.findFirst({
      where: { id: threadId, userId: current.id, botId: thread.botId },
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
    if (callId === undefined && owned.origin === 'DIRECT')
      await tx.chatThread.updateMany({
        where: { id: threadId, title: null, origin: 'DIRECT' },
        data: { title: defaultThreadTitle(threadId) },
      })
  })
  return true
}
