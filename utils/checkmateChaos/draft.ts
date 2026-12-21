import {
  CATALOG_VERSION,
  DECK_FORMATS,
  type DeckFormat,
  DRAFT_POOL,
  cardById,
  deckCost,
  isLegalDeck,
} from './cards'
import { createPile } from './cardZones'
import { CHAOS_SCHEDULE } from './chaosClock'
import type { Color } from './effectSlots'
import type { CardInstance } from './legalTurns'
import type { ConstructedConfig } from './constructedMatch'

export const DRAFT_VERSION = 1

type DraftSeat = {
  remaining: readonly CardInstance[]
  picks: readonly CardInstance[]
}

export type DraftState = {
  version: typeof DRAFT_VERSION
  seed: number
  format: DeckFormat
  seats: Record<Color, DraftSeat>
}

export function createDraft(
  seed: number,
  format: DeckFormat = 'standard',
): DraftState {
  if (!Object.hasOwn(DECK_FORMATS, format)) throw new Error('Unknown format')
  const pool = createPile(DRAFT_POOL, seed, 'draft').deck
  const seat = (): DraftSeat => ({
    remaining: pool.map((card) => ({ ...card })),
    picks: [],
  })
  const draft: DraftState = {
    version: DRAFT_VERSION,
    seed,
    format,
    seats: { 1: seat(), [-1]: seat() },
  }
  if (!canFinishDraft(draft.seats[1], format))
    throw new Error('Draft cannot finish')
  return draft
}

// Each remaining instance is unique. Respect existing picks and copy caps,
// then find the cheapest possible completion; all costs are positive.
export function canFinishDraft(
  seat: DraftSeat,
  format: DeckFormat = 'standard',
): boolean {
  if (!Object.hasOwn(DECK_FORMATS, format)) return false
  const limits = DECK_FORMATS[format]
  const ids = seat.picks.map((card) => card.cardId)
  const cost = deckCost(ids)
  if (cost === null || cost > limits.points || ids.length > limits.size)
    return false
  const counts = new Map<string, number>()
  for (const id of ids) {
    const count = (counts.get(id) ?? 0) + 1
    if (count > limits.copies) return false
    counts.set(id, count)
  }
  const sorted = [...seat.remaining].sort(
    (a, b) =>
      (cardById(a.cardId)?.points ?? Infinity) -
      (cardById(b.cardId)?.points ?? Infinity),
  )
  let total = cost
  let size = ids.length
  for (const card of sorted) {
    if (size === limits.size) break
    const definition = cardById(card.cardId)
    const count = counts.get(card.cardId) ?? 0
    if (!definition || count >= limits.copies) continue
    counts.set(card.cardId, count + 1)
    total += definition.points
    size++
  }
  return size === limits.size && total <= limits.points
}

function withPick(
  seat: DraftSeat,
  instanceId: string,
  format: DeckFormat,
): DraftSeat | null {
  const limits = DECK_FORMATS[format]
  const card = seat.remaining.find((item) => item.instanceId === instanceId)
  if (!card || seat.picks.length >= limits.size) return null
  const next = {
    picks: [...seat.picks, card],
    remaining: seat.remaining.filter((item) => item.instanceId !== instanceId),
  }
  return canFinishDraft(next, format) ? next : null
}

export function draftView(draft: DraftState, color: Color) {
  const seat = draft.seats[color]
  return {
    limits: DECK_FORMATS[draft.format],
    picks: seat.picks.map((card) => ({ ...card })),
    options: seat.remaining.map((card) => ({
      ...card,
      enabled: Boolean(withPick(seat, card.instanceId, draft.format)),
    })),
    ready: isLegalDeck(
      seat.picks.map((card) => card.cardId),
      draft.format,
    ),
    otherReady: isLegalDeck(
      draft.seats[color === 1 ? -1 : 1].picks.map((card) => card.cardId),
      draft.format,
    ),
  }
}

export function pickDraftCard(
  draft: DraftState,
  color: Color,
  instanceId: string,
  expectedCount: number,
): DraftState {
  const seat = draft.seats[color]
  if (
    !seat ||
    draft.version !== DRAFT_VERSION ||
    seat.picks.length !== expectedCount
  ) {
    throw new Error('Stale draft pick')
  }
  const next = withPick(seat, instanceId, draft.format)
  if (!next) throw new Error('Pick cannot complete a legal deck')
  return { ...draft, seats: { ...draft.seats, [color]: next } }
}

export function chooseDraftCpuCard(
  view: ReturnType<typeof draftView>,
): string | null {
  const candidates = view.options.filter((card) => card.enabled)
  const score = (id: string) => {
    const card = cardById(id)!
    return (
      (card.timing === 'continuous' ? 5 : card.timing === 'instant' ? 3 : 2) -
      card.points -
      view.picks.filter((pick) => pick.cardId === id).length
    )
  }
  candidates.sort((a, b) => score(b.cardId) - score(a.cardId))
  return candidates[0]?.instanceId ?? null
}

export function completeCpuDraft(draft: DraftState, color: Color): DraftState {
  let next = draft
  while (!draftView(next, color).ready) {
    const view = draftView(next, color)
    const pick = chooseDraftCpuCard(view)
    if (!pick) throw new Error('No legal draft completion')
    next = pickDraftCard(next, color, pick, view.picks.length)
  }
  return next
}

export function draftedMatchConfig(
  draft: DraftState,
  initialFen: string,
  matchSeed: number,
): ConstructedConfig {
  const decks = {
    1: draft.seats[1].picks.map((card) => card.cardId),
    [-1]: draft.seats[-1].picks.map((card) => card.cardId),
  }
  if (
    !isLegalDeck(decks[1], draft.format) ||
    !isLegalDeck(decks[-1], draft.format)
  )
    throw new Error('Draft unfinished')
  return {
    version: 1,
    catalogVersion: CATALOG_VERSION,
    initialFen,
    seed: matchSeed,
    scenario: null,
    decks,
    deckFormat: draft.format,
    chaos: CHAOS_SCHEDULE,
  }
}
