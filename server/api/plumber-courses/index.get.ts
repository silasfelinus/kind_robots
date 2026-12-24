import { createError, getQuery } from 'h3'
import {
  courseRoute,
  listPlumberCourses,
  plumberCourseViewer,
} from '~/server/utils/plumberCourses'
import {
  PLUMBER_COURSE_SORTS,
  PLUMBER_COURSE_TAGS,
} from '~/utils/arcade/games/savePlumberHosting'

export default courseRoute(async (event) => {
  const query = getQuery(event)
  const viewer = await plumberCourseViewer(event)
  const scope = query.scope === 'mine' ? 'mine' : 'browse'
  if (scope === 'mine' && !viewer)
    throw createError({ statusCode: 401, message: 'Sign in for your courses.' })
  const theme = Number(query.theme)
  const page = Number(query.page)
  return await listPlumberCourses(
    {
      scope,
      q:
        typeof query.q === 'string'
          ? query.q.trim().slice(0, 64) || undefined
          : undefined,
      theme: Number.isInteger(theme) && theme >= 1 && theme <= 8 ? theme : 0,
      tag: PLUMBER_COURSE_TAGS.find((tag) => tag === query.tag),
      sort:
        PLUMBER_COURSE_SORTS.find((sort) => sort.id === query.sort)?.id ??
        'new',
      page: Number.isInteger(page) && page >= 1 && page <= 500 ? page : 1,
      uncleared: query.uncleared === '1',
    },
    viewer,
  )
})
