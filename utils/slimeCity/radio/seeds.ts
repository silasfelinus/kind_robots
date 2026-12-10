// /utils/slimeCity/radio/seeds.ts
import type { RadioEntrySeed } from './doc'
import { RADIO_SEGMENTS } from './segments'
import { RADIO_SONGS } from './songs'
import { BIG_TOP_EXPANSION } from './big-top-expansion'
import { KSLM_EXPANSION } from './kslm-expansion'
import { LEDGER_EXPANSION } from './ledger-expansion'
import { UNDERTOW_EXPANSION } from './undertow-expansion'
import { UNION_EXPANSION } from './union-expansion'
import { PURR_EXPANSION } from './purr-expansion'

export const RADIO_SEEDS: RadioEntrySeed[] = [
  ...RADIO_SONGS,
  ...RADIO_SEGMENTS,
  ...KSLM_EXPANSION,
  ...BIG_TOP_EXPANSION,
  ...LEDGER_EXPANSION,
  ...UNDERTOW_EXPANSION,
  ...UNION_EXPANSION,
  ...PURR_EXPANSION,
]
