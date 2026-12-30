import { createHash } from 'node:crypto'

/** Existing idempotency key for imported voice notes. Do not change its format. */
export function notebookVoiceReceipt(userId: number, threadId: number) {
  const hex = createHash('sha256')
    .update('notebook-voice:' + userId + ':' + threadId)
    .digest('hex')
  return [
    hex.slice(0, 8),
    hex.slice(8, 12),
    hex.slice(12, 16),
    hex.slice(16, 20),
    hex.slice(20, 32),
  ].join('-')
}

export function matchingVoiceSources(
  userId: number,
  requestIds: readonly string[],
  candidateThreadIds: readonly number[],
) {
  const wanted = new Set(requestIds)
  return candidateThreadIds.flatMap((threadId) => {
    const requestId = notebookVoiceReceipt(userId, threadId)
    return wanted.has(requestId) ? [{ threadId, requestId }] : []
  })
}
