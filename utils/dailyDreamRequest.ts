import {
  normalizeDailyDreamImageModel,
  type DailyDreamImageModelChoice,
} from './dailyDreamImageModel'
import { FacetTaxonomy } from '../prisma/generated/prisma/enums'
import {
  DAILY_DREAM_REFERENCE_KINDS,
  dailyDreamKey,
  type DailyDreamReferenceKind,
} from './dailyDreamIdentity'
import {
  normalizeDailyDreamRecipeSlots,
  type DailyDreamRecipeSlot,
} from './dailyDreamRecipe'

export {
  DAILY_DREAM_REFERENCE_KINDS,
  dailyDreamKey,
  type DailyDreamReferenceKind,
} from './dailyDreamIdentity'

export const DAILY_DREAM_RECIPE_TAXONOMIES = Object.values(FacetTaxonomy)

export const DAILY_DREAM_OUTPUT_KINDS = [
  'Dream Vibe',
  'Location',
  'Character',
  'Reward',
  'Scenario',
] as const

export const DAILY_DREAM_MAX_OUTPUTS = 12
export const DAILY_DREAM_MAX_FACETS = 50
export const DAILY_DREAM_MAX_REFERENCES = 12
export const DAILY_DREAM_MAX_TOTAL_REFERENCES = 48
export type DailyDreamReference =
  | { mode: 'fixed'; kind: DailyDreamReferenceKind; id: number }
  | { mode: 'random'; kind: DailyDreamReferenceKind }
export type DailyDreamOutputKind = (typeof DAILY_DREAM_OUTPUT_KINDS)[number]

export function dailyDreamOutputLabel(kind: DailyDreamOutputKind): string {
  return kind === 'Dream Vibe' ? 'Dream' : kind
}

export function dailyDreamReferenceLabel(
  kind: DailyDreamReferenceKind,
): string {
  if (kind === 'vibe') return 'Dream'
  if (kind === 'dream') return 'All Dreams'
  return kind[0]!.toUpperCase() + kind.slice(1)
}

export function dailyDreamDefaultReferenceKind(
  outputKind?: DailyDreamOutputKind,
): DailyDreamReferenceKind {
  switch (outputKind) {
    case 'Dream Vibe':
      return 'vibe'
    case 'Location':
      return 'location'
    case 'Reward':
      return 'reward'
    case 'Scenario':
      return 'scenario'
    default:
      return 'character'
  }
}

export type DailyDreamOutputInput = {
  key: string
  kind: DailyDreamOutputKind
  direction: string
  facetIds: number[]
  references?: DailyDreamReference[]
  ingredients?: DailyDreamRecipeSlot[]
  imageModel?: DailyDreamImageModelChoice
}

export type DailyDreamRequestInput = {
  version: 1 | 2
  provider: 'agent' | 'local'
  pitchCount: number
  title?: string
  sharedDirection: string
  sharedFacetIds: number[]
  sharedReferences?: DailyDreamReference[]
  sharedIngredients?: DailyDreamRecipeSlot[]
  sharedImageModel?: DailyDreamImageModelChoice
  outputs: DailyDreamOutputInput[]
}

function record(value: unknown): Record<string, unknown> {
  if (!value || typeof value !== 'object' || Array.isArray(value)) {
    throw new Error('Expected an object.')
  }
  return value as Record<string, unknown>
}

function onlyKeys(value: Record<string, unknown>, keys: string[]) {
  if (Object.keys(value).some((key) => !keys.includes(key))) {
    throw new Error('Unexpected request field.')
  }
}

function direction(value: unknown): string {
  if (value === undefined) return ''
  if (typeof value !== 'string' || [...value].length > 2000) {
    throw new Error('Direction must be text of at most 2000 characters.')
  }
  return value.trim()
}

function facetIds(value: unknown): number[] {
  if (value === undefined) return []
  if (
    !Array.isArray(value) ||
    value.length > DAILY_DREAM_MAX_FACETS ||
    value.some((id) => !Number.isSafeInteger(id) || id <= 0)
  ) {
    throw new Error('Invalid Facet IDs.')
  }
  return [...new Set(value as number[])].sort((a, b) => a - b)
}

export function normalizeDailyDreamReferences(
  value: unknown,
): DailyDreamReference[] {
  if (value === undefined) return []
  if (!Array.isArray(value) || value.length > DAILY_DREAM_MAX_REFERENCES) {
    throw new Error('Too many catalog references.')
  }
  const unique = new Map<string, DailyDreamReference>()
  for (const raw of value) {
    const reference = record(raw)
    const kind = DAILY_DREAM_REFERENCE_KINDS.find(
      (kind) => kind === reference.kind,
    )
    if (!kind) throw new Error('Unsupported catalog reference kind.')
    if (reference.mode === 'fixed') {
      onlyKeys(reference, ['mode', 'kind', 'id'])
      const id = reference.id
      if (
        typeof id !== 'number' ||
        !Number.isInteger(id) ||
        id < 1 ||
        id > 2147483647
      ) {
        throw new Error('Invalid fixed catalog reference ID.')
      }
      unique.set(`fixed:${kind}:${id}`, { mode: 'fixed', kind, id })
    } else if (reference.mode === 'random') {
      onlyKeys(reference, ['mode', 'kind'])
      unique.set(`random:${kind}`, { mode: 'random', kind })
    } else {
      throw new Error('Choose fixed or random catalog references.')
    }
  }
  return [...unique.values()]
}

export function normalizeDailyDreamInput(
  value: unknown,
): DailyDreamRequestInput {
  const input = record(value)
  onlyKeys(input, [
    'version',
    'provider',
    'pitchCount',
    'title',
    'sharedDirection',
    'sharedFacetIds',
    'sharedReferences',
    'sharedImageModel',
    ...(input.version === 2 ? ['sharedIngredients'] : []),
    'outputs',
  ])
  if (input.version !== 1 && input.version !== 2)
    throw new Error('Unsupported input version.')
  if (input.provider !== 'agent' && input.provider !== 'local') {
    throw new Error('Choose an explicit text provider.')
  }
  const pitchCount = input.pitchCount
  if (
    typeof pitchCount !== 'number' ||
    !Number.isInteger(pitchCount) ||
    pitchCount < 0 ||
    pitchCount > 5
  ) {
    throw new Error('Choose zero to five pitches per output.')
  }
  if (
    !Array.isArray(input.outputs) ||
    input.outputs.length < 1 ||
    input.outputs.length > DAILY_DREAM_MAX_OUTPUTS
  ) {
    throw new Error('Choose one to twelve outputs.')
  }
  const used = new Set<string>()
  const outputs = input.outputs.map((raw): DailyDreamOutputInput => {
    const output = record(raw)
    onlyKeys(output, [
      'key',
      'kind',
      'direction',
      'facetIds',
      'references',
      'imageModel',
      ...(input.version === 2 ? ['ingredients'] : []),
    ])
    const key = dailyDreamKey(output.key)
    if (used.has(key)) throw new Error('Duplicate output key.')
    used.add(key)
    const kind = DAILY_DREAM_OUTPUT_KINDS.find((kind) => kind === output.kind)
    if (!kind) throw new Error('Unsupported output kind.')
    return {
      key,
      kind,
      direction: direction(output.direction),
      facetIds: facetIds(output.facetIds),
      references: normalizeDailyDreamReferences(output.references),
      ...(output.imageModel !== undefined
        ? { imageModel: normalizeDailyDreamImageModel(output.imageModel) }
        : {}),
      ...(input.version === 2
        ? {
            ingredients: normalizeDailyDreamRecipeSlots(
              output.ingredients,
              DAILY_DREAM_RECIPE_TAXONOMIES,
            ),
          }
        : {}),
    }
  })
  const sharedReferences = normalizeDailyDreamReferences(input.sharedReferences)
  const totalReferences =
    sharedReferences.length +
    outputs.reduce((sum, output) => sum + (output.references?.length ?? 0), 0)
  if (totalReferences > DAILY_DREAM_MAX_TOTAL_REFERENCES) {
    throw new Error('Too many catalog references across outputs.')
  }
  const sharedIngredients =
    input.version === 2
      ? normalizeDailyDreamRecipeSlots(
          input.sharedIngredients,
          DAILY_DREAM_RECIPE_TAXONOMIES,
        )
      : []
  if (
    input.version === 2 &&
    (sharedReferences.some((reference) => reference.mode === 'random') ||
      outputs.some((output) =>
        output.references?.some((reference) => reference.mode === 'random'),
      ))
  )
    throw new Error('Use recipe slots for independently randomized references.')
  if (
    outputs.some(
      (output) =>
        sharedIngredients.length + (output.ingredients?.length ?? 0) > 24,
    )
  )
    throw new Error('Too many ingredients for an output.')
  if (
    sharedIngredients.length +
      outputs.reduce(
        (sum, output) => sum + (output.ingredients?.length ?? 0),
        0,
      ) >
    48
  )
    throw new Error('Too many ingredients across outputs.')
  if (
    input.title !== undefined &&
    (typeof input.title !== 'string' || [...input.title].length > 80)
  )
    throw new Error('Title must be text of at most 80 characters.')
  const title = typeof input.title === 'string' ? input.title.trim() : ''
  return {
    version: input.version,
    provider: input.provider,
    pitchCount,
    ...(title ? { title } : {}),
    sharedDirection: direction(input.sharedDirection),
    sharedFacetIds: facetIds(input.sharedFacetIds),
    sharedReferences,
    ...(input.sharedImageModel !== undefined
      ? {
          sharedImageModel: normalizeDailyDreamImageModel(
            input.sharedImageModel,
          ),
        }
      : {}),
    ...(input.version === 2 ? { sharedIngredients } : {}),
    outputs,
  }
}

export function normalizeDailyDreamDraft(value: unknown) {
  const body = record(value)
  onlyKeys(body, ['input', 'isPublic', 'isMature'])
  for (const field of ['isPublic', 'isMature']) {
    if (body[field] !== undefined && typeof body[field] !== 'boolean') {
      throw new Error('Visibility and maturity must be booleans.')
    }
  }
  return {
    input: normalizeDailyDreamInput(body.input),
    isPublic: body.isPublic === true,
    isMature: body.isMature === true,
  }
}

export function effectiveDailyDreamFacetIds(
  shared: readonly number[],
  individual: readonly number[],
): number[] {
  return [...new Set([...shared, ...individual])]
}

export type DailyDreamReferenceCard = {
  id: number
  kind: DailyDreamReferenceKind
  label: string
  clause: string
  description?: string | null
  facets?: { id: number; title: string; taxonomy: string }[]
  imageUrl: string | null
}

export type DailyDreamReferencePage = {
  items: DailyDreamReferenceCard[]
  nextAfter: number | null
}

/** An explicit output choice wins over the recipe default. Untouched
 * legacy requests retain the existing implicit Krea path. */
export function effectiveDailyDreamImageModel(
  input: DailyDreamRequestInput,
  output: DailyDreamOutputInput,
): DailyDreamImageModelChoice | undefined {
  return output.imageModel ?? input.sharedImageModel
}
