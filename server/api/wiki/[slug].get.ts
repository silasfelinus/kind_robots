// /server/api/wiki/[slug].get.ts
//
// One public visitor wiki guide, parsed, with its previous and next guides.

import { defineEventHandler, getRouterParam } from 'h3'
import { errorHandler } from '~/server/utils/error'
import { loadWikiPage } from '~/server/utils/wikiPages'

export default defineEventHandler(async (event) => {
  try {
    const data = await loadWikiPage('visitor', getRouterParam(event, 'slug'))
    return {
      success: true,
      data,
      message: 'Guide loaded.',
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
