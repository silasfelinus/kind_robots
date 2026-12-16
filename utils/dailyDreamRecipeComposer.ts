import {
  normalizeDailyDreamInput,
  type DailyDreamReference,
  type DailyDreamRequestInput,
} from './dailyDreamRequest'
import type { DailyDreamRecipeSlot } from './dailyDreamRecipe'

/** Preserve untouched legacy drafts. When a recipe is used, migrate legacy
 * random references to stable independent slots, without changing fixed
 * references or assigning new keys on each save/retry. */
export function composeDailyDreamRecipeInput(
  input: DailyDreamRequestInput,
): DailyDreamRequestInput {
  const hasRecipe =
    input.version === 2 ||
    !!input.sharedIngredients?.length ||
    input.outputs.some((output) => output.ingredients?.length)
  if (!hasRecipe) {
    const { sharedIngredients: _shared, ...rest } = input
    return normalizeDailyDreamInput({
      ...rest,
      version: 1,
      outputs: input.outputs.map(
        ({ ingredients: _slots, ...output }) => output,
      ),
    })
  }

  function upgrade(
    references: readonly DailyDreamReference[] = [],
    ingredients: readonly DailyDreamRecipeSlot[] = [],
  ) {
    const fixed = references.filter((reference) => reference.mode === 'fixed')
    const slots = [...ingredients]
    const keys = new Set(slots.map((slot) => slot.key))
    for (const reference of references) {
      if (reference.mode !== 'random') continue
      let sequence = 1
      let key = 'legacy-' + reference.kind + '-' + sequence
      while (keys.has(key)) key = 'legacy-' + reference.kind + '-' + ++sequence
      keys.add(key)
      slots.push({
        key,
        type: 'resource',
        mode: 'random',
        kind: reference.kind,
      })
    }
    return { references: fixed, ingredients: slots }
  }

  const shared = upgrade(input.sharedReferences, input.sharedIngredients)
  return normalizeDailyDreamInput({
    ...input,
    version: 2,
    sharedReferences: shared.references,
    sharedIngredients: shared.ingredients,
    outputs: input.outputs.map((output) => ({
      ...output,
      ...upgrade(output.references, output.ingredients),
    })),
  })
}

export type DailyDreamPitchIngredientLabels = {
  labels: string[]
  unavailable?: boolean
}
