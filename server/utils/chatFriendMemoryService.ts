// server/utils/chatFriendMemoryService.ts
//
// Chat Friend memory (chat-friend phase 3). After a session goes quiet, or
// every 20 texts, a low-priority background TextJob reads the new texts and
// returns JSON: an updated summary, new memories with importance, closeness
// and any open threads the chat settled. Reads of a thread land that job and
// queue the next one, like replies. Each reply prompt then gets the summary,
// pinned memories and the memories that best match what was just said, found
// with MariaDB FULLTEXT search. Partners can also text first about an open
// thread, a few times a day at most and never in quiet hours.
import prisma from './prisma'
import { viewerShowsMature } from './contentAccess'
import { serendipityChatModels } from './serendipityChatModels'
import { parseTextJobEnqueue, textJobDefaultsFromEnv } from './textJobContract'
import { chatJobRequest } from './chatForumBots'
import { replyTokenBudget } from '@/utils/serendipityChatPreset'
import type { requireChatFriendUser } from './chatFriendService'
import { cleanReply } from '@/utils/chatFriend'
import {
  CHAT_FIRST_TEXT_DAILY_CAP,
  CHAT_FIRST_TEXT_DEADLINE_MS,
  CHAT_FIRST_TEXT_JOB_PREFIX,
  CHAT_FIRST_TEXT_KIND,
  CHAT_FIRST_TEXT_PRIORITY,
  CHAT_FIRST_TEXT_REPEAT_MS,
  CHAT_FIRST_TEXT_TOKENS,
  CHAT_MEMORY_DIGEST_BATCH,
  CHAT_MEMORY_JOB_DEADLINE_MS,
  CHAT_MEMORY_JOB_PREFIX,
  CHAT_MEMORY_JOB_PRIORITY,
  CHAT_MEMORY_JOB_TOKENS,
  CHAT_MEMORY_PINNED_RECALL,
  CHAT_MEMORY_RECALL,
  digestMessages,
  findDuplicate,
  firstTextAllowed,
  firstTextInstruction,
  inQuietHours,
  memoriesToPrune,
  memoryPrompt,
  nextAffinity,
  ownedPartnerMemoryScope,
  parseDigest,
  rankMemories,
  recallQuery,
  shouldDigest,
  type ChatMemoryRow,
  type PartnerMemoryThreadIdentity,
} from '@/utils/chatFriendMemory'
import { jobText } from '~/server/utils/chatFriendService'
import { withoutServiceDetails } from '@/utils/serendipityChatTools'

type ChatAuth = Awaited<ReturnType<typeof requireChatFriendUser>>

type ThreadRef = PartnerMemoryThreadIdentity

type PartnerThread = ThreadRef & { partnerKind: string }

const DIGEST_RETRY_MS = 10 * 60_000
const USER_SWEEP_MS = 2 * 60_000
const FIRST_TEXT_SWEEP_MS = 10 * 60_000
const lastSweep = new Map<number, number>()
const lastFirstTextSweep = new Map<number, number>()

export function viewerName(auth: ChatAuth): string {
  return auth.user.username?.trim() || 'a friend'
}

function viewerTimeZone(auth: ChatAuth): string | null {
  const zone = (auth.user as { timezone?: string | null }).timezone
  return typeof zone === 'string' && zone.trim() ? zone.trim() : null
}

export async function ensureBond(thread: ThreadRef) {
  return prisma.partnerBond.upsert({
    where: {
      userId_partnerKey: {
        userId: thread.userId,
        partnerKey: thread.partnerKey,
      },
    },
    create: {
      userId: thread.userId,
      partnerKey: thread.partnerKey,
      botId: thread.botId,
      characterId: thread.characterId,
    },
    update: {},
  })
}

function activeMemoryWhere(thread: ThreadRef) {
  return {
    userId: thread.userId,
    partnerKey: thread.partnerKey,
    isActive: true,
  }
}

async function queueLocalJob(
  auth: ChatAuth,
  input: {
    key: string
    messages: { role: 'system' | 'user' | 'assistant'; content: string }[]
    format: 'text' | 'json'
    maxTokens: number
    priority: number
    deadlineMs: number
  },
  thread: ThreadRef,
) {
  const models = await serendipityChatModels(viewerShowsMature(auth.user))
  const model = models.standard
  if (!model) return null
  const now = new Date()
  const parsed = parseTextJobEnqueue(
    {
      provider: 'ollama',
      model,
      messages: input.messages,
      format: input.format,
      maxTokens:
        input.format === 'text'
          ? replyTokenBudget(model, input.maxTokens)
          : input.maxTokens,
      maxAttempts: 2,
      priority: input.priority,
      deadlineAt: new Date(now.getTime() + input.deadlineMs).toISOString(),
      idempotencyKey: input.key,
    },
    textJobDefaultsFromEnv(process.env),
    now,
  )
  try {
    return await prisma.textJob.create({
      data: {
        userId: auth.user.id,
        provider: parsed.provider,
        model: parsed.model,
        priority: parsed.priority,
        deadlineAt: parsed.deadlineAt,
        notBefore: parsed.notBefore,
        maxAttempts: parsed.maxAttempts,
        idempotencyKey: input.key,
        request: await chatJobRequest(thread, parsed.request),
      },
      select: { id: true },
    })
  } catch (error) {
    if ((error as { code?: string } | null)?.code === 'P2002') return null
    throw error
  }
}

async function applyDigest(
  thread: ThreadRef,
  bond: Awaited<ReturnType<typeof ensureBond>>,
  raw: string,
  jobId: number,
) {
  const digest = parseDigest(raw)
  const now = new Date()
  const through = bond.memoryJobThrough ?? bond.memoryThroughId
  const digested = await prisma.chatMessage.count({
    where: {
      threadId: thread.id,
      id: { gt: bond.memoryThroughId, lte: through },
      sender: { in: ['USER', 'PARTNER'] },
    },
  })
  await prisma.$transaction(async (tx) => {
    const claimed = await tx.partnerBond.updateMany({
      where: { id: bond.id, memoryJobId: jobId },
      data: {
        memoryJobId: null,
        memoryJobThrough: null,
        memoryThroughId: Math.max(bond.memoryThroughId, through),
        lastDigestAt: now,
        lastSeenAt: now,
        messageCount: { increment: digested },
        ...(digest
          ? {
              affinity: nextAffinity(bond.affinity, digest.warmth),
              ...(digest.summary ? { rollingSummary: digest.summary } : {}),
              ...(digest.nickname && !bond.nickname
                ? { nickname: digest.nickname }
                : {}),
            }
          : {}),
      },
    })
    if (claimed.count !== 1 || !digest) return
    const existing = await tx.partnerMemory.findMany({
      where: activeMemoryWhere(thread),
      select: {
        id: true,
        kind: true,
        content: true,
        importance: true,
        pinned: true,
        recallCount: true,
        lastRecalledAt: true,
        updatedAt: true,
      },
    })
    for (const draft of digest.memories) {
      const twin = findDuplicate(draft.content, existing)
      if (twin) {
        if (draft.importance > twin.importance) {
          await tx.partnerMemory.update({
            where: { id: twin.id },
            data: { importance: draft.importance },
          })
          twin.importance = draft.importance
        }
        continue
      }
      const created = await tx.partnerMemory.create({
        data: {
          userId: thread.userId,
          partnerKey: thread.partnerKey,
          botId: thread.botId,
          characterId: thread.characterId,
          kind: draft.kind,
          content: draft.content,
          importance: draft.importance,
          sourceThreadId: thread.id,
        },
        select: {
          id: true,
          kind: true,
          content: true,
          importance: true,
          pinned: true,
          recallCount: true,
          lastRecalledAt: true,
          updatedAt: true,
        },
      })
      existing.push(created)
    }
    if (digest.resolved.length)
      await tx.partnerMemory.updateMany({
        where: {
          ...activeMemoryWhere(thread),
          id: { in: digest.resolved },
          kind: 'OPEN_THREAD',
          pinned: false,
        },
        data: { kind: 'EVENT' },
      })
    const prune = memoriesToPrune(existing, now)
    if (prune.length)
      await tx.partnerMemory.deleteMany({
        where: { id: { in: prune.map((row) => row.id) }, pinned: false },
      })
  })
}

/** Lands a finished memory job, then queues the next one when a session
 * has gone quiet or 20 texts have piled up. */
export async function syncPartnerMemory(
  auth: ChatAuth,
  thread: ThreadRef,
  partnerName: string,
) {
  let bond = await ensureBond(thread)
  if (bond.memoryJobId) {
    const job = await prisma.textJob.findUnique({
      where: { id: bond.memoryJobId },
      select: { id: true, status: true, result: true },
    })
    if (job && (job.status === 'PENDING' || job.status === 'CLAIMED'))
      return bond
    if (job?.status === 'DONE') {
      await applyDigest(thread, bond, jobText(job.result), job.id)
    } else {
      await prisma.partnerBond.updateMany({
        where: { id: bond.id, memoryJobId: bond.memoryJobId },
        data: {
          memoryJobId: null,
          memoryJobThrough: null,
          lastDigestAt: new Date(),
        },
      })
    }
    bond = await prisma.partnerBond.findUniqueOrThrow({
      where: { id: bond.id },
    })
  }
  const now = new Date()
  if (
    bond.lastDigestAt &&
    now.getTime() - bond.lastDigestAt.getTime() < DIGEST_RETRY_MS &&
    bond.memoryThroughId > 0
  )
    return bond
  const rows = await prisma.chatMessage.findMany({
    where: {
      threadId: thread.id,
      id: { gt: bond.memoryThroughId },
      sender: { in: ['USER', 'PARTNER'] },
    },
    orderBy: { id: 'asc' },
    take: CHAT_MEMORY_DIGEST_BATCH,
    select: {
      id: true,
      sender: true,
      content: true,
      status: true,
      createdAt: true,
    },
  })
  const settled: typeof rows = []
  for (const row of rows) {
    if (
      row.sender === 'USER' &&
      (row.status === 'DELIVERED' || row.status === 'READ')
    )
      break
    settled.push(row)
  }
  const newest = settled[settled.length - 1]
  if (
    !newest ||
    !shouldDigest({
      pending: settled.length,
      newestAt: newest.createdAt,
      jobInFlight: false,
      now,
    })
  )
    return bond
  const known = await prisma.partnerMemory.findMany({
    where: activeMemoryWhere(thread),
    orderBy: [{ importance: 'desc' }, { updatedAt: 'desc' }],
    take: 40,
    select: { id: true, kind: true, content: true },
  })
  const job = await queueLocalJob(
    auth,
    {
      key: CHAT_MEMORY_JOB_PREFIX + thread.id + ':' + newest.id,
      messages: digestMessages({
        partnerName,
        viewerName: viewerName(auth),
        summary: bond.rollingSummary,
        known,
        lines: settled,
      }),
      format: 'json',
      maxTokens: CHAT_MEMORY_JOB_TOKENS,
      priority: CHAT_MEMORY_JOB_PRIORITY,
      deadlineMs: CHAT_MEMORY_JOB_DEADLINE_MS,
    },
    thread,
  )
  if (!job) {
    await prisma.partnerBond.update({
      where: { id: bond.id },
      data: { lastDigestAt: now },
    })
    return bond
  }
  await prisma.partnerBond.updateMany({
    where: { id: bond.id, memoryJobId: null },
    data: { memoryJobId: job.id, memoryJobThrough: newest.id },
  })
  return bond
}

const memorySelect = {
  id: true,
  kind: true,
  content: true,
  importance: true,
  pinned: true,
  recallCount: true,
  lastRecalledAt: true,
  updatedAt: true,
} as const

async function fullTextMatches(
  scope: Pick<ThreadRef, 'userId' | 'partnerKey'>,
  query: string,
): Promise<Map<number, number>> {
  const matches = new Map<number, number>()
  if (query.trim().length < 3) return matches
  try {
    const rows = await prisma.$queryRaw<{ id: number; score: number }[]>`
      SELECT id, MATCH(content) AGAINST (${query} IN NATURAL LANGUAGE MODE) AS score
      FROM PartnerMemory
      WHERE userId = ${scope.userId}
        AND partnerKey = ${scope.partnerKey}
        AND isActive = 1
        AND MATCH(content) AGAINST (${query} IN NATURAL LANGUAGE MODE)
      ORDER BY score DESC
      LIMIT 30`
    for (const row of rows) {
      const score = Number(row.score)
      if (Number.isFinite(score) && score > 0)
        matches.set(Number(row.id), score)
    }
  } catch {
    return matches
  }
  return matches
}

/** The memory block for one reply: summary, pinned memories, and the best
 * matches for what was just said. Matched memories get stronger. */
export async function recallForPrompt(
  auth: ChatAuth,
  thread: ThreadRef,
  texts: readonly string[],
): Promise<string> {
  const scope = ownedPartnerMemoryScope(auth.user.id, thread)
  if (!scope) return ''
  const active = { ...scope, isActive: true }
  try {
    const bond = await prisma.partnerBond.findUnique({
      where: {
        userId_partnerKey: scope,
      },
    })
    const [pinned, strongest, matches] = await Promise.all([
      prisma.partnerMemory.findMany({
        where: { ...active, pinned: true },
        orderBy: [{ importance: 'desc' }, { id: 'desc' }],
        take: CHAT_MEMORY_PINNED_RECALL,
        select: memorySelect,
      }),
      prisma.partnerMemory.findMany({
        where: { ...active, pinned: false },
        orderBy: [{ importance: 'desc' }, { updatedAt: 'desc' }],
        take: 30,
        select: memorySelect,
      }),
      fullTextMatches(scope, recallQuery(texts)),
    ])
    const missing = [...matches.keys()].filter(
      (id) => !strongest.some((row) => row.id === id),
    )
    const matched = missing.length
      ? await prisma.partnerMemory.findMany({
          where: { ...active, id: { in: missing }, pinned: false },
          select: memorySelect,
        })
      : []
    const now = new Date()
    const recalled = rankMemories<ChatMemoryRow & { id: number }>(
      [...strongest, ...matched],
      matches,
      now,
      CHAT_MEMORY_RECALL,
    )
    const used = recalled.filter((row) => matches.has(row.id))
    if (used.length)
      await prisma.partnerMemory.updateMany({
        where: { ...active, id: { in: used.map((row) => row.id) } },
        data: { recallCount: { increment: 1 }, lastRecalledAt: now },
      })
    return memoryPrompt({
      viewerName: viewerName(auth),
      nickname: bond?.nickname ?? null,
      affinity: bond?.affinity ?? 0,
      summary: bond?.rollingSummary ?? null,
      pinned,
      recalled,
    })
  } catch {
    return ''
  }
}

/** Lands a partner's finished first text, unless the viewer texted first. */
export async function landFirstText(thread: ThreadRef) {
  const bond = await prisma.partnerBond.findUnique({
    where: {
      userId_partnerKey: {
        userId: thread.userId,
        partnerKey: thread.partnerKey,
      },
    },
  })
  if (!bond?.firstTextJobId) return
  const job = await prisma.textJob.findUnique({
    where: { id: bond.firstTextJobId },
    select: { id: true, status: true, result: true },
  })
  if (job && (job.status === 'PENDING' || job.status === 'CLAIMED')) return
  const reply = job?.status === 'DONE' ? cleanReply(jobText(job.result)) : null
  const since = bond.firstTextAt ?? new Date(0)
  await prisma.$transaction(async (tx) => {
    const claimed = await tx.partnerBond.updateMany({
      where: { id: bond.id, firstTextJobId: bond.firstTextJobId },
      data: { firstTextJobId: null },
    })
    if (claimed.count !== 1 || !reply?.content) return
    const answeredAlready = await tx.chatMessage.count({
      where: { threadId: thread.id, sender: 'USER', createdAt: { gt: since } },
    })
    if (answeredAlready) return
    const now = new Date()
    await tx.chatMessage.create({
      data: {
        threadId: thread.id,
        sender: 'PARTNER',
        kind: CHAT_FIRST_TEXT_KIND,
        content: reply.content,
        expression: reply.expression,
        status: 'DONE',
        createdAt: now,
      },
    })
    await tx.chatThread.update({
      where: { id: thread.id },
      data: { lastMessageAt: now, unreadCount: { increment: 1 } },
    })
  })
}

/** Queues at most one first text for the viewer, from a partner with an open
 * thread in memory, outside quiet hours and under the daily cap. */
export async function maybeQueueFirstText(
  auth: ChatAuth,
  loadPersona: (thread: PartnerThread) => Promise<string | null>,
) {
  const userId = auth.user.id
  const now = new Date()
  const last = lastFirstTextSweep.get(userId) ?? 0
  if (now.getTime() - last < FIRST_TEXT_SWEEP_MS) return false
  lastFirstTextSweep.set(userId, now.getTime())
  if (inQuietHours(now, viewerTimeZone(auth))) return false
  const today = await prisma.partnerBond.count({
    where: {
      userId,
      firstTextAt: { gt: new Date(now.getTime() - 24 * 60 * 60_000) },
    },
  })
  if (today >= CHAT_FIRST_TEXT_DAILY_CAP) return false
  const threads = await prisma.chatThread.findMany({
    where: {
      userId,
      muteFirstTexts: false,
      passedAt: null,
      origin: { not: 'CROSSOVER' },
      lastMessageAt: { not: null },
    },
    orderBy: [{ isFavorite: 'desc' }, { lastMessageAt: 'desc' }],
    take: 12,
  })
  for (const thread of threads) {
    const bond = await ensureBond(thread)
    const [lastMessage, inFlight] = await Promise.all([
      prisma.chatMessage.findFirst({
        where: { threadId: thread.id, sender: { in: ['USER', 'PARTNER'] } },
        orderBy: { id: 'desc' },
        select: { sender: true, kind: true, createdAt: true },
      }),
      prisma.chatMessage.count({
        where: {
          threadId: thread.id,
          sender: 'USER',
          status: { in: ['DELIVERED', 'READ'] },
        },
      }),
    ])
    if (
      !firstTextAllowed({
        muted: thread.muteFirstTexts,
        lastSender: lastMessage?.sender ?? null,
        lastKind: lastMessage?.kind ?? null,
        lastMessageAt: lastMessage?.createdAt ?? null,
        firstTextAt: bond.firstTextAt,
        replyInFlight: inFlight > 0,
        firstTextPending: bond.firstTextJobId !== null,
        now,
      })
    )
      continue
    const topic = await prisma.partnerMemory.findFirst({
      where: {
        ...activeMemoryWhere(thread),
        kind: 'OPEN_THREAD',
        OR: [
          { followedUpAt: null },
          {
            followedUpAt: {
              lt: new Date(now.getTime() - CHAT_FIRST_TEXT_REPEAT_MS),
            },
          },
        ],
      },
      orderBy: [{ importance: 'desc' }, { updatedAt: 'desc' }],
      select: { id: true, content: true },
    })
    if (!topic) continue
    const persona = await loadPersona(thread)
    if (!persona) continue
    const memory = await recallForPrompt(auth, thread, [topic.content])
    const recent = await prisma.chatMessage.findMany({
      where: { threadId: thread.id, sender: { in: ['USER', 'PARTNER'] } },
      orderBy: { id: 'desc' },
      take: 6,
      select: { sender: true, content: true },
    })
    const lastLines = recent
      .reverse()
      .map(
        (row) =>
          (row.sender === 'USER' ? viewerName(auth) : 'You') +
          ': ' +
          withoutServiceDetails(row.content).slice(0, 300),
      )
      .join('\n')
    const job = await queueLocalJob(
      auth,
      {
        key: CHAT_FIRST_TEXT_JOB_PREFIX + thread.id + ':' + now.getTime(),
        messages: [
          {
            role: 'system',
            content: [
              persona,
              memory,
              firstTextInstruction(viewerName(auth), topic.content),
            ]
              .filter(Boolean)
              .join('\n\n'),
          },
          {
            role: 'user',
            content:
              'The last few texts between you, for context:\n' +
              (lastLines || '(none)') +
              '\n\nWrite your new text now.',
          },
        ],
        format: 'text',
        maxTokens: CHAT_FIRST_TEXT_TOKENS,
        priority: CHAT_FIRST_TEXT_PRIORITY,
        deadlineMs: CHAT_FIRST_TEXT_DEADLINE_MS,
      },
      thread,
    )
    if (!job) return false
    await prisma.$transaction([
      prisma.partnerBond.update({
        where: { id: bond.id },
        data: { firstTextJobId: job.id, firstTextAt: now },
      }),
      prisma.partnerMemory.update({
        where: { id: topic.id },
        data: { followedUpAt: now },
      }),
    ])
    return true
  }
  return false
}

/** The light background sweep behind the chat button's badge check: lands
 * memory digests and first texts on the viewer's recent threads, queues the
 * next digests, and now and then a first text. */
export async function sweepChatMemories(
  auth: ChatAuth,
  enabled: boolean,
  partnerName: (thread: PartnerThread) => Promise<string | null>,
  loadPersona: (thread: PartnerThread) => Promise<string | null>,
) {
  const userId = auth.user.id
  const now = Date.now()
  if (now - (lastSweep.get(userId) ?? 0) < USER_SWEEP_MS) return
  lastSweep.set(userId, now)
  try {
    const threads = await prisma.chatThread.findMany({
      where: {
        userId,
        lastMessageAt: { gt: new Date(now - 7 * 24 * 60 * 60_000) },
      },
      orderBy: { lastMessageAt: 'desc' },
      take: 8,
    })
    for (const thread of threads) {
      await landFirstText(thread)
      if (!enabled) continue
      const name = await partnerName(thread)
      if (name) await syncPartnerMemory(auth, thread, name)
    }
    if (enabled) await maybeQueueFirstText(auth, loadPersona)
  } catch (error) {
    console.warn('[chat-friend] memory sweep failed', error)
  }
}

export function publicMemory(row: {
  id: number
  kind: string
  content: string
  importance: number
  pinned: boolean
  recallCount: number
  createdAt: Date
  updatedAt: Date
}) {
  return {
    id: row.id,
    kind: row.kind,
    content: row.content,
    importance: row.importance,
    pinned: row.pinned,
    recallCount: row.recallCount,
    createdAt: row.createdAt,
    updatedAt: row.updatedAt,
  }
}

export function publicBond(
  bond: Awaited<ReturnType<typeof ensureBond>>,
  muteFirstTexts: boolean,
) {
  return {
    nickname: bond.nickname,
    messageCount: bond.messageCount,
    callCount: bond.callCount,
    affinity: bond.affinity,
    summary: bond.rollingSummary,
    digesting: bond.memoryJobId !== null,
    lastDigestAt: bond.lastDigestAt,
    since: bond.createdAt,
    muteFirstTexts,
  }
}

/** A memory the viewer owns, or null. */
export async function findOwnMemory(auth: ChatAuth, id: number) {
  if (!Number.isSafeInteger(id) || id <= 0) return null
  return prisma.partnerMemory.findFirst({
    where: { id, userId: auth.user.id, isActive: true },
  })
}
