import type { SfScreen } from './frontEnd'

export type SfFrontArtKey =
  | 'splash'
  | 'splash-plain'
  | 'avatar'
  | 'highlight'
  | 'tutorial'
  | `menu-${Exclude<SfScreen, 'title'>}`

export const SF_FRONT_ART_IDS: Record<SfFrontArtKey, number> = {
  splash: 285582,
  'splash-plain': 285735,
  avatar: 285583,
  highlight: 285584,
  tutorial: 285585,
  'menu-standard': 285586,
  'menu-versus': 285587,
  'menu-legacy': 285588,
  'menu-deck': 285594,
  'menu-quests': 285595,
  'menu-achievements': 285596,
  'menu-scrapbook': 285597,
  'menu-settings': 285598,
}

export const SF_INTERIM_CARD_ART =
  '/comet-city-academy/front/home-brawl-03.webp'

import { SF_BOARD_ART_IDS, type SfBoardArtKey } from './boardArt'

export type SfArtKey = SfFrontArtKey | SfBoardArtKey
export const SF_ART_IDS: Record<SfArtKey, number> = {
  ...SF_FRONT_ART_IDS,
  ...SF_BOARD_ART_IDS,
}
