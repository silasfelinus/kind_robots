import type { OnlineMatchView } from '../multiplayer/onlineClient'
import { bogCommandKey } from './online'
import type { Move } from './types'
import type { MatchView } from './view'

/** The shared board is already filtered by the server for this seat. */
export function bogOnlineBoard(view: OnlineMatchView | null): MatchView | null {
  if (view?.game !== 'bog-witch' || !view.board) return null
  const board = view.board as MatchView
  return Array.isArray(board.witches) &&
    Number.isInteger(board.seat) &&
    board.witches[board.seat] &&
    view.seatId === 'seat-' + board.seat
    ? board
    : null
}

export function bogOnlineMoves(view: OnlineMatchView | null): Move[] {
  if (
    !bogOnlineBoard(view) ||
    view?.status !== 'playing' ||
    view.turn !== 'your-turn'
  )
    return []
  return view.legalActions.filter(
    (move): move is Record<string, unknown> & Move =>
      bogCommandKey(move) !== null,
  )
}

/** Select the exact server-issued command (including familiar release). */
export function bogOnlineChoice(view: OnlineMatchView, move: Move): number {
  if (!bogOnlineMoves(view).length) return -1
  const key = bogCommandKey(move)
  return key === null
    ? -1
    : view.legalActions.findIndex((action) => bogCommandKey(action) === key)
}
