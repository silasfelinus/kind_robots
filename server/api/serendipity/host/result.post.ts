// POST /api/serendipity/host/result — what the folder reader found for one
// question it was handed (serendipity/t-067). An answer nobody waits for any
// more is dropped. Nothing in it is logged or stored here.
import {
  createError,
  defineEventHandler,
  readBody,
  setResponseHeader,
} from 'h3'
import { requireMachineUser } from '@/server/utils/authGuard'
import { errorHandler } from '@/server/utils/error'
import { takeHostResult } from '@/server/utils/serendipityHost'

export default defineEventHandler(async (event) => {
  setResponseHeader(event, 'Cache-Control', 'private, no-store')
  try {
    const auth = await requireMachineUser(event)
    if (!auth.isAdmin && !auth.isServerKey)
      throw createError({
        statusCode: 403,
        message: 'Trusted home computer access required.',
      })
    return {
      success: true,
      data: { taken: takeHostResult(await readBody(event)) },
    }
  } catch (error) {
    const handled = errorHandler(error)
    event.node.res.statusCode = handled.statusCode || 500
    return { success: false, message: 'The folder answer was refused.' }
  }
})
