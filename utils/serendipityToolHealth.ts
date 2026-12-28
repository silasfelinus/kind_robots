export type ToolReadState =
  'ok' | 'degraded' | 'unconfigured' | 'unauthorized' | 'unavailable'

export type ToolHealth = {
  state: ToolReadState | 'never_checked'
  checkedAt: string | null
  lastSuccessfulAt: string | null
  stale: boolean
}

export const TOOL_HEALTH_STALE_MS = 5 * 60_000
export const TOOL_HEALTH_COOLDOWN_MS = 15_000

type Entry = {
  sequence: number
  state: ToolReadState
  checkedAt: number
  lastSuccessfulAt: number | null
}

type Ticket = { key: string; sequence: number }

/** Process-local, bounded receipts. No prompts, URLs, credentials, upstream
 * data or error bodies are retained. A restart honestly means never checked. */
export function createToolHealthTracker(limit = 1024) {
  const entries = new Map<string, Entry>()
  let sequence = 0

  function begin(key: string): Ticket {
    return { key, sequence: ++sequence }
  }

  function finish(ticket: Ticket, state: ToolReadState, at: number) {
    const previous = entries.get(ticket.key)
    if (previous && previous.sequence >= ticket.sequence) return
    entries.delete(ticket.key)
    entries.set(ticket.key, {
      sequence: ticket.sequence,
      state,
      checkedAt: at,
      lastSuccessfulAt:
        state === 'ok' ? at : (previous?.lastSuccessfulAt ?? null),
    })
    while (entries.size > limit) {
      const oldest = entries.keys().next().value
      if (oldest === undefined) break
      entries.delete(oldest)
    }
  }

  function read(
    key: string,
    now: number,
    configured: boolean | null,
  ): ToolHealth {
    const entry = entries.get(key)
    return {
      state:
        configured === false
          ? 'unconfigured'
          : (entry?.state ?? 'never_checked'),
      checkedAt: entry ? new Date(entry.checkedAt).toISOString() : null,
      lastSuccessfulAt:
        entry?.lastSuccessfulAt != null
          ? new Date(entry.lastSuccessfulAt).toISOString()
          : null,
      stale: !!entry && now - entry.checkedAt >= TOOL_HEALTH_STALE_MS,
    }
  }

  return { begin, finish, read }
}

export function toolHealthKey(
  caller: { userId: number; isAdmin: boolean },
  name: string,
) {
  return `${caller.userId}:${caller.isAdmin ? 'admin' : 'family'}:${name}`
}

export function toolHealthMessage(health: ToolHealth): string {
  if (health.state === 'unconfigured')
    return 'Required server configuration is missing.'
  if (health.stale)
    return 'The last observation is stale. Check again for current status.'
  switch (health.state) {
    case 'ok':
      return 'The last read succeeded.'
    case 'degraded':
      return 'A read answered, but some data or a worker was unavailable.'
    case 'unauthorized':
      return 'The upstream service refused the saved authorization.'
    case 'unavailable':
      return 'The last check did not complete successfully.'
    default:
      return 'No read has been observed in this server process.'
  }
}

export type ToolConnection = ToolHealth & {
  name: string
  use: string
  input: string | null
  requiredRole: 'ADMIN' | 'FAMILY_OR_ADMIN'
  readOnly: true
  configured: boolean | null
  requirements: { name: string; present: boolean }[] | null
  checking: boolean
  explanation: string
}

/** Only observed success is shown as working; age is re-evaluated in the UI
 * even if the settings panel stays open without another server round trip. */
export function toolConnectionLabel(tool: ToolHealth, now: number) {
  if (tool.state === 'unconfigured') return 'Not configured'
  if (
    tool.stale ||
    (tool.checkedAt !== null &&
      now - Date.parse(tool.checkedAt) >= TOOL_HEALTH_STALE_MS)
  )
    return 'Stale — check again'
  switch (tool.state) {
    case 'ok':
      return 'Last read succeeded'
    case 'degraded':
      return 'Degraded'
    case 'unauthorized':
      return 'Authorization refused'
    case 'unavailable':
      return 'Unavailable'
    default:
      return 'Never checked'
  }
}
