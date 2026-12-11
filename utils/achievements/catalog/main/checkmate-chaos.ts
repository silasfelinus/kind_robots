import type { GameAchievementDef } from '../../gameAchievements'
import {
  COLLECTION_AWARDS,
  GAMEPLAY_AWARD_BADGES,
} from '../../../checkmateChaos/collectionAwards'

// Existing original medallions, verified by the game's art receipt ledger.
const originalBadges: Partial<Record<string, number>> = {
  'booster-beginner': 287124,
  collector: 287125,
  'first-deck': 287123,
  ...Object.fromEntries(
    Object.entries(GAMEPLAY_AWARD_BADGES).map(([id, badge]) => [
      id,
      badge?.imageId,
    ]),
  ),
}

export const CHECKMATE_CHAOS_ACHIEVEMENTS: GameAchievementDef[] =
  COLLECTION_AWARDS.map((award) => ({
    game: 'checkmate-chaos',
    key: award.id,
    tier: award.tier,
    label: award.title,
    message: award.title + ' earned!',
    tooltip: award.description + '.',
    subtleHint: 'Build a collection of curious chess magic.',
    icon: 'kind-icon:cards',
    rule: { kind: 'event' },
    ...(originalBadges[award.id]
      ? { artImageId: originalBadges[award.id] }
      : {}),
    artPrompt:
      award.art +
      '. A painted comic fantasy medallion on a dark checkerboard of plum and midnight blue. Polished golden filigree curls around the central object. Amber light catches its edges and rich jewel colors glow against the dark squares.',
  }))
