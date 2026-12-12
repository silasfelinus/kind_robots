import { compactArtReferenceClause } from './compactArtPrompt'

// /utils/artRandomOptions.ts
//
// Client/server-shared vocabulary for the art generator's "Random batch"
// object choices. LoRA categories and Facet taxonomies already own their own
// canonical lists; this file owns the third source: Kind Robots records.
//
// Keep these tokens source-explicit in the UI. A bare {character} intentionally
// preserves the old fallback order (LoRA -> Facet -> object), while
// {object:character} means exactly what the button says and cannot quietly turn
// into a LoRA when that catalog happens to be populated.

export const ART_RANDOM_OBJECT_TYPES = [
  'character',
  'scenario',
  'reward',
  'dream',
  'location',
  'bot',
  'project',
] as const

export type ArtRandomObjectType = (typeof ART_RANDOM_OBJECT_TYPES)[number]

export type ArtRandomObjectOption = {
  type: ArtRandomObjectType
  placeholder: string
  label: string
  hint: string
}

export const ART_RANDOM_OBJECT_OPTIONS: readonly ArtRandomObjectOption[] = [
  {
    type: 'character',
    placeholder: 'object:character',
    label: 'Character',
    hint: 'A visible Character, using its reusable visual identity.',
  },
  {
    type: 'scenario',
    placeholder: 'object:scenario',
    label: 'Scenario',
    hint: 'A visible Scenario, using its reusable visual identity.',
  },
  {
    type: 'reward',
    placeholder: 'object:reward',
    label: 'Reward',
    hint: 'A visible Reward, using its reusable visual identity.',
  },
  {
    type: 'dream',
    placeholder: 'object:dream',
    label: 'Dream',
    hint: 'A visible Dream, using its reusable visual identity.',
  },
  {
    type: 'location',
    placeholder: 'object:location',
    label: 'Location',
    hint: 'A visible Dream location, not a pitch or other Dream type.',
  },
  {
    type: 'bot',
    placeholder: 'object:bot',
    label: 'Bot',
    hint: 'A visible Bot, using its reusable visual identity.',
  },
  {
    type: 'project',
    placeholder: 'object:project',
    label: 'Project',
    hint: 'A visible Project, using its reusable visual identity.',
  },
]

export function isArtRandomObjectType(
  value: string | null | undefined,
): value is ArtRandomObjectType {
  return ART_RANDOM_OBJECT_TYPES.includes(value as ArtRandomObjectType)
}

export function compactRandomArtPrompt(
  label: string | null | undefined,
  compactPrompt: string | null | undefined,
  maxChars = 280,
): string {
  return compactArtReferenceClause(label, compactPrompt, null, maxChars)
}

export function parseFixedArtObjectKey(
  key: string,
): { type: ArtRandomObjectType; id: number } | null {
  const match = /^object:([a-z]+):([1-9][0-9]*)$/.exec(key)
  if (!match) return null
  if (!isArtRandomObjectType(match[1])) return null
  const id = Number(match[2])
  if (!Number.isSafeInteger(id) || id > 2147483647) return null
  return { type: match[1] as ArtRandomObjectType, id }
}

export type FixedArtReferenceCard = {
  id: number
  type: ArtRandomObjectType
  label: string
  clause: string
  imageUrl: string | null
  isPublic: boolean
  isMature: boolean
}

export type FixedArtReferencePage = {
  items: FixedArtReferenceCard[]
  nextAfter: number | null
}

export function fixedArtObjectKey(
  type: ArtRandomObjectType,
  id: number,
): string {
  const key = `object:${type}:${id}`
  if (!parseFixedArtObjectKey(key)) {
    throw new Error('Invalid fixed catalog reference.')
  }
  return key
}
