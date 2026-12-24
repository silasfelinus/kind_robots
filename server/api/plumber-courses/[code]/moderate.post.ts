import { createError, getRouterParam } from 'h3'
import prisma from '~/server/utils/prisma'
import {
  courseRoute,
  describeCourses,
  findPlumberCourse,
  readFields,
  requirePlumberBuilder,
} from '~/server/utils/plumberCourses'

// Admins take a course down, put it back, or dismiss its reports.
// Body: { action: 'remove' | 'restore' | 'dismiss', note? }.
export default courseRoute(async (event) => {
  const viewer = await requirePlumberBuilder(event)
  if (!viewer.isAdmin)
    throw createError({ statusCode: 403, message: 'Admin access required.' })
  const code = getRouterParam(event, 'code')
  const course = await findPlumberCourse(code, viewer)
  const { action, note = '' } = await readFields(event)
  if (
    (action !== 'remove' && action !== 'restore' && action !== 'dismiss') ||
    typeof note !== 'string' ||
    note.length > 240
  )
    throw createError({ statusCode: 400, message: 'Unknown action.' })
  await prisma.$transaction([
    ...(action === 'dismiss'
      ? []
      : [
          prisma.plumberCourse.update({
            where: { id: course.id },
            data:
              action === 'remove'
                ? {
                    removedAt: new Date(),
                    removedNote: note.trim() || null,
                    publishedAt: null,
                  }
                : { removedAt: null, removedNote: null },
          }),
        ]),
    prisma.plumberCourseReport.updateMany({
      where: { courseId: course.id, status: 'OPEN' },
      data: {
        status: action === 'remove' ? 'UPHELD' : 'DISMISSED',
        resolvedAt: new Date(),
        resolvedBy: viewer.id,
      },
    }),
  ])
  const [now] = await describeCourses(
    [await findPlumberCourse(code, viewer)],
    viewer,
  )
  return now
})
