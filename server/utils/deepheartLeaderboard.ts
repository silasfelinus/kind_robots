import type { OnlineMatch } from './onlineMatchService'
import {
  competitiveRulesFor,
  type DelveState,
} from '../../utils/deepheart/deckbuilding/competitiveDelve'

type Tally = {
  wins: number
  losses: number
  ties: number
  bestRenown: number | null
}

export type DeepheartRankScope = 'global' | 'friends'
export type DeepheartRankMetric = 'wins' | 'winRate' | 'bestRenown'

export function deepheartLeaderboardTally(
  totals: Map<number, Tally>,
  match: OnlineMatch,
  members: ReadonlySet<number>,
) {
  if (
    match.game !== 'deepheart' ||
    match.status !== 'finished' ||
    !match.record ||
    match.record.config.id !== match.id ||
    match.record.config.game !== match.game ||
    match.record.config.contentVersion !== match.config.contentVersion ||
    match.record.config.rulesVersion !== match.config.rulesVersion
  )
    return
  try {
    const rules = competitiveRulesFor(match.config)
    const result = rules.terminalResult(match.record.state as DelveState)
    if (!result?.winners.length) return
    for (const seat of match.config.seats) {
      if (
        seat.kind !== 'human' ||
        !members.has(seat.userId) ||
        !match.accepted.includes(seat.userId)
      )
        continue
      const score = result.scores.find((entry) => entry.id === seat.id)
      if (!score) continue
      const tally = totals.get(seat.userId) ?? {
        wins: 0,
        losses: 0,
        ties: 0,
        bestRenown: null,
      }
      if (!result.winners.includes(seat.id)) tally.losses++
      else if (result.winners.length > 1) tally.ties++
      else tally.wins++
      if (
        typeof score.renown === 'number' &&
        Number.isSafeInteger(score.renown) &&
        score.renown >= 0
      )
        tally.bestRenown = Math.max(tally.bestRenown ?? 0, score.renown)
      totals.set(seat.userId, tally)
    }
  } catch {
    // Unsupported historical content or corrupt snapshots are not rankable.
  }
}

export function rankDeepheartLeaderboard(
  totals: ReadonlyMap<number, Tally>,
  names: ReadonlyMap<number, string>,
  metric: DeepheartRankMetric,
  skip: number,
  take: number,
) {
  const entries = [...totals].flatMap(([id, tally]) => {
    const username = names.get(id)
    if (!username) return []
    const matches = tally.wins + tally.losses + tally.ties
    if (!matches) return []
    return [{ id, username, ...tally, matches, winRate: tally.wins / matches }]
  })
  const value = (row: (typeof entries)[number]) =>
    metric === 'bestRenown' ? (row.bestRenown ?? -1) : row[metric]
  entries.sort(
    (a, b) =>
      value(b) - value(a) ||
      b.wins - a.wins ||
      b.matches - a.matches ||
      a.id - b.id,
  )
  return {
    data: entries
      .slice(skip, skip + take)
      .map(({ id: _id, ...row }, index) => ({
        rank: skip + index + 1,
        ...row,
      })),
    total: entries.length,
    skip,
    take,
  }
}
