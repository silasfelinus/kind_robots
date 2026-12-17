import type { ArrQueueSummary } from './arrQueueSummary'
import type { KapowarrSummary } from './kapowarrQueueSummary'
import type { HabitatHealth } from './commandCenterHabitats'

export type DownloadSummary = ArrQueueSummary | KapowarrSummary
export type DownloadService = 'sonarr' | 'radarr' | 'kapowarr'

export function downloadHealth(
  summary: DownloadSummary | null,
  now: number,
): HabitatHealth {
  if (!summary) return 'unknown'
  if (summary.state === 'unconfigured') return 'unconfigured'
  if (summary.state === 'unauthorized') return 'error'
  if (summary.state === 'unavailable') return 'offline'
  const timestamp = Date.parse(summary.refreshedAt ?? '')
  if (!Number.isFinite(timestamp)) return 'unknown'
  if (summary.state === 'partial' || now - timestamp > 120_000)
    return 'stale'
  return summary.state === 'idle' ? 'empty' : 'live'
}

export function downloadsHealth(
  summaries: readonly (DownloadSummary | null)[],
  now: number,
): HabitatHealth {
  const states = summaries.map((summary) => downloadHealth(summary, now))
  if (states.every((state) => state === 'unconfigured')) return 'unconfigured'
  if (states.some((state) => state === 'error')) return 'error'
  if (states.every((state) => state === 'offline' || state === 'unconfigured'))
    return 'offline'
  if (states.some((state) => state === 'stale' || state === 'offline'))
    return 'stale'
  if (states.some((state) => state === 'unknown')) return 'unknown'
  if (states.some((state) => state === 'live')) return 'live'
  return states.some((state) => state === 'empty') ? 'empty' : 'unknown'
}

export function queueProgress(value: number | null): string {
  return value !== null && Number.isFinite(value) && value >= 0 && value <= 100
    ? Math.round(value) + '%'
    : 'Unknown'
}
