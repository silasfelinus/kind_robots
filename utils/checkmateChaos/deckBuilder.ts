import { cardById, COPY_LIMIT, DECK_POINTS, DECK_SIZE, deckCost } from './cards'
import { ownsLegalDeck, type CollectionState } from './collection'

export function deckIdValid(id: unknown): id is string {
  return (
    typeof id === 'string' &&
    /^[a-zA-Z0-9_-]{1,80}$/.test(id) &&
    !['__proto__', 'constructor', 'prototype'].includes(id)
  )
}

export function deckCopyCount(cards: readonly string[], id: string): number {
  return cards.filter((card) => card === id).length
}

export function canAddDeckCard(
  state: CollectionState,
  cards: readonly string[],
  id: string,
): boolean {
  const card = cardById(id)
  const cost = deckCost(cards)
  return Boolean(
    card &&
    cost !== null &&
    cards.length < DECK_SIZE &&
    cost + card.points <= DECK_POINTS &&
    deckCopyCount(cards, id) < Math.min(COPY_LIMIT, state.owned[id] ?? 0),
  )
}

export function addDeckCard(
  state: CollectionState,
  cards: readonly string[],
  id: string,
): string[] {
  if (!canAddDeckCard(state, cards, id))
    throw new Error('Card exceeds deck limits')
  return [...cards, id]
}

export function removeDeckCard(
  cards: readonly string[],
  index: number,
): string[] {
  if (!Number.isInteger(index) || index < 0 || index >= cards.length)
    return [...cards]
  return cards.filter((_, i) => i !== index)
}

export function savedDeckCards(
  state: CollectionState,
  decks: Record<string, string[]>,
  id: string,
): string[] | null {
  if (!deckIdValid(id) || !Object.hasOwn(decks, id)) return null
  const cards = decks[id]
  return cards && ownsLegalDeck(state, cards) ? [...cards] : null
}
