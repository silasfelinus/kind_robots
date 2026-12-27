// POST /api/text-jobs/worker — trusted local worker lease protocol for
// TextJobs (text-generation/t-016). Operations: claim, heartbeat, complete,
// fail, plus the read-only `summary` the shared GPU scheduler (t-017) uses to
// decide when text may take the GPU. Admin or server-key credentials only. No
// worker is enabled by this route: a worker must explicitly opt in with its
// local capabilities. While the text lane is paused (QueueControl id 2),
// `claim` hands out nothing and `summary` reports `paused: true`. Every
// claim or summary poll runs the reaper, so a job past its deadline is FAILED
// even while the lane is paused (t-021), not left PENDING until a claim.
// A poll also releases a lease its own worker left quiet (relay restart).
import {
  createError,
  defineEventHandler,
  readBody,
  setResponseHeader,
} from 'h3'
import { chatArtDelayConversationHint } from '../../utils/chatArtDelay'
import { callConversationHint } from '../../utils/chatFriendCallService'
import { errorHandler } from '../../utils/error'
import { requireMachineUser } from '../../utils/authGuard'
import {
  isTextJobLeaseToken,
  parseTextJobClaim,
} from '../../utils/textJobContract'
import {
  claimTextJob,
  completeTextJob,
  failTextJob,
  heartbeatTextJob,
  reapTextJobs,
  releaseAbandonedTextJobs,
  summarizeClaimableTextJobs,
} from '../../utils/textJobQueue'
import { getTextLaneControl } from '../../utils/queueControl'
import { parseTextWorkerGpuReport } from '../../utils/textJobConsole'
import { recordTextWorkerPoll } from '../../utils/textWorkerRegistry'
import { maybeMaterializeTextSchedules } from '../../utils/textScheduleRunner'

export default defineEventHandler(async (event) => {
  try {
    const auth = await requireMachineUser(event)
    if (!auth.isAdmin && !auth.isServerKey) {
      throw createError({
        statusCode: 403,
        message: 'Trusted text worker access required.',
      })
    }
    setResponseHeader(event, 'Cache-Control', 'private, no-store')
    const body = await readBody<Record<string, unknown>>(event)
    if (!body || typeof body !== 'object' || Array.isArray(body)) {
      throw createError({ statusCode: 400, message: 'Invalid request.' })
    }
    if (body.operation === 'telemetry') {
      const filter = parseTextJobClaim(body)
      recordTextWorkerPoll({
        workerId: filter.workerId,
        providers: filter.providers,
        models: filter.models ?? [],
        gpu: parseTextWorkerGpuReport(body.gpu),
        heartbeatOnly: true,
      })
      return { success: true, data: { recorded: true }, statusCode: 200 }
    }
    if (body.operation === 'claim' || body.operation === 'summary') {
      const filter = parseTextJobClaim(body)
      // Before the reaper runs, so a reply cut off by a restart is retried now.
      await releaseAbandonedTextJobs(filter.workerId)
      // Scheduled duties (t-019) become TextJobs when a worker could run them.
      await maybeMaterializeTextSchedules()
      const lane = await getTextLaneControl()
      // claimTextJob reaps first; summary and paused polls reap here.
      if (body.operation === 'summary' || lane.paused) {
        await reapTextJobs()
      }
      if (body.operation === 'summary') {
        // Live GPU status for the admin console (t-018); telemetry only.
        recordTextWorkerPoll({
          workerId: filter.workerId,
          providers: filter.providers,
          models: filter.models ?? [],
          gpu: parseTextWorkerGpuReport(body.gpu),
        })
        const summary = {
          ...(await summarizeClaimableTextJobs(filter, lane.paused)),
          minPriorityClaims: true,
        }
        const conversation =
          (await callConversationHint()) ??
          (await chatArtDelayConversationHint(summary.groups))
        return {
          success: true,
          data: conversation ? { ...summary, conversation } : summary,
          statusCode: 200,
        }
      }
      return {
        success: true,
        data: {
          job: lane.paused ? null : await claimTextJob(filter),
          paused: lane.paused,
        },
        statusCode: 200,
      }
    }
    const id = body.id
    const token = body.leaseToken
    if (
      typeof id !== 'number' ||
      !Number.isSafeInteger(id) ||
      id <= 0 ||
      !isTextJobLeaseToken(token)
    ) {
      throw createError({
        statusCode: 400,
        message: 'Valid TextJob id and lease token required.',
      })
    }
    let data: unknown
    if (body.operation === 'heartbeat') {
      data = await heartbeatTextJob(id, token, body.preview)
    } else if (body.operation === 'complete') {
      data = await completeTextJob(id, token, body)
    } else if (body.operation === 'fail') {
      data = await failTextJob(id, token, body)
    } else {
      throw createError({
        statusCode: 400,
        message: 'Unknown TextJob worker operation.',
      })
    }
    return { success: true, data, statusCode: 200 }
  } catch (error) {
    const handled = errorHandler(error)
    const statusCode = handled.statusCode || 500
    event.node.res.statusCode = statusCode
    return {
      success: false,
      message: handled.message || 'TextJob worker operation failed.',
      statusCode,
    }
  }
})
