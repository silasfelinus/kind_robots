import { createError, type H3Event } from 'h3'
import { requireVoiceSettingUser } from './characterVoiceSettings'
import { chatMeshAvailability } from '@/utils/chatMeshPreferences'
import { listRelayAgents } from './relayAgentRegistry'

export function currentChatMeshAvailability() {
  return chatMeshAvailability(
    process.env.KR_MESH3D_QUEUE_ENABLED === 'true' &&
      process.env.KR_MESH3D_COMPLETION_ENABLED === 'true' &&
      !!process.env.KR_MESH_PRIVATE_DELIVERY_ROOT,
    listRelayAgents(),
  )
}

/** Only an active, directly authenticated administrator may inspect or queue. */
export async function requireChatMeshAdmin(event: H3Event) {
  const auth = await requireVoiceSettingUser(event)
  if (!auth.isAdmin || auth.user.isActive !== true)
    throw createError({
      statusCode: 403,
      message: 'Administrator session required.',
    })
  return auth
}
