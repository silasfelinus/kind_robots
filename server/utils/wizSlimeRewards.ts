import { createHash, timingSafeEqual } from 'node:crypto'

const DAY = 86_400_000
const MAX_AGE = 2 * DAY
const DAILY_PACKS = 10
const UUID =
  /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i
export type RoundReceipt = {
  userId: number
  matchId: string
  round: number
  final: boolean
  completedAt: number
}
type Paid = { key: string; at: number; packs: number }

export function authenticWizReward(
  header: string | undefined,
  secret: string | undefined,
) {
  const token = header?.match(/^Bearer ([^\s]{32,256})$/i)?.[1]
  if (!secret || !/^\S{32,256}$/.test(secret) || !token) return false
  const digest = (s: string) => createHash('sha256').update(s).digest()
  return timingSafeEqual(digest(token), digest(secret))
}

export function parseRoundReceipt(
  raw: unknown,
  now: number,
): RoundReceipt | null {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return null
  const { userId, matchId, round, final, completedAt } =
    raw as Partial<RoundReceipt>
  if (
    Object.keys(raw).sort().join(',') !==
      'completedAt,final,matchId,round,userId' ||
    typeof userId !== 'number' ||
    !Number.isInteger(userId) ||
    userId < 1 ||
    userId === 10 ||
    userId > 0x7fffffff ||
    typeof matchId !== 'string' ||
    !UUID.test(matchId) ||
    typeof round !== 'number' ||
    !Number.isInteger(round) ||
    round < 1 ||
    round > 10_000 ||
    typeof final !== 'boolean' ||
    typeof completedAt !== 'number' ||
    !Number.isSafeInteger(completedAt) ||
    completedAt < now - MAX_AGE ||
    completedAt > now + 300_000
  )
    return null
  return { userId, matchId: matchId.toLowerCase(), round, final, completedAt }
}

export function creditWizReceipt(
  raw: unknown,
  receipt: RoundReceipt,
  now: number,
) {
  const saved = (raw as { wizRewardLedger?: unknown } | null)?.wizRewardLedger
  const ledger = (Array.isArray(saved) ? (saved as Paid[]) : []).filter(
    (p) =>
      p &&
      typeof p.key === 'string' &&
      Number.isSafeInteger(p.at) &&
      p.at >= now - MAX_AGE - DAY &&
      (p.packs === 1 || p.packs === 2),
  )
  const key = receipt.matchId + ':' + receipt.round
  if (ledger.some((p) => p.key === key)) return { awarded: 0, ledger }
  const day = Math.floor(receipt.completedAt / DAY)
  const paid = ledger.reduce(
    (n, p) => n + (Math.floor(p.at / DAY) === day ? p.packs : 0),
    0,
  )
  const awarded = Math.max(
    0,
    Math.min(DAILY_PACKS - paid, receipt.final ? 2 : 1),
  )
  return {
    awarded,
    ledger: awarded
      ? [...ledger, { key, at: receipt.completedAt, packs: awarded }]
      : ledger,
  }
}
