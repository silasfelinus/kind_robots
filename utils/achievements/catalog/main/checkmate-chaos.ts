import type { GameAchievementDef } from '../../gameAchievements'
import { COLLECTION_AWARDS } from '../../../checkmateChaos/collectionAwards'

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
    artPrompt:
      award.art +
      '. Original square painted comic-fantasy medal, dramatic dark checkerboard background, gold border, jewel tones, no lettering. Frame the central object with engraved filigree, luminous rim lighting, and a clean silhouette readable at badge size.',
  }))
