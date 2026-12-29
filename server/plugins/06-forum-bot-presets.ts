// /server/plugins/06-forum-bot-presets.ts
//
// Makes the ready-made forum bots that don't exist yet, once each, makes one
// bot of a character that had several, and gives every bot without one a
// philosophy, in the background as the server starts.
import { giveCharactersMinds, giveForumBotsMinds } from '../utils/forumBotMinds'
import {
  plantForumBotPresetCrafts,
  plantForumBotPresets,
  tendForumBotPortraits,
} from '../utils/forumBotPresets'
import { uniteProfiles } from '../utils/uniteProfiles'

export default defineNitroPlugin(() => {
  void plantForumBotPresets()
    .then(async (made) => {
      if (made) console.log(`[forum-bots] made ${made} ready-made bots`)
      const crafts = await plantForumBotPresetCrafts()
      if (crafts) console.log(`[forum-bots] planted ${crafts} more crafts`)
      const moved = await uniteProfiles()
      if (moved) console.log(`[forum-bots] ${moved} profiles moved in`)
      const asked = await giveCharactersMinds()
      if (asked)
        console.log(`[forum-bots] ${asked} characters got a philosophy`)
      const given = await giveForumBotsMinds()
      if (given) console.log(`[forum-bots] ${given} bots got a philosophy`)
      await tendForumBotPortraits()
    })
    .catch((error: unknown) => {
      console.warn('[forum-bots] ready-made bots were not made:', error)
    })
})
