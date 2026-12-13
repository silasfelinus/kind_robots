import prisma from './prisma'
import { resolveDailyDreamWorkerContext } from './dailyDreamWorkerContext'
import { planDailyDreamCreation } from './dailyDreamCreationPlan'
import { textJobDefaultsFromEnv } from './textJobContract'
import {
  parseDailyDreamCreationTextKey,
  localCreationParentDecision,
  planLocalCreationJobs,
  localCreationJobMatches,
} from './dailyDreamLocalCreationPlan'

/** Called at claim, heartbeat and completion by the canonical TextJob guard.
 * Reconstruct the exact prompt from current original-owner permissions. */
export async function checkDailyDreamCreationClaim(job: {
  idempotencyKey: string | null
  userId: number
  provider: string
  model: string
  request: string
}): Promise<'allow' | 'defer' | 'cancel'> {
  const identity = parseDailyDreamCreationTextKey(job.idempotencyKey ?? '')
  if (!identity || job.provider !== 'ollama') return 'cancel'
  const parent = await prisma.dailyDreamRequest.findUnique({
    where: { id: identity.requestId },
    include: { Outputs: { include: { Pitches: true } } },
  })
  const decision = localCreationParentDecision(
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
    const code = (error as { statusCode?: number } | null)?.statusCode
    if (code === 400 || code === 403 || code === 404) return 'cancel'
    throw error
  }
  try {
    const plan = planDailyDreamCreation({
      requestId: parent.id,
      input: resolved.input,
      context: resolved.context,
      outputs: parent.Outputs,
      isPublic: parent.isPublic,
      isMature: parent.isMature,
    })
    const expected = planLocalCreationJobs(
      plan,
      textJobDefaultsFromEnv(process.env),
    ).find(
      (item) =>
        item.outputId === identity.outputId &&
        item.idempotencyKey === identity.baseKey,
    )
    if (!expected || !localCreationJobMatches(expected, identity.retry, job))
      return 'cancel'
  } catch {
    return 'cancel'
  }
  const current = await prisma.dailyDreamRequest.findFirst({
    where: {
      id: parent.id,
      userId: job.userId,
      revision: parent.revision,
      provider: 'local',
      status: 'MATERIALIZING',
      leaseToken: parent.leaseToken,
      leaseExpiresAt: { gte: new Date() },
    },
    select: { id: true },
  })
  return current ? 'allow' : 'defer'
}
