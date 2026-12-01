import type { PatrolArtReceipt } from './patrolArtReceipts'

/** Original private relationship paintings, verified in Conductor's
 * SOCIAL-MILESTONES-2026-11-30 ledger. Not public publication. */
export const RELATIONSHIP_ART_RECEIPTS: Readonly<
  Partial<Record<string, PatrolArtReceipt>>
> = {
  'social/mina/date': { artJobId: 79819, artImageId: 283262 },
  'social/imani/date': { artJobId: 79820, artImageId: 283263 },
  'social/nix/date': { artJobId: 79821, artImageId: 283264 },
  'social/mara/date': { artJobId: 79822, artImageId: 283265 },
  'social/drift/date': { artJobId: 79823, artImageId: 283266 },
  'social/tessel/date': { artJobId: 79824, artImageId: 283267 },
  'social/jo/date': { artJobId: 79825, artImageId: 283268 },
  'social/lark/date': { artJobId: 79826, artImageId: 283269 },
  'social/mina/sidekick': { artJobId: 79827, artImageId: 283270 },
  'social/ash/sidekick': { artJobId: 79828, artImageId: 283271 },
  'social/nix/sidekick': { artJobId: 79829, artImageId: 283272 },
  'social/drift/sidekick': { artJobId: 79830, artImageId: 283273 },
  'social/jo/sidekick': { artJobId: 79831, artImageId: 283274 },
  'social/bram/sidekick': { artJobId: 79832, artImageId: 283275 },
  'social/femi/sidekick': { artJobId: 79833, artImageId: 283276 },
  'triads/listening-accord/la-commit': { artJobId: 79834, artImageId: 283277 },
  'triads/listening-accord/la-close-friends': {
    artJobId: 79835,
    artImageId: 283278,
  },
  'triads/night-shift/ns-commit': { artJobId: 79836, artImageId: 283279 },
  'triads/night-shift/ns-close-friends': {
    artJobId: 79837,
    artImageId: 283280,
  },
}

export function relationshipArtReceipt(key: string): PatrolArtReceipt | null {
  return Object.hasOwn(RELATIONSHIP_ART_RECEIPTS, key)
    ? (RELATIONSHIP_ART_RECEIPTS[key] ?? null)
    : null
}

export function socialChoiceArtKey(id: string, action: string): string | null {
  const key = `social/${id}/${action}`
  return relationshipArtReceipt(key) ? key : null
}

export function triadChoiceArtKey(arc: string, action: string): string | null {
  const key = `triads/${arc}/${action}`
  return relationshipArtReceipt(key) ? key : null
}
