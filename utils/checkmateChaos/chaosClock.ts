import type { OngoingEffect } from './cards'
import { createPile, shuffle } from './cardZones'
import {
  compileRules,
  installChaosEffect,
  ongoingCard,
  slotTitle,
  stackLevel,
  stackLimit,
  type Color,
} from './effectSlots'
import { variantOutcome, type CardInstance } from './legalTurns'
import { variantCheck } from './variantMoves'
import {
  homeSquare,
  PAWN_CROWD,
  pawnOf,
  type PowerEvent,
} from './powerTriggers'
import { POWER_CARDS, powerCarriers, powerText } from './powers'
import type { VariantState } from './variantTurns'

// One ply is one player's turn. `swapEvery` counts landings before the other
// player starts receiving them; `keep` is how many landed rules a player
// holds, or 'all' when they pile up as stacking powers.
export type ChaosSchedule = {
  every: number
  swapEvery: number
  keep: number | 'all'
}

export const CHAOS_TIMINGS = {
  turns: { every: 3, swapEvery: 1, keep: 1 },
  rounds: { every: 6, swapEvery: 1, keep: 1 },
  stacking: { every: 3, swapEvery: 1, keep: 'all' },
} as const satisfies Record<string, ChaosSchedule>

export const CHAOS_SCHEDULE: ChaosSchedule = CHAOS_TIMINGS.stacking

export function chaosStacks(schedule: ChaosSchedule | undefined): boolean {
  return schedule?.keep === 'all'
}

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

// What lands in a stacking match: every power, plus the movement cards, which
// stay for good here and reach further with each copy.
export const STACKING_POOL: readonly string[] = [
  ...POWER_CARDS.map((card) => card.id),
  'pawn-skates',
  'knight-s-boots',
  'bishop-s-compass',
  'rook-s-ballet',
  'queen-s-wings',
]

export function createChaosClock(
  schedule: ChaosSchedule | undefined,
  seed: number,
): ChaosClock | undefined {
  if (!schedule) return undefined
  const { every, swapEvery, keep } = schedule
  if (
    [every, swapEvery, keep === 'all' ? 1 : keep].some(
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
  const { effect, ruleKey } = ongoingCard(cardId)
  const color = (effect.scope === 'self' ? owner : -owner) as Color
  if (effect.kind === 'power') {
    const level = stackLevel(board.slots, color, ruleKey) + 1
    return [...powerCarriers(effect.power, level)].some((kind) =>
      board.position.b.includes(color === 1 ? kind.toUpperCase() : kind),
    )
  }
  if (!('piece' in effect)) return true
  const piece = color === 1 ? effect.piece.toUpperCase() : effect.piece
  return board.position.b.includes(piece)
}

// Two landings in five double down on something that side already has, so
// stacks grow tall as well as wide. The rest bring something new.
function stackingOrder(
  board: VariantState,
  clock: ChaosClock,
  owner: Color,
  index: number,
): string[] {
  const { cards, rng } = shuffle(
    STACKING_POOL.map((cardId) => ({ cardId, instanceId: cardId })),
    clock.seed + index,
  )
  const pool = cards.map((card) => card.cardId)
  const held = pool.filter((cardId) =>
    board.slots.some(
      (slot) =>
        slot.source === 'chaos' &&
        slot.owner === owner &&
        slot.cardId === cardId &&
        stackLevel(board.slots, slot.owner, ongoingCard(cardId).ruleKey) <
          stackLimit(ongoingCard(cardId).effect),
    ),
  )
  const fresh = pool.filter((cardId) => !held.includes(cardId))
  return (rng >>> 8) % 5 < 2 ? [...held, ...fresh] : [...fresh, ...held]
}

// Party Crashers: pawns that arrive whenever a power lands for either side.
function crashParties(
  board: VariantState,
  acceptable: (board: VariantState) => boolean,
): { board: VariantState; events: PowerEvent[] } {
  const squares: number[] = []
  let next = board
  for (const color of [1, -1] as const) {
    const guests = compileRules(board.slots)[color].power('party-crashers')
    for (let guest = 0; guest < guests; guest++) {
      const pawns = next.position.b.filter((cell) => cell === pawnOf(color))
      if (pawns.length >= PAWN_CROWD) break
      const king = next.position.b.indexOf(color === 1 ? 'K' : 'k')
      const square = homeSquare(next.position.b, color, king & 7)
      if (square === null) break
      const b = next.position.b.slice()
      b[square] = pawnOf(color)
      const crowded = { ...next, position: { ...next.position, b } }
      if (!acceptable(crowded)) break
      next = crowded
      squares.push(square)
    }
  }
  return {
    board: next,
    events: squares.length ? [{ cardId: 'party-crashers', squares }] : [],
  }
}

// A landing follows a finished legal turn. It may give check to the player
// about to move, but never exposes the player who just moved and never ends
// the game. If no rule fits, the players keep what they have.
export function landChaosRule(
  board: VariantState,
  clock: ChaosClock,
  hand: readonly CardInstance[],
): {
  board: VariantState
  clock: ChaosClock
  landing: ChaosLanding | null
  events?: PowerEvent[]
} {
  const { every, keep } = clock.schedule
  const unchanged = { board, clock, landing: null }
  if (board.ply === 0 || board.ply % every !== 0) return unchanged
  if (variantOutcome(board, hand)) return unchanged
  const index = board.ply / every
  const owner = landingOwner(clock.schedule, index)
  const mover = -board.position.t as Color
  const seen = (id: string) => clock.landed.filter((item) => item === id).length
  const order =
    keep === 'all'
      ? stackingOrder(board, clock, owner, index)
      : createPile(CHAOS_POOL, clock.seed + index, 'chaos')
          .deck.map((card) => card.cardId)
          .sort((a, b) => seen(a) - seen(b))
  const acceptable = (next: VariantState) =>
    !variantCheck(next.position, mover, next) && !variantOutcome(next, hand)
  const party =
    keep === 'all' ? crashParties(board, acceptable) : { board, events: [] }
  for (const cardId of order) {
    if (!matters(party.board, cardId, owner)) continue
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
    const next = { ...party.board, slots }
    if (!acceptable(next)) continue
    return {
      board: next,
      clock: { ...clock, landed: [...clock.landed, cardId] },
      landing: { cardId, owner },
      events: party.events,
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

const straight = ['one square', 'up to two squares', 'up to three squares']

const otherSide = (side: string) => (side === 'White' ? 'Black' : 'White')

function effectText(effect: OngoingEffect, side: string, stack?: number) {
  const level = stack ?? 1
  switch (effect.kind) {
    case 'power':
      return effect.scope === 'self'
        ? powerText(effect.power, level, side, otherSide(side))
        : powerText(effect.power, level, otherSide(side), side)
    case 'spawn-after-move':
      return (
        side +
        ' places a free pawn after every move' +
        (stack ? ', up to ' + PAWN_CROWD + ' pawns.' : '.')
      )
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
    case 'grant-movement': {
      const reach = straight[Math.min(level, straight.length) - 1]
      return (
        side +
        "'s " +
        pieceNames[effect.piece] +
        {
          'sideways-noncapture': ' can also slide ' + reach + ' sideways.',
          'orthogonal-step':
            ' can also step or capture ' + reach + ' straight.',
          'diagonal-step':
            ' can also step or capture ' + reach + ' diagonally.',
          'knight-leap':
            level > 1
              ? ' can also leap and capture like knights, and ' +
                (level > 2 ? 'much ' : '') +
                'further.'
              : ' can also leap and capture like knights.',
        }[effect.pattern]
      )
    }
    case 'restrict-global':
      return {
        castle: side + ' cannot castle.',
        'double-step': side + "'s pawns cannot advance two squares.",
        center:
          side + ' can bring only the king into the four central squares.',
      }[effect.restriction]
  }
}

// `stack` is the level of a stacked effect; matches without stacking omit it.
export function chaosRuleView({ cardId, owner }: ChaosLanding, stack?: number) {
  const effect = ongoingCard(cardId).effect
  const affected = effect.scope === 'self' ? owner : -owner
  return {
    title: slotTitle(cardId),
    text: effectText(effect, affected === 1 ? 'White' : 'Black', stack),
  }
}
