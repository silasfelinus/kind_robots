import { createError } from 'h3'
import prisma from './prisma'
import { loadFacetCatalogEntries } from './facetCatalog'
import { dailyDreamRecipeCatalogResolver } from './dailyDreamRecipeCatalog'
import {
  resolveDailyDreamReferenceCard,
  type DailyDreamReferenceScope,
} from './dailyDreamReferences'
import {
  DAILY_DREAM_RECIPE_TAXONOMIES,
  type DailyDreamRequestInput,
} from '~/utils/dailyDreamRequest'
import {
  dailyDreamRecipeRollForSelection,
  dailyDreamRecipeSlotEntries,
  dailyDreamRecipeSlotIdentity,
  resolveDailyDreamRecipeRolls,
  type DailyDreamRecipeRoll,
  type ScopedSlot,
} from '~/utils/dailyDreamRecipe'
import {
  readDailyDreamStoredInput,
  type DailyDreamStoredRecipeRolls,
} from '~/utils/dailyDreamStoredInput'
import {
  dailyDreamDraftWhere,
  type DailyDreamMemberAuth,
} from './dailyDreamRequests'
import { viewerShowsMature } from './contentAccess'
import type { DailyDreamPitchIngredientLabels } from '~/utils/dailyDreamRecipeComposer'
import { artFacetPromptValue } from '~/utils/artFacetPrompt'

function unavailable(): never {
  throw createError({
    statusCode: 400,
    message: 'A recipe roll or ingredient is unavailable.',
  })
}

type Facet = {
  id: number
  title: string
  taxonomy: string
  canonicalValue: string
  clause: string
}
type Reference = Awaited<ReturnType<typeof resolveDailyDreamReferenceCard>> & {
  scope: string
  mode: 'fixed' | 'random'
}

export async function describeDailyDreamRecipeRoll(
  roll: DailyDreamRecipeRoll,
  slots: readonly ScopedSlot[],
  scope: DailyDreamReferenceScope,
) {
  const resolve = dailyDreamRecipeCatalogResolver(scope)
  const facets: Facet[] = []
  const references: Reference[] = []
  const phrases: string[] = []
  const ingredients: (
    | { slotKey: string; type: 'phrase'; text: string }
    | { slotKey: string; type: 'facet'; facet: Facet }
    | { slotKey: string; type: 'resource'; reference: Reference }
  )[] = []
  const ids = new Map(
    roll.selections.map((choice) => [choice.slotKey, choice.id]),
  )
  for (const entry of slots) {
    const slot = entry.slot
    const slotKey = dailyDreamRecipeSlotIdentity(entry)
    if (slot.type === 'phrase') {
      phrases.push(slot.text)
      ingredients.push({ slotKey, type: 'phrase', text: slot.text })
      continue
    }
    const pinnedId = ids.get(slotKey)
    if (pinnedId === undefined) unavailable()
    if ((await resolve(slot, { pinnedId, excludedIds: [] })) !== pinnedId)
      unavailable()
    if (slot.type === 'facet') {
      const rows = await loadFacetCatalogEntries({
        facetIds: [pinnedId],
        userId: scope.user.id ?? undefined,
        isAdmin: scope.isAdmin,
        includeMature: scope.isMature,
        includeInactive: false,
      })
      const row = rows.find(
        (facet) =>
          facet.id === pinnedId &&
          (!scope.isPublic || facet.isPublic) &&
          (slot.mode !== 'random' || facet.taxonomy === slot.taxonomy),
      )
      if (!row) unavailable()
      const facet = {
        id: row.id,
        title: row.title,
        taxonomy: row.taxonomy,
        canonicalValue: row.canonicalValue,
        clause: artFacetPromptValue(row),
      }
      facets.push(facet)
      ingredients.push({ slotKey, type: 'facet', facet })
    } else {
      const row = await resolveDailyDreamReferenceCard(
        slot.kind,
        scope,
        pinnedId,
      )
      const reference = {
        ...row,
        mode: slot.mode,
        scope: entry.scope === 'shared' ? 'shared' : 'output:' + roll.outputKey,
      }
      references.push(reference)
      ingredients.push({ slotKey, type: 'resource', reference })
    }
  }
  return {
    round: roll.round,
    ordinal: roll.ordinal,
    ingredients,
    facets,
    references,
    phrases,
  }
}

export type DailyDreamRecipePitchIngredients = Pick<
  Awaited<ReturnType<typeof describeDailyDreamRecipeRoll>>,
  'round' | 'ordinal' | 'ingredients'
>

/** Only an unclaimed queued stage may create a new roll set. Every provider,
 * retry, selected-pitch creation and art/delivery check reads frozen IDs. */
export async function resolveDailyDreamRecipeContext(args: {
  requestId: number
  status: string
  input: DailyDreamRequestInput
  scope: DailyDreamReferenceScope
  pinned?: DailyDreamStoredRecipeRolls
}) {
  const { input, scope } = args
  const rows = await prisma.dailyDreamOutput.findMany({
    where: { requestId: args.requestId },
    select: {
      outputKey: true,
      pitchRound: true,
      selectedPitchId: true,
      Pitches: {
        orderBy: [{ round: 'desc' }, { ordinal: 'asc' }],
        take: 5,
        select: { id: true, ordinal: true, round: true },
      },
    },
  })
  if (rows.length !== input.outputs.length) unavailable()
  const pitching = args.status === 'QUEUED' || args.status === 'PITCHING'
  const canRoll =
    args.status === 'QUEUED' ||
    (args.status === 'QUEUED_FOR_CREATION' && input.pitchCount === 0)
  const stored = new Map<string, DailyDreamRecipeRoll[]>()
  const byOutput = new Map<
    string,
    {
      pitches?: DailyDreamRecipePitchIngredients[]
      selected?: Awaited<ReturnType<typeof describeDailyDreamRecipeRoll>>
    }
  >()
  for (const output of input.outputs) {
    const row = rows.find((candidate) => candidate.outputKey === output.key)
    if (!row) unavailable()
    const round =
      input.pitchCount === 0 ? 0 : row.pitchRound + (pitching ? 1 : 0)
    const slots = dailyDreamRecipeSlotEntries(
      input.sharedIngredients ?? [],
      output.ingredients ?? [],
    )
    let rolls = args.pinned?.[output.key]
    if (rolls?.[0]?.round !== round) {
      // A regenerated round can replace only its immediate predecessor.
      // A missing or stale snapshot after claim is never a license to reroll.
      if (!canRoll || (rolls ? rolls[0]?.round !== round - 1 : round > 1))
        unavailable()
      rolls = await resolveDailyDreamRecipeRolls({
        outputKey: output.key,
        round,
        pitchCount: input.pitchCount,
        shared: input.sharedIngredients,
        output: output.ingredients,
        taxonomies: DAILY_DREAM_RECIPE_TAXONOMIES,
        resolve: dailyDreamRecipeCatalogResolver(scope),
      })
    }
    if (!rolls) unavailable()
    stored.set(output.key, rolls)
    if (pitching) {
      const pitches = []
      for (const roll of rolls) {
        const { round, ordinal, ingredients } = await describeDailyDreamRecipeRoll(
          roll,
          slots,
          scope,
        )
        pitches.push({ round, ordinal, ingredients })
      }
      byOutput.set(output.key, { pitches })
    } else {
      const ordinal =
        input.pitchCount === 0
          ? 0
          : row.Pitches.find(
              (pitch) =>
                pitch.id === row.selectedPitchId && pitch.round === round,
            )?.ordinal
      if (ordinal === undefined) unavailable()
      let chosen: DailyDreamRecipeRoll
      try {
        chosen = dailyDreamRecipeRollForSelection(
          rolls,
          output.key,
          round,
          ordinal,
        )
      } catch {
        unavailable()
      }
      byOutput.set(output.key, {
        selected: await describeDailyDreamRecipeRoll(chosen, slots, scope),
      })
    }
  }
  return { stored: Object.fromEntries(stored), byOutput }
}

/** Owner-only display projection of frozen current-round rolls. Resolve
 * current access before returning labels; never expose internal prompts. */
export async function readDailyDreamRecipePitchLabels(
  auth: DailyDreamMemberAuth,
  requestId: number,
): Promise<Record<number, DailyDreamPitchIngredientLabels>> {
  const row = await prisma.dailyDreamRequest.findFirst({
    where: { id: requestId, ...dailyDreamDraftWhere(auth) },
    select: {
      input: true,
      isPublic: true,
      isMature: true,
      Outputs: {
        select: {
          outputKey: true,
          pitchRound: true,
          Pitches: {
            orderBy: [{ round: 'desc' }, { ordinal: 'asc' }],
            take: 5,
            select: { id: true, round: true, ordinal: true },
          },
        },
      },
    },
  })
  if (!row)
    throw createError({ statusCode: 404, message: 'Request not found.' })
  const { input, recipeRolls } = readDailyDreamStoredInput(row.input)
  if (input.version !== 2 || !recipeRolls) return {}
  const scope: DailyDreamReferenceScope = {
    user: auth.user,
    isAdmin: auth.isAdmin,
    isPublic: row.isPublic,
    isMature: row.isMature && viewerShowsMature(auth.user),
  }
  const result: Record<number, DailyDreamPitchIngredientLabels> = {}
  for (const output of row.Outputs) {
    const spec = input.outputs.find((entry) => entry.key === output.outputKey)
    if (!spec) continue
    const slots = dailyDreamRecipeSlotEntries(
      input.sharedIngredients ?? [],
      spec.ingredients ?? [],
    )
    const rolls = recipeRolls[output.outputKey] ?? []
    for (const pitch of output.Pitches) {
      if (pitch.round !== output.pitchRound) continue
      const roll = rolls.find(
        (entry) =>
          entry.round === pitch.round && entry.ordinal === pitch.ordinal,
      )
      if (!roll) {
        result[pitch.id] = { labels: [], unavailable: true }
        continue
      }
      try {
        const resolved = await describeDailyDreamRecipeRoll(roll, slots, scope)
        result[pitch.id] = {
          labels: resolved.ingredients.map((ingredient) =>
            ingredient.type === 'phrase'
              ? ingredient.text
              : ingredient.type === 'facet'
                ? ingredient.facet.title
                : ingredient.reference.label,
          ),
        }
      } catch (error) {
        const code = (error as { statusCode?: number })?.statusCode
        if (code !== 400 && code !== 403 && code !== 404) throw error
        result[pitch.id] = { labels: [], unavailable: true }
      }
    }
  }
  return result
}
