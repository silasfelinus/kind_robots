import { createError } from 'h3'
import { randomInt } from 'node:crypto'
import {
  CATALOG_VERSION,
  STARTER_DECKS,
  type DeckFormat,
} from '../../utils/checkmateChaos/cards'
import { initialPosition, toFen } from '../../utils/checkmateChaos/chess'
import { savedDeckCards } from '../../utils/checkmateChaos/deckBuilder'
import {
  createDraft,
  draftedMatchConfig,
  draftView,
  pickDraftCard,
  type DraftState,
} from '../../utils/checkmateChaos/draft'
import type { ConstructedConfig } from '../../utils/checkmateChaos/constructedMatch'
import type { Color } from '../../utils/checkmateChaos/effectSlots'
import { loadCollection } from './checkmateChaosCollection'
import type { AccountSaveTable } from './gameSaves'

// Participants come from the server-owned match record, never request JSON.
export type DeckParticipants = Readonly<Record<Color, number>>

function validAccount(id: number): boolean {
  return Number.isSafeInteger(id) && id > 0 && id !== 10
}

function verifyParticipants(seats: DeckParticipants) {
  if (
    !validAccount(seats[1]) ||
    !validAccount(seats[-1]) ||
    seats[1] === seats[-1]
  ) {
    throw createError({
      statusCode: 400,
      message: 'Invalid match participants',
    })
  }
}

function seatFor(seats: DeckParticipants, actor: number): Color {
  verifyParticipants(seats)
  if (actor === seats[1]) return 1
  if (actor === seats[-1]) return -1
  throw createError({ statusCode: 403, message: 'Not a match participant' })
}

// Only accept a catalog starter ID or a saved preset ID, not a client deck.
export async function resolveAccountDeck(
  table: AccountSaveTable,
  accountId: number,
  selection: unknown,
): Promise<string[]> {
  if (!validAccount(accountId)) {
    throw createError({ statusCode: 401, message: 'Sign in first' })
  }
  if (!selection || typeof selection !== 'object' || Array.isArray(selection)) {
    throw createError({ statusCode: 400, message: 'Invalid deck selection' })
  }
  const { kind, id } = selection as Record<string, unknown>
  if (typeof id === 'string' && kind === 'starter') {
    const starter = STARTER_DECKS.find((deck) => deck.id === id)
    if (starter) return [...starter.cards]
  }
  if (typeof id === 'string' && kind === 'saved') {
    const account = await loadCollection(table, accountId)
    const deck = savedDeckCards(account.state, account.decks, id)
    if (deck) return deck
  }
  throw createError({ statusCode: 400, message: 'Deck unavailable' })
}

// Call with selections already recorded by each authenticated participant.
// The returned configuration is server-only; keep deck order and seed private.
export async function accountMatchConfig(
  table: AccountSaveTable,
  seats: DeckParticipants,
  selections: Readonly<Record<Color, unknown>>,
): Promise<ConstructedConfig> {
  verifyParticipants(seats)
  const [white, black] = await Promise.all([
    resolveAccountDeck(table, seats[1], selections[1]),
    resolveAccountDeck(table, seats[-1], selections[-1]),
  ])
  return {
    version: 1,
    catalogVersion: CATALOG_VERSION,
    initialFen: toFen(initialPosition('classic')),
    seed: randomInt(0x100000000),
    scenario: null,
    decks: { 1: white, [-1]: black },
  }
}

export function createAccountDraft(
  seats: DeckParticipants,
  format: DeckFormat,
): DraftState {
  verifyParticipants(seats)
  return createDraft(randomInt(0x100000000), format)
}

export function accountDraftView(
  draft: DraftState,
  seats: DeckParticipants,
  actor: number,
) {
  return draftView(draft, seatFor(seats, actor))
}

export function applyAccountDraftPick(
  draft: DraftState,
  seats: DeckParticipants,
  actor: number,
  input: unknown,
): DraftState {
  const color = seatFor(seats, actor)
  if (!input || typeof input !== 'object' || Array.isArray(input)) {
    throw createError({ statusCode: 400, message: 'Invalid draft pick' })
  }
  const { instanceId, expectedCount } = input as Record<string, unknown>
  if (
    typeof instanceId !== 'string' ||
    typeof expectedCount !== 'number' ||
    !Number.isSafeInteger(expectedCount) ||
    expectedCount < 0
  ) {
    throw createError({ statusCode: 400, message: 'Invalid draft pick' })
  }
  // The caller must persist the resulting draft with the match revision CAS.
  // Never accept a client-supplied draft state or color.
  return pickDraftCard(draft, color, instanceId, expectedCount)
}

export function accountDraftMatchConfig(draft: DraftState): ConstructedConfig {
  return draftedMatchConfig(
    draft,
    toFen(initialPosition('classic')),
    randomInt(0x100000000),
  )
}
