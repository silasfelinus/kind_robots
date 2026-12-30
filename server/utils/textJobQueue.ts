// /server/utils/textJobQueue.ts
//
// Prisma half of the durable TextJob contract (text-generation/t-016). Every
// state change is a compare-and-set `updateMany` on the lease the caller
// holds, so two workers can never both finish a job and a stale worker cannot
// overwrite a reclaimed one. Pure validation lives in textJobContract.ts.
import { chatPictureForJob } from './chatPictures'
import { withPicture } from '@/utils/chatPicture'
import prisma from './prisma'
import {
  companionProgressResult,
  streamsCompanionText,
} from './companionTextProgress'
import { checkDailyDreamPitchClaim } from './dailyDreamPitchClaimGuard'
import {
  TEXT_JOB_CLAIM_ORDER,
  TextJobContractError,
  decideTextJobCancel,
  decideTextJobFailure,
  firstInteractiveQueueWaitMs,
  newTextJobLeaseToken,
  parseStoredTextJobRequest,
  parseTextJobCompletion,
  publicTextJob,
  textJobAbandonedWhere,
  textJobClaimableWhere,
  textJobLeaseExpiry,
  textJobLeaseWhere,
  type TextJobClaimFilter,
  type TextJobEnqueueInput,
} from './textJobContract'
import {
  isSealedTextJob,
  openTextJobRequest,
  sealTextJobRequest,
  sealTextJobResult,
} from './sealedJob'
import { TEXT_JOB_SUMMARY_ROW_LIMIT, summarizeTextJobs } from './textJobSummary'

function leaseLost(): never {
  throw new TextJobContractError('TextJob lease expired or changed.', 409)
}

function shortError(value: unknown, fallback: string): string {
  if (typeof value !== 'string' || !value.trim()) return fallback
  return value.trim().slice(0, 500)
}

export async function enqueueTextJob(
  userId: number,
  input: TextJobEnqueueInput,
  db: Pick<typeof prisma, 'textJob'> = prisma,
) {
  if (input.idempotencyKey) {
    const existing = await db.textJob.findFirst({
      where: { userId, idempotencyKey: input.idempotencyKey },
    })
    if (existing) return { job: publicTextJob(existing), created: false }
  }
  try {
    const job = await db.textJob.create({
      data: {
        userId,
        provider: input.provider,
        model: input.model,
        priority: input.priority,
        deadlineAt: input.deadlineAt,
        notBefore: input.notBefore,
        maxAttempts: input.maxAttempts,
        idempotencyKey: input.idempotencyKey,
        request: JSON.stringify(input.request),
      },
    })
    return { job: publicTextJob(job), created: true }
  } catch (error) {
    // A concurrent enqueue with the same idempotency key won the unique index.
    if (
      input.idempotencyKey &&
      (error as { code?: string } | null)?.code === 'P2002'
    ) {
      const existing = await db.textJob.findFirst({
        where: { userId, idempotencyKey: input.idempotencyKey },
      })
      if (existing) return { job: publicTextJob(existing), created: false }
    }
    throw error
  }
}

/** The same row enqueueTextJob would write, with its request sealed from the
 * first moment, for work in a private forum. */
export async function enqueueSealedTextJob(
  userId: number,
  input: TextJobEnqueueInput,
): Promise<number> {
  const job = await prisma.textJob.create({
    data: {
      userId,
      provider: input.provider,
      model: input.model,
      priority: input.priority,
      deadlineAt: input.deadlineAt,
      notBefore: input.notBefore,
      maxAttempts: input.maxAttempts,
      idempotencyKey: input.idempotencyKey,
      request: sealTextJobRequest(input.request),
    },
    select: { id: true },
  })
  return job.id
}

/** Finalizes rows that can no longer run: expired leases on cancelled or
 * exhausted jobs, and pending or abandoned jobs past their deadline. */
export async function reapTextJobs(now: Date = new Date()) {
  const cancelled = await prisma.textJob.updateMany({
    where: {
      cancelRequestedAt: { not: null },
      OR: [
        { status: 'PENDING' },
        { status: 'CLAIMED', leaseExpiresAt: { lt: now } },
      ],
    },
    data: {
      status: 'CANCELLED',
      result: null,
      leaseToken: null,
      leaseExpiresAt: null,
      finishedAt: now,
    },
  })
  const exhausted = await prisma.textJob.updateMany({
    where: {
      status: 'CLAIMED',
      leaseExpiresAt: { lt: now },
      attempts: { gte: prisma.textJob.fields.maxAttempts },
    },
    data: {
      status: 'FAILED',
      result: null,
      error: 'TextJob lease expired on its final attempt.',
      leaseToken: null,
      leaseExpiresAt: null,
      finishedAt: now,
    },
  })
  const expired = await prisma.textJob.updateMany({
    where: {
      deadlineAt: { lte: now },
      OR: [
        { status: 'PENDING' },
        { status: 'CLAIMED', leaseExpiresAt: { lt: now } },
      ],
    },
    data: {
      status: 'FAILED',
      result: null,
      error: 'TextJob deadline passed before completion.',
      leaseToken: null,
      leaseExpiresAt: null,
      finishedAt: now,
    },
  })
  return {
    cancelled: cancelled.count,
    exhausted: exhausted.count,
    expired: expired.count,
  }
}

/** After a relay restart mid-generation, waiting out the 5-minute lease let an
 * urgent 5-minute deadline pass first (t-021 Ferngrotto receipt), so the same
 * worker's next poll expires a lease that went quiet. It must be quiet: two
 * relay copies with one worker id used to end each other's replies here
 * (2026-12-25), every time a model was loading. */
export async function releaseAbandonedTextJobs(
  workerId: string,
  now: Date = new Date(),
) {
  const released = await prisma.textJob.updateMany({
    where: textJobAbandonedWhere(workerId, now),
    data: { leaseExpiresAt: new Date(now.getTime() - 1) },
  })
  return released.count
}

export async function claimTextJob(filter: TextJobClaimFilter) {
  const now = new Date()
  await reapTextJobs(now)
  const where = textJobClaimableWhere(filter, now)
  const skipped: number[] = []
  for (let round = 0; round < 5; round++) {
    const candidate = await prisma.textJob.findFirst({
      where: {
        ...where,
        ...(skipped.length ? { id: { notIn: skipped } } : {}),
        attempts: { lt: prisma.textJob.fields.maxAttempts },
      },
      orderBy: TEXT_JOB_CLAIM_ORDER,
    })
    if (!candidate) return null
    const decision = await checkDailyDreamPitchClaim(candidate)
    // Recheck claim eligibility after the potentially slow catalog reads.
    const candidateWhere = {
      ...textJobClaimableWhere(filter, new Date()),
      id: candidate.id,
      status: candidate.status,
      attempts: candidate.attempts,
      leaseToken: candidate.leaseToken,
    }
    if (decision !== 'allow') {
      skipped.push(candidate.id)
      if (decision === 'cancel') {
        await prisma.textJob.updateMany({
          where: candidateWhere,
          data: {
            status: 'CANCELLED',
            cancelRequestedAt: new Date(),
            finishedAt: new Date(),
            error: 'Dream pitch request or reference changed.',
            leaseToken: null,
            leaseExpiresAt: null,
          },
        })
      } else {
        // A deferred Dream parent must not monopolize the first five queue
        // slots on every worker poll. Preserve the job and its attempts.
        await prisma.textJob.updateMany({
          where: candidateWhere,
          data: { nextAttemptAt: new Date(Date.now() + 30_000) },
        })
      }
      continue
    }
    const { pictureId, ...request } = parseStoredTextJobRequest(
      openTextJobRequest(candidate.request),
    )
    const picture = pictureId
      ? await chatPictureForJob(pictureId, candidate.userId)
      : null
    const leaseToken = newTextJobLeaseToken()
    const claimStartedAt = new Date()
    const won = await prisma.textJob.updateMany({
      where: candidateWhere,
      data: {
        status: 'CLAIMED',
        result: null,
        attempts: { increment: 1 },
        leaseToken,
        leaseOwner: filter.workerId,
        leaseExpiresAt: textJobLeaseExpiry(now),
        heartbeatAt: now,
        nextAttemptAt: null,
        error: null,
      },
    })
    if (won.count === 1) {
      const queueWaitMs = firstInteractiveQueueWaitMs(candidate, claimStartedAt)
      return {
        id: candidate.id,
        ...(queueWaitMs !== null ? { queueWaitMs } : {}),
        provider: candidate.provider,
        model: candidate.model,
        priority: candidate.priority,
        deadlineAt: candidate.deadlineAt,
        attempt: candidate.attempts + 1,
        maxAttempts: candidate.maxAttempts,
        request: picture
          ? { ...request, messages: withPicture(request.messages, picture) }
          : request,
        ...(request.format === 'text' && streamsCompanionText(candidate)
          ? { streamCompanionText: true }
          : {}),
        leaseToken,
        leaseExpiresAt: textJobLeaseExpiry(now),
      }
    }
  }
  return null
}

/** Renews the lease and tells the worker whether cancellation was asked. */
export async function heartbeatTextJob(
  id: number,
  leaseToken: string,
  preview?: unknown,
) {
  const job = await prisma.textJob.findFirst({
    where: textJobLeaseWhere(id, leaseToken, new Date()),
  })
  if (!job) leaseLost()
  const revoked =
    !job.cancelRequestedAt && (await checkDailyDreamPitchClaim(job)) !== 'allow'
  const now = new Date()
  const leaseExpiresAt = textJobLeaseExpiry(now)
  const progress =
    !revoked &&
    !job.cancelRequestedAt &&
    (!job.deadlineAt || job.deadlineAt > now)
      ? companionProgressResult(job, preview, isSealedTextJob(job.request))
      : null
  const where = textJobLeaseWhere(id, leaseToken, now)
  const renewed = await prisma.textJob.updateMany({
    where: {
      ...where,
      ...(progress !== null ? { cancelRequestedAt: null } : {}),
    },
    data: {
      heartbeatAt: now,
      leaseExpiresAt,
      ...(revoked ? { cancelRequestedAt: now } : {}),
      ...(progress !== null ? { result: progress } : {}),
    },
  })
  if (renewed.count !== 1) {
    const current = await prisma.textJob.findFirst({
      where,
      select: { cancelRequestedAt: true },
    })
    if (progress !== null && current?.cancelRequestedAt)
      return { leaseExpiresAt: job.leaseExpiresAt, cancelRequested: true }
    leaseLost()
  }
  const current = await prisma.textJob.findFirst({
    where: textJobLeaseWhere(id, leaseToken, new Date()),
    select: { cancelRequestedAt: true },
  })
  if (!current) leaseLost()
  return { leaseExpiresAt, cancelRequested: !!current.cancelRequestedAt }
}

export async function completeTextJob(
  id: number,
  leaseToken: string,
  body: Record<string, unknown>,
) {
  const now = new Date()
  const where = textJobLeaseWhere(id, leaseToken, now)
  const job = await prisma.textJob.findFirst({ where })
  if (!job) leaseLost()
  if (
    job.cancelRequestedAt ||
    (await checkDailyDreamPitchClaim(job)) !== 'allow'
  ) {
    await prisma.textJob.updateMany({
      where: {
        ...textJobLeaseWhere(id, leaseToken, new Date()),
        cancelRequestedAt: null,
      },
      data: { cancelRequestedAt: new Date() },
    })
    throw new TextJobContractError('TextJob cancellation requested.', 409)
  }
  const { result, provenance } = parseTextJobCompletion(
    body,
    {
      provider: job.provider,
      model: job.model,
      attempts: job.attempts,
      leaseOwner: job.leaseOwner,
      request: parseStoredTextJobRequest(job.request),
    },
    now,
  )
  const won = await prisma.textJob.updateMany({
    where: {
      ...textJobLeaseWhere(id, leaseToken, new Date()),
      cancelRequestedAt: null,
    },
    data: {
      status: 'DONE',
      result: sealTextJobResult(job.request, JSON.stringify(result)),
      provenance: JSON.stringify(provenance),
      leaseToken: null,
      leaseExpiresAt: null,
      error: null,
      finishedAt: now,
    },
  })
  if (won.count !== 1) leaseLost()
  return { id, status: 'DONE' as const }
}

export async function failTextJob(
  id: number,
  leaseToken: string,
  body: Record<string, unknown>,
) {
  const now = new Date()
  const where = textJobLeaseWhere(id, leaseToken, now)
  const job = await prisma.textJob.findFirst({ where })
  if (!job) leaseLost()
  const error = shortError(body.error, 'Text generation attempt failed.')
  if (job.cancelRequestedAt || body.cancelled === true) {
    const won = await prisma.textJob.updateMany({
      where,
      data: {
        status: 'CANCELLED',
        result: null,
        leaseToken: null,
        leaseExpiresAt: null,
        finishedAt: now,
      },
    })
    if (won.count !== 1) leaseLost()
    return { id, status: 'CANCELLED' as const }
  }
  const decision = decideTextJobFailure({
    attempts: job.attempts,
    maxAttempts: job.maxAttempts,
    retryable: body.retryable === true,
    priority: job.priority,
    deadlineAt: job.deadlineAt,
    now,
  })
  const won = await prisma.textJob.updateMany({
    where,
    data: {
      status: decision.status,
      result: null,
      nextAttemptAt: decision.nextAttemptAt,
      error,
      leaseToken: null,
      leaseExpiresAt: null,
      finishedAt: decision.status === 'FAILED' ? now : null,
    },
  })
  if (won.count !== 1) leaseLost()
  return {
    id,
    status: decision.status,
    nextAttemptAt: decision.nextAttemptAt,
  }
}

export async function cancelTextJob(id: number) {
  const now = new Date()
  for (let round = 0; round < 3; round++) {
    const job = await prisma.textJob.findUnique({ where: { id } })
    if (!job) throw new TextJobContractError('TextJob not found.', 404)
    const decision = decideTextJobCancel(job)
    if (
      decision.action === 'terminal' ||
      decision.action === 'already-requested'
    ) {
      return publicTextJob(job)
    }
    const won = await prisma.textJob.updateMany({
      where: { id, status: job.status, leaseToken: job.leaseToken },
      data:
        decision.action === 'cancel-now'
          ? { status: 'CANCELLED', cancelRequestedAt: now, finishedAt: now }
          : { cancelRequestedAt: now },
    })
    if (won.count === 1) {
      const updated = await prisma.textJob.findUnique({ where: { id } })
      if (updated) return publicTextJob(updated)
    }
  }
  throw new TextJobContractError('TextJob changed during cancellation.', 409)
}

/** Closes failed jobs the owner no longer needs. Each keeps its error, so the
 * reason it failed can still be read. */
export async function closeFailedTextJobs(ids: number[]) {
  const closed = await prisma.textJob.updateMany({
    where: { id: { in: ids }, status: 'FAILED' },
    data: { status: 'CANCELLED' },
  })
  return closed.count
}

/** Read-only snapshot of the work `filter` could claim right now, grouped by
 * provider/model for the shared GPU scheduler (t-017). Claims nothing. */
export async function summarizeClaimableTextJobs(
  filter: TextJobClaimFilter,
  paused: boolean,
) {
  const rows = await prisma.textJob.findMany({
    where: {
      ...textJobClaimableWhere(filter, new Date()),
      attempts: { lt: prisma.textJob.fields.maxAttempts },
    },
    orderBy: TEXT_JOB_CLAIM_ORDER,
    take: TEXT_JOB_SUMMARY_ROW_LIMIT + 1,
    select: {
      provider: true,
      model: true,
      priority: true,
      deadlineAt: true,
      createdAt: true,
    },
  })
  const truncated = rows.length > TEXT_JOB_SUMMARY_ROW_LIMIT
  return summarizeTextJobs(
    truncated ? rows.slice(0, TEXT_JOB_SUMMARY_ROW_LIMIT) : rows,
    paused,
    truncated,
  )
}
