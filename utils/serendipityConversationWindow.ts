import type { LeaseTransport } from './serendipityBrowserListener'

export type ConversationState =
  | 'requesting'
  | 'requested'
  | 'releasing'
  | 'shared'
  | 'unconfirmed'

export type ConversationClock = {
  now: () => number
  schedule: (
    callback: () => void,
    delay: number,
  ) => ReturnType<typeof setTimeout>
  cancel: (timer: ReturnType<typeof setTimeout>) => void
}

const defaultClock: ConversationClock = {
  now: () => performance.now(),
  schedule: (callback, delay) => setTimeout(callback, delay),
  cancel: (timer) => clearTimeout(timer),
}

export function conversationDeadline(raw: unknown, started: number): number {
  const grant = raw as { requested?: unknown; remainingMs?: unknown } | null
  if (
    grant?.requested !== true ||
    typeof grant.remainingMs !== 'number' ||
    !Number.isFinite(grant.remainingMs) ||
    grant.remainingMs <= 1000 ||
    grant.remainingMs > 30000
  )
    throw new Error('Invalid conversation reservation.')
  return started + grant.remainingMs - 1000
}

export class ConversationWindow {
  private timer: ReturnType<typeof setTimeout> | null = null
  private deadline = 0
  private flight: Promise<void> | null = null
  private closing: Promise<void> | null = null
  private stopped = false

  private readonly transport: LeaseTransport
  private readonly current: () => boolean
  private readonly update: (state: ConversationState) => void
  private readonly clientId: string
  private readonly clock: ConversationClock

  constructor(
    transport: LeaseTransport,
    current: () => boolean,
    update: (state: ConversationState) => void,
    clientId: string = crypto.randomUUID(),
    clock: ConversationClock = defaultClock,
  ) {
    this.transport = transport
    this.current = current
    this.update = update
    this.clientId = clientId
    this.clock = clock
  }

  start() {
    if (this.stopped || this.flight || this.timer !== null) return
    if (!this.current()) return
    this.update('requesting')
    this.run('acquire')
  }

  private run(action: 'acquire' | 'renew') {
    this.flight = this.request(action)
    void this.flight.finally(() => {
      this.flight = null
    })
  }

  private async request(action: 'acquire' | 'renew') {
    try {
      const started = this.clock.now()
      const raw = await this.transport(
        '/api/conversation',
        { clientId: this.clientId, action },
        AbortSignal.timeout(4000),
      )
      if (this.stopped) return
      this.deadline = conversationDeadline(raw, started)
      if (!this.current() || this.clock.now() >= this.deadline)
        throw new Error('Conversation window expired.')
      this.update('requested')
      this.timer = this.clock.schedule(
        () => {
          if (!this.current() || this.clock.now() >= this.deadline) {
            void this.stop()
            return
          }
          this.timer = null
          this.run('renew')
        },
        Math.min(10000, this.deadline - this.clock.now()),
      )
    } catch {
      if (!this.stopped) void this.stop(true)
    }
  }

  stop(unconfirmed = false): Promise<void> {
    if (this.closing) return this.closing
    this.stopped = true
    if (this.timer !== null) this.clock.cancel(this.timer)
    this.timer = null
    this.update('releasing')
    this.closing = (async () => {
      await this.flight
      try {
        const raw = (await this.transport(
          '/api/conversation',
          { clientId: this.clientId, action: 'release' },
          AbortSignal.timeout(4000),
        )) as { requested?: unknown; remainingMs?: unknown } | null
        if (raw?.requested !== false || raw.remainingMs !== 0)
          throw new Error('Release unconfirmed.')
        this.update(unconfirmed ? 'unconfirmed' : 'shared')
      } catch {
        this.update('unconfirmed')
      }
    })()
    return this.closing
  }
}

export function conversationPreference(accountId: number, value?: boolean) {
  try {
    const key = 'serendipity:dedicated-conversation:' + accountId
    if (value !== undefined) window.localStorage.setItem(key, value ? '1' : '0')
    return window.localStorage.getItem(key) === '1'
  } catch {
    return value ?? false
  }
}
