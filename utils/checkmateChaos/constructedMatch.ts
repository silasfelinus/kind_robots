import { appendPublicMove, type PublicMove } from './publicMoveLog'
import {
  chaosCountdown,
  chaosPhase,
  chaosStacks,
  createChaosClock,
  landChaosRule,
  type ChaosClock,
  type ChaosSchedule,
} from './chaosClock'
import {
  CATALOG_VERSION,
  cardById,
  deckCost,
  isLegalDeck,
  type DeckFormat,
} from './cards'
import { parseFen, toFen } from './chess'
import type { Color, Scenario } from './effectSlots'
import {
  legalVariantTurns,
  variantOutcome,
  type VariantOutcome,
} from './legalTurns'
import { createPrivateHand, refillHand, type PrivateHand } from './cardZones'
import {
  createVariantState,
  resolveVariantTurn,
  type VariantState,
  type VariantTurn,
} from './variantTurns'

export const CONSTRUCTED_VERSION = 1

export type ConstructedConfig = {
  version: typeof CONSTRUCTED_VERSION
  catalogVersion: typeof CATALOG_VERSION
  initialFen: string
  seed: number
  scenario: Scenario | null
  decks: Record<Color, readonly string[]>
  deckFormat?: DeckFormat
  chaos?: ChaosSchedule
}

export type ConstructedCommand = VariantTurn & {
  discardIds?: readonly string[]
}

export type ConstructedOutcome =
  | VariantOutcome
  | { kind: 'resignation'; winner: Color }
  | {
      kind: 'draw'
      reason: 'fivefold'
    }

export type ConstructedMatch = {
  board: VariantState
  zones: Record<Color, PrivateHand>
  history: string[]
  publicMoves?: PublicMove[]
  result: ConstructedOutcome | null
  chaos?: ChaosClock
}

// The history is server-only. Clocks and absolute ply are excluded because
// neither affects card-mode repetition; temporary expiry is relative.
export function repetitionKey(
  match: Pick<ConstructedMatch, 'board' | 'zones' | 'chaos'>,
): string {
  const { board, zones } = match
  return JSON.stringify([
    toFen(board.position).split(' ').slice(0, 4),
    [...board.doubleStepPawns].sort((a, b) => a - b),
    board.scenario,
    board.lastDestination[1],
    board.lastDestination[-1],
    board.slots.map((slot) => [
      slot.source === 'chaos' ? 'chaos' : slot.instanceId,
      slot.cardId,
      slot.owner,
      slot.expiresPly === null ? null : slot.expiresPly - board.ply,
    ]),
    ...([1, -1] as const).map((color) => [
      zones[color].hand.map((card) => card.instanceId),
      zones[color].deck.map((card) => card.instanceId),
      zones[color].discard.map((card) => card.instanceId),
      zones[color].rng,
    ]),
    ...(match.chaos ? [chaosPhase(match.chaos, board.ply)] : []),
  ])
}

function adjudicate(match: ConstructedMatch): ConstructedMatch {
  const actor = match.board.position.t as Color
  const terminal = variantOutcome(match.board, match.zones[actor].hand)
  const key = repetitionKey(match)
  const history = [...match.history, key]
  const repeated = history.filter((item) => item === key).length >= 5
  return {
    ...match,
    history,
    result:
      terminal ?? (repeated ? { kind: 'draw', reason: 'fivefold' } : null),
  }
}

export function createConstructedMatch(
  config: ConstructedConfig,
): ConstructedMatch {
  if (
    config.version !== CONSTRUCTED_VERSION ||
    config.catalogVersion !== CATALOG_VERSION ||
    !Number.isSafeInteger(config.seed) ||
    !isLegalDeck(config.decks[1], config.deckFormat) ||
    !isLegalDeck(config.decks[-1], config.deckFormat) ||
    ![null, 'alternate-destination', 'pawn-after-move'].includes(
      config.scenario,
    )
  ) {
    throw new Error('Invalid constructed match configuration')
  }
  return initializeBattle(config)
}

type BattleSetup = Pick<
  ConstructedConfig,
  'initialFen' | 'seed' | 'scenario' | 'decks' | 'chaos'
>

function initializeBattle(config: BattleSetup): ConstructedMatch {
  const board = createVariantState(
    parseFen(config.initialFen),
    config.scenario,
    chaosStacks(config.chaos),
  )
  const chaos = createChaosClock(config.chaos, config.seed)
  return adjudicate({
    board,
    zones: {
      1: createPrivateHand(config.decks[1], config.seed ^ 0x243f6a88, 'white'),
      [-1]: createPrivateHand(
        config.decks[-1],
        config.seed ^ 0x85a308d3,
        'black',
      ),
    },
    history: [],
    publicMoves: [],
    result: null,
    ...(chaos ? { chaos } : {}),
  })
}

// Solo runs have their own deliberately smaller inventory. Never use this
// entry point for owned decks, online battles, or constructed match requests.
export function isLegalRunDeck(ids: readonly string[]): boolean {
  const cost = deckCost(ids)
  return (
    ids.length >= 6 &&
    ids.length <= 15 &&
    cost !== null &&
    cost <= 30 &&
    ids.every((id) => ids.filter((other) => other === id).length <= 2)
  )
}

export function createSoloRunBattle(config: BattleSetup): ConstructedMatch {
  if (
    !Number.isSafeInteger(config.seed) ||
    ![null, 'alternate-destination', 'pawn-after-move'].includes(
      config.scenario,
    ) ||
    !isLegalRunDeck(config.decks[1]) ||
    !isLegalRunDeck(config.decks[-1])
  )
    throw new Error('Invalid solo battle configuration')
  return initializeBattle(config)
}

export function applyConstructedTurn(
  match: ConstructedMatch,
  command: ConstructedCommand,
): ConstructedMatch {
  if (match.result) throw new Error('Match finished')
  const actor = match.board.position.t as Color
  const zone = match.zones[actor]
  const ids = [...(command.discardIds ?? [])].sort()
  if (
    new Set(ids).size !== ids.length ||
    (command.card && ids.length) ||
    ids.some((id) => !zone.hand.some((card) => card.instanceId === id))
  ) {
    throw new Error('Illegal discard')
  }
  const played = command.card
    ? zone.hand.find((card) => card.instanceId === command.card?.instanceId)
    : undefined
  if (command.card && (!played || played.cardId !== command.card.cardId)) {
    throw new Error('Card not in active hand')
  }
  const { board } = match
  const resolved = resolveVariantTurn(board, command)
  const zones: Record<Color, PrivateHand> = {
    1: {
      ...match.zones[1],
      hand: [...match.zones[1].hand],
      discard: [...match.zones[1].discard],
    },
    [-1]: {
      ...match.zones[-1],
      hand: [...match.zones[-1].hand],
      discard: [...match.zones[-1].discard],
    },
  }
  zones[actor].hand = zone.hand.filter(
    (card) =>
      card.instanceId !== played?.instanceId && !ids.includes(card.instanceId),
  )
  for (const id of ids) {
    zones[actor].discard.push(zone.hand.find((card) => card.instanceId === id)!)
  }
  if (played && cardById(played.cardId)?.timing === 'instant') {
    zones[actor].discard.push(played)
  }
  for (const slot of resolved.retired) {
    if (slot.source === 'chaos') continue
    zones[slot.owner].discard.push({
      instanceId: slot.instanceId,
      cardId: slot.cardId,
    })
  }
  zones[actor] = refillHand(zones[actor])
  const landed = match.chaos
    ? landChaosRule(resolved.state, match.chaos, zones[-actor as Color].hand)
    : null
  return adjudicate({
    ...match,
    board: landed?.board ?? resolved.state,
    ...(landed ? { chaos: landed.clock } : {}),
    zones,
    publicMoves: appendPublicMove(
      match.publicMoves,
      resolved.state.ply,
      actor,
      command,
      landed?.landing,
      [...resolved.events, ...(landed?.events ?? [])],
    ),
  })
}

// This view deliberately excludes server history, deck order and RNG.
export function constructedView(match: ConstructedMatch, seat: Color) {
  if (seat !== 1 && seat !== -1) throw new Error('Invalid seat')
  return {
    board: structuredClone(match.board),
    publicMoves: (match.publicMoves ?? []).map((move) => ({ ...move })) as
      PublicMove[] | undefined,
    result: match.result ? { ...match.result } : null,
    chaos: chaosCountdown(match.chaos, match.board.ply),
    hand: match.zones[seat].hand.map((card) => ({ ...card })),
    counts: {
      1: { hand: match.zones[1].hand.length, deck: match.zones[1].deck.length },
      [-1]: {
        hand: match.zones[-1].hand.length,
        deck: match.zones[-1].deck.length,
      },
    },
    discards: {
      1: match.zones[1].discard.map((card) => ({ ...card })),
      [-1]: match.zones[-1].discard.map((card) => ({ ...card })),
    },
  }
}

export function* constructedTurns(
  match: ConstructedMatch,
): Generator<ConstructedCommand> {
  if (match.result) return
  const actor = match.board.position.t as Color
  const hand = match.zones[actor].hand
  for (const turn of legalVariantTurns(match.board, hand)) {
    yield turn
    if (turn.card) continue
    for (let mask = 1; mask < 1 << hand.length; mask++) {
      const discardIds = hand
        .filter((_, i) => mask & (1 << i))
        .map((card) => card.instanceId)
        .sort()
      yield { ...turn, discardIds }
    }
  }
}

export function replayConstructed(
  config: ConstructedConfig,
  commands: readonly ConstructedCommand[],
) {
  return commands.reduce(applyConstructedTurn, createConstructedMatch(config))
}
