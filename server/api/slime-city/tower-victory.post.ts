import { defineEventHandler, readBody } from 'h3'
import {
  claimSlimeCityTowerVictory,
  requireSlimeCityPreviewUser,
} from '~/server/utils/slimeCityProgress'

/** t-106: the full Tower climb reward, verified from server-replayed floors. */
export default defineEventHandler(async (event) => {
  const auth = await requireSlimeCityPreviewUser(event)
  const body = await readBody<{ seed?: unknown }>(event)
  const data = await claimSlimeCityTowerVictory(auth.user.id, body?.seed)
  return { success: true, data }
})
