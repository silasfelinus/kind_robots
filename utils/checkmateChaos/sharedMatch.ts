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
import { CATALOG_VERSION, cardById } from './cards'
import { appendDiscard, createPile, drawOne, type CardPile } from './cardZones'
import { parseFen, toFen } from './chess'
import type { Scenario } from './effectSlots'
import {
  legalVariantTurns,
  variantOutcome,
  type CardInstance,
  type VariantOutcome,
} from './legalTurns'
import {
  createVariantState,
  resolveVariantTurn,
  type VariantState,
  type VariantTurn,
} from './variantTurns'

export const SHARED_VERSION = 1
export const SHARED_POOL_VERSION = 'shared-pool-v1'

// A frozen, ownership-independent introductory pool. Balance changes
// require a new pool version so existing accepted logs remain replayable.
export const SHARED_POOL = [
  'pawn-parade',
  'pawn-parade',
  'horse-trade',
  'horse-trade',
  'bishop-bargain',
  'rook-relay',
  'court-dance',
  'switcheroo',
  'change-of-plans',
  'new-vocation',
  'tower-to-trot',
  'tower-to-temple',
  'royal-disguise',
  'reinforcement',
  'reinforcement',
  'advance-party',
  'side-step',
  'backstep',
  'little-detour',
  'clear-the-air',
  'rook-guard',
  'bishop-guard',
  'knight-guard',
  'pawn-guard',
  'pawn-garden',
  'light-dark-repeat',
  'pawn-sidecar',
  'knight-skyhook',
  'knight-escort',
  'bishop-apprentice',
  'rook-looking-glass',
  'knight-foundry',
  'pawn-skates',
  'queen-s-wings',
  'drawbridge-jam',
  'short-march',
] as const

export type SharedConfig = {
  version: typeof SHARED_VERSION
  catalogVersion: typeof CATALOG_VERSION
  poolVersion: typeof SHARED_POOL_VERSION
  initialFen: string
  seed: number
  scenario: Scenario | null
  chaos?: ChaosSchedule
}

export type SharedRow = [
  CardInstance | null,
  CardInstance | null,
  CardInstance | null,
]

export type SharedCommand = VariantTurn & { expectedPly: number }

export type SharedOutcome =
  | VariantOutcome
  | { kind: 'resignation'; winner: 1 | -1 }
  | { kind: 'draw'; reason: 'fivefold' }

export type SharedMatch = {
  board: VariantState
  row: SharedRow
  pile: CardPile
  history: string[]
  publicMoves?: PublicMove[]
  result: SharedOutcome | null
  chaos?: ChaosClock
}

function visibleCards(row: SharedRow): CardInstance[] {
  return row.filter((card): card is CardInstance => card !== null)
}

export function sharedRepetitionKey(
  match: Pick<SharedMatch, 'board' | 'row' | 'pile' | 'chaos'>,
): string {
  const { board, row, pile } = match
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
    row.map((card) => card?.instanceId ?? null),
    pile.deck.map((card) => card.instanceId),
    pile.discard.map((card) => card.instanceId),
    pile.rng,
    ...(match.chaos ? [chaosPhase(match.chaos, board.ply)] : []),
  ])
}

function adjudicate(match: SharedMatch): SharedMatch {
  const terminal = variantOutcome(match.board, visibleCards(match.row))
  const key = sharedRepetitionKey(match)
  const history = [...match.history, key]
  return {
    ...match,
    history,
    result:
      terminal ??
      (history.filter((item) => item === key).length >= 5
        ? { kind: 'draw', reason: 'fivefold' }
        : null),
  }
}

export function createSharedMatch(config: SharedConfig): SharedMatch {
  if (
    config.version !== SHARED_VERSION ||
    config.catalogVersion !== CATALOG_VERSION ||
    config.poolVersion !== SHARED_POOL_VERSION ||
    !Number.isSafeInteger(config.seed) ||
    ![null, 'alternate-destination', 'pawn-after-move'].includes(
      config.scenario,
    )
  )
    throw new Error('Invalid shared match configuration')

  let pile = createPile(SHARED_POOL, config.seed, 'shared')
  const row: SharedRow = [null, null, null]
  for (let index = 0; index < row.length; index++) {
    const drawn = drawOne(pile)
    row[index] = drawn.card
    pile = drawn.pile
  }
  const chaos = createChaosClock(config.chaos, config.seed)
  return adjudicate({
    board: createVariantState(
      parseFen(config.initialFen),
      config.scenario,
      chaosStacks(config.chaos),
    ),
    row,
    pile,
    history: [],
    publicMoves: [],
    result: null,
    ...(chaos ? { chaos } : {}),
  })
}

export function applySharedTurn(
  match: SharedMatch,
  command: SharedCommand,
): SharedMatch {
  if (match.result) throw new Error('Match finished')
  if (
    command.expectedPly !== match.board.ply ||
    Object.keys(command).some(
      (key) => !['expectedPly', 'card', 'move', 'pawnSquare'].includes(key),
    )
  )
    throw new Error('Stale or invalid shared turn')

  const played = command.card
  const index = played
    ? match.row.findIndex((card) => card?.instanceId === played.instanceId)
    : -1
  const instance = index < 0 ? null : match.row[index]!
  if (played && (!instance || played.cardId !== instance.cardId)) {
    throw new Error('Card not in shared row')
  }

  // No mutation or draw until all board and effect steps validate.
  const resolved = resolveVariantTurn(match.board, command)
  let pile = appendDiscard(
    match.pile,
    resolved.retired
      .filter((slot) => slot.source !== 'chaos')
      .map(({ instanceId, cardId }) => ({ instanceId, cardId })),
  )
  const row: SharedRow = [...match.row]
  if (instance) {
    if (cardById(instance.cardId)?.timing === 'instant') {
      pile = appendDiscard(pile, [instance])
    }
    const drawn = drawOne(pile)
    row[index] = drawn.card
    pile = drawn.pile
  }
  const landed = match.chaos
    ? landChaosRule(resolved.state, match.chaos, visibleCards(row))
    : null
  return adjudicate({
    ...match,
    board: landed?.board ?? resolved.state,
    ...(landed ? { chaos: landed.clock } : {}),
    row,
    pile,
    publicMoves: appendPublicMove(
      match.publicMoves,
      resolved.state.ply,
      match.board.position.t as 1 | -1,
      command,
      landed?.landing,
      [...resolved.events, ...(landed?.events ?? [])],
    ),
  })
}

export function* sharedTurns(match: SharedMatch): Generator<SharedCommand> {
  if (match.result) return
  for (const turn of legalVariantTurns(match.board, visibleCards(match.row))) {
    yield { ...turn, expectedPly: match.board.ply }
  }
}

// Identical public projection for either seat. Never expose raw match
// history, future deck order, seed or RNG to a network participant.
export function sharedView(match: SharedMatch) {
  return {
    board: structuredClone(match.board),
    publicMoves: (match.publicMoves ?? []).map((move) => ({ ...move })) as
      PublicMove[] | undefined,
    result: match.result ? { ...match.result } : null,
    chaos: chaosCountdown(match.chaos, match.board.ply),
    row: match.row.map((card) => (card ? { ...card } : null)),
    deckCount: match.pile.deck.length,
    discard: match.pile.discard.map((card) => ({ ...card })),
    revision: match.board.ply,
  }
}

export function replayShared(
  config: SharedConfig,
  commands: readonly SharedCommand[],
): SharedMatch {
  return commands.reduce(applySharedTurn, createSharedMatch(config))
}
