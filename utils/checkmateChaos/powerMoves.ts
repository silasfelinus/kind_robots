import { colorOf, onBoard } from '../chessweeper/chessEngine'
import type { Move, Position } from './chess'
import type { Color, SideRules } from './effectSlots'

const STRAIGHT = [
  [0, -1],
  [-1, 0],
  [1, 0],
  [0, 1],
] as const
const DIAGONAL = [
  [-1, -1],
  [1, -1],
  [-1, 1],
  [1, 1],
] as const
const LEAPS = [-33, -31, -18, -14, 14, 18, 31, 33]
const PROMOTIONS = ['q', 'r', 'b', 'n']

export function kindOf(piece: string | undefined): string {
  return piece ? piece.toLowerCase() : '.'
}

export function neighbours(square: number): number[] {
  return [-17, -16, -15, -1, 1, 15, 16, 17]
    .map((delta) => square + delta)
    .filter(onBoard)
}

// The longest slide a leashed side has left; unleashed sides cross the board.
export function slideLimit(rules: SideRules): number {
  const level = rules.power('short-leash')
  return level ? 6 - level : 7
}

export function slideLength(move: Move): number {
  return Math.max(
    Math.abs((move.to & 7) - (move.from & 7)),
    Math.abs((move.to >> 4) - (move.from >> 4)),
  )
}

const WRAPPING = ['', 'r', 'rq', 'rqb']

// Every extra move a side's stacked powers allow. Captures only ever appear
// here when they are real captures, so attack detection can trust this list.
export function powerMoves(
  position: Position,
  actor: Color,
  rules: SideRules,
): Move[] {
  const { b } = position
  const moves: Move[] = []
  const moonwalk = rules.power('moonwalk')
  const rams = rules.power('battering-rams')
  const gallop = rules.power('full-gallop')
  const passage = rules.power('secret-passage')
  const haunted = rules.power('haunted-bishops')
  const wrapping = WRAPPING[rules.power('revolving-door')]!
  const shoes = rules.power('running-shoes')
  const limit = slideLimit(rules)
  const enemy = (square: number) =>
    colorOf(b[square]) === -actor && kindOf(b[square]) !== 'k'

  const slide = (
    from: number,
    directions: readonly (readonly [number, number])[],
    wrap: boolean,
    ownPasses: number,
    pawnPasses: number,
  ) => {
    for (const [dx, dy] of directions) {
      let own = ownPasses
      let pawns = pawnPasses
      let file = from & 7
      let row = from >> 4
      for (let step = 1; step <= limit; step++) {
        file += dx
        row += dy
        if (row < 0 || row > 7) break
        if (file < 0 || file > 7) {
          if (!wrap) break
          file = (file + 8) & 7
        }
        const to = row * 16 + file
        if (to === from) break
        const piece = b[to]
        if (piece === '.') {
          moves.push({ from, to })
          continue
        }
        if (enemy(to)) moves.push({ from, to })
        if (kindOf(piece) === 'p' && pawns > 0) pawns--
        else if (colorOf(piece) === actor && own > 0) own--
        else break
      }
    }
  }

  for (let from = 0; from < 128; from++) {
    if (!onBoard(from) || colorOf(b[from]) !== actor) continue
    const kind = kindOf(b[from])
    if (kind === 'p') {
      for (let step = 1; step <= moonwalk; step++) {
        const to = from + 16 * actor * step
        if (!onBoard(to) || b[to] !== '.') break
        if (to >> 4 === 0 || to >> 4 === 7) break
        moves.push({ from, to })
      }
      for (let step = 1; step <= rams; step++) {
        const to = from - 16 * actor * step
        if (!onBoard(to)) break
        if (b[to] === '.') continue
        if (enemy(to)) {
          if (to >> 4 === 0 || to >> 4 === 7)
            for (const promotion of PROMOTIONS)
              moves.push({ from, to, promotion })
          else moves.push({ from, to })
        }
        break
      }
    } else if (kind === 'n' && gallop) {
      for (const leap of LEAPS) {
        for (let step = 1; step <= gallop + 1; step++) {
          const to = from + leap * step
          if (!onBoard(to)) break
          if (step > 1 && (b[to] === '.' || enemy(to))) moves.push({ from, to })
          if (b[to] !== '.') break
        }
      }
    } else if (kind === 'k' && shoes) {
      for (const [dx, dy] of [...STRAIGHT, ...DIAGONAL]) {
        for (let step = 1; step <= shoes + 1; step++) {
          const to = from + (dx + dy * 16) * step
          if (!onBoard(to) || b[to] !== '.') break
          if (step > 1) moves.push({ from, to })
        }
      }
    } else if (kind === 'r' && (passage || wrapping.includes('r'))) {
      slide(from, STRAIGHT, wrapping.includes('r'), passage, 0)
    } else if (kind === 'b' && (haunted || wrapping.includes('b'))) {
      slide(from, DIAGONAL, wrapping.includes('b'), 0, haunted)
    } else if (kind === 'q' && wrapping.includes('q')) {
      slide(from, [...STRAIGHT, ...DIAGONAL], true, 0, 0)
    }
  }
  return moves
}

// Kinds of piece Stage Fright freezes at each stack level.
export const FROZEN = ['', 'p', 'pnb', 'pnbrq']
const SHELTERED = ['', 'p', 'pnb', 'pnbr']

// Powers of the side waiting to move that stop a move outright.
export function powerForbids(
  position: Position,
  move: Move,
  captured: number | null,
  actor: Color,
  waiting: SideRules,
): boolean {
  const { b } = position
  const kind = kindOf(b[move.from])
  const queen = actor === 1 ? 'q' : 'Q'
  const king = actor === 1 ? 'k' : 'K'
  if (
    FROZEN[waiting.power('stage-fright')]!.includes(kind) &&
    neighbours(move.from).some((square) => b[square] === queen)
  )
    return true
  return (
    captured !== null &&
    SHELTERED[waiting.power('royal-umbrella')]!.includes(kind) &&
    neighbours(captured).some((square) => b[square] === king)
  )
}
