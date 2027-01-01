// server/utils/chatDeletion.ts
//
// Deletes one text, or a whole thread, from the viewer's own chats for good.
// A deleted text also leaves whatever would hand it to a model again: the
// reply that is waiting in line, the memory digest that has not run yet, the
// queue's old job rows and any walk-in's handoff. A deleted thread takes its
// pictures, its files, its calls and what the partner learned in it along.
// Files go last, so that one that will not go keeps its text too. Copies in a
// thread that was started from a reply are that thread's own and stay.
import { createError } from 'h3'
import type { Prisma } from '~/prisma/generated/prisma/client'
import prisma from './prisma'
import { removeChatFiles } from './chatFileFolder'
import { liveCall } from './chatFriendCallService'
import { findThreadText } from './chatThreadBranch'
import { TEXT_JOB_TERMINAL_STATUSES } from './textJobContract'
import {
  emptiedJob,
  sceneWithout,
  threadJobPrefixes,
} from '@/utils/chatDeletion'
import { parseScene, serializeScene } from '@/utils/chatFriendEncounter'
import { replyJobKey } from '@/utils/chatFriend'
import { CHAT_CALL_TURN_KIND } from '@/utils/chatFriendCall'

type ChatTransaction = Parameters<Parameters<typeof prisma.$transaction>[0]>[0]
type OwnThread = { id: number; userId: number; partnerKey: string }

const JOB_BATCH = 100
/** The job that wrote a text was queued before the text itself. */
const LONGEST_REPLY_MS = 24 * 60 * 60_000

async function requireNoLiveCall(threadId: number) {
  const live = await liveCall()
  if (live?.threadId === threadId)
    throw createError({
      statusCode: 409,
      message: 'Hang up first, then delete it.',
    })
}

async function cancelJobs(
  tx: ChatTransaction,
  where: Prisma.TextJobWhereInput,
) {
  const now = new Date()
  await tx.textJob.updateMany({
    where: { AND: [where, { status: 'PENDING' }] },
    data: { status: 'CANCELLED', cancelRequestedAt: now, finishedAt: now },
  })
  await tx.textJob.updateMany({
    where: { AND: [where, { status: 'CLAIMED', cancelRequestedAt: null }] },
    data: { cancelRequestedAt: now },
  })
}

/** Pictures asked for in a deleted text: one that waits is no longer drawn.
 * A finished one stays in the account's own private art. */
async function forgetDrawings(
  tx: ChatTransaction,
  where: Prisma.ChatDrawingWhereInput,
) {
  const rows = await tx.chatDrawing.findMany({
    where,
    select: { id: true, artJobId: true },
  })
  if (!rows.length) return
  await tx.artJob.updateMany({
    where: { id: { in: rows.map((row) => row.artJobId) }, status: 'PENDING' },
    data: { status: 'CANCELLED', error: 'The text that asked was deleted.' },
  })
  await tx.chatDrawing.deleteMany({
    where: { id: { in: rows.map((row) => row.id) } },
  })
}

/** Takes the words out of a thread's finished jobs, oldest first. */
async function emptyJobs(thread: OwnThread, since?: Date) {
  let after = 0
  for (;;) {
    const jobs = await prisma.textJob.findMany({
      where: {
        id: { gt: after },
        userId: thread.userId,
        status: { in: [...TEXT_JOB_TERMINAL_STATUSES] },
        ...(since ? { createdAt: { gte: since } } : {}),
        OR: threadJobPrefixes(thread.id).map((prefix) => ({
          idempotencyKey: { startsWith: prefix },
        })),
      },
      orderBy: { id: 'asc' },
      take: JOB_BATCH,
      select: { id: true, request: true, result: true },
    })
    for (const job of jobs)
      await prisma.textJob.update({
        where: { id: job.id },
        data: emptiedJob(job),
      })
    if (jobs.length < JOB_BATCH) return
    after = jobs[jobs.length - 1]!.id
  }
}

/** The chat itself is already gone, so a failure here only leaves old words in
 * the queue's own rows. */
async function forgetJobs(thread: OwnThread, since?: Date) {
  try {
    await emptyJobs(thread, since)
  } catch (error) {
    console.warn('[chat-friend] could not empty old jobs', error)
  }
}

/** Walk-ins from this thread were handed its last few lines. */
async function trimHandoffs(
  tx: ChatTransaction,
  thread: OwnThread,
  content: string | null,
) {
  const rows = await tx.chatThread.findMany({
    where: {
      userId: thread.userId,
      scene: { contains: `"fromThreadId":${thread.id}` },
    },
    select: { id: true, scene: true },
  })
  for (const row of rows) {
    const scene = sceneWithout(parseScene(row.scene), thread.id, content)
    if (scene)
      await tx.chatThread.update({
        where: { id: row.id },
        data: { scene: serializeScene(scene) },
      })
  }
}

/** Deletes one text of the thread. False when it is not there. */
export async function deleteThreadText(thread: OwnThread, messageId: number) {
  const message = await findThreadText(thread.id, messageId)
  if (!message) return false
  await requireNoLiveCall(thread.id)
  await prisma.$transaction(async (tx) => {
    if (message.textJobId)
      await cancelJobs(tx, { id: message.textJobId, userId: thread.userId })
    const waiting = await tx.chatMessage.findMany({
      where: {
        threadId: thread.id,
        id: { not: message.id },
        sender: 'USER',
        status: 'DELIVERED',
        textJobId: { not: null },
      },
      select: { id: true, textJobId: true },
    })
    for (const row of waiting) {
      const stopped = await tx.textJob.updateMany({
        where: {
          id: row.textJobId!,
          status: 'PENDING',
          idempotencyKey: { startsWith: replyJobKey(thread.id, row.id) + ':' },
        },
        data: {
          status: 'CANCELLED',
          cancelRequestedAt: new Date(),
          finishedAt: new Date(),
        },
      })
      if (stopped.count)
        await tx.chatMessage.update({
          where: { id: row.id },
          data: { textJobId: null },
        })
    }
    const bond = await tx.partnerBond.findUnique({
      where: {
        userId_partnerKey: {
          userId: thread.userId,
          partnerKey: thread.partnerKey,
        },
      },
    })
    if (
      bond?.memoryJobId &&
      message.id > bond.memoryThroughId &&
      message.id <= (bond.memoryJobThrough ?? 0)
    ) {
      await cancelJobs(tx, { id: bond.memoryJobId, userId: thread.userId })
      await tx.partnerBond.update({
        where: { id: bond.id },
        data: { memoryJobId: null, memoryJobThrough: null },
      })
    }
    await tx.serendipityRequest.updateMany({
      where: { threadId: thread.id, askedById: message.id, status: 'PROPOSED' },
      data: { status: 'DROPPED' },
    })
    // The picture itself stays in the account's own private art.
    await tx.chatDrawing.deleteMany({
      where: { threadId: thread.id, pictureMessageId: message.id },
    })
    await trimHandoffs(tx, thread, message.content)
    await forgetDrawings(tx, {
      threadId: thread.id,
      OR: [
        { messageId: message.id },
        { pictureMessageId: message.id },
        { askedById: message.id, landedAt: null },
      ],
    })
    const files = await tx.chatMessageAttachment.findMany({
      where: { messageId: message.id },
      select: { storageKey: true },
    })
    await tx.chatMessage.deleteMany({
      where: { id: message.id, threadId: thread.id },
    })
    const newest = await tx.chatMessage.findFirst({
      where: { threadId: thread.id },
      orderBy: { id: 'desc' },
      select: { createdAt: true },
    })
    await tx.chatThread.update({
      where: { id: thread.id },
      data: { lastMessageAt: newest?.createdAt ?? null },
    })
    if (
      message.sender === 'PARTNER' &&
      message.kind !== CHAT_CALL_TURN_KIND &&
      !message.readByUserAt
    )
      await tx.chatThread.updateMany({
        where: { id: thread.id, unreadCount: { gt: 0 } },
        data: { unreadCount: { decrement: 1 } },
      })
    await removeChatFiles(files.map((file) => file.storageKey))
  })
  await forgetJobs(
    thread,
    new Date(message.createdAt.getTime() - LONGEST_REPLY_MS),
  )
  return true
}

/** Deletes a thread with everything in it. */
export async function deleteThread(thread: OwnThread) {
  await requireNoLiveCall(thread.id)
  const owner = { userId: thread.userId, partnerKey: thread.partnerKey }
  await prisma.$transaction(async (tx) => {
    await cancelJobs(tx, {
      userId: thread.userId,
      OR: threadJobPrefixes(thread.id).map((prefix) => ({
        idempotencyKey: { startsWith: prefix },
      })),
    })
    await tx.serendipityRequest.updateMany({
      where: { threadId: thread.id, status: 'PROPOSED' },
      data: { status: 'DROPPED' },
    })
    await trimHandoffs(tx, thread, null)
    await tx.chatMessage.updateMany({
      where: { linkThreadId: thread.id, thread: { userId: thread.userId } },
      data: { linkThreadId: null },
    })
    await tx.chatCall.deleteMany({
      where: { threadId: thread.id, userId: thread.userId },
    })
    await tx.partnerMemory.deleteMany({
      where: { ...owner, sourceThreadId: thread.id },
    })
    const bond = await tx.partnerBond.findUnique({
      where: { userId_partnerKey: owner },
      select: {
        id: true,
        memoryJobId: true,
        memoryJobThrough: true,
        memoryThroughId: true,
      },
    })
    if (bond) {
      const first = await tx.chatMessage.findFirst({
        where: { threadId: thread.id },
        orderBy: { id: 'asc' },
        select: { id: true },
      })
      if (first && bond.memoryJobId && first.id <= (bond.memoryJobThrough ?? 0))
        await cancelJobs(tx, { id: bond.memoryJobId, userId: thread.userId })
      if (
        first &&
        first.id <= Math.max(bond.memoryThroughId, bond.memoryJobThrough ?? 0)
      ) {
        await tx.partnerBond.updateMany({
          where: { id: bond.id, ...owner },
          data: {
            ...(first.id <= bond.memoryThroughId
              ? { rollingSummary: null }
              : {}),
            ...(first.id <= (bond.memoryJobThrough ?? 0)
              ? { memoryJobId: null, memoryJobThrough: null }
              : {}),
          },
        })
      }
    }
    await forgetDrawings(tx, { threadId: thread.id })
    const files = await tx.chatMessageAttachment.findMany({
      where: { message: { threadId: thread.id } },
      select: { storageKey: true },
    })
    await tx.chatThread.deleteMany({
      where: { id: thread.id, userId: thread.userId },
    })
    await removeChatFiles(files.map((file) => file.storageKey))
  })
  await forgetJobs(thread)
}
