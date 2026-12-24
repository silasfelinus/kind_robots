import { createError, getRouterParam } from 'h3'
import prisma from '~/server/utils/prisma'
import {
  courseRoute,
  findPlumberCourse,
  limitPlumberCourses,
  readFields,
  readReport,
  requirePlumberBuilder,
} from '~/server/utils/plumberCourses'

// Tell the moderators about a course. One open report per person and course.
export default courseRoute(async (event) => {
  const viewer = await requirePlumberBuilder(event)
  const course = await findPlumberCourse(getRouterParam(event, 'code'), viewer)
  if (course.userId === viewer.id)
    throw createError({
      statusCode: 400,
      message: 'This course is yours. You can change or delete it.',
    })
  const report = readReport(await readFields(event))
  limitPlumberCourses('report', viewer.id, 10, 3600)
  const open = { ...report, status: 'OPEN', resolvedAt: null, resolvedBy: null }
  await prisma.plumberCourseReport.upsert({
    where: { courseId_userId: { courseId: course.id, userId: viewer.id } },
    create: { ...report, courseId: course.id, userId: viewer.id },
    update: open,
  })
  return { reported: true }
})
