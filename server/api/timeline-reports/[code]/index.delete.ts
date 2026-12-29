import { getRouterParam } from 'h3'
import prisma from '~/server/utils/prisma'
import {
  reportRoute,
  requireReporter,
} from '~/server/utils/timelineReportRoute'
import { withdrawTimelineReport } from '~/server/utils/timelineReports'

export default reportRoute(async (event) => {
  const userId = await requireReporter(event)
  return withdrawTimelineReport(
    prisma,
    userId,
    getRouterParam(event, 'code') ?? '',
  )
})
