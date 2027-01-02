import { createError, defineEventHandler, setHeader } from 'h3'
import { requireAdminApiUser } from '~/server/utils/authGuard'
import { debbieGameRig } from '~/server/utils/pinnedDebbieRig'

export default defineEventHandler(async (event) => {
  setHeader(event, 'Cache-Control', 'private, no-store')
  await requireAdminApiUser(event)
  try {
    const bytes = await debbieGameRig()
    setHeader(event, 'Content-Type', 'model/gltf-binary')
    setHeader(event, 'X-Content-Type-Options', 'nosniff')
    return bytes
  } catch {
    throw createError({
      statusCode: 502,
      statusMessage: 'Approved Debbie game rig is unavailable',
    })
  }
})
