import {
  dailyDreamKey,
  normalizeDailyDreamDraft,
  normalizeDailyDreamInput,
  type DailyDreamOutputKind,
  type DailyDreamReferenceKind,
  type DailyDreamRequestInput,
} from './dailyDreamRequest'
import type { DailyDreamRecipeSlot } from './dailyDreamRecipe'
import { dreamStudioPresetCover } from './dreamStudioCardArt'

export const DAILY_DREAM_PRESET_CHUNK_SIZE = 10

export type DailyDreamPresetDraft = {
  name: string
  description: string
  coverKey: string | null
  input: DailyDreamRequestInput
  isPublic: boolean
  isMature: boolean
}
export type DailyDreamPresetCard = Omit<DailyDreamPresetDraft, 'input'> & {
  sourceKind: 'starter' | 'custom'
  presetKey: string
  revision: number
  input: DailyDreamRequestInput | null
  unavailableReason?: string
}
export type DailyDreamPresetLineInput = {
  batchKey: string
  lineKey: string
  sourceKind: 'starter' | 'custom'
  sourceKey: string
  sourceRevision: number
  quantity: number
  pitchCount: number
}
export type DailyDreamPresetLine = DailyDreamPresetLineInput & {
  id: number
  name: string
  isPublic: boolean
  isMature: boolean
  submitted: number
  nextOrdinal: number | null
}

function record(value: unknown): Record<string, unknown> {
  if (!value || typeof value !== 'object' || Array.isArray(value))
    throw new Error('Expected an object.')
  return value as Record<string, unknown>
}
function onlyKeys(value: Record<string, unknown>, allowed: string[]) {
  if (Object.keys(value).some((key) => !allowed.includes(key)))
    throw new Error('Unexpected preset field.')
}
function boundedText(value: unknown, limit: number, required = false) {
  if (value === undefined && !required) return ''
  if (
    typeof value !== 'string' ||
    [...value.trim()].length > limit ||
    (required && !value.trim())
  )
    throw new Error('Invalid preset text.')
  return value.trim()
}
function int(value: unknown, min: number, max = 2147483647): number {
  if (
    typeof value !== 'number' ||
    !Number.isInteger(value) ||
    value < min ||
    value > max
  )
    throw new Error('Invalid preset quantity or revision.')
  return value
}

export function normalizeDailyDreamPreset(
  value: unknown,
): DailyDreamPresetDraft {
  const raw = record(value)
  onlyKeys(raw, [
    'name',
    'description',
    'coverKey',
    'input',
    'isPublic',
    'isMature',
  ])
  const cover =
    raw.coverKey == null ? null : dreamStudioPresetCover(raw.coverKey)
  if (raw.coverKey != null && !cover) throw new Error('Unknown preset cover.')
  return {
    name: boundedText(raw.name, 80, true),
    description: boundedText(raw.description, 500),
    coverKey: cover?.key ?? null,
    ...normalizeDailyDreamDraft({
      input: raw.input,
      isPublic: raw.isPublic,
      isMature: raw.isMature,
    }),
  }
}

export function normalizeDailyDreamPresetLine(
  value: unknown,
): DailyDreamPresetLineInput {
  const raw = record(value)
  onlyKeys(raw, [
    'batchKey',
    'lineKey',
    'sourceKind',
    'sourceKey',
    'sourceRevision',
    'quantity',
    'pitchCount',
  ])
  if (raw.sourceKind !== 'starter' && raw.sourceKind !== 'custom')
    throw new Error('Unknown preset source.')
  return {
    batchKey: dailyDreamKey(raw.batchKey),
    lineKey: dailyDreamKey(raw.lineKey),
    sourceKind: raw.sourceKind,
    sourceKey: dailyDreamKey(raw.sourceKey),
    sourceRevision: int(raw.sourceRevision, 1),
    quantity: int(raw.quantity, 1),
    pitchCount: int(raw.pitchCount, 0, 5),
  }
}

export function dailyDreamPresetOrdinals(
  quantity: number,
  submitted: number,
): number[] {
  int(quantity, 1)
  int(submitted, 0, quantity)
  return Array.from(
    { length: Math.min(quantity - submitted, DAILY_DREAM_PRESET_CHUNK_SIZE) },
    (_, index) => submitted + index + 1,
  )
}

const phrase = (key: string, text: string): DailyDreamRecipeSlot => ({
  key,
  type: 'phrase',
  text,
})
const randomFacet = (key: string, taxonomy: string): DailyDreamRecipeSlot => ({
  key,
  type: 'facet',
  mode: 'random',
  taxonomy,
})
const randomResource = (
  key: string,
  kind: DailyDreamReferenceKind,
): DailyDreamRecipeSlot => ({
  key,
  type: 'resource',
  mode: 'random',
  kind,
})

/** Starter recipes are declarative. The one fixed genre ID must come from
 * the real eligible catalog, never a guessed ID or a fallback phrase. */
export function dailyDreamStarterPresets(
  anthropomorphicId?: number,
): DailyDreamPresetCard[] {
  function card(
    presetKey: string,
    name: string,
    description: string,
    kind: DailyDreamOutputKind,
    pitchCount: number,
    ingredients: DailyDreamRecipeSlot[] | null,
  ): DailyDreamPresetCard {
    return {
      sourceKind: 'starter',
      presetKey,
      revision: 1,
      name,
      description,
      coverKey: presetKey,
      isPublic: false,
      isMature: false,
      input: ingredients
        ? normalizeDailyDreamInput({
            version: 2,
            provider: 'agent',
            pitchCount,
            outputs: [{ key: 'output-1', kind, ingredients }],
          })
        : null,
      ...(!ingredients
        ? { unavailableReason: 'Anthropomorphic genre Facet is unavailable.' }
        : {}),
    }
  }
  return [
    card(
      'fang-and-fur',
      'Fang & Fur',
      'Animal, vampire hunter, two genres, anthropomorphic.',
      'Character',
      5,
      anthropomorphicId
        ? [
            randomFacet('animal', 'ANIMAL'),
            phrase('hunter', 'vampire hunter'),
            randomFacet('genre-a', 'GENRE'),
            randomFacet('genre-b', 'GENRE'),
            {
              key: 'anthropomorphic',
              type: 'facet',
              mode: 'fixed',
              id: anthropomorphicId,
            },
          ]
        : null,
    ),
    card(
      'impossible-places',
      'Impossible Places',
      'Two environments and a genre.',
      'Location',
      3,
      [
        randomFacet('environment-a', 'SETTING'),
        randomFacet('environment-b', 'SETTING'),
        randomFacet('genre', 'GENRE'),
      ],
    ),
    card(
      'curiosity-cabinet',
      'Curiosity Cabinet',
      'Animal, magical artifact and material.',
      'Reward',
      3,
      [
        randomFacet('animal', 'ANIMAL'),
        phrase('artifact', 'magical artifact'),
        randomFacet('material', 'MATERIAL'),
      ],
    ),
    card(
      'dream-collision',
      'Dream Collision',
      'Two genres, theme and visual style.',
      'Dream Vibe',
      5,
      [
        randomFacet('genre-a', 'GENRE'),
        randomFacet('genre-b', 'GENRE'),
        randomFacet('theme', 'THEME'),
        randomFacet('style', 'STYLE'),
      ],
    ),
    card(
      'unlikely-heroes',
      'Unlikely Heroes',
      'Profession, animal and an unusual superpower.',
      'Character',
      5,
      [
        randomFacet('profession', 'OCCUPATION'),
        randomFacet('animal', 'ANIMAL'),
        phrase('power', 'superhero with an unusual superpower'),
      ],
    ),
    card(
      'the-plot-thickens',
      'The Plot Thickens',
      'Character, location and a conflict.',
      'Scenario',
      3,
      [
        randomResource('character', 'character'),
        randomResource('location', 'location'),
        phrase('conflict', 'a surprising conflict'),
      ],
    ),
  ]
}
