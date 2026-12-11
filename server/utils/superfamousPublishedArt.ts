import { SF_ART_IDS } from '~/utils/superfamous/art'

/*
 * SUPERFAMOUS GAME ART IS PUBLISHED GAME ART.
 *
 * Silas, 2026-12-11: "Guests should be able to play, so yes, they should be
 * able to see cards. They can be public, it's fine".
 *
 * Only the ArtImages named by the game's own runtime registry (SF_ART_IDS:
 * front, board, event, card, token and form art) qualify, and only while they
 * are active and explicitly non-mature. Same rule as Space Couch's published
 * art: isPublic is untouched, so galleries and feeds still follow the owner's
 * choice, and a rejected render never enters the registry.
 */
const PUBLISHED_IDS = new Set<number>(Object.values(SF_ART_IDS))

export function isPublishedSuperfamousArt(image: {
  id: number
  isActive: boolean | null
  isMature: boolean | null
}): boolean {
  if (image.isActive !== true || image.isMature !== false) return false
  return PUBLISHED_IDS.has(image.id)
}
