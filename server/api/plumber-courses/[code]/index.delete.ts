import { getRouterParam } from 'h3'
import prisma from '~/server/utils/prisma'
import {
  courseRoute,
  dropUnusedLevels,
  findOwnPlumberCourse,
  requirePlumberBuilder,
} from '~/server/utils/plumberCourses'

export default courseRoute(async (event) => {
  const viewer = await requirePlumberBuilder(event)
  const course = await findOwnPlumberCourse(
    getRouterParam(event, 'code'),
    viewer,
  )
  await prisma.plumberCourse.delete({ where: { id: course.id } })
  await dropUnusedLevels(course.Versions.map((version) => version.levelId))
  return { code: course.code }
})
