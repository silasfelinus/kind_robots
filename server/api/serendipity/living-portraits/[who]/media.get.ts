import {
  createError,
  defineEventHandler,
  getQuery,
  setResponseHeader,
} from 'h3'
import { errorHandler } from '@/server/utils/error'
import { livingPortraitRequest } from '@/server/utils/livingPortraitRoute'
import { livingPortraitMedia } from '@/server/utils/livingPortraits'

export default defineEventHandler(async (event) => {
  try {
    const { who, viewer } = await livingPortraitRequest(event)
    const query = getQuery(event)
    const media = await livingPortraitMedia(
      who,
      String(query.slot ?? ''),
      viewer,
      query.candidate === '1',
    )
    if (!media) throw createError({ statusCode: 404, message: 'Not made yet.' })
    setResponseHeader(event, 'Content-Type', media.type)
    return media.bytes
  } catch (error) {
    const handled = errorHandler(error)
    event.node.res.statusCode = handled.statusCode || 500
    return {
      success: false,
      message: handled.message || 'Not made yet.',
      statusCode: event.node.res.statusCode,
    }
  }
})
