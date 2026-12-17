import type { PlexSummary } from './plexSummary'

export type HabitatKey =
  | 'artqueue'
  | 'github'
  | 'media'
  | 'plex'
  | 'kind-robots'
  | 'alexandria'
  | 'god-button'

export type HabitatSize = 'compact' | 'expanded'
export type HabitatHealth =
  'live' | 'stale' | 'offline' | 'error' | 'empty' | 'unconfigured' | 'unknown'

export type HabitatDef = {
  key: HabitatKey
  title: string
  icon: string
  summary: string
  pending?: string
}

export type HabitatLayout = {
  key: HabitatKey
  size: HabitatSize
  minimized: boolean
  hidden: boolean
}

export type ArtQueueActiveJob = {
  id: number
  engine: string
  attempts: number
  claimedBy: string | null
  projectSlug: string | null
  claimedAt: string | null
  elapsedSeconds: number | null
  stale: boolean
}

export type ArtQueueFailure = {
  id: number
  engine: string
  attempts: number
  projectSlug: string | null
  updatedAt: string | null
  error: string | null
}

export type ArtQueueSummary = {
  refreshedAt: string
  windowHours: number
  paused: boolean
  counts: Record<
    'PENDING' | 'RUNNING' | 'FAILED' | 'DONE' | 'CANCELLED',
    number
  >
  active: ArtQueueActiveJob[]
  oldestPendingSeconds: number | null
  window: {
    done: number
    failed: number
    sampled: number
    medianRenderSeconds: number | null
    medianWaitSeconds: number | null
  }
  recentFailures: ArtQueueFailure[]
}

export const HABITATS: readonly HabitatDef[] = [
  {
    key: 'artqueue',
    title: 'ArtQueue',
    icon: 'kind-icon:palette-color',
    summary: 'Active renders, queue depth, failures and measured render time.',
  },
  {
    key: 'github',
    title: 'GitHub',
    icon: 'kind-icon:git-branch',
    summary: 'Pull requests, issues and latest-head checks.',
    pending: 'Repository adapter arrives in a later slice.',
  },
  {
    key: 'media',
    title: 'Downloads',
    icon: 'kind-icon:download',
    summary: 'Sonarr, Radarr and Kapowarr queues, read-only.',
    pending: 'No media service adapter is configured yet.',
  },
  {
    key: 'plex',
    title: 'Plex',
    icon: 'kind-icon:video',
    summary: 'Active streams and unique viewers, read-only.',
  },
  {
    key: 'kind-robots',
    title: 'Kind Robots',
    icon: 'kind-icon:robot',
    summary: 'Owner notifications, issues and agent Todos.',
    pending: 'Notification habitat arrives in a later slice.',
  },
  {
    key: 'alexandria',
    title: 'Alexandria',
    icon: 'kind-icon:server',
    summary: 'Host and container health with grouped error incidents.',
    pending: 'Read-only health adapter not verified yet.',
  },
  {
    key: 'god-button',
    title: 'God Button',
    icon: 'kind-icon:lightning',
    summary: 'Allowlisted, expiring global setting overrides.',
    pending: 'Override controls arrive in a later slice.',
  },
] as const

export const ART_QUEUE_STALE_MS = 2 * 60_000
export const ART_QUEUE_POLL_MS = 30_000

export function defaultLayout(): HabitatLayout[] {
  return HABITATS.map((habitat) => ({
    key: habitat.key,
    size: habitat.key === 'artqueue' ? 'expanded' : 'compact',
    minimized: false,
    hidden: false,
  }))
}

export const LAYOUT_MAX_CHARS = 12_000

export const LAYOUT_DEVICES = ['phone', 'tablet', 'desktop'] as const
export type LayoutDevice = (typeof LAYOUT_DEVICES)[number]
export type DeviceLayouts = Record<LayoutDevice, HabitatLayout[]>

export function layoutDevice(width: number): LayoutDevice {
  return width < 768 ? 'phone' : width < 1280 ? 'tablet' : 'desktop'
}

export function isLayoutDevice(value: unknown): value is LayoutDevice {
  return LAYOUT_DEVICES.some((device) => device === value)
}

export function defaultDeviceLayout(device: LayoutDevice): HabitatLayout[] {
  return defaultLayout().map((item) => ({
    ...item,
    minimized: device === 'phone' && item.key !== 'artqueue',
  }))
}

export function normalizeDeviceLayouts(raw: unknown): DeviceLayouts | null {
  const legacy = normalizeLayout(raw)
  if (legacy) {
    return {
      phone: legacy.map((item) => ({ ...item })),
      tablet: legacy.map((item) => ({ ...item })),
      desktop: legacy.map((item) => ({ ...item })),
    }
  }
  if (raw === null || raw === undefined) {
    return {
      phone: defaultDeviceLayout('phone'),
      tablet: defaultDeviceLayout('tablet'),
      desktop: defaultDeviceLayout('desktop'),
    }
  }
  if (typeof raw !== 'object' || Array.isArray(raw)) return null
  const data = raw as Record<string, unknown>
  if (data.version !== 1) return null
  const phone = normalizeLayout(data.phone)
  const tablet = normalizeLayout(data.tablet)
  const desktop = normalizeLayout(data.desktop)
  if (!phone || !tablet || !desktop) return null
  return { phone, tablet, desktop }
}

export function parseDeviceLayouts(value: string | null): DeviceLayouts | null {
  try {
    return normalizeDeviceLayouts(value ? JSON.parse(value) : null)
  } catch {
    return null
  }
}

export function normalizeLayout(raw: unknown): HabitatLayout[] | null {
  if (!Array.isArray(raw) || raw.length > HABITATS.length * 2) return null
  const known = new Set<string>(HABITATS.map((habitat) => habitat.key))
  const seen = new Set<string>()
  const result: HabitatLayout[] = []
  for (const item of raw) {
    if (!item || typeof item !== 'object') return null
    const { key, size, minimized, hidden } = item as Record<string, unknown>
    if (typeof key !== 'string' || !known.has(key) || seen.has(key)) continue
    if (size !== 'compact' && size !== 'expanded') return null
    if (typeof minimized !== 'boolean' || typeof hidden !== 'boolean')
      return null
    seen.add(key)
    result.push({ key: key as HabitatKey, size, minimized, hidden })
  }
  for (const fallback of defaultLayout()) {
    if (!seen.has(fallback.key)) result.push(fallback)
  }
  return result
}

export function plexHabitatHealth(
  summary: PlexSummary | null,
  now: number,
): HabitatHealth {
  if (!summary) return 'unknown'
  if (summary.state === 'unconfigured') return 'unconfigured'
  if (summary.state === 'unauthorized') return 'error'
  if (summary.state === 'unavailable') return 'offline'
  if (!summary.refreshedAt || !Number.isFinite(Date.parse(summary.refreshedAt)))
    return 'unknown'
  if (
    summary.state === 'stale' ||
    now - Date.parse(summary.refreshedAt) > ART_QUEUE_STALE_MS
  )
    return 'stale'
  return summary.state === 'idle' ? 'empty' : 'live'
}

export function habitatHealth(
  def: HabitatDef,
  summary: ArtQueueSummary | null,
  error: string,
  now: number,
): HabitatHealth {
  if (def.key !== 'artqueue') return def.pending ? 'unconfigured' : 'unknown'
  if (error && !summary)
    return error.includes('cooling off') ? 'offline' : 'error'
  if (!summary) return 'unknown'
  if (now - Date.parse(summary.refreshedAt) > ART_QUEUE_STALE_MS) return 'stale'
  if (error) return 'stale'
  const total = Object.values(summary.counts).reduce((a, b) => a + b, 0)
  return total ? 'live' : 'empty'
}
