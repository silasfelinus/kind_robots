// /utils/gameCastBackfill/waves.ts
//
// Every cast wave, in migration order. Kept apart from index.ts so the
// builder never imports the games it builds from.
import type { CastWave } from './index'
import { EMPEROR_OF_DUST_CAST_WAVE } from './emperorOfDust'
import { SPACE_COUCH_CAST_WAVE } from './spaceCouch'

export const CAST_WAVES: readonly CastWave[] = [
  SPACE_COUCH_CAST_WAVE,
  EMPEROR_OF_DUST_CAST_WAVE,
]

/** Migration folder that carries each wave's SQL. */
export const CAST_WAVE_MIGRATIONS: Readonly<Record<string, string>> = {
  'space-couch': '20261213130000_game_cast_backfill_space_couch',
  'emperor-of-dust': '20261213130100_game_cast_backfill_emperor_of_dust',
}
