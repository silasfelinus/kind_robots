import { COUCH_PAINTED_ART_IDS } from '~/utils/gameOfCaptains/paintedArt'
import { COUCH_TRIO_ART_IDS } from '~/utils/gameOfCaptains/trioPaintings'
import { resolveCouchAlienArtEntries } from '~/server/utils/spaceCouchAlienArt'

/*
 * CURATED SPACE COUCH ART IS PUBLISHED GAME ART.
 *
 * Silas, 2026-12-08: "yes, serve curated Space Couch art to all players".
 *
 * Only the ArtImages named by the game's own curated runtime maps qualify
 * (paintings, trio plates and resolved alien artwork), and only while they
 * are active and explicitly non-mature. This does not make them public in
 * the gallery: isPublic is untouched, so feeds and galleries still follow
 * the owner's choice. Rejected renders never enter these maps.
 */
export const PUBLISHED_COUCH_ART_WHERE = {
  isActive: true,
  isMature: false,
} as const

const STATIC_IDS = new Set<number>([
  ...Object.values(COUCH_PAINTED_ART_IDS),
  ...Object.values(COUCH_TRIO_ART_IDS),
])

const ALIEN_TTL_MS = 5 * 60_000
let alienIds: { at: number; ids: Promise<Set<number>> } | null = null

function resolvedAlienIds(now: number): Promise<Set<number>> {
  if (!alienIds || now - alienIds.at > ALIEN_TTL_MS) {
    const ids = resolveCouchAlienArtEntries()
      .then((entries) => new Set(entries.map(([, id]) => id)))
      .catch(() => {
        alienIds = null
        return new Set<number>()
      })
    alienIds = { at: now, ids }
  }
  return alienIds.ids
}

export async function isPublishedSpaceCouchArt(
  image: { id: number; isActive: boolean | null; isMature: boolean | null },
  now: number = Date.now(),
): Promise<boolean> {
  if (image.isActive !== true || image.isMature !== false) return false
  if (STATIC_IDS.has(image.id)) return true
  return (await resolvedAlienIds(now)).has(image.id)
}
