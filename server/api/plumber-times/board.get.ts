import { createError, defineEventHandler, getQuery, setHeader } from 'h3'
import { errorHandler } from '~/server/utils/error'
import {
  readPlumberBoard,
  requirePlumberRunner,
} from '~/server/utils/plumberTimes'
import { plumberTimedCourseByKey } from '~/utils/arcade/games/savePlumberTimes'

export default defineEventHandler(async (event) => {
  setHeader(event, 'Cache-Control', 'private, no-store')
  try {
    const user = await requirePlumberRunner(event)
    const course = plumberTimedCourseByKey(getQuery(event).course)
    if (!course)
      throw createError({ statusCode: 404, message: 'Unknown course.' })
    return {
      success: true,
      statusCode: 200,
      data: await readPlumberBoard(course, user.id),
    }
  } catch (error) {
    const handled = errorHandler(error)
    event.node.res.statusCode = handled.statusCode || 500
    return { ...handled, data: null, statusCode: event.node.res.statusCode }
  }
})
