import { createError, getRouterParam } from 'h3'
import prisma from '~/server/utils/prisma'
import {
  courseRoute,
  currentVersion,
  findOwnPlumberCourse,
  judgeCourseRun,
  openCourse,
  plumberCoursesReleased,
  readFields,
  requirePlumberBuilder,
} from '~/server/utils/plumberCourses'
import { PLUMBER_TIME_RULES } from '~/utils/arcade/games/savePlumberTimes'

// Publish a course or take it back. The first publish of a version needs a
// recorded clear, which the server plays back itself.
// Body: { publish: boolean, heroine?, still?, replay? }.
export default courseRoute(async (event) => {
  const viewer = await requirePlumberBuilder(event)
  const code = getRouterParam(event, 'code')
  const course = await findOwnPlumberCourse(code, viewer)
  const body = await readFields(event)
  const version = currentVersion(course)
  if (body.publish === true) {
    if (course.removedAt)
      throw createError({
        statusCode: 403,
        message: 'A moderator took this course down.',
      })
    const twin = await prisma.plumberCourseVersion.findFirst({
      where: {
        levelId: version.levelId,
        Course: { userId: { not: viewer.id }, publishedAt: { not: null } },
      },
      select: { id: true },
    })
    if (twin)
      throw createError({
        statusCode: 409,
        message:
          'Someone published this exact course already. Make it yours first.',
      })
    if (
      version.clearTicks === null ||
      version.clearRules !== PLUMBER_TIME_RULES
    ) {
      if (body.replay === undefined)
        throw createError({
          statusCode: 422,
          message: 'Clear this version once to publish it.',
        })
      const run = await judgeCourseRun(version.Level.payload, body, viewer)
      if (run.exit !== 'normal')
        throw createError({
          statusCode: 422,
          message: 'Finish by the main exit to publish.',
        })
      await prisma.plumberCourseVersion.update({
        where: { id: version.id },
        data: { clearTicks: run.ticks, clearRules: run.rules },
      })
    }
  }
  const held = await prisma.plumberCourse.updateMany({
    where: { id: course.id, version: course.version },
    data: {
      publishedAt:
        body.publish === true ? (course.publishedAt ?? new Date()) : null,
    },
  })
  if (!held.count)
    throw createError({
      statusCode: 409,
      message: 'This course changed while it was being checked. Try again.',
    })
  return {
    ...(await openCourse(await findOwnPlumberCourse(code, viewer), viewer)),
    released: plumberCoursesReleased(),
  }
})
