import { createError, defineEventHandler, readBody, setHeader } from 'h3'
import prisma from '~/server/utils/prisma'
import { errorHandler } from '~/server/utils/error'
import {
  claimDailyDreamWork,
  heartbeatDailyDreamLease,
  recordDailyDreamWorker,
  releaseDailyDreamLease,
  requireDailyDreamWorker,
} from '~/server/utils/dailyDreamQueue'
import { advanceDailyDreamLocalPitch } from '~/server/utils/dailyDreamTextJobAdapter'
import { advanceDailyDreamLocalCreation } from '~/server/utils/dailyDreamLocalCreationAdapter'
import {
  dreamLocalModelAvailable,
  parseDreamLocalTick,
} from '~/server/utils/dreamLocalScheduler'
import { textJobDefaultsFromEnv } from '~/server/utils/textJobContract'

/** One metadata-only pass at the existing scheduler's poll boundary.
 * TextJobs remain the sole inference queue; no prompt or lease is returned. */
export default defineEventHandler(async (event) => {
  setHeader(event, 'Cache-Control', 'private, no-store')
  try {
    const auth = await requireDailyDreamWorker(event)
    if (!auth.isServerKey)
      throw createError({
        statusCode: 403,
        message: 'Render-box credentials required.',
      })
    if (process.env.DAILY_DREAM_LOCAL_PITCH_ENABLED !== 'true')
      throw createError({
        statusCode: 503,
        message: 'Shared text scheduler unavailable.',
      })
    const { workerId, models } = parseDreamLocalTick(await readBody(event))
    if (!dreamLocalModelAvailable(models, textJobDefaultsFromEnv(process.env)))
      throw createError({
        statusCode: 503,
        message: 'Configured local pitch model unavailable.',
      })

    let identity = await prisma.dailyDreamRequest.findFirst({
      where: {
        provider: 'local',
        status: { in: ['PITCHING', 'MATERIALIZING'] },
        leaseOwner: workerId,
        leaseToken: { not: null },
        leaseExpiresAt: { gte: new Date() },
      },
      select: { id: true, leaseToken: true, status: true },
      orderBy: { id: 'asc' },
    })
    if (!identity) {
      // Finish selected bundles first, then pitch new ones. Both stages use
      // the existing fair per-member queue and stage-specific daily caps.
      const creation = await claimDailyDreamWork({
        provider: 'local',
        stage: 'create',
        workerId,
      })
      const claim =
        creation.claim ??
        (
          await claimDailyDreamWork({
            provider: 'local',
            stage: 'pitch',
            workerId,
          })
        ).claim
      if (claim)
        identity = {
          id: claim.request.id,
          leaseToken: claim.leaseToken,
          status: claim.stage === 'create' ? 'MATERIALIZING' : 'PITCHING',
        }
    } else {
      await recordDailyDreamWorker('local', workerId)
    }
    if (!identity?.leaseToken)
      return { success: true, data: { status: 'idle' }, statusCode: 200 }

    const { id, leaseToken } = identity
    let status: string
    try {
      await heartbeatDailyDreamLease(id, leaseToken)
      const pass =
        identity.status === 'MATERIALIZING'
          ? await advanceDailyDreamLocalCreation(id, leaseToken, {
              sharedSchedulerReady: true,
            })
          : await advanceDailyDreamLocalPitch(id, leaseToken, {
              sharedSchedulerReady: true,
            })
      status = pass.status === 'already-complete' ? 'complete' : pass.status
      if (status === 'failed')
        await releaseDailyDreamLease({
          id,
          leaseToken,
          outcome: 'retry',
          error: 'Local text generation failed validation.',
        })
    } catch (error) {
      const code = (error as { statusCode?: number } | null)?.statusCode
      if (code === 409) {
        status = 'reassigned'
      } else if (code === 400 || code === 403 || code === 404) {
        await releaseDailyDreamLease({
          id,
          leaseToken,
          outcome: 'fail',
          error: 'Request or selected resource is no longer eligible.',
        })
        status = 'failed'
      } else {
        // Transient infrastructure errors leave the lease recoverable.
        throw error
      }
    }
    return { success: true, data: { status }, statusCode: 200 }
  } catch (error: unknown) {
    const handled = errorHandler(error)
    event.node.res.statusCode = handled.statusCode || 500
    return { ...handled, data: null }
  }
})
