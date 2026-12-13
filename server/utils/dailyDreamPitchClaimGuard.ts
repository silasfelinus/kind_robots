import prisma from './prisma'
import { isDailyDreamCreationTextKey } from './dailyDreamLocalCreationPlan'
import { checkDailyDreamCreationClaim } from './dailyDreamCreationClaimGuard'
import {
  dailyDreamPitchJobMatches,
  dailyDreamPitchParentDecision,
  isDailyDreamPitchJobKey,
  parseDailyDreamPitchJobKey,
  planDailyDreamPitchExecution,
  type DailyDreamPitchClaimDecision,
} from './dailyDreamPitchExecution'
import { resolveDailyDreamWorkerContext } from './dailyDreamWorkerContext'
import { isTextJobProvider } from './textJobContract'

/** Verify owner, round, live parent lease, current resource access and the
 * actual stored request before returning member text to a local relay.
 * General TextJobs do not enter this path. A queued parent can regain its
 * lease, so defer rather than permanently cancel for temporary lease loss. */
export async function checkDailyDreamPitchClaim(job: {
  idempotencyKey: string | null
  userId: number
  provider: string
  model: string
  request: string
}): Promise<DailyDreamPitchClaimDecision> {
  if (isDailyDreamCreationTextKey(job.idempotencyKey))
    return checkDailyDreamCreationClaim(job)
  if (!isDailyDreamPitchJobKey(job.idempotencyKey)) return 'allow'
  const identity = parseDailyDreamPitchJobKey(job.idempotencyKey!)
  if (!identity || !isTextJobProvider(job.provider)) return 'cancel'
  const parent = await prisma.dailyDreamRequest.findUnique({
    where: { id: identity.requestId },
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
  const decision = dailyDreamPitchParentDecision(
    identity,
    job.userId,
    parent,
    new Date(),
  )
  if (decision !== 'allow' || !parent) return decision
  let resolved: Awaited<ReturnType<typeof resolveDailyDreamWorkerContext>>
  try {
    resolved = await resolveDailyDreamWorkerContext(parent)
  } catch (error) {
    // Catalog/owner revocation is permanent for this frozen prompt. Do not
    // turn infrastructure errors into terminal cancellation.
    const code = (error as { statusCode?: number } | null)?.statusCode
    if (code === 400 || code === 403 || code === 404) return 'cancel'
    throw error
  }
  let plans: ReturnType<typeof planDailyDreamPitchExecution>
  try {
    plans = planDailyDreamPitchExecution({
      requestId: parent.id,
      input: resolved.input,
      isMature: parent.isMature,
      outputs: parent.Outputs,
      context: resolved.context,
    })
  } catch {
    return 'cancel'
  }
  const plan = plans.find((item) => item.idempotencyKey === identity.baseKey)
  if (
    !plan ||
    !dailyDreamPitchJobMatches(identity, plan, {
      provider: job.provider,
      model: job.model,
      request: job.request,
    })
  ) {
    return 'cancel'
  }
  // The parent may have changed while resolving a catalog. Recheck the
  // exact revision and live lease just before entering the common claim CAS.
  const current = await prisma.dailyDreamRequest.findFirst({
    where: {
      id: parent.id,
      userId: job.userId,
      revision: parent.revision,
      provider: 'local',
      status: 'PITCHING',
      leaseToken: parent.leaseToken,
      leaseExpiresAt: { gte: new Date() },
    },
    select: { id: true },
  })
  return current ? 'allow' : 'defer'
}
