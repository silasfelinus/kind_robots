import { colorOf, inCheck, onBoard } from '../chessweeper/chessEngine'
import type { InstantEffect, PieceTarget } from './cards'
import type { Position } from './chess'

export type VariantBoard = {
  position: Position
  doubleStepPawns: readonly number[]
}

export type InstantTargets = {
  squares: readonly number[]
  transformTo?: 'n' | 'b'
}

type BoardEffect = Exclude<InstantEffect, { kind: 'retire' }>
type Check = (position: Position, color: number) => boolean

function requireLegal(condition: unknown): asserts condition {
  if (!condition) throw new Error('Illegal card targets')
}

function validSquare(square: number): boolean {
  return Number.isInteger(square) && onBoard(square)
}

function rank(square: number, color: number): number {
  return color === 1 ? 8 - (square >> 4) : 1 + (square >> 4)
}

function distance(from: number, to: number): [number, number] {
  return [(to & 7) - (from & 7), (to >> 4) - (from >> 4)]
}

function adjacent(from: number, to: number): boolean {
  const [dx, dy] = distance(from, to)
  return Math.max(Math.abs(dx), Math.abs(dy)) === 1
}

function matches(piece: string, target: PieceTarget): boolean {
  const type = piece.toLowerCase()
  if (type === 'k' || type === '.') return false
  if (target === 'any') return true
  if (target === 'minor') return type === 'n' || type === 'b'
  return type === target
}

function center(square: number): boolean {
  return [51, 52, 67, 68].includes(square)
}

export function createVariantBoard(position: Position): VariantBoard {
  return {
    position,
    doubleStepPawns: position.b.flatMap((piece, square) =>
      validSquare(square) &&
      piece.toLowerCase() === 'p' &&
      rank(square, colorOf(piece)) === 2
        ? [square]
        : [],
    ),
  }
}

export function resolveBoardEffect(
  state: VariantBoard,
  effect: BoardEffect,
  targets: InstantTargets,
  check: Check = inCheck,
): VariantBoard {
  const before = state.position
  const color = before.t
  const board = before.b.slice()
  const changed = new Set<number>()
  const squares = targets.squares
  requireLegal(squares.every(validSquare))
  requireLegal(new Set(squares).size === squares.length)
  requireLegal(
    targets.transformTo === undefined ||
      (effect.kind === 'transform' && effect.to === 'minor'),
  )
  const arity = (size: number) => requireLegal(squares.length === size)
  const own = (square: number, type: PieceTarget): string => {
    const piece = board[square]!
    requireLegal(colorOf(piece) === color && matches(piece, type))
    return piece
  }
  const empty = (square: number) => requireLegal(board[square] === '.')
  const write = (square: number, piece: string) => {
    requireLegal(validSquare(square))
    if (piece.toLowerCase() === 'p') {
      requireLegal(rank(square, colorOf(piece)) > 1)
      requireLegal(rank(square, colorOf(piece)) < 8)
    }
    board[square] = piece
    changed.add(square)
  }
  const friendly = (piece: string) =>
    color === 1 ? piece.toUpperCase() : piece.toLowerCase()
  const recruit = (square: number) => {
    empty(square)
    requireLegal(rank(square, color) >= 2 && rank(square, color) <= 4)
    write(square, friendly('p'))
  }
  const relocate = (from: number, to: number, type: PieceTarget) => {
    const piece = own(from, type)
    empty(to)
    write(from, '.')
    write(to, piece)
  }

  const [a, b, c] = squares
  const from = a!
  const to = b!
  const [dx, dy] = distance(from, to)
  const ax = Math.abs(dx)
  const ay = Math.abs(dy)
  const forward = -color

  switch (effect.kind) {
    case 'swap': {
      arity(2)
      const first = own(from, 'any')
      const second = own(to, 'any')
      const [left, right] = effect.pieces
      requireLegal(
        (matches(first, left) && matches(second, right)) ||
          (matches(first, right) && matches(second, left)),
      )
      requireLegal(first !== second)
      write(from, second)
      write(to, first)
      break
    }
    case 'transform': {
      arity(1)
      const piece = own(from, effect.from)
      requireLegal(piece.toLowerCase() !== 'p')
      const type = effect.to === 'minor' ? targets.transformTo : effect.to
      requireLegal(type === 'n' || type === 'b')
      requireLegal(piece.toLowerCase() !== type)
      write(from, friendly(type))
      break
    }
    case 'spawn':
      arity(1)
      requireLegal(rank(from, color) === effect.rank)
      recruit(from)
      break
    case 'shift':
      arity(2)
      requireLegal(
        (effect.direction === 'sideways' && ax === 1 && dy === 0) ||
          (effect.direction === 'backward' && dx === 0 && dy === -forward) ||
          (effect.direction === 'forward' && dx === 0 && dy === forward) ||
          (effect.direction === 'diagonal' && ax === 1 && ay === 1),
      )
      relocate(from, to, effect.piece)
      break
    case 'relocate': {
      arity(2)
      const pattern = effect.pattern
      requireLegal(
        (pattern === 'sideways-two' && ax === 2 && dy === 0) ||
          (pattern === 'backward-two' && dx === 0 && dy === -2 * forward) ||
          (pattern === 'forward-diagonal' && ax === 1 && dy === forward) ||
          (pattern === 'backward-diagonal' && ax === 1 && dy === -forward) ||
          (pattern === 'knight-leap' && ax * ay === 2),
      )
      if (pattern === 'sideways-two' || pattern === 'backward-two') {
        empty((from + to) / 2)
      }
      relocate(from, to, effect.piece)
      break
    }
    case 'redeploy': {
      arity(2)
      const pattern = effect.pattern
      requireLegal(
        (pattern === 'second-rank' && dx === 0 && rank(to, color) === 2) ||
          (pattern === 'third-rank' && dx === 0 && rank(to, color) === 3) ||
          (pattern === 'mirror-file' &&
            dy === 0 &&
            (from & 7) + (to & 7) === 7) ||
          (pattern === 'central-four' && rank(from, color) <= 4 && center(to)),
      )
      relocate(from, to, effect.piece)
      break
    }
    case 'recruit':
      arity(2)
      own(from, effect.piece)
      requireLegal(
        (effect.pattern === 'orthogonal' && ax + ay === 1) ||
          (effect.pattern === 'diagonal' && ax === 1 && ay === 1) ||
          (effect.pattern === 'knight-leap' && ax * ay === 2),
      )
      recruit(to)
      break
    case 'sacrifice-redeploy': {
      arity(2)
      own(from, effect.sacrifice)
      const piece = own(to, effect.piece)
      write(to, '.')
      write(from, piece)
      break
    }
    case 'sacrifice-recruit':
      arity(effect.count + 1)
      own(from, effect.piece)
      write(from, '.')
      for (const square of squares.slice(1)) recruit(square)
      break
    case 'split-material':
      arity(2)
      own(from, effect.from)
      requireLegal(rank(from, color) >= 2 && rank(from, color) <= 4)
      requireLegal(adjacent(from, to))
      write(from, friendly('p'))
      recruit(to)
      break
    case 'upgrade-material':
      arity(2)
      own(from, effect.from)
      own(to, effect.sacrifice)
      write(to, '.')
      write(from, friendly(effect.to))
      break
    case 'royal-workshop':
      arity(2)
      own(from, 'q')
      requireLegal(adjacent(from, to))
      write(from, friendly('r'))
      recruit(to)
      break
    case 'anchor-redeploy': {
      arity(3)
      requireLegal(colorOf(board[to]) === color)
      requireLegal(
        board[to]!.toLowerCase() === (effect.anchor === 'king' ? 'k' : 'q'),
      )
      const [anchorX, anchorY] = distance(to, c!)
      requireLegal(
        effect.anchor === 'king'
          ? Math.abs(anchorX) + Math.abs(anchorY) === 1
          : Math.abs(anchorX) === 1 && Math.abs(anchorY) === 1,
      )
      relocate(from, c!, effect.piece)
      break
    }
    default:
      throw new Error('Unsupported board effect')
  }

  requireLegal(changed.size > 0)
  const position: Position = {
    ...before,
    b: board,
    rights: before.rights.filter((right) => !changed.has(right.rook)),
    ep:
      changed.has(before.ep) || changed.has(before.ep + 16 * color)
        ? -1
        : before.ep,
  }
  const ownCheck = check(position, color)
  requireLegal(!ownCheck || check(before, color))
  requireLegal(!ownCheck || !check(position, -color))
  return {
    position,
    doubleStepPawns: state.doubleStepPawns.filter(
      (square) => !changed.has(square),
    ),
  }
}
