import {
  PLUMBER_SLUG,
  validPlumberCloudSave,
} from '../../utils/arcade/games/savePlumberSave'
import { validSpectrumCloudSave } from '../../utils/arcade/superkateSpectrum/progress'
import { rainbowSlotKey } from '../../utils/arcade/games/rainbowSaveSlots'
import { MAX_SAVE_BYTES, serializedSaveBytes } from '../../utils/arcade/saves'

import {
  GHOST_SAVE_GAME,
  isCampaignCloudKey,
} from '../../utils/arcade/campaignCloudKeys'
export { GHOST_SAVE_GAME, isCampaignCloudKey }

const rainbowKeys = new Set([0, 1, 2].map(rainbowSlotKey))
const ghostKeys = new Set([
  GHOST_SAVE_GAME,
  GHOST_SAVE_GAME + '-s2',
  GHOST_SAVE_GAME + '-s3',
])

export function isArcadeCloudKey(game: string): boolean {
  return (
    game === PLUMBER_SLUG ||
    game === 'superkate-spectrum' ||
    rainbowKeys.has(game) ||
    ghostKeys.has(game)
  )
}

/** Only canonical, bounded cabinet payloads can become account saves. */
export async function parseArcadeCloudSave(
  game: string,
  raw: unknown,
): Promise<unknown | null> {
  const bytes = serializedSaveBytes(raw)
  if (bytes === null || bytes > MAX_SAVE_BYTES) return null
  if (game === PLUMBER_SLUG) return validPlumberCloudSave(raw) ? raw : null
  if (game === 'superkate-spectrum')
    return validSpectrumCloudSave(raw) ? raw : null
  if (rainbowKeys.has(game)) {
    const { readRainbowSave } =
      await import('../../utils/arcade/games/rainbowLoadouts')
    const { isRainbowCheckpoint } =
      await import('../../utils/arcade/games/rainbowPrincessPreview')
    return readRainbowSave(raw, isRainbowCheckpoint)
  }
  if (ghostKeys.has(game)) {
    const { readSave } = await import('../../utils/arcade/games/zuzuGhostTrail')
    return readSave(raw)
  }
  return null
}
