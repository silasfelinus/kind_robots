import {
  DAILY_DREAM_OWNER_CANCELLABLE_STATUSES,
  DAILY_DREAM_SELECTABLE_REQUEST_STATUSES,
  DAILY_DREAM_SELECTABLE_OUTPUT_STATUSES,
  isDailyDreamRequestStatus,
  isDailyDreamOutputStatus,
} from './dailyDreamLifecycle'

export function dailyDreamQueueControls(status: string, pitchCount: number) {
  const known = isDailyDreamRequestStatus(status)
  const review =
    known &&
    pitchCount > 0 &&
    DAILY_DREAM_SELECTABLE_REQUEST_STATUSES.includes(status)
  return {
    edit: status === 'DRAFT',
    cancel: known && DAILY_DREAM_OWNER_CANCELLABLE_STATUSES.includes(status),
    review,
    reroute: [
      'QUEUED',
      'AWAITING_SELECTION',
      'QUEUED_FOR_CREATION',
      'FAILED',
    ].includes(status),
    retry: status === 'FAILED',
  }
}

export function dailyDreamCurrentPitches<
  T extends { round: number; ordinal: number; id: number },
>(output: { pitchRound: number; status: string; Pitches: readonly T[] }): T[] {
  if (
    !isDailyDreamOutputStatus(output.status) ||
    !DAILY_DREAM_SELECTABLE_OUTPUT_STATUSES.includes(output.status)
  )
    return []
  return output.Pitches.filter(
    (pitch) => pitch.round === output.pitchRound,
  ).sort((a, b) => a.ordinal - b.ordinal || a.id - b.id)
}
