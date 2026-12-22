import { createHash } from 'node:crypto'

const ATTEMPT =
  /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/
const STALE_AFTER_MS = 90 * 60 * 1000

export function serendipityRunTrackingEnabled() {
  return process.env.SERENDIPITY_WORKER_TRACKING_ENABLED === 'true'
}

export function parseSerendipityRun(body: unknown) {
  if (!body || typeof body !== 'object' || Array.isArray(body)) return null
  const { userId, attempt, action } = body as Record<string, unknown>
  if (
    Object.keys(body).length !== 3 ||
    typeof userId !== 'number' ||
    !Number.isSafeInteger(userId) ||
    userId <= 0 ||
    typeof attempt !== 'string' ||
    !ATTEMPT.test(attempt) ||
    (action !== 'start' && action !== 'done' && action !== 'failed')
  )
    return null
  return {
    userId,
    attemptDigest: createHash('sha256').update(attempt).digest('hex'),
    action,
  }
}

export function publicSerendipityRun(
  receipt:
    | {
        startedAt: Date
        stoppedAt: Date | null
        outcome: string | null
      }
    | null
    | undefined,
  now: Date,
) {
  if (!receipt) return null
  const { startedAt, stoppedAt, outcome } = receipt
  if (outcome === 'DONE' || outcome === 'FAILED')
    return { state: outcome, startedAt, stoppedAt }
  const state =
    now.getTime() - startedAt.getTime() >= STALE_AFTER_MS
      ? ('UNCONFIRMED' as const)
      : ('STARTED' as const)
  return { state, startedAt, stoppedAt: null }
}
