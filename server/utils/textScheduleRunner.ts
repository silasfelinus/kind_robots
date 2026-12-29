// /server/utils/textScheduleRunner.ts
//
// Materializes due scheduled text duties into TextJobs (text-generation/
// t-019). Poll-driven: the local worker's claim/summary polls and admin reads
// call `maybeMaterializeTextSchedules`, throttled in-process, so no timer or
// extra service is needed and nothing runs while nobody could serve it.
//
// Exactly-once per occurrence: the schedule cursor (`nextRunAt`) advances by
// compare-and-set, the TextJob idempotency key is unique per occurrence, and
// receipts are unique per (scheduleId, occurrenceAt).
import prisma from './prisma'
import { enqueueTextJob } from './textJobQueue'
import { reconcileScheduledTextTodos } from './textTodoHandler'
import { runAgentAutoPosts } from './agentAutoPostRunner'
import { runFilms } from './fifteenSecondsRunner'
import { runForumBots } from './forumBotRunner'
import { tendForumBotPortraitsSometimes } from './forumBotPresets'
import { tendCharacterPortraitsSometimes } from './characterPortraits'
import { maybeAdvanceSerendipityNotebook } from './serendipityNotebookRunner'
import { parseTextJobEnqueue, textJobDefaultsFromEnv } from './textJobContract'
import {
  dueTextScheduleOccurrences,
  renderTextScheduleTemplate,
  storedTextSchedule,
  textScheduleIdempotencyKey,
} from './textScheduleRules'

/** Never let one schedule hold more than one unfinished job, and never grow
 * the runnable text queue past this many pending jobs from schedules. */
export const TEXT_SCHEDULE_GLOBAL_PENDING_CAP = 50
const THROTTLE_MS = 30_000
const BATCH = 20

let lastRun = 0
let running: Promise<unknown> | null = null

function short(value: unknown) {
  const text = value instanceof Error ? value.message : String(value ?? '')
  return text.replace(/[^\x20-\x7E]/g, ' ').slice(0, 300) || 'error'
}

async function receipt(
  scheduleId: number,
  occurrenceAt: Date,
  outcome: string,
  extra: { jobId?: number | null; detail?: string | null } = {},
) {
  await prisma.textScheduleRun.createMany({
    data: [
      {
        scheduleId,
        occurrenceAt,
        outcome,
        jobId: extra.jobId ?? null,
        detail: extra.detail ?? null,
      },
    ],
    skipDuplicates: true,
  })
}

export async function materializeTextSchedules(now: Date = new Date()) {
  const schedules = await prisma.textSchedule.findMany({
    where: { enabled: true, nextRunAt: { lte: now } },
    orderBy: { nextRunAt: 'asc' },
    take: BATCH,
  })
  const summary = { enqueued: 0, skipped: 0, backlog: 0, failed: 0 }
  for (const schedule of schedules) {
    let rules: ReturnType<typeof storedTextSchedule>
    try {
      rules = storedTextSchedule(schedule)
    } catch {
      // A corrupt row is disabled, not retried every poll.
      await prisma.textSchedule.updateMany({
        where: { id: schedule.id, nextRunAt: schedule.nextRunAt },
        data: { enabled: false },
      })
      await receipt(schedule.id, schedule.nextRunAt, 'FAILED', {
        detail: 'Stored schedule is invalid; disabled.',
      })
      summary.failed += 1
      continue
    }
    const due = dueTextScheduleOccurrences({
      recurrence: rules.recurrence,
      nextRunAt: schedule.nextRunAt,
      policy: rules.policy,
      dueMinutes: schedule.dueMinutes,
      now,
    })
    const won = await prisma.textSchedule.updateMany({
      where: { id: schedule.id, enabled: true, nextRunAt: schedule.nextRunAt },
      data: {
        nextRunAt: due.next,
        lastOccurrenceAt:
          due.run ?? due.skipped.at(-1) ?? schedule.lastOccurrenceAt,
      },
    })
    if (won.count !== 1) continue // another poll materialized it
    for (const occurrence of due.skipped) {
      await receipt(schedule.id, occurrence, 'SKIPPED_MISSED', {
        detail: `Missed (${rules.policy} policy).`,
      })
      summary.skipped += 1
    }
    if (due.skippedOverflow > 0 && due.skipped[0]) {
      await receipt(
        schedule.id,
        new Date(due.skipped[0].getTime() - 60_000),
        'SKIPPED_MISSED',
        {
          detail: `${due.skippedOverflow} earlier missed occurrences not listed.`,
        },
      )
    }
    if (!due.run) continue
    try {
      const open = schedule.lastJobId
        ? await prisma.textJob.findFirst({
            where: {
              id: schedule.lastJobId,
              status: { in: ['PENDING', 'CLAIMED'] },
            },
            select: { id: true },
          })
        : null
      const pending = open
        ? 0
        : await prisma.textJob.count({
            where: {
              status: 'PENDING',
              idempotencyKey: { startsWith: 'schedule:' },
            },
          })
      if (open || pending >= TEXT_SCHEDULE_GLOBAL_PENDING_CAP) {
        await receipt(schedule.id, due.run, 'SKIPPED_BACKLOG', {
          detail: open
            ? `Previous job #${open.id} is still unfinished.`
            : `Scheduled backlog at ${pending} pending jobs.`,
        })
        summary.backlog += 1
        continue
      }
      const t = rules.template
      const input = parseTextJobEnqueue(
        {
          provider: schedule.provider,
          model: schedule.model,
          prompt: renderTextScheduleTemplate(t.prompt, due.run),
          ...(t.system
            ? { system: renderTextScheduleTemplate(t.system, due.run) }
            : {}),
          format: t.format,
          maxTokens: t.maxTokens,
          ...(t.temperature != null ? { temperature: t.temperature } : {}),
          priority: t.priority,
          deadlineAt: new Date(
            due.run.getTime() + schedule.dueMinutes * 60_000,
          ).toISOString(),
          idempotencyKey: textScheduleIdempotencyKey(schedule.id, due.run),
        },
        textJobDefaultsFromEnv(process.env),
        now,
      )
      const { job } = await enqueueTextJob(schedule.userId, input)
      await prisma.textSchedule.updateMany({
        where: { id: schedule.id },
        data: { lastJobId: job.id },
      })
      await receipt(schedule.id, due.run, 'ENQUEUED', { jobId: job.id })
      summary.enqueued += 1
    } catch (error) {
      await receipt(schedule.id, due.run, 'FAILED', { detail: short(error) })
      summary.failed += 1
    }
  }
  return summary
}

/** Throttled, single-flight, never throws: callers are hot request paths. */
export async function maybeMaterializeTextSchedules(now: Date = new Date()) {
  if (running) return running
  if (now.getTime() - lastRun < THROTTLE_MS) return null
  lastRun = now.getTime()
  // Serendipity's notebook rides the same worker polls and never throws.
  void maybeAdvanceSerendipityNotebook()
  running = materializeTextSchedules(now)
    .then(async (summary) => {
      // t-020: explicitly configured auto-Todos for finished schedule jobs.
      const todos = await reconcileScheduledTextTodos(now)
      // AMI's automatic forum posts ride the same worker polls.
      const autoPosts = await runAgentAutoPosts(now)
      const films = await runFilms(now)
      // So do the bots members made for the forums.
      const forumBots = await runForumBots(now)
      await tendForumBotPortraitsSometimes(now)
      await tendCharacterPortraitsSometimes(now)
      return { ...summary, todos, autoPosts, films, forumBots }
    })
    .catch((error) => {
      console.warn('[text-schedules] materialize failed:', short(error))
      return null
    })
    .finally(() => {
      running = null
    })
  return running
}

/** Test-only. */
export function __resetTextScheduleThrottle() {
  lastRun = 0
  running = null
}
