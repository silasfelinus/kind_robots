// /server/plugins/06-forum-bot-presets.ts
//
// Makes the ready-made forum bots that don't exist yet, once each, in the
// background as the server starts.
import {
  plantForumBotPresets,
  tendForumBotPortraits,
} from '../utils/forumBotPresets'

export default defineNitroPlugin(() => {
  void plantForumBotPresets()
    .then(async (made) => {
      if (made) console.log(`[forum-bots] made ${made} ready-made bots`)
      await tendForumBotPortraits()
    })
    .catch((error: unknown) => {
      console.warn('[forum-bots] ready-made bots were not made:', error)
    })
})
