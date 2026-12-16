import { createError, type H3Event } from 'h3'
import { requireHumanApiUser } from './authGuard'

export async function requireAvatarUser(event: H3Event): Promise<number> {
  const auth = await requireHumanApiUser(event)
  if (
    auth.isServerKey ||
    auth.user.isGuest ||
    auth.user.id === 10 ||
    !auth.user.isActive ||
    auth.user.isRestricted
  )
    throw createError({
      statusCode: 403,
      message: 'Sign in with an active personal account to save an avatar.',
    })
  return auth.user.id
}
