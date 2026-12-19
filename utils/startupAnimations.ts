import {
  GAME_EXPERIENCES,
  gameExperienceForPath,
} from './gameExperience/registry'
import { isSafeStartupSource } from './startupManager'

export const STARTUP_ANIMATION_SOURCES: readonly string[] = [
  '/images/startup-animations/launch-04.webp',
]

export const DEFAULT_STARTUP_ANIMATION_SRC = STARTUP_ANIMATION_SOURCES[0]!
export const STARTUP_ANIMATION_META_NAME = 'kind-robots-startup-animation'
export const STARTUP_STILL_SRC = '/images/kindlogo_new.webp'

const KNOWN_STARTUP_SOURCES = new Set<string>([
  ...STARTUP_ANIMATION_SOURCES,
  ...GAME_EXPERIENCES.flatMap((game) => game.loading.animations ?? []),
])

export function startupAnimationSourcesForPath(
  path: string | null | undefined,
): readonly string[] {
  const gameSources = gameExperienceForPath(path)?.loading.animations
  return gameSources?.length ? gameSources : STARTUP_ANIMATION_SOURCES
}

export function startupStillForPath(path: string | null | undefined): string {
  return gameExperienceForPath(path)?.loading.poster || STARTUP_STILL_SRC
}

export function getStartupAnimationSrc(): string {
  if (import.meta.client) {
    const selected = document
      .querySelector<HTMLMetaElement>(
        `meta[name="${STARTUP_ANIMATION_META_NAME}"]`,
      )
      ?.content.trim()

    if (
      selected &&
      (KNOWN_STARTUP_SOURCES.has(selected) || isSafeStartupSource(selected))
    ) {
      return selected
    }
  }

  return DEFAULT_STARTUP_ANIMATION_SRC
}
