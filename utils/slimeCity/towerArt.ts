// Render receipts from conductor/projects/slime-city/art/TOWER-ASCENT-ROUND-1.yaml.
// ArtImage delivery is checked by SlimeCityArtwork at runtime.
import type { TowerModifierId, TowerRelicId } from './allianceTower'

export const TOWER_TOKEN_ART = {
  'extra-meat': 284084,
  'rival-debt': 284085,
  'second-helping': 284086,
  'empty-rival-pockets': 284087,
  'bad-blood': 284088,
  'rival-rations': 284089,
  'empty-pockets': 284090,
  'stacked-deal': 284091,
  'shredders-blessing': 284092,
  'double-exposure': 284093,
  'brass-ward': 284094,
  'stitch-kit': 284095,
  'loaded-draw': 284096,
} satisfies Record<TowerModifierId | TowerRelicId, number>

export const TOWER_MAP_ART = 284119

export const TOWER_LEGACY_ENCOUNTER_ART = {
  merchant: 284109,
  destroyer: 284111,
  clinic: 284117,
  modifier: 284118,
} as const
