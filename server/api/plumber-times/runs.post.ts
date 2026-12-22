// Save the Plumber time trials (conductor save-the-plumber t-108). The body is
// the recorded buttons of a run, never a time: the server replays them through
// the game itself and keeps its own count.
// Body: { course, revision, replay, expectedAccountId }.

import { createError, defineEventHandler, readBody } from 'h3'
import { errorHandler } from '~/server/utils/error'
import {
  enforcePlumberTimeRateLimit,
  inReplayQueue,
  keepPlumberTime,
  requirePlumberRunner,
} from '~/server/utils/plumberTimes'
import {
  plumberTimedCourseByKey,
  plumberTimeRevision,
} from '~/utils/arcade/games/savePlumberTimes'

type RunBody = {
  course?: unknown
  revision?: unknown
  replay?: unknown
  expectedAccountId?: unknown
}

const breathe = () => new Promise<void>((resolve) => setImmediate(resolve))

export default defineEventHandler(async (event) => {
  try {
    const user = await requirePlumberRunner(event)
    const body = (await readBody<RunBody>(event)) ?? {}
    if (body.expectedAccountId !== user.id)
      throw createError({
        statusCode: 401,
        message: 'This run belongs to another account.',
      })
    const course = plumberTimedCourseByKey(body.course)
    if (!course)
      throw createError({ statusCode: 404, message: 'Unknown course.' })
    if (body.revision !== plumberTimeRevision(course))
      throw createError({
        statusCode: 409,
        message: 'This course has changed. Reload the page and run it again.',
      })
    enforcePlumberTimeRateLimit(user.id)
    const { decodePlumberReplay, judgePlumberTrial } =
      await import('~/utils/arcade/games/savePlumberTrial')
    const frames = decodePlumberReplay(body.replay)
    if (!frames)
      throw createError({ statusCode: 400, message: 'Unreadable run.' })
    const verdict = await inReplayQueue(() =>
      judgePlumberTrial(course, frames, breathe),
    )
    if (!verdict.ok)
      throw createError({ statusCode: 422, message: verdict.reason })
    const kept = await keepPlumberTime(course, user.id, verdict.ticks)
    return {
      success: true,
      statusCode: 200,
      data: { ticks: verdict.ticks, ...kept },
    }
  } catch (error) {
    const handled = errorHandler(error)
    event.node.res.statusCode = handled.statusCode || 500
    return { ...handled, data: null, statusCode: event.node.res.statusCode }
  }
})
