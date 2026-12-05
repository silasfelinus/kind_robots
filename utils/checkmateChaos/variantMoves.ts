import { colorOf, onBoard, pseudoMoves } from '../chessweeper/chessEngine'
import {
  applyUnchecked,
  castleMove,
  moveKey,
  type Move,
  type Position,
} from './chess'
import type { VariantBoard } from './boardEffects'
import {
  effectsFor,
  type ActiveEffect,
  type Color,
  type Scenario,
} from './effectSlots'
import type { OngoingEffect } from './cards'

export type RuleState = {
  slots: readonly ActiveEffect[]
  scenario: Scenario | null
  lastDestination: Readonly<Record<Color, number | null>>
}

export function squareColor(square: number): number {
  return ((square >> 4) + (square & 7)) % 2
}

function center(square: number): boolean {
  return [51, 52, 67, 68].includes(square)
}

function restrictions(
  position: Position,
  move: Move,
  rules: RuleState,
  actor: Color,
): boolean {
  const piece = position.b[move.from]!.toLowerCase()
  const target = move.enPassant ? move.to + 16 * actor : move.to
  const capture = !move.castle && position.b[target] !== '.'
  const active = effectsFor(rules.slots, actor)
  const last = rules.lastDestination[actor]
  if (
    (rules.scenario === 'alternate-destination' ||
      active.some((effect) => effect.kind === 'alternate-destination')) &&
    last !== null &&
    squareColor(move.to) === last
  )
    return false

  for (const effect of active) {
    if (effect.kind === 'restrict-piece' && effect.piece === piece) {
      if (
        effect.restriction === 'move' ||
        (effect.restriction === 'capture' && capture) ||
        (effect.restriction === 'light' && squareColor(move.to) !== 0) ||
        (effect.restriction === 'dark' && squareColor(move.to) !== 1) ||
        (effect.restriction === 'center' && center(move.to))
      )
        return false
    }
    if (effect.kind === 'restrict-global') {
      if (
        (effect.restriction === 'castle' && move.castle) ||
        (effect.restriction === 'double-step' &&
          piece === 'p' &&
          Math.abs(move.to - move.from) === 32) ||
        (effect.restriction === 'center' && piece !== 'k' && center(move.to))
      )
        return false
    }
  }
  if (
    capture &&
    effectsFor(rules.slots, -actor as Color).some(
      (effect) =>
        effect.kind === 'capture-guard' &&
        effect.piece === position.b[target]!.toLowerCase(),
    )
  )
    return false
  return true
}

type Grant = Extract<OngoingEffect, { kind: 'grant-movement' }>

function grantMoves(position: Position, actor: Color, grant: Grant): Move[] {
  const moves: Move[] = []
  const deltas = {
    'sideways-noncapture': [-1, 1],
    'orthogonal-step': [-16, -1, 1, 16],
    'diagonal-step': [-17, -15, 15, 17],
    'knight-leap': [-33, -31, -18, -14, 14, 18, 31, 33],
  }[grant.pattern]
  for (let from = 0; from < 128; from++) {
    if (
      !onBoard(from) ||
      colorOf(position.b[from]) !== actor ||
      position.b[from]!.toLowerCase() !== grant.piece
    )
      continue
    for (const delta of deltas) {
      const to = from + delta
      if (
        !onBoard(to) ||
        colorOf(position.b[to]) === actor ||
        position.b[to]!.toLowerCase() === 'k' ||
        (grant.pattern === 'sideways-noncapture' && position.b[to] !== '.')
      )
        continue
      moves.push({ from, to })
    }
  }
  return moves
}

function candidates(
  position: Position,
  actor: Color,
  rules: RuleState,
): Move[] {
  const view = {
    ...position,
    t: actor,
    c: 0,
    ep: position.t === actor ? position.ep : -1,
  }
  const moves: Move[] = pseudoMoves(view).map(
    ([from, to, promotion, flag]) => ({
      from,
      to,
      ...(promotion ? { promotion } : {}),
      ...(flag === 'ep' ? { enPassant: true } : {}),
    }),
  )
  for (const grant of effectsFor(rules.slots, actor)) {
    if (grant.kind === 'grant-movement')
      moves.push(...grantMoves(view, actor, grant))
  }
  return [...new Map(moves.map((move) => [moveKey(move), move])).values()]
}

// Attack a hypothetical occupied square using the same capture rules as moves.
// Kings always exclude adjacent king squares, irrespective of turn modifiers.
export function variantAttack(
  position: Position,
  target: number,
  by: Color,
  rules: RuleState,
): boolean {
  if (!onBoard(target)) return false
  const king = position.b.indexOf(by === 1 ? 'K' : 'k')
  if (
    Math.max(
      Math.abs((king & 7) - (target & 7)),
      Math.abs((king >> 4) - (target >> 4)),
    ) === 1
  )
    return true
  const board = position.b.slice()
  board[target] = by === 1 ? 'q' : 'Q'
  const view = { ...position, b: board, t: by, ep: -1 }
  return candidates(view, by, rules).some(
    (move) =>
      move.to === target &&
      restrictions(
        {
          ...view,
          b: board.map((piece, square) =>
            square === target
              ? colorOf(position.b[target]) === -by
                ? position.b[target]!
                : by === 1
                  ? 'k'
                  : 'K'
              : piece,
          ),
        },
        move,
        rules,
        by,
      ),
  )
}

export function variantCheck(
  position: Position,
  color: Color,
  rules: RuleState,
): boolean {
  return variantAttack(
    position,
    position.b.indexOf(color === 1 ? 'K' : 'k'),
    -color as Color,
    rules,
  )
}

export function variantLegalMoves(
  board: VariantBoard,
  rules: RuleState,
): Move[] {
  const position = board.position
  const actor = position.t as Color
  const moves = candidates(position, actor, rules)
  for (const right of position.rights) {
    const castle = castleMove(position, right, (pos, target, by) =>
      variantAttack(pos, target, by as Color, rules),
    )
    if (castle) moves.push(castle)
  }
  return moves.filter((move) => {
    if (
      position.b[move.from]!.toLowerCase() === 'p' &&
      Math.abs(move.to - move.from) === 32 &&
      !board.doubleStepPawns.includes(move.from)
    )
      return false
    if (!restrictions(position, move, rules, actor)) return false
    return !variantCheck(applyUnchecked(position, move), actor, rules)
  })
}

export function applyVariantMove(
  board: VariantBoard,
  rules: RuleState,
  move: Move,
): VariantBoard {
  const chosen = variantLegalMoves(board, rules).find(
    (candidate) =>
      candidate.from === move.from &&
      candidate.to === move.to &&
      candidate.promotion === move.promotion &&
      candidate.castle === move.castle &&
      Boolean(candidate.enPassant) === Boolean(move.enPassant),
  )
  if (!chosen) throw new Error('Illegal variant move')
  const position = applyUnchecked(board.position, chosen)
  const captured = chosen.enPassant
    ? chosen.to + 16 * board.position.t
    : chosen.to
  return {
    position,
    doubleStepPawns: board.doubleStepPawns.filter(
      (square) =>
        square !== chosen.from &&
        square !== captured &&
        position.b[square]?.toLowerCase() === 'p',
    ),
  }
}
