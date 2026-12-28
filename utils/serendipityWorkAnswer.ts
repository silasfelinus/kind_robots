import type { WorkStepView } from './serendipityWorkSteps'

export type WorkAnswer = {
  lead: string
  findings: { source: string; text: string }[]
  limitations: { check: string; text: string }[]
}

/** Only project server-filtered receipts; no second model call. */
export function summarizeWork(
  steps: readonly WorkStepView[],
  terminal: boolean,
): WorkAnswer | null {
  if (
    !terminal ||
    !steps.length ||
    steps.some(({ state }) => state === 'planned' || state === 'running')
  )
    return null
  const findings: WorkAnswer['findings'] = []
  const limitations: WorkAnswer['limitations'] = []
  for (const step of steps) {
    if (step.state === 'done' && step.source && step.checkedAt && step.summary)
      findings.push({ source: step.source, text: step.summary })
    else
      limitations.push({
        check: step.label,
        text:
          step.detail ||
          (step.state === 'done'
            ? 'No usable source receipt was saved for this check.'
            : 'This check did not complete.'),
      })
  }
  return {
    lead: !findings.length
      ? 'I could not verify any results for this request.'
      : limitations.length
        ? 'Here is what I could verify.'
        : 'Here is what I found.',
    findings,
    limitations,
  }
}
