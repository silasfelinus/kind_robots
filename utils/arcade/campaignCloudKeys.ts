import { RAINBOW_SAVE_GAME, rainbowSlotKey } from './games/rainbowSaveSlots'

export const GHOST_SAVE_GAME = 'zuzu-ghost-trail'
export const CAMPAIGN_CLOUD_KEYS = [
  ...[0, 1, 2].map((slot) => rainbowSlotKey(slot)!),
  GHOST_SAVE_GAME,
  GHOST_SAVE_GAME + '-s2',
  GHOST_SAVE_GAME + '-s3',
]

export function isCampaignCloudKey(key: string): boolean {
  return CAMPAIGN_CLOUD_KEYS.includes(key)
}

export function campaignKeysFor(game: string): string[] {
  return game === RAINBOW_SAVE_GAME
    ? CAMPAIGN_CLOUD_KEYS.slice(0, 3)
    : game === GHOST_SAVE_GAME
      ? CAMPAIGN_CLOUD_KEYS.slice(3)
      : []
}
