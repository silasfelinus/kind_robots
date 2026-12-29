// /server/plugins/07-character-portraits.ts
//
// Connects the portraits that games already have of their characters and asks
// for the missing ones, in the background as the server starts.
import { tendCharacterPortraits } from '../utils/characterPortraits'

export default defineNitroPlugin(() => {
  void tendCharacterPortraits()
})
