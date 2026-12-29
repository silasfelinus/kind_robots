import type { MatchRules } from '../multiplayer/match'
import { chooseMove, CPU_WITCHES } from './cpu'
import { applyMove, createMatch, legalMoves, openTable } from './engine'
import { dice } from './random'
import type { MatchState, Move } from './types'
import { viewFor, type MatchView } from './view'

export interface BogOnlineResult {
  winners: string[]
  standings: { seatId: string; renown: number }[]
}

const seatId = (seat: number) => 'seat-' + seat
function seatNumber(id: string, state: MatchState): number {
  const match = /^seat-([0-3])$/.exec(id)
  const seat = match ? Number(match[1]) : -1
  if (seat < 0 || seat >= state.witches.length)
    throw new Error('Invalid Bog Witch seat')
  return seat
}

const exact = (value: Record<string, unknown>, keys: string[]) =>
  Object.keys(value).length === keys.length &&
  keys.every((key) => Object.hasOwn(value, key))

/** A request can only name a legal move; arbitrary extra fields are rejected. */
export function bogCommandKey(command: unknown): string | null {
  if (!command || typeof command !== 'object' || Array.isArray(command))
    return null
  const move = command as Record<string, unknown>
  switch (move.type) {
    case 'draw':
    case 'keep':
    case 'peek':
    case 'pass':
    case 'rest':
      return exact(move, ['type']) ? move.type : null
    case 'claim':
      if (typeof move.card !== 'string') return null
      if (exact(move, ['type', 'card']))
        return JSON.stringify(['claim', move.card])
      return exact(move, ['type', 'card', 'release']) &&
        typeof move.release === 'string'
        ? JSON.stringify(['claim', move.card, move.release])
        : null
    case 'hex':
      return exact(move, ['type', 'card', 'target']) &&
        typeof move.card === 'string' &&
        typeof move.target === 'number' &&
        Number.isInteger(move.target)
        ? JSON.stringify(['hex', move.card, move.target])
        : null
    default:
      return null
  }
}

export const BOG_WITCH_ONLINE_RULES: MatchRules<
  MatchState,
  Move,
  MatchView,
  BogOnlineResult
> = {
  game: 'bog-witch',
  rulesVersion: '1',
  contentVersion: '1',
  create(config) {
    if (
      config.seats.length < 2 ||
      config.seats.length > 4 ||
      config.seats.some(
        (seat, index) =>
          seat.id !== seatId(index) ||
          (seat.kind === 'human' && seat.userId === 10),
      )
    )
      throw new Error('Bog Witch requires two to four valid seats')
    return createMatch({
      seed: config.seed,
      names: config.seats.map((seat, index) =>
        seat.kind === 'cpu' ? CPU_WITCHES[index]!.name : `Witch ${index + 1}`,
      ),
    }).state
  },
  activeSeats(state) {
    return state.phase === 'over' ? [] : [seatId(state.turn)]
  },
  legalActions(state, id) {
    return legalMoves(openTable(state), seatNumber(id, state))
  },
  commandKey: bogCommandKey,
  apply(state, id, command) {
    return applyMove(state, seatNumber(id, state), command).state
  },
  playerView(state, id) {
    return viewFor(state, seatNumber(id, state))
  },
  terminalResult(state) {
    if (state.phase !== 'over') return null
    return {
      winners: state.winners.map(seatId),
      standings: state.witches.map((witch) => ({
        seatId: seatId(witch.seat),
        renown: witch.renown,
      })),
    }
  },
  cpuChoice(view, legal) {
    const chosen = chooseMove(view, {
      witch: CPU_WITCHES[view.seat]!,
      skill: 'murky',
      roll: dice(Math.imul(view.moves + 1, 0x9e3779b1) ^ view.seat),
    })
    const canonical = legal.find(
      (candidate) => bogCommandKey(candidate) === bogCommandKey(chosen),
    )
    if (!canonical) throw new Error('CPU selected an illegal Bog Witch move')
    return canonical
  },
}
