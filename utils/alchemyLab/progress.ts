// What a player has done, in one plain object that a phone, a computer, the
// server and the Holodeck all read and merge the same way.
//
// Every part only ever grows or carries a time, so merging two copies in any
// order, any number of times, gives the same answer and never loses a globe.
import { STARTERS } from './catalog'
import { BOOK, type MixResult, pairKey, splitPair } from './engine'
import type { HintLevel } from './hints'
import type { PairKey } from './types'

export interface FoundEntry {
  /** Milliseconds since 1970. */
  at: number
  /** The pair that made it. Null for a starter. */
  by: PairKey | null
}

export interface HintEntry {
  level: Exclude<HintLevel, 0>
  /** The recipe the hints are about. */
  pair: PairKey
}

export interface Counters {
  mixes: number
  failures: number
  smashes: number
}

export interface LabSettings {
  music: number
  effects: number
  /** Silence, without losing where the two volumes were. */
  muted: boolean
  textSize: 'normal' | 'large' | 'huge'
  motion: 'system' | 'reduced' | 'full'
  contrast: boolean
}

export interface LabProgress {
  version: 1
  /** Goes up by one at every fresh start. The highest one wins outright. */
  era: number
  found: Record<string, FoundEntry>
  /** Every pair that has worked, with the first time it did. */
  recipes: Record<PairKey, number>
  hints: Record<string, HintEntry>
  favorites: Record<string, { on: boolean; at: number }>
  /** When each globe was last used, for "recently used". */
  used: Record<string, number>
  /** Kept per device, because two devices may count at the same time. */
  counters: Record<string, Counters>
  /** Secrets of the room itself. */
  secrets: Record<string, number>
  settings: { value: LabSettings; at: number }
}

export const PROGRESS_LIMIT_BYTES = 256 * 1024
const MAX_DEVICES = 24
const DEVICE_ID = /^[a-z0-9-]{1,40}$/
const SECRET_ID = /^[a-z0-9-]{1,40}$/
const MAX_SECRETS = 60

export const DEFAULT_SETTINGS: Readonly<LabSettings> = {
  music: 0.5,
  effects: 0.7,
  muted: false,
  textSize: 'normal',
  motion: 'system',
  contrast: false,
}

export function freshProgress(era = 0): LabProgress {
  return {
    version: 1,
    era,
    found: Object.fromEntries(
      STARTERS.map((id): [string, FoundEntry] => [id, { at: 0, by: null }]),
    ),
    recipes: {},
    hints: {},
    favorites: {},
    used: {},
    counters: {},
    secrets: {},
    settings: { value: { ...DEFAULT_SETTINGS }, at: 0 },
  }
}

export const foundSet = (progress: LabProgress): Set<string> =>
  new Set(Object.keys(progress.found))

export const recipeSet = (progress: LabProgress): Set<PairKey> =>
  new Set(Object.keys(progress.recipes))

export function totals(progress: LabProgress): Counters {
  const sum: Counters = { mixes: 0, failures: 0, smashes: 0 }
  for (const counters of Object.values(progress.counters)) {
    sum.mixes += counters.mixes
    sum.failures += counters.failures
    sum.smashes += counters.smashes
  }
  return sum
}

function bump(
  progress: LabProgress,
  device: string,
  change: Partial<Counters>,
): LabProgress['counters'] {
  const now = progress.counters[device] ?? { mixes: 0, failures: 0, smashes: 0 }
  return {
    ...progress.counters,
    [device]: {
      mixes: now.mixes + (change.mixes ?? 0),
      failures: now.failures + (change.failures ?? 0),
      smashes: now.smashes + (change.smashes ?? 0),
    },
  }
}

/** Writes one trip to the cauldron into the record. */
export function recordMix(
  progress: LabProgress,
  result: MixResult,
  device: string,
  at: number,
): LabProgress {
  if (result.kind === 'refused') return progress
  const next: LabProgress = {
    ...progress,
    used: { ...progress.used },
    counters: bump(progress, device, {
      mixes: 1,
      failures: result.kind === 'nothing' ? 1 : 0,
    }),
  }
  for (const id of splitPair(result.pair) ?? []) next.used[id] = at
  if (result.kind === 'nothing') return next
  if (!(result.pair in next.recipes))
    next.recipes = { ...next.recipes, [result.pair]: at }
  if (result.kind === 'discovery')
    next.found = { ...next.found, [result.element]: { at, by: result.pair } }
  return next
}

export const recordSmash = (
  progress: LabProgress,
  device: string,
): LabProgress => ({
  ...progress,
  counters: bump(progress, device, { smashes: 1 }),
})

type Loose = Record<string, unknown>
const isRecord = (value: unknown): value is Loose =>
  typeof value === 'object' && value !== null && !Array.isArray(value)
const rows = (value: unknown): [string, unknown][] =>
  isRecord(value) ? Object.entries(value) : []
const count = (value: unknown): number =>
  typeof value === 'number' && Number.isSafeInteger(value) && value > 0
    ? value
    : 0
/** A clock may be wrong. A day ahead is the most that is believed. */
const moment = (value: unknown, now: number): number =>
  Math.min(count(value), now + 86_400_000)

function readSettings(value: unknown): LabSettings {
  const raw = isRecord(value) ? value : {}
  const level = (entry: unknown, fallback: number) =>
    typeof entry === 'number' && entry >= 0 && entry <= 1 ? entry : fallback
  return {
    music: level(raw.music, DEFAULT_SETTINGS.music),
    effects: level(raw.effects, DEFAULT_SETTINGS.effects),
    muted: raw.muted === true,
    textSize:
      raw.textSize === 'large' || raw.textSize === 'huge'
        ? raw.textSize
        : 'normal',
    motion:
      raw.motion === 'reduced' || raw.motion === 'full' ? raw.motion : 'system',
    contrast: raw.contrast === true,
  }
}

/**
 * Reads progress from anywhere, trusting none of it. A globe is kept only if
 * the player could have made it: its pair has to be a real recipe, and both
 * ingredients have to be on the shelf already.
 */
export function readProgress(value: unknown, now = Date.now()): LabProgress {
  if (!isRecord(value) || value.version !== 1) return freshProgress()
  const progress = freshProgress(count(value.era))
  const claimed = new Map<string, FoundEntry>()
  for (const [id, entry] of rows(value.found)) {
    if (!BOOK.byId.has(id) || id in progress.found || !isRecord(entry)) continue
    if (typeof entry.by !== 'string') continue
    claimed.set(id, { at: moment(entry.at, now), by: entry.by })
  }
  const onShelf = (pair: readonly string[] | null): boolean =>
    pair !== null && pair.every((part) => part in progress.found)
  for (let grew = true; grew;) {
    grew = false
    for (const [id, { at, by }] of claimed) {
      const pair = splitPair(by ?? '')
      const makes = pair && BOOK.results.get(pairKey(...pair))
      // A pair that makes nothing today may be a recipe since retired, and
      // that must not cost anybody the globe it once made.
      const maker =
        onShelf(pair) && (!makes || makes === id)
          ? pair
          : BOOK.byId.get(id)?.recipes.find(onShelf)
      if (!maker) continue
      claimed.delete(id)
      progress.found[id] = { at, by: pairKey(...maker) }
      grew = true
    }
  }
  for (const [key, at] of rows(value.recipes)) {
    const pair = splitPair(key)
    const makes = BOOK.results.get(key)
    if (
      pair &&
      makes &&
      makes in progress.found &&
      pair.every((part) => part in progress.found)
    )
      progress.recipes[key] = moment(at, now)
  }
  for (const { at, by } of Object.values(progress.found))
    if (by && BOOK.results.has(by) && !(by in progress.recipes))
      progress.recipes[by] = at
  for (const [id, entry] of rows(value.hints)) {
    if (!isRecord(entry) || typeof entry.pair !== 'string') continue
    if (BOOK.results.get(entry.pair) !== id) continue
    const level = Math.min(3, count(entry.level))
    if (level)
      progress.hints[id] = {
        level: level as HintEntry['level'],
        pair: entry.pair,
      }
  }
  for (const [id, entry] of rows(value.favorites))
    if (id in progress.found && isRecord(entry))
      progress.favorites[id] = {
        on: entry.on === true,
        at: moment(entry.at, now),
      }
  for (const [id, at] of rows(value.used))
    if (id in progress.found) progress.used[id] = moment(at, now)
  for (const [device, entry] of rows(value.counters).slice(0, MAX_DEVICES))
    if (DEVICE_ID.test(device) && isRecord(entry))
      progress.counters[device] = {
        mixes: count(entry.mixes),
        failures: Math.min(count(entry.failures), count(entry.mixes)),
        smashes: count(entry.smashes),
      }
  for (const [id, at] of rows(value.secrets).slice(0, MAX_SECRETS))
    if (SECRET_ID.test(id)) progress.secrets[id] = moment(at, now)
  if (isRecord(value.settings))
    progress.settings = {
      value: readSettings(value.settings.value),
      at: moment(value.settings.at, now),
    }
  return progress
}

function mergeRows<T>(
  left: Record<string, T>,
  right: Record<string, T>,
  choose: (left: T, right: T) => T,
): Record<string, T> {
  const merged = { ...left }
  for (const [key, value] of Object.entries(right)) {
    const mine = merged[key]
    merged[key] = mine === undefined ? value : choose(mine, value)
  }
  return merged
}

const sooner = (a: FoundEntry, b: FoundEntry): FoundEntry =>
  a.at < b.at || (a.at === b.at && (a.by ?? '') <= (b.by ?? '')) ? a : b

/** Puts two records of the same player together. Nothing found is ever lost. */
export function mergeProgress(
  left: LabProgress,
  right: LabProgress,
): LabProgress {
  if (left.era !== right.era) return left.era > right.era ? left : right
  const latest = JSON.stringify(left.settings.value)
  return {
    version: 1,
    era: left.era,
    found: mergeRows(left.found, right.found, sooner),
    recipes: mergeRows(left.recipes, right.recipes, Math.min),
    hints: mergeRows(left.hints, right.hints, (a, b) =>
      a.level > b.level || (a.level === b.level && a.pair <= b.pair) ? a : b,
    ),
    favorites: mergeRows(left.favorites, right.favorites, (a, b) =>
      a.at > b.at || (a.at === b.at && a.on) ? a : b,
    ),
    used: mergeRows(left.used, right.used, Math.max),
    counters: mergeRows(left.counters, right.counters, (a, b) => ({
      mixes: Math.max(a.mixes, b.mixes),
      failures: Math.max(a.failures, b.failures),
      smashes: Math.max(a.smashes, b.smashes),
    })),
    secrets: mergeRows(left.secrets, right.secrets, Math.min),
    settings:
      left.settings.at > right.settings.at ||
      (left.settings.at === right.settings.at &&
        latest <= JSON.stringify(right.settings.value))
        ? left.settings
        : right.settings,
  }
}

/** True when the second record holds nothing the first one lacks. */
export function covers(whole: LabProgress, part: LabProgress): boolean {
  const canonical = (value: unknown): string =>
    JSON.stringify(value, (_key, entry: unknown) =>
      isRecord(entry)
        ? Object.fromEntries(
            Object.entries(entry).sort(([a], [b]) => (a < b ? -1 : 1)),
          )
        : entry,
    )
  return canonical(mergeProgress(whole, part)) === canonical(whole)
}
