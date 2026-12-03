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
  // TOWER-MODIFIERS-ROUND-2 (2026-12-02 PT), contact-sheet reviewed. Cold
  // Open came from TOWER-MODIFIERS-REDO-1 (the first render was a shoe).
  'cold-open': 284698,
  'rat-parade': 284526,
  'butchers-cut': 284527,
  'fresh-ink': 284528,
  'rat-king': 284529,
  'golden-ticket': 284530,
  'rival-rat-nest': 284531,
  'hardened-rivals': 284532,
  'blood-moon': 284534,
  'house-always-wins': 284535,
} as Readonly<Partial<Record<TowerModifierId | TowerRelicId, number>>>

/** The slot machine key art (TOWER-MODIFIERS-REDO-1, unlettered). */
export const TOWER_SLOT_ART: number | null = 284699

/** The Modifier Vault scene, shown for a reel symbol still being painted. */
export const TOWER_SYMBOL_FALLBACK_ART = 284118

/**
 * A modifier or relic painting. The slot-reel symbols added 2026-12-02 PT
 * (conductor TOWER-MODIFIERS-ROUND-2.yaml) show the vault until curated.
 */
export function towerTokenArt(id: TowerModifierId | TowerRelicId): number {
  return TOWER_TOKEN_ART[id] ?? TOWER_SYMBOL_FALLBACK_ART
}

export const TOWER_MAP_ART = 284119

export const TOWER_LEGACY_ENCOUNTER_ART = {
  merchant: 284109,
  destroyer: 284111,
  clinic: 284117,
  modifier: 284118,
} as const
