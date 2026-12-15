import {
  DAILY_DREAM_REFERENCE_KINDS,
  dailyDreamKey,
  type DailyDreamReferenceKind,
} from './dailyDreamIdentity'

export const DAILY_DREAM_MAX_RECIPE_SLOTS = 24

export type DailyDreamRecipeSlot =
  | { key: string; type: 'phrase'; text: string }
  | { key: string; type: 'facet'; mode: 'fixed'; id: number }
  | { key: string; type: 'facet'; mode: 'random'; taxonomy: string }
  | {
      key: string
      type: 'resource'
      mode: 'fixed'
      kind: DailyDreamReferenceKind
      id: number
    }
  | {
      key: string
      type: 'resource'
      mode: 'random'
      kind: DailyDreamReferenceKind
    }

type CatalogSlot = Exclude<DailyDreamRecipeSlot, { type: 'phrase' }>
export type ScopedSlot = {
  scope: 'shared' | 'output'
  slot: DailyDreamRecipeSlot
}

export function dailyDreamRecipeSlotEntries(
  shared: readonly DailyDreamRecipeSlot[],
  output: readonly DailyDreamRecipeSlot[],
): ScopedSlot[] {
  return [
    ...shared.map((slot) => ({ scope: 'shared' as const, slot })),
    ...output.map((slot) => ({ scope: 'output' as const, slot })),
  ]
}

export type DailyDreamRecipeRoll = {
  outputKey: string
  round: number
  ordinal: number
  selections: { slotKey: string; id: number }[]
}

export type DailyDreamRecipeResolver = (
  slot: CatalogSlot,
  options: { pinnedId?: number; excludedIds: readonly number[] },
) => Promise<number>

function record(value: unknown): Record<string, unknown> {
  if (!value || typeof value !== 'object' || Array.isArray(value)) {
    throw new Error('Invalid recipe object.')
  }
  return value as Record<string, unknown>
}

function keys(value: Record<string, unknown>, allowed: readonly string[]) {
  if (Object.keys(value).some((key) => !allowed.includes(key))) {
    throw new Error('Unexpected recipe field.')
  }
}

function id(value: unknown): number {
  if (
    typeof value !== 'number' ||
    !Number.isInteger(value) ||
    value < 1 ||
    value > 2147483647
  ) {
    throw new Error('Invalid recipe catalog ID.')
  }
  return value
}

export function normalizeDailyDreamRecipeSlots(
  value: unknown,
  taxonomies: readonly string[],
): DailyDreamRecipeSlot[] {
  if (value === undefined) return []
  if (!Array.isArray(value) || value.length > DAILY_DREAM_MAX_RECIPE_SLOTS) {
    throw new Error('Too many recipe ingredients.')
  }
  const used = new Set<string>()
  return value.map((raw): DailyDreamRecipeSlot => {
    const slot = record(raw)
    const key = dailyDreamKey(slot.key)
    if (used.has(key)) throw new Error('Duplicate recipe slot key.')
    used.add(key)
    if (slot.type === 'phrase') {
      keys(slot, ['key', 'type', 'text'])
      if (
        typeof slot.text !== 'string' ||
        !slot.text.trim() ||
        [...slot.text.trim()].length > 500
      ) {
        throw new Error('Recipe phrase must contain 1–500 characters.')
      }
      return { key, type: 'phrase', text: slot.text.trim() }
    }
    if (slot.mode !== 'fixed' && slot.mode !== 'random') {
      throw new Error('Invalid recipe selection mode.')
    }
    const mode = slot.mode
    if (slot.type === 'facet') {
      if (mode === 'fixed') {
        keys(slot, ['key', 'type', 'mode', 'id'])
        return { key, type: 'facet', mode, id: id(slot.id) }
      }
      keys(slot, ['key', 'type', 'mode', 'taxonomy'])
      const taxonomy = taxonomies.find((value) => value === slot.taxonomy)
      if (!taxonomy) throw new Error('Unknown Facet taxonomy.')
      return { key, type: 'facet', mode, taxonomy }
    }
    if (slot.type !== 'resource') throw new Error('Unknown ingredient type.')
    const kind = DAILY_DREAM_REFERENCE_KINDS.find(
      (value) => value === slot.kind,
    )
    if (!kind) throw new Error('Unknown resource kind.')
    if (mode === 'fixed') {
      keys(slot, ['key', 'type', 'mode', 'kind', 'id'])
      return { key, type: 'resource', mode, kind, id: id(slot.id) }
    }
    keys(slot, ['key', 'type', 'mode', 'kind'])
    return { key, type: 'resource', mode, kind }
  })
}

export function dailyDreamRecipeSlotIdentity(entry: ScopedSlot): string {
  return entry.scope + ':' + entry.slot.key
}

function domain(slot: CatalogSlot): string {
  if (slot.type === 'facet') return 'facet'
  return ['dream', 'vibe', 'location'].includes(slot.kind)
    ? 'resource:dream'
    : 'resource:' + slot.kind
}

function readRoll(
  value: unknown,
  expected: { outputKey: string; round: number; ordinal: number },
  slots: readonly ScopedSlot[],
): Map<string, number> {
  const row = record(value)
  keys(row, ['outputKey', 'round', 'ordinal', 'selections'])
  if (
    row.outputKey !== expected.outputKey ||
    row.round !== expected.round ||
    row.ordinal !== expected.ordinal ||
    !Array.isArray(row.selections)
  ) {
    throw new Error('Recipe roll does not match the requested pitch.')
  }
  const required = slots.filter(({ slot }) => slot.type !== 'phrase')
  if (row.selections.length !== required.length) {
    throw new Error('Incomplete recipe roll.')
  }
  const found = new Map<string, number>()
  for (let i = 0; i < required.length; i++) {
    const entry = required[i]!
    const choice = record(row.selections[i])
    keys(choice, ['slotKey', 'id'])
    const slotKey = dailyDreamRecipeSlotIdentity(entry)
    if (choice.slotKey !== slotKey) throw new Error('Invalid recipe roll slot.')
    const selected = id(choice.id)
    if (
      entry.slot.type !== 'phrase' &&
      entry.slot.mode === 'fixed' &&
      entry.slot.id !== selected
    ) {
      throw new Error('A fixed ingredient cannot change.')
    }
    found.set(slotKey, selected)
  }
  return found
}

/** The resolver must use current owner-authorized catalog pools. A pinned
 * choice is always revalidated; it must never be substituted on retry.
 * Unpinned random choices prefer unused IDs, with fallback only if the
 * eligible pool is exhausted. Nothing in this module invokes an LLM. */
export async function resolveDailyDreamRecipeRolls(args: {
  outputKey: string
  round: number
  pitchCount: number
  shared: unknown
  output: unknown
  taxonomies: readonly string[]
  resolve: DailyDreamRecipeResolver
  pinned?: unknown
}): Promise<DailyDreamRecipeRoll[]> {
  const outputKey = dailyDreamKey(args.outputKey)
  if (
    !Number.isSafeInteger(args.round) ||
    args.round < 0 ||
    !Number.isInteger(args.pitchCount) ||
    args.pitchCount < 0 ||
    args.pitchCount > 5 ||
    (args.pitchCount === 0 ? args.round !== 0 : args.round < 1)
  ) {
    throw new Error('Invalid recipe pitch round.')
  }
  const slots = dailyDreamRecipeSlotEntries(
    normalizeDailyDreamRecipeSlots(args.shared, args.taxonomies),
    normalizeDailyDreamRecipeSlots(args.output, args.taxonomies),
  )
  const count = Math.max(1, args.pitchCount)
  const pinned = args.pinned
  if (
    pinned !== undefined &&
    (!Array.isArray(pinned) || pinned.length !== count)
  ) {
    throw new Error('Incomplete recipe roll set.')
  }
  const rolls: DailyDreamRecipeRoll[] = []
  for (let index = 0; index < count; index++) {
    const ordinal = args.pitchCount ? index + 1 : 0
    const expected = { outputKey, round: args.round, ordinal }
    const saved = Array.isArray(pinned)
      ? readRoll(pinned[index], expected, slots)
      : undefined
    const used = new Map<string, Set<number>>()
    // Reserve all fixed ingredients before random draws, even when a fixed
    // slot appears later in the recipe.
    for (const { slot } of slots) {
      if (slot.type === 'phrase' || slot.mode !== 'fixed') continue
      const key = domain(slot)
      const ids = used.get(key) ?? new Set<number>()
      ids.add(slot.id)
      used.set(key, ids)
    }
    const selections: DailyDreamRecipeRoll['selections'] = []
    for (const entry of slots) {
      const { slot } = entry
      if (slot.type === 'phrase') continue
      const slotKey = dailyDreamRecipeSlotIdentity(entry)
      const pinnedId =
        saved?.get(slotKey) ?? (slot.mode === 'fixed' ? slot.id : undefined)
      const key = domain(slot)
      const ids = used.get(key) ?? new Set<number>()
      const selected = id(
        await args.resolve(slot, {
          pinnedId,
          excludedIds: pinnedId === undefined ? [...ids] : [],
        }),
      )
      if (pinnedId !== undefined && selected !== pinnedId) {
        throw new Error('Pinned recipe ingredient is unavailable.')
      }
      ids.add(selected)
      used.set(key, ids)
      selections.push({ slotKey, id: selected })
    }
    rolls.push({ ...expected, selections })
  }
  return rolls
}

/** Resolve the exact selected ordinal, rather than using a new random draw
 * during catalog creation or art production. Direct creation uses zero. */
export function dailyDreamRecipeRollForSelection(
  rolls: readonly DailyDreamRecipeRoll[],
  outputKey: string,
  round: number,
  ordinal: number,
): DailyDreamRecipeRoll {
  const found = rolls.filter(
    (roll) =>
      roll.outputKey === outputKey &&
      roll.round === round &&
      roll.ordinal === ordinal,
  )
  if (found.length !== 1)
    throw new Error('Selected recipe roll is unavailable.')
  return found[0]!
}

/** Validate private stored snapshots without drawing or trusting the client. */
export function validateDailyDreamRecipeRollSet(
  value: unknown,
  outputKey: string,
  pitchCount: number,
  slots: readonly ScopedSlot[],
): DailyDreamRecipeRoll[] {
  const count = Math.max(1, pitchCount)
  if (!Array.isArray(value) || value.length !== count)
    throw new Error('Incomplete recipe roll set.')
  const round = record(value[0]).round
  if (
    typeof round !== 'number' ||
    !Number.isSafeInteger(round) ||
    (pitchCount === 0 ? round !== 0 : round < 1 || round > 2147483647)
  )
    throw new Error('Invalid stored recipe round.')
  return value.map((row, index) => {
    const expected = { outputKey, round, ordinal: pitchCount ? index + 1 : 0 }
    const selected = readRoll(row, expected, slots)
    return {
      ...expected,
      selections: [...selected].map(([slotKey, id]) => ({ slotKey, id })),
    }
  })
}
