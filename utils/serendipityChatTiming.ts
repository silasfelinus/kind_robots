export type ChatTimingStage =
  'receipt' | 'workerObserved' | 'text' | 'speechStart'

export type ChatTiming = {
  traceId: string
  interrupted: boolean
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
    interrupted: false,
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

// Recovery retains the original trace for diagnosis, but an interrupted turn
// cannot be compared to an uninterrupted automatic conversation benchmark.
export function interruptChatTiming(trace: ChatTiming): ChatTiming {
  return trace.interrupted ? trace : { ...trace, interrupted: true }
}

export function observeAutomaticSpeechStart(
  trace: ChatTiming,
  jobId: number,
  now: number,
  automatic: boolean,
): ChatTiming {
  return automatic ? observeChatTiming(trace, jobId, 'speechStart', now) : trace
}
