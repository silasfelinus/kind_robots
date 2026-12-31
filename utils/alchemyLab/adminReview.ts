// Owner review receipts for Alchemy Lab globes (alchemy-lab/t-014).
// Todos are the durable record; this file only names and reads them.
import { ELEMENTS } from './catalog'
import { elementOf } from './engine'

export const REVIEW_PREFIX = '[Alchemy Lab review] '
export const REVIEW_LIMIT = 6000
export type ReviewReceipt = { id: number; status: string }
export type ReviewReceipts = Record<string, ReviewReceipt>

export function reviewInput(input: unknown) {
  if (!input || typeof input !== 'object' || Array.isArray(input)) return null
  const { elementId, note } = input as Record<string, unknown>
  if (
    typeof note !== 'string' ||
    !note.trim() ||
    note.trim().length > REVIEW_LIMIT
  )
    return null
  const element = typeof elementId === 'string' ? elementOf(elementId) : null
  if (elementId !== null && !element) return null
  const lines = [
    'Conductor project: alchemy-lab',
    'Element ID: ' + (element?.id ?? 'general'),
    element ? 'Globe: ' + element.name : 'Scope: general',
  ]
  if (element) lines.push('Interior: ' + element.globe)
  lines.push('', note.trim())
  return {
    key: element?.id ?? 'general',
    note: note.trim(),
    title:
      REVIEW_PREFIX +
      (element?.id ?? 'general') +
      ' · ' +
      (element?.name ?? 'General feedback'),
    description: lines.join('\n'),
  }
}

export function appendReviewFollowUp(
  existing: string | null | undefined,
  note: string,
  adminId: number,
) {
  const current = (existing ?? '').trimEnd()
  const next = note.trim()
  if (!next) return current
  if (current.includes(next)) return current
  const block = next + '\n\nSubmitted by admin #' + adminId
  return current ? current + '\n\nFollow-up:\n' + block : block
}

export function reviewReceipts(
  rows: readonly { id: number; title: string; status: string }[],
): ReviewReceipts {
  const result: ReviewReceipts = {}
  const valid = new Set(['general', ...ELEMENTS.map((entry) => entry.id)])
  for (const row of rows) {
    if (!row.title.startsWith(REVIEW_PREFIX)) continue
    const key = row.title.slice(REVIEW_PREFIX.length).split(' · ')[0]!
    if (valid.has(key) && (!result[key] || result[key].id < row.id))
      result[key] = { id: row.id, status: row.status }
  }
  return result
}

export function reviewTitlePrefix(key: string) {
  return REVIEW_PREFIX + key + ' · '
}

export function reviewAllowed(auth: {
  isAdmin: boolean
  user: { id: number; isGuest?: boolean | null }
}) {
  return auth.isAdmin && !auth.user.isGuest && auth.user.id !== 10
}
