// /utils/forumBotPresets/types.ts
import type { ForumBotKind } from '../forumBots'

/** A ready-made bot. The first time a server with this code starts, each one
 * is made on the site owner's account; after that the bot is his to change. */
export type ForumBotPreset = {
  /** Never reuse or rename a key: it is what keeps a bot from being made
   * twice. */
  key: string
  kind: ForumBotKind
  name: string
  bio: string
  statement: string
  /** How a writer takes part in a conversation. */
  role?: string
  inspirations: string
  style: string
  /** Mature ones are private. */
  isMature?: boolean
  /** What its LoRAs would be called: whole words of a title, best first. Only
   * ones really in the library are added. */
  loraTerms?: readonly string[]
  /** File names of checkpoints it also likes, beside Krea 2. */
  checkpoints?: readonly string[]
  film?: { shots: number; music: string }
  /** What its portrait shows. */
  avatar: string
}
