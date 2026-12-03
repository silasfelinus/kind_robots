import { defineEventHandler, readBody } from 'h3'
import { startSlimeCityGuestMatch } from '~/server/utils/slimeCityProgress'

/** A signed-out player's CPU fight, claimable by their account at sign-in. */
export default defineEventHandler(async (event) => {
  const body = await readBody<{
    teamId?: string
    clash?: unknown
    foeId?: unknown
  }>(event)
  const data = await startSlimeCityGuestMatch(
    event,
    body?.teamId ?? '',
    body?.clash,
    body?.foeId,
  )
  return { success: true, data }
})
