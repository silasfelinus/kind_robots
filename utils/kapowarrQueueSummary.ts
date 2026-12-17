// Fork contract: Kapowarr frontend/api.py and download_clients.py at adb0b820.
// Queue is a full snapshot, not an upstream paginated or historical endpoint.
export type KapowarrStatus =
  | 'queued'
  | 'paused'
  | 'downloading'
  | 'seeding'
  | 'importing'
  | 'failed'
  | 'canceled'
  | 'shutting down'
  | 'unknown'

export type KapowarrItem = {
  id: number
  title: string
  status: KapowarrStatus
  sizeBytes: number | null
  progressPercent: number | null
  downloadedBytes: number | null
  speedBytesPerSecond: number | null
}

export type KapowarrSummary =
  | {
      state: 'active' | 'idle'
      refreshedAt: string
      totalRecords: number
      page: number
      more: boolean
      counts: Record<KapowarrStatus, number>
      items: KapowarrItem[]
    }
  | {
      state: 'unconfigured' | 'unauthorized' | 'unavailable'
      refreshedAt: null
      totalRecords: null
      page: number
      more: false
      counts: null
      items: null
    }

const states = [
  'queued',
  'paused',
  'downloading',
  'seeding',
  'importing',
  'failed',
  'canceled',
  'shutting down',
  'unknown',
] as const

const object = (value: unknown): Record<string, unknown> | null =>
  value !== null && typeof value === 'object' && !Array.isArray(value)
    ? (value as Record<string, unknown>)
    : null

const amount = (value: unknown): number | null =>
  typeof value === 'number' &&
  Number.isFinite(value) &&
  value >= 0 &&
  value <= Number.MAX_SAFE_INTEGER
    ? value
    : null

export function parseKapowarrQueue(raw: unknown): KapowarrItem[] | null {
  const envelope = object(raw)
  if (
    !envelope ||
    envelope.error !== null ||
    !Array.isArray(envelope.result) ||
    envelope.result.length > 1000
  )
    return null
  const items: KapowarrItem[] = []
  const seen = new Set<number>()
  for (const value of envelope.result) {
    const row = object(value)
    const id = amount(row?.id)
    if (
      !row ||
      id === null ||
      !Number.isSafeInteger(id) ||
      id < 1 ||
      seen.has(id)
    )
      return null
    seen.add(id)
    const status = states.find((state) => state === row.status) ?? 'unknown'
    const sizeBytes = amount(row.size)
    const progress = amount(row.progress)
    const progressPercent =
      sizeBytes !== null &&
      sizeBytes > 0 &&
      progress !== null &&
      progress <= 100
        ? progress
        : null
    // In the fork, unknown size (-1) changes progress from percent to bytes.
    const downloadedBytes = row.size === -1 ? progress : null
    items.push({
      id,
      title:
        typeof row.title === 'string' && row.title.trim()
          ? row.title.slice(0, 200)
          : 'Untitled queue item',
      status,
      sizeBytes,
      progressPercent,
      downloadedBytes,
      speedBytesPerSecond: amount(row.speed),
    })
  }
  return items
}

export function kapowarrPage(value: unknown): number | null {
  if (value === undefined) return 1
  if (typeof value !== 'string' || !/^[1-9]\d?$/.test(value)) return null
  const page = Number(value)
  return page <= 20 ? page : null
}

export function kapowarrFailure(
  state: 'unconfigured' | 'unauthorized' | 'unavailable',
  page: number,
): KapowarrSummary {
  return {
    state,
    refreshedAt: null,
    totalRecords: null,
    page,
    more: false,
    counts: null,
    items: null,
  }
}

export function summarizeKapowarr(
  items: KapowarrItem[],
  page: number,
  refreshedAt: string,
): KapowarrSummary {
  const counts: Record<KapowarrStatus, number> = {
    queued: 0,
    paused: 0,
    downloading: 0,
    seeding: 0,
    importing: 0,
    failed: 0,
    canceled: 0,
    'shutting down': 0,
    unknown: 0,
  }
  for (const item of items) counts[item.status]++
  return {
    state: items.length ? 'active' : 'idle',
    refreshedAt,
    totalRecords: items.length,
    page,
    more: page * 50 < items.length,
    counts,
    items: items.slice((page - 1) * 50, page * 50),
  }
}
