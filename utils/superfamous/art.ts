import type { SfScreen } from './frontEnd'
import type { SignaturePowerId } from '../cometAcademy/specialPowers'
import type { SfFormId, SfSide } from './starter'

import { SF_BOARD_ART_IDS, type SfBoardArtKey } from './boardArt'
import {
  SF_CARD_ART_IDS,
  SF_TOKEN_ART_IDS,
  type SfCardArtKey,
  type SfTokenArtKey,
} from './cardArt'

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
// Private completed Backdraft pilot and INTERMEDIATE-FORMS-ROUND-1 receipts.
// Second forms share art across alignments; only the pilot has new final forms.
export const SF_FORM_ART_IDS = {
  'form-accident-fire-1': 285731,
  'form-accident-fire-2': 285732,
  'form-accident-fire-3-hero': 285733,
  'form-accident-fire-3-villain': 285734,
  'form-accident-air-2': 288307,
  'form-accident-earth-2': 288308,
  'form-accident-water-2': 288309,
  'form-accident-discipline-2': 288310,
  'form-accident-genius-2': 288311,
  'form-accident-birthright-2': 288312,
  'form-accident-social-2': 288313,
  'form-mutant-fire-2': 288314,
  'form-mutant-air-2': 288315,
  'form-mutant-earth-2': 288316,
  'form-mutant-water-2': 288317,
  'form-mutant-discipline-2': 288318,
  'form-mutant-genius-2': 288349,
  'form-mutant-birthright-2': 288319,
  'form-mutant-social-2': 288320,
  'form-tech-fire-2': 288321,
  'form-tech-air-2': 288322,
  'form-tech-earth-2': 288323,
  'form-tech-water-2': 288324,
  'form-tech-discipline-2': 288325,
  'form-tech-genius-2': 288326,
  'form-tech-birthright-2': 288327,
  'form-tech-social-2': 288328,
  'form-magic-fire-2': 288350,
  'form-magic-air-2': 288329,
  'form-magic-earth-2': 288351,
  'form-magic-water-2': 288330,
  'form-magic-discipline-2': 288331,
  'form-magic-genius-2': 288332,
  'form-magic-birthright-2': 288333,
  'form-magic-social-2': 288334,
  'form-alien-fire-2': 288335,
  'form-alien-air-2': 288336,
  'form-alien-earth-2': 288337,
  'form-alien-water-2': 288338,
  'form-alien-discipline-2': 288352,
  'form-alien-genius-2': 288339,
  'form-alien-birthright-2': 288340,
  'form-alien-social-2': 288353,
  'form-psychic-fire-2': 288341,
  'form-psychic-air-2': 288342,
  'form-psychic-earth-2': 288343,
  'form-psychic-water-2': 288344,
  'form-psychic-discipline-2': 288345,
  'form-psychic-genius-2': 288346,
  'form-psychic-birthright-2': 288347,
  'form-psychic-social-2': 288348,
} as const

export type SfFormArtKey = keyof typeof SF_FORM_ART_IDS

export function sfPilotFormArtKey(
  identity: SignaturePowerId,
  form: SfFormId,
  side: SfSide,
): SfFormArtKey | null {
  if (form === 2) {
    const key = `form-${identity}-2` as SfFormArtKey
    return Object.hasOwn(SF_FORM_ART_IDS, key) ? key : null
  }
  if (identity !== 'accident-fire') return null
  return form === 3
    ? `form-accident-fire-3-${side}`
    : 'form-accident-fire-1'
}

export type SfArtKey =
  | SfFrontArtKey
  | SfBoardArtKey
  | SfEventArtKey
  | SfFormArtKey
  | SfCardArtKey
  | SfTokenArtKey
export const SF_ART_IDS: Record<SfArtKey, number> = {
  ...SF_FRONT_ART_IDS,
  ...SF_BOARD_ART_IDS,
  ...SF_EVENT_ART_IDS,
  ...SF_FORM_ART_IDS,
  ...SF_CARD_ART_IDS,
  ...SF_TOKEN_ART_IDS,
}
