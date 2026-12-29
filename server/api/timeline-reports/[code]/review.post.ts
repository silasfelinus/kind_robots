import { getRouterParam } from 'h3'
import prisma from '~/server/utils/prisma'
import { requireAdminApiUser } from '~/server/utils/authGuard'
import { readReportBody, reportRoute } from '~/server/utils/timelineReportRoute'
import { reviewTimelineReport } from '~/server/utils/timelineReports'

export default reportRoute(async (event) => {
  const { user } = await requireAdminApiUser(event)
  return reviewTimelineReport(
    prisma,
    user.id,
    getRouterParam(event, 'code') ?? '',
    await readReportBody(event),
  )
})
