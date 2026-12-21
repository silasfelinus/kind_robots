import type { PublicMove } from './publicMoveLog'
import type { MatchRules } from '../multiplayer/match'
import { CATALOG_VERSION } from './cards'
import { CHAOS_SCHEDULE, type ChaosCountdown } from './chaosClock'
import {
  canClaimDraw,
  claimDraw,
  createGame,
  initialPosition,
  legalMoves,
  playMove,
  toFen,
  type Game,
  type GameResult,
  type Move,
} from './chess'
import { chooseChessCpuMove, chooseSharedCpuTurn } from './cpu'
import {
  applySharedTurn,
  createSharedMatch,
  sharedTurns,
  sharedView,
  SHARED_POOL_VERSION,
  type SharedMatch,
  type SharedOutcome,
} from './sharedMatch'
import { createVariantState, type VariantState } from './variantTurns'
import type { CardInstance } from './legalTurns'
import type { Color } from './effectSlots'
import {
  commandKey,
  type OnlineDraftCommand,
  type OnlineDraftView,
} from './onlineDraft'

export type OnlinePublicMode = 'classic' | '960' | 'shared'
export type OnlineCheckmateCommand =
  | OnlineDraftCommand
  | { kind: 'claim-draw'; intendedMove?: Move }

type PublicState =
  | { mode: 'classic' | '960'; chess: Game }
  | { mode: 'shared'; shared: SharedMatch }

type PublicResult = GameResult | SharedOutcome
export type OnlinePublicBattleView = {
  phase: 'battle'
  mode: OnlinePublicMode
  match: {
    board: VariantState
    publicMoves?: PublicMove[]
    hand: CardInstance[]
    counts: Record<Color, { hand: number; deck: number }>
    result: PublicResult | null
    chaos?: ChaosCountdown
  }
}
export type OnlineCheckmateView = OnlineDraftView | OnlinePublicBattleView

function publicRulesFor(
  mode: OnlinePublicMode,
): MatchRules<
  PublicState,
  OnlineCheckmateCommand,
  OnlinePublicBattleView,
  PublicResult
> {
  function active(state: PublicState) {
    const result =
      state.mode === 'shared' ? state.shared.result : state.chess.result
    const turn =
      state.mode === 'shared'
        ? state.shared.board.position.t
        : state.chess.position.t
    return result ? [] : [turn === 1 ? 'seat-0' : 'seat-1']
  }
  return {
    game: 'checkmate-chaos-' + mode,
    rulesVersion: 'public-battle-1',
    contentVersion:
      mode === 'shared'
        ? String(CATALOG_VERSION) + ':' + SHARED_POOL_VERSION
        : 'orthodox-1',
    create(config) {
      if (
        config.seats.length !== 2 ||
        config.seats[0]?.id !== 'seat-0' ||
        config.seats[1]?.id !== 'seat-1' ||
        config.seats.some(
          (entry) => entry.kind === 'human' && entry.userId === 10,
        )
      )
        throw new Error('Two authenticated chess seats required')
      if (mode === 'shared')
        return {
          mode,
          shared: createSharedMatch({
            version: 1,
            catalogVersion: CATALOG_VERSION,
            poolVersion: SHARED_POOL_VERSION,
            initialFen: toFen(initialPosition('classic')),
            seed: config.seed,
            scenario: null,
            chaos: CHAOS_SCHEDULE,
          }),
        }
      return { mode, chess: createGame(initialPosition(mode, config.seed)) }
    },
    activeSeats: active,
    legalActions(state, seatId) {
      if (!active(state).includes(seatId)) return []
      if (state.mode === 'shared')
        return [...sharedTurns(state.shared)].map((turn) => ({
          kind: 'turn',
          turn,
        }))
      const moves = legalMoves(state.chess.position)
      const actions: OnlineCheckmateCommand[] = moves.map((move) => ({
        kind: 'turn',
        turn: { move },
      }))
      if (canClaimDraw(state.chess)) actions.push({ kind: 'claim-draw' })
      else
        for (const move of moves)
          if (canClaimDraw(state.chess, move))
            actions.push({ kind: 'claim-draw', intendedMove: move })
      return actions
    },
    commandKey,
    apply(state, seatId, command) {
      if (!active(state).includes(seatId)) throw new Error('Wrong seat')
      if (state.mode === 'shared' && command.kind === 'turn') {
        const { expectedPly, ...turn } = command.turn
        if (expectedPly === undefined)
          throw new Error('Missing shared revision')
        return {
          ...state,
          shared: applySharedTurn(state.shared, { ...turn, expectedPly }),
        }
      }
      if (state.mode !== 'shared') {
        if (command.kind === 'turn')
          return { ...state, chess: playMove(state.chess, command.turn.move) }
        if (command.kind === 'claim-draw')
          return {
            ...state,
            chess: claimDraw(state.chess, command.intendedMove),
          }
      }
      throw new Error('Wrong match action')
    },
    playerView(state, seatId) {
      if (seatId !== 'seat-0' && seatId !== 'seat-1')
        throw new Error('Wrong seat')
      const shared = state.mode === 'shared' ? sharedView(state.shared) : null
      const board =
        state.mode === 'shared'
          ? structuredClone(state.shared.board)
          : {
              ...createVariantState(structuredClone(state.chess.position)),
              ply: state.chess.history.length - 1,
            }
      const hand =
        shared?.row.filter((card): card is CardInstance => card !== null) ?? []
      const count = { hand: hand.length, deck: shared?.deckCount ?? 0 }
      return {
        phase: 'battle',
        mode: state.mode,
        match: {
          board,
          publicMoves:
            state.mode === 'shared'
              ? (shared?.publicMoves ?? [])
              : (state.chess.publicMoves ?? []).map((move) => ({ ...move })),
          hand,
          counts: { 1: { ...count }, [-1]: { ...count } },
          chaos: shared?.chaos,
          result:
            state.mode === 'shared' ? state.shared.result : state.chess.result,
        },
      }
    },
    terminalResult(state) {
      return state.mode === 'shared' ? state.shared.result : state.chess.result
    },
    cpuChoice(view, legal) {
      const move =
        view.mode === 'shared'
          ? chooseSharedCpuTurn(
              {
                board: view.match.board,
                result: null,
                row: view.match.hand,
                deckCount: view.match.counts[1].deck,
                discard: [],
                revision: view.match.board.ply,
                publicMoves: view.match.publicMoves ?? [],
                chaos: view.match.chaos,
              },
              'normal',
            )
          : (() => {
              const move = chooseChessCpuMove(
                { position: view.match.board.position, result: null },
                'normal',
              )
              return move ? { move } : null
            })()
      const selected = move
        ? legal.find(
            (action) =>
              commandKey(action) === commandKey({ kind: 'turn', turn: move }),
          )
        : undefined
      const action = selected ?? legal[0]
      if (!action) throw new Error('No legal action')
      return action
    },
  }
}

export const ONLINE_PUBLIC_RULES = [
  publicRulesFor('classic'),
  publicRulesFor('960'),
  publicRulesFor('shared'),
]
