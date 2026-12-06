import { SPACE_COUCH_EXPEDITION_CATALOG } from './expeditionCatalog'

export const EXPEDITION_REVIEW_LIMIT = 6000
export const EXPEDITION_REVIEW_DECK = Object.entries(
  SPACE_COUCH_EXPEDITION_CATALOG,
).flatMap(([deck, cards]) => cards.map((card) => ({ deck, ...card })))

export function buildExpeditionReview(input: unknown) {
  if (!input || typeof input !== 'object') return null
  const body = input as Record<string, unknown>
  const note = typeof body.note === 'string' ? body.note.trim() : ''
  if (!note || note.length > EXPEDITION_REVIEW_LIMIT) return null
  if (body.kind === 'general' && body.cardId === null)
    return {
      title: '[Space Couch expedition review] General note',
      description: note + '\n\nConductor: projects/game-of-captains.',
    }
  if (body.kind !== 'card' && body.kind !== 'art') return null
  const card = EXPEDITION_REVIEW_DECK.find((entry) => entry.id === body.cardId)
  if (!card) return null
  const art =
    card.art.kind === 'shipped' ? card.art.url : card.art.key
  return {
    title: '[Space Couch expedition review] ' + card.name + ' · ' + body.kind,
    description: [
      'Deck: ' + card.deck,
      'Card: ' + card.id,
      'Rules: ' + card.rules,
      'Art: ' + art,
      'Provenance: ' + card.provenance,
      '',
      note,
      '',
      'Conductor: projects/game-of-captains; revise the card or commission art as requested.',
    ].join('\n'),
  }
}
