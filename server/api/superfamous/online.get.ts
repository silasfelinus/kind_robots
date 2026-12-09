import { createError, defineEventHandler, getQuery } from 'h3'
import { requireSuperfamousPlayer } from '~/server/utils/superfamousOnlineHttp'
import {
  getSuperfamousMatch,
  listSuperfamousMatches,
} from '~/server/utils/superfamousOnlineService'

export default defineEventHandler(async (event) => {
  const account = await requireSuperfamousPlayer(event)
  const { id } = getQuery(event)
  if (
    id !== undefined &&
    (typeof id !== 'string' || !/^[a-z0-9-]{36}$/i.test(id))
  )
    throw createError({ statusCode: 400, message: 'Invalid match ID.' })
  return {
    success: true,
    data:
      typeof id === 'string'
        ? await getSuperfamousMatch(id, account)
        : await listSuperfamousMatches(account),
  }
})
