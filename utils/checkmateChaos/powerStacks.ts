import { colorOf } from '../chessweeper/chessEngine'
import { chaosRuleView } from './chaosClock'
import {
  affectedColor,
  ongoingCard,
  slotTitle,
  stackLimit,
  type ActiveEffect,
  type Color,
} from './effectSlots'
import { FROZEN, kindOf, neighbours } from './powerMoves'
import { powerArtZoom, powerCarriers } from './powers'
import type { VariantState } from './variantTurns'

export type PowerStack = {
  id: string
  cardId: string
  title: string
  text: string
  art: string
  artZoom: number
  owner: Color
  affected: Color
  level: number
  limit: number
  carriers: string
  latestPly: number
  /** Turns left on the copies that expire, or null when every copy stays. */
  expires: number | null
}

function carriersOf(cardId: string, level: number): string {
  const { effect } = ongoingCard(cardId)
  if (effect.kind === 'power') return powerCarriers(effect.power, level)
  return 'piece' in effect ? effect.piece : ''
}

function artZoomOf(cardId: string): number {
  const { effect } = ongoingCard(cardId)
  return effect.kind === 'power' ? powerArtZoom(effect.power) : 1.12
}

/** Every active effect, grouped so copies of one power read as one stack. */
export function powerStacks(
  board: Pick<VariantState, 'slots' | 'ply'>,
): PowerStack[] {
  const groups = new Map<string, ActiveEffect[]>()
  for (const slot of board.slots) {
    const id = affectedColor(slot) + ':' + ongoingCard(slot.cardId).ruleKey
    groups.set(id, [...(groups.get(id) ?? []), slot])
  }
  return [...groups].map(([id, slots]) => {
    const slot = slots.at(-1)!
    const limit = stackLimit(ongoingCard(slot.cardId).effect)
    const level = Math.min(slots.length, limit)
    const ends = slots.flatMap((entry) =>
      entry.expiresPly === null ? [] : [entry.expiresPly - board.ply],
    )
    return {
      id,
      cardId: slot.cardId,
      title: slotTitle(slot.cardId),
      text: chaosRuleView(slot, level).text,
      art: ongoingCard(slot.cardId).artPath,
      artZoom: artZoomOf(slot.cardId),
      owner: slot.owner,
      affected: affectedColor(slot),
      level,
      limit,
      carriers: carriersOf(slot.cardId, level),
      latestPly: Math.max(...slots.map((entry) => entry.installedPly)),
      expires: ends.length ? Math.max(0, Math.min(...ends)) : null,
    }
  })
}

export function stacksOnPiece(
  stacks: readonly PowerStack[],
  piece: string,
): PowerStack[] {
  const color = colorOf(piece)
  if (!color) return []
  return stacks.filter(
    (stack) =>
      stack.affected === color && stack.carriers.includes(kindOf(piece)),
  )
}

export type PieceAura = { boons: number; curses: number; frozen: boolean }

/** What the marker on each occupied square shows, by square. */
export function pieceAuras(
  stacks: readonly PowerStack[],
  cells: readonly string[],
): Map<number, PieceAura> {
  const auras = new Map<number, PieceAura>()
  const fright = stacks.filter((stack) => stack.cardId === 'stage-fright')
  cells.forEach((piece, square) => {
    const color = colorOf(piece)
    if (!color) return
    let boons = 0
    let curses = 0
    for (const stack of stacksOnPiece(stacks, piece)) {
      if (stack.owner === color) boons += stack.level
      else curses += stack.level
    }
    const frozen = fright.some(
      (stack) =>
        stack.owner === -color &&
        FROZEN[stack.level]!.includes(kindOf(piece)) &&
        neighbours(square).some(
          (next) => cells[next] === (color === 1 ? 'q' : 'Q'),
        ),
    )
    if (boons || curses || frozen) auras.set(square, { boons, curses, frozen })
  })
  return auras
}
