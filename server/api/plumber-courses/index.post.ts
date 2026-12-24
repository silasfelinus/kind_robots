import {
  courseRoute,
  createPlumberCourse,
  keepPlumberLevel,
  limitPlumberCourses,
  openCourse,
  readCourseDetails,
  readFields,
  requirePlumberBuilder,
} from '~/server/utils/plumberCourses'

// Save a maker course to the signed-in account. It starts private.
// Body: { level: share code, summary?, tags?, spoiler?, forkable? }.
export default courseRoute(async (event) => {
  const viewer = await requirePlumberBuilder(event)
  const body = await readFields(event)
  const details = readCourseDetails(body)
  limitPlumberCourses('save', viewer.id, 20, 60)
  const { id, level } = await keepPlumberLevel(body.level)
  const course = await createPlumberCourse(
    { ...details, userId: viewer.id, title: level.title, theme: level.theme },
    id,
    viewer,
  )
  return await openCourse(course, viewer)
})
