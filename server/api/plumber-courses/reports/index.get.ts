import { createError } from 'h3'
import prisma from '~/server/utils/prisma'
import {
  courseRoute,
  requirePlumberBuilder,
} from '~/server/utils/plumberCourses'
import type { CourseReport } from '~/utils/arcade/games/savePlumberHosting'

export default courseRoute(async (event): Promise<CourseReport[]> => {
  const viewer = await requirePlumberBuilder(event)
  if (!viewer.isAdmin)
    throw createError({ statusCode: 403, message: 'Admin access required.' })
  const reports = await prisma.plumberCourseReport.findMany({
    where: { status: 'OPEN' },
    orderBy: { createdAt: 'asc' },
    take: 100,
    include: {
      User: { select: { username: true } },
      Course: { include: { User: { select: { username: true } } } },
    },
  })
  return reports.map((report) => ({
    id: report.id,
    reason: report.reason,
    detail: report.detail,
    status: report.status,
    createdAt: report.createdAt.toISOString(),
    reporter: report.User.username,
    course: {
      code: report.Course.code,
      title: report.Course.title,
      builder: report.Course.User.username,
      removed: !!report.Course.removedAt,
    },
  }))
})
