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
      '. A painted comic fantasy medallion on a dark checkerboard of plum and midnight blue. Polished golden filigree curls around the central object. Amber light catches its edges and rich jewel colors glow against the dark squares.',
  }))
