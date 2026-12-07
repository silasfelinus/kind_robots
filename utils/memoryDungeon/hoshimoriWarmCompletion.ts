import {
  HOSHIMORI_WARM_SITES,
  HOSHIMORI_OVEN_ROOMS,
  hoshimoriVesperReckoning,
  hoshimoriOvenFinalGuardianResolution,
  restoreHoshimoriWarm,
  type HoshimoriWarmProgress,
} from './hoshimoriWarm'
import {
  completeMemoryExperience,
  type MemoryCampaignProgress,
} from './reimaginerCampaign'

/** An earned transition requires the complete village and every Oven hearing. */
export function hoshimoriWarmExitReady(
  progress: HoshimoriWarmProgress,
): boolean {
  return (
    progress.current === '8,8' &&
    !progress.ovenRoom &&
    HOSHIMORI_WARM_SITES.every((site) => Boolean(progress.choices[site.key])) &&
    HOSHIMORI_OVEN_ROOMS.every((room) =>
      Boolean(progress.ovenChoices[room.id]),
    ) &&
    Boolean(hoshimoriVesperReckoning(progress)) &&
    Boolean(hoshimoriOvenFinalGuardianResolution(progress))
  )
}

export function concludeHoshimoriWarm(
  campaign: MemoryCampaignProgress,
  progress: HoshimoriWarmProgress,
): MemoryCampaignProgress | null {
  if (!campaign.completed.includes('e06') || campaign.completed.includes('e07'))
    return null
  const verified = restoreHoshimoriWarm(progress)
  if (!verified || !hoshimoriWarmExitReady(verified)) return null
  try {
    return completeMemoryExperience(campaign, 'e07')
  } catch {
    return null
  }
}
