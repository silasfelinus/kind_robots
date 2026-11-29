import { defineEventHandler, readBody, createError } from 'h3'
import {
  claimSlimeCityChallenge,
  cancelSlimeCityChallenge,
  requireSlimeCityPlayer,
} from '~/server/utils/slimeCityProgress'

export default defineEventHandler(async (event) => {
  const auth = await requireSlimeCityPlayer(event)
  const body = await readBody<{ id?: string; action?: 'cancel' }>(event)
  if (typeof body?.id !== 'string' || body.id.length > 80)
    throw createError({ statusCode: 400, message: 'Invalid challenge id.' })
  if (body.action !== undefined && body.action !== 'cancel')
    throw createError({ statusCode: 400, message: 'Invalid challenge action.' })
  const data =
    body.action === 'cancel'
      ? await cancelSlimeCityChallenge(auth.user.id, body.id)
      : await claimSlimeCityChallenge(auth.user.id, body.id)
  return { success: true, data }
})
