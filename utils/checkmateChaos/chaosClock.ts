import { cardById, type OngoingEffect } from './cards'
import { createPile } from './cardZones'
import { installChaosEffect, ongoingCard, type Color } from './effectSlots'
import { variantOutcome, type CardInstance } from './legalTurns'
import { variantCheck } from './variantMoves'
import type { VariantState } from './variantTurns'

// One ply is one player's turn. `swapEvery` counts landings before the other
// player starts receiving them; `keep` is how many landed rules a player holds.
export type ChaosSchedule = {
  every: number
  swapEvery: number
  keep: number
}

export const CHAOS_TIMINGS = {
  turns: { every: 3, swapEvery: 1, keep: 1 },
  rounds: { every: 6, swapEvery: 1, keep: 1 },
} as const satisfies Record<string, ChaosSchedule>

export const CHAOS_SCHEDULE: ChaosSchedule = CHAOS_TIMINGS.turns

export type ChaosClock = {
  schedule: ChaosSchedule
  seed: number
  landed: readonly string[]
}

export type ChaosLanding = { cardId: string; owner: Color }

export const CHAOS_POOL = [
  'pawn-skates',
  'knight-s-boots',
  'bishop-s-compass',
  'rook-s-ballet',
  'queen-s-wings',
  'pawn-guard',
  'knight-guard',
  'bishop-guard',
  'rook-guard',
  'queen-guard',
  'pawn-truce',
  'knight-truce',
  'bishop-truce',
  'rook-truce',
  'queen-truce',
  'pawn-holiday',
  'knight-holiday',
  'bishop-holiday',
  'rook-holiday',
  'pawn-garden',
  'light-dark-repeat',
  'central-curtain',
] as const

export function createChaosClock(
  schedule: ChaosSchedule | undefined,
  seed: number,
): ChaosClock | undefined {
  if (!schedule) return undefined
  const { every, swapEvery, keep } = schedule
  if (
    [every, swapEvery, keep].some(
      (value) => !Number.isInteger(value) || value < 1 || value > 40,
    )
  )
    throw new Error('Invalid chaos schedule')
  return {
    schedule: { every, swapEvery, keep },
    seed: (seed ^ 0x13198a2e) >>> 0,
    landed: [],
  }
}

function landingOwner({ swapEvery }: ChaosSchedule, landing: number): Color {
  return Math.floor((landing - 1) / swapEvery) % 2 === 0 ? 1 : -1
}

// Public: what lands next is a surprise, when and for whom is not.
export function chaosCountdown(clock: ChaosClock | undefined, ply: number) {
  if (!clock) return undefined
  const { every } = clock.schedule
  const landing = Math.floor(ply / every) + 1
  return {
    every,
    left: landing * every - ply,
    owner: landingOwner(clock.schedule, landing),
  }
}

export type ChaosCountdown = NonNullable<ReturnType<typeof chaosCountdown>>

export function chaosPhase(clock: ChaosClock, ply: number): number {
  const { every, swapEvery } = clock.schedule
  return ply % (every * swapEvery * 2)
}

function matters(board: VariantState, cardId: string, owner: Color): boolean {
  const effect = ongoingCard(cardId).effect
  if (!('piece' in effect)) return true
  const color = effect.scope === 'self' ? owner : -owner
  const piece = color === 1 ? effect.piece.toUpperCase() : effect.piece
  return board.position.b.includes(piece)
}

// A landing follows a finished legal turn. It may give check to the player
// about to move, but never exposes the player who just moved and never ends
// the game. If no rule fits, the players keep what they have.
export function landChaosRule(
  board: VariantState,
  clock: ChaosClock,
  hand: readonly CardInstance[],
): { board: VariantState; clock: ChaosClock; landing: ChaosLanding | null } {
  const { every, keep } = clock.schedule
  const unchanged = { board, clock, landing: null }
  if (board.ply === 0 || board.ply % every !== 0) return unchanged
  if (variantOutcome(board, hand)) return unchanged
  const index = board.ply / every
  const owner = landingOwner(clock.schedule, index)
  const mover = -board.position.t as Color
  const seen = (id: string) => clock.landed.filter((item) => item === id).length
  const order = createPile(CHAOS_POOL, clock.seed + index, 'chaos')
    .deck.map((card) => card.cardId)
    .sort((a, b) => seen(a) - seen(b))
  for (const cardId of order) {
    if (!matters(board, cardId, owner)) continue
    const slots = installChaosEffect(
      board.slots,
      owner,
      board.ply,
      'chaos:' + index,
      cardId,
      board.scenario,
      keep,
    )
    if (!slots) continue
    const next = { ...board, slots }
    if (variantCheck(next.position, mover, next) || variantOutcome(next, hand))
      continue
    return {
      board: next,
      clock: { ...clock, landed: [...clock.landed, cardId] },
      landing: { cardId, owner },
    }
  }
  return unchanged
}

const pieceNames = {
  p: 'pawns',
  n: 'knights',
  b: 'bishops',
  r: 'rooks',
  q: 'queens',
}

function effectText(effect: OngoingEffect, side: string): string {
  switch (effect.kind) {
    case 'spawn-after-move':
      return side + ' places a free pawn after every move.'
    case 'alternate-destination':
      return side + ' must alternate between light and dark squares.'
    case 'capture-guard':
      return side + "'s " + pieceNames[effect.piece] + ' cannot be captured.'
    case 'restrict-piece': {
      const who = side + "'s " + pieceNames[effect.piece]
      return {
        move: who + ' cannot move.',
        capture: who + ' cannot capture.',
        light: who + ' may move only to light squares.',
        dark: who + ' may move only to dark squares.',
        center: who + ' cannot enter the four central squares.',
      }[effect.restriction]
    }
    case 'grant-movement':
      return (
        side +
        "'s " +
        pieceNames[effect.piece] +
        {
          'sideways-noncapture': ' can also slide one square sideways.',
          'orthogonal-step': ' can also step or capture one square straight.',
          'diagonal-step': ' can also step or capture one square diagonally.',
          'knight-leap': ' can also leap and capture like knights.',
        }[effect.pattern]
      )
    case 'restrict-global':
      return {
        castle: side + ' cannot castle.',
        'double-step': side + "'s pawns cannot advance two squares.",
        center:
          side + ' can bring only the king into the four central squares.',
      }[effect.restriction]
  }
}

export function chaosRuleView({ cardId, owner }: ChaosLanding) {
  const effect = ongoingCard(cardId).effect
  const affected = effect.scope === 'self' ? owner : -owner
  return {
    title: cardById(cardId)?.title ?? cardId,
    text: effectText(effect, affected === 1 ? 'White' : 'Black'),
  }
}
