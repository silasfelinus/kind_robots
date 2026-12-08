import {
  competitiveRulesFor,
  type DelveCommand,
  type DelveState,
} from './deckbuilding/competitiveDelve'
import type { MatchRecord } from '../multiplayer/match'

export type RecordBucket = 'cpu-2' | 'cpu-3' | 'cpu-4' | 'online'
export type MatchOutcome = 'win' | 'loss' | 'tie'
export interface MatchReceipt {
  id: string
  owner: number
  bucket: RecordBucket
  outcome: MatchOutcome
  renown: number | null
  bossKills: number | null
}
export const RECORD_BUCKETS: readonly RecordBucket[] = [
  'cpu-2',
  'cpu-3',
  'cpu-4',
  'online',
]
export const bucketLabel = (bucket: RecordBucket) =>
  bucket === 'online' ? 'Online' : 'CPU · ' + bucket.slice(-1) + ' seats'

const object = (value: unknown): Record<string, unknown> =>
  value && typeof value === 'object' && !Array.isArray(value)
    ? (value as Record<string, unknown>)
    : {}
const count = (value: unknown): value is number =>
  typeof value === 'number' && Number.isSafeInteger(value) && value >= 0
const idValid = (id: unknown): id is string =>
  typeof id === 'string' && /^[a-zA-Z0-9_-]{1,128}$/.test(id)
const receiptKey = (receipt: MatchReceipt) =>
  receipt.owner + ':' + receipt.bucket + ':' + receipt.id

export function readMatchReceipts(raw: unknown): MatchReceipt[] {
  if (!Array.isArray(raw)) return []
  const entries = new Map<string, MatchReceipt>()
  for (const item of raw) {
    const row = object(item)
    if (
      !idValid(row.id) ||
      !count(row.owner) ||
      row.owner === 0 ||
      !RECORD_BUCKETS.includes(row.bucket as RecordBucket) ||
      !['win', 'loss', 'tie'].includes(String(row.outcome)) ||
      !(row.renown === null || count(row.renown)) ||
      !(row.bossKills === null || count(row.bossKills))
    )
      continue
    const receipt: MatchReceipt = {
      id: row.id,
      owner: row.owner,
      bucket: row.bucket as RecordBucket,
      outcome: row.outcome as MatchOutcome,
      renown: row.renown as number | null,
      bossKills: row.bossKills as number | null,
    }
    entries.set(receiptKey(receipt), receipt)
  }
  return [...entries.values()]
}

export function mergeMatchReceipts(current: unknown, incoming: unknown) {
  return readMatchReceipts([
    ...readMatchReceipts(current),
    ...readMatchReceipts(incoming),
  ])
}

/** Server-derived, terminal-only stats; no hidden cards or other accounts. */
export function completedMatchStats(
  result: unknown,
  board: unknown,
  seatId: string,
) {
  const winners = object(result).winners
  if (
    !Array.isArray(winners) ||
    !winners.length ||
    !winners.every((winner) => typeof winner === 'string')
  )
    return null
  const scores = object(result).scores
  const score = Array.isArray(scores)
    ? scores.map(object).find((entry) => entry.id === seatId)
    : undefined
  if (!score) return null
  const crews = object(object(board).resultDetails).crews
  const crew = Array.isArray(crews)
    ? crews.map(object).find((entry) => entry.id === seatId)
    : undefined
  const outcome: MatchOutcome = winners.includes(seatId)
    ? winners.length > 1
      ? 'tie'
      : 'win'
    : 'loss'
  return {
    outcome,
    renown: count(score.renown) ? score.renown : null,
    bossKills:
      object(board).trophies && count(crew?.bossKills) ? crew.bossKills : null,
  }
}

export function cpuMatchReceipt(
  raw: unknown,
  owner: number,
): MatchReceipt | null {
  const record = raw as MatchRecord<DelveState, DelveCommand> | null
  if (!record?.config || !record.state?.finished || !idValid(record.config.id))
    return null
  const seats = record.config.seats
  if (
    !Array.isArray(seats) ||
    ![2, 3, 4].includes(seats.length) ||
    seats[0]?.kind !== 'human' ||
    seats[0].id !== 'human' ||
    seats[0].userId !== owner ||
    seats.slice(1).some((seat) => seat.kind !== 'cpu')
  )
    return null
  try {
    const rules = competitiveRulesFor(record.config)
    const stats = completedMatchStats(
      rules.terminalResult(record.state),
      rules.playerView(record.state, 'human'),
      'human',
    )
    return stats
      ? {
          id: record.config.id,
          owner,
          bucket: ('cpu-' + seats.length) as RecordBucket,
          ...stats,
        }
      : null
  } catch {
    return null
  }
}

export function onlineMatchReceipt(
  raw: unknown,
  owner: number,
): MatchReceipt | null {
  const row = object(raw)
  if (
    row.game !== 'deepheart' ||
    row.status !== 'finished' ||
    !idValid(row.id) ||
    typeof row.seatId !== 'string' ||
    !/^seat-[0-3]$/.test(row.seatId)
  )
    return null
  const stats =
    row.completedStats ?? completedMatchStats(row.result, row.board, row.seatId)
  return (
    readMatchReceipts([
      { ...object(stats), id: row.id, owner, bucket: 'online' },
    ])[0] ?? null
  )
}

export function matchRecord(
  raw: unknown,
  owner: number | null,
  bucket: RecordBucket,
) {
  const rows = readMatchReceipts(raw).filter(
    (receipt) => receipt.owner === owner && receipt.bucket === bucket,
  )
  const renown = rows.flatMap((row) =>
    row.renown === null ? [] : [row.renown],
  )
  const boss = rows.flatMap((row) =>
    row.bossKills === null ? [] : [row.bossKills],
  )
  return {
    wins: rows.filter((row) => row.outcome === 'win').length,
    losses: rows.filter((row) => row.outcome === 'loss').length,
    ties: rows.filter((row) => row.outcome === 'tie').length,
    bestRenown: renown.length ? Math.max(...renown) : null,
    bossKills: boss.length ? boss.reduce((sum, kills) => sum + kills, 0) : null,
  }
}

export function recordLabel(record: ReturnType<typeof matchRecord>) {
  return record.wins + ' W · ' + record.losses + ' L · ' + record.ties + ' T'
}
