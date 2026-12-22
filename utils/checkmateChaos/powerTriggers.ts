import { colorOf, onBoard } from '../chessweeper/chessEngine'
import type { VariantBoard } from './boardEffects'
import { applyUnchecked, type Move, type Position } from './chess'
import { compileRules, type ActiveEffect, type Color } from './effectSlots'
import { kindOf, neighbours } from './powerMoves'
import { powerCarriers, type PowerId } from './powers'

export type PowerEvent = { cardId: PowerId; squares: number[] }

type KingCheck = (position: Position, color: Color) => boolean

const TRAPPED = ['', 'pnb', 'pnbr', 'pnbrq']
const BLASTED = ['', 'p', 'pnb', 'pnbr']
const SHOVED = ['', 'p', 'pnb', 'pnbrq']
const BATTLEFIELD = ['', 'n', 'r', 'q']
const WORTH: Record<string, number> = { p: 1, n: 3, b: 3, r: 5, q: 9 }

const endRow = (square: number) => square >> 4 === 0 || square >> 4 === 7
const canStand = (piece: string, square: number) =>
  kindOf(piece) !== 'p' || !endRow(square)
export const ownRank = (square: number, color: Color) =>
  color === 1 ? 8 - (square >> 4) : 1 + (square >> 4)

// Effects that hand out free pawns stop once a side has this many.
export const PAWN_CROWD = 8

export function pawnOf(color: Color) {
  return color === 1 ? 'P' : 'p'
}

function pieceOf(kind: string, color: Color) {
  return color === 1 ? kind.toUpperCase() : kind
}

// The empty second-row square closest to a file, left before right.
export function homeSquare(
  cells: readonly string[],
  color: Color,
  file: number,
): number | null {
  const row = color === 1 ? 6 : 1
  for (let distance = 0; distance < 8; distance++) {
    for (const column of [file - distance, file + distance]) {
      if (column < 0 || column > 7) continue
      if (cells[row * 16 + column] === '.') return row * 16 + column
    }
  }
  return null
}

// Plays one move and everything stacked powers do because of it, in a fixed
// order: what the captured piece leaves behind, what the capturing piece
// gains, what its landing does, then the pawns that march. Pulls, shoves,
// marches and returning pawns are skipped when they would open the mover's
// own king; anything else that would do so makes the move itself illegal.
export function playMove(
  board: VariantBoard,
  slots: readonly ActiveEffect[],
  move: Move,
  check: KingCheck,
): { board: VariantBoard; events: PowerEvent[] } {
  const before = board.position
  const actor = before.t as Color
  const position = applyUnchecked(before, move)
  const taken = move.enPassant ? move.to + 16 * actor : move.to
  const rules = compileRules(slots)
  const changed = new Set<number>()
  const events: PowerEvent[] = []

  if (rules.powered) {
    const rival = -actor as Color
    const mine = rules[actor]
    const theirs = rules[rival]
    const mover = kindOf(before.b[move.from])
    const victim = move.castle ? '.' : kindOf(before.b[taken])
    const captured = victim !== '.'
    const { b } = position
    const put = (square: number, piece: string) => {
      b[square] = piece
      changed.add(square)
    }
    const note = (cardId: PowerId, ...squares: number[]) => {
      const event = events.find((entry) => entry.cardId === cardId)
      if (event) event.squares.push(...squares)
      else events.push({ cardId, squares })
    }
    // Tries a side effect and takes it back if it opens the mover's king.
    const attempt = (edits: readonly [number, string][]): boolean => {
      const previous = edits.map(([square]) => [square, b[square]!] as const)
      const exposed = check(position, actor)
      for (const [square, piece] of edits) b[square] = piece
      if (!exposed && check(position, actor)) {
        for (const [square, piece] of previous) b[square] = piece
        return false
      }
      for (const [square] of edits) changed.add(square)
      return true
    }
    const slideTo = (from: number, to: number) =>
      attempt([
        [to, b[from]!],
        [from, '.'],
      ])
    const crawlHome = (kind: string, square: number) => {
      const level = theirs.power('nine-lives')
      if (!level || !powerCarriers('nine-lives', level).includes(kind)) return
      const home = homeSquare(b, rival, square & 7)
      if (home !== null && attempt([[home, pawnOf(rival)]]))
        note('nine-lives', home)
    }

    let standing = true
    if (captured) {
      if (
        victim === 'p' &&
        TRAPPED[theirs.power('booby-traps')]!.includes(mover)
      ) {
        put(move.to, '.')
        standing = false
        note('booby-traps', move.to)
      }
      crawlHome(victim, taken)
      if (standing) {
        const blasted = mover === 'b' ? BLASTED[mine.power('powder-keg')]! : ''
        for (const square of neighbours(move.to)) {
          const piece = b[square]!
          if (colorOf(piece) !== rival || !blasted.includes(kindOf(piece)))
            continue
          put(square, '.')
          note('powder-keg', square)
          crawlHome(kindOf(piece), square)
        }
        const dressUp = mine.power('dress-up-box')
        let outfit = mover
        if (
          dressUp &&
          powerCarriers('dress-up-box', dressUp).includes(mover) &&
          (WORTH[victim] ?? 0) > (WORTH[mover] ?? 0)
        )
          outfit = victim
        const medal = BATTLEFIELD[mine.power('battlefield-promotion')]!
        const promoted = mover === 'p' && medal && !move.promotion
        if (!move.promotion && outfit !== mover) {
          const best = promoted && WORTH[medal]! > WORTH[outfit]!
          put(move.to, pieceOf(best ? medal : outfit, actor))
          note(best ? 'battlefield-promotion' : 'dress-up-box', move.to)
        } else if (promoted) {
          put(move.to, pieceOf(medal, actor))
          note('battlefield-promotion', move.to)
        }
      }
      const crumbs = mine.power('breadcrumbs')
      if (
        crumbs &&
        powerCarriers('breadcrumbs', crumbs).includes(mover) &&
        ownRank(move.from, actor) >= 2 &&
        ownRank(move.from, actor) <= 6 &&
        b[move.from] === '.' &&
        attempt([[move.from, pawnOf(actor)]])
      )
        note('breadcrumbs', move.from)
    }

    if (standing && mover === 'n') {
      const shoved = SHOVED[mine.power('heavy-landing')]!
      for (const square of neighbours(move.to)) {
        const piece = b[square]!
        const beyond = square + (square - move.to)
        if (
          colorOf(piece) === rival &&
          shoved.includes(kindOf(piece)) &&
          onBoard(beyond) &&
          b[beyond] === '.' &&
          canStand(piece, beyond) &&
          slideTo(square, beyond)
        )
          note('heavy-landing', beyond)
      }
    }

    if (standing && mover === 'r') {
      const pull = mine.power('magnetic-rooks')
      for (const delta of pull ? [-16, -1, 1, 16] : []) {
        let from = move.to + delta
        while (onBoard(from) && b[from] === '.') from += delta
        if (!onBoard(from)) continue
        const piece = b[from]!
        if (colorOf(piece) !== rival || kindOf(piece) === 'k') continue
        let to = from
        for (let step = 0; step < pull; step++) {
          const next = to - delta
          if (next === move.to || !canStand(piece, next)) break
          to = next
        }
        if (to !== from && slideTo(from, to)) note('magnetic-rooks', to)
      }
    }

    let marching = mine.power('marching-orders')
    if (marching) {
      const pawns: number[] = []
      for (let rank = 2; rank <= 6; rank++) {
        const row = actor === 1 ? 8 - rank : rank - 1
        for (let file = 0; file < 8; file++)
          if (b[row * 16 + file] === pawnOf(actor)) pawns.push(row * 16 + file)
      }
      for (const from of pawns) {
        if (!marching) break
        const to = from - 16 * actor
        if (b[to] !== '.' || !slideTo(from, to)) continue
        note('marching-orders', to)
        marching--
      }
    }
  }

  const doubleStep =
    position.ep === -1 ||
    (board.doubleStepPawns.includes(move.from) &&
      move.to === move.from - 32 * actor &&
      before.b[move.to] === '.')
  const passable =
    doubleStep && !changed.has(position.ep) && !changed.has(move.to)
  return {
    board: {
      position: {
        ...position,
        ep: rules.powered && !passable ? -1 : position.ep,
        rights: changed.size
          ? position.rights.filter((right) => !changed.has(right.rook))
          : position.rights,
      },
      doubleStepPawns: board.doubleStepPawns.filter(
        (square) =>
          square !== move.from &&
          square !== taken &&
          !changed.has(square) &&
          position.b[square]?.toLowerCase() === 'p',
      ),
    },
    events,
  }
}
