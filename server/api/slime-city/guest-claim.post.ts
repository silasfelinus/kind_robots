import { defineEventHandler, readBody } from 'h3'
import {
  claimSlimeCityGuestMatches,
  requireSlimeCityPlayer,
} from '~/server/utils/slimeCityProgress'

/** Bank the CPU fights this browser played before signing in. */
export default defineEventHandler(async (event) => {
  const auth = await requireSlimeCityPlayer(event)
  const body = await readBody<{ claims?: unknown }>(event)
  const data = await claimSlimeCityGuestMatches(auth.user.id, body?.claims)
  return { success: true, data }
})
