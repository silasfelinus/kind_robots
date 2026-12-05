import { defineEventHandler } from 'h3'
import { requireHumanApiUser } from '~/server/utils/authGuard'
import { listOnlineMatchFriends } from '~/server/utils/sharedOnlineMatches'

export default defineEventHandler(async (event) => {
  const auth = await requireHumanApiUser(event)
  return { success: true, data: await listOnlineMatchFriends(auth.user.id) }
})
