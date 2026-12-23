import { ASSISTS, isAssistKind } from './assists'
import { ENEMIES, isEnemyKind } from './enemies'

export const BHOP_REVIEW_LIMIT = 4000
export const BHOP_REVIEW_PREFIX = '[Bhop Ring review]'

export function buildBhopReview(
  input: unknown,
): { title: string; description: string } | null {
  if (!input || typeof input !== 'object') return null
  const { target, note } = input as Record<string, unknown>
  const text = typeof note === 'string' ? note.trim() : ''
  if (!text || text.length > BHOP_REVIEW_LIMIT) return null
  if (target === 'general')
    return { title: `${BHOP_REVIEW_PREFIX} Whole game`, description: text }
  const about = isEnemyKind(target)
    ? {
        ...ENEMIES[target],
        label: `Enemy: ${ENEMIES[target].name} (${target}), threat ${ENEMIES[target].threat}`,
      }
    : isAssistKind(target)
      ? {
          ...ASSISTS[target],
          label: `Assist: ${ASSISTS[target].name} (${target})`,
        }
      : null
  if (!about) return null
  return {
    title: `${BHOP_REVIEW_PREFIX} ${about.name}`,
    description: [
      about.label,
      `Does: ${about.does}`,
      '',
      text,
      '',
      'Conductor: fold this into projects/bhop-ring.',
    ].join('\n'),
  }
}
