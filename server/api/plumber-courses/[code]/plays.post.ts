import { createError, getRouterParam } from 'h3'
import prisma from '~/server/utils/prisma'
import {
  courseRoute,
  currentVersion,
  findPlumberCourse,
  judgeCourseRun,
  limitPlumberCourses,
  readFields,
  requirePlumberBuilder,
} from '~/server/utils/plumberCourses'

// Count a run at a course. A clear counts only when its recorded buttons,
// played back here, reach an exit. The builder's own runs are left out.
// Body: { version, heroine?, still?, replay? } (a replay means a clear).
export default courseRoute(async (event) => {
  const viewer = await requirePlumberBuilder(event)
  const course = await findPlumberCourse(getRouterParam(event, 'code'), viewer)
  const body = await readFields(event)
  const version = currentVersion(course)
  if (body.version !== version.version)
    throw createError({
      statusCode: 409,
      message: 'This course has a newer version. Open it again.',
    })
  if (viewer.id === course.userId) return { counted: false }
  const mine = { levelId: version.levelId, userId: viewer.id }
  const where = { levelId_userId: mine }
  if (body.replay === undefined) {
    limitPlumberCourses('play', viewer.id, 30, 60)
    await prisma.plumberCoursePlay.upsert({
      where,
      create: { ...mine, attempts: 1 },
      update: { attempts: { increment: 1 } },
    })
    return { counted: true }
  }
  const run = await judgeCourseRun(version.Level.payload, body, viewer)
  const held = await prisma.plumberCoursePlay.upsert({
    where,
    create: { ...mine, attempts: 1, clears: 1, bestTicks: run.ticks },
    update: { clears: { increment: 1 } },
  })
  const best = Math.min(held.bestTicks ?? run.ticks, run.ticks)
  // A run whose start never arrived still leaves clears no higher than runs.
  await prisma.plumberCoursePlay.update({
    where,
    data: { bestTicks: best, attempts: Math.max(held.attempts, held.clears) },
  })
  return { counted: true, ticks: run.ticks, best, exit: run.exit }
})
