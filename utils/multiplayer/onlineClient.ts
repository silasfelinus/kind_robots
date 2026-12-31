import type { PublicActionRecap } from './match'

export type OnlineGame = 'game-of-captains' | 'deepheart' | 'bog-witch'
export type OnlineMatchStatus = 'lobby' | 'playing' | 'finished' | 'resigned'
export type OnlineTurn = 'invited' | 'your-turn' | 'waiting' | 'finished'

export interface OnlineMatchSummary {
  id: string
  game: OnlineGame
  storageRevision: number
  revision: number
  status: OnlineMatchStatus
  seatId: string
  owner: boolean
  accepted: boolean
  seats: { id: string; kind: 'human' | 'cpu'; accepted: boolean }[]
  missedActions: number
  recap: {
    revision: number
    seatId: string
    outcome: PublicActionRecap | null
  }[]
  recapOmitted: number
  turn: OnlineTurn
  resignedSeat: string | null
}

export interface OnlineMatchView extends OnlineMatchSummary {
  board: unknown
  legalActions: Record<string, unknown>[]
  result: unknown
}

export interface OnlineMatchFriend {
  id: number
  username: string
  avatarImage: string | null
}

export interface OnlineCommand {
  action: 'command'
  id: string
  expectedRevision: number
  requestId: string
  command: Record<string, unknown>
}

export function selectOnlineCommand(
  view: OnlineMatchView,
  revision: number,
  choice: number,
  requestId: string,
): OnlineCommand | null {
  if (
    view.status !== 'playing' ||
    view.turn !== 'your-turn' ||
    view.revision !== revision ||
    !Number.isInteger(choice) ||
    choice < 0 ||
    !view.legalActions[choice]
  )
    return null
  return {
    action: 'command',
    id: view.id,
    expectedRevision: revision,
    requestId,
    command: view.legalActions[choice]!,
  }
}

export function onlineMatchQuery(id: string, since: number) {
  return '?id=' + encodeURIComponent(id) + '&since=' + since
}

export function summarizeOnlineMatch(
  view: OnlineMatchView,
): OnlineMatchSummary {
  const { board, legalActions, result, ...summary } = view
  void board
  void legalActions
  void result
  return summary
}
