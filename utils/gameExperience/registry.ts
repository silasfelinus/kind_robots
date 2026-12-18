import { MEMORY_DUNGEON_EXPERIENCE } from './games/memoryDungeon'
import { SLIME_CITY_EXPERIENCE } from './games/slimeCity'
import type { GameExperience } from './types'

export const SKIP_GAME_STARTUP_COOKIE = 'kr-skip-startup-games-v1'

export const GAME_EXPERIENCES: readonly GameExperience[] = [
  SLIME_CITY_EXPERIENCE,
  MEMORY_DUNGEON_EXPERIENCE,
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
