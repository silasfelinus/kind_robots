import { createError, getRouterParam } from 'h3'
import {
  courseRoute,
  createPlumberCourse,
  currentVersion,
  findPlumberCourse,
  limitPlumberCourses,
  openCourse,
  requirePlumberBuilder,
} from '~/server/utils/plumberCourses'

// Start a course of your own from one you can see. The copy is private.
export default courseRoute(async (event) => {
  const viewer = await requirePlumberBuilder(event)
  const course = await findPlumberCourse(getRouterParam(event, 'code'), viewer)
  if (!course.forkable && course.userId !== viewer.id)
    throw createError({
      statusCode: 403,
      message: 'Its builder keeps this course from being copied.',
    })
  limitPlumberCourses('save', viewer.id, 20, 60)
  const copy = await createPlumberCourse(
    {
      userId: viewer.id,
      title: course.title,
      theme: course.theme,
      summary: '',
      forkedFromId: course.id,
    },
    currentVersion(course).levelId,
    viewer,
  )
  return await openCourse(copy, viewer)
})
