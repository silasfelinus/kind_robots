import { getQuery, getRouterParam } from 'h3'
import {
  courseRoute,
  findPlumberCourse,
  openCourse,
  plumberCourseViewer,
} from '~/server/utils/plumberCourses'

export default courseRoute(async (event) => {
  const viewer = await plumberCourseViewer(event)
  const course = await findPlumberCourse(getRouterParam(event, 'code'), viewer)
  const { version } = getQuery(event)
  return await openCourse(
    course,
    viewer,
    version === undefined ? undefined : Number(version),
  )
})
