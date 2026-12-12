import { createError } from 'h3'
import prisma from './prisma'
import {
  assertDailyDreamLease,
  heartbeatDailyDreamLease,
} from './dailyDreamQueue'
import { resolveDailyDreamWorkerContext } from './dailyDreamWorkerContext'
import { planDailyDreamPitchExecution } from './dailyDreamPitchExecution'
import { completeDailyDreamPitchStage } from './dailyDreamPitchStage'
import { agentPitchPlansMatch } from '~/utils/dailyDreamAgentPlan'

function conflict(): never {
  throw createError({
    statusCode: 409,
    message: 'Pitch lease or context changed; discard the result.',
  })
}

/** Only a trusted admin worker may receive this data-only plan. The route
 * performs no inference and cannot authorize external model disclosure. */
export async function readDailyDreamAgentPlan(id: number, leaseToken: string) {
  const lease = await assertDailyDreamLease(prisma, id, leaseToken, 'pitch')
  if (lease.provider !== 'agent') conflict()
  const request = await prisma.dailyDreamRequest.findFirst({
    where: {
      id,
      leaseToken,
      provider: 'agent',
      status: 'PITCHING',
      leaseExpiresAt: { gte: new Date() },
    },
    include: {
      Outputs: {
        orderBy: { id: 'asc' },
        include: {
          Pitches: {
            orderBy: [{ round: 'desc' }, { ordinal: 'asc' }],
            take: 5,
          },
        },
      },
    },
  })
  if (!request) conflict()
  const resolved = await resolveDailyDreamWorkerContext(request)
  const plans = planDailyDreamPitchExecution({
    requestId: id,
    input: resolved.input,
    isMature: request.isMature,
    outputs: request.Outputs,
    context: resolved.context,
  })
  const current = await prisma.dailyDreamRequest.findFirst({
    where: {
      id,
      revision: request.revision,
      leaseToken,
      provider: 'agent',
      status: 'PITCHING',
      leaseExpiresAt: { gte: new Date() },
    },
    select: { id: true },
  })
  if (!current) conflict()
  const heartbeat = await heartbeatDailyDreamLease(id, leaseToken)
  return {
    requestId: id,
    revision: request.revision,
    leaseExpiresAt: heartbeat.leaseExpiresAt,
    allowExternalModel: false as const,
    plans,
  }
}

export async function completeTrustedAgentPitch(
  id: number,
  leaseToken: string,
  planKeys: string[],
  result: unknown,
  provider: 'agent',
) {
  // Replays return only the existing receipt, never old prompts or pitches.
  const receipt = await prisma.dailyDreamClaim.findUnique({
    where: { leaseToken },
    select: { requestId: true, stage: true, provider: true, outcome: true },
  })
  if (
    receipt?.requestId === id &&
    receipt.stage === 'pitch' &&
    receipt.provider === provider &&
    receipt.outcome === 'completed'
  )
    return { requestId: id, completed: true, replayed: true }

  const fresh = await readDailyDreamAgentPlan(id, leaseToken)
  if (!agentPitchPlansMatch(planKeys, fresh.plans)) conflict()
  return completeDailyDreamPitchStage(
    id,
    leaseToken,
    result,
    provider,
    fresh.revision,
  )
}
