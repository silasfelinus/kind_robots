import { createError, getRouterParam } from 'h3'
import prisma from '~/server/utils/prisma'
import {
  courseRoute,
  currentVersion,
  findOwnPlumberCourse,
  keepPlumberLevel,
  limitPlumberCourses,
  openCourse,
  readCourseDetails,
  readFields,
  requirePlumberBuilder,
} from '~/server/utils/plumberCourses'

// Change a course's details, or save a new version of it. A new version has
// not been cleared yet, so a published course goes private until it is.
// Body: { level?, from? (the version edited), summary?, tags?, spoiler?, forkable? }.
export default courseRoute(async (event) => {
  const viewer = await requirePlumberBuilder(event)
  const code = getRouterParam(event, 'code')
  const course = await findOwnPlumberCourse(code, viewer)
  const body = await readFields(event)
  const details = readCourseDetails(body)
  limitPlumberCourses('save', viewer.id, 20, 60)
  const kept =
    body.level === undefined ? null : await keepPlumberLevel(body.level)
  const changed = kept && kept.id !== currentVersion(course).levelId
  if (kept && body.from !== course.version)
    throw createError({
      statusCode: 409,
      message:
        'This course was saved somewhere else since you opened it. Open it again, or save yours as a new course.',
    })
  await prisma.$transaction(async (tx) => {
    const held = await tx.plumberCourse.updateMany({
      where: { id: course.id, version: course.version },
      data: {
        ...details,
        ...(changed
          ? {
              version: course.version + 1,
              title: kept.level.title,
              theme: kept.level.theme,
              publishedAt: null,
            }
          : {}),
      },
    })
    if (!held.count)
      throw createError({
        statusCode: 409,
        message: 'This course is being saved elsewhere. Try again.',
      })
    if (changed)
      await tx.plumberCourseVersion.create({
        data: {
          courseId: course.id,
          version: course.version + 1,
          levelId: kept.id,
        },
      })
  })
  return await openCourse(await findOwnPlumberCourse(code, viewer), viewer)
})
