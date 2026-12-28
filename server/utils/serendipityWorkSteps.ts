import { createHash } from 'node:crypto'
import { createError, type H3Event } from 'h3'
import type { Prisma } from '~/prisma/generated/prisma/client'
import { summarizeWork } from '@/utils/serendipityWorkAnswer'
import { companionOfSlug } from '@/utils/voiceNote'
import { stripThinkTags } from '@/utils/replyReasoning'
import {
  WORK_LIMIT,
  WORK_PREFIX,
  WORK_TOOLS,
  isWorkTool,
  validWorkThreadId,
  workThreadPrefix,
  type WorkStepsResponse,
  type WorkStepView,
  type parseWorkRequest,
} from '@/utils/serendipityWorkSteps'
import { requireVoiceSettingUser } from './characterVoiceSettings'
import { viewerShowsMature, type MaturityUser } from './contentAccess'
import { chatFriendEnabled } from './chatFriendService'
import { withAdminFlag } from './authUser'
import prisma from './prisma'

export async function permittedWorkThread(
  user: MaturityUser & { id: number },
  threadId: number,
) {
  const thread = await prisma.chatThread.findFirst({
    where: {
      id: threadId,
      userId: user.id,
      passedAt: null,
      partnerKind: 'BOT',
    },
    select: { botId: true },
  })
  if (!thread?.botId) return false
  const bot = await prisma.bot.findUnique({
    where: { id: thread.botId },
    select: { slug: true, isActive: true, isMature: true },
  })
  const companion = companionOfSlug(bot?.slug)
  return (
    !!bot?.isActive &&
    !!companion &&
    (!(bot.isMature || companion === 'sabrina') || viewerShowsMature(user))
  )
}

export async function workCaller(userId: number, threadId: number) {
  const row = await prisma.user.findUnique({
    where: { id: userId },
    include: { UserRoles: { select: { role: true } } },
  })
  if (!row?.isActive) return null
  const user = withAdminFlag(row, row.UserRoles)
  if (!user.isAdmin) return null
  return (await permittedWorkThread(user, threadId)) &&
    (await chatFriendEnabled())
    ? { userId, isAdmin: true as const }
    : null
}

export async function requireWorkThread(event: H3Event, threadId: number) {
  const { user, isAdmin } = await requireVoiceSettingUser(event)
  if (
    !isAdmin ||
    !validWorkThreadId(threadId) ||
    !(await permittedWorkThread(user, threadId))
  )
    throw createError({ statusCode: 404, message: 'Chat not found.' })
  return user.id
}

const rowSelect = {
  id: true,
  body: true,
  status: true,
  planError: true,
  Actions: {
    select: { id: true, tool: true, status: true, detail: true, result: true },
    orderBy: { position: 'asc' },
    take: WORK_LIMIT,
  },
} satisfies Prisma.SerendipityNoteSelect
type WorkRow = Prisma.SerendipityNoteGetPayload<{ select: typeof rowSelect }>

const stateLabel: Record<string, WorkStepView['state']> = {
  QUEUED: 'planned',
  RUNNING: 'running',
  DONE: 'done',
  BLOCKED: 'blocked',
  FAILED: 'failed',
}

export function safeWorkResult(raw: unknown) {
  const row =
    raw && typeof raw === 'object'
      ? (raw as { summary?: unknown; checkedAt?: unknown })
      : null
  const summary =
    typeof row?.summary === 'string'
      ? stripThinkTags(row.summary)
          .replace(/[\x00-\x1f\x7f]/g, ' ')
          .trim()
          .slice(0, 280) || null
      : null
  const checkedAt =
    typeof row?.checkedAt === 'string' &&
    /^\d{4}-\d\d-\d\dT\d\d:\d\d:\d\d\.\d{3}Z$/.test(row.checkedAt)
      ? row.checkedAt
      : null
  return { summary: checkedAt ? summary : null, checkedAt }
}

function runView(
  userId: number,
  threadId: number,
  row: WorkRow | null,
): WorkStepsResponse {
  if (!row) return { userId, threadId, run: null }
  const steps = row.Actions.map((action): WorkStepView => {
    const tool = isWorkTool(action.tool) ? WORK_TOOLS[action.tool] : null
    const state = stateLabel[action.status] ?? 'blocked'
    let result: unknown = null
    if (tool && state === 'done' && action.result) {
      try {
        result = JSON.parse(action.result)
      } catch {
        /* invalid receipt is not displayed */
      }
    }
    const safe = safeWorkResult(result)
    return {
      id: action.id,
      label:
        tool?.label ??
        (action.tool === 'your_approval'
          ? 'Needs explicit approval'
          : 'Could not check this part'),
      state,
      source: safe.checkedAt ? (tool?.source ?? null) : null,
      ...safe,
      detail:
        state === 'blocked' || state === 'failed'
          ? action.detail?.slice(0, 280) || 'This step did not complete.'
          : null,
    }
  })
  return {
    userId,
    threadId,
    run: {
      id: row.id,
      content: row.body,
      state:
        row.status === 'PLANNING'
          ? 'planning'
          : row.status === 'STUCK'
            ? 'failed'
            : steps.some(
                  (step) =>
                    step.state === 'planned' || step.state === 'running',
                )
              ? 'active'
              : 'finished',
      detail: row.planError,
      steps,
      answer: summarizeWork(
        steps,
        row.status === 'ACTIVE' || row.status === 'SETTLED',
      ),
    },
  }
}

const ownership = (userId: number, threadId: number) => ({
  userId,
  requestId: { startsWith: workThreadPrefix(threadId) },
  status: { not: 'ARCHIVED' },
})

export async function newestWorkRun(userId: number, threadId: number) {
  return runView(
    userId,
    threadId,
    await prisma.serendipityNote.findFirst({
      where: ownership(userId, threadId),
      orderBy: { id: 'desc' },
      select: rowSelect,
    }),
  )
}

export async function beginWorkRun(
  userId: number,
  threadId: number,
  input: NonNullable<ReturnType<typeof parseWorkRequest>>,
) {
  if (!(await chatFriendEnabled()))
    throw createError({
      statusCode: 409,
      message: 'Chat is resting right now.',
    })
  const nonce = createHash('sha256')
    .update(input.requestId)
    .digest('hex')
    .slice(0, 18)
  const requestId = workThreadPrefix(threadId) + nonce
  const where = { userId_requestId: { userId, requestId } }
  const existing = await prisma.serendipityNote.findUnique({
    where,
    select: rowSelect,
  })
  if (existing) {
    if (existing.body !== input.content)
      throw createError({
        statusCode: 409,
        message: 'That request already contains different text.',
      })
    return runView(userId, threadId, existing)
  }
  const pending = await prisma.serendipityNote.count({
    where: {
      userId,
      requestId: { startsWith: WORK_PREFIX },
      OR: [
        { status: 'PLANNING' },
        {
          status: 'ACTIVE',
          Actions: { some: { status: { in: ['QUEUED', 'RUNNING'] } } },
        },
      ],
    },
  })
  if (pending >= 3)
    throw createError({
      statusCode: 429,
      message: 'Let an existing Work steps request finish first.',
    })
  await prisma.serendipityNote.createMany({
    data: [
      {
        userId,
        requestId,
        body: input.content,
        allowDelegate: false,
      },
    ],
    skipDuplicates: true,
  })
  const saved = await prisma.serendipityNote.findUniqueOrThrow({
    where,
    select: rowSelect,
  })
  if (saved.body !== input.content)
    throw createError({
      statusCode: 409,
      message: 'That request already contains different text.',
    })
  return runView(userId, threadId, saved)
}
