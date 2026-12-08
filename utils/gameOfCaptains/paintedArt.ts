import { COUCH_ONBOARDING_ART_IDS } from './onboardingArt'
import { COUCH_VOYAGE_ART_IDS } from './voyagePaintings'
import { COUCH_EXPRESSION_ART_IDS } from './expressionPaintings'
import { COUCH_CONSEQUENCE_ART_IDS } from './consequencePaintings'
import { COUCH_CASINO_EPISODE_ART_IDS } from './casinoEpisodePaintings'
import { COUCH_EPISODE_ART_IDS } from './episodePaintings'
import { COUCH_EXPEDITION_ART_IDS } from './multiplayer/expeditionPaintings'

/** Every curated Space Couch painting served by /api/game-of-captains/onboarding-art. */
export const COUCH_PAINTED_ART_IDS: Readonly<Record<string, number>> = {
  ...COUCH_ONBOARDING_ART_IDS,
  ...COUCH_VOYAGE_ART_IDS,
  ...COUCH_EXPRESSION_ART_IDS,
  ...COUCH_CONSEQUENCE_ART_IDS,
  ...COUCH_CASINO_EPISODE_ART_IDS,
  ...COUCH_EPISODE_ART_IDS,
  ...COUCH_EXPEDITION_ART_IDS,
}
