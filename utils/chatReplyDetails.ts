// utils/chatReplyDetails.ts
//
// How one partner text was written, read back from the TextJob that wrote it.
// Anything that was not recorded stays null, so it is never guessed.
export type ChatReplyDetails = {
  /** model: a text model wrote it. service: a live check answered, with no
   * model. unknown: nothing was kept about it. */
  source: 'model' | 'service' | 'unknown'
  model: string | null
  writingMs: number | null
  waitingMs: number | null
  promptTokens: number | null
  replyTokens: number | null
  tokenLimit: number | null
  temperature: number | null
  stoppedAtLimit: boolean
  engine: string | null
  attempts: number | null
}

export const NO_REPLY_DETAILS: ChatReplyDetails = {
  source: 'unknown',
  model: null,
  writingMs: null,
  waitingMs: null,
  promptTokens: null,
  replyTokens: null,
  tokenLimit: null,
  temperature: null,
  stoppedAtLimit: false,
  engine: null,
  attempts: null,
}

type StoredReplyJob = {
  status: string
  model: string
  provider: string
  attempts: number
  createdAt: Date
  finishedAt: Date | null
  request: string
  result: string | null
  provenance: string | null
}

function record(raw: string | null): Record<string, unknown> {
  try {
    const value: unknown = JSON.parse(raw ?? '')
    return value && typeof value === 'object'
      ? (value as Record<string, unknown>)
      : {}
  } catch {
    return {}
  }
}

const amount = (value: unknown) =>
  typeof value === 'number' && Number.isFinite(value) && value >= 0
    ? value
    : null

export function replyDetailsFromJob(
  job: StoredReplyJob,
  showModel: boolean,
): ChatReplyDetails {
  if (job.status !== 'DONE') return NO_REPLY_DETAILS
  const request = record(job.request)
  const result = record(job.result)
  const provenance = record(job.provenance)
  const usage = (result.usage ?? {}) as Record<string, unknown>
  const writingMs = amount(result.durationMs)
  const total = job.finishedAt
    ? job.finishedAt.getTime() - job.createdAt.getTime()
    : null
  return {
    source: 'model',
    model: showModel ? job.model : null,
    writingMs,
    waitingMs:
      total !== null && writingMs !== null
        ? Math.max(0, total - writingMs)
        : null,
    promptTokens: amount(usage.promptTokens),
    replyTokens: amount(usage.completionTokens),
    tokenLimit: amount(request.maxTokens),
    temperature: amount(request.temperature),
    stoppedAtLimit: result.finishReason === 'length',
    engine: showModel
      ? [job.provider, provenance.engineVersion].filter(Boolean).join(' ')
      : null,
    attempts: job.attempts,
  }
}

function span(ms: number): string {
  if (ms < 10_000) return (ms / 1000).toFixed(1) + ' s'
  const seconds = Math.round(ms / 1000)
  if (seconds < 90) return seconds + ' s'
  const minutes = Math.floor(seconds / 60)
  return minutes < 90
    ? `${minutes} min ${seconds % 60} s`
    : `${Math.floor(minutes / 60)} h ${minutes % 60} min`
}

/** The recorded details as label and value pairs, ready to list. */
export function replyDetailRows(
  details: ChatReplyDetails,
): { label: string; value: string }[] {
  const rows: { label: string; value: string }[] = []
  const add = (label: string, value: string | null) => {
    if (value) rows.push({ label, value })
  }
  add('Model', details.model)
  const speed =
    details.writingMs && details.replyTokens
      ? ` (${(details.replyTokens / (details.writingMs / 1000)).toFixed(1)} tokens/s)`
      : ''
  add(
    'Time writing',
    details.writingMs === null ? null : span(details.writingMs) + speed,
  )
  add(
    'Wait before that',
    details.waitingMs === null ? null : span(details.waitingMs),
  )
  add(
    'Reply tokens',
    details.replyTokens === null
      ? null
      : details.replyTokens.toLocaleString() +
          (details.tokenLimit === null
            ? ''
            : ` of ${details.tokenLimit.toLocaleString()} allowed`) +
          (details.stoppedAtLimit ? ', cut off at the limit' : ''),
  )
  add(
    'Tokens read',
    details.promptTokens === null
      ? null
      : details.promptTokens.toLocaleString(),
  )
  add(
    'Temperature',
    details.source !== 'model'
      ? null
      : details.temperature === null
        ? 'Model default'
        : String(details.temperature),
  )
  add('Engine', details.engine)
  add(
    'Tries',
    details.attempts && details.attempts > 1 ? String(details.attempts) : null,
  )
  return rows
}
