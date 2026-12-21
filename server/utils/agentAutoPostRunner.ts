// /server/utils/agentAutoPostRunner.ts
//
// AMI's automatic forum posts (rainbow-butterflies). Poll-driven like the
// scheduled text duties: the local worker's claim/summary polls (and the
// admin console's reads) call `runAgentAutoPosts` through
// maybeMaterializeTextSchedules, so nothing runs while no worker could serve
// it. Two halves:
//   1. materialize: when a config's slot is due, enqueue one local TextJob
//      (or record why the slot was skipped);
//   2. reconcile: when that job is DONE, validate the draft, dedupe it
//      against AMI's recent posts and publish it as the AgentProfile.
// Kill switches: AGENT_AUTOPOST_DISABLED=true stops both halves; a config's
// `enabled` flag (default false) stops its own slots and any unposted draft.
// Every slot leaves an AgentAutoPostRun row, which is the admin log.
import type { Prisma } from '~/prisma/generated/prisma/client'
import prisma from './prisma'
import { enqueueTextJob } from './textJobQueue'
import { parseTextJobEnqueue, textJobDefaultsFromEnv } from './textJobContract'
import { listTextWorkers } from './textWorkerRegistry'
import { forumPostSelect } from './forumApi'
import {
  forumAgentAuthorUpsertSql,
  getAgentForumChannels,
} from './agentForumPolicy'
import { userIsAdmin } from './authUser'
import { readForumForAgentAutoPost } from './agentAutoPostReader'
import { isForumNearDuplicate } from '~/utils/forumApiContract'
import {
  AGENT_AUTOPOST_DUE_MINUTES,
  AGENT_AUTOPOST_TOPICS,
  AGENT_AUTOPOST_DEFAULT_DAILY_CAP,
  AGENT_AUTOPOST_DEFAULT_SLOT_MINUTES,
  agentAutoPostBareTitle,
  agentAutoPostBoards,
  agentAutoPostContent,
  agentAutoPostCopies,
  agentAutoPostPlan,
  agentAutoPostReadingIn,
  agentAutoPostTitle,
  pickAgentAutoPostModel,
  pickAgentAutoPostProfile,
  agentAutoPostSystemPrompt,
  agentAutoPostUserPrompt,
  dueAgentAutoPostSlot,
  isRepeatedAgentAutoPostTitle,
  validateAgentAutoPostDraft,
  type AgentAutoPostReadThread,
  type AgentAutoPostTopic,
} from '~/utils/agentAutoPostRules'

const DAY_MS = 24 * 60 * 60_000
const RECENT_POSTS = 40

export function agentAutoPostKillSwitch(
  env: Record<string, string | undefined> = process.env,
): boolean {
  const value = env.AGENT_AUTOPOST_DISABLED?.trim().toLowerCase()
  return value === '1' || value === 'true' || value === 'yes'
}

function short(value: unknown) {
  const text = value instanceof Error ? value.message : String(value ?? '')
  return text.replace(/[^\x20-\x7E]/g, ' ').slice(0, 300) || 'error'
}

type AutoPostRow = Prisma.AgentAutoPostGetPayload<Record<string, never>>

/** Is a live local worker advertising this model right now? */
export function agentAutoPostModelLive(model: string, now: Date = new Date()) {
  return listTextWorkers(now).some(
    (worker) =>
      worker.live &&
      worker.providers.includes('ollama') &&
      worker.models.includes(model),
  )
}

async function postedInLastDay(autoPostId: number, now: Date) {
  return prisma.agentAutoPostRun.count({
    where: {
      autoPostId,
      kind: 'SLOT',
      outcome: 'POSTED',
      createdAt: { gte: new Date(now.getTime() - DAY_MS) },
    },
  })
}

async function postedTotal(autoPostId: number) {
  return prisma.agentAutoPostRun.count({
    where: { autoPostId, kind: 'SLOT', outcome: 'POSTED' },
  })
}

/** AMI's most recent forum posts as this AgentProfile (title + content). */
async function recentAgentPosts(agentProfileId: number) {
  const rows = await prisma.$queryRaw<Array<{ chatId: number }>>`
    SELECT chatId FROM ForumAgentAuthor
    WHERE agentProfileId = ${agentProfileId}
    ORDER BY chatId DESC
    LIMIT ${RECENT_POSTS}
  `
  const ids = rows.map((row) => Number(row.chatId))
  if (!ids.length) return []
  return prisma.chat.findMany({
    where: { id: { in: ids }, type: 'ToForum' },
    orderBy: { id: 'desc' },
    select: { id: true, title: true, content: true },
  })
}

async function recordRun(data: Prisma.AgentAutoPostRunUncheckedCreateInput) {
  await prisma.agentAutoPostRun.createMany({
    data: [data],
    skipDuplicates: true,
  })
}

function topicByKey(key: string | null | undefined): AgentAutoPostTopic {
  return (
    AGENT_AUTOPOST_TOPICS.find((topic) => topic.key === key) ??
    AGENT_AUTOPOST_TOPICS[0]!
  )
}

/** Enqueue one local draft for a config. Shared by slots and samples. */
export async function enqueueAgentAutoPostDraft(
  config: AutoPostRow,
  input: { kind: 'SLOT' | 'SAMPLE'; slotAt: Date; now: Date },
) {
  const profile = await prisma.agentProfile.findUnique({
    where: { id: config.agentProfileId },
    select: { name: true },
  })
  const allowed = await getAgentForumChannels(config.agentProfileId)
  // Slots rotate by posts published; samples rotate by samples drafted so a
  // few samples in a row show different boards and topics.
  const plan = agentAutoPostPlan(
    input.kind === 'SAMPLE'
      ? await prisma.agentAutoPostRun.count({
          where: { autoPostId: config.id, kind: 'SAMPLE' },
        })
      : await postedTotal(config.id),
    agentAutoPostBoards(config).filter((slug) => allowed.includes(slug)),
  )
  if (!plan) throw new Error('None of the chosen forums allows this agent.')
  const { topic, board } = plan
  const reading = await readForumForAgentAutoPost(config)
  const recent = await recentAgentPosts(config.agentProfileId)
  const enqueue = parseTextJobEnqueue(
    {
      provider: 'ollama',
      model: config.model,
      system: agentAutoPostSystemPrompt(profile?.name || 'AMI'),
      prompt: agentAutoPostUserPrompt({
        topic,
        recentTitles: recent.map((post) =>
          agentAutoPostBareTitle(post.title ?? ''),
        ),
        reading,
      }),
      format: 'json',
      maxTokens: 700,
      temperature: 0.8,
      priority: -10,
      maxAttempts: 2,
      deadlineAt: new Date(
        input.now.getTime() + AGENT_AUTOPOST_DUE_MINUTES * 60_000,
      ).toISOString(),
      idempotencyKey: `autopost:${config.id}:${input.slotAt.getTime()}`,
    },
    textJobDefaultsFromEnv(process.env),
    input.now,
  )
  const { job } = await enqueueTextJob(config.userId, enqueue)
  await recordRun({
    autoPostId: config.id,
    kind: input.kind,
    slotAt: input.slotAt,
    outcome: input.kind === 'SAMPLE' ? 'SAMPLE_PENDING' : 'ENQUEUED',
    topic: topic.key,
    channel: board,
    model: config.model,
    jobId: job.id,
    readThreads: reading ? JSON.stringify(reading.threads) : null,
    readTokens: reading?.tokens ?? 0,
  })
  if (input.kind === 'SLOT') {
    await prisma.agentAutoPost.updateMany({
      where: { id: config.id },
      data: { lastJobId: job.id },
    })
  }
  return { jobId: job.id, topic }
}

/**
 * Silas asked for AMI's poster to be on from the start (2026-12-19). The
 * first time a live local worker polls and no config exists yet, create one
 * ON for an admin-owned AMI profile, every two hours, up to 12 a day, on the
 * auto boards, with Qwen3 4B as the worker names it. Runs once: after that a
 * row exists, and turning it off in Serendipity keeps it off.
 */
export async function bootstrapAgentAutoPost(now: Date = new Date()) {
  if ((await prisma.agentAutoPost.count()) > 0) return null
  const workers = listTextWorkers(now).filter(
    (worker) => worker.live && worker.providers.includes('ollama'),
  )
  if (!workers.length) return null
  const candidates = await prisma.agentProfile.findMany({
    where: { isActive: true },
    select: { id: true, name: true, userId: true },
    orderBy: { id: 'asc' },
    take: 200,
  })
  const amiProfiles = candidates.filter((p) => /^\s*ami(\b|_)/i.test(p.name))
  const owners = await prisma.user.findMany({
    where: { id: { in: [...new Set(amiProfiles.map((p) => p.userId))] } },
    select: {
      id: true,
      Role: true,
      isActive: true,
      UserRoles: { select: { role: true } },
    },
  })
  const adminIds = new Set(
    owners
      .filter(
        (user) =>
          user.isActive &&
          userIsAdmin({
            ...user,
            roles: user.UserRoles.map((entry) => entry.role),
          }),
      )
      .map((user) => user.id),
  )
  const profile = pickAgentAutoPostProfile(
    amiProfiles.filter((p) => adminIds.has(p.userId)),
  )
  if (!profile) return null
  const model = pickAgentAutoPostModel(workers.flatMap((w) => w.models))
  try {
    return await prisma.agentAutoPost.create({
      data: {
        agentProfileId: profile.id,
        userId: profile.userId,
        enabled: true,
        channelMode: 'auto',
        model,
        slotMinutes: AGENT_AUTOPOST_DEFAULT_SLOT_MINUTES,
        dailyCap: AGENT_AUTOPOST_DEFAULT_DAILY_CAP,
        nextRunAt: now,
      },
    })
  } catch {
    return null // another poll created it first (unique agentProfileId)
  }
}

export async function materializeAgentAutoPosts(now: Date = new Date()) {
  const summary = { enqueued: 0, skipped: 0 }
  if (agentAutoPostKillSwitch()) return summary
  await bootstrapAgentAutoPost(now)
  const configs = await prisma.agentAutoPost.findMany({
    where: { enabled: true, nextRunAt: { lte: now } },
    take: 10,
  })
  for (const config of configs) {
    const due = dueAgentAutoPostSlot(now, config.slotMinutes)
    const won = await prisma.agentAutoPost.updateMany({
      where: { id: config.id, enabled: true, nextRunAt: config.nextRunAt },
      data: { nextRunAt: due.next },
    })
    if (won.count !== 1) continue // another poll took this slot
    const skip = async (outcome: string, detail: string) => {
      await recordRun({
        autoPostId: config.id,
        slotAt: due.slot,
        outcome,
        model: config.model,
        detail,
      })
      summary.skipped += 1
    }
    try {
      if (!due.onTime) {
        await skip('SKIPPED_MISSED', 'Slot noticed too late; waiting for next.')
        continue
      }
      if (!agentAutoPostModelLive(config.model, now)) {
        await skip(
          'SKIPPED_OFFLINE',
          `No live local worker is serving ${config.model}.`,
        )
        continue
      }
      const posted = await postedInLastDay(config.id, now)
      if (posted >= config.dailyCap) {
        await skip(
          'SKIPPED_CAP',
          `Daily cap reached (${posted} of ${config.dailyCap} in 24h).`,
        )
        continue
      }
      const open = config.lastJobId
        ? await prisma.textJob.findFirst({
            where: {
              id: config.lastJobId,
              status: { in: ['PENDING', 'CLAIMED'] },
            },
            select: { id: true },
          })
        : null
      if (open) {
        await skip('SKIPPED_BACKLOG', `Draft job #${open.id} still running.`)
        continue
      }
      await enqueueAgentAutoPostDraft(config, {
        kind: 'SLOT',
        slotAt: due.slot,
        now,
      })
      summary.enqueued += 1
    } catch (error) {
      await recordRun({
        autoPostId: config.id,
        slotAt: due.slot,
        outcome: 'FAILED',
        model: config.model,
        detail: short(error),
      })
    }
  }
  return summary
}

type JobAnswer = {
  text: string
  promptTokens: number | null
  completionTokens: number | null
  durationMs: number | null
}

function jobAnswer(result: string | null): JobAnswer {
  const count = (value: unknown) => (typeof value === 'number' ? value : null)
  try {
    const parsed = JSON.parse(result || '{}') as {
      text?: unknown
      usage?: { promptTokens?: unknown; completionTokens?: unknown } | null
      durationMs?: unknown
    }
    return {
      text: typeof parsed.text === 'string' ? parsed.text : '',
      promptTokens: count(parsed.usage?.promptTokens),
      completionTokens: count(parsed.usage?.completionTokens),
      durationMs: count(parsed.durationMs),
    }
  } catch {
    return {
      text: '',
      promptTokens: null,
      completionTokens: null,
      durationMs: null,
    }
  }
}

/** The excerpts AMI was shown, read back from the job it answered. */
function jobReading(request: string): string {
  try {
    const parsed = JSON.parse(request) as {
      messages?: Array<{ role?: string; content?: unknown }>
    }
    const user = parsed.messages?.find((message) => message.role === 'user')
    return typeof user?.content === 'string'
      ? agentAutoPostReadingIn(user.content)
      : ''
  } catch {
    return ''
  }
}

function sourceThread(readThreads: string | null, key: string | null) {
  if (!readThreads || !key) return null
  try {
    const threads = JSON.parse(readThreads) as AgentAutoPostReadThread[]
    return threads.find((thread) => thread.key === key)?.id ?? null
  } catch {
    return null
  }
}

async function settle(
  runId: number,
  from: string,
  data: Prisma.AgentAutoPostRunUncheckedUpdateManyInput,
) {
  const won = await prisma.agentAutoPostRun.updateMany({
    where: { id: runId, outcome: from },
    data,
  })
  return won.count === 1
}

export async function reconcileAgentAutoPosts(now: Date = new Date()) {
  const summary = { posted: 0, rejected: 0, samples: 0, failed: 0 }
  if (agentAutoPostKillSwitch()) return summary
  const runs = await prisma.agentAutoPostRun.findMany({
    where: {
      outcome: { in: ['ENQUEUED', 'SAMPLE_PENDING'] },
      jobId: { not: null },
      createdAt: { gte: new Date(now.getTime() - 2 * DAY_MS) },
    },
    orderBy: { id: 'asc' },
    take: 20,
  })
  for (const run of runs) {
    const job = await prisma.textJob.findUnique({
      where: { id: run.jobId as number },
      select: { status: true, request: true, result: true, error: true },
    })
    if (!job) continue
    if (job.status === 'PENDING' || job.status === 'CLAIMED') continue
    const sample = run.kind === 'SAMPLE'
    if (job.status !== 'DONE') {
      await settle(run.id, run.outcome, {
        outcome: sample ? 'SAMPLE_REJECTED' : 'FAILED',
        detail: short(job.error || `Draft job ${job.status.toLowerCase()}.`),
      })
      summary.failed += 1
      continue
    }
    const { text, ...usage } = jobAnswer(job.result)
    const verdict = judgeAgentAutoPostDraft(text, jobReading(job.request))
    const draftFields = {
      title: verdict.draft?.title.slice(0, 200) ?? null,
      body: verdict.draft?.body ?? null,
      why: verdict.draft?.why ?? null,
      sourceChatId: sourceThread(
        run.readThreads,
        verdict.draft?.thread ?? null,
      ),
      ...usage,
    }
    if (sample) {
      await settle(run.id, 'SAMPLE_PENDING', {
        ...draftFields,
        outcome: verdict.ok ? 'SAMPLE_READY' : 'SAMPLE_REJECTED',
        detail: verdict.ok ? 'Sample only; never posted.' : verdict.reason,
      })
      summary.samples += 1
      continue
    }
    try {
      const outcome = await publishAgentAutoPost(run, verdict, draftFields, now)
      if (outcome === 'POSTED') summary.posted += 1
      else summary.rejected += 1
    } catch (error) {
      // Never leave a run that could be retried into a double post: a run
      // that reached POSTING or still waits as ENQUEUED is closed as FAILED.
      const failed = { outcome: 'FAILED', detail: short(error) }
      if (!(await settle(run.id, 'POSTING', failed))) {
        await settle(run.id, 'ENQUEUED', failed)
      }
      summary.failed += 1
    }
  }
  return summary
}

function judgeAgentAutoPostDraft(
  text: string,
  reading: string,
): ReturnType<typeof validateAgentAutoPostDraft> {
  const verdict = validateAgentAutoPostDraft(text)
  if (!verdict.ok) return verdict
  const { title, body } = verdict.draft
  return agentAutoPostCopies(`${title}\n${body}`, reading)
    ? {
        ok: false,
        reason: 'Repeats a thread AMI read almost word for word.',
        draft: verdict.draft,
      }
    : verdict
}

async function publishAgentAutoPost(
  run: Prisma.AgentAutoPostRunGetPayload<Record<string, never>>,
  verdict: ReturnType<typeof validateAgentAutoPostDraft>,
  draftFields: Prisma.AgentAutoPostRunUncheckedUpdateManyInput,
  now: Date,
): Promise<string> {
  const finish = async (outcome: string, detail: string) => {
    await settle(run.id, 'ENQUEUED', { ...draftFields, outcome, detail })
    return outcome
  }
  const config = await prisma.agentAutoPost.findUnique({
    where: { id: run.autoPostId },
  })
  if (!config || !config.enabled) {
    return finish('SKIPPED_DISABLED', 'Turned off before the draft finished.')
  }
  if (!verdict.ok) return finish('REJECTED', verdict.reason)
  const profile = await prisma.agentProfile.findFirst({
    where: { id: config.agentProfileId, userId: config.userId, isActive: true },
    select: { id: true, name: true },
  })
  if (!profile) return finish('FAILED', 'Agent profile is inactive or moved.')
  const owner = await prisma.user.findUnique({
    where: { id: config.userId },
    select: { id: true, isActive: true },
  })
  if (!owner?.isActive) return finish('FAILED', 'Profile owner is inactive.')
  const topic = topicByKey(run.topic)
  const boards = agentAutoPostBoards(config)
  const channel = run.channel || boards[0] || ''
  if (!boards.includes(channel)) {
    return finish(
      'SKIPPED_DISABLED',
      `"${channel}" was switched off before the draft finished.`,
    )
  }
  const allowed = await getAgentForumChannels(profile.id)
  if (!allowed.includes(channel)) {
    return finish(
      'REJECTED',
      `${profile.name} is not allowed to post in "${channel}".`,
    )
  }
  if ((await postedInLastDay(config.id, now)) >= config.dailyCap) {
    return finish('SKIPPED_CAP', 'Daily cap reached while drafting.')
  }
  const recent = await recentAgentPosts(profile.id)
  const { title, body } = verdict.draft
  if (
    isRepeatedAgentAutoPostTitle(
      title,
      recent.map((post) => agentAutoPostBareTitle(post.title ?? '')),
    ) ||
    recent.some((post) => isForumNearDuplicate(body, post.content ?? ''))
  ) {
    return finish('DUPLICATE', 'Too close to a recent AMI post.')
  }
  // Claim the run before writing, so a second poll can never post it twice.
  if (
    !(await settle(run.id, 'ENQUEUED', { ...draftFields, outcome: 'POSTING' }))
  ) {
    return 'RACED'
  }
  const content = agentAutoPostContent({
    body,
    topic,
    model: run.model || config.model,
    slotMinutes: config.slotMinutes,
    readForum: Boolean(run.readTokens),
  })
  const created = await prisma.$transaction(async (tx) => {
    const root = await tx.chat.create({
      data: {
        type: 'ToForum',
        sender: profile.name,
        content,
        title: agentAutoPostTitle(title),
        channel,
        isPublic: true,
        isActive: true,
        isMature: false,
        previousEntryId: null,
        User: { connect: { id: config.userId } },
      },
      select: { id: true, createdAt: true },
    })
    // Keep updatedAt equal to createdAt so the new thread is not shown as
    // edited just because originId is set in a second write.
    const completed = await tx.chat.update({
      where: { id: root.id },
      data: { originId: root.id, updatedAt: root.createdAt },
      select: forumPostSelect,
    })
    await tx.$executeRaw(forumAgentAuthorUpsertSql(completed.id, profile.id))
    return completed
  })
  await settle(run.id, 'POSTING', {
    outcome: 'POSTED',
    chatId: created.id,
    detail: `Posted to ${channel}.`,
  })
  return 'POSTED'
}

/** Both halves, never throwing: called from hot worker poll paths. */
export async function runAgentAutoPosts(now: Date = new Date()) {
  try {
    const materialized = await materializeAgentAutoPosts(now)
    const reconciled = await reconcileAgentAutoPosts(now)
    return { ...materialized, ...reconciled }
  } catch (error) {
    console.warn('[agent-autopost] run failed:', short(error))
    return null
  }
}
