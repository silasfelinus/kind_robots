// /utils/kindRadio/tuning.ts
//
// Which station the Kind Radio dial starts on. A page belongs to a game
// family by its route; the family's own default plays unless the listener
// changed it there (remembered per family) or pinned one station everywhere.
// Pure, so the radio test can check it without a browser.

import {
  KIND_RADIO_FAMILIES,
  KIND_RADIO_STATION_IDS,
  kindRadioFamily,
  kindRadioStation,
} from './stations'
import { parseRadioTuning } from '../slimeCity/radio/tuner'

export const KIND_RADIO_KEY = 'kr-kind-radio-v1'
export const KIND_RADIO_HOUSE = 'house'

export type KindRadioPrefs = {
  everywhere: string | null
  families: Record<string, string>
  volume: number
  slimeTuningImported?: true
}

export function emptyKindRadioPrefs(): KindRadioPrefs {
  return { everywhere: null, families: {}, volume: 0.8 }
}

function knownStation(value: unknown): string | null {
  return typeof value === 'string' && KIND_RADIO_STATION_IDS.has(value)
    ? value
    : null
}

/** Saved preferences; anything unreadable falls back to the defaults. */
export function parseKindRadioPrefs(raw: unknown): KindRadioPrefs {
  const prefs = emptyKindRadioPrefs()
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return prefs
  const record = raw as Record<string, unknown>
  prefs.everywhere = knownStation(record.everywhere)
  if (record.slimeTuningImported === true) prefs.slimeTuningImported = true
  const families = record.families
  if (families && typeof families === 'object' && !Array.isArray(families)) {
    for (const [family, station] of Object.entries(families)) {
      const id = knownStation(station)
      if (id && kindRadioFamily(family)) prefs.families[family] = id
    }
  }
  const volume = Number(record.volume)
  if (Number.isFinite(volume)) {
    prefs.volume = Math.min(1, Math.max(0, volume))
  }
  return prefs
}

export function migrateSlimeRadioTuning(
  prefs: KindRadioPrefs,
  legacy: unknown,
): KindRadioPrefs {
  if (prefs.slimeTuningImported) return prefs
  const station = parseRadioTuning(legacy)
  const migrated: KindRadioPrefs = { ...prefs, slimeTuningImported: true }
  if (
    !station ||
    prefs.families['slime-city'] ||
    kindRadioStation(station)?.family !== 'slime-city'
  ) {
    return migrated
  }
  return {
    ...migrated,
    families: { ...prefs.families, 'slime-city': station },
  }
}

function routeMatches(
  pattern: string,
  path: string,
  query: Record<string, unknown>,
): boolean {
  const [base = '', search = ''] = pattern.split('?')
  if (base && path !== base && !path.startsWith(base)) return false
  if (!search) return true
  return search.split('&').every((pair) => {
    const [key = '', value = ''] = pair.split('=')
    return String(query[key] ?? '') === value
  })
}

/** The game family a page belongs to; the most specific route wins. */
export function kindRadioFamilyForRoute(
  path: string,
  query: Record<string, unknown> = {},
): string {
  let best = KIND_RADIO_HOUSE
  let bestScore = -1
  for (const family of KIND_RADIO_FAMILIES) {
    for (const pattern of family.routes) {
      if (!routeMatches(pattern, path, query)) continue
      const score = pattern.length + (pattern.includes('?') ? 1000 : 0)
      if (score > bestScore) {
        best = family.id
        bestScore = score
      }
    }
  }
  return best
}

/** The station the dial starts on for a family. */
export function kindRadioDefaultStation(
  familyId: string,
  prefs: KindRadioPrefs,
): string {
  const family = kindRadioFamily(familyId) ?? kindRadioFamily(KIND_RADIO_HOUSE)
  return (
    prefs.everywhere ??
    prefs.families[familyId] ??
    family?.defaultStation ??
    'kind-fm'
  )
}

/** Tuning a station on a family's page makes it that family's default. */
export function rememberKindRadioStation(
  prefs: KindRadioPrefs,
  familyId: string,
  stationId: string,
): KindRadioPrefs {
  if (!KIND_RADIO_STATION_IDS.has(stationId) || !kindRadioFamily(familyId)) {
    return prefs
  }
  const family = kindRadioFamily(familyId)
  const families = Object.fromEntries(
    Object.entries(prefs.families).filter(([id]) => id !== familyId),
  )
  if (family?.defaultStation !== stationId) families[familyId] = stationId
  return { ...prefs, families }
}

/** Pin one station for every page, or clear the pin with null. */
export function pinKindRadioStation(
  prefs: KindRadioPrefs,
  stationId: string | null,
): KindRadioPrefs {
  return {
    ...prefs,
    everywhere:
      stationId && KIND_RADIO_STATION_IDS.has(stationId) ? stationId : null,
  }
}
