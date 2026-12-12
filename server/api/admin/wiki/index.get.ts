// /server/api/admin/wiki/index.get.ts
//
// Admin-only list of admin wiki guides. The admin check runs before any
// guide is read, so non-admins never see titles or summaries either.

import { defineEventHandler } from 'h3'
import { errorHandler } from '~/server/utils/error'
import { requireAdminApiUser } from '~/server/utils/authGuard'
import { loadWikiIndex } from '~/server/utils/wikiPages'

export default defineEventHandler(async (event) => {
  try {
    await requireAdminApiUser(event)
    const data = await loadWikiIndex('admin')
    return {
      success: true,
      data,
      message: 'Admin wiki loaded.',
      statusCode: 200,
    }
  } catch (error) {
    const failure = errorHandler(error)
    event.node.res.statusCode = failure.statusCode || 500
    return {
      success: false,
      message: failure.message,
      statusCode: event.node.res.statusCode,
    }
  }
})
