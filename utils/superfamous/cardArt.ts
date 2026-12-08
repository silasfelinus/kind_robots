import type { SignaturePowerId } from '../cometAcademy/specialPowers'
import type { SfActivityId } from './locations'

export type SfCardFamily =
  | 'npc'
  | 'gear'
  | 'unknown'
  | 'patrol'
  | 'threat'
  | 'last-call'
  | 'power'
  | 'scheme'

export type SfCardArtKey = `card-${SfCardFamily}-${'front' | 'back'}`
export type SfTokenArtKey = `token-${SignaturePowerId}`

export const SF_CARD_ART_IDS: Record<SfCardArtKey, number> = {
  'card-npc-front': 285927,
  'card-npc-back': 285928,
  'card-gear-front': 285929,
  'card-gear-back': 285930,
  'card-unknown-front': 285931,
  'card-unknown-back': 285932,
  'card-patrol-front': 285933,
  'card-patrol-back': 285934,
  'card-threat-front': 285935,
  'card-threat-back': 285936,
  'card-last-call-front': 285937,
  'card-last-call-back': 286162,
  'card-power-front': 286163,
  'card-power-back': 286164,
  'card-scheme-front': 286165,
  'card-scheme-back': 286166,
}

export const SF_TOKEN_ART_IDS: Record<SfTokenArtKey, number> = {
  'token-accident-fire': 286167,
  'token-accident-air': 286168,
  'token-accident-earth': 286169,
  'token-accident-water': 286170,
  'token-accident-discipline': 286171,
  'token-accident-genius': 286172,
  'token-accident-birthright': 286173,
  'token-accident-social': 286174,
  'token-mutant-fire': 286175,
  'token-mutant-air': 286176,
  'token-mutant-earth': 286177,
  'token-mutant-water': 286178,
  'token-mutant-discipline': 286179,
  'token-mutant-genius': 286180,
  'token-mutant-birthright': 286181,
  'token-mutant-social': 286182,
  'token-tech-fire': 286183,
  'token-tech-air': 286184,
  'token-tech-earth': 286185,
  'token-tech-water': 286186,
  'token-tech-discipline': 286187,
  'token-tech-genius': 286188,
  'token-tech-birthright': 286189,
  'token-tech-social': 286190,
  'token-magic-fire': 286191,
  'token-magic-air': 286192,
  'token-magic-earth': 286193,
  'token-magic-water': 286194,
  'token-magic-discipline': 286195,
  'token-magic-genius': 286196,
  'token-magic-birthright': 286197,
  'token-magic-social': 286198,
  'token-alien-fire': 286199,
  'token-alien-air': 286200,
  'token-alien-earth': 286201,
  'token-alien-water': 286202,
  'token-alien-discipline': 286203,
  'token-alien-genius': 286204,
  'token-alien-birthright': 286205,
  'token-alien-social': 286206,
  'token-psychic-fire': 286207,
  'token-psychic-air': 286208,
  'token-psychic-earth': 286209,
  'token-psychic-water': 286210,
  'token-psychic-discipline': 286211,
  'token-psychic-genius': 286212,
  'token-psychic-birthright': 286213,
  'token-psychic-social': 286214,
}

const DECK_BY_LANE: Record<SfActivityId, SfCardFamily> = {
  networking: 'npc',
  villain: 'scheme',
  patrol: 'patrol',
  training: 'power',
  research: 'gear',
  unknown: 'unknown',
  'last-call': 'last-call',
}

export function sfLaneCardBack(
  lane: SfActivityId,
  occupied: boolean,
): SfCardArtKey {
  return `card-${occupied ? 'threat' : DECK_BY_LANE[lane]}-back`
}

export function sfTokenArtKey(identity: SignaturePowerId): SfTokenArtKey {
  return `token-${identity}`
}
