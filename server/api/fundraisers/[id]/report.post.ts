// /server/api/fundraisers/[id]/report.post.ts
//
// A signed-in person reports a live fundraiser. One report per person. Once
// enough different people report it, it is paused and waits for an
// administrator.
import { createError, defineEventHandler, readBody } from 'h3'
import prisma from '@/server/utils/prisma'
import { requireHumanOrDelegatedApiUser } from '@/server/utils/authGuard'
import { logSystemAction } from '@/server/utils/audit'
import {
  fundraiserFailure,
  noStore,
  parseFundraiserId,
} from '@/server/utils/fundraisers'
import {
  cleanReportInput,
  shouldHideAfterReports,
} from '@/utils/fundraiserContract'

export default defineEventHandler(async (event) => {
  try {
    noStore(event)
    const { user } = await requireHumanOrDelegatedApiUser(event)
    const id = parseFundraiserId(event)
    const input = cleanReportInput(await readBody(event))
    const fundraiser = await prisma.fundraiser.findUnique({
      where: { id },
      select: { id: true, userId: true, status: true },
    })
    if (!fundraiser || fundraiser.status !== 'approved') {
      throw createError({ statusCode: 404, message: 'Fundraiser not found.' })
    }
    if (fundraiser.userId === user.id) {
      throw createError({
        statusCode: 400,
        message: 'You cannot report your own fundraiser.',
      })
    }
    const existing = await prisma.fundraiserReport.findUnique({
      where: {
        fundraiserId_reporterUserId: {
          fundraiserId: id,
          reporterUserId: user.id,
        },
      },
      select: { id: true },
    })
    if (!existing) {
      await prisma.fundraiserReport.create({
        data: {
          fundraiserId: id,
          reporterUserId: user.id,
          reason: input.reason,
          details: input.details,
        },
      })
    }
    const openReports = await prisma.fundraiserReport.count({
      where: { fundraiserId: id, resolvedAt: null },
    })
    if (shouldHideAfterReports(fundraiser.status, openReports)) {
      const hidden = await prisma.fundraiser.updateMany({
        where: { id, status: 'approved' },
        data: { status: 'hidden', hiddenAt: new Date() },
      })
      if (hidden.count) {
        await logSystemAction(
          `Paused fundraiser #${id} after ${openReports} reports; waiting for review.`,
        )
      }
    }
    return {
      success: true,
      statusCode: 200,
      message: existing
        ? 'You already reported this fundraiser. Thank you.'
        : 'Thanks for telling us. An administrator will look at it.',
    }
  } catch (error) {
    return fundraiserFailure(event, error, 'Failed to send the report.')
  }
})
