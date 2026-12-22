import { cardById } from './cards'
import {
  createVariantBoard,
  resolveBoardEffect,
  type InstantTargets,
  type VariantBoard,
} from './boardEffects'
import type { Move, Position } from './chess'
import { PAWN_CROWD, pawnOf, type PowerEvent } from './powerTriggers'
import {
  compileRules,
  expireEffects,
  installEffect,
  retireEffect,
  type ActiveEffect,
  type Color,
  type Scenario,
} from './effectSlots'
import {
  findVariantMove,
  playVariantMove,
  squareColor,
  variantCheck,
  type RuleState,
} from './variantMoves'

// `stacking` matches let ongoing effects pile up without a cap.
export type VariantState = VariantBoard &
  RuleState & { ply: number; stacking?: true }

export type CardPlay = {
  instanceId: string
  cardId: string
  targets?: InstantTargets
  replaceId?: string
  retireId?: string
}

export type VariantTurn = {
  card?: CardPlay
  move: Move
  pawnSquare?: number
}

export function createVariantState(
  position: Position,
  scenario: Scenario | null = null,
  stacking = false,
): VariantState {
  return {
    ...createVariantBoard(position),
    slots: [],
    scenario,
    lastDestination: { 1: null, [-1]: null },
    ply: 0,
    ...(stacking ? { stacking } : {}),
  }
}

type Prepared = { state: VariantState; retired: ActiveEffect[] }

// One card play is tried with many moves; the card itself resolves once.
const preparedPlays = new WeakMap<
  CardPlay,
  { from: VariantState; result: Prepared }
>()

export function prepareCard(state: VariantState, play?: CardPlay): Prepared {
  if (!play) return { state, retired: [] }
  const known = preparedPlays.get(play)
  if (known?.from === state) return known.result
  const result = resolveCard(state, play)
  preparedPlays.set(play, { from: state, result })
  return result
}

function resolveCard(state: VariantState, play: CardPlay): Prepared {
  const card = cardById(play.cardId)
  if (!card || !play.instanceId) throw new Error('Unknown card play')
  const actor = state.position.t as Color
  const beforeCheck = variantCheck(state.position, actor, state)
  let next: VariantState
  let retired: ActiveEffect[] = []
  if (card.timing !== 'instant') {
    if (play.targets || play.retireId)
      throw new Error('Unexpected effect targets')
    const result = installEffect(
      state.slots,
      actor,
      state.ply,
      play.instanceId,
      play.cardId,
      state.scenario,
      play.replaceId,
      state.stacking,
    )
    next = { ...state, slots: result.slots }
    retired = result.retired
  } else if (card.effect.kind === 'retire') {
    if (!play.retireId || play.targets || play.replaceId)
      throw new Error('Invalid retirement')
    const result = retireEffect(
      state.slots,
      actor,
      play.retireId,
      card.effect.filter,
    )
    next = { ...state, slots: result.slots }
    retired = result.retired
  } else {
    if (!play.targets || play.replaceId || play.retireId)
      throw new Error('Missing board targets')
    next = {
      ...state,
      ...resolveBoardEffect(
        state,
        card.effect,
        play.targets,
        (position, color) => variantCheck(position, color as Color, state),
      ),
    }
  }
  const ownCheck = variantCheck(next.position, actor, next)
  if (
    (ownCheck && !beforeCheck) ||
    (ownCheck && variantCheck(next.position, -actor as Color, next))
  ) {
    throw new Error('Card exposes king')
  }
  return { state: next, retired }
}

export function pawnTargets(state: VariantState, actor: Color): number[] {
  if (
    state.scenario !== 'pawn-after-move' &&
    !compileRules(state.slots)[actor].effects.some(
      ({ effect }) => effect.kind === 'spawn-after-move',
    )
  )
    return []
  if (
    state.stacking &&
    state.position.b.filter((piece) => piece === pawnOf(actor)).length >=
      PAWN_CROWD
  )
    return []
  const squares: number[] = []
  for (let rank = 2; rank <= 4; rank++) {
    const row = actor === 1 ? 8 - rank : rank - 1
    for (let file = 0; file < 8; file++) {
      const square = row * 16 + file
      if (state.position.b[square] !== '.') continue
      const b = state.position.b.slice()
      b[square] = actor === 1 ? 'P' : 'p'
      if (!variantCheck({ ...state.position, b }, actor, state))
        squares.push(square)
    }
  }
  return squares
}

// The caller validates instance ownership and consumes/refills card zones
// only after this pure board/rule transition succeeds.
export function resolveVariantTurn(
  state: VariantState,
  turn: VariantTurn,
): {
  state: VariantState
  retired: ActiveEffect[]
  events: PowerEvent[]
} {
  const actor = state.position.t as Color
  const prepared = prepareCard(state, turn.card)
  const moved = playVariantMove(
    prepared.state,
    prepared.state,
    findVariantMove(prepared.state, prepared.state, turn.move),
  )
  let next: VariantState = {
    ...prepared.state,
    ...moved.board,
    lastDestination: {
      ...state.lastDestination,
      [actor]: squareColor(turn.move.to),
    },
  }
  const choices = pawnTargets(next, actor)
  if (choices.length) {
    if (turn.pawnSquare === undefined || !choices.includes(turn.pawnSquare)) {
      throw new Error('Choose a legal pawn placement')
    }
    const b = next.position.b.slice()
    b[turn.pawnSquare] = actor === 1 ? 'P' : 'p'
    next = {
      ...next,
      position: {
        ...next.position,
        b,
        ep: next.position.ep === turn.pawnSquare ? -1 : next.position.ep,
      },
    }
  } else if (turn.pawnSquare !== undefined) {
    throw new Error('Unexpected pawn placement')
  }
  if (variantCheck(next.position, actor, next))
    throw new Error('King is in check')
  const expiry = expireEffects(next.slots, state.ply + 1)
  next = { ...next, ply: state.ply + 1, slots: expiry.slots }
  if (variantCheck(next.position, actor, next))
    throw new Error('King exposed at expiry')
  return {
    state: next,
    retired: [...prepared.retired, ...expiry.retired],
    events: moved.events,
  }
}
