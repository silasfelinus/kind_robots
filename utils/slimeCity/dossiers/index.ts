import { BLOODFAIRY_DOSSIERS } from './bloodfairies'
import { CATGIRL_DOSSIERS } from './catgirls'
import { EXCHANGE_DOSSIERS } from './exchange'
import { IRONJAW_DOSSIERS } from './ironjaw'
import { MERCENARY_A_DOSSIERS } from './mercenaryA'
import { MERCENARY_B_DOSSIERS } from './mercenaryB'
import { RIOT_DOSSIERS } from './riot'
import { STORY_DOSSIERS } from './story'
import type { SlimeCityDossier } from './types'
import { UNDERTOW_DOSSIERS } from './undertow'

export type { SlimeCityDossier } from './types'

export const SLIME_CITY_CARD_DOSSIERS: readonly SlimeCityDossier[] = [
  ...CATGIRL_DOSSIERS,
  ...BLOODFAIRY_DOSSIERS,
  ...IRONJAW_DOSSIERS,
  ...RIOT_DOSSIERS,
  ...UNDERTOW_DOSSIERS,
  ...EXCHANGE_DOSSIERS,
  ...MERCENARY_A_DOSSIERS,
  ...MERCENARY_B_DOSSIERS,
]

export const SLIME_CITY_STORY_DOSSIERS: readonly SlimeCityDossier[] =
  STORY_DOSSIERS

export const SLIME_CITY_DOSSIERS: readonly SlimeCityDossier[] = [
  ...SLIME_CITY_CARD_DOSSIERS,
  ...SLIME_CITY_STORY_DOSSIERS,
]

const BY_ID = new Map(SLIME_CITY_DOSSIERS.map((d) => [d.id, d]))

export function slimeCityDossier(id: string): SlimeCityDossier | undefined {
  return BY_ID.get(id)
}
