import { randomInt } from 'node:crypto'
import { createError } from 'h3'
import { viewerShowsMature } from './contentAccess'
import { loadFacetCatalogEntries, FACET_TAXONOMIES } from './facetCatalog'
import {
  resolveDailyDreamReferenceCard,
  type DailyDreamReferenceScope,
} from './dailyDreamReferences'
import type { DailyDreamRecipeResolver } from '~/utils/dailyDreamRecipe'

function unavailable(): never {
  throw createError({
    statusCode: 400,
    message: 'A recipe ingredient is unavailable.',
  })
}

/** Bind the recipe kernel to the original owner's catalog permissions. Do
 * not use worker/admin credentials in place of the supplied owner scope. */
export function dailyDreamRecipeCatalogResolver(
  scope: DailyDreamReferenceScope,
): DailyDreamRecipeResolver {
  return async (slot, { pinnedId, excludedIds }) => {
    if (slot.type === 'resource') {
      const resolved = await resolveDailyDreamReferenceCard(
        slot.kind,
        scope,
        pinnedId,
        excludedIds,
      )
      return resolved.id
    }
    const taxonomy =
      slot.mode === 'random'
        ? FACET_TAXONOMIES.find((value) => value === slot.taxonomy)
        : undefined
    if (slot.mode === 'random' && !taxonomy) unavailable()
    const entries = await loadFacetCatalogEntries({
      facetIds: pinnedId === undefined ? undefined : [pinnedId],
      taxonomies: taxonomy ? [taxonomy] : undefined,
      userId: scope.user.id ?? undefined,
      isAdmin: scope.isAdmin,
      includeMature: scope.isMature && viewerShowsMature(scope.user),
      randomizableOnly: slot.mode === 'random',
    })
    const eligible = entries.filter(
      (entry) =>
        (!scope.isPublic || entry.isPublic) &&
        (slot.mode !== 'random' || entry.randomWeight > 0),
    )
    if (!eligible.length) unavailable()
    if (pinnedId !== undefined) {
      if (!eligible.some((entry) => entry.id === pinnedId)) unavailable()
      return pinnedId
    }
    const unused = eligible.filter((entry) => !excludedIds.includes(entry.id))
    const pool = unused.length ? unused : eligible
    return pool[randomInt(pool.length)]!.id
  }
}
