// /utils/gameCastBackfill/waves.ts
//
// Every cast wave, in migration order. Kept apart from index.ts so the
// builder never imports the games it builds from.
import type { CastWave } from './index'
import { COMET_CITY_CAST_WAVE } from './cometCity'
import { CRYSTAL_STREET_CAST_WAVE } from './crystalStreet'
import { DEEPHEART_CAST_WAVE } from './deepheart'
import { ECOTONE_LOCALS_CAST_WAVE } from './ecotoneLocals'
import { MONSTRIQUE_CAST_WAVE, MONSTRIQUE_ROXIE_CAST_WAVE } from './monstrique'
import { RAINBOW_CAST_WAVE } from './rainbow'
import { RULER_HOOKED_CAST_WAVE } from './rulerHooked'
import { SAVE_PLUMBER_CAST_WAVE } from './savePlumber'
import { ECOTONE_CAST_WAVE } from './ecotone'
import { EMPEROR_OF_DUST_CAST_WAVE } from './emperorOfDust'
import { SLIME_CITY_CAST_WAVE } from './slimeCity'
import { SPACE_COUCH_CAST_WAVE } from './spaceCouch'

export const CAST_WAVES: readonly CastWave[] = [
  SPACE_COUCH_CAST_WAVE,
  EMPEROR_OF_DUST_CAST_WAVE,
  COMET_CITY_CAST_WAVE,
  ECOTONE_CAST_WAVE,
  SLIME_CITY_CAST_WAVE,
  RAINBOW_CAST_WAVE,
  SAVE_PLUMBER_CAST_WAVE,
  CRYSTAL_STREET_CAST_WAVE,
  MONSTRIQUE_CAST_WAVE,
  DEEPHEART_CAST_WAVE,
  RULER_HOOKED_CAST_WAVE,
  ECOTONE_LOCALS_CAST_WAVE,
  MONSTRIQUE_ROXIE_CAST_WAVE,
]

/** Migration folder that carries each wave's SQL. */
export const CAST_WAVE_MIGRATIONS: Readonly<Record<string, string>> = {
  'space-couch': '20261213130000_game_cast_backfill_space_couch',
  'emperor-of-dust': '20261213130100_game_cast_backfill_emperor_of_dust',
  'comet-city': '20261213210000_game_cast_backfill_comet_city',
  ecotone: '20261213210100_game_cast_backfill_ecotone',
  'slime-city': '20261213210200_game_cast_backfill_slime_city',
  'space-princess': '20261214010000_game_cast_backfill_space_princess',
  'save-the-plumber': '20261214010100_game_cast_backfill_save_the_plumber',
  'crystal-street': '20261214010200_game_cast_backfill_crystal_street',
  monstrique: '20261214010300_game_cast_backfill_monstrique',
  deepheart: '20261214010400_game_cast_backfill_deepheart',
  'ruler-hooked': '20261214010500_game_cast_backfill_ruler_hooked',
  'ecotone-locals': '20261214010600_game_cast_backfill_ecotone_locals',
  'monstrique-roxie': '20270102110000_game_cast_backfill_monstrique_roxie',
}
