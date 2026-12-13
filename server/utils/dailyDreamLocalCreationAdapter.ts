import { createError } from 'h3'
import prisma from './prisma'
import { assertDailyDreamLease } from './dailyDreamQueue'
import {
  readDailyDreamCreationPlan,
  materializeDailyDreamBundle,
} from './dailyDreamCreationWriter'
import { enqueueDailyDreamCreationArt } from './dailyDreamCreationArt'
import { enqueueTextJob } from './textJobQueue'
import { publicTextJob, textJobDefaultsFromEnv } from './textJobContract'
import {
  planLocalCreationJobs,
  localCreationTextInput,
  localCreationJobMatches,
  parseLocalCreationText,
  collectLocalCreationJobs,
} from './dailyDreamLocalCreationPlan'

/** Existing shared scheduler owns the GPU. This pass only enqueues or
 * reconciles private, per-output local TextJobs under the member's ID. */
export async function advanceDailyDreamLocalCreation(
  id: number,
  leaseToken: string,
  options: { sharedSchedulerReady: boolean },
) {
  if (!options.sharedSchedulerReady)
    throw createError({
      statusCode: 503,
      message: 'Shared text scheduler unavailable.',
    })
  const receipt = await prisma.dailyDreamClaim.findUnique({
    where: { leaseToken },
    select: {
      requestId: true,
      stage: true,
      provider: true,
      outcome: true,
      claimedAt: true,
    },
  })
  if (
    receipt?.requestId === id &&
    receipt.stage === 'create' &&
    receipt.provider === 'local' &&
    receipt.outcome === 'completed'
  )
    return { status: 'already-complete' as const }
  const { plan, request } = await readDailyDreamCreationPlan(
    id,
    leaseToken,
    'local',
  )
  const plans = planLocalCreationJobs(plan, textJobDefaultsFromEnv(process.env))
  const jobs = []
  for (const jobPlan of plans) {
    let selected: ReturnType<typeof publicTextJob> | null = null
    for (let retry = 0; retry <= 4; retry++) {
      const input = localCreationTextInput(jobPlan, retry)
      const existing = await prisma.textJob.findFirst({
        where: { userId: request.userId, idempotencyKey: input.idempotencyKey },
      })
      if (existing) {
        if (!localCreationJobMatches(jobPlan, retry, existing))
          throw createError({
            statusCode: 409,
            message: 'Creation TextJob receipt changed.',
          })
        selected = publicTextJob(existing)
        let failed = ['FAILED', 'CANCELLED'].includes(selected.status)
        if (selected.status === 'DONE') {
          try {
            parseLocalCreationText(plan, jobPlan, selected.result)
          } catch {
            failed = true
          }
        }
        if (
          !failed ||
          !receipt ||
          !existing.finishedAt ||
          existing.finishedAt >= receipt.claimedAt
        )
          break
        continue
      }
      await assertDailyDreamLease(prisma, id, leaseToken, 'create')
      const { job } = await enqueueTextJob(request.userId, input)
      selected = job
      break
    }
    if (!selected) return { status: 'failed' as const }
    jobs.push({
      plan: jobPlan,
      status: selected.status,
      result: selected.result,
    })
  }
  const pass = collectLocalCreationJobs(plan, jobs)
  if (pass.status === 'complete') {
    await materializeDailyDreamBundle(
      id,
      leaseToken,
      plan.planKey,
      pass.result,
      enqueueDailyDreamCreationArt,
      'local',
    )
    return { status: 'complete' as const }
  }
  return pass
}
