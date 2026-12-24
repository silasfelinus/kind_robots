import { createHash, timingSafeEqual } from 'node:crypto'

const DAY = 86_400_000
const MAX_AGE = 2 * DAY
const DAILY_MEAT = 100
const DAILY_PACKS = 1
const UUID =
  /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i
export type RoundReceipt = {
  userId: number
  matchId: string
  round: number
  final: boolean
  wonRound: boolean
  champion: boolean
  opponents: number
  roundWins: number
  completedAt: number
}
type Paid = { key: string; at: number; packs: number; meat: number }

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
  const {
    userId,
    matchId,
    round,
    final,
    completedAt,
    wonRound,
    champion,
    opponents,
    roundWins,
  } = raw as Partial<RoundReceipt>
  if (
    Object.keys(raw).sort().join(',') !==
      'champion,completedAt,final,matchId,opponents,round,roundWins,userId,wonRound' ||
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
    typeof wonRound !== 'boolean' ||
    typeof champion !== 'boolean' ||
    typeof opponents !== 'number' ||
    !Number.isInteger(opponents) ||
    opponents < 0 ||
    opponents > 7 ||
    typeof roundWins !== 'number' ||
    !Number.isInteger(roundWins) ||
    roundWins < 0 ||
    roundWins > round ||
    (wonRound && roundWins === 0) ||
    (champion && (!final || !wonRound || ![5, 10, 20].includes(roundWins))) ||
    typeof completedAt !== 'number' ||
    !Number.isSafeInteger(completedAt) ||
    completedAt < now - MAX_AGE ||
    completedAt > now + 300_000
  )
    return null
  return {
    userId,
    matchId: matchId.toLowerCase(),
    round,
    final,
    completedAt,
    wonRound,
    champion,
    opponents,
    roundWins,
  }
}

export type WizReward = { meat: number; packs: number }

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
      Number.isInteger(p.meat) &&
      p.meat >= 0 &&
      p.meat <= DAILY_MEAT &&
      Number.isInteger(p.packs) &&
      p.packs >= 0 &&
      p.packs <= DAILY_PACKS,
  )
  const key = receipt.matchId + ':' + receipt.round
  if (ledger.some((p) => p.key === key)) return { meat: 0, packs: 0, ledger }
  const day = Math.floor(receipt.completedAt / DAY)
  const paid = ledger.reduce(
    (sum, p) => {
      if (Math.floor(p.at / DAY) === day) {
        sum.meat += p.meat
        sum.packs += p.packs
      }
      return sum
    },
    { meat: 0, packs: 0 },
  )
  const bonus = receipt.champion
    ? Math.min(25, 5 + 2 * receipt.opponents + Math.min(10, receipt.round))
    : 0
  const rarePack =
    receipt.champion &&
    ((receipt.opponents >= 5 && receipt.roundWins >= 5) ||
      (receipt.opponents >= 3 && receipt.roundWins >= 10))
  const meat = Math.max(
    0,
    Math.min(DAILY_MEAT - paid.meat, 3 + (receipt.wonRound ? 3 : 0) + bonus),
  )
  const packs = Math.max(
    0,
    Math.min(DAILY_PACKS - paid.packs, rarePack ? 1 : 0),
  )
  return {
    meat,
    packs,
    ledger:
      meat || packs
        ? [...ledger, { key, at: receipt.completedAt, meat, packs }]
        : ledger,
  }
}
