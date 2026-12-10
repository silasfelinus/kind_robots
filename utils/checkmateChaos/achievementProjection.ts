import { collectionAward, type CollectionAwardId } from './collectionAwards'

export const CHAOS_ACHIEVEMENT_PREFIX = 'checkmate-chaos-'
export function isChaosAchievement(code: string | null | undefined) {
  return Boolean(code?.toLowerCase().startsWith(CHAOS_ACHIEVEMENT_PREFIX))
}
export function chaosAwardCode(id: CollectionAwardId) {
  return CHAOS_ACHIEVEMENT_PREFIX + id
}
export function earnedChaosAchievement(
  code: string | null | undefined,
  claimed: readonly CollectionAwardId[],
) {
  if (!isChaosAchievement(code)) return false
  const award = collectionAward(
    code!.toLowerCase().slice(CHAOS_ACHIEVEMENT_PREFIX.length),
  )
  return Boolean(award && claimed.includes(award.id))
}
