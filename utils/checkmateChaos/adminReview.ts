import { COLLECTION_CARDS } from './collection'

export const REVIEW_PREFIX = '[Checkmate Chaos review] '
export const REVIEW_LIMIT = 6000
export type ReviewReceipt = { id: number; status: string }
export type ReviewReceipts = Record<string, ReviewReceipt>

export function reviewInput(input: unknown) {
  if (!input || typeof input !== 'object' || Array.isArray(input)) return null
  const { cardId, note } = input as Record<string, unknown>
  if (
    typeof note !== 'string' ||
    !note.trim() ||
    note.trim().length > REVIEW_LIMIT
  )
    return null
  const card = COLLECTION_CARDS.find((entry) => entry.id === cardId)
  if (cardId !== null && !card) return null
  return {
    key: card?.id ?? 'general',
    title:
      REVIEW_PREFIX +
      (card?.id ?? 'general') +
      ' · ' +
      (card?.title ?? 'General feedback'),
    description: [
      'Conductor project: checkmate-chaos',
      'Card ID: ' + (card?.id ?? 'general'),
      card ? 'Card: ' + card.title : 'Scope: general',
      '',
      note.trim(),
    ].join('\n'),
  }
}

export function reviewReceipts(
  rows: readonly { id: number; title: string; status: string }[],
): ReviewReceipts {
  const result: ReviewReceipts = {}
  const valid = new Set(['general', ...COLLECTION_CARDS.map((card) => card.id)])
  for (const row of rows) {
    if (!row.title.startsWith(REVIEW_PREFIX)) continue
    const key = row.title.slice(REVIEW_PREFIX.length).split(' · ')[0]!
    if (valid.has(key) && (!result[key] || result[key].id < row.id))
      result[key] = { id: row.id, status: row.status }
  }
  return result
}
