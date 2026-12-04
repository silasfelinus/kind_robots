import { coreEndingArtPath } from './authoredDungeon/art'
import { restoreMemoryCampaignProgress } from './campaignPersistence'
import {
  memoryCoreEnding,
  memoryCoreEndingId,
  type MemoryCampaignProgress,
} from './reimaginerCampaign'

/** Store completed campaign evidence, not unlock claims or unearned titles. */
export function restoreEarnedEndings(raw: unknown): MemoryCampaignProgress[] {
  if (!Array.isArray(raw)) return []
  const seen = new Set<number>()
  const earned: MemoryCampaignProgress[] = []
  for (const candidate of raw.slice(0, 32)) {
    try {
      const progress = restoreMemoryCampaignProgress(candidate)
      const id = memoryCoreEndingId(progress)
      if (id === null || seen.has(id)) continue
      seen.add(id)
      earned.push(progress)
    } catch {
      // Ignore an invalid historical snapshot without hiding valid ones.
    }
  }
  return earned
}

export function recordEarnedEnding(
  earned: MemoryCampaignProgress[],
  progress: MemoryCampaignProgress,
): MemoryCampaignProgress[] {
  const id = memoryCoreEndingId(progress)
  if (id === null || earned.some((entry) => memoryCoreEndingId(entry) === id))
    return earned
  const restored = restoreEarnedEndings([progress])
  if (!restored.length || memoryCoreEndingId(restored[0]!) !== id) return earned
  return [...earned, restored[0]!]
}

export function earnedEndingGallery(earned: readonly MemoryCampaignProgress[]) {
  return earned.flatMap((progress) => {
    const ending = memoryCoreEnding(progress)
    return ending ? [{ ...ending, artPath: coreEndingArtPath(ending.id) }] : []
  })
}
