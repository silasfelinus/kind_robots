import type { OnlineMatch } from './onlineMatchService'

/** Erase the deleted account from shared history without erasing other players'
 * completed games. A live match ends rather than silently transferring a turn.
 * A match with no surviving human belongs only to the account being purged.
 */
export function removeOnlineMatchMember(
  match: OnlineMatch,
  userId: number,
): OnlineMatch | null {
  const seat = match.config.seats.find(
    (entry) => entry.kind === 'human' && entry.userId === userId,
  )
  if (!seat) throw new Error('Online match membership mismatch.')
  const remaining = match.config.seats.flatMap((entry) =>
    entry.kind === 'human' && entry.userId !== userId ? [entry.userId] : [],
  )
  if (!remaining.length) return null
  const config = {
    ...match.config,
    seats: match.config.seats.map((entry) =>
      entry.id === seat.id ? { id: seat.id, kind: 'cpu' as const } : entry,
    ),
  }
  const live = match.status === 'playing' || match.status === 'lobby'
  return {
    ...match,
    config,
    owner: match.owner === userId ? remaining[0]! : match.owner,
    accepted: match.accepted.filter((id) => id !== userId),
    record: match.record ? { ...match.record, config } : null,
    status: live ? 'resigned' : match.status,
    resignedSeat: live ? seat.id : match.resignedSeat,
  }
}
