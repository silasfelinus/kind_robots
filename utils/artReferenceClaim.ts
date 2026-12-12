import {
  type ArtFacetPromptEntry,
  artFacetPromptValue,
} from './artFacetPrompt'
import {
  type ArtRandomPick,
  storedArtRandomReferenceMatches,
} from './artRandomBatch'
import { isArtRandomObjectType } from './artRandomOptions'

type RecordValue = Record<string, unknown>

type FixedFacet = ArtFacetPromptEntry & {
  isPublic?: boolean
  isMature?: boolean
}

export type StoredRandomReference = {
  key: string
  kind: string
  id: number
  stored: RecordValue
}

/** This loop is shared by the live claim guard and DB-free adversarial
 * contracts. The resolver must consult the current owner's access, never
 * the relay account, and must not sample a replacement. */
export async function verifyStoredRandomReferences<T extends ArtRandomPick>(
  selections: RecordValue,
  resolve: (reference: StoredRandomReference) => Promise<T | undefined>,
  invalid: () => never,
): Promise<T[]> {
  const verified: T[] = []
  for (const [key, raw] of Object.entries(selections)) {
    if (!raw || typeof raw !== 'object' || Array.isArray(raw)) invalid()
    const stored = raw as RecordValue
    const { kind, sourceId: id } = stored
    if (
      typeof kind !== 'string' ||
      (!isArtRandomObjectType(kind) && kind !== 'facet' && kind !== 'lora') ||
      typeof id !== 'number' ||
      !Number.isSafeInteger(id) ||
      id <= 0 ||
      id > 2147483647
    ) {
      invalid()
    }
    const current = await resolve({ key, kind, id, stored })
    if (!current || !storedArtRandomReferenceMatches(stored, current)) {
      invalid()
    }
    verified.push(current)
  }
  return verified
}

/** Fixed Facets are no less sensitive than rolled ones. Legacy snapshots
 * predate visibility and compact clauses: require current access even for
 * those, but only compare the frozen clause for versioned snapshots with
 * both flags. Never silently substitute a changed modern snapshot. */
export function verifyStoredFixedFacets<T extends FixedFacet>(
  snapshots: readonly FixedFacet[],
  current: readonly T[],
  invalid: () => never,
): T[] {
  const byId = new Map(current.map((facet) => [facet.id, facet]))
  return snapshots.map((stored) => {
    const facet = byId.get(stored.id)
    if (!facet) invalid()
    if (
      typeof stored.isPublic === 'boolean' &&
      typeof stored.isMature === 'boolean' &&
      (stored.isPublic !== facet.isPublic ||
        stored.isMature !== facet.isMature ||
        stored.taxonomy !== facet.taxonomy ||
        artFacetPromptValue(stored) !== artFacetPromptValue(facet))
    ) {
      invalid()
    }
    return facet
  })
}
