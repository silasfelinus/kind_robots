import prisma from '~/server/utils/prisma'
import {
  readReportBody,
  reportRoute,
  requireReporter,
} from '~/server/utils/timelineReportRoute'
import { sendTimelineReport } from '~/server/utils/timelineReports'

export default reportRoute(async (event) => {
  const userId = await requireReporter(event)
  return sendTimelineReport(prisma, userId, await readReportBody(event))
})
