// server/utils/serendipityNotebookRunner.ts
//
// Moves Serendipity's notebook forward (serendipity/t-068). Poll-driven like
// the scheduled text duties: the home worker's claim and summary polls call it
// through maybeMaterializeTextSchedules, and so do the notebook's own routes,
// so no timer is needed and everything resumes from the database after a
// restart. Each step is a compare-and-set on the stored row:
//   1. plan: a local TextJob sorts the next few lines of a note;
//   2. act: a read-only tool runs, a private draft is written by a TextJob, a
//      task lands on the owner's list, or a work order becomes one AGENT Todo;
//   3. follow: jobs and work orders are read back until they finish.
// The planner only proposes. The account's current role decides which tools
// run, and a work order needs the owner's opt-in on that note or a press on
// that order, plus the server's dispatch switch.
import {
  NOTE_ACTION_SETTLED,
  NOTE_CAPABILITIES,
  NOTE_PLAN_ATTEMPTS,
  NOTE_PLAN_TOKENS,
  isNoteCapability,
  noteLines,
  notePlanBatch,
  notePlannerMessage,
  notePlannerPrompt,
  sameNotebookAuthority,
  noteWorkOrder,
  noteWritePrompt,
  parseNotePlan,
  type NoteActionResult,
  type PlannedNoteAction,
} from '@/utils/serendipityNotebook'
import { SERENDIPITY_PERSONA } from '@/utils/serendipityFolders'
import { directNotebookReadPlan } from '@/utils/serendipityNotebookDirect'
import { stripThinkTags, withoutReasoning } from '@/utils/replyReasoning'
import { replyTokenBudget } from '@/utils/serendipityChatPreset'
import type {
  Prisma,
  SerendipityNote,
  SerendipityNoteAction,
} from '~/prisma/generated/prisma/client'
import prisma from './prisma'
import { userHasRole, withAdminFlag } from './authUser'
import { serendipityChatModels } from './serendipityChatModels'
import {
  liveConductorProjects,
  runSerendipityTool,
  serendipityToolOffers,
  type SerendipityToolCaller,
} from './serendipityTools'
import { workOrderHash } from './serendipityWorkOrders'
import { githubOperationsAllowlist } from './serendipityGithubReadiness'
import { parseTextJobEnqueue, textJobDefaultsFromEnv } from './textJobContract'
import { enqueueSealedTextJob, enqueueTextJob } from './textJobQueue'
import { isSealedTextJob, openTextJobResult } from './sealedJob'

import {
  WORK_LIMIT,
  WORK_PARALLEL,
  WORK_PREFIX,
  WORK_TOOLS,
  checkedWorkProject,
  isWorkTool,
  namedWorkProject,
  parseWorkPlan,
  workProjectFromDependency,
  workProjectRepository,
  workDependencies,
  workPlannerPrompt,
  workThreadId,
} from '@/utils/serendipityWorkSteps'
import { workCaller, safeWorkResult } from './serendipityWorkSteps'

const THROTTLE_MS = 5_000
const NOTES_PER_PASS = 20
const ACTIONS_PER_PASS = 40
const SENT_PER_PASS = 100
/** A tool run that never reported back (a restart) is tried again after this. */
const LEASE_MS = 2 * 60_000
const RECHECK_MS = 60 * 60_000
const RECHECK_LIMIT = 72
const TOOL_ATTEMPTS = 3
const WRITE_ATTEMPTS = 3
const WRITE_TOKENS = 900
const JOB_DEADLINE_MS = 3 * 24 * 60 * 60_000
/** Behind a live conversation, ahead of scheduled duties. */
const PLAN_PRIORITY = 50
const WRITE_PRIORITY = 40

type Action = SerendipityNoteAction
type ActionData = Prisma.SerendipityNoteActionUpdateManyMutationInput

export function agentDispatchEnabled() {
  return process.env.SERENDIPITY_AGENT_DISPATCH_ENABLED === 'true'
}

async function noteCaller(
  userId: number,
): Promise<SerendipityToolCaller | null> {
  const row = await prisma.user.findUnique({
    where: { id: userId },
    include: { UserRoles: { select: { role: true } } },
  })
  if (!row?.isActive) return null
  const user = withAdminFlag(row, row.UserRoles)
  return user.isAdmin || userHasRole(user, 'FAMILY')
    ? { userId, isAdmin: user.isAdmin, persona: SERENDIPITY_PERSONA }
    : null
}

async function enqueue(
  userId: number,
  key: string,
  input: {
    system: string
    user: string
    format: 'json' | 'text'
    maxTokens: number
    priority: number
    temperature?: number
    sealed?: boolean
  },
) {
  const model = (await serendipityChatModels(false)).standard
  if (!model) return null
  const now = new Date()
  const request = parseTextJobEnqueue(
    {
      provider: 'ollama',
      model,
      messages: [
        { role: 'system', content: input.system },
        { role: 'user', content: input.user },
      ],
      format: input.format,
      maxTokens: replyTokenBudget(model, input.maxTokens),
      ...(input.temperature === undefined
        ? {}
        : { temperature: input.temperature }),
      priority: input.priority,
      deadlineAt: new Date(now.getTime() + JOB_DEADLINE_MS).toISOString(),
      idempotencyKey: key,
    },
    textJobDefaultsFromEnv(process.env),
    now,
  )
  if (input.sealed) {
    try {
      return await enqueueSealedTextJob(userId, request)
    } catch (error) {
      // Multiple pollers can claim the same planner attempt before CAS.
      if ((error as { code?: string })?.code !== 'P2002') throw error
      const existing = await prisma.textJob.findFirst({
        where: { userId, idempotencyKey: key },
        select: { id: true, request: true },
      })
      if (existing && isSealedTextJob(existing.request)) return existing.id
      throw error
    }
  }
  return (await enqueueTextJob(userId, request)).job.id
}

const NO_MODEL =
  'No chat model is set up on the home computer yet, so I can’t read this note.'

/** The finished text of a job, null while it runs, or false once it failed. */
async function jobText(jobId: number, userId: number, sealed = false) {
  const job = await prisma.textJob.findFirst({
    where: { id: jobId, userId },
    select: { status: true, result: true },
  })
  if (!job || job.status === 'FAILED' || job.status === 'CANCELLED')
    return false
  if (job.status !== 'DONE') return null
  try {
    const raw = sealed ? openTextJobResult(job.result) : job.result
    const text = (JSON.parse(raw ?? '{}') as { text?: unknown }).text
    return typeof text === 'string' && text.trim() ? text : false
  } catch {
    return false
  }
}

async function plannerContext(caller: SerendipityToolCaller) {
  const offers = serendipityToolOffers(caller)
  const projects = caller.isAdmin
    ? (await liveConductorProjects()).map(({ slug }) => slug).slice(0, 60)
    : []
  return { offers, projects }
}

function plannedRow(
  noteId: number,
  position: number,
  action: PlannedNoteAction,
): Prisma.SerendipityNoteActionCreateManyInput {
  const base = {
    noteId,
    position,
    kind: action.kind,
    tool: action.tool,
    title: action.title,
    sourceText: action.sourceText,
    args: action.arg,
    question: action.question,
  }
  if (action.kind === 'KEEP')
    return {
      ...base,
      status: 'DONE',
      detail: 'Kept here in your notebook.',
      finishedAt: new Date(),
    }
  if (action.kind === 'ASK') return { ...base, status: 'NEEDS_ANSWER' }
  if (action.kind === 'ACCESS')
    return {
      ...base,
      status: 'BLOCKED',
      detail:
        NOTE_CAPABILITIES[
          isNoteCapability(action.tool) ? action.tool : 'other'
        ],
    }
  return { ...base, status: 'QUEUED' }
}

async function requestPlan(
  key: string,
  batch: readonly string[],
  caller: SerendipityToolCaller,
  attempts: number,
  context?: Awaited<ReturnType<typeof plannerContext>>,
) {
  const { offers, projects } = context ?? (await plannerContext(caller))
  return enqueue(caller.userId, key, {
    system: notePlannerPrompt(offers, projects),
    user: notePlannerMessage(batch),
    format: 'json',
    maxTokens: NOTE_PLAN_TOKENS,
    temperature: attempts ? 0.4 : 0,
    priority: PLAN_PRIORITY,
  })
}

async function readPlan(
  text: string,
  batch: readonly string[],
  caller: SerendipityToolCaller,
) {
  let value: unknown
  try {
    value = JSON.parse(stripThinkTags(text))
  } catch {
    return null
  }
  const { offers, projects } = await plannerContext(caller)
  return parseNotePlan(value, batch, offers, projects)
}

// Same durable job lane and compare-and-set as notebook planning, but
// the narrow chat planner cannot produce any write/delegation action.
async function planChatWork(
  note: SerendipityNote,
  caller: SerendipityToolCaller,
) {
  const own = {
    id: note.id,
    status: 'PLANNING',
    planAttempts: note.planAttempts,
    planJobId: note.planJobId,
  }
  const available = serendipityToolOffers(caller)
    .map(({ name }) => name)
    .filter(isWorkTool)
  if (!note.planJobId) {
    const jobId = await enqueue(
      note.userId,
      `note:${note.id}:chatwork:${note.planAttempts}`,
      {
        system: workPlannerPrompt(available),
        user: note.body,
        sealed: true,
        format: 'json',
        maxTokens: 320,
        priority: PLAN_PRIORITY,
        temperature: 0,
      },
    )
    await prisma.serendipityNote.updateMany({
      where: own,
      data: jobId
        ? { planJobId: jobId, planError: null }
        : {
            status: 'STUCK',
            planError: 'No local chat model is available to plan these checks.',
          },
    })
    return
  }
  const text = await jobText(note.planJobId, note.userId, true)
  if (text === null) return
  let parsed: unknown
  try {
    if (text) parsed = JSON.parse(stripThinkTags(text))
  } catch {
    /* no usable plan */
  }
  const plan = parseWorkPlan(parsed, available)
  if (!plan) {
    // Bound the expensive planner lane: no speculative loops or fallback into ordinary chat.
    await prisma.serendipityNote.updateMany({
      where: own,
      data: {
        status: 'STUCK',
        planError:
          'I could not make a valid read-only plan. Try naming the services you want checked.',
      },
    })
    return
  }
  await prisma.$transaction(async (tx) => {
    const won = await tx.serendipityNote.updateMany({
      where: own,
      data: {
        status: 'ACTIVE',
        plannedLines: 1,
        planJobId: null,
        planError: null,
      },
    })
    if (won.count !== 1) return
    await tx.serendipityNoteAction.createMany({
      data: plan.map(({ tool, after }, position) => ({
        noteId: note.id,
        position,
        args: JSON.stringify(after),
        sourceText: '',
        ...(isWorkTool(tool)
          ? {
              kind: 'TOOL',
              tool,
              title: WORK_TOOLS[tool].label,
              status: 'QUEUED',
            }
          : {
              kind: 'ACCESS',
              tool: tool === 'approval' ? 'your_approval' : 'other',
              title: 'Not run',
              status: 'BLOCKED',
              detail:
                tool === 'approval'
                  ? 'No change was made. This would need your approval in its usual controls.'
                  : 'These read-only checks cannot do this part of the request.',
            }),
      })),
    })
  })
}

async function advanceChatWorkRead(
  action: Action,
  note: SerendipityNote,
  threadId: number,
) {
  if (action.kind !== 'TOOL' || !isWorkTool(action.tool)) {
    await move(action, {
      status: 'BLOCKED',
      detail: 'This is not an allowed read.',
      nextAttemptAt: null,
    })
    return
  }
  const earlier = await prisma.serendipityNoteAction.findMany({
    where: { noteId: note.id, position: { lt: action.position } },
    select: { position: true, status: true, tool: true, result: true },
    take: WORK_LIMIT,
  })
  const dependency = workDependencies(
    action.args,
    action.position,
    new Map(earlier.map((row) => [row.position, row.status])),
  )
  if (dependency === 'wait') return
  if (dependency === 'blocked') {
    await move(action, {
      status: 'BLOCKED',
      detail: 'An earlier check did not complete.',
      nextAttemptAt: null,
    })
    return
  }
  if (action.attempts >= 2) {
    await move(action, {
      status: 'FAILED',
      detail: 'This check did not finish.',
      nextAttemptAt: null,
    })
    return
  }
  const caller = await workCaller(note.userId, threadId)
  if (!caller) return
  const lease = { status: 'RUNNING', attempts: action.attempts + 1 }
  if (
    !(await move(action, {
      ...lease,
      nextAttemptAt: new Date(Date.now() + LEASE_MS),
    }))
  )
    return
  const held = { ...action, ...lease }
  let arg: string | null = null
  let project: string | null = null
  if (
    action.tool === 'project_status' ||
    action.tool === 'github_pull_requests'
  ) {
    project = namedWorkProject(note.body, await liveConductorProjects())
    if (project) {
      arg =
        action.tool === 'project_status'
          ? project
          : workProjectFromDependency(
                action.args,
                action.position,
                earlier,
                project,
              )
            ? workProjectRepository(
                project,
                githubOperationsAllowlist(
                  process.env.SERENDIPITY_GITHUB_REPOSITORIES,
                ),
              )
            : null
    }
    if (!arg) {
      await move(held, {
        status: 'BLOCKED',
        detail: !project
          ? 'Name one active project so I know what to check.'
          : 'No verified, uniquely matching approved repository for this project.',
        nextAttemptAt: null,
      })
      return
    }
  }
  const current = await workCaller(note.userId, threadId)
  if (!current) {
    await move(held, {
      status: 'BLOCKED',
      detail: 'Access changed before this check started.',
      nextAttemptAt: null,
    })
    return
  }
  const outcome = await runSerendipityTool(action.tool, arg, current)
  // A disallowed late result is not persisted or displayed.
  if (!(await workCaller(note.userId, threadId))) {
    await move(held, {
      status: 'BLOCKED',
      detail: 'Access changed before this check finished.',
      nextAttemptAt: null,
    })
    return
  }
  if (outcome.state === 'ok' && !outcome.degraded) {
    const { summary, checkedAt } = safeWorkResult(outcome.result)
    if (summary && checkedAt) {
      const projectSlug =
        action.tool === 'project_status' && project
          ? checkedWorkProject(outcome.result, project)
          : null
      if (action.tool !== 'project_status' || projectSlug) {
        const receipt = {
          summary,
          checkedAt,
          ...(projectSlug ? { projectSlug } : {}),
        }
        await move(held, finished(receipt))
        return
      }
    }
  }
  const source = WORK_TOOLS[action.tool].source
  const state = outcome.state
  const needsAccess =
    state === 'unconfigured' ||
    state === 'unauthorized' ||
    state === 'forbidden'
  await move(held, {
    status: needsAccess ? 'BLOCKED' : 'FAILED',
    nextAttemptAt: null,
    detail:
      state === 'unconfigured'
        ? source + ' is not connected. See Workspace → Connections.'
        : state === 'unauthorized'
          ? source +
            ' refused its saved credentials. See Workspace → Connections.'
          : state === 'forbidden'
            ? 'This account cannot run this check.'
            : source + ' did not return a complete result.',
  })
}

async function planNote(note: SerendipityNote, caller: SerendipityToolCaller) {
  const lines = noteLines(note.body)
  const batch = notePlanBatch(lines, note.plannedLines)
  const own = {
    id: note.id,
    status: 'PLANNING',
    plannedLines: note.plannedLines,
    planAttempts: note.planAttempts,
    planJobId: note.planJobId,
  }
  if (!batch.length) {
    await prisma.serendipityNote.updateMany({
      where: own,
      data: { status: 'ACTIVE', planJobId: null, planError: null },
    })
    return
  }
  let plan: PlannedNoteAction[] | null
  if (!note.planJobId) {
    const context = await plannerContext(caller)
    plan = directNotebookReadPlan(batch, context.offers, context.projects)
    if (!plan) {
      const jobId = await requestPlan(
        `note:${note.id}:plan:${note.plannedLines}:${note.planAttempts}`,
        batch,
        caller,
        note.planAttempts,
        context,
      )
      await prisma.serendipityNote.updateMany({
        where: own,
        data: jobId
          ? { planJobId: jobId, planError: null }
          : { planError: NO_MODEL },
      })
      return
    }
  } else {
    const text = await jobText(note.planJobId, note.userId)
    if (text === null) return
    plan = text ? await readPlan(text, batch, caller) : null
  }
  if (!plan) {
    const attempts = note.planAttempts + 1
    await prisma.serendipityNote.updateMany({
      where: own,
      data: {
        planAttempts: attempts,
        planJobId: null,
        ...(attempts % NOTE_PLAN_ATTEMPTS === 0
          ? {
              status: 'STUCK',
              planError:
                'I tried three times and couldn’t sort this note. Your words are safe here.',
            }
          : {}),
      },
    })
    return
  }
  const planned = note.plannedLines + batch.length
  await prisma.$transaction(async (tx) => {
    const won = await tx.serendipityNote.updateMany({
      where: own,
      data: {
        plannedLines: planned,
        planJobId: null,
        planError: null,
        status: planned >= lines.length ? 'ACTIVE' : 'PLANNING',
      },
    })
    if (won.count !== 1) return
    const start = await tx.serendipityNoteAction.count({
      where: { noteId: note.id },
    })
    await tx.serendipityNoteAction.createMany({
      data: plan.map((action, index) =>
        plannedRow(note.id, start + index, action),
      ),
    })
  })
}

/** Changes an action only if nobody else has since it was read. */
async function move(action: Action, data: ActionData) {
  const won = await prisma.serendipityNoteAction.updateMany({
    where: {
      id: action.id,
      status: action.status,
      attempts: action.attempts,
      textJobId: action.textJobId,
    },
    data,
  })
  return won.count === 1
}

const finished = (
  result: NoteActionResult | null,
  detail: string | null = null,
): ActionData => ({
  status: 'DONE',
  result: result ? JSON.stringify(result) : null,
  detail,
  nextAttemptAt: null,
  finishedAt: new Date(),
})

async function runTool(
  action: Action,
  note: SerendipityNote,
  caller: SerendipityToolCaller,
) {
  const attempts = action.attempts + 1
  const lease = { attempts, status: 'RUNNING' }
  if (
    !(await move(action, {
      ...lease,
      nextAttemptAt: new Date(Date.now() + LEASE_MS),
    }))
  )
    return
  const held = { ...action, ...lease }
  if (!sameNotebookAuthority(caller, await noteCaller(note.userId))) {
    await move(held, {
      status: 'BLOCKED',
      detail: 'Account access changed. Review this check before retrying.',
      nextAttemptAt: null,
    })
    return
  }
  const outcome = await runSerendipityTool(
    action.tool ?? '',
    action.args,
    caller,
    action.sourceText,
  )
  if (!sameNotebookAuthority(caller, await noteCaller(note.userId))) {
    await move(held, {
      status: 'BLOCKED',
      detail: 'Account access changed. Review this check before retrying.',
      nextAttemptAt: null,
    })
    return
  }
  if (outcome.state === 'ok') {
    const won = await move(held, finished(outcome.result))
    if (won && outcome.repair) await addRepair(action, note, outcome.repair)
    return
  }
  const later = (delay: number) => new Date(Date.now() + delay)
  if (outcome.state === 'unavailable' && attempts < TOOL_ATTEMPTS) {
    await move(held, {
      status: 'QUEUED',
      detail: outcome.detail,
      nextAttemptAt: later(attempts * 60_000),
    })
    return
  }
  // A missing connection is looked at again every hour for three days, so the
  // note carries on by itself once the service is set up.
  await move(held, {
    status: 'BLOCKED',
    detail: outcome.detail,
    nextAttemptAt:
      outcome.state !== 'forbidden' && attempts < RECHECK_LIMIT
        ? later(RECHECK_MS)
        : null,
  })
}

/** A finding an agent could fix becomes its own action behind the same gate as
 * any other work order. One open repair per tool is enough. */
async function addRepair(
  source: Action,
  note: SerendipityNote,
  repair: { title: string; description: string },
) {
  const open = await prisma.serendipityNoteAction.findFirst({
    where: {
      kind: 'AGENT',
      tool: source.tool,
      status: { notIn: [...NOTE_ACTION_SETTLED] },
      Note: { userId: note.userId },
    },
    select: { id: true },
  })
  if (open) return
  const last = await prisma.serendipityNoteAction.findFirst({
    where: { noteId: note.id },
    orderBy: { position: 'desc' },
    select: { position: true },
  })
  await prisma.serendipityNoteAction.createMany({
    data: [
      {
        noteId: note.id,
        position: (last?.position ?? 0) + 1,
        kind: 'AGENT',
        tool: source.tool,
        title: repair.title,
        sourceText: `${source.sourceText}\n\nWhat the check found: ${repair.description}`,
        status: 'QUEUED',
      },
    ],
    skipDuplicates: true,
  })
}

async function runWrite(action: Action, note: SerendipityNote) {
  if (!action.textJobId) {
    const prompt = noteWritePrompt(action.title, action.sourceText)
    const jobId = await enqueue(
      note.userId,
      `note:${note.id}:write:${action.id}:${action.attempts}`,
      {
        ...prompt,
        format: 'text',
        maxTokens: WRITE_TOKENS,
        priority: WRITE_PRIORITY,
      },
    )
    await move(
      action,
      jobId
        ? { status: 'RUNNING', textJobId: jobId, detail: null }
        : { detail: NO_MODEL, nextAttemptAt: new Date(Date.now() + 60_000) },
    )
    return
  }
  const text = await jobText(action.textJobId, note.userId)
  if (text === null) return
  const written = text ? withoutReasoning(text).trim() : ''
  if (written) {
    await move(
      action,
      finished({
        summary: 'Written on your own computer. Check any facts in it.',
        text: written.slice(0, 12_000),
      }),
    )
    return
  }
  const attempts = action.attempts + 1
  await move(action, {
    attempts,
    textJobId: null,
    ...(attempts % WRITE_ATTEMPTS
      ? { status: 'QUEUED' }
      : {
          status: 'FAILED',
          detail: 'I tried three times and got no usable text back.',
        }),
  })
}

/** Reads the replacement plan for a question the owner answered. */
async function readAnswer(
  action: Action,
  note: SerendipityNote,
  caller: SerendipityToolCaller,
) {
  const batch = [action.sourceText.replace(/\s*\n+\s*/g, ' ')]
  if (!action.textJobId) {
    const jobId = await requestPlan(
      `note:${note.id}:answer:${action.id}:${action.attempts}`,
      batch,
      caller,
      action.attempts,
    )
    await move(
      action,
      jobId
        ? { status: 'RUNNING', textJobId: jobId, detail: null }
        : { detail: NO_MODEL, nextAttemptAt: new Date(Date.now() + 60_000) },
    )
    return
  }
  const text = await jobText(action.textJobId, note.userId)
  if (text === null) return
  const plan = text ? await readPlan(text, batch, caller) : null
  if (!plan) {
    await move(action, {
      status: 'NEEDS_ANSWER',
      textJobId: null,
      attempts: action.attempts + 1,
      question: 'I still couldn’t place this one. Can you say it another way?',
    })
    return
  }
  await prisma.$transaction(async (tx) => {
    const [first, ...rest] = plan.map((planned, index) =>
      plannedRow(note.id, action.position + index, {
        ...planned,
        sourceText: action.sourceText,
      }),
    )
    const { noteId: _note, position: _position, ...replacement } = first!
    const won = await tx.serendipityNoteAction.updateMany({
      where: {
        id: action.id,
        status: action.status,
        textJobId: action.textJobId,
      },
      data: { ...replacement, textJobId: null, attempts: action.attempts + 1 },
    })
    if (won.count !== 1 || !rest.length) return
    const last = await tx.serendipityNoteAction.findFirst({
      where: { noteId: note.id },
      orderBy: { position: 'desc' },
      select: { position: true },
    })
    await tx.serendipityNoteAction.createMany({
      data: rest.map((row, index) => ({
        ...row,
        position: (last?.position ?? 0) + 1 + index,
      })),
    })
  })
}

/** Creates the action's one work order, or finds the one an earlier pass made.
 * The dispatch key keeps it to one, even across a restart. */
async function ensureWorkOrder(
  action: Action,
  note: SerendipityNote,
  data: Omit<
    Prisma.TodoUncheckedCreateInput,
    'serendipityRequestKey' | 'serendipityRequestHash'
  >,
) {
  const key = `serendipity:${note.userId}:note:${action.id}`
  await prisma.todo.createMany({
    data: [
      {
        ...data,
        serendipityRequestKey: key,
        serendipityRequestHash: workOrderHash([
          {
            title: data.title,
            description: data.description ?? '',
            priority: 'NORMAL',
            projectId: data.projectId ?? null,
          },
        ]),
      },
    ],
    skipDuplicates: true,
  })
  return prisma.todo.findUnique({
    where: { serendipityRequestKey: key },
    select: { id: true, userId: true, status: true },
  })
}

/** The task and the action's end are saved together, so it lands only once. */
async function runTask(action: Action, note: SerendipityNote) {
  await prisma.$transaction(async (tx) => {
    const won = await tx.serendipityNoteAction.updateMany({
      where: { id: action.id, status: action.status },
      data: finished({ summary: 'Added to your own task list.' }),
    })
    if (won.count !== 1) return
    const todo = await tx.todo.create({
      data: {
        title: action.title,
        description: action.sourceText,
        userId: note.userId,
        status: 'OPEN',
        category: 'HONEYDO',
      },
      select: { id: true },
    })
    await tx.serendipityNoteAction.update({
      where: { id: action.id },
      data: { todoId: todo.id },
    })
  })
}

async function runAgent(
  action: Action,
  note: SerendipityNote,
  caller: SerendipityToolCaller,
) {
  if (!note.allowDelegate && !action.approvedAt) {
    await move(action, {
      status: 'NEEDS_OK',
      detail: 'Ready to send to your agents once you say so.',
      nextAttemptAt: null,
    })
    return
  }
  if (!agentDispatchEnabled()) {
    await move(action, {
      status: 'BLOCKED',
      detail:
        'Handing work to agents is switched off on this server, so nothing was sent. It needs SERENDIPITY_AGENT_DISPATCH_ENABLED set to true there.',
      nextAttemptAt: new Date(Date.now() + RECHECK_MS),
    })
    return
  }
  const project =
    action.args && caller.isAdmin
      ? await prisma.project.findFirst({
          where: { conductorSlug: action.args },
          select: { id: true },
        })
      : null
  if (
    !sameNotebookAuthority(caller, await noteCaller(note.userId)) ||
    (action.args && !caller.isAdmin)
  ) {
    await move(action, {
      status: 'BLOCKED',
      detail: 'Account or project access changed. Review before dispatching.',
      nextAttemptAt: null,
    })
    return
  }
  const todo = await ensureWorkOrder(action, note, {
    ...noteWorkOrder({
      title: action.title,
      sourceText: action.sourceText,
      project: action.args,
    }),
    userId: note.userId,
    status: 'OPEN',
    category: 'AGENT',
    projectId: project?.id ?? null,
  })
  if (todo?.userId !== note.userId) return
  await move(action, {
    status: 'SENT',
    todoId: todo.id,
    detail: 'Waiting for an agent to pick it up.',
    nextAttemptAt: null,
  })
}

/** Reads a sent work order back. Open is never reported as being worked on. */
async function followOrder(action: Action, note: SerendipityNote) {
  const todo = action.todoId
    ? await prisma.todo.findFirst({
        where: { id: action.todoId, userId: note.userId },
        select: {
          status: true,
          serendipityWorkerRun: { select: { outcome: true } },
        },
      })
    : null
  if (!todo || todo.status === 'ARCHIVED') {
    await move(action, {
      status: 'SKIPPED',
      detail: 'This work order was taken off the agents’ list.',
      finishedAt: new Date(),
    })
    return
  }
  if (todo.status === 'DONE') {
    await move(
      action,
      finished({
        summary:
          todo.serendipityWorkerRun?.outcome === 'DONE'
            ? 'An agent reported this finished.'
            : 'This work order was marked done.',
      }),
    )
    return
  }
  const run = todo.serendipityWorkerRun
  if (run?.outcome === 'FAILED') {
    await move(action, {
      status: 'FAILED',
      detail: 'An agent tried this and reported that it failed.',
    })
    return
  }
  const detail = run
    ? 'An agent has started on this.'
    : 'Waiting for an agent to pick it up.'
  if (detail !== action.detail) await move(action, { detail })
}

async function advanceAction(
  action: Action,
  note: SerendipityNote,
  caller: SerendipityToolCaller,
) {
  if (action.status === 'SENT') return followOrder(action, note)
  if (action.kind === 'TOOL') return runTool(action, note, caller)
  if (action.kind === 'WRITE') return runWrite(action, note)
  if (action.kind === 'ASK') return readAnswer(action, note, caller)
  if (action.kind === 'TASK') return runTask(action, note)
  if (action.kind === 'AGENT') return runAgent(action, note, caller)
}

export async function advanceSerendipityNotebook(now: Date = new Date()) {
  const planning = await prisma.serendipityNote.findMany({
    where: { status: 'PLANNING' },
    orderBy: { id: 'asc' },
    take: NOTES_PER_PASS,
  })
  for (const note of planning) {
    const threadId = workThreadId(note.requestId)
    if (note.requestId.startsWith(WORK_PREFIX)) {
      const caller = threadId ? await workCaller(note.userId, threadId) : null
      if (caller) await planChatWork(note, caller).catch(report)
    } else {
      const caller = await noteCaller(note.userId)
      if (caller) await planNote(note, caller).catch(report)
    }
  }
  const open = { Note: { status: { in: ['PLANNING', 'STUCK', 'ACTIVE'] } } }
  const [ready, sent] = await Promise.all([
    prisma.serendipityNoteAction.findMany({
      where: {
        ...open,
        OR: [
          { status: { in: ['QUEUED', 'RUNNING'] }, nextAttemptAt: null },
          {
            status: { in: ['QUEUED', 'RUNNING', 'BLOCKED'] },
            nextAttemptAt: { lte: now },
          },
        ],
      },
      include: { Note: true },
      orderBy: [{ updatedAt: 'asc' }, { id: 'asc' }],
      take: ACTIONS_PER_PASS,
    }),
    prisma.serendipityNoteAction.findMany({
      where: { ...open, status: 'SENT' },
      include: { Note: true },
      orderBy: { id: 'desc' },
      take: SENT_PER_PASS,
    }),
  ])
  const work = ready.filter(({ Note }) => workThreadId(Note.requestId) !== null)
  for (let index = 0; index < work.length; index += WORK_PARALLEL) {
    await Promise.all(
      work
        .slice(index, index + WORK_PARALLEL)
        .map(({ Note: note, ...action }) =>
          advanceChatWorkRead(
            action,
            note,
            workThreadId(note.requestId)!,
          ).catch(report),
        ),
    )
  }
  for (const { Note: note, ...action } of [...ready, ...sent]) {
    if (note.requestId.startsWith(WORK_PREFIX)) continue
    const caller = await noteCaller(note.userId)
    if (caller) await advanceAction(action, note, caller).catch(report)
  }
  await settleNotes()
}

/** A note is settled once every action has an end the owner can read. */
async function settleNotes() {
  await prisma.serendipityNote.updateMany({
    where: {
      status: 'ACTIVE',
      OR: [
        {
          requestId: { not: { startsWith: WORK_PREFIX } },
          Actions: { every: { status: { in: [...NOTE_ACTION_SETTLED] } } },
        },
        {
          requestId: { startsWith: WORK_PREFIX },
          Actions: { none: { status: { in: ['QUEUED', 'RUNNING'] } } },
        },
      ],
    },
    data: { status: 'SETTLED', settledAt: new Date() },
  })
}

function report(error: unknown) {
  const code = (error as { code?: unknown } | null)?.code
  console.warn(
    '[serendipity-notebook] step failed:',
    typeof code === 'string' ? code : 'error',
  )
}

let lastRun = 0
let running: Promise<void> | null = null

/** Throttled, single-flight, never throws: callers are hot request paths. */
export async function maybeAdvanceSerendipityNotebook() {
  if (running) return running
  if (Date.now() - lastRun < THROTTLE_MS) return
  lastRun = Date.now()
  running = advanceSerendipityNotebook()
    .catch(report)
    .finally(() => {
      running = null
    })
  return running
}
