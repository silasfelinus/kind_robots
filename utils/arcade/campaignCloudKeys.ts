import { RAINBOW_SAVE_GAME, rainbowSlotKey } from './games/rainbowSaveSlots'

export const GHOST_SAVE_GAME = 'zuzu-ghost-trail'
export const CAMPAIGN_SLOT_COUNT = 3

export function ghostSlotKey(slot: number): string | null {
  if (!Number.isInteger(slot) || slot < 0 || slot >= CAMPAIGN_SLOT_COUNT)
    return null
  return slot === 0 ? GHOST_SAVE_GAME : `${GHOST_SAVE_GAME}-s${slot + 1}`
}

export function rainbowHangarKey(slot: number): string | null {
  if (!Number.isInteger(slot) || slot < 0 || slot >= CAMPAIGN_SLOT_COUNT)
    return null
  return `rainbow-hangar-s${slot + 1}`
}

const rainbowKeys = [0, 1, 2].map((slot) => rainbowSlotKey(slot)!)
const hangarKeys = [0, 1, 2].map((slot) => rainbowHangarKey(slot)!)
const ghostKeys = [0, 1, 2].map((slot) => ghostSlotKey(slot)!)
export const CAMPAIGN_CLOUD_KEYS = [...rainbowKeys, ...hangarKeys, ...ghostKeys]

export function isCampaignCloudKey(key: string): boolean {
  return CAMPAIGN_CLOUD_KEYS.includes(key)
}

export function isRainbowHangarKey(key: string): boolean {
  return hangarKeys.includes(key)
}

export function campaignKeysFor(game: string): string[] {
  return game === RAINBOW_SAVE_GAME
    ? [...rainbowKeys, ...hangarKeys]
    : game === GHOST_SAVE_GAME
      ? [...ghostKeys]
      : []
}

export function ghostSlotSummary(raw: unknown): string {
  if (!raw || typeof raw !== 'object') return 'New trail'
  const save = raw as { act?: unknown; tier?: unknown }
  if (typeof save.act !== 'string') return 'New trail'
  const tier = typeof save.tier === 'number' ? save.tier : 1
  return `${save.act.toUpperCase()} · Tier ${tier}`
}
