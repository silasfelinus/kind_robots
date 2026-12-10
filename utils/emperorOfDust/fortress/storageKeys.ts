// Every browser-storage key that holds Emperor of Dust progress or settings.
// The shared save (utils/gameSaves/registry.ts) carries exactly these keys,
// so a key added here travels to the player's account with the rest.

export const AUTO_KEY = 'kr-emperor-of-dust-fortress-auto-v3'
export const CODEX_KEY = 'kr-emperor-of-dust-codex-v1'
export const RELIC_KEY = 'kr-emperor-of-dust-relic-vault-v1'
export const INTRO_KEY = 'kr-emperor-of-dust-intro-seen-v1'
export const LEGACY_KEY = 'kr-emperor-of-dust-legacy-v1'
export const SCRAPBOOK_KEY = 'kr-emperor-of-dust-scrapbook-v1'
export const SPEED_KEY = 'kr-emperor-of-dust-text-speed'
export const PREFERENCES_KEY = 'kr-emperor-of-dust-reading-v1'
/** The Chronicle's save slots (saves.ts SLOT_COUNT), one key per slot. */
export const SAVE_SLOT_COUNT = 3
export const slotKey = (slot: number) =>
  `kr-emperor-of-dust-fortress-slot-${slot}-v3`

export const EMPEROR_STORAGE_KEYS: readonly string[] = [
  AUTO_KEY,
  ...Array.from({ length: SAVE_SLOT_COUNT }, (_, slot) => slotKey(slot)),
  CODEX_KEY,
  RELIC_KEY,
  LEGACY_KEY,
  SCRAPBOOK_KEY,
  INTRO_KEY,
  SPEED_KEY,
  PREFERENCES_KEY,
]
