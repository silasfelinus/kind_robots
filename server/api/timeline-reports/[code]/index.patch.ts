import { getRouterParam } from 'h3'
import prisma from '~/server/utils/prisma'
import {
  readReportBody,
  reportRoute,
  requireReporter,
} from '~/server/utils/timelineReportRoute'
import { editTimelineReport } from '~/server/utils/timelineReports'

export default reportRoute(async (event) => {
  const userId = await requireReporter(event)
  return editTimelineReport(
    prisma,
    userId,
    getRouterParam(event, 'code') ?? '',
    await readReportBody(event),
  )
})
