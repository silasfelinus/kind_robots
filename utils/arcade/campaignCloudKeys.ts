import { RAINBOW_SAVE_GAME, rainbowSlotKey } from './games/rainbowSaveSlots'
import {
  bellRoadCompletion,
  readGhostRoadProgress,
} from './ghostTrail/bellRoad'
import { ACTS } from './ghostTrail/campaign'
import { CHESSWEEPER_KEYS } from '../chessweeper/accountSave'

export const GHOST_SAVE_GAME = 'zuzu-ghost-trail'
export const SHOWDOWN_PREFS_KEY = 'showdown-prefs'
export const RAINBOW_LOOK_KEY = 'rainbow-look'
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
/** The finite cabinet catalog's existing single-record progress formats. */
export const CABINET_PROGRESS_KEYS = [
  'butterfly-blaster',
  'battery-maze',
  'rescue-rally',
  'sink-suds',
  'pipe-pals',
  'butterfly-joust',
  'gloom-invaders',
  'hedgehog-crossing',
  'ribbon-riders',
  'burrow-buddy',
  'repair-rampage',
  'kindness-gauntlet',
  'prize-show-panic',
  'station-sweep',
  'rain-catcher',
  'brick-bloom',
  'seed-lander',
  'pixel-hop',
  'glitch-garden',
  'quilt-quest',
  'cocoa-counter',
  'seed-burst',
  'lantern-swarm',
  'rover-ramble',
  'cable-crawler',
  'petal-post',
  'bumper-bubbles',
] as const
export type CabinetProgressKey = (typeof CABINET_PROGRESS_KEYS)[number]

export function isCabinetProgressKey(key: string): key is CabinetProgressKey {
  return (CABINET_PROGRESS_KEYS as readonly string[]).includes(key)
}

/** Permanent mastery for the fixed catalog, including cabinets without campaign saves. */
export const MASTERY_GAMES = [
  ...CABINET_PROGRESS_KEYS,
  'kind-pinball',
  'zuzu-pinball',
  'crate-stack-shuffle',
  'lamp-lighter-run',
  'dune-digger-dash',
  'superkate-spectrum',
  'save-the-plumber',
  RAINBOW_SAVE_GAME,
  GHOST_SAVE_GAME,
  'chessweeper-triple',
  'zuzu-showdown',
] as const

export function masteryCloudKey(game: string): string | null {
  return (MASTERY_GAMES as readonly string[]).includes(game)
    ? 'm-' + game
    : null
}
const masteryKeys = MASTERY_GAMES.map((game) => masteryCloudKey(game)!)
export function masteryGameForKey(key: string): string | null {
  return masteryKeys.includes(key) ? key.slice(2) : null
}

export const CABINET_PREFERENCE_FIELDS = [
  'difficulty',
  'style',
  'opening',
] as const
export type CabinetPreferenceField = (typeof CABINET_PREFERENCE_FIELDS)[number]
const preferencePrefixes: Record<CabinetPreferenceField, string> = {
  difficulty: 'pd-',
  style: 'ps-',
  opening: 'po-',
}
export function cabinetPreferenceKey(
  game: string,
  field: CabinetPreferenceField,
): string | null {
  return (MASTERY_GAMES as readonly string[]).includes(game)
    ? preferencePrefixes[field] + game
    : null
}
export function cabinetPreferenceField(
  key: string,
): CabinetPreferenceField | null {
  return (
    CABINET_PREFERENCE_FIELDS.find(
      (field) =>
        key.startsWith(preferencePrefixes[field]) &&
        cabinetPreferenceKey(key.slice(3), field) === key,
    ) ?? null
  )
}
const preferenceKeys = MASTERY_GAMES.flatMap((game) =>
  CABINET_PREFERENCE_FIELDS.map((field) => cabinetPreferenceKey(game, field)!),
)

export const CAMPAIGN_CLOUD_KEYS = [
  ...rainbowKeys,
  ...hangarKeys,
  ...ghostKeys,
  ...CABINET_PROGRESS_KEYS,
  ...masteryKeys,
  ...preferenceKeys,
  SHOWDOWN_PREFS_KEY,
  RAINBOW_LOOK_KEY,
  ...CHESSWEEPER_KEYS,
]

export function isCampaignCloudKey(key: string): boolean {
  return CAMPAIGN_CLOUD_KEYS.includes(key)
}

export function isRainbowFlightProgressKey(key: string): boolean {
  return rainbowKeys.includes(key) || hangarKeys.includes(key)
}

export function isRainbowHangarKey(key: string): boolean {
  return hangarKeys.includes(key)
}

export function campaignKeysFor(game: string): string[] {
  return game === RAINBOW_SAVE_GAME
    ? [...rainbowKeys, ...hangarKeys, RAINBOW_LOOK_KEY]
    : game === GHOST_SAVE_GAME
      ? [...ghostKeys]
      : game === 'zuzu-showdown'
        ? [SHOWDOWN_PREFS_KEY]
        : game === 'chessweeper-triple'
          ? [...CHESSWEEPER_KEYS]
          : isCabinetProgressKey(game)
            ? [game]
            : []
}

export function ghostSlotSummary(raw: unknown): string {
  if (!raw || typeof raw !== 'object') return 'New trail'
  const save = raw as {
    act?: unknown
    tier?: unknown
    road?: unknown
    relics?: unknown
  }
  if (typeof save.act !== 'string' || !ACTS.some((a) => a.id === save.act))
    return 'New trail'
  const tier = typeof save.tier === 'number' ? save.tier : 1
  const completion = bellRoadCompletion(
    readGhostRoadProgress(save.act, save.road),
    Array.isArray(save.relics) ? save.relics : [],
  )
  return `${save.act.toUpperCase()} · T${tier} · ${completion.percent}%`
}
