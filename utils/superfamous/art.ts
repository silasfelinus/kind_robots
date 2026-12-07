import type { SfScreen } from './frontEnd'

import { SF_BOARD_ART_IDS, type SfBoardArtKey } from './boardArt'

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

export const SF_EVENT_ART_IDS = {
  'event-recruit-sidekick': 285717,
  'event-recruit-love': 285718,
  'event-recruit-nemesis': 285580,
  'event-train-strength': 285719,
  'event-train-psychic': 285720,
  'event-train-magic': 285721,
  'event-train-intellect': 285722,
  'event-train-agility': 285723,
  'event-train-rizz': 285581,
  'event-media-press': 285724,
  'event-media-sofa': 285725,
  'event-market-gadgets': 285726,
  'event-market-sponsor': 285727,
  'event-day-job': 285728,
  'event-scheme': 285729,
  'event-finale': 285730,
} as const

export type SfEventArtKey = keyof typeof SF_EVENT_ART_IDS
export type SfArtKey = SfFrontArtKey | SfBoardArtKey | SfEventArtKey
export const SF_ART_IDS: Record<SfArtKey, number> = {
  ...SF_FRONT_ART_IDS,
  ...SF_BOARD_ART_IDS,
  ...SF_EVENT_ART_IDS,
}
