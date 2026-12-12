// /server/api/fundraisers/[id]/withdraw.post.ts
//
// The person who posted a fundraiser takes it down. Final.
import { createError, defineEventHandler } from 'h3'
import prisma from '@/server/utils/prisma'
import { requireHumanOrDelegatedApiUser } from '@/server/utils/authGuard'
import {
  fundraiserFailure,
  fundraiserSelect,
  noStore,
  parseFundraiserId,
  toOwnerFundraiserView,
} from '@/server/utils/fundraisers'

export default defineEventHandler(async (event) => {
  try {
    noStore(event)
    const { user } = await requireHumanOrDelegatedApiUser(event)
    const id = parseFundraiserId(event)
    const existing = await prisma.fundraiser.findUnique({
      where: { id },
      select: { id: true, userId: true, status: true },
    })
    if (!existing || existing.userId !== user.id) {
      throw createError({ statusCode: 404, message: 'Fundraiser not found.' })
    }
    if (existing.status === 'withdrawn' || existing.status === 'rejected') {
      throw createError({
        statusCode: 409,
        message: 'This fundraiser is already closed.',
      })
    }
    const row = await prisma.fundraiser.update({
      where: { id },
      data: { status: 'withdrawn' },
      select: fundraiserSelect,
    })
    return {
      success: true,
      statusCode: 200,
      message: 'Your fundraiser has been taken down.',
      fundraiser: toOwnerFundraiserView(row, user.username ?? null),
    }
  } catch (error) {
    return fundraiserFailure(
      event,
      error,
      'Failed to take the fundraiser down.',
    )
  }
})
