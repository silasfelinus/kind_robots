import { squareName } from '../chessweeper/chessEngine'
import type { Move } from './chess'
import type { Color } from './effectSlots'
import type { ChaosLanding } from './chaosClock'
import type { PowerEvent } from './powerTriggers'

export type PublicMove = {
  ply: number
  side: Color
  notation: string
  cardId?: string
  pawnSquare?: string
  chaosRule?: ChaosLanding
  powers?: { cardId: string; squares: string[] }[]
}

// Deliberately whitelist public facts. No private discard instance IDs,
// draw order, raw turn command, repetition keys, or RNG cross this boundary.
export function appendPublicMove(
  previous: readonly PublicMove[] | undefined,
  ply: number,
  side: Color,
  turn: { move: Move; card?: { cardId: string }; pawnSquare?: number },
  chaosRule: ChaosLanding | null = null,
  powers: readonly PowerEvent[] = [],
): PublicMove[] {
  const move = turn.move
  const notation = move.castle
    ? move.castle === 'king'
      ? 'O-O'
      : 'O-O-O'
    : squareName(move.from) +
      ' → ' +
      squareName(move.to) +
      (move.promotion ? '=' + move.promotion.toUpperCase() : '')
  return [
    ...(previous ?? []),
    {
      ply,
      side,
      notation,
      ...(turn.card ? { cardId: turn.card.cardId } : {}),
      ...(turn.pawnSquare !== undefined
        ? { pawnSquare: squareName(turn.pawnSquare) }
        : {}),
      ...(chaosRule ? { chaosRule } : {}),
      ...(powers.length
        ? {
            powers: powers.map(({ cardId, squares }) => ({
              cardId,
              squares: squares.map(squareName),
            })),
          }
        : {}),
    },
  ].slice(-200)
}
