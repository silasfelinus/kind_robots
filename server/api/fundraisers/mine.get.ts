// /server/api/fundraisers/mine.get.ts
//
// Every fundraiser the signed-in person posted, with its review status.
import { defineEventHandler } from 'h3'
import prisma from '@/server/utils/prisma'
import { requireHumanOrDelegatedApiUser } from '@/server/utils/authGuard'
import {
  fundraiserFailure,
  fundraiserSelect,
  noStore,
  toOwnerFundraiserView,
} from '@/server/utils/fundraisers'

export default defineEventHandler(async (event) => {
  try {
    noStore(event)
    const { user } = await requireHumanOrDelegatedApiUser(event)
    const rows = await prisma.fundraiser.findMany({
      where: { userId: user.id },
      orderBy: { updatedAt: 'desc' },
      take: 50,
      select: fundraiserSelect,
    })
    return {
      success: true,
      statusCode: 200,
      fundraisers: rows.map((row) =>
        toOwnerFundraiserView(row, user.username ?? null),
      ),
    }
  } catch (error) {
    return fundraiserFailure(event, error, 'Failed to load your fundraisers.')
  }
})
