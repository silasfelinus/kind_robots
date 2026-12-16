import {
  addPacificDays,
  type DailyDreamProvider,
  type DailyDreamProviderState,
  type DailyDreamStage,
} from './dailyDreamQueue'

export type DailyDreamQueueOverview = {
  todayKey: string
  stages: Record<
    DailyDreamStage,
    {
      capacity: number
      usedToday: number
      queued: number
    }
  >
  providers: Record<DailyDreamProvider, DailyDreamProviderState>
}

export type DailyDreamEstimateLine = {
  provider: DailyDreamProvider
  quantity: number
  pitchCount: number
}

/** Capacity-only estimate behind the current backlog. Fair ordering can
 * move these requests forward; new work, reviews, outages and retries
 * can move them back. Never expand quantity into individual records. */
export function estimateDailyDreamBatch(
  overview: DailyDreamQueueOverview,
  lines: readonly DailyDreamEstimateLine[],
) {
  return (['pitch', 'create'] as const).flatMap((stage) => {
    const eligible = lines.filter((line) =>
      stage === 'pitch' ? line.pitchCount > 0 : line.pitchCount === 0,
    )
    const count = eligible.reduce((sum, line) => sum + line.quantity, 0)
    if (!count || !Number.isSafeInteger(count) || count < 0) return []
    const { queued, usedToday, capacity } = overview.stages[stage]
    const remaining = Math.max(0, capacity - usedToday)
    const days = Math.ceil(Math.max(0, queued + count - remaining) / capacity)
    const states = [
      ...new Set(eligible.map((line) => overview.providers[line.provider])),
    ]
    return [
      {
        stage,
        count,
        days,
        // Do not overflow a calendar date on deliberately enormous batches.
        etaDay:
          days <= 36500 && !states.includes('PROVIDER_UNAVAILABLE')
            ? addPacificDays(overview.todayKey, days)
            : null,
        states,
      },
    ]
  })
}
