import { createHmac, randomBytes } from 'node:crypto'
import { createError, getHeader } from 'h3'
import { getOptionalApiUser } from './authGuard'
import { findForumRoom, isOwnSignIn } from './forumRooms'
import { communityIdeaHandlers } from './communityIdeaHandlers'
import { communityIdeaStore } from './communityIdeaStore'

const windowMs = 60 * 60 * 1000
const salt = randomBytes(32)
const clients = new Map<string, { expires: number; attempts: number }>()
let guestLimit = { expires: 0, attempts: 0 }

function allowSubmit(rawKey: string, guest: boolean) {
  const now = Date.now()
  const key = createHmac('sha256', salt)
    .update((guest ? 'guest:' : 'user:') + rawKey)
    .digest('hex')
  let client = clients.get(key)
  if (!client || now >= client.expires) {
    if (clients.size >= 4096) {
      for (const [id, entry] of clients)
        if (now >= entry.expires) clients.delete(id)
      if (clients.size >= 4096) return false
    }
    client = { expires: now + windowMs, attempts: 0 }
    clients.set(key, client)
  }
  if (client.attempts >= (guest ? 3 : 8)) return false
  if (guest) {
    if (now >= guestLimit.expires)
      guestLimit = { expires: now + windowMs, attempts: 0 }
    if (guestLimit.attempts >= 24) return false
    guestLimit.attempts++
  }
  client.attempts++
  return true
}

export const communityIdeaRoute = communityIdeaHandlers({
  enabled: () => process.env.KR_RAINBOW_COMMUNITY_IDEAS_ENABLED === 'true',
  briefsEnabled: () =>
    process.env.KR_RAINBOW_COMMUNITY_DIRECTOR_BRIEFS_ENABLED === 'true',
  async isPublicBoard(board) {
    const room = await findForumRoom(board)
    return !!room && !room.isPrivate && !room.isMature
  },
  async person(event) {
    const auth = await getOptionalApiUser(event)
    if (!auth) {
      if (
        [
          'authorization',
          'x-api-key',
          'x-admin-token',
          'x-beta-admin-token',
        ].some((name) => getHeader(event, name) !== undefined)
      )
        throw createError({
          statusCode: 401,
          message: 'Invalid or expired account.',
        })
      return null
    }
    if (!isOwnSignIn(auth))
      throw createError({
        statusCode: 403,
        message: 'Use a human account, not a key or an agent.',
      })
    return {
      id: auth.user.id,
      name: (auth.user.username || 'Member').slice(0, 120),
      admin: auth.isAdmin,
    }
  },
  allowSubmit,
  store: communityIdeaStore,
})
