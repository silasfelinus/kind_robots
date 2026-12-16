import { createError, type H3Event } from 'h3'
import { requireHumanApiUser } from './authGuard'
import { userHasRole } from './authUser'
import { viewerShowsMature } from './contentAccess'
import { resolveDailyDreamOutputModels } from './dailyDreamImageModels'
import { loadFacetCatalogEntries } from './facetCatalog'
import { assertDailyDreamReferences } from './dailyDreamReferences'
import { dailyDreamRecipeCatalogResolver } from './dailyDreamRecipeCatalog'
import { normalizeDailyDreamDraft } from '~/utils/dailyDreamRequest'

export async function requireDailyDreamMember(event: H3Event) {
  const auth = await requireHumanApiUser(event)
  if (
    auth.isServerKey ||
    (!auth.isAdmin && !userHasRole(auth.user, 'FAMILY'))
  ) {
    throw createError({ statusCode: 403, message: 'Family access required.' })
  }
  return auth
}

export type DailyDreamMemberAuth = Awaited<
  ReturnType<typeof requireDailyDreamMember>
>

export async function resolveDailyDreamDraft(
  raw: unknown,
  auth: DailyDreamMemberAuth,
) {
  let draft: ReturnType<typeof normalizeDailyDreamDraft>
  try {
    draft = normalizeDailyDreamDraft(raw)
  } catch (error) {
    throw createError({
      statusCode: 400,
      message: error instanceof Error ? error.message : 'Invalid draft.',
    })
  }
  if (draft.isMature && !viewerShowsMature(auth.user)) {
    throw createError({
      statusCode: 403,
      message: 'Mature requests unavailable.',
    })
  }
  const facetIds = [
    ...new Set([
      ...draft.input.sharedFacetIds,
      ...draft.input.outputs.flatMap((output) => output.facetIds),
    ]),
  ]
  if (facetIds.length) {
    const entries = await loadFacetCatalogEntries({
      facetIds,
      userId: auth.user.id,
      isAdmin: auth.isAdmin,
      includeMature: draft.isMature && viewerShowsMature(auth.user),
    })
    const eligible = new Set(
      entries
        .filter((entry) => !draft.isPublic || entry.isPublic)
        .map((entry) => entry.id),
    )
    if (facetIds.some((id) => !eligible.has(id))) {
      throw createError({
        statusCode: 400,
        message: 'A selected Facet is unavailable.',
      })
    }
  }
  await assertDailyDreamReferences(
    [
      ...(draft.input.sharedReferences ?? []),
      ...draft.input.outputs.flatMap((output) => output.references ?? []),
    ],
    {
      user: auth.user,
      isAdmin: auth.isAdmin,
      isPublic: draft.isPublic,
      isMature: draft.isMature && viewerShowsMature(auth.user),
    },
  )
  if (draft.input.version === 2) {
    const resolve = dailyDreamRecipeCatalogResolver({
      user: auth.user,
      isAdmin: auth.isAdmin,
      isPublic: draft.isPublic,
      isMature: draft.isMature && viewerShowsMature(auth.user),
    })
    for (const slot of [
      ...(draft.input.sharedIngredients ?? []),
      ...draft.input.outputs.flatMap((output) => output.ingredients ?? []),
    ]) {
      if (slot.type === 'phrase') continue
      await resolve(slot, {
        pinnedId: slot.mode === 'fixed' ? slot.id : undefined,
        excludedIds: [],
      })
    }
  }
  await resolveDailyDreamOutputModels(auth, draft, draft.input)
  return draft
}

export function dailyDreamDraftWhere(
  auth: Awaited<ReturnType<typeof requireDailyDreamMember>>,
) {
  return {
    userId: auth.user.id,
    ...(viewerShowsMature(auth.user) ? {} : { isMature: false }),
  }
}
