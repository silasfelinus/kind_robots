import { colorOf, onBoard } from '../chessweeper/chessEngine'
import { cardById, type InstantEffect } from './cards'
import type { InstantTargets } from './boardEffects'
import {
  applyVariantMove,
  variantCheck,
  variantLegalMoves,
} from './variantMoves'
import {
  pawnTargets,
  prepareCard,
  resolveVariantTurn,
  type CardPlay,
  type VariantState,
  type VariantTurn,
} from './variantTurns'
import type { Color } from './effectSlots'

export type CardInstance = { instanceId: string; cardId: string }

const squares = Array.from({ length: 128 }, (_, index) => index).filter(onBoard)

function* combinations(
  candidates: readonly number[],
  count: number,
  start = 0,
  chosen: readonly number[] = [],
): Generator<number[]> {
  if (count === 0) {
    yield [...chosen]
    return
  }
  for (let i = start; i <= candidates.length - count; i++) {
    yield* combinations(candidates, count - 1, i + 1, [
      ...chosen,
      candidates[i]!,
    ])
  }
}

// These are a structural superset of legal targets. The authoritative
// prepareCard validator remains the only judge of card legality.
function* boardTargets(
  state: VariantState,
  effect: Exclude<InstantEffect, { kind: 'retire' }>,
): Generator<InstantTargets> {
  const { b, t } = state.position
  const own = squares.filter((sq) => colorOf(b[sq]) === t)
  const pieces = own.filter((sq) => b[sq]!.toLowerCase() !== 'k')
  const empty = squares.filter((sq) => b[sq] === '.')
  const rank = (sq: number) => (t === 1 ? 8 - (sq >> 4) : 1 + (sq >> 4))
  const recruits = empty.filter((sq) => rank(sq) >= 2 && rank(sq) <= 4)

  if (effect.kind === 'spawn') {
    for (const sq of recruits) {
      if (rank(sq) === effect.rank) yield { squares: [sq] }
    }
    return
  }
  if (effect.kind === 'transform') {
    for (const sq of pieces) {
      if (effect.to === 'minor') {
        yield { squares: [sq], transformTo: 'n' }
        yield { squares: [sq], transformTo: 'b' }
      } else yield { squares: [sq] }
    }
    return
  }
  if (effect.kind === 'sacrifice-recruit') {
    for (const sq of pieces) {
      for (const targets of combinations(recruits, effect.count)) {
        yield { squares: [sq, ...targets] }
      }
    }
    return
  }
  if (effect.kind === 'anchor-redeploy') {
    const anchors = own.filter(
      (sq) => b[sq]!.toLowerCase() === (effect.anchor === 'king' ? 'k' : 'q'),
    )
    for (const from of pieces) {
      for (const anchor of anchors) {
        if (anchor === from) continue
        for (const to of empty) yield { squares: [from, anchor, to] }
      }
    }
    return
  }
  const destinations =
    effect.kind === 'swap' ||
    effect.kind === 'sacrifice-redeploy' ||
    effect.kind === 'upgrade-material'
      ? pieces
      : effect.kind === 'recruit' ||
          effect.kind === 'split-material' ||
          effect.kind === 'royal-workshop'
        ? recruits
        : empty
  for (const from of pieces) {
    for (const to of destinations) {
      if (from !== to) yield { squares: [from, to] }
    }
  }
}

export function* cardPlayCandidates(
  state: VariantState,
  instance: CardInstance,
): Generator<CardPlay> {
  const card = cardById(instance.cardId)
  if (!card || !instance.instanceId) return
  const play = { instanceId: instance.instanceId, cardId: instance.cardId }
  if (card.timing !== 'instant') {
    yield play
    if (state.stacking) return
    for (const slot of state.slots) {
      if (slot.owner === state.position.t) {
        yield { ...play, replaceId: slot.instanceId }
      }
    }
  } else if (card.effect.kind === 'retire') {
    for (const slot of state.slots) {
      if (slot.owner !== state.position.t) {
        yield { ...play, retireId: slot.instanceId }
      }
    }
  } else {
    for (const targets of boardTargets(state, card.effect)) {
      yield { ...play, targets }
    }
  }
}

export function* turnsAfterCard(
  state: VariantState,
  card?: CardPlay,
): Generator<VariantTurn> {
  let prepared: VariantState
  try {
    prepared = prepareCard(state, card).state
  } catch {
    return
  }
  const actor = state.position.t as Color
  for (const move of variantLegalMoves(prepared, prepared)) {
    const moved = {
      ...prepared,
      ...applyVariantMove(prepared, prepared, move),
    }
    const destinations = pawnTargets(moved, actor)
    const choices = destinations.length ? destinations : [undefined]
    for (const pawnSquare of choices) {
      const turn: VariantTurn = {
        ...(card ? { card } : {}),
        move,
        ...(pawnSquare === undefined ? {} : { pawnSquare }),
      }
      try {
        resolveVariantTurn(state, turn)
      } catch {
        continue
      }
      yield turn
    }
  }
}

// The caller supplies only the active seat's playable instances. Enumeration
// never draws cards or exposes the hidden zones. No arbitrary search cap is
// allowed in the terminal evaluator. CPU/UI may stop consuming this iterator.
export function* legalVariantTurns(
  state: VariantState,
  hand: readonly CardInstance[],
): Generator<VariantTurn> {
  yield* turnsAfterCard(state)
  for (const instance of hand) {
    for (const card of cardPlayCandidates(state, instance)) {
      yield* turnsAfterCard(state, card)
    }
  }
}

export type VariantOutcome =
  | { kind: 'checkmate'; winner: Color }
  | { kind: 'draw'; reason: 'stalemate' | 'ply-limit' }

export function variantOutcome(
  state: VariantState,
  hand: readonly CardInstance[],
  plyLimit = 200,
): VariantOutcome | null {
  if (legalVariantTurns(state, hand).next().done) {
    return variantCheck(state.position, state.position.t as Color, state)
      ? { kind: 'checkmate', winner: -state.position.t as Color }
      : { kind: 'draw', reason: 'stalemate' }
  }
  return state.ply >= plyLimit ? { kind: 'draw', reason: 'ply-limit' } : null
}
