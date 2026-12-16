import {
  effectiveDailyDreamImageModel,
  normalizeDailyDreamInput,
  type DailyDreamRequestInput,
} from './dailyDreamRequest'

import {
  dailyDreamRecipeSlotEntries,
  validateDailyDreamRecipeRollSet,
  type DailyDreamRecipeRoll,
} from './dailyDreamRecipe'

const RANDOM_SELECTIONS_KEY = '_resolvedRandomReferences'
const RECIPE_ROLLS_KEY = '_resolvedRecipeRolls'
const MODEL_DIGESTS_KEY = '_imageModelDigests'

export type DailyDreamImageModelDigests = Record<string, string>

export type DailyDreamStoredRecipeRolls = Record<string, DailyDreamRecipeRoll[]>

function record(value: unknown): Record<string, unknown> {
  if (!value || typeof value !== 'object' || Array.isArray(value))
    throw new Error('Invalid stored request input.')
  return value as Record<string, unknown>
}

export function dailyDreamReferenceSlots(input: DailyDreamRequestInput) {
  return [
    ...(input.sharedReferences ?? []).map((reference) => ({
      scope: 'shared',
      reference,
    })),
    ...input.outputs.flatMap((output) =>
      (output.references ?? []).map((reference) => ({
        scope: `output:${output.key}`,
        reference,
      })),
    ),
  ].map((slot) => ({
    ...slot,
    key: `${slot.scope}:${slot.reference.kind}:${slot.reference.mode === 'fixed' ? slot.reference.id : 'random'}`,
  }))
}

/** Internal storage parser only. The public draft parser rejects this field. */
export function readDailyDreamStoredInput(value: unknown) {
  const {
    [RANDOM_SELECTIONS_KEY]: raw,
    [RECIPE_ROLLS_KEY]: rawRolls,
    [MODEL_DIGESTS_KEY]: rawModels,
    ...draft
  } = record(value)
  const input = normalizeDailyDreamInput(draft)
  let recipeRolls: DailyDreamStoredRecipeRolls | undefined
  if (rawRolls !== undefined) {
    if (input.version !== 2) throw new Error('Unexpected recipe rolls.')
    const stored = record(rawRolls)
    if (Object.keys(stored).length !== input.outputs.length)
      throw new Error('Incomplete recipe outputs.')
    recipeRolls = Object.fromEntries(
      input.outputs.map((output) => [
        output.key,
        validateDailyDreamRecipeRollSet(
          stored[output.key],
          output.key,
          input.pitchCount,
          dailyDreamRecipeSlotEntries(
            input.sharedIngredients ?? [],
            output.ingredients ?? [],
          ),
        ),
      ]),
    )
  }
  const imageModelDigests =
    rawModels === undefined
      ? undefined
      : validateDailyDreamImageModelDigests(input, rawModels)
  const recipeFields = {
    ...(recipeRolls ? { recipeRolls } : {}),
    ...(imageModelDigests ? { imageModelDigests } : {}),
  }
  const keys = dailyDreamReferenceSlots(input)
    .filter((slot) => slot.reference.mode === 'random')
    .map((slot) => slot.key)
  if (raw === undefined) return { input, randomIds: null, ...recipeFields }
  const selections = record(raw)
  if (Object.keys(selections).some((key) => !keys.includes(key)))
    throw new Error('Unexpected stored reference selection.')
  const randomIds: Record<string, number> = {}
  for (const key of keys) {
    const id = selections[key]
    if (
      typeof id !== 'number' ||
      !Number.isInteger(id) ||
      id < 1 ||
      id > 2147483647
    )
      throw new Error('Invalid stored reference selection.')
    randomIds[key] = id
  }
  return { input, randomIds, ...recipeFields }
}

export function storeDailyDreamRandomSelections(
  input: DailyDreamRequestInput,
  randomIds: Record<string, number>,
  recipeRolls?: DailyDreamStoredRecipeRolls,
  imageModelDigests?: DailyDreamImageModelDigests,
) {
  const stored = {
    ...withDailyDreamImageModelDigests(input, imageModelDigests),
    [RANDOM_SELECTIONS_KEY]: randomIds,
    ...(recipeRolls ? { [RECIPE_ROLLS_KEY]: recipeRolls } : {}),
  }
  readDailyDreamStoredInput(stored)
  return stored
}

export function validateDailyDreamImageModelDigests(
  input: DailyDreamRequestInput,
  raw: unknown,
): DailyDreamImageModelDigests {
  const entries = record(raw)
  const keys = input.outputs
    .filter((output) => effectiveDailyDreamImageModel(input, output))
    .map((output) => output.key)
  if (
    Object.keys(entries).length !== keys.length ||
    keys.some(
      (key) =>
        !Object.hasOwn(entries, key) ||
        typeof entries[key] !== 'string' ||
        !/^[a-f0-9]{64}$/.test(entries[key] as string),
    )
  )
    throw new Error('Invalid image model snapshot.')
  return Object.fromEntries(keys.map((key) => [key, entries[key] as string]))
}

export function withDailyDreamImageModelDigests(
  input: DailyDreamRequestInput,
  digests?: DailyDreamImageModelDigests,
) {
  return {
    ...input,
    ...(digests && Object.keys(digests).length
      ? {
          [MODEL_DIGESTS_KEY]: validateDailyDreamImageModelDigests(
            input,
            digests,
          ),
        }
      : {}),
  }
}
