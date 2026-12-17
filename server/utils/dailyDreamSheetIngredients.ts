import { createError } from 'h3'
import { canonicalJson, sha256 } from './artJobProvenance'
import type {
  DailyDreamChainStep,
  DailyDreamRecipeChain,
} from '~/utils/dailyDreamRecipeChain'
import {
  dailyDreamRecipeSlotEntries,
  resolveDailyDreamRecipeRolls,
  validateDailyDreamRecipeRollSet,
  type DailyDreamRecipeRoll,
  type DailyDreamRecipeResolver,
} from '~/utils/dailyDreamRecipe'

type Scope = { userId: number; isPublic: boolean; isMature: boolean }
export type SheetIngredientReceipt = {
  stepKey: string
  roll: DailyDreamRecipeRoll
  digest: string
}
export const MAX_SHEET_INGREDIENT_CHARS = 2000
function unavailable(): never {
  throw createError({
    statusCode: 409,
    message:
      'Frozen character-sheet ingredients are unavailable or changed. Prepare a new run if needed.',
  })
}
export function directSheetIngredientStep(recipe: DailyDreamRecipeChain) {
  const step = recipe.steps[0]
  const source = recipe.sources[0]
  if (
    recipe.steps.length !== 1 ||
    recipe.sources.length !== 1 ||
    !step ||
    !source ||
    step.operation !== 'character-sheet' ||
    step.subject.from !== 'source' ||
    step.subject.key !== source.key ||
    source.kind !== 'character' ||
    source.mode === 'approved-pitches' ||
    step.profile.lane !== 'image' ||
    step.profile.engine !== 'comfy' ||
    step.assets.length ||
    step.review
  )
    return undefined
  return step
}
export function readSheetIngredientReceipt(
  step: DailyDreamChainStep,
  value: unknown,
): SheetIngredientReceipt | undefined {
  if (!step.ingredients.length) {
    if (value !== undefined) unavailable()
    return undefined
  }
  if (!value || typeof value !== 'object' || Array.isArray(value)) unavailable()
  const row = value as Record<string, unknown>
  if (
    Object.keys(row).length !== 3 ||
    row.stepKey !== step.key ||
    typeof row.digest !== 'string' ||
    !/^[a-f0-9]{64}$/.test(row.digest)
  )
    unavailable()
  const rolls = validateDailyDreamRecipeRollSet(
    [row.roll],
    step.key,
    0,
    dailyDreamRecipeSlotEntries([], step.ingredients),
  )
  return { stepKey: step.key, roll: rolls[0]!, digest: row.digest }
}
/** One ordered roll per direct sheet run, shared by every subject and view.
 * Replay uses only pinned choices; the content digest detects catalog edits. */
export async function resolveFrozenSheetIngredients(args: {
  step: DailyDreamChainStep
  scope: Scope
  taxonomies: readonly string[]
  resolve: DailyDreamRecipeResolver
  describe: (
    roll: DailyDreamRecipeRoll,
  ) => Promise<readonly { identity: unknown; clause: string }[]>
  pinned?: SheetIngredientReceipt
}) {
  const { step, scope } = args
  if (!step.ingredients.length) unavailable()
  const pinned =
    args.pinned === undefined
      ? undefined
      : readSheetIngredientReceipt(step, args.pinned)
  const rolls = await resolveDailyDreamRecipeRolls({
    outputKey: step.key,
    round: 0,
    pitchCount: 0,
    shared: [],
    output: step.ingredients,
    taxonomies: args.taxonomies,
    resolve: args.resolve,
    pinned: pinned ? [pinned.roll] : undefined,
  })
  const roll = rolls[0]!
  const entries = await args.describe(roll)
  if (
    entries.length !== step.ingredients.length ||
    entries.some(
      (entry) => typeof entry.clause !== 'string' || !entry.clause.trim(),
    )
  )
    unavailable()
  const clauses = entries.map((entry) =>
    entry.clause.replace(/\s+/g, ' ').trim(),
  )
  if (clauses.join(', ').length > MAX_SHEET_INGREDIENT_CHARS) unavailable()
  const receipt = {
    stepKey: step.key,
    roll,
    digest: sha256(
      canonicalJson({ version: 1, scope, stepKey: step.key, roll, entries }),
    ),
  }
  if (pinned && canonicalJson(pinned) !== canonicalJson(receipt)) unavailable()
  return { receipt, clauses }
}
