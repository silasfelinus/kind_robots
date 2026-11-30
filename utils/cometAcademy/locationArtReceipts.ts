import type { PatrolArtReceipt } from './patrolArtReceipts'

/** Private return paintings verified in Conductor RUNTIME-REFILL-ROUND-1. */
export const LOCATION_ART_RECEIPTS: Readonly<
  Partial<Record<string, PatrolArtReceipt>>
> = {
  'returns/academy-roof': { artJobId: 50826, artImageId: 258233 },
  'returns/theater-wing': { artJobId: 50827, artImageId: 258234 },
  'returns/archive-stacks': { artJobId: 50828, artImageId: 258235 },
  'returns/transit-gate': { artJobId: 50829, artImageId: 258236 },
  'returns/observatory': { artJobId: 50830, artImageId: 258237 },
  'returns/city-grants': { artJobId: 50831, artImageId: 258238 },
  'returns/transit-lab': { artJobId: 50832, artImageId: 258239 },
  'returns/student-commons': { artJobId: 50833, artImageId: 258240 },
  'returns/infirmary': { artJobId: 50834, artImageId: 258241 },
  'returns/training-arena': { artJobId: 50835, artImageId: 258242 },
  'returns/engineering-workshop': { artJobId: 50836, artImageId: 258243 },
  'returns/botanical-conservatory': { artJobId: 50837, artImageId: 258244 },
  'returns/student-dormitory': { artJobId: 50838, artImageId: 258245 },
  'returns/ethics-hall': { artJobId: 50839, artImageId: 258246 },
  'returns/academy-docks': { artJobId: 50840, artImageId: 258247 },
  'returns/waterfront-market': { artJobId: 50841, artImageId: 258248 },
  'returns/transit-union': { artJobId: 50842, artImageId: 258249 },
  'returns/neon-arcade': { artJobId: 50843, artImageId: 258250 },
  'returns/civic-hospital': { artJobId: 50844, artImageId: 258251 },
  'returns/industrial-foundry': { artJobId: 50845, artImageId: 258252 },
  'returns/skyport': { artJobId: 50846, artImageId: 258253 },
  'returns/media-spire': { artJobId: 50847, artImageId: 258254 },
  'returns/labor-museum': { artJobId: 50848, artImageId: 258255 },
  'returns/night-bazaar': { artJobId: 50849, artImageId: 258256 },
}

export function locationArtReceipt(key: string): PatrolArtReceipt | null {
  return Object.hasOwn(LOCATION_ART_RECEIPTS, key)
    ? (LOCATION_ART_RECEIPTS[key] ?? null)
    : null
}
