import { randomBytes } from 'node:crypto'
import { createError, type H3Event } from 'h3'
import prisma from './prisma'
import { requireMachineUser } from './authGuard'
import { dailyDreamRequestInclude } from './dailyDreamRequestState'
import { resolveDailyDreamWorkerContext } from './dailyDreamWorkerContext'
import {
  DAILY_DREAM_DAILY_CAPACITY,
  DAILY_DREAM_LEASE_MINUTES,
  DAILY_DREAM_MAX_ATTEMPTS,
  DAILY_DREAM_PROVIDERS,
  DAILY_DREAM_STAGES,
  DAILY_DREAM_STAGE_STATUS,
  DAILY_DREAM_UNAVAILABLE_RETRY_MINUTES,
  dailyDreamEtas,
  dailyDreamProviderState,
  dailyDreamRetryDelayMinutes,
  fairDailyDreamOrder,
  pacificDayKey,
  type DailyDreamProvider,
  type DailyDreamProviderState,
  type DailyDreamStage,
} from '~/utils/dailyDreamQueue'

/**
 * Workers are admin accounts (Conductor agents) or the render box's server
 * key (local engine). Scoped agent credentials cannot claim member requests.
 */
export async function requireDailyDreamWorker(event: H3Event) {
  const auth = await requireMachineUser(event)
  if (
    auth.kind === 'agent-credential' ||
    (!auth.isAdmin && !auth.isServerKey)
  ) {
    throw createError({
      statusCode: 403,
      message: 'Admin or render-box credentials required.',
    })
  }
  return auth
}

const minutes = (count: number) => count * 60_000

function leaseConflict(): never {
  throw createError({
    statusCode: 409,
    message: 'This lease is no longer held; the work was reassigned.',
  })
}

/** Local text shares the render box GPU: wait while a LoRA training holds it. */
async function localGpuBusy(): Promise<boolean> {
  const training = await prisma.loraTraining.findFirst({
    where: { status: 'TRAINING' },
    select: { id: true },
  })
  return Boolean(training)
}

export async function recordDailyDreamWorker(
  provider: DailyDreamProvider,
  workerId: string,
) {
  const now = new Date()
  await prisma.dailyDreamWorker.upsert({
    where: { provider_workerId: { provider, workerId } },
    create: { provider, workerId, lastSeenAt: now },
    update: { lastSeenAt: now },
  })
}

async function stageUsedToday(stage: DailyDreamStage, dayKey: string) {
  const rows = await prisma.dailyDreamClaim.findMany({
    where: { stage, dayKey, NOT: { outcome: 'unavailable' } },
    distinct: ['requestId'],
    select: { requestId: true },
  })
  return rows.length
}

/**
 * Exhausted in-flight leases fail; other expired leases return to their
 * stage's queue for an idempotent retry.
 */
async function recoverExpiredLeases(stage: DailyDreamStage, now: Date) {
  const { queued, claimed } = DAILY_DREAM_STAGE_STATUS[stage]
  await prisma.dailyDreamRequest.updateMany({
    where: {
      status: claimed,
      leaseExpiresAt: { lt: now },
      attempts: { gte: DAILY_DREAM_MAX_ATTEMPTS },
    },
    data: {
      status: 'FAILED',
      leaseToken: null,
      leaseOwner: null,
      leaseExpiresAt: null,
      lastError: 'The worker stopped reporting progress.',
    },
  })
  await prisma.dailyDreamRequest.updateMany({
    where: {
      status: claimed,
      leaseExpiresAt: { lt: now },
      attempts: { lt: DAILY_DREAM_MAX_ATTEMPTS },
    },
    data: {
      status: queued,
      leaseToken: null,
      leaseOwner: null,
      leaseExpiresAt: null,
      lastError: 'The worker stopped reporting progress; queued to retry.',
    },
  })
}

export type DailyDreamClaimInput = {
  provider: DailyDreamProvider
  stage: DailyDreamStage
  workerId: string
}

/**
 * Claim the next request for one provider and stage, in fair owner order and
 * within today's Pacific capacity. A compare-and-set on status, provider and
 * attempt count means two workers can never hold the same request.
 */
export async function claimDailyDreamWork(input: DailyDreamClaimInput) {
  const now = new Date()
  await recordDailyDreamWorker(input.provider, input.workerId)
  await recoverExpiredLeases(input.stage, now)

  if (input.provider === 'local') {
    if (await localGpuBusy()) {
      return { claim: null, reason: 'WAITING_FOR_GPU' as const }
    }
    const busy = await prisma.dailyDreamRequest.findFirst({
      where: {
        provider: 'local',
        status: {
          in: DAILY_DREAM_STAGES.map(
            (s) => DAILY_DREAM_STAGE_STATUS[s].claimed,
          ),
        },
        leaseExpiresAt: { gte: now },
      },
      select: { id: true },
    })
    if (busy) return { claim: null, reason: 'WAITING_FOR_GPU' as const }
  }

  const dayKey = pacificDayKey(now)
  const capacity = DAILY_DREAM_DAILY_CAPACITY[input.stage]
  if ((await stageUsedToday(input.stage, dayKey)) >= capacity) {
    return { claim: null, reason: 'DAILY_CAPACITY_REACHED' as const }
  }

  const { queued, claimed } = DAILY_DREAM_STAGE_STATUS[input.stage]
  const candidates = await prisma.dailyDreamRequest.findMany({
    where: {
      status: queued,
      provider: input.provider,
      OR: [{ nextAttemptAt: null }, { nextAttemptAt: { lte: now } }],
    },
    orderBy: { submittedAt: 'asc' },
    take: 500,
    select: {
      id: true,
      userId: true,
      queuePosition: true,
      submittedAt: true,
      status: true,
      attempts: true,
      revision: true,
      input: true,
      isPublic: true,
      isMature: true,
    },
  })
  for (const candidate of fairDailyDreamOrder(candidates).slice(0, 10)) {
    // No worker receives the frozen input until its owner's current access
    // has been checked. Persist the random choices with the winning CAS.
    let resolved: Awaited<ReturnType<typeof resolveDailyDreamWorkerContext>>
    try {
      resolved = await resolveDailyDreamWorkerContext(candidate)
    } catch (error) {
      const status = (error as { statusCode?: number } | null)?.statusCode
      if (status !== 400 && status !== 403) throw error
      await prisma.dailyDreamRequest.updateMany({
        where: {
          id: candidate.id,
          status: queued,
          revision: candidate.revision,
        },
        data: {
          status: 'FAILED',
          lastError:
            'Request owner or a selected resource is no longer eligible.',
          revision: { increment: 1 },
        },
      })
      continue
    }
    const leaseToken = randomBytes(24).toString('hex')
    const leaseExpiresAt = new Date(
      Date.now() + minutes(DAILY_DREAM_LEASE_MINUTES),
    )
    const won = await prisma.$transaction(async (tx) => {
      const result = await tx.dailyDreamRequest.updateMany({
        where: {
          id: candidate.id,
          status: queued,
          provider: input.provider,
          attempts: candidate.attempts,
          revision: candidate.revision,
        },
        data: {
          status: claimed,
          input: resolved.storedInput,
          leaseToken,
          leaseOwner: input.workerId,
          leaseExpiresAt,
          attempts: { increment: 1 },
          providerState: 'READY',
          revision: { increment: 1 },
        },
      })
      if (!result.count) return false
      await tx.dailyDreamClaim.create({
        data: {
          requestId: candidate.id,
          stage: input.stage,
          dayKey,
          provider: input.provider,
          workerId: input.workerId,
          leaseToken,
        },
      })
      return true
    })
    if (!won) continue
    const request = await prisma.dailyDreamRequest.findUniqueOrThrow({
      where: { id: candidate.id },
      include: dailyDreamRequestInclude,
    })
    return {
      claim: {
        request: { ...request, input: resolved.input },
        context: resolved.context,
        leaseToken,
        leaseExpiresAt,
        stage: input.stage,
        dayKey,
      },
      reason: null,
    }
  }
  return { claim: null, reason: 'NOTHING_QUEUED' as const }
}

/** Extend a live lease. A worker that lost its lease must stop. */
export async function heartbeatDailyDreamLease(id: number, leaseToken: string) {
  const now = new Date()
  const leaseExpiresAt = new Date(
    now.getTime() + minutes(DAILY_DREAM_LEASE_MINUTES),
  )
  const result = await prisma.dailyDreamRequest.updateMany({
    where: { id, leaseToken, leaseExpiresAt: { gte: now } },
    data: { leaseExpiresAt },
  })
  if (!result.count) leaseConflict()
  return { leaseExpiresAt }
}

/**
 * Verify, inside a stage-completion transaction, that the caller still holds
 * the lease. Later stages (pitch writing, materialization) call this before
 * they write, so a reassigned worker's late result is discarded.
 */
export async function assertDailyDreamLease(
  tx: Pick<typeof prisma, 'dailyDreamRequest'>,
  id: number,
  leaseToken: string,
  stage: DailyDreamStage,
) {
  const row = await tx.dailyDreamRequest.findFirst({
    where: {
      id,
      leaseToken,
      status: DAILY_DREAM_STAGE_STATUS[stage].claimed,
      leaseExpiresAt: { gte: new Date() },
    },
    select: { id: true, attempts: true, provider: true },
  })
  return row ?? leaseConflict()
}

export const DAILY_DREAM_RELEASE_OUTCOMES = [
  'retry',
  'unavailable',
  'fail',
] as const
export type DailyDreamReleaseOutcome =
  (typeof DAILY_DREAM_RELEASE_OUTCOMES)[number]

/**
 * Give a lease back without completing the stage. retry: backoff, then FAILED
 * once attempts are exhausted. unavailable: the provider could not run; the
 * attempt is not counted and the owner sees PROVIDER_UNAVAILABLE. fail: a
 * permanent failure the owner may explicitly retry.
 */
export async function releaseDailyDreamLease(input: {
  id: number
  leaseToken: string
  outcome: DailyDreamReleaseOutcome
  error: string | null
}) {
  const now = new Date()
  const error = input.error?.slice(0, 500) || null
  await prisma.$transaction(async (tx) => {
    const row = await tx.dailyDreamRequest.findFirst({
      where: { id: input.id, leaseToken: input.leaseToken },
      select: { status: true, attempts: true },
    })
    if (!row) leaseConflict()
    const stage = DAILY_DREAM_STAGES.find(
      (s) => DAILY_DREAM_STAGE_STATUS[s].claimed === row.status,
    )
    if (!stage) leaseConflict()
    const delay =
      input.outcome === 'retry'
        ? dailyDreamRetryDelayMinutes(row.attempts)
        : null
    const next =
      input.outcome === 'unavailable'
        ? {
            status: DAILY_DREAM_STAGE_STATUS[stage].queued,
            attempts: { decrement: 1 },
            providerState: 'PROVIDER_UNAVAILABLE',
            nextAttemptAt: new Date(
              now.getTime() + minutes(DAILY_DREAM_UNAVAILABLE_RETRY_MINUTES),
            ),
          }
        : delay !== null
          ? {
              status: DAILY_DREAM_STAGE_STATUS[stage].queued,
              nextAttemptAt: new Date(now.getTime() + minutes(delay)),
            }
          : { status: 'FAILED' }
    const result = await tx.dailyDreamRequest.updateMany({
      where: { id: input.id, leaseToken: input.leaseToken, status: row.status },
      data: {
        ...next,
        leaseToken: null,
        leaseOwner: null,
        leaseExpiresAt: null,
        lastError: error,
        revision: { increment: 1 },
      },
    })
    if (!result.count) leaseConflict()
    await tx.dailyDreamClaim.updateMany({
      where: { leaseToken: input.leaseToken },
      data: { outcome: input.outcome, error, finishedAt: now },
    })
  })
  return prisma.dailyDreamRequest.findUniqueOrThrow({
    where: { id: input.id },
    include: dailyDreamRequestInclude,
  })
}

export type DailyDreamSchedule = {
  stage: DailyDreamStage
  etaDay: string | null
  position: number
  providerState: DailyDreamProviderState
}

/**
 * Owner-facing schedule for the given requests: fair-order position and
 * estimated Pacific start day for each queued request, plus the state of the
 * provider it is routed to. Other owners' requests contribute only their
 * place in line; nothing about them is returned.
 */
export async function dailyDreamScheduleFor(
  requestIds: readonly number[],
): Promise<Map<number, DailyDreamSchedule>> {
  const schedule = new Map<number, DailyDreamSchedule>()
  if (!requestIds.length) return schedule
  const now = new Date()
  const todayKey = pacificDayKey(now)
  const wanted = new Set(requestIds)
  const workers = await prisma.dailyDreamWorker.groupBy({
    by: ['provider'],
    _max: { lastSeenAt: true },
  })
  const lastSeen = new Map(
    workers.map((row) => [row.provider, row._max.lastSeenAt ?? null]),
  )
  const gpuBusy = await localGpuBusy()
  const providerStates = new Map(
    DAILY_DREAM_PROVIDERS.map((provider) => [
      provider,
      dailyDreamProviderState({
        provider,
        lastWorkerSeenAt: lastSeen.get(provider) ?? null,
        now,
        gpuBusy,
      }),
    ]),
  )
  for (const stage of DAILY_DREAM_STAGES) {
    const queued = await prisma.dailyDreamRequest.findMany({
      where: { status: DAILY_DREAM_STAGE_STATUS[stage].queued },
      orderBy: { submittedAt: 'asc' },
      take: 2000,
      select: {
        id: true,
        userId: true,
        queuePosition: true,
        submittedAt: true,
        provider: true,
      },
    })
    if (!queued.some((row) => wanted.has(row.id))) continue
    const ordered = fairDailyDreamOrder(queued)
    const etas = dailyDreamEtas(ordered, {
      todayKey,
      capacity: DAILY_DREAM_DAILY_CAPACITY[stage],
      usedToday: await stageUsedToday(stage, todayKey),
    })
    ordered.forEach((row, index) => {
      if (!wanted.has(row.id)) return
      const providerState =
        providerStates.get(row.provider as DailyDreamProvider) ??
        'PROVIDER_UNAVAILABLE'
      schedule.set(row.id, {
        stage,
        position: index + 1,
        providerState,
        etaDay:
          providerState === 'PROVIDER_UNAVAILABLE'
            ? null
            : (etas.get(row.id) ?? null),
      })
    })
  }
  return schedule
}

/** Read-only capacity and provider overview for the pre-submit estimate.
 * No other owners' identities, request contents or queue rows are returned. */
export async function dailyDreamQueueOverview() {
  const now = new Date()
  const todayKey = pacificDayKey(now)
  const workers = await prisma.dailyDreamWorker.groupBy({
    by: ['provider'],
    _max: { lastSeenAt: true },
  })
  const lastSeen = new Map(
    workers.map((row) => [row.provider, row._max.lastSeenAt ?? null]),
  )
  const gpuBusy = await localGpuBusy()
  const stageInfo = async (stage: DailyDreamStage) => ({
    capacity: DAILY_DREAM_DAILY_CAPACITY[stage],
    usedToday: await stageUsedToday(stage, todayKey),
    queued: await prisma.dailyDreamRequest.count({
      where: { status: DAILY_DREAM_STAGE_STATUS[stage].queued },
    }),
  })
  const [pitch, create] = await Promise.all([
    stageInfo('pitch'),
    stageInfo('create'),
  ])
  return {
    todayKey,
    stages: { pitch, create },
    providers: {
      agent: dailyDreamProviderState({
        provider: 'agent',
        now,
        gpuBusy,
        lastWorkerSeenAt: lastSeen.get('agent') ?? null,
      }),
      local: dailyDreamProviderState({
        provider: 'local',
        now,
        gpuBusy,
        lastWorkerSeenAt: lastSeen.get('local') ?? null,
      }),
    },
  }
}
