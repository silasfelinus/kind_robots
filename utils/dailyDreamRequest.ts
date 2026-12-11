export const DAILY_DREAM_OUTPUT_KINDS = [
  'Dream Vibe',
  'Location',
  'Character',
  'Reward',
  'Scenario',
] as const

export const DAILY_DREAM_MAX_OUTPUTS = 12
export const DAILY_DREAM_MAX_FACETS = 50
export type DailyDreamOutputKind = (typeof DAILY_DREAM_OUTPUT_KINDS)[number]

export type DailyDreamOutputInput = {
  key: string
  kind: DailyDreamOutputKind
  direction: string
  facetIds: number[]
}

export type DailyDreamRequestInput = {
  version: 1
  provider: 'agent' | 'local'
  pitchCount: number
  sharedDirection: string
  sharedFacetIds: number[]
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

export function dailyDreamKey(value: unknown): string {
  if (typeof value !== 'string' || !/^[A-Za-z0-9_-]{1,80}$/.test(value)) {
    throw new Error('Invalid request or output key.')
  }
  return value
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

export function normalizeDailyDreamInput(
  value: unknown,
): DailyDreamRequestInput {
  const input = record(value)
  onlyKeys(input, [
    'version',
    'provider',
    'pitchCount',
    'sharedDirection',
    'sharedFacetIds',
    'outputs',
  ])
  if (input.version !== 1) throw new Error('Unsupported input version.')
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
    onlyKeys(output, ['key', 'kind', 'direction', 'facetIds'])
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
    }
  })
  return {
    version: 1,
    provider: input.provider,
    pitchCount,
    sharedDirection: direction(input.sharedDirection),
    sharedFacetIds: facetIds(input.sharedFacetIds),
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
