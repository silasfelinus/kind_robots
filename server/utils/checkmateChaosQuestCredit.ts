import { isCheckmateOnlineGame } from '../../utils/checkmateChaos/onlineDraft'
import type { OnlineMatch, ResolveRules } from './onlineMatchService'

// Credit comes from persisted matches, never client-submitted outcomes.
export function onlineChaosQuestCredit(
  match: OnlineMatch,
  userId: number,
  resolve: ResolveRules,
): { receipt: string; metrics: string[] } | null {
  if (
    !isCheckmateOnlineGame(match.game) ||
    match.status !== 'finished' ||
    match.agreedDraw ||
    !match.record ||
    userId === 10
  )
    return null
  const seat = match.config.seats.find(
    (entry) => entry.kind === 'human' && entry.userId === userId,
  )
  if (!seat) return null
  const rules = resolve(match.game, match.config)
  if (
    !rules ||
    rules.rulesVersion !== match.config.rulesVersion ||
    rules.contentVersion !== match.config.contentVersion
  )
    return null
  const result = rules.terminalResult(match.record.state) as {
    kind?: string
    winner?: number
  } | null
  if (!result || !['checkmate', 'draw'].includes(result.kind ?? ''))
    return null
  const turns = match.record.events.filter(
    (event) => (event.command as { kind?: string } | null)?.kind === 'turn',
  )
  if (
    turns.length < (result.kind === 'checkmate' ? 4 : 12) ||
    turns.filter((event) => event.seatId === seat.id).length < 2
  )
    return null
  const metrics = ['online-match-completed']
  if (
    result.kind === 'checkmate' &&
    result.winner === (seat.id === 'seat-0' ? 1 : -1)
  )
    metrics.push('online-checkmate')
  return { receipt: 'online:' + match.id, metrics }
}
