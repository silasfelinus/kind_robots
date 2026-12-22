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
// Each slot belongs to one member of the cast (agentAutoPostCast.ts): AMI or
// a character, starting a thread or answering in one. The AgentProfile stays
// the accountable author; ForumCharacterAuthor says which character spoke.
// Kill switches: AGENT_AUTOPOST_DISABLED=true stops both halves; a config's
// `enabled` flag (default false) stops its own slots and any unposted draft.
// Every slot leaves an AgentAutoPostRun row, which is the admin log.
import type { Prisma } from '~/prisma/generated/prisma/client'
import prisma from './prisma'
import { enqueueTextJob } from './textJobQueue'
import { parseTextJobEnqueue, textJobDefaultsFromEnv } from './textJobContract'
import { listTextWorkers } from './textWorkerRegistry'
import {
  forumAgentAuthorUpsertSql,
  getAgentForumChannels,
} from './agentForumPolicy'
import { userIsAdmin } from './authUser'
import { readForumForAgentAutoPost } from './agentAutoPostReader'
import {
  agentAutoPostCast,
  agentAutoPostMemories,
  agentAutoPostPastTurns,
  agentAutoPostThreads,
  rememberAgentAutoPost,
  seedAgentAutoPostCast,
} from './agentAutoPostCast'
import { deliverRainbowNotification } from './rainbowNotificationDelivery'
import { isForumNearDuplicate } from '~/utils/forumApiContract'
import {
  AGENT_AUTOPOST_DUE_MINUTES,
  AGENT_AUTOPOST_TOPICS,
  AGENT_AUTOPOST_DEFAULT_DAILY_CAP,
  AGENT_AUTOPOST_DEFAULT_SLOT_MINUTES,
  AGENT_AUTOPOST_ANSWER_TOKENS,
  agentAutoPostAsk,
  agentAutoPostBareTitle,
  agentAutoPostBoards,
  agentAutoPostContent,
  agentAutoPostCopies,
  agentAutoPostPlan,
  agentAutoPostReadingIn,
  agentAutoPostReadingRoom,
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
import {
  AGENT_AUTOPOST_AMI,
  AGENT_AUTOPOST_DEFAULT_PEOPLE_MODE,
  agentAutoPostBareBody,
  agentAutoPostReplyPrompt,
  nextAgentAutoPostSpeaker,
  packAgentAutoPostConversation,
  parseAgentAutoPostPeopleMode,
  pickAgentAutoPostTurn,
  recallAgentAutoPostMemory,
  type AgentAutoPostTurn,
} from '~/utils/agentAutoPostCast'

const DAY_MS = 24 * 60 * 60_000
const RECENT_POSTS = 40
const REPLY_TOKENS = 400
/** A reply needs the thread in front of it even when reading is off. */
const MIN_CONVERSATION_TOKENS = 500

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
type AutoPostRunRow = Prisma.AgentAutoPostRunGetPayload<Record<string, never>>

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

/** New threads so far: posted ones for slots, drafted ones for samples.
 * Boards and topics rotate by this, so replies never skip a topic. */
async function threadCount(autoPostId: number, kind: 'SLOT' | 'SAMPLE') {
  return prisma.agentAutoPostRun.count({
    where: {
      autoPostId,
      kind,
      replyKind: null,
      ...(kind === 'SLOT' ? { outcome: 'POSTED' } : {}),
    },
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

type DraftKind = 'SLOT' | 'SAMPLE'

function peopleMode(config: AutoPostRow) {
  return (
    parseAgentAutoPostPeopleMode(config.peopleMode) ??
    AGENT_AUTOPOST_DEFAULT_PEOPLE_MODE
  )
}

/** Who speaks next and what they do. Samples take turns between a new thread
 * and, when there is one to answer, a reply between two characters. */
async function planAgentAutoPostTurn(
  config: AutoPostRow,
  input: { kind: DraftKind; now: Date },
) {
  const allowed = await getAgentForumChannels(config.agentProfileId)
  const boards = agentAutoPostBoards(config).filter((slug) =>
    allowed.includes(slug),
  )
  if (!boards.length) {
    throw new Error('None of the chosen forums allows this agent.')
  }
  await seedAgentAutoPostCast(config, input.now)
  const cast = await agentAutoPostCast(config.id)
  if (!cast.length) throw new Error('Nobody in the cast can speak right now.')
  const ids = cast.map((member) => member.id)
  const past = await agentAutoPostPastTurns(config.id, input.kind)
  const posts = await agentAutoPostThreads(config, boards, input.now)
  const sample = input.kind === 'SAMPLE'
  const sampleReply = sample && past.length > 0 && past[0]!.replyKind === null
  const turn: AgentAutoPostTurn =
    sample && !sampleReply
      ? { kind: 'POST' }
      : pickAgentAutoPostTurn({
          now: input.now,
          cast: ids,
          posts,
          past: sample
            ? past.map((entry) => ({ ...entry, posted: true, parentId: null }))
            : past,
          boards,
          chatReplies: sample ? 1 : config.chatReplies,
          chatTurns: config.chatTurns,
          peopleMode: sample ? 'off' : peopleMode(config),
        })
  const threads = await threadCount(config.id, input.kind)
  const speakerId =
    turn.kind !== 'POST'
      ? turn.speakerId
      : ids.includes(AGENT_AUTOPOST_AMI) && agentAutoPostAsk(threads, boards)
        ? AGENT_AUTOPOST_AMI
        : nextAgentAutoPostSpeaker(ids, past)
  const speaker = cast.find((member) => member.id === speakerId)
  if (!speaker) throw new Error('Nobody in the cast can speak right now.')
  return { boards, cast, posts, turn, threads, speaker }
}

/** Enqueue one local draft for a config. Shared by slots and samples. */
export async function enqueueAgentAutoPostDraft(
  config: AutoPostRow,
  input: { kind: DraftKind; slotAt: Date; now: Date },
) {
  const { boards, cast, posts, turn, threads, speaker } =
    await planAgentAutoPostTurn(config, input)
  const partner =
    turn.kind === 'POST'
      ? null
      : (cast.find((member) => member.id === turn.withCharacterId) ?? null)
  const system = agentAutoPostSystemPrompt(
    {
      name: speaker.name,
      sheet: speaker.sheet,
      others: cast
        .filter((member) => member.id !== speaker.id)
        .map((member) => member.name),
      memories: recallAgentAutoPostMemory(
        await agentAutoPostMemories(config.id, speaker.id),
        partner?.id ?? null,
      ),
    },
    turn.kind === 'POST' ? 'thread' : 'reply',
  )
  const draft =
    turn.kind === 'POST'
      ? await threadDraft()
      : replyDraft(
          turn,
          posts.find((post) => post.id === turn.parentId)?.channel ?? '',
        )

  async function threadDraft() {
    const plan = agentAutoPostPlan(
      threads,
      boards,
      speaker.sheet === null ? 'ami' : 'character',
    )!
    const recent = await recentAgentPosts(config.agentProfileId)
    const ask = {
      topic: plan.topic,
      recentTitles: recent.map((post) =>
        agentAutoPostBareTitle(post.title ?? ''),
      ),
    }
    const reading = await readForumForAgentAutoPost(
      config,
      agentAutoPostReadingRoom(
        config.readTokens,
        system,
        agentAutoPostUserPrompt(ask),
      ),
    )
    return {
      topic: plan.topic as AgentAutoPostTopic | null,
      board: plan.board,
      prompt: agentAutoPostUserPrompt({ ...ask, reading }),
      threads: reading?.threads ?? null,
      tokens: reading?.tokens ?? 0,
    }
  }

  function replyDraft(
    reply: Exclude<AgentAutoPostTurn, { kind: 'POST' }>,
    board: string,
  ) {
    const partnerName = partner?.name ?? null
    const empty = agentAutoPostReplyPrompt({
      turn: reply,
      partnerName,
      conversation: '',
    })
    const conversation = packAgentAutoPostConversation({
      posts,
      threadId: reply.threadId,
      parentId: reply.parentId,
      speakerId: speaker.id,
      names: new Map(cast.map((member) => [member.id, member.name])),
      budget: agentAutoPostReadingRoom(
        Math.max(config.readTokens, MIN_CONVERSATION_TOKENS),
        system,
        empty,
      ),
    })
    if (!conversation) throw new Error('The thread to answer has no text.')
    return {
      topic: null as AgentAutoPostTopic | null,
      board,
      prompt: agentAutoPostReplyPrompt({
        turn: reply,
        partnerName,
        conversation: conversation.text,
      }),
      threads: [
        {
          key: 'A',
          id: reply.threadId,
          title: conversation.title,
          channel: board,
          replies: conversation.replies,
        },
      ] satisfies AgentAutoPostReadThread[],
      tokens: conversation.tokens,
    }
  }

  const enqueue = parseTextJobEnqueue(
    {
      provider: 'ollama',
      model: config.model,
      system,
      prompt: draft.prompt,
      format: 'json',
      maxTokens:
        turn.kind === 'POST' ? AGENT_AUTOPOST_ANSWER_TOKENS : REPLY_TOKENS,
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
    topic: draft.topic?.key ?? null,
    channel: draft.board,
    model: config.model,
    jobId: job.id,
    readThreads: draft.threads ? JSON.stringify(draft.threads) : null,
    readTokens: draft.tokens,
    characterId: speaker.id,
    speaker: speaker.name,
    ...(turn.kind === 'POST'
      ? {}
      : {
          replyKind: turn.kind,
          threadId: turn.threadId,
          parentChatId: turn.parentId,
          withCharacterId: turn.withCharacterId,
        }),
  })
  if (input.kind === 'SLOT') {
    await prisma.agentAutoPost.updateMany({
      where: { id: config.id },
      data: { lastJobId: job.id },
    })
  }
  return { jobId: job.id, speaker: speaker.name }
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
    const verdict = judgeAgentAutoPostDraft(run, text, jobReading(job.request))
    const draftFields = {
      title: verdict.draft?.title.slice(0, 200) || null,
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
  run: AutoPostRunRow,
  text: string,
  reading: string,
): ReturnType<typeof validateAgentAutoPostDraft> {
  const verdict = validateAgentAutoPostDraft(text, {
    form: run.replyKind ? 'reply' : 'thread',
    voice: run.characterId === AGENT_AUTOPOST_AMI ? 'ami' : 'character',
    withCast: run.withCharacterId !== null,
    name: run.speaker ?? undefined,
  })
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

/** The post a reply answers, or null when the conversation moved on, was
 * switched off or was answered while the draft was being written. */
async function replyTarget(
  run: AutoPostRunRow,
  config: AutoPostRow,
  boards: readonly string[],
  castIds: readonly number[],
  now: Date,
) {
  const mode = peopleMode(config)
  const wanted =
    run.replyKind === 'CHAT'
      ? config.chatReplies > 0 && castIds.includes(run.withCharacterId ?? -1)
      : run.replyKind === 'JOIN'
        ? mode === 'anyone'
        : mode !== 'off'
  if (!wanted) return null
  const posts = await agentAutoPostThreads(config, boards, now)
  if (
    posts.some(
      (post) => post.parentId === run.parentChatId && post.characterId !== null,
    )
  ) {
    return null
  }
  const parent = posts.find((post) => post.id === run.parentChatId)
  const root = posts.find((post) => post.id === run.threadId)
  return parent && root ? { parent, root } : null
}

async function publishAgentAutoPost(
  run: AutoPostRunRow,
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
  const cast = await agentAutoPostCast(config.id)
  const speaker = cast.find((member) => member.id === run.characterId)
  if (!speaker) {
    return finish(
      'SKIPPED_DISABLED',
      `${run.speaker ?? 'The speaker'} left the cast before the draft finished.`,
    )
  }
  const topic = run.replyKind ? null : topicByKey(run.topic)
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
  const target = run.replyKind
    ? await replyTarget(
        run,
        config,
        [channel],
        cast.map((member) => member.id),
        now,
      )
    : null
  if (run.replyKind && !target) {
    return finish(
      'SKIPPED_MOVED',
      'The conversation moved on before the reply was ready.',
    )
  }
  const recent = await recentAgentPosts(profile.id)
  const { title, body } = verdict.draft
  if (
    (!target &&
      isRepeatedAgentAutoPostTitle(
        title,
        recent.map((post) => agentAutoPostBareTitle(post.title ?? '')),
      )) ||
    recent.some((post) =>
      isForumNearDuplicate(body, agentAutoPostBareBody(post.content ?? '')),
    )
  ) {
    return finish('DUPLICATE', 'Too close to a recent AMI post.')
  }
  // Claim the run before writing, so a second poll can never post it twice.
  if (
    !(await settle(run.id, 'ENQUEUED', { ...draftFields, outcome: 'POSTING' }))
  ) {
    return 'RACED'
  }
  const character = speaker.sheet === null ? null : speaker.name
  const partner =
    cast.find((member) => member.id === run.withCharacterId)?.name ?? null
  const content = agentAutoPostContent({
    body,
    topic,
    model: run.model || config.model,
    readForum: !target && Boolean(run.readTokens),
    character,
    partner,
  })
  const threadTitle = target ? target.root.title : agentAutoPostTitle(title)
  const created = await prisma.$transaction(async (tx) => {
    const post = await tx.chat.create({
      data: {
        type: 'ToForum',
        sender: (character ?? profile.name).slice(0, 255),
        content,
        title: target ? null : threadTitle,
        channel,
        isPublic: true,
        isActive: true,
        isMature: false,
        originId: target?.root.id ?? null,
        previousEntryId: target?.parent.id ?? null,
        User: { connect: { id: config.userId } },
      },
      select: { id: true, createdAt: true },
    })
    // A thread points at itself. Keep updatedAt equal to createdAt so it is
    // not shown as edited just because originId is set in a second write.
    if (!target) {
      await tx.chat.update({
        where: { id: post.id },
        data: { originId: post.id, updatedAt: post.createdAt },
        select: { id: true },
      })
    }
    await tx.$executeRaw(forumAgentAuthorUpsertSql(post.id, profile.id))
    if (character) {
      await tx.forumCharacterAuthor.create({
        data: { chatId: post.id, characterId: speaker.id, name: character },
      })
    }
    await rememberAgentAutoPost(tx, {
      run,
      chatId: post.id,
      threadId: target?.root.id ?? post.id,
      threadTitle,
      body,
      speaker: speaker.name,
      partner,
    })
    return post
  })
  await settle(run.id, 'POSTING', {
    outcome: 'POSTED',
    chatId: created.id,
    threadId: target?.root.id ?? created.id,
    detail: `Posted to ${channel}.`,
  })
  const personId = target?.parent.userId
  if (target?.parent.authorKey && personId && personId !== config.userId) {
    await deliverRainbowNotification({
      userId: personId,
      notificationClass: 'FORUM_REPLY_MENTION',
      actorName: speaker.name,
      threadId: target.root.id,
      threadTitle,
      excerpt: body,
    })
  }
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
