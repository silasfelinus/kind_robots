// Transport-independent normalization for an authorized Alexandria metrics
// snapshot. Missing fields stay unknown; this does not contact a host.
export type Capacity = { usedBytes: number; totalBytes: number }
export type PoolHealth = Capacity & { name: string }
export type ContainerHealth = {
  name: string
  state: 'running' | 'stopped' | 'restarting' | 'paused' | 'unknown'
  restarts: number | null
  health: 'healthy' | 'unhealthy' | 'starting' | 'unknown'
}
export type AlexandriaSnapshot = {
  observedAt: string
  cpuPercent: number | null
  memory: Capacity | null
  pools: PoolHealth[] | null
  containers: ContainerHealth[] | null
  uptimeSeconds: number | null
  activeAlarmCount: number | null
}
export type AlexandriaHealth = {
  state:
    | 'live'
    | 'partial'
    | 'stale'
    | 'unavailable'
    | 'unauthorized'
    | 'unconfigured'
  snapshot: AlexandriaSnapshot | null
}
const record = (value: unknown): Record<string, unknown> | null =>
  value !== null && typeof value === 'object' && !Array.isArray(value)
    ? (value as Record<string, unknown>)
    : null
const count = (value: unknown): number | null =>
  typeof value === 'number' && Number.isSafeInteger(value) && value >= 0
    ? value
    : null
const label = (value: unknown): string | null =>
  typeof value === 'string' && /^[a-zA-Z0-9][a-zA-Z0-9_.-]{0,99}$/.test(value)
    ? value
    : null
function capacity(value: unknown): Capacity | null {
  const row = record(value)
  const usedBytes = count(row?.usedBytes)
  const totalBytes = count(row?.totalBytes)
  return usedBytes !== null &&
    totalBytes !== null &&
    totalBytes > 0 &&
    usedBytes <= totalBytes
    ? { usedBytes, totalBytes }
    : null
}
function collection<T extends { name: string }>(
  value: unknown,
  limit: number,
  parse: (row: Record<string, unknown>) => T | null,
): T[] | null {
  if (!Array.isArray(value) || value.length > limit) return null
  const names = new Set<string>()
  const result: T[] = []
  for (const raw of value) {
    const row = record(raw)
    const item = row && parse(row)
    if (!item || names.has(item.name)) return null
    names.add(item.name)
    result.push(item)
  }
  return result
}
export function normalizeAlexandriaSnapshot(
  raw: unknown,
  now: number,
): AlexandriaHealth {
  const row = record(raw)
  if (!Number.isFinite(now) || !row || typeof row.observedAt !== 'string')
    return { state: 'unavailable', snapshot: null }
  const observed = Date.parse(row.observedAt)
  if (
    !Number.isFinite(observed) ||
    observed > now + 5000 ||
    new Date(observed).toISOString() !== row.observedAt
  )
    return { state: 'unavailable', snapshot: null }
  const cpu = row.cpuPercent
  const snapshot: AlexandriaSnapshot = {
    observedAt: row.observedAt,
    cpuPercent:
      typeof cpu === 'number' && Number.isFinite(cpu) && cpu >= 0 && cpu <= 100
        ? cpu
        : null,
    memory: capacity(row.memory),
    pools: collection(row.pools, 64, (pool) => {
      const name = label(pool.name)
      const usage = capacity(pool)
      return name && usage ? { name, ...usage } : null
    }),
    containers: collection(row.containers, 256, (container) => {
      const name = label(container.name)
      if (!name) return null
      const states = ['running', 'stopped', 'restarting', 'paused'] as const
      const statuses = ['healthy', 'unhealthy', 'starting'] as const
      return {
        name,
        state: states.find((state) => state === container.state) ?? 'unknown',
        restarts: count(container.restarts),
        health:
          statuses.find((health) => health === container.health) ?? 'unknown',
      }
    }),
    uptimeSeconds: count(row.uptimeSeconds),
    activeAlarmCount: count(row.activeAlarmCount),
  }
  const missing =
    snapshot.cpuPercent === null ||
    snapshot.memory === null ||
    snapshot.pools === null ||
    snapshot.containers === null ||
    snapshot.uptimeSeconds === null ||
    snapshot.activeAlarmCount === null ||
    snapshot.containers.some(
      (container) =>
        container.state === 'unknown' ||
        container.health === 'unknown' ||
        container.restarts === null,
    )
  return {
    state: now - observed > 120_000 ? 'stale' : missing ? 'partial' : 'live',
    snapshot,
  }
}
export function alexandriaFailure(
  state: 'unavailable' | 'unauthorized' | 'unconfigured',
): AlexandriaHealth {
  return { state, snapshot: null }
}
