import {
  normalizeDailyDreamRecipeSlots,
  type DailyDreamRecipeSlot,
} from './dailyDreamRecipe'
import {
  DAILY_DREAM_OUTPUT_KINDS,
  DAILY_DREAM_RECIPE_TAXONOMIES,
  normalizeDailyDreamDraft,
  type DailyDreamOutputKind,
  type DailyDreamReferenceKind,
} from './dailyDreamRequest'

export const MAX_HYBRID_INGREDIENTS = 12

const defaults: Partial<Record<DailyDreamReferenceKind, DailyDreamOutputKind>> =
  {
    character: 'Character',
    dream: 'Dream Vibe',
    location: 'Location',
    reward: 'Reward',
    scenario: 'Scenario',
    vibe: 'Dream Vibe',
  }

export function defaultHybridOutput(
  ingredients: readonly DailyDreamRecipeSlot[],
) {
  const resource = ingredients.find((slot) => slot.type === 'resource')
  return resource ? defaults[resource.kind] : undefined
}

export function hybridIngredientIdentity(slot: DailyDreamRecipeSlot) {
  if (slot.type === 'phrase' || slot.mode !== 'fixed') return undefined
  if (slot.type === 'facet') return 'facet:' + slot.id
  const kind = ['dream', 'vibe', 'location'].includes(slot.kind)
    ? 'dream'
    : slot.kind
  return kind + ':' + slot.id
}

export function distinctHybridIngredients(
  ingredients: readonly DailyDreamRecipeSlot[],
) {
  const seen = new Set<string>()
  return ingredients.filter((slot) => {
    const id = hybridIngredientIdentity(slot)
    if (!id || seen.has(id)) return false
    seen.add(id)
    return true
  })
}

export function resourceHybridDraft(
  rawIngredients: readonly DailyDreamRecipeSlot[],
  output: DailyDreamOutputKind | undefined,
  notes = '',
  isMature = false,
) {
  const ingredients = normalizeDailyDreamRecipeSlots(
    rawIngredients,
    DAILY_DREAM_RECIPE_TAXONOMIES,
  )
  if (
    ingredients.length < 2 ||
    ingredients.length > MAX_HYBRID_INGREDIENTS ||
    distinctHybridIngredients(ingredients).length !== ingredients.length
  ) {
    throw new Error('Choose two to twelve different saved ingredients.')
  }
  const kind = output ?? defaultHybridOutput(ingredients)
  if (!kind || !DAILY_DREAM_OUTPUT_KINDS.includes(kind)) {
    throw new Error('Choose an output type.')
  }

  return normalizeDailyDreamDraft({
    isPublic: false,
    isMature,
    input: {
      version: 2,
      provider: 'local',
      pitchCount: 0,
      sharedDirection:
        'Invent one fresh hybrid resource. Use the first catalog resource as the anchor, if present, and combine it with every other selected resource and Facet. Weave their distinctive traits into one coherent result; do not just list them or copy a source. Give the result a new name and original description. Keep the visual prompt faithful to the new resource.',
      sharedFacetIds: [],
      sharedIngredients: ingredients,
      outputs: [
        { key: 'resource-hybrid', kind, direction: notes.trim(), facetIds: [] },
      ],
    },
  })
}
