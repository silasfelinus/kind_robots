import type { RadioEntrySeed } from '../slimeCity/radio/doc'
import { RADIO_SEEDS } from '../slimeCity/radio/seeds'
import { seeds as family0 } from './seeds/house'
import { seeds as family1 } from './seeds/monstrique'
import { seeds as family2 } from './seeds/zuzu'
import { seeds as family3 } from './seeds/arcade'
import { seeds as family4 } from './seeds/save-the-plumber'
import { seeds as family5 } from './seeds/space-princess'
import { seeds as family6 } from './seeds/space-couch'
import { seeds as family7 } from './seeds/superfamous'
import { seeds as family8 } from './seeds/checkmate-chaos'

export const RADIO_STUDIO_SEEDS_BY_FAMILY: Record<string, RadioEntrySeed[]> = {
  'slime-city': RADIO_SEEDS,
  house: family0,
  monstrique: family1,
  zuzu: family2,
  arcade: family3,
  'save-the-plumber': family4,
  'space-princess': family5,
  'space-couch': family6,
  superfamous: family7,
  'checkmate-chaos': family8,
}

export function missingRadioStudioSeeds(
  existingSlugs: ReadonlySet<string>,
): RadioEntrySeed[] {
  return Object.values(RADIO_STUDIO_SEEDS_BY_FAMILY)
    .flat()
    .filter((seed) => !existingSlugs.has(seed.slug))
}
