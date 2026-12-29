import prisma from '~/server/utils/prisma'
import {
  reportRoute,
  requireReporter,
} from '~/server/utils/timelineReportRoute'
import { listOwnTimelineReports } from '~/server/utils/timelineReports'

export default reportRoute(async (event) => {
  const userId = await requireReporter(event)
  return listOwnTimelineReports(prisma, userId)
})
