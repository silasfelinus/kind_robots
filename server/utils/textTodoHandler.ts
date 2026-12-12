// /server/utils/textTodoHandler.ts
//
// Validated project Todo result handler (text-generation/t-020). Turns one
// DONE json-format TextJob's structured output into private OPEN AGENT Todos
// on one explicitly chosen Project. Preview is the default and writes
// nothing; `create` applies once per job behind a unique audit receipt.
// Permission is the canonical Todo rule (admin or Project owner, checked for
// the acting user, who also owns the resulting Todos exactly like
// POST /api/todos). The handler never touches anything but Todos.
import { createError } from 'h3'
import prisma from './prisma'
import { logAdminAction, logSystemAction } from './audit'
import { userIsAdmin } from './authUser'
import { parseStoredTextJobRequest } from './textJobContract'
import { assertCanAddProjectTodos } from './todoProjectAccess'
import {
  assertTextTodoSource,
  parseTextTodoOutput,
  planTextTodos,
  textTodoDueDate,
  textTodoPayloadHash,
  type TextTodoMode,
} from './textTodoRules'

export type TextTodoActor = {
  id: number
  username?: string | null
  Role?: string | null
  UserRoles?: readonly { role: string }[] | null
}

type ReceiptRow = {
  id: number
  jobId: number
  projectId: number
  mode: string
  outcome: string
  createdTodoIds: string
  duplicateCount: number
  detail: string | null
  createdAt: Date
}

export function publicTextTodoReceipt(row: ReceiptRow) {
  let todoIds: number[] = []
  try {
    const parsed = JSON.parse(row.createdTodoIds)
    if (Array.isArray(parsed)) todoIds = parsed.filter(Number.isInteger)
  } catch {
    todoIds = []
  }
  return {
    id: row.id,
    jobId: row.jobId,
    projectId: row.projectId,
    mode: row.mode,
    outcome: row.outcome,
    todoIds,
    duplicateCount: row.duplicateCount,
    detail: row.detail,
    createdAt: row.createdAt,
  }
}

function isUniqueViolation(error: unknown) {
  return (
    typeof error === 'object' &&
    error !== null &&
    (error as { code?: string }).code === 'P2002'
  )
}

/** Preview (default) or apply a job's validated Todos to one Project. */
export async function applyTextJobTodos(input: {
  jobId: number
  projectId: number
  mode: TextTodoMode
  actor: TextTodoActor
  origin: 'MANUAL' | 'AUTO'
}) {
  const { jobId, projectId, mode, actor, origin } = input
  const job = await prisma.textJob.findUnique({
    where: { id: jobId },
    select: {
      id: true,
      userId: true,
      status: true,
      request: true,
      result: true,
    },
  })
  if (!job)
    throw createError({ statusCode: 404, message: 'TextJob not found.' })
  if (job.userId !== actor.id && !userIsAdmin(actor)) {
    throw createError({ statusCode: 404, message: 'TextJob not found.' })
  }
  const project = await assertCanAddProjectTodos(actor, projectId)

  const prior = await prisma.textTodoReceipt.findUnique({ where: { jobId } })
  if (prior && prior.outcome === 'CREATED') {
    if (prior.projectId !== projectId) {
      throw createError({
        statusCode: 409,
        message: `This job's Todos were already applied to Project #${prior.projectId}.`,
      })
    }
    return {
      project,
      replayed: true,
      receipt: publicTextTodoReceipt(prior),
      items: [],
    }
  }

  const request = parseStoredTextJobRequest(job.request)
  assertTextTodoSource(job, request.format)
  let text: unknown
  try {
    text = job.result
      ? (JSON.parse(job.result) as { text?: unknown }).text
      : null
  } catch {
    text = null
  }
  const items = parseTextTodoOutput(text)
  const existing = await prisma.todo.findMany({
    where: { projectId, status: 'OPEN' },
    select: { title: true },
    take: 2000,
  })
  const plan = planTextTodos(
    items,
    existing.map((t) => t.title),
  )
  if (mode === 'preview') {
    return { project, replayed: false, receipt: null, items: plan }
  }

  const fresh = plan.filter((entry) => entry.duplicate === null)
  try {
    const receipt = await prisma.$transaction(async (tx) => {
      // A FAILED automatic attempt may be replaced by an explicit retry.
      if (prior) await tx.textTodoReceipt.delete({ where: { id: prior.id } })
      const row = await tx.textTodoReceipt.create({
        data: {
          jobId,
          projectId,
          userId: job.userId,
          actorId: actor.id,
          mode: origin,
          outcome: 'CREATED',
          payloadHash: textTodoPayloadHash(items),
          createdTodoIds: '[]',
          duplicateCount: plan.length - fresh.length,
        },
      })
      const ids: number[] = []
      for (const entry of fresh) {
        const todo = await tx.todo.create({
          data: {
            title: entry.title,
            description: entry.description,
            status: 'OPEN',
            priority: entry.priority,
            category: 'AGENT',
            dueDate: textTodoDueDate(entry.dueDate),
            userId: actor.id,
            projectId,
          },
          select: { id: true },
        })
        ids.push(todo.id)
      }
      return tx.textTodoReceipt.update({
        where: { id: row.id },
        data: { createdTodoIds: JSON.stringify(ids) },
      })
    })
    const message = `TextJob #${jobId} created ${fresh.length} Todo(s) on Project #${projectId} (${plan.length - fresh.length} duplicate(s) skipped, ${origin}).`
    if (origin === 'MANUAL') await logAdminAction(actor, message)
    else await logSystemAction(message)
    return {
      project,
      replayed: false,
      receipt: publicTextTodoReceipt(receipt),
      items: plan,
    }
  } catch (error) {
    if (!isUniqueViolation(error)) throw error
    // Another request applied this job first: replay its receipt.
    const winner = await prisma.textTodoReceipt.findUnique({ where: { jobId } })
    if (
      !winner ||
      winner.projectId !== projectId ||
      winner.outcome !== 'CREATED'
    ) {
      throw createError({
        statusCode: 409,
        message: 'This job was applied concurrently.',
      })
    }
    return {
      project,
      replayed: true,
      receipt: publicTextTodoReceipt(winner),
      items: [],
    }
  }
}

const AUTO_BATCH = 10
const AUTO_WINDOW_MS = 7 * 24 * 60 * 60_000

/**
 * Explicitly configured automatic creation: for schedules with
 * todoAutoCreate + todoProjectId, apply each new DONE occurrence job once
 * through the same handler, as the schedule's owner (permission re-checked
 * every time). A failure leaves a FAILED receipt so it is never retried in a
 * loop; an admin can retry it manually.
 */
export async function reconcileScheduledTextTodos(now: Date = new Date()) {
  const schedules = await prisma.textSchedule.findMany({
    where: { todoAutoCreate: true, todoProjectId: { not: null } },
    select: { id: true, userId: true, todoProjectId: true },
    take: 50,
  })
  const summary = { created: 0, failed: 0 }
  for (const schedule of schedules) {
    const jobs = await prisma.textJob.findMany({
      where: {
        userId: schedule.userId,
        status: 'DONE',
        idempotencyKey: { startsWith: `schedule:${schedule.id}:` },
        finishedAt: { gte: new Date(now.getTime() - AUTO_WINDOW_MS) },
      },
      select: { id: true },
      orderBy: { id: 'asc' },
      take: 50,
    })
    if (!jobs.length) continue
    const done = await prisma.textTodoReceipt.findMany({
      where: { jobId: { in: jobs.map((j) => j.id) } },
      select: { jobId: true },
    })
    const handled = new Set(done.map((r) => r.jobId))
    const pending = jobs.filter((j) => !handled.has(j.id)).slice(0, AUTO_BATCH)
    if (!pending.length) continue
    const actor = await prisma.user.findUnique({
      where: { id: schedule.userId },
      select: {
        id: true,
        username: true,
        Role: true,
        isActive: true,
        UserRoles: { select: { role: true } },
      },
    })
    for (const job of pending) {
      try {
        if (!actor || !actor.isActive) {
          throw createError({
            statusCode: 403,
            message: 'Schedule owner is inactive.',
          })
        }
        await applyTextJobTodos({
          jobId: job.id,
          projectId: schedule.todoProjectId as number,
          mode: 'create',
          actor,
          origin: 'AUTO',
        })
        summary.created += 1
      } catch (error) {
        summary.failed += 1
        const detail = (
          error instanceof Error ? error.message : 'Failed.'
        ).slice(0, 300)
        await prisma.textTodoReceipt
          .create({
            data: {
              jobId: job.id,
              projectId: schedule.todoProjectId as number,
              userId: schedule.userId,
              actorId: schedule.userId,
              mode: 'AUTO',
              outcome: 'FAILED',
              createdTodoIds: '[]',
              detail,
            },
          })
          .catch(() => undefined)
      }
    }
  }
  return summary
}
