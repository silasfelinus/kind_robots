// /utils/arcade/leaderboard.ts
//
// Global leaderboard helpers shared by the arcade store, the hall and the
// contract test (conductor kr-arcade). Pure: no storage, no network.

/** A score that could not reach the server yet; it waits in this browser. */
export type PendingArcadeScore = {
  /** Negative, so it never collides with a server row id. */
  id: number
  game: string
  initials: string
  score: number
  level: number
  createdAt: string
}

/** One cabinet's slice of the hall of fame. */
export type HallOfFameEntry = {
  slug: string
  top: Array<{
    initials: string
    score: number
    level: number
    username: string | null
  }>
  todayBest: { initials: string; score: number; username: string | null } | null
  plays: number
}

/** Unowned legacy scores stay guest-only; never attribute them to an account. */
export function pendingScoreStorageKey(owner: number | null): string {
  return owner === null
    ? 'kr-arcade-pending'
    : `kr-arcade-pending-${owner}`
}

/** An optional expectation guards attribution, never grants identity. */
export function scoreAccountMatches(
  expected: unknown,
  authenticated: number | null,
): boolean {
  return expected === undefined || expected === authenticated
}

/** Most pending scores kept per player on a device; the oldest drop off first. */
export const MAX_PENDING_SCORES = 25

/** Uploads per flush: stays under the server's 6-per-minute rate limit. */
export const PENDING_FLUSH_BATCH = 5

/**
 * Should a failed submission wait and retry? Yes when the server could not be
 * reached or was busy (no status, 408, 429, 5xx); no when it answered and
 * rejected the score (400, 404, 422...), which retrying would never change.
 */
export function shouldRetryScore(status: number | undefined): boolean {
  if (status === undefined || status === 0) return true
  if (status === 408 || status === 429) return true
  return status >= 500
}

/** Add a score to the pending queue, newest last, capped. */
export function enqueuePending(
  queue: PendingArcadeScore[],
  entry: PendingArcadeScore,
): PendingArcadeScore[] {
  const next = [...queue.filter((row) => row.id !== entry.id), entry]
  return next.slice(-MAX_PENDING_SCORES)
}

/** Keep only well-formed pending rows (storage can hold anything). */
export function sanitizePending(value: unknown): PendingArcadeScore[] {
  if (!Array.isArray(value)) return []
  return value
    .filter(
      (row): row is PendingArcadeScore =>
        !!row &&
        typeof row === 'object' &&
        typeof (row as PendingArcadeScore).id === 'number' &&
        typeof (row as PendingArcadeScore).game === 'string' &&
        typeof (row as PendingArcadeScore).initials === 'string' &&
        typeof (row as PendingArcadeScore).score === 'number' &&
        typeof (row as PendingArcadeScore).level === 'number' &&
        typeof (row as PendingArcadeScore).createdAt === 'string',
    )
    .slice(-MAX_PENDING_SCORES)
}

/**
 * Default initials for a signed-in player who has never saved any: the first
 * three letters or digits of their username, padded with A. Returns null when
 * the username has no letters or digits to use.
 */
export function initialsFromUsername(
  username: string | null | undefined,
): string | null {
  const letters = (username ?? '').toUpperCase().replace(/[^A-Z0-9]/g, '')
  if (!letters) return null
  return letters.slice(0, 3).padEnd(3, 'A')
}

/** "1,234" style score with the initials, for compact hall labels. */
export function formatChampion(
  entry:
    | { initials: string; score: number; username?: string | null }
    | null
    | undefined,
): string {
  if (!entry) return ''
  const who = entry.username
    ? `${entry.initials} (${entry.username})`
    : entry.initials
  return `${who} ${entry.score.toLocaleString('en-US')}`
}

export type SpectrumRankedMode = 'story' | 'classic'

export function spectrumBoardKey(mode: SpectrumRankedMode): string {
  return `superkate-spectrum-${mode}`
}

export function spectrumRankedBoard(
  mode: SpectrumRankedMode,
  startStage: number,
): string | null {
  return mode === 'classic' || startStage === 1 ? spectrumBoardKey(mode) : null
}

/** Daily Wall uses a UTC date in its board key so late/offline uploads stay on the right day. */
export function brickDailyDate(now = new Date()): string {
  return now.toISOString().slice(0, 10)
}
export function brickDailyBoard(day: string): string {
  return `brick-bloom-daily-${day}`
}
export function isBrickDailyDate(day: unknown): day is string {
  if (typeof day !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(day)) return false
  const d = new Date(day + 'T00:00:00Z')
  return Number.isFinite(d.getTime()) && brickDailyDate(d) === day
}
export function isBrickDailyBoard(key: string): boolean {
  const prefix = 'brick-bloom-daily-'
  return key.startsWith(prefix) && isBrickDailyDate(key.slice(prefix.length))
}

export function hedgeDailyBoard(day: string): string {
  return 'hedgehog-crossing-daily-' + day
}
export function isHedgeDailyBoard(key: string): boolean {
  const prefix = 'hedgehog-crossing-daily-'
  return key.startsWith(prefix) && isBrickDailyDate(key.slice(prefix.length))
}

export function gloomDailyBoard(day: string): string {
  return 'gloom-invaders-daily-' + day
}
export function isGloomDailyBoard(key: string): boolean {
  const prefix = 'gloom-invaders-daily-'
  return key.startsWith(prefix) && isBrickDailyDate(key.slice(prefix.length))
}

export function quiltDailyBoard(day: string): string {
  return 'quilt-quest-daily-' + day
}
export function isQuiltDailyBoard(key: string): boolean {
  const prefix = 'quilt-quest-daily-'
  return key.startsWith(prefix) && isBrickDailyDate(key.slice(prefix.length))
}
