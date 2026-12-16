import { createError } from 'h3'
import prisma from './prisma'
import { userHasRole, userIsAdmin } from './authUser'
import { viewerShowsMature } from './contentAccess'
import {
  assertDailyDreamImageModelDigests,
  resolveDailyDreamOutputModels,
} from './dailyDreamImageModels'
import { loadFacetCatalogEntries } from './facetCatalog'
import { resolveDailyDreamRecipeContext } from './dailyDreamRecipeContext'
import {
  resolveDailyDreamReferenceCard,
  type DailyDreamReferenceScope,
} from './dailyDreamReferences'
import { effectiveDailyDreamFacetIds } from '~/utils/dailyDreamRequest'
import { artFacetPromptValue } from '~/utils/artFacetPrompt'
import {
  dailyDreamReferenceSlots,
  readDailyDreamStoredInput,
  storeDailyDreamRandomSelections,
} from '~/utils/dailyDreamStoredInput'

function unavailable(): never {
  throw createError({
    statusCode: 400,
    message: 'Request owner or a selected resource is no longer eligible.',
  })
}

export async function resolveDailyDreamWorkerContext(request: {
  id: number
  status: string
  userId: number
  input: unknown
  isPublic: boolean
  isMature: boolean
}) {
  const owner = await prisma.user.findUnique({
    where: { id: request.userId },
    select: {
      id: true,
      Role: true,
      isActive: true,
      showMature: true,
      UserRoles: { select: { role: true } },
    },
  })
  if (!owner?.isActive) unavailable()
  const isAdmin = userIsAdmin(owner)
  if (!isAdmin && !userHasRole(owner, 'FAMILY')) unavailable()
  if (request.isMature && !viewerShowsMature(owner)) unavailable()
  let parsed: ReturnType<typeof readDailyDreamStoredInput>
  try {
    parsed = readDailyDreamStoredInput(request.input)
  } catch {
    unavailable()
  }
  const { input } = parsed
  const randomIds = parsed.randomIds ?? {}
  const scope: DailyDreamReferenceScope = {
    user: owner,
    isAdmin,
    isPublic: request.isPublic,
    isMature: request.isMature && viewerShowsMature(owner),
  }
  const imageModels = await resolveDailyDreamOutputModels(
    { user: owner, isAdmin },
    scope,
    input,
  )
  assertDailyDreamImageModelDigests(
    imageModels.digests,
    parsed.imageModelDigests,
  )
  const ids = [
    ...new Set([
      ...input.sharedFacetIds,
      ...input.outputs.flatMap((output) => output.facetIds),
    ]),
  ]
  const entries = ids.length
    ? await loadFacetCatalogEntries({
        facetIds: ids,
        userId: owner.id,
        isAdmin,
        includeMature: scope.isMature,
        includeInactive: false,
      })
    : []
  const byId = new Map(
    entries
      .filter((entry) => !scope.isPublic || entry.isPublic)
      .map((entry) => [
        entry.id,
        {
          id: entry.id,
          title: entry.title,
          taxonomy: entry.taxonomy,
          canonicalValue: entry.canonicalValue,
          clause: artFacetPromptValue(entry),
        },
      ]),
  )
  if (ids.some((id) => !byId.has(id))) unavailable()
  const facets = (ids: readonly number[]) => ids.map((id) => byId.get(id)!)
  type ReferenceSlot = ReturnType<typeof dailyDreamReferenceSlots>[number]
  const references: Array<
    Awaited<ReturnType<typeof resolveDailyDreamReferenceCard>> & {
      scope: ReferenceSlot['scope']
      mode: ReferenceSlot['reference']['mode']
    }
  > = []
  for (const slot of dailyDreamReferenceSlots(input)) {
    const pinnedId =
      slot.reference.mode === 'fixed' ? slot.reference.id : randomIds[slot.key]
    const resolved = await resolveDailyDreamReferenceCard(
      slot.reference.kind,
      scope,
      pinnedId,
    )
    if (slot.reference.mode === 'random') randomIds[slot.key] = resolved.id
    references.push({
      ...resolved,
      scope: slot.scope,
      mode: slot.reference.mode,
    })
  }
  const recipe =
    input.version === 2
      ? await resolveDailyDreamRecipeContext({
          requestId: request.id,
          status: request.status,
          input,
          scope,
          pinned: parsed.recipeRolls,
        })
      : undefined
  return {
    input,
    storedInput: storeDailyDreamRandomSelections(
      input,
      randomIds,
      recipe?.stored,
      parsed.imageModelDigests,
    ),
    context: {
      // Provider selection alone is not consent to disclose member text externally.
      allowExternalModel: false,
      sharedFacets: facets(input.sharedFacetIds),
      sharedReferences: references.filter(
        (reference) => reference.scope === 'shared',
      ),
      outputs: input.outputs.map((output) => {
        const selected = recipe?.byOutput.get(output.key)?.selected
        const pitches = recipe?.byOutput.get(output.key)?.pitches
        const allFacets = [
          ...facets(
            effectiveDailyDreamFacetIds(input.sharedFacetIds, output.facetIds),
          ),
          ...(selected?.facets ?? []),
        ]
        return {
          key: output.key,
          ...(imageModels.models.has(output.key)
            ? { imageModel: imageModels.models.get(output.key)! }
            : {}),
          facets: [
            ...new Map(allFacets.map((facet) => [facet.id, facet])).values(),
          ],
          references: [
            ...references.filter(
              (reference) =>
                reference.scope === 'shared' ||
                reference.scope === `output:${output.key}`,
            ),
            ...(selected?.references ?? []),
          ],
          ...(pitches ? { recipeIngredients: pitches } : {}),
          ...(selected?.phrases.length
            ? { recipePhrases: selected.phrases }
            : {}),
        }
      }),
    },
  }
}
