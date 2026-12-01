// /utils/slimeCity/radio/seeds.ts
import type { RadioEntrySeed } from './doc'
import { RADIO_SEGMENTS } from './segments'
import { RADIO_SONGS } from './songs'

export const RADIO_SEEDS: RadioEntrySeed[] = [...RADIO_SONGS, ...RADIO_SEGMENTS]
