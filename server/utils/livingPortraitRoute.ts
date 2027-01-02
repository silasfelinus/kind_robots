import {
  createError,
  getRouterParam,
  setResponseHeader,
  type H3Event,
} from 'h3'
import { requireVoiceSettingUser } from './characterVoiceSettings'
import { viewerShowsMature } from './contentAccess'
import { LIVING_PORTRAITS, parsePortraitWho } from '@/utils/livingPortrait/cast'

/** Family and administrators watch; only an administrator makes or keeps art. */
export async function livingPortraitRequest(event: H3Event, making = false) {
  setResponseHeader(event, 'Cache-Control', 'private, no-store')
  setResponseHeader(event, 'X-Content-Type-Options', 'nosniff')
  const auth = await requireVoiceSettingUser(event)
  const who = parsePortraitWho(getRouterParam(event, 'who'))
  if (!who || (LIVING_PORTRAITS[who].mature && !viewerShowsMature(auth.user)))
    throw createError({ statusCode: 404, message: 'Portrait unavailable.' })
  if (making && !auth.isAdmin)
    throw createError({ statusCode: 403, message: 'Admin access required.' })
  return { who, viewer: { userId: auth.user.id, isAdmin: auth.isAdmin } }
}
