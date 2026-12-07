import type { OnlineMatchView } from '../../multiplayer/onlineClient'
import {
  SPACE_COUCH_RULES,
  type ExpeditionResult,
  type ExpeditionView,
} from './expeditionMatch'
import type { ExpeditionCommand } from './expeditionRules'

export function expeditionOnlineView(remote: OnlineMatchView | null) {
  if (
    !remote ||
    remote.game !== 'game-of-captains' ||
    (remote.status !== 'playing' && remote.status !== 'finished') ||
    !remote.board ||
    typeof remote.board !== 'object'
  )
    return null
  const board = remote.board as ExpeditionView
  if (board.viewer !== remote.seatId || !Array.isArray(board.couches))
    return null
  const legalActions = remote.legalActions.filter(
    (action) => SPACE_COUCH_RULES.commandKey(action) !== null,
  ) as ExpeditionCommand[]
  return {
    matchId: remote.id,
    seatId: remote.seatId,
    revision: remote.revision,
    status: remote.turn,
    board,
    legalActions,
    result: remote.result as ExpeditionResult | null,
  }
}
