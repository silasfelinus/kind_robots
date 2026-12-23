import { defineEventHandler } from 'h3'
import { requireAdminApiUser } from '~/server/utils/authGuard'
import { errorHandler } from '~/server/utils/error'
import { handoverQuery } from '~/server/utils/namVoiceTakes'

export default defineEventHandler(async (event) => {
  try {
    await requireAdminApiUser(event)
    const { query, expiresAt } = handoverQuery()
    return {
      success: true,
      statusCode: 200,
      message: 'Link made.',
      data: { path: `/api/kind-band/voices/handover?${query}`, expiresAt },
    }
  } catch (error) {
    const handled = errorHandler(error)
    event.node.res.statusCode = handled.statusCode || 500
    return handled
  }
})
