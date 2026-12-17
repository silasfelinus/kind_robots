export type ArrService = 'sonarr' | 'radarr'
export type ArrQueueItem = {
  id: number
  title: string
  status:
    'downloading' | 'queued' | 'paused' | 'completed' | 'failed' | 'unknown'
  needsAttention: boolean
  sizeBytes: number | null
  remainingBytes: number | null
  progress: number | null
  remainingSeconds: number | null
}

export type ArrQueuePage = {
  page: number
  pageSize: number
  totalRecords: number
  records: ArrQueueItem[]
}

export type ArrQueueSummary =
  | {
      service: ArrService
      state: 'active' | 'idle' | 'partial'
      refreshedAt: string
      totalRecords: number
      items: ArrQueueItem[]
    }
  | {
      service: ArrService
      state: 'unconfigured' | 'unauthorized' | 'unavailable'
      refreshedAt: null
      totalRecords: null
      items: null
    }

const object = (value: unknown): Record<string, unknown> | null =>
  value !== null && typeof value === 'object' && !Array.isArray(value)
    ? (value as Record<string, unknown>)
    : null

const count = (value: unknown): number | null =>
  typeof value === 'number' && Number.isSafeInteger(value) && value >= 0
    ? value
    : null

const bytes = (value: unknown): number | null =>
  typeof value === 'number' &&
  Number.isFinite(value) &&
  value >= 0 &&
  value <= Number.MAX_SAFE_INTEGER
    ? value
    : null

function remainingSeconds(value: unknown): number | null {
  if (typeof value !== 'string') return null
  const match =
    /^(?:(\d{1,4})\.)?(\d{1,2}):([0-5]\d):([0-5]\d)(?:\.\d+)?$/.exec(value)
  if (!match) return null
  if (Number(match[2]) > 23) return null
  return (
    Number(match[1] ?? 0) * 86400 +
    Number(match[2]) * 3600 +
    Number(match[3]) * 60 +
    Number(match[4])
  )
}

function queueItem(value: unknown): ArrQueueItem | null {
  const row = object(value)
  const id = count(row?.id)
  if (!row || id === null || id === 0) return null
  const status = typeof row.status === 'string' ? row.status.toLowerCase() : ''
  const known = [
    'downloading',
    'queued',
    'paused',
    'completed',
    'failed',
  ] as const
  const normalized = known.find((item) => item === status) ?? 'unknown'
  const tracked =
    typeof row.trackedDownloadStatus === 'string'
      ? row.trackedDownloadStatus.toLowerCase()
      : ''
  const trackedState =
    typeof row.trackedDownloadState === 'string'
      ? row.trackedDownloadState.toLowerCase()
      : ''
  const sizeBytes = bytes(row.size)
  const left = bytes(row.sizeleft ?? row.sizeLeft)
  const remainingBytes =
    left !== null && (sizeBytes === null || left <= sizeBytes) ? left : null
  return {
    id,
    title:
      typeof row.title === 'string'
        ? row.title.slice(0, 200)
        : 'Untitled queue item',
    status: normalized,
    needsAttention:
      normalized === 'failed' ||
      tracked === 'warning' ||
      tracked === 'error' ||
      ['importblocked', 'importfailed', 'failedpending'].includes(trackedState),
    sizeBytes,
    remainingBytes,
    progress:
      sizeBytes !== null && sizeBytes > 0 && remainingBytes !== null
        ? Math.round((1 - remainingBytes / sizeBytes) * 100)
        : null,
    remainingSeconds: remainingSeconds(row.timeleft ?? row.timeLeft),
  }
}

export function parseArrQueuePage(
  raw: unknown,
  expectedPage: number,
): ArrQueuePage | null {
  const row = object(raw)
  const page = count(row?.page)
  const pageSize = count(row?.pageSize)
  const totalRecords = count(row?.totalRecords)
  if (
    !row ||
    page !== expectedPage ||
    pageSize === null ||
    pageSize < 1 ||
    pageSize > 50 ||
    totalRecords === null ||
    !Array.isArray(row.records) ||
    row.records.length > pageSize
  )
    return null
  const records = row.records.map(queueItem)
  if (records.some((item) => item === null)) return null
  return {
    page,
    pageSize,
    totalRecords,
    records: records.filter((item): item is ArrQueueItem => item !== null),
  }
}

export function arrQueueFailure(
  service: ArrService,
  state: 'unconfigured' | 'unauthorized' | 'unavailable',
): ArrQueueSummary {
  return { service, state, refreshedAt: null, totalRecords: null, items: null }
}

// These are queue records, not distinct torrent downloads. Do not sum two
// services into a purported unique download count.
export function combineArrPages(
  service: ArrService,
  pages: ArrQueuePage[],
  refreshedAt: string,
): ArrQueueSummary {
  const first = pages[0]
  if (!first) return arrQueueFailure(service, 'unavailable')
  const items = new Map<number, ArrQueueItem>()
  for (const page of pages)
    for (const item of page.records) items.set(item.id, item)
  const totalRecords = first.totalRecords
  const complete =
    pages.every(
      (page, index) =>
        page.page === index + 1 &&
        page.pageSize === first.pageSize &&
        page.totalRecords === totalRecords,
    ) &&
    items.size === totalRecords &&
    pages.reduce((sum, page) => sum + page.records.length, 0) === totalRecords
  return {
    service,
    state: complete ? (totalRecords ? 'active' : 'idle') : 'partial',
    refreshedAt,
    totalRecords,
    items: [...items.values()],
  }
}
