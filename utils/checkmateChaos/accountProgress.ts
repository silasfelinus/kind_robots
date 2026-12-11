import { decodeLocal, localMatchKey } from './localMatchSave'
import { runDeviceKey, SOLO_RUN_SAVE_KEY } from './rogueliteSave'
import { SCRAPBOOK_KEY, scrapbookDeviceKey, readScrapbook } from './scrapbook'
import {
  decodeStoryCheckpoint,
  encodeStoryCheckpoint,
  STORY_SAVE_KEY,
  storyDeviceKey,
} from './storySave'
import {
  CHAOS_SETTINGS_KEY,
  parseChaosSettings,
  settingsDeviceKey,
} from './settings'
import {
  gameSaveDigest,
  type GameSaveEnvelope,
  type KeyedStorage,
} from '../gameSaves/envelope'

export const LOCAL_CHESS_ACCOUNT_KEY = 'kr-checkmate-local-chess-v1'
export const LOCAL_CARDS_ACCOUNT_KEY = 'kr-checkmate-local-cards-v1'
const KEYS = [
  LOCAL_CHESS_ACCOUNT_KEY,
  LOCAL_CARDS_ACCOUNT_KEY,
  CHAOS_SETTINGS_KEY,
  STORY_SAVE_KEY,
  SCRAPBOOK_KEY,
] as const
export type ProgressData = Record<string, string>

function deviceKeys(account: number) {
  if (!Number.isSafeInteger(account) || account <= 0 || account === 10)
    throw Error('Account required')
  return [
    localMatchKey(account, 'chess'),
    localMatchKey(account, 'cards'),
    settingsDeviceKey(account),
    storyDeviceKey(account),
    scrapbookDeviceKey(account),
  ]
}

export function accountProgress(data: ProgressData): ProgressData {
  const result: ProgressData = {}
  for (const key of KEYS) {
    const raw = data[key]
    if (raw === undefined) continue
    if (key === CHAOS_SETTINGS_KEY) {
      const settings = JSON.parse(raw)
      if (settings?.version !== 1) throw Error('Unsupported settings')
      result[key] = JSON.stringify(parseChaosSettings(settings))
    } else if (key === SCRAPBOOK_KEY) {
      result[key] = JSON.stringify(readScrapbook(raw))
    } else if (key === STORY_SAVE_KEY) {
      result[key] = encodeStoryCheckpoint(decodeStoryCheckpoint(raw))
    } else {
      const saved = decodeLocal(raw)
      if ((key === LOCAL_CHESS_ACCOUNT_KEY) !== 'replay' in saved.journal)
        throw Error('Wrong checkpoint format')
      result[key] = raw
    }
  }
  return result
}

export function deviceProgress(storage: KeyedStorage, account: number) {
  const keys = deviceKeys(account)
  const data: ProgressData = {}
  KEYS.forEach((key, i) => {
    const value = storage.getItem(keys[i]!)
    if (value !== null) data[key] = value
  })
  return accountProgress(data)
}

export function restoreProgress(
  storage: KeyedStorage,
  account: number,
  source: ProgressData,
) {
  // Validate every record before touching any local checkpoint.
  const data = accountProgress(source)
  const keys = deviceKeys(account)
  KEYS.forEach((key, i) => {
    if (data[key] === undefined) storage.removeItem(keys[i]!)
    else storage.setItem(keys[i]!, data[key]!)
  })
}

export function mergeProgress(
  envelope: GameSaveEnvelope | null,
  source: ProgressData,
) {
  const owned = new Set<string>(KEYS)
  const data = Object.fromEntries(
    Object.entries(envelope?.data ?? {}).filter(([key]) => !owned.has(key)),
  )
  return { ...data, ...accountProgress(source) }
}

// Reset clears game progress only. The collection, coins, awards and quests
// are server-owned and are never part of this reset.
export function resetDeviceProgress(
  storage: KeyedStorage,
  account: number | null | undefined,
) {
  const keys = [
    localMatchKey(account, 'chess'),
    localMatchKey(account, 'cards'),
    settingsDeviceKey(account),
    storyDeviceKey(account),
    scrapbookDeviceKey(account),
  ]
  if (account && Number.isSafeInteger(account) && account > 0 && account !== 10)
    keys.push(runDeviceKey(account))
  for (const key of keys) storage.removeItem(key)
}

export function resetAccountData(envelope: GameSaveEnvelope | null) {
  const cleared = new Set<string>([...KEYS, SOLO_RUN_SAVE_KEY])
  return Object.fromEntries(
    Object.entries(envelope?.data ?? {}).filter(([key]) => !cleared.has(key)),
  )
}

export function progressDigest(data: ProgressData) {
  return gameSaveDigest({
    kind: 'kr-game-save',
    version: 1,
    game: 'checkmate-chaos',
    savedAt: '',
    data,
  })
}
