// /utils/forumBotPresets/index.ts
//
// Twelve shared and three private mature bots of each kind.
import { ARTIST_PRESETS } from './artists'
import { DIRECTOR_PRESETS } from './directors'
import { WRITER_PRESETS } from './writers'
import type { ForumBotPreset } from './types'

export type { ForumBotPreset } from './types'

export const FORUM_BOT_PRESETS: readonly ForumBotPreset[] = [
  ...WRITER_PRESETS,
  ...ARTIST_PRESETS,
  ...DIRECTOR_PRESETS,
]
