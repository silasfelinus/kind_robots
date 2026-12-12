// /server/api/wiki/index.get.ts
//
// Public list of visitor wiki guides, grouped into sections.

import { defineEventHandler } from 'h3'
import { errorHandler } from '~/server/utils/error'
import { loadWikiIndex } from '~/server/utils/wikiPages'

export default defineEventHandler(async (event) => {
  try {
    const data = await loadWikiIndex('visitor')
    return {
      success: true,
      data,
      message: 'Wiki loaded.',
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
