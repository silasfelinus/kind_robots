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
  'late-returns/academy-roof': { artJobId: 79477, artImageId: 282692 },
  'late-returns/theater-wing': { artJobId: 79478, artImageId: 282693 },
  'late-returns/archive-stacks': { artJobId: 79479, artImageId: 282694 },
  'late-returns/transit-lab': { artJobId: 79480, artImageId: 282695 },
  'late-returns/student-commons': { artJobId: 79481, artImageId: 282696 },
  'late-returns/engineering-workshop': { artJobId: 79482, artImageId: 282697 },
  'late-returns/city-grants': { artJobId: 79483, artImageId: 282698 },
  'late-returns/waterfront-market': { artJobId: 79484, artImageId: 282699 },
  'late-returns/transit-union': { artJobId: 79485, artImageId: 282700 },
  'late-returns/neon-arcade': { artJobId: 79486, artImageId: 282701 },
  'late-returns/media-spire': { artJobId: 79487, artImageId: 282702 },
  'late-returns/labor-museum': { artJobId: 79488, artImageId: 282703 },
}

/** Four original private finale plates, verified by run 46407982923. */
export const ENDING_ART_RECEIPTS: Readonly<
  Partial<Record<string, PatrolArtReceipt>>
> = {
  'endings/the-city-elects-its-guardians': {
    artJobId: 79489,
    artImageId: 282704,
  },
  'endings/the-villain-signs-the-record': {
    artJobId: 79490,
    artImageId: 282705,
  },
  'endings/the-prom-moves-to-the-streets': {
    artJobId: 79491,
    artImageId: 282706,
  },
  'endings/a-ceasefire-at-dawn': { artJobId: 79492, artImageId: 282707 },
}

export function endingArtReceipt(key: string): PatrolArtReceipt | null {
  return Object.hasOwn(ENDING_ART_RECEIPTS, key)
    ? (ENDING_ART_RECEIPTS[key] ?? null)
    : null
}

export function locationArtReceipt(key: string): PatrolArtReceipt | null {
  return Object.hasOwn(LOCATION_ART_RECEIPTS, key)
    ? (LOCATION_ART_RECEIPTS[key] ?? null)
    : null
}
