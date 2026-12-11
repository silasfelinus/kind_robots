// Daily Dream Studio queue: Pacific-day scheduling, fair owner ordering,
// bounded daily capacity, ETA estimates, leases and retry backoff, explicit
// provider routing and the structured pitch result contract.
//
// Prisma-free so utils/scripts/verifyDailyDreamQueue.test.ts can exercise it
// directly. The server never calls a text provider itself: agent and local
// workers pull work through the claim routes, so there is no code path that
// could silently fall back to a paid provider.

import type { DailyDreamRequestStatus } from './dailyDreamLifecycle'

export const DAILY_DREAM_TIME_ZONE = 'America/Los_Angeles'
export const DAILY_DREAM_PROVIDERS = ['agent', 'local'] as const
export type DailyDreamProvider = (typeof DAILY_DREAM_PROVIDERS)[number]

export const DAILY_DREAM_STAGES = ['pitch', 'create'] as const
export type DailyDreamStage = (typeof DAILY_DREAM_STAGES)[number]

/** Where each stage waits, and the worker-owned state a claim moves it to. */
export const DAILY_DREAM_STAGE_STATUS: Record<
  DailyDreamStage,
  { queued: DailyDreamRequestStatus; claimed: DailyDreamRequestStatus }
> = {
  pitch: { queued: 'QUEUED', claimed: 'PITCHING' },
  create: { queued: 'QUEUED_FOR_CREATION', claimed: 'MATERIALIZING' },
}

/** Requests each stage may start per Pacific day, across all owners. */
export const DAILY_DREAM_DAILY_CAPACITY: Record<DailyDreamStage, number> = {
  pitch: 24,
  create: 12,
}

export const DAILY_DREAM_LEASE_MINUTES = 15
export const DAILY_DREAM_MAX_ATTEMPTS = 3
/** Delay before attempt n+1, indexed by attempts already made. */
export const DAILY_DREAM_RETRY_MINUTES = [5, 30, 120] as const
export const DAILY_DREAM_UNAVAILABLE_RETRY_MINUTES = 30

/** A local worker that has not polled this recently is unavailable. */
export const DAILY_DREAM_LOCAL_WORKER_FRESH_MINUTES = 30
/** Agent workers run on a schedule, so allow a full day between polls. */
export const DAILY_DREAM_AGENT_WORKER_FRESH_MINUTES = 26 * 60

export const DAILY_DREAM_PITCH_TITLE_MAX = 160
export const DAILY_DREAM_PITCH_BODY_MAX = 4000

export function isDailyDreamProvider(
  value: unknown,
): value is DailyDreamProvider {
  return DAILY_DREAM_PROVIDERS.includes(value as DailyDreamProvider)
}

export function isDailyDreamStage(value: unknown): value is DailyDreamStage {
  return DAILY_DREAM_STAGES.includes(value as DailyDreamStage)
}

const pacificFormatter = new Intl.DateTimeFormat('en-CA', {
  timeZone: DAILY_DREAM_TIME_ZONE,
  year: 'numeric',
  month: '2-digit',
  day: '2-digit',
})

/** The Pacific calendar date (YYYY-MM-DD) of an instant; DST-safe. */
export function pacificDayKey(at: Date): string {
  const parts = Object.fromEntries(
    pacificFormatter
      .formatToParts(at)
      .filter((part) => part.type !== 'literal')
      .map((part) => [part.type, part.value]),
  )
  return `${parts.year}-${parts.month}-${parts.day}`
}

/** Calendar arithmetic on a day key, independent of clock changes. */
export function addPacificDays(dayKey: string, days: number): string {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(dayKey)
  if (!match) throw new Error('Invalid day key.')
  const date = new Date(
    Date.UTC(Number(match[1]), Number(match[2]) - 1, Number(match[3]) + days),
  )
  return date.toISOString().slice(0, 10)
}

export type DailyDreamQueueItem = {
  id: number
  userId: number
  queuePosition: number
  submittedAt: Date | string | null
}

function submittedTime(item: DailyDreamQueueItem): number {
  if (!item.submittedAt) return Number.MAX_SAFE_INTEGER
  const time = new Date(item.submittedAt).getTime()
  return Number.isFinite(time) ? time : Number.MAX_SAFE_INTEGER
}

/**
 * Fair order: each owner's own requests keep their queuePosition order, and
 * owners take turns, one request each per round, starting with whoever has
 * waited longest. One prolific owner can never push everyone else back.
 */
export function fairDailyDreamOrder<T extends DailyDreamQueueItem>(
  items: readonly T[],
): T[] {
  const byOwner = new Map<number, T[]>()
  for (const item of items) {
    const list = byOwner.get(item.userId) ?? []
    list.push(item)
    byOwner.set(item.userId, list)
  }
  const lanes = [...byOwner.values()].map((list) =>
    [...list].sort(
      (a, b) =>
        a.queuePosition - b.queuePosition ||
        submittedTime(a) - submittedTime(b) ||
        a.id - b.id,
    ),
  )
  lanes.sort((a, b) => {
    const oldestA = Math.min(...a.map(submittedTime))
    const oldestB = Math.min(...b.map(submittedTime))
    return oldestA - oldestB || a[0]!.userId - b[0]!.userId
  })
  const ordered: T[] = []
  for (let round = 0; ordered.length < items.length; round++) {
    for (const lane of lanes) {
      const item = lane[round]
      if (item) ordered.push(item)
    }
  }
  return ordered
}

/**
 * Estimated Pacific start day for each ordered request: today's remaining
 * capacity first, then a full day's capacity per following day. An estimate,
 * not a promise; it moves as owners reorder, cancel or select pitches.
 */
export function dailyDreamEtas(
  ordered: readonly { id: number }[],
  options: { todayKey: string; capacity: number; usedToday: number },
): Map<number, string> {
  const capacity = Math.max(1, Math.floor(options.capacity))
  const etas = new Map<number, string>()
  let day = 0
  let used = Math.max(0, Math.floor(options.usedToday))
  for (const item of ordered) {
    while (used >= capacity) {
      day += 1
      used = 0
    }
    etas.set(item.id, addPacificDays(options.todayKey, day))
    used += 1
  }
  return etas
}

/** Backoff after a failed attempt, or null once retries are exhausted. */
export function dailyDreamRetryDelayMinutes(attempts: number): number | null {
  if (attempts >= DAILY_DREAM_MAX_ATTEMPTS) return null
  return DAILY_DREAM_RETRY_MINUTES[Math.max(0, attempts - 1)] ?? 120
}

export type DailyDreamProviderState =
  'READY' | 'WAITING_FOR_WORKER' | 'WAITING_FOR_GPU' | 'PROVIDER_UNAVAILABLE'

/**
 * What the owner sees about the provider they chose. Unavailable is not
 * failed: the request waits until the provider returns or the owner
 * explicitly reroutes it. Nothing is ever rerouted automatically.
 */
export function dailyDreamProviderState(input: {
  provider: DailyDreamProvider
  lastWorkerSeenAt: Date | null
  now: Date
  gpuBusy: boolean
}): DailyDreamProviderState {
  const ageMinutes = input.lastWorkerSeenAt
    ? (input.now.getTime() - input.lastWorkerSeenAt.getTime()) / 60_000
    : Number.POSITIVE_INFINITY
  if (input.provider === 'agent') {
    return ageMinutes <= DAILY_DREAM_AGENT_WORKER_FRESH_MINUTES
      ? 'READY'
      : 'WAITING_FOR_WORKER'
  }
  if (ageMinutes > DAILY_DREAM_LOCAL_WORKER_FRESH_MINUTES) {
    return 'PROVIDER_UNAVAILABLE'
  }
  return input.gpuBusy ? 'WAITING_FOR_GPU' : 'READY'
}

export type DailyDreamPitchResult = {
  outputs: { key: string; pitches: { title: string; body: string }[] }[]
}

function strictRecord(value: unknown, keys: string[]): Record<string, unknown> {
  if (!value || typeof value !== 'object' || Array.isArray(value)) {
    throw new Error('Expected an object.')
  }
  const record = value as Record<string, unknown>
  if (Object.keys(record).some((key) => !keys.includes(key))) {
    throw new Error('Unexpected field in pitch result.')
  }
  return record
}

function boundedText(value: unknown, max: number, label: string): string {
  if (typeof value !== 'string') throw new Error(`${label} must be text.`)
  const text = value.trim()
  if (!text || [...text].length > max) {
    throw new Error(`${label} must be 1 to ${max} characters.`)
  }
  return text
}

/**
 * The structured result both agent and local workers must return for a pitch
 * claim: exactly pitchCount text-only concepts for every requested output
 * key, nothing else. Malformed output is rejected whole, never half-stored.
 */
export function normalizeDailyDreamPitchResult(
  value: unknown,
  expected: { outputKeys: readonly string[]; pitchCount: number },
): DailyDreamPitchResult {
  const result = strictRecord(value, ['outputs'])
  if (!Array.isArray(result.outputs)) {
    throw new Error('Pitch result needs an outputs list.')
  }
  const seen = new Set<string>()
  const outputs = result.outputs.map((raw) => {
    const output = strictRecord(raw, ['key', 'pitches'])
    if (
      typeof output.key !== 'string' ||
      !expected.outputKeys.includes(output.key)
    ) {
      throw new Error('Pitch result names an unknown output.')
    }
    if (seen.has(output.key))
      throw new Error('Duplicate output in pitch result.')
    seen.add(output.key)
    if (
      !Array.isArray(output.pitches) ||
      output.pitches.length !== expected.pitchCount
    ) {
      throw new Error(
        `Each output needs exactly ${expected.pitchCount} pitches.`,
      )
    }
    return {
      key: output.key,
      pitches: output.pitches.map((rawPitch) => {
        const pitch = strictRecord(rawPitch, ['title', 'body'])
        return {
          title: boundedText(
            pitch.title,
            DAILY_DREAM_PITCH_TITLE_MAX,
            'Pitch title',
          ),
          body: boundedText(
            pitch.body,
            DAILY_DREAM_PITCH_BODY_MAX,
            'Pitch body',
          ),
        }
      }),
    }
  })
  if (expected.outputKeys.some((key) => !seen.has(key))) {
    throw new Error('Pitch result is missing an output.')
  }
  return { outputs }
}

export function planDailyDreamPitchRound(
  value: unknown,
  expected: { outputKeys: readonly string[]; pitchCount: number },
  outputs: readonly {
    id: number
    outputKey: string
    status: string
    pitchRound: number
  }[],
) {
  if (expected.pitchCount < 1 || expected.pitchCount > 5) {
    throw new Error('This request does not need pitches.')
  }
  if (
    outputs.length !== expected.outputKeys.length ||
    outputs.some(
      (output) =>
        output.status !== 'PENDING' ||
        !Number.isInteger(output.pitchRound) ||
        output.pitchRound < 0 ||
        output.pitchRound >= 2147483647 ||
        !expected.outputKeys.includes(output.outputKey),
    ) ||
    new Set(outputs.map((output) => output.outputKey)).size !== outputs.length
  ) {
    throw new Error('Output state does not match the pitch request.')
  }
  const result = normalizeDailyDreamPitchResult(value, expected)
  const byKey = new Map(result.outputs.map((output) => [output.key, output]))
  return outputs.map((output) => ({
    outputId: output.id,
    round: output.pitchRound + 1,
    pitches: byKey.get(output.outputKey)!.pitches.map((pitch, index) => ({
      ...pitch,
      ordinal: index + 1,
    })),
  }))
}
