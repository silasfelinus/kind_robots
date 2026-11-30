import { CARDS, type CardKind, type TeamId } from './prototypes'

export type ReviewLevel = 'all' | 1 | 2 | 3
export type ReviewFaction = 'all' | TeamId | 'mercenary'
export type ReviewKind = 'all' | CardKind

export const SLIME_REVIEW_NOTE_LIMIT = 6000
export const SLIME_REVIEW_PREFIX = '[Slime City review]'

export function reviewCards(faction: ReviewFaction, kind: ReviewKind) {
  return CARDS.filter(
    (card) =>
      (faction === 'all' || card.team === faction) &&
      (kind === 'all' || card.kind === kind),
  )
}

export function buildSlimeReview(input: unknown) {
  if (!input || typeof input !== 'object' || Array.isArray(input)) return null
  const { cardId, level, note } = input as Record<string, unknown>
  if (
    typeof note !== 'string' ||
    !note.trim() ||
    note.trim().length > SLIME_REVIEW_NOTE_LIMIT ||
    (level !== 'all' && level !== 1 && level !== 2 && level !== 3)
  ) {
    return null
  }

  if (cardId === null) {
    if (level !== 'all') return null
    return {
      title: SLIME_REVIEW_PREFIX + ' General feedback',
      description:
        'Conductor project: slime-city\nScope: general\n\n' + note.trim(),
    }
  }

  const card = CARDS.find((entry) => entry.id === cardId)
  if (!card) return null
  const scope = level === 'all' ? 'All evolutions' : 'Level ' + level
  return {
    title: SLIME_REVIEW_PREFIX + ' ' + card.name + ' · ' + scope,
    description: [
      'Conductor project: slime-city',
      'Card ID: ' + card.id,
      'Card: ' + card.name,
      'Faction: ' + card.team,
      'Type: ' + card.kind,
      'Scope: ' + scope,
      '',
      note.trim(),
    ].join('\n'),
  }
}
