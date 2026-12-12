// /server/api/admin/fundraisers/[id]/review.post.ts
//
// Admin decision on a community fundraiser: approve, request changes (with a
// note the person sees) or reject. Deciding on a paused fundraiser closes its
// open reports. Every decision is written to the admin audit log.
import { createError, defineEventHandler, readBody } from 'h3'
import prisma from '@/server/utils/prisma'
import { requireAdminApiUser } from '@/server/utils/authGuard'
import { logAdminAction } from '@/server/utils/audit'
import {
  fundraiserFailure,
  fundraiserSelect,
  noStore,
  parseFundraiserId,
  toOwnerFundraiserView,
} from '@/server/utils/fundraisers'
import {
  cleanReviewInput,
  reviewableStatus,
  statusAfterReview,
} from '@/utils/fundraiserContract'

export default defineEventHandler(async (event) => {
  try {
    noStore(event)
    const { user: admin } = await requireAdminApiUser(event)
    const id = parseFundraiserId(event)
    const { decision, note } = cleanReviewInput(await readBody(event))
    const existing = await prisma.fundraiser.findUnique({
      where: { id },
      select: { id: true, status: true, approvedAt: true },
    })
    if (!existing) {
      throw createError({ statusCode: 404, message: 'Fundraiser not found.' })
    }
    if (!reviewableStatus(existing.status)) {
      throw createError({
        statusCode: 409,
        message: 'This fundraiser is not waiting for a decision.',
      })
    }
    const now = new Date()
    const status = statusAfterReview(decision)
    const row = await prisma.fundraiser.update({
      where: { id },
      data: {
        status,
        reviewNote: note,
        reviewedAt: now,
        reviewedById: admin.id,
        approvedAt:
          status === 'approved'
            ? existing.status === 'hidden' && existing.approvedAt
              ? existing.approvedAt
              : now
            : null,
        hiddenAt: status === 'approved' ? null : undefined,
      },
      select: fundraiserSelect,
    })
    await prisma.fundraiserReport.updateMany({
      where: { fundraiserId: id, resolvedAt: null },
      data: { resolvedAt: now },
    })
    await logAdminAction(
      admin,
      `Fundraiser #${id}: ${decision} (was ${existing.status}).`,
    )
    return {
      success: true,
      statusCode: 200,
      message: `Fundraiser #${id}: ${status}.`,
      fundraiser: toOwnerFundraiserView(row, null),
    }
  } catch (error) {
    return fundraiserFailure(event, error, 'Failed to save the decision.')
  }
})
