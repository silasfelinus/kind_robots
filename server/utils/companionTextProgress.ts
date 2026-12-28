import { CHAT_FRIEND_JOB_PREFIX } from '@/utils/chatFriend'
import { withoutReasoning } from '@/utils/replyReasoning'
import { SERENDIPITY_CHAT_PREFIX } from '@/utils/serendipityChatPreset'

const MAX_PROGRESS_CHARS = 8_192

type ProgressJob = {
  provider: string
  idempotencyKey: string | null
  status: string
  result: string | null
  leaseExpiresAt: Date | null
  deadlineAt: Date | null
  cancelRequestedAt: Date | null
}

export function streamsCompanionText(
  job: Pick<ProgressJob, 'provider' | 'idempotencyKey'>,
) {
  return (
    job.provider === 'ollama' &&
    !!job.idempotencyKey &&
    (job.idempotencyKey.startsWith(SERENDIPITY_CHAT_PREFIX) ||
      /^chat-friend:\d+:\d+:\d+$/.test(job.idempotencyKey))
  )
}

/** A sealed job's words are never kept while it is still writing them. */
export function companionProgressResult(
  job: ProgressJob,
  value: unknown,
  sealed = false,
) {
  if (sealed || !streamsCompanionText(job)) return null
  if (typeof value !== 'string' || value.length > MAX_PROGRESS_CHARS)
    return null
  const clean = withoutReasoning(value).replace(
    /<\/?(?:t(?:h(?:i(?:n(?:k)?)?)?)?)?$/i,
    '',
  )
  return JSON.stringify({ companionText: clean })
}

export function readCompanionProgress(job: ProgressJob, now = new Date()) {
  if (
    !streamsCompanionText(job) ||
    job.status !== 'CLAIMED' ||
    job.cancelRequestedAt ||
    !job.leaseExpiresAt ||
    job.leaseExpiresAt <= now ||
    (job.deadlineAt && job.deadlineAt <= now) ||
    !job.result
  )
    return null
  try {
    const text = JSON.parse(job.result)?.companionText
    return typeof text === 'string' && text.length <= MAX_PROGRESS_CHARS
      ? text
      : null
  } catch {
    return null
  }
}

export function belongsToCompanionThread(
  job: Pick<ProgressJob, 'idempotencyKey'> & { userId: number },
  threadId: number,
  userId: number,
) {
  return (
    job.userId === userId &&
    !!job.idempotencyKey?.startsWith(CHAT_FRIEND_JOB_PREFIX + threadId + ':')
  )
}
