import { ALIEN_MIDWIFE_EXPERIENCE } from './games/alienMidwife'
import { AQUARIUM_EXPERIENCE } from './games/aquarium'
import { ARCADE_EXPERIENCE } from './games/arcade'
import { BESPOKE_ABODE_EXPERIENCE } from './games/bespokeAbode'
import { BHOP_RING_EXPERIENCE } from './games/bhopRing'
import { ALCHEMY_LAB_EXPERIENCE } from './games/alchemyLab'
import { BOG_WITCH_EXPERIENCE } from './games/bogWitch'
import { BREAK_A_LEG_EXPERIENCE } from './games/breakALeg'
import { CHECKMATE_CHAOS_EXPERIENCE } from './games/checkmateChaos'
import { CHESSWEEPER_EXPERIENCE } from './games/chessweeper'
import { COMET_CITY_ACADEMY_EXPERIENCE } from './games/cometCityAcademy'
import { CRYSTAL_STREET_EXPERIENCE } from './games/crystalStreet'
import { DEEPHEART_EXPERIENCE } from './games/deepheart'
import { ECOTONE_EXPERIENCE } from './games/ecotone'
import { EMPEROR_OF_DUST_EXPERIENCE } from './games/emperorOfDust'
import { GAME_OF_CAPTAINS_EXPERIENCE } from './games/gameOfCaptains'
import { HOPEFUL_HUES_EXPERIENCE } from './games/hopefulHues'
import { KIND_BAND_EXPERIENCE } from './games/kindBand'
import { MEMORY_DUNGEON_EXPERIENCE } from './games/memoryDungeon'
import { MONSTRIQUE_EXPERIENCE } from './games/monstrique'
import { RAINBOW_BULLET_HELL_SPACE_PRINCESS_EXPERIENCE } from './games/rainbowBulletHellSpacePrincess'
import { RULER_HOOKED_EXPERIENCE } from './games/rulerHooked'
import { SAVE_THE_PLUMBER_EXPERIENCE } from './games/saveThePlumber'
import { SHIFTING_DESKS_EXPERIENCE } from './games/shiftingDesks'
import { SLIDING_TILE_GALLERY_EXPERIENCE } from './games/slidingTileGallery'
import { SLIME_CITY_EXPERIENCE } from './games/slimeCity'
import { SUPERFAMOUS_EXPERIENCE } from './games/superfamous'
import { WIZBATTLE_EXPERIENCE } from './games/wizbattle'
import { ZUZU_GAMEBOOK_EXPERIENCE } from './games/zuzuGamebook'
import { ZUZU_GHOST_TRAIL_EXPERIENCE } from './games/zuzuGhostTrail'
import { ZUZU_PINBALL_EXPERIENCE } from './games/zuzuPinball'
import { ZUZU_SHIFTING_LANDS_EXPERIENCE } from './games/zuzuShiftingLands'
import { ZUZU_SHOWDOWN_EXPERIENCE } from './games/zuzuShowdown'
import type { GameExperience } from './types'

export const SKIP_GAME_STARTUP_COOKIE = 'kr-skip-startup-games-v1'

export const GAME_EXPERIENCES: readonly GameExperience[] = [
  SLIME_CITY_EXPERIENCE,
  KIND_BAND_EXPERIENCE,
  ALIEN_MIDWIFE_EXPERIENCE,
  WIZBATTLE_EXPERIENCE,
  MEMORY_DUNGEON_EXPERIENCE,
  ALCHEMY_LAB_EXPERIENCE,
  BOG_WITCH_EXPERIENCE,
  BREAK_A_LEG_EXPERIENCE,
  CHECKMATE_CHAOS_EXPERIENCE,
  CHESSWEEPER_EXPERIENCE,
  ZUZU_SHOWDOWN_EXPERIENCE,
  ZUZU_GHOST_TRAIL_EXPERIENCE,
  ZUZU_GAMEBOOK_EXPERIENCE,
  ZUZU_SHIFTING_LANDS_EXPERIENCE,
  ZUZU_PINBALL_EXPERIENCE,
  EMPEROR_OF_DUST_EXPERIENCE,
  COMET_CITY_ACADEMY_EXPERIENCE,
  SUPERFAMOUS_EXPERIENCE,
  GAME_OF_CAPTAINS_EXPERIENCE,
  DEEPHEART_EXPERIENCE,
  RULER_HOOKED_EXPERIENCE,
  ECOTONE_EXPERIENCE,
  RAINBOW_BULLET_HELL_SPACE_PRINCESS_EXPERIENCE,
  SAVE_THE_PLUMBER_EXPERIENCE,
  CRYSTAL_STREET_EXPERIENCE,
  MONSTRIQUE_EXPERIENCE,
  AQUARIUM_EXPERIENCE,
  HOPEFUL_HUES_EXPERIENCE,
  BESPOKE_ABODE_EXPERIENCE,
  BHOP_RING_EXPERIENCE,
  SHIFTING_DESKS_EXPERIENCE,
  SLIDING_TILE_GALLERY_EXPERIENCE,
  ARCADE_EXPERIENCE,
]

const experienceByKey = new Map(
  GAME_EXPERIENCES.map((experience) => [experience.key, experience]),
)

function normalizePath(path: string): string {
  const bare = (path.split(/[?#]/)[0] ?? '').replace(/\/+$/, '')
  return bare || '/'
}

function routeMatches(route: string, path: string): boolean {
  const base = normalizePath(route)
  return path === base || path.startsWith(`${base}/`)
}

export function gameExperienceForPath(
  path: string | null | undefined,
): GameExperience | null {
  if (!path) return null
  const normalized = normalizePath(path)
  return (
    GAME_EXPERIENCES.find((experience) =>
      experience.routes.some((route) => routeMatches(route, normalized)),
    ) ?? null
  )
}

export function gameExperienceByKey(
  key: string | null | undefined,
): GameExperience | null {
  return key ? (experienceByKey.get(key) ?? null) : null
}

export function isGameRoute(path: string | null | undefined): boolean {
  return gameExperienceForPath(path) !== null
}

export function parseSkippedGameKeys(value: unknown): string[] {
  let parsed = value
  if (typeof value === 'string') {
    try {
      parsed = JSON.parse(value)
    } catch {
      parsed = value.split(',')
    }
  }
  if (!Array.isArray(parsed)) return []
  return [
    ...new Set(
      parsed
        .filter((key): key is string => typeof key === 'string')
        .map((key) => key.trim())
        .filter((key) => experienceByKey.has(key)),
    ),
  ]
}
