import {
  createError,
  defineEventHandler,
  getMethod,
  readBody,
  setResponseHeader,
} from 'h3'
import {
  CHAT_ART_PREF_KEY,
  parseChatArtSettings,
} from '@/utils/chatArtPreferences'
import { requireChatFriendUser } from '@/server/utils/chatFriendService'
import {
  artModelProfile,
  chatArtInventory,
  chatArtOwner,
  chatArtSettings,
} from '@/server/utils/chatArtPreferences'
import prisma from '@/server/utils/prisma'

export default defineEventHandler(async (event) => {
  setResponseHeader(event, 'Cache-Control', 'private, no-store')
  const auth = await requireChatFriendUser(event)
  const user = await chatArtOwner(auth.user.id)
  const method = getMethod(event)
  if (method !== 'GET' && method !== 'PUT')
    throw createError({ statusCode: 405, message: 'Method not allowed.' })
  const inventory = await chatArtInventory(user, true)
  if (method === 'GET') {
    return {
      success: true,
      data: {
        settings: chatArtSettings(user),
        checkpoints: inventory.checkpoints.map(({ id, label }) => ({
          id,
          label,
        })),
        loras: inventory.loras,
      },
    }
  }
  const next = parseChatArtSettings(await readBody(event))
  const profile = artModelProfile(user.artModels)
  if (!next || !profile)
    throw createError({
      statusCode: 400,
      message: 'Could not save art settings.',
    })
  if (
    next.enabled &&
    ((next.checkpointId !== null &&
      !inventory.checkpoints.some((c) => c.id === next.checkpointId)) ||
      next.loras.some(
        (l) =>
          l.enabled &&
          !inventory.loras.some(
            (x) => x.id === l.id && x.checkpointIds.includes(next.checkpointId),
          ),
      ))
  )
    throw createError({
      statusCode: 400,
      message: 'Choose installed, compatible art resources.',
    })
  const result = await prisma.user.updateMany({
    where: { id: user.id, isActive: true, artModels: user.artModels },
    data: {
      artModels: JSON.stringify({ ...profile, [CHAT_ART_PREF_KEY]: next }),
    },
  })
  if (result.count !== 1)
    throw createError({
      statusCode: 409,
      message: 'Art settings changed. Reopen and try again.',
    })
  return { success: true, data: { settings: next } }
})
