import {
  FURNACE_ENDINGS,
  FURNACE_OF_NAMES,
  type FurnaceProgress,
} from './furnaceOfNames'
import {
  HOSHIMORI_NIGHT_SITES,
  restoreHoshimoriNight,
  type NightProgress,
} from './hoshimoriNight'
import {
  chooseMemoryPairEnding,
  completeMemoryExperience,
  type MemoryCampaignProgress,
} from './reimaginerCampaign'

const COUNCIL_ENDINGS = {
  'allow-departure': 'unbar-all-doors',
  'require-consent': 'keep-shelter-charter',
} as const

/**
 * Closes e08 only after the complete authored night route and a real Furnace
 * exit have both replayed successfully. The council choice owns the campaign
 * consequence; the three Furnace endings remain distinct local outcomes.
 */
export function concludeHoshimoriNight(
  campaign: MemoryCampaignProgress,
  night: NightProgress,
  furnace: FurnaceProgress,
): MemoryCampaignProgress | null {
  if (
    campaign.completed.includes('e08') ||
    !campaign.completed.includes('e07') ||
    !furnace.completed ||
    !furnace.ending ||
    !FURNACE_ENDINGS.includes(furnace.ending)
  )
    return null

  const restored = restoreHoshimoriNight(
    JSON.parse(JSON.stringify(night)) as unknown,
  )
  if (
    !restored ||
    restored.visited.length !== HOSHIMORI_NIGHT_SITES.length ||
    Object.keys(restored.choices).length !== HOSHIMORI_NIGHT_SITES.length
  )
    return null

  // The night bakery decision determines the entry. Do not trust a
  // caller-supplied completed flag or a different entry's dungeon history.
  const entry =
    restored.choices['4,3'] === 'feed-without-claim' ? 'unnamed' : 'named'
  if (furnace.entry !== entry) return null
  const replayed = FURNACE_OF_NAMES.restore(furnace, entry)
  if (
    !replayed.completed ||
    replayed.ending !== furnace.ending ||
    !replayed.guardianPassed ||
    replayed.decisions['FN-36'] !== 'climb' ||
    replayed.current !== furnace.current ||
    replayed.battery !== furnace.battery ||
    replayed.evidence !== furnace.evidence ||
    replayed.trust !== furnace.trust ||
    replayed.danger !== furnace.danger ||
    Object.keys(replayed.decisions).length !==
      Object.keys(furnace.decisions ?? {}).length ||
    Object.entries(replayed.decisions).some(
      ([room, choice]) => furnace.decisions[room] !== choice,
    )
  )
    return null

  const councilChoice = restored.choices['4,4']
  const pairEnding =
    COUNCIL_ENDINGS[councilChoice as keyof typeof COUNCIL_ENDINGS]
  if (!pairEnding) return null

  try {
    const decided = chooseMemoryPairEnding(campaign, 'e08', pairEnding)
    return completeMemoryExperience(decided, 'e08')
  } catch {
    return null
  }
}
