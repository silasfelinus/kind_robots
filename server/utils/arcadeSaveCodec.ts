import {
  PLUMBER_SLUG,
  validPlumberCloudSave,
} from '../../utils/arcade/games/savePlumberSave'
import { validSpectrumCloudSave } from '../../utils/arcade/superkateSpectrum/progress'
import { rainbowSlotKey } from '../../utils/arcade/games/rainbowSaveSlots'
import {
  MAX_SAVE_BYTES,
  saveByteLimit,
  serializedSaveBytes,
} from '../../utils/arcade/saves'

import {
  GHOST_SAVE_GAME,
  SHOWDOWN_PREFS_KEY,
  RAINBOW_LOOK_KEY,
  isCampaignCloudKey,
  isCabinetProgressKey,
  type CabinetProgressKey,
  isRainbowHangarKey,
  masteryGameForKey,
  cabinetPreferenceField,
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
    isCampaignCloudKey(game)
  )
}

/** Keep dispatch exhaustive: a listed cabinet cannot silently omit its native validator. */
const cabinetReaders: Record<
  CabinetProgressKey,
  (raw: unknown) => Promise<unknown>
> = {
  'butterfly-blaster': async (raw) =>
    (await import('../../utils/arcade/games/butterflyBlaster')).readBlasterSave(
      raw,
    ),
  'battery-maze': async (raw) =>
    (await import('../../utils/arcade/games/batteryMaze')).readBatterySave(raw),
  'rescue-rally': async (raw) =>
    (await import('../../utils/arcade/games/rescueRally')).readSave(raw),
  'sink-suds': async (raw) =>
    (await import('../../utils/arcade/games/sinkSuds')).readSudsSave(raw),
  'pipe-pals': async (raw) =>
    (await import('../../utils/arcade/games/pipePals')).readPipeSave(raw),
  'butterfly-joust': async (raw) =>
    (await import('../../utils/arcade/butterflyJoust/campaign')).readJoustSave(
      raw,
    ),
  'gloom-invaders': async (raw) =>
    (
      await import('../../utils/arcade/gloomInvaders/calendarSave')
    ).readGloomCalendarSave(raw),
  'hedgehog-crossing': async (raw) =>
    (await import('../../utils/arcade/hedgehogCrossing/journey')).readHedgeSave(
      raw,
    ),
  'ribbon-riders': async (raw) =>
    (await import('../../utils/arcade/ribbonRiders/festival')).readFestivalSave(
      raw,
    ),
  'burrow-buddy': async (raw) =>
    (await import('../../utils/arcade/burrowBuddy/progression')).readBurrowSave(
      raw,
    ),
  'repair-rampage': async (raw) =>
    (await import('../../utils/arcade/repairRampage/tour')).readRepairSave(raw),
  'kindness-gauntlet': async (raw) =>
    (
      await import('../../utils/arcade/games/kindnessGauntlet')
    ).readGauntletSave(raw),
  'prize-show-panic': async (raw) =>
    (await import('../../utils/arcade/games/prizeShowPanic')).readSave(raw),
  'station-sweep': async (raw) =>
    (await import('../../utils/arcade/stationSweep/save')).readStationSave(raw),
  'rain-catcher': async (raw) =>
    (await import('../../utils/arcade/games/rainCatcher')).readRainCloudSave(
      raw,
    ),
  'brick-bloom': async (raw) =>
    (await import('../../utils/arcade/brickBloom/bench')).readBloomSave(raw),
  'seed-lander': async (raw) => {
    const { readLanderSave } =
      await import('../../utils/arcade/seedLander/campaign')
    const { VAULT_INDEX, MISSIONS_PER_ISLAND } =
      await import('../../utils/arcade/seedLander/islands')
    return readLanderSave(raw, VAULT_INDEX + 1, MISSIONS_PER_ISLAND)
  },
  'pixel-hop': async (raw) =>
    (await import('../../utils/arcade/games/pixelHopPlanets')).readHopSave(raw),
  'glitch-garden': async (raw) =>
    (await import('../../utils/arcade/games/glitchGardenSave')).readGardenSave(
      raw,
    ),
  'quilt-quest': async (raw) =>
    (
      await import('../../utils/arcade/games/quiltQuestCampaign')
    ).readQuiltCampaignSave(raw),
  'cocoa-counter': async (raw) =>
    (await import('../../utils/arcade/cocoaCounter/rules')).readCocoaSave(raw),
  'seed-burst': async (raw) =>
    (await import('../../utils/arcade/seedBurst/save')).readSeedSave(raw),
  'lantern-swarm': async (raw) =>
    (await import('../../utils/arcade/lanternSwarm/festival')).readLanternSave(
      raw,
    ),
  'rover-ramble': async (raw) =>
    (await import('../../utils/arcade/roverRamble/train')).readRallySave(raw),
  'cable-crawler': async (raw) =>
    (await import('../../utils/arcade/cableCrawler/save')).readCableSave(raw),
  'petal-post': async (raw) =>
    (await import('../../utils/arcade/games/petalPostDepot')).readPetalSave(
      raw,
    ),
  'bumper-bubbles': async (raw) =>
    (await import('../../utils/arcade/games/bumperBubbles')).readBumperSave(
      raw,
    ),
}

/** Only canonical, bounded cabinet payloads can become account saves. */
export async function parseArcadeCloudSave(
  game: string,
  raw: unknown,
): Promise<unknown | null> {
  const bytes = serializedSaveBytes(raw)
  if (bytes === null || bytes > saveByteLimit(game)) return null
  if (game === PLUMBER_SLUG) return validPlumberCloudSave(raw) ? raw : null
  if (game === 'superkate-spectrum')
    return validSpectrumCloudSave(raw) ? raw : null
  const { CHESSWEEPER_KEYS, readChessweeperCloudSave } =
    await import('../../utils/chessweeper/accountSave')
  if (CHESSWEEPER_KEYS.includes(game))
    return readChessweeperCloudSave(game, raw)
  if (game === RAINBOW_LOOK_KEY) {
    if (!raw || typeof raw !== 'object') return null
    const record = raw as Record<string, unknown>
    return record.v === 1 &&
      (record.value === 'classic' || record.value === 'fever')
      ? { v: 1, value: record.value }
      : null
  }
  if (game === SHOWDOWN_PREFS_KEY) {
    const { readShowdownAccountPrefs } =
      await import('../../utils/zuzuShowdown/accountPrefs')
    return readShowdownAccountPrefs(raw)
  }
  const preference = cabinetPreferenceField(game)
  if (preference) {
    const { readCabinetPreference } =
      await import('../../utils/arcade/cabinetPreferences')
    return readCabinetPreference(preference, raw)
  }
  if (masteryGameForKey(game)) {
    const { readMasteryCloud } = await import('../../utils/arcade/mastery')
    return readMasteryCloud(raw)
  }
  if (isRainbowHangarKey(game)) {
    if (!raw || typeof raw !== 'object' || (raw as { v?: unknown }).v !== 1)
      return null
    const { readRainbowHangar } =
      await import('../../utils/arcade/games/rainbowHangar')
    return readRainbowHangar(raw)
  }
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
  if (isCabinetProgressKey(game)) {
    try {
      const value = await cabinetReaders[game](raw)
      const canonicalBytes = serializedSaveBytes(value)
      return canonicalBytes !== null && canonicalBytes <= MAX_SAVE_BYTES
        ? value
        : null
    } catch {
      return null
    }
  }
  return null
}
