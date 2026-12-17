import { viewerShowsMature } from './contentAccess'
import { createError } from 'h3'
import { dailyDreamRecipeCatalogResolver } from './dailyDreamRecipeCatalog'
import { describeDailyDreamRecipeRoll } from './dailyDreamRecipeContext'
import type { DailyDreamReferenceScope } from './dailyDreamReferences'
import { DAILY_DREAM_RECIPE_TAXONOMIES } from '~/utils/dailyDreamRequest'
import { dailyDreamRecipeSlotEntries } from '~/utils/dailyDreamRecipe'
import type { DailyDreamChainStep } from '~/utils/dailyDreamRecipeChain'
import {
  resolveFrozenSheetIngredients,
  type SheetIngredientReceipt,
} from './dailyDreamSheetIngredients'

export async function resolveDailyDreamSheetIngredients(
  step: DailyDreamChainStep,
  scope: DailyDreamReferenceScope,
  pinned?: SheetIngredientReceipt,
) {
  const userId = scope.user.id
  if (
    typeof userId !== 'number' ||
    userId < 1 ||
    (scope.isMature && !viewerShowsMature(scope.user))
  )
    throw createError({
      statusCode: 403,
      message: 'Recipe ingredients unavailable.',
    })
  return resolveFrozenSheetIngredients({
    step,
    scope: { userId, isPublic: scope.isPublic, isMature: scope.isMature },
    taxonomies: DAILY_DREAM_RECIPE_TAXONOMIES,
    resolve: dailyDreamRecipeCatalogResolver(scope),
    pinned,
    describe: async (roll) => {
      const resolved = await describeDailyDreamRecipeRoll(
        roll,
        dailyDreamRecipeSlotEntries([], step.ingredients),
        scope,
      )
      return resolved.ingredients.map((ingredient) => ({
        identity: ingredient,
        clause:
          ingredient.type === 'phrase'
            ? ingredient.text
            : ingredient.type === 'facet'
              ? ingredient.facet.clause
              : ingredient.reference.clause,
      }))
    },
  })
}
