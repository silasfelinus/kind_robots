export type ChatTimingStage =
  'receipt' | 'workerObserved' | 'text' | 'speechStart'

export type ChatTiming = {
  traceId: string
  startedAt: number
  jobId: number | null
  receipt: number | null
  workerObserved: number | null
  text: number | null
  speechStart: number | null
}

export function startChatTiming(traceId: string, now: number): ChatTiming {
  if (!traceId || !Number.isFinite(now) || now < 0)
    throw new Error('Invalid chat timing origin.')
  return {
    traceId,
    startedAt: now,
    jobId: null,
    receipt: null,
    workerObserved: null,
    text: null,
    speechStart: null,
  }
}

export function observeChatTiming(
  trace: ChatTiming,
  jobId: number,
  stage: ChatTimingStage,
  now: number,
): ChatTiming {
  if (
    !Number.isSafeInteger(jobId) ||
    jobId <= 0 ||
    (trace.jobId !== null && trace.jobId !== jobId) ||
    !Number.isFinite(now) ||
    now < trace.startedAt ||
    trace[stage] !== null
  )
    return trace
  const elapsed = Math.round(now - trace.startedAt)
  if (
    (stage !== 'receipt' &&
      (trace.receipt === null || elapsed < trace.receipt)) ||
    (stage === 'speechStart' &&
      (trace.text === null || elapsed < trace.text)) ||
    (stage === 'workerObserved' && trace.text !== null)
  )
    return trace
  return { ...trace, jobId, [stage]: elapsed }
}
