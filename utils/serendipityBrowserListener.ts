// Browser side of the Serendipity relay-owned microphone lease
// (serendipity-voice src/listener-lease.ts). One exclusive, expiring owner per
// runtime is shared by the browser and the native Windows client. The browser
// must acquire before opening a microphone, renew while listening, stop locally
// before expiry, send recognized speech only through the leased route and
// release only after recognition has stopped. It never takes over or reacquires
// on its own.

export const LEASE_RENEW_MS = 4000
export const LEASE_MAX_MS = 15000
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i

export type LeaseGrant = {
  leaseId: string
  source: 'browser'
  remainingMs: number
  bootId: string
}

export type LeaseIdentity = {
  clientId: string
  source: 'browser'
  leaseId: string
}

export class LeaseRequestError extends Error {
  constructor(
    readonly status: number,
    message: string,
  ) {
    super(message)
  }
}

// POSTs JSON to the authenticated loopback relay and returns parsed JSON, or
// throws LeaseRequestError with the HTTP status.
export type LeaseTransport = (
  path: string,
  payload: Record<string, unknown>,
  signal: AbortSignal,
) => Promise<unknown>

export type LeaseClock = {
  now: () => number
  setTimer: (run: () => void, ms: number) => unknown
  clearTimer: (handle: unknown) => void
}

export const browserClock: LeaseClock = {
  now: () => performance.now(),
  setTimer: (run, ms) => setTimeout(run, ms),
  clearTimer: (handle) => clearTimeout(handle as ReturnType<typeof setTimeout>),
}

// Measured from the start of the request, never from the reply, so a slow
// reply cannot buy extra listening time.
export function safeDeadline(started: number, remainingMs: number): number {
  if (
    !Number.isFinite(remainingMs) ||
    remainingMs <= 1000 ||
    remainingMs > LEASE_MAX_MS
  )
    throw new Error('Invalid microphone lease duration.')
  return started + remainingMs - 1000
}

export function parseGrant(raw: unknown, bootId: string): LeaseGrant {
  const data = (raw ?? {}) as Record<string, unknown>
  if (
    typeof data.leaseId !== 'string' ||
    !UUID.test(data.leaseId) ||
    data.source !== 'browser' ||
    typeof data.remainingMs !== 'number' ||
    typeof data.bootId !== 'string' ||
    data.bootId !== bootId
  )
    throw new Error('Invalid microphone lease grant.')
  return {
    leaseId: data.leaseId.toLowerCase(),
    source: 'browser',
    remainingMs: data.remainingMs,
    bootId: data.bootId,
  }
}

// Exact spoken wake prefix: "Serendipity" then a task. Natural punctuation
// after the wake word is accepted; anything else is ignored (no command).
export function wakeTask(transcript: string): string | null {
  const match = transcript.trim().match(/^serendipity(?:[\s,.:;!?-]+)(.+)$/i)
  const task = match?.[1]
    ?.trim()
    .replace(/[.!]+$/, '')
    .trim()
  if (!task || task.length > 1986) return null
  return task
}

export const WAKE_FOLLOWUP_MS = 7000

export type WakeResult =
  | { kind: 'ignored' }
  | { kind: 'armed'; until: number }
  | { kind: 'task'; task: string }

export class WakeFollowup {
  private until = 0

  clear() {
    this.until = 0
  }

  accept(transcript: string, now: number): WakeResult {
    const text = transcript.trim()
    if (/^serendipity[\s,.:;!?-]*$/i.test(text)) {
      this.until = now + WAKE_FOLLOWUP_MS
      return { kind: 'armed', until: this.until }
    }
    const direct = wakeTask(text)
    if (direct) {
      this.clear()
      return { kind: 'task', task: direct }
    }
    const armed = this.until > now
    this.clear()
    if (!armed) return { kind: 'ignored' }
    const task = text.replace(/[.!]+$/, '').trim()
    if (!task || task.length > 1986 || /^serendipity\b/i.test(task))
      return { kind: 'ignored' }
    return { kind: 'task', task }
  }
}

function timeoutSignal(ms: number, parent?: AbortSignal): AbortSignal {
  const controller = new AbortController()
  const handle = setTimeout(() => controller.abort(), ms)
  const forward = () => controller.abort()
  parent?.addEventListener('abort', forward, { once: true })
  controller.signal.addEventListener('abort', () => {
    clearTimeout(handle)
    parent?.removeEventListener('abort', forward)
  })
  return controller.signal
}

export class BrowserListenerLease {
  private deadline: number
  private renewTimer: unknown = null
  private expiryTimer: unknown = null
  private lostReason: string | null = null
  private ended = false
  private readonly stopController = new AbortController()
  private readonly lostHandlers: Array<(reason: string) => void> = []

  private constructor(
    private readonly transport: LeaseTransport,
    private readonly clock: LeaseClock,
    readonly identity: LeaseIdentity,
    readonly bootId: string,
    grant: LeaseGrant,
    started: number,
  ) {
    this.deadline = safeDeadline(started, grant.remainingMs)
    this.armExpiry()
    this.scheduleRenew()
  }

  static async acquire(
    transport: LeaseTransport,
    bootId: string,
    clock: LeaseClock = browserClock,
    clientId: string = crypto.randomUUID(),
  ): Promise<BrowserListenerLease> {
    const started = clock.now()
    const raw = await transport(
      '/api/listening/acquire',
      { clientId, source: 'browser' },
      timeoutSignal(4000),
    )
    const grant = parseGrant(raw, bootId)
    const lease = new BrowserListenerLease(
      transport,
      clock,
      {
        clientId: clientId.toLowerCase(),
        source: 'browser',
        leaseId: grant.leaseId,
      },
      bootId,
      grant,
      started,
    )
    if (!lease.valid) {
      await lease.end()
      throw new Error('Microphone grant expired before listening started.')
    }
    return lease
  }

  get valid(): boolean {
    return (
      !this.ended &&
      this.lostReason === null &&
      this.clock.now() < this.deadline
    )
  }

  get lost(): string | null {
    return this.lostReason
  }

  onLost(handler: (reason: string) => void): void {
    if (this.lostReason !== null) handler(this.lostReason)
    else this.lostHandlers.push(handler)
  }

  private markLost(reason: string): void {
    if (this.lostReason !== null) return
    this.lostReason = reason
    this.clock.clearTimer(this.renewTimer)
    this.clock.clearTimer(this.expiryTimer)
    this.renewTimer = null
    this.expiryTimer = null
    for (const handler of this.lostHandlers.splice(0)) handler(reason)
  }

  private armExpiry(): void {
    this.clock.clearTimer(this.expiryTimer)
    const wait = Math.max(0, this.deadline - this.clock.now())
    this.expiryTimer = this.clock.setTimer(
      () => this.markLost('Microphone lease expired.'),
      wait,
    )
  }

  private scheduleRenew(): void {
    this.renewTimer = this.clock.setTimer(
      () => void this.renew(),
      LEASE_RENEW_MS,
    )
  }

  private async renew(): Promise<void> {
    if (!this.valid) return
    const started = this.clock.now()
    try {
      const raw = await this.transport(
        '/api/listening/renew',
        { ...this.identity },
        timeoutSignal(3000, this.stopController.signal),
      )
      if (!this.valid) return
      const grant = parseGrant(raw, this.bootId)
      if (grant.leaseId !== this.identity.leaseId)
        throw new Error('Lease identity changed.')
      this.deadline = safeDeadline(started, grant.remainingMs)
      this.armExpiry()
      this.scheduleRenew()
    } catch {
      // Network, authorization, restart or contention: fail closed. Never
      // reacquire automatically.
      if (!this.ended) this.markLost('Microphone ownership lost.')
    }
  }

  // Sends recognized speech through the leased relay route. The relay rejects
  // it unless this exact client, source and lease still own the microphone.
  async send(
    text: string,
  ): Promise<{ spokenText: string; transcriptText: string }> {
    if (!this.valid) throw new Error('Microphone ownership lost.')
    const raw = (await this.transport(
      '/api/listening/command',
      {
        ...this.identity,
        text,
        requestId: crypto.randomUUID(),
        createdAt: Date.now(),
      },
      timeoutSignal(10000, this.stopController.signal),
    )) as Record<string, unknown> | null
    if (
      typeof raw?.spokenText !== 'string' ||
      typeof raw?.transcriptText !== 'string'
    )
      throw new Error('No valid command receipt.')
    return { spokenText: raw.spokenText, transcriptText: raw.transcriptText }
  }

  // Call only after recognition has stopped. Releases this exact lease once.
  async end(): Promise<void> {
    if (this.ended) return
    this.ended = true
    this.markLost('Listening paused.')
    this.stopController.abort()
    try {
      await this.transport(
        '/api/listening/release',
        { ...this.identity },
        timeoutSignal(3000),
      )
    } catch {
      // The relay expires this exact lease; never release another owner.
    }
  }
}
