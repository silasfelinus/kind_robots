import { defineEventHandler, readBody } from 'h3'
import {
  finishSlimeCityCpuMatch,
  requireSlimeCityPlayer,
} from '~/server/utils/slimeCityProgress'

export default defineEventHandler(async (event) => {
  const auth = await requireSlimeCityPlayer(event)
  const body = await readBody<{ matchId?: string; commands?: unknown }>(event)
  const data = await finishSlimeCityCpuMatch(
    auth.user.id,
    body?.matchId ?? '',
    body?.commands,
  )
  return { success: true, data }
})
