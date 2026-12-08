/** Explicitly owned campaign and Classic progress keys. Also used by
 * future account-save registration; device comfort preferences stay separate.
 * Never clear localStorage or remove keys by a broad prefix. */
export const MEMORY_PROGRESS_KEYS = [
  'memoryDungeonBriarCampV1',
  'memoryDungeonManualCheckpointsV1',
  'memoryDungeonDeckChoiceV1',
  'memoryDungeonCardBackV1',
  'memoryDungeonRealmGalleryUnlocksV1',
  'memoryDungeonRealityV1',
  'memoryDungeonDarkBriarV1',
  'memoryDungeonDarkHouseV1',
  'memoryDungeonEarthChronicleV1',
  'memoryDungeonCrossMapSealsV1',
  'memoryDungeonAchievementsV1',
  'memoryDungeonEarnedEndingsV1',
  'memoryDungeonEarthUnlockArchiveV1',
  'memory-dungeon-morrow-earth-v1',
  'memory-dungeon-scylla-sea-v1',
  'memory-dungeon-sublevel-b-v1',
  'memory-dungeon-drowned-archive-v1',
  'memory-dungeon-breathing-works-v1',
  'memory-dungeon-choking-works-v1',
  'memory-dungeon-hoshimori-e07-v1',
  'memory-dungeon-hoshimori-e08-v1',
  'memory-dungeon-furnace-of-names-v1',
  'memory-dungeon-briar-collision-e09-v1',
  'memory-dungeon-briar-vault-v1',
  'memory-dungeon-earth-collision-e10-v1',
  'memory-dungeon-specimen-stacks-v1',
  'memory-dungeon-finale-collision-e11-v1',
  'memory-dungeon-finale-collision-e12-v1',
  'memory-dungeon-well-of-records-v1',
  'memory-dungeon-brine-tunnel-v1',
  'memoryDungeonHighScore',
  'memoryDungeonFinishedRunsV1',
  'memory-dungeon-duels-v1',
  'memory-dungeon-profile-v1',
] as const

/**
 * What New Game+ carries into the next run (Silas, 2026-12-08 PT: "yes, new
 * game +"): remembered endings and finished runs, collected gallery faces,
 * medals and Earth photographs, deck and card-back choices, manual
 * checkpoints, and the profile with companion levels. Everything else is the
 * run itself and starts over.
 */
export const MEMORY_NEW_GAME_PLUS_KEEPS: readonly MemoryProgressKey[] = [
  'memoryDungeonManualCheckpointsV1',
  'memoryDungeonDeckChoiceV1',
  'memoryDungeonCardBackV1',
  'memoryDungeonRealmGalleryUnlocksV1',
  'memoryDungeonAchievementsV1',
  'memoryDungeonEarnedEndingsV1',
  'memoryDungeonEarthUnlockArchiveV1',
  'memoryDungeonHighScore',
  'memoryDungeonFinishedRunsV1',
  'memory-dungeon-profile-v1',
]

export type MemoryProgressKey = (typeof MEMORY_PROGRESS_KEYS)[number]

/** The keys a New Game+ clears: every progress key it does not keep. */
export const MEMORY_NEW_GAME_PLUS_CLEARS: readonly MemoryProgressKey[] =
  MEMORY_PROGRESS_KEYS.filter(
    (key) => !MEMORY_NEW_GAME_PLUS_KEEPS.includes(key),
  )

export const MEMORY_RESET_PHRASE = 'RESET'

type ResetStorage = Pick<Storage, 'getItem' | 'setItem' | 'removeItem'>
export type MemoryResetResult =
  'reset' | 'not-confirmed' | 'unavailable' | 'rollback-failed'

/** Snapshot first. If deletion fails, restore every captured value.
 * A successful reset requires a fresh page so no live Pinia instance
 * can subsequently resume a deleted checkpoint. */
export function resetMemoryProgress(
  storage: ResetStorage | null,
  confirmation: string,
): MemoryResetResult {
  if (confirmation !== MEMORY_RESET_PHRASE) return 'not-confirmed'
  return removeProgressKeys(storage, MEMORY_PROGRESS_KEYS)
}

/**
 * Clear the run for New Game+, keeping MEMORY_NEW_GAME_PLUS_KEEPS. Same
 * snapshot-and-roll-back guarantee as a full reset; the caller bumps the
 * profile's cycle and reloads the page.
 */
export function clearForNewGamePlus(
  storage: ResetStorage | null,
): MemoryResetResult {
  return removeProgressKeys(storage, MEMORY_NEW_GAME_PLUS_CLEARS)
}

function removeProgressKeys(
  storage: ResetStorage | null,
  keys: readonly string[],
): MemoryResetResult {
  if (!storage) return 'unavailable'
  const previous = new Map<string, string>()
  try {
    for (const key of keys) {
      const raw = storage.getItem(key)
      if (raw !== null) previous.set(key, raw)
    }
  } catch {
    return 'unavailable'
  }
  try {
    for (const key of previous.keys()) storage.removeItem(key)
    if (keys.some((key) => storage.getItem(key) !== null))
      throw new Error('Local progress still exists')
    return 'reset'
  } catch {
    let restored = true
    for (const [key, value] of previous) {
      try {
        if (storage.getItem(key) !== value) storage.setItem(key, value)
        if (storage.getItem(key) !== value) restored = false
      } catch {
        restored = false
      }
    }
    return restored ? 'unavailable' : 'rollback-failed'
  }
}
