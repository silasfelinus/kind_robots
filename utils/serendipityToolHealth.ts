export type ToolReadState =
  'ok' | 'degraded' | 'unconfigured' | 'unauthorized' | 'unavailable'

export type ToolHealth = {
  state: ToolReadState | 'never_checked'
  checkedAt: string | null
  lastSuccessfulAt: string | null
  stale: boolean
  /** The server's own sentence about the last failure. */
  detail: string | null
}

export const TOOL_HEALTH_STALE_MS = 5 * 60_000
export const TOOL_HEALTH_COOLDOWN_MS = 15_000

type Entry = {
  sequence: number
  state: ToolReadState
  checkedAt: number
  lastSuccessfulAt: number | null
  detail: string | null
}

type Ticket = { key: string; sequence: number }

/** Bounded receipts. No prompts, URLs, credentials, upstream data or error
 * bodies are retained. After a restart the saved last look is restored. */
export function createToolHealthTracker(limit = 1024) {
  const entries = new Map<string, Entry>()
  let sequence = 0

  function begin(key: string): Ticket {
    return { key, sequence: ++sequence }
  }

  function finish(
    ticket: Ticket,
    state: ToolReadState,
    at: number,
    detail: string | null = null,
  ) {
    const previous = entries.get(ticket.key)
    if (previous && previous.sequence >= ticket.sequence) return
    entries.delete(ticket.key)
    entries.set(ticket.key, {
      sequence: ticket.sequence,
      state,
      checkedAt: at,
      lastSuccessfulAt:
        state === 'ok' ? at : (previous?.lastSuccessfulAt ?? null),
      detail: state === 'ok' ? null : detail,
    })
    while (entries.size > limit) {
      const oldest = entries.keys().next().value
      if (oldest === undefined) break
      entries.delete(oldest)
    }
  }

  /** A look saved before a restart. A newer one here always wins. */
  function restore(key: string, saved: Omit<Entry, 'sequence'>) {
    const known = entries.get(key)
    if (!known) entries.set(key, { sequence: 0, ...saved })
    else if (known.lastSuccessfulAt === null)
      known.lastSuccessfulAt = saved.lastSuccessfulAt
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
      detail: configured === false ? null : (entry?.detail ?? null),
    }
  }

  return { begin, finish, read, restore }
}

export function toolHealthKey(
  caller: { userId: number; isAdmin: boolean },
  name: string,
) {
  return `${caller.userId}:${caller.isAdmin ? 'admin' : 'family'}:${name}`
}

export function toolHealthMessage(health: ToolHealth): string {
  if (health.state === 'unconfigured')
    return 'A setting it needs is missing on the server.'
  if (health.detail) return health.detail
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
      return 'Not checked yet.'
  }
}

export type ToolConnection = ToolHealth & {
  name: string
  label: string
  ask: string
  use: string
  input: string | null
  requiredRole: 'ADMIN' | 'FAMILY_OR_ADMIN'
  readOnly: true
  optional?: boolean
  configured: boolean | null
  requirements: { name: string; present: boolean }[] | null
  checking: boolean
  explanation: string
}
