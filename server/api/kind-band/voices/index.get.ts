import { defineEventHandler, setHeader } from 'h3'
import { requireAdminApiUser } from '~/server/utils/authGuard'
import { errorHandler } from '~/server/utils/error'
import { listTakes } from '~/server/utils/namVoiceTakes'

export default defineEventHandler(async (event) => {
  try {
    await requireAdminApiUser(event)
    setHeader(event, 'Cache-Control', 'private, no-store')
    return {
      success: true,
      statusCode: 200,
      message: 'Recordings loaded.',
      data: { takes: await listTakes() },
    }
  } catch (error) {
    const handled = errorHandler(error)
    event.node.res.statusCode = handled.statusCode || 500
    return handled
  }
})
