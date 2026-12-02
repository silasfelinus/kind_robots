/**
 * The shared save envelope: one snapshot of a registered game's browser-storage
 * keys, and the rules for reconciling a device with the account. Pure; callers
 * pass in the storage.
 */
import {
  DEFAULT_GAME_SAVE_BYTES,
  gameSaveOwnsKey,
  type GameSaveSpec,
} from './registry'

export const GAME_SAVE_VERSION = 1
export const GAME_SAVE_KIND = 'kr-game-save'

export type GameSaveEnvelope = {
  kind: typeof GAME_SAVE_KIND
  version: typeof GAME_SAVE_VERSION
  game: string
  savedAt: string
  data: Record<string, string>
}

/** Storage the snapshot can enumerate; `localStorage` satisfies it. */
export type KeyedStorage = {
  readonly length: number
  key(index: number): string | null
  getItem(key: string): string | null
  setItem(key: string, value: string): void
  removeItem(key: string): void
}

function ownedKeys(spec: GameSaveSpec, storage: KeyedStorage): string[] {
  const found: string[] = []
  for (let index = 0; index < storage.length; index++) {
    const key = storage.key(index)
    if (key !== null && gameSaveOwnsKey(spec, key)) found.push(key)
  }
  return found.sort()
}

/** Everything the game has on this device, as one envelope. */
export function snapshotGameSave(
  spec: GameSaveSpec,
  storage: KeyedStorage,
  now: Date,
): GameSaveEnvelope {
  const data: Record<string, string> = {}
  for (const key of ownedKeys(spec, storage)) {
    const value = storage.getItem(key)
    if (typeof value === 'string') data[key] = value
  }
  return {
    kind: GAME_SAVE_KIND,
    version: GAME_SAVE_VERSION,
    game: spec.slug,
    savedAt: now.toISOString(),
    data,
  }
}

export const isEmptyGameSave = (save: GameSaveEnvelope) =>
  Object.keys(save.data).length === 0

const byteLength = (text: string) => new TextEncoder().encode(text).length

/**
 * Validates an envelope from the account, a backup file or a request body.
 * Throws on anything that is not this game's save: a wrong game, a key the
 * game does not own, a non-string value or an oversized payload.
 */
export function parseGameSave(
  spec: GameSaveSpec,
  source: unknown,
): GameSaveEnvelope {
  let raw = source
  if (typeof source === 'string') {
    if (byteLength(source) > (spec.maxBytes ?? DEFAULT_GAME_SAVE_BYTES) + 2048)
      throw new Error('Save is too large.')
    raw = JSON.parse(source)
  }
  if (!raw || typeof raw !== 'object' || Array.isArray(raw))
    throw new Error('Not a save.')
  const input = raw as Record<string, unknown>
  if (input.kind !== GAME_SAVE_KIND || input.version !== GAME_SAVE_VERSION)
    throw new Error('Not a save this version can read.')
  if (input.game !== spec.slug)
    throw new Error('This save is for another game.')
  if (
    typeof input.savedAt !== 'string' ||
    input.savedAt.length > 40 ||
    Number.isNaN(Date.parse(input.savedAt))
  )
    throw new Error('Save has no valid time.')
  const body = input.data
  if (!body || typeof body !== 'object' || Array.isArray(body))
    throw new Error('Save has no data.')
  const data: Record<string, string> = {}
  for (const key of Object.keys(body).sort()) {
    const value = (body as Record<string, unknown>)[key]
    if (!gameSaveOwnsKey(spec, key))
      throw new Error('Save holds a key this game does not own.')
    if (typeof value !== 'string')
      throw new Error('Save holds a value that is not text.')
    data[key] = value
  }
  const save: GameSaveEnvelope = {
    kind: GAME_SAVE_KIND,
    version: GAME_SAVE_VERSION,
    game: spec.slug,
    savedAt: new Date(Date.parse(input.savedAt)).toISOString(),
    data,
  }
  if (
    byteLength(JSON.stringify(save)) >
    (spec.maxBytes ?? DEFAULT_GAME_SAVE_BYTES)
  )
    throw new Error('Save is too large.')
  return save
}

/**
 * Makes the device match the envelope: the game's keys that are not in it are
 * removed, so a restored save is exactly the saved state and nothing else.
 * Keys the game does not own are never touched.
 */
export function restoreGameSave(
  spec: GameSaveSpec,
  storage: KeyedStorage,
  save: GameSaveEnvelope,
): void {
  for (const key of ownedKeys(spec, storage))
    if (!Object.hasOwn(save.data, key)) storage.removeItem(key)
  for (const [key, value] of Object.entries(save.data))
    if (gameSaveOwnsKey(spec, key)) storage.setItem(key, value)
}

/** A stable fingerprint of the saved state; `savedAt` is not part of it. */
export function gameSaveDigest(save: GameSaveEnvelope): string {
  let a = 0x811c9dc5
  let b = 0x01000193
  const text = JSON.stringify(
    Object.keys(save.data)
      .sort()
      .map((key) => [key, save.data[key]]),
  )
  for (let index = 0; index < text.length; index++) {
    const code = text.charCodeAt(index)
    a = Math.imul(a ^ code, 0x01000193)
    b = Math.imul(b + code, 0x85ebca6b) ^ (b >>> 13)
  }
  const hex = (value: number) => (value >>> 0).toString(16).padStart(8, '0')
  return hex(a) + hex(b) + text.length.toString(16)
}

/** What this device and this player last agreed on with the account. */
export type GameSyncMark = {
  user: number
  revision: number | null
  digest: string
}
export const gameSyncMarkKey = (slug: string) => 'kr-game-save-mark:' + slug

export function readGameSyncMark(
  raw: string | null,
  user: number,
): GameSyncMark | null {
  if (!raw) return null
  try {
    const mark = JSON.parse(raw) as Partial<GameSyncMark>
    if (
      mark?.user !== user ||
      typeof mark.digest !== 'string' ||
      !(mark.revision === null || Number.isSafeInteger(mark.revision))
    )
      return null
    return { user, revision: mark.revision ?? null, digest: mark.digest }
  } catch {
    return null
  }
}

export type GameSyncChoice = 'same' | 'upload' | 'adopt' | 'conflict'

/**
 * Decides what to do when a device meets the account. Progress is never
 * dropped silently: when both sides changed, or a device with progress meets
 * an account save it has never seen, the answer is `conflict` and the player
 * chooses.
 */
export function chooseGameSync(input: {
  local: GameSaveEnvelope
  remote: GameSaveEnvelope | null
  remoteRevision: number | null
  mark: GameSyncMark | null
}): GameSyncChoice {
  const { local, remote, remoteRevision, mark } = input
  if (!remote) return isEmptyGameSave(local) ? 'same' : 'upload'
  const localDigest = gameSaveDigest(local)
  if (localDigest === gameSaveDigest(remote)) return 'same'
  if (isEmptyGameSave(local)) return 'adopt'
  if (!mark) return 'conflict'
  const localChanged = localDigest !== mark.digest
  const remoteChanged = remoteRevision !== mark.revision
  if (localChanged && remoteChanged) return 'conflict'
  return localChanged ? 'upload' : 'adopt'
}
