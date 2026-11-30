import { CARDS, type CardKind, type TeamId } from './prototypes'

export type ReviewLevel = 'all' | 1 | 2 | 3
export type ReviewFaction = 'all' | TeamId | 'mercenary'
export type ReviewKind = 'all' | CardKind
export type ReviewStatus = 'all' | 'cleared' | 'uncleared'

export const SLIME_REVIEW_NOTE_LIMIT = 6000
export const SLIME_REVIEW_PREFIX = '[Slime City review]'

export function reviewCards(faction: ReviewFaction, kind: ReviewKind) {
  return CARDS.filter(
    (card) =>
      (faction === 'all' || card.team === faction) &&
      (kind === 'all' || card.kind === kind),
  )
}

export function parseClearedCards(raw: string | null): string[] {
  try {
    const value: unknown = JSON.parse(raw ?? '[]')
    if (!Array.isArray(value)) return []
    const valid = new Set(CARDS.map((card) => card.id))
    return [
      ...new Set(
        value.filter(
          (id): id is string => typeof id === 'string' && valid.has(id),
        ),
      ),
    ]
  } catch {
    return []
  }
}

export function setCardCleared(
  ids: readonly string[],
  cardId: string,
  cleared: boolean,
): string[] {
  if (!CARDS.some((card) => card.id === cardId)) return [...ids]
  const next = new Set(ids)
  if (cleared) next.add(cardId)
  else next.delete(cardId)
  return [...next]
}

export function filterReviewStatus(
  cards: ReturnType<typeof reviewCards>,
  cleared: ReadonlySet<string>,
  status: ReviewStatus,
) {
  if (status === 'all') return cards
  return cards.filter((card) => cleared.has(card.id) === (status === 'cleared'))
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
