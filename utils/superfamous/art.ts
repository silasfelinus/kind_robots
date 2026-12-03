import type { SfScreen } from './frontEnd'

export type SfFrontArtKey =
  | 'splash'
  | 'avatar'
  | 'highlight'
  | 'tutorial'
  | `menu-${Exclude<SfScreen, 'title'>}`

export const SF_FRONT_ART: Record<SfFrontArtKey, string | null> = {
  splash: null,
  avatar: null,
  highlight: null,
  tutorial: null,
  'menu-standard': null,
  'menu-versus': null,
  'menu-legacy': null,
  'menu-deck': null,
  'menu-quests': null,
  'menu-achievements': null,
  'menu-scrapbook': null,
  'menu-settings': null,
}

export const SF_INTERIM_CARD_ART =
  '/comet-city-academy/front/home-brawl-03.webp'

export function sfFrontArt(key: SfFrontArtKey): string | null {
  return SF_FRONT_ART[key]
}

export function sfPendingFrontArt(): SfFrontArtKey[] {
  return (Object.keys(SF_FRONT_ART) as SfFrontArtKey[]).filter(
    (key) => !SF_FRONT_ART[key],
  )
}
