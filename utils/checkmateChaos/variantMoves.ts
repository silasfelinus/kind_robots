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
  compileRules,
  type ActiveEffect,
  type Color,
  type Scenario,
} from './effectSlots'
import type { OngoingEffect } from './cards'
import { powerForbids, powerMoves, slideLength, slideLimit } from './powerMoves'
import { playMove, type PowerEvent } from './powerTriggers'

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

function isDoubleStep(position: Position, move: Move): boolean {
  return (
    position.b[move.from]!.toLowerCase() === 'p' &&
    move.to === move.from - 32 * colorOf(position.b[move.from]) &&
    position.b[move.to] === '.'
  )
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
  const compiled = compileRules(rules.slots)
  const active = compiled[actor].effects
  const last = rules.lastDestination[actor]
  if (
    (rules.scenario === 'alternate-destination' ||
      active.some(({ effect }) => effect.kind === 'alternate-destination')) &&
    last !== null &&
    squareColor(move.to) === last
  )
    return false

  for (const { effect } of active) {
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
          isDoubleStep(position, move)) ||
        (effect.restriction === 'center' && piece !== 'k' && center(move.to))
      )
        return false
    }
  }
  const waiting = compiled[-actor as Color]
  if (
    compiled.powered &&
    powerForbids(position, move, capture ? target : null, actor, waiting)
  )
    return false
  if (
    capture &&
    waiting.effects.some(
      ({ effect }) =>
        effect.kind === 'capture-guard' &&
        effect.piece === position.b[target]!.toLowerCase(),
    )
  )
    return false
  return true
}

type Grant = Extract<OngoingEffect, { kind: 'grant-movement' }>

const KNIGHT_LEAPS = [-33, -31, -18, -14, 14, 18, 31, 33]
const LONG_LEAPS = [-49, -47, -19, -13, 13, 19, 47, 49]
const WIDE_LEAPS = [-50, -46, -35, -29, 29, 35, 46, 50]

// Stacked copies lengthen a granted step, and add longer leaps to a leap.
function grantMoves(
  position: Position,
  actor: Color,
  grant: Grant,
  level: number,
): Move[] {
  const moves: Move[] = []
  const deltas = {
    'sideways-noncapture': [-1, 1],
    'orthogonal-step': [-16, -1, 1, 16],
    'diagonal-step': [-17, -15, 15, 17],
    'knight-leap': [
      ...KNIGHT_LEAPS,
      ...(level > 1 ? LONG_LEAPS : []),
      ...(level > 2 ? WIDE_LEAPS : []),
    ],
  }[grant.pattern]
  const reach = grant.pattern === 'knight-leap' ? 1 : level
  for (let from = 0; from < 128; from++) {
    if (
      !onBoard(from) ||
      colorOf(position.b[from]) !== actor ||
      position.b[from]!.toLowerCase() !== grant.piece
    )
      continue
    for (const delta of deltas) {
      for (let step = 1; step <= reach; step++) {
        const to = from + delta * step
        if (
          !onBoard(to) ||
          colorOf(position.b[to]) === actor ||
          position.b[to]!.toLowerCase() === 'k' ||
          (grant.pattern === 'sideways-noncapture' && position.b[to] !== '.')
        )
          break
        moves.push({ from, to })
        if (position.b[to] !== '.') break
      }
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
  const compiled = compileRules(rules.slots)
  const side = compiled[actor]
  let moves: Move[] = pseudoMoves(view).map(([from, to, promotion, flag]) => ({
    from,
    to,
    ...(promotion ? { promotion } : {}),
    ...(flag === 'ep' ? { enPassant: true } : {}),
  }))
  const reach = slideLimit(side)
  if (reach < 7)
    moves = moves.filter(
      (move) =>
        !'brq'.includes(position.b[move.from]!.toLowerCase()) ||
        slideLength(move) <= reach,
    )
  for (const { effect, level } of side.effects) {
    if (effect.kind === 'grant-movement')
      moves.push(...grantMoves(view, actor, effect, level))
  }
  if (compiled.powered) moves.push(...powerMoves(view, actor, side))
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

// Plays a move with everything stacked powers do because of it.
export function playVariantMove(
  board: VariantBoard,
  rules: RuleState,
  move: Move,
): { board: VariantBoard; events: PowerEvent[] } {
  return playMove(board, rules.slots, move, (position, color) =>
    variantCheck(position, color, rules),
  )
}

const legalMoveCache = new WeakMap<VariantBoard, Move[]>()

// A whole turn state carries its own rules and is never edited in place, so
// its moves are worked out once however many turns are then tried from it.
export function variantLegalMoves(
  board: VariantBoard,
  rules: RuleState,
): Move[] {
  if ((board as unknown) !== rules) return findLegalMoves(board, rules)
  let moves = legalMoveCache.get(board)
  if (!moves) {
    moves = findLegalMoves(board, rules)
    legalMoveCache.set(board, moves)
  }
  return moves
}

function findLegalMoves(board: VariantBoard, rules: RuleState): Move[] {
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
      isDoubleStep(position, move) &&
      !board.doubleStepPawns.includes(move.from)
    )
      return false
    if (!restrictions(position, move, rules, actor)) return false
    const next = compileRules(rules.slots).powered
      ? playVariantMove(board, rules, move).board.position
      : applyUnchecked(position, move)
    return !variantCheck(next, actor, rules)
  })
}

export function findVariantMove(
  board: VariantBoard,
  rules: RuleState,
  move: Move,
): Move {
  const chosen = variantLegalMoves(board, rules).find(
    (candidate) =>
      candidate.from === move.from &&
      candidate.to === move.to &&
      candidate.promotion === move.promotion &&
      candidate.castle === move.castle &&
      Boolean(candidate.enPassant) === Boolean(move.enPassant),
  )
  if (!chosen) throw new Error('Illegal variant move')
  return chosen
}

export function applyVariantMove(
  board: VariantBoard,
  rules: RuleState,
  move: Move,
): VariantBoard {
  return playVariantMove(board, rules, findVariantMove(board, rules, move))
    .board
}
