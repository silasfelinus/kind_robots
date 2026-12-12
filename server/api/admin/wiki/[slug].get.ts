// /server/api/admin/wiki/[slug].get.ts
//
// One admin-only wiki guide. The admin check runs before the file is read.

import { defineEventHandler, getRouterParam } from 'h3'
import { errorHandler } from '~/server/utils/error'
import { requireAdminApiUser } from '~/server/utils/authGuard'
import { loadWikiPage } from '~/server/utils/wikiPages'

export default defineEventHandler(async (event) => {
  try {
    await requireAdminApiUser(event)
    const data = await loadWikiPage('admin', getRouterParam(event, 'slug'))
    return {
      success: true,
      data,
      message: 'Admin guide loaded.',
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
