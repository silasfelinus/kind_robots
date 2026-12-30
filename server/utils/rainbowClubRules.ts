import { malariaProgressComplete } from '../../utils/malariaProgressRules'

export const normalizeClubName = (name: string) =>
  name.normalize('NFKC').trim().replace(/\s+/g, ' ').toLowerCase()

export function canDiscoverClub(recorded: unknown) {
  return (
    Array.isArray(recorded) &&
    malariaProgressComplete(
      recorded.filter((pitch) => typeof pitch === 'string'),
    )
  )
}

export function nextClubState(
  current: string | undefined,
  action: 'guess' | 'join',
  correct: boolean,
) {
  if (action === 'guess')
    return !correct ? null : current === 'joined' ? 'joined' : 'invited'
  return current === 'invited' || current === 'joined' ? 'joined' : null
}
