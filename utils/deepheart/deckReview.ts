import { DELVE_FAMILIES } from './deckbuilding/delveCatalog'

export const DECK_REVIEW_LIMIT = 1200
export function buildDeepheartDeckReview(input: unknown) {
  if (!input || typeof input !== 'object') return null
  const raw = input as Record<string, unknown>
  if (typeof raw.note !== 'string') return null
  const note = raw.note.trim()
  if (!note || note.length > DECK_REVIEW_LIMIT) return null
  if (raw.family === null) {
    return {
      title: 'Deepheart: general deckbuilding review',
      description:
        'Project: deepheart\nReview target: deckbuilding catalog\n\n' + note,
    }
  }
  const family = DELVE_FAMILIES.find((entry) => entry.id === raw.family)
  if (!family) return null
  return {
    title: 'Deepheart: review ' + family.tiers[0].name,
    description:
      'Project: deepheart\nCard family: ' +
      family.id +
      '\nTiers: ' +
      family.tiers.map((face) => face.name).join(' / ') +
      '\n\n' +
      note,
  }
}
