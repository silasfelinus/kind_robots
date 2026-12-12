import { createError } from 'h3'
import prisma from './prisma'
import { assertDailyDreamLease } from './dailyDreamQueue'
import { completeDailyDreamPitchStage } from './dailyDreamPitchStage'
import { resolveDailyDreamWorkerContext } from './dailyDreamWorkerContext'
import { enqueueTextJob } from './textJobQueue'
import { publicTextJob, textJobDefaultsFromEnv } from './textJobContract'
import {
  collectDailyDreamPitchJobs,
  dailyDreamPitchTextJob,
  parseDailyDreamPitchText,
  planDailyDreamPitchExecution,
  type PitchPass,
} from './dailyDreamPitchExecution'

/**
 * Local pitch adapter for the shared relay scheduler. This function is not
 * a timer or consumer; the scheduler must first own its Dream lease and
 * use the canonical shared GPU arbitration for actual TextJob execution.
 *
 * One pass enqueues missing jobs under the member's ID, or reconciles their
 * durable results; no provider call or GPU ownership here. The same plan
 * returns the same jobs across heartbeats, crash retries and lost responses.
 */
export async function advanceDailyDreamLocalPitch(
  id: number,
  leaseToken: string,
  options: { sharedSchedulerReady: boolean },
): Promise<PitchPass | { status: 'already-complete' }> {
  // Do not infer live readiness from existence of the TextJob table/API.
  if (options.sharedSchedulerReady !== true) {
    throw createError({
      statusCode: 503,
      message: 'Shared text scheduler unavailable.',
    })
  }
  // A lost HTTP response after commit must not require a new pitch round.
  const receipt = await prisma.dailyDreamClaim.findUnique({
    where: { leaseToken },
    select: { requestId: true, stage: true, provider: true, outcome: true },
  })
  if (
    receipt?.requestId === id &&
    receipt.stage === 'pitch' &&
    receipt.provider === 'local' &&
    receipt.outcome === 'completed'
  ) {
    return { status: 'already-complete' }
  }
  const lease = await assertDailyDreamLease(prisma, id, leaseToken, 'pitch')
  if (lease.provider !== 'local') {
    throw createError({
      statusCode: 409,
      message: 'Request is not routed to local text.',
    })
  }
  const request = await prisma.dailyDreamRequest.findUniqueOrThrow({
    where: { id },
    include: {
      Outputs: {
        include: {
          Pitches: {
            orderBy: [{ round: 'desc' }, { ordinal: 'asc' }],
            take: 5,
          },
        },
      },
    },
  })
  const resolved = await resolveDailyDreamWorkerContext(request)
  const plans = planDailyDreamPitchExecution({
    requestId: id,
    input: resolved.input,
    isMature: request.isMature,
    outputs: request.Outputs,
    context: resolved.context,
  })
  const defaults = textJobDefaultsFromEnv(process.env)
  // If the owner explicitly retries, terminal jobs may be replaced using a
  // bounded retry slot. Never replace a pending/claimed or successful job.
  const jobs = []
  for (const plan of plans) {
    let selected: ReturnType<typeof publicTextJob> | null = null
    for (let retry = 0; retry <= 4; retry++) {
      const input = dailyDreamPitchTextJob(plan, defaults, retry)
      const existing = await prisma.textJob.findFirst({
        where: { userId: request.userId, idempotencyKey: input.idempotencyKey },
      })
      if (existing) {
        selected = publicTextJob(existing)
        let terminalFailure =
          selected.status === 'FAILED' || selected.status === 'CANCELLED'
        if (selected.status === 'DONE') {
          try {
            const result = selected.result
            parseDailyDreamPitchText(
              plan,
              result && typeof result === 'object' && 'text' in result
                ? result.text
                : null,
            )
          } catch {
            terminalFailure = true
          }
        }
        if (!terminalFailure) break
        // Only a new Dream lease may retry a terminal TextJob. This avoids
        // consuming every retry slot in one polling pass.
        const claim = await prisma.dailyDreamClaim.findUnique({
          where: { leaseToken },
          select: { claimedAt: true },
        })
        if (
          !claim ||
          !existing.finishedAt ||
          existing.finishedAt >= claim.claimedAt
        )
          break
        continue
      }
      await assertDailyDreamLease(prisma, id, leaseToken, 'pitch')
      const { job } = await enqueueTextJob(request.userId, input)
      selected = job
      break
    }
    if (!selected) return { status: 'failed' }
    jobs.push(selected)
  }
  const pass = collectDailyDreamPitchJobs(plans, jobs)
  if (pass.status === 'complete') {
    await assertDailyDreamLease(prisma, id, leaseToken, 'pitch')
    // Recheck the owner/context immediately before accepting the text.
    const fresh = await resolveDailyDreamWorkerContext(request)
    const current = planDailyDreamPitchExecution({
      requestId: id,
      input: fresh.input,
      isMature: request.isMature,
      outputs: request.Outputs,
      context: fresh.context,
    })
    if (
      current.some(
        (plan, index) => plan.idempotencyKey !== plans[index]?.idempotencyKey,
      )
    ) {
      throw createError({
        statusCode: 409,
        message: 'Pitch context changed; retry.',
      })
    }
    await completeDailyDreamPitchStage(id, leaseToken, pass.result, 'local')
  }
  return pass
}
