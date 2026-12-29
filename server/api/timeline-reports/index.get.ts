import { getQuery } from 'h3'
import prisma from '~/server/utils/prisma'
import { requireAdminApiUser } from '~/server/utils/authGuard'
import { reportRoute } from '~/server/utils/timelineReportRoute'
import { listTimelineReports } from '~/server/utils/timelineReports'

export default reportRoute(async (event) => {
  await requireAdminApiUser(event)
  return listTimelineReports(prisma, getQuery(event).status)
})
