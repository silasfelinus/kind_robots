import { CAMPAIGNS } from './campaigns'
import { ENDING_PLATES } from './campaignExtras'
import { COLLECTION_CARDS } from './collection'
import {
  COLLECTION_AWARDS,
  GAMEPLAY_AWARD_BADGES,
  type CollectionAwardId,
} from './collectionAwards'
import { CHAOS_PORTRAIT_PATHS } from './portraitArt'

export const CHAOS_ART_ROOT = '/images/checkmate-chaos/'
export const encounterPlatePath = (id: string) =>
  CHAOS_ART_ROOT + 'encounters/' + id + '.webp'
export const achievementPlatePath = (id: string) =>
  CHAOS_ART_ROOT + 'achievements/' + id + '.webp'
export const awardBadgePath = (id: CollectionAwardId) =>
  GAMEPLAY_AWARD_BADGES[id]?.path ?? achievementPlatePath(id)

// Current runtime requirements, not the historical generation backlog.
export const CHAOS_REQUIRED_ART_PATHS = [
  ...new Set([
    ...COLLECTION_CARDS.map((card) => card.artPath),
    ...CAMPAIGNS.flatMap((world) =>
      world.chapters.map((chapter) => encounterPlatePath(chapter.id)),
    ),
    ...ENDING_PLATES.map((plate) => plate.path),
    ...CHAOS_PORTRAIT_PATHS,
    ...COLLECTION_AWARDS.map((award) => awardBadgePath(award.id)),
    ...[
      'splash',
      'icon',
      'project-card',
      'card-back',
      'booster-pack',
      'pack-opening',
      'mode-classic',
      'mode-960',
      'mode-constructed',
      'shared-mode',
    ].map((name) => CHAOS_ART_ROOT + name + '.webp'),
  ]),
]

export function missingChaosArt(sources: Readonly<Record<string, string>>) {
  return CHAOS_REQUIRED_ART_PATHS.filter((path) => !sources[path])
}
