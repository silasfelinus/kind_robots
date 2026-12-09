import { createError, type H3Event } from 'h3'
import { requireHumanApiUser } from './authGuard'

export async function requireSuperfamousPlayer(event: H3Event) {
  const auth = await requireHumanApiUser(event)
  if (auth.user.isGuest || auth.user.isRestricted || auth.isServerKey)
    throw createError({ statusCode: 403, message: 'Sign in to play.' })
  return auth.user.id
}
