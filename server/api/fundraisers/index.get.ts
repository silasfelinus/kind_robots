// /server/api/fundraisers/index.get.ts
//
// Public list of approved community fundraisers for Rainbow Butterflies.
import { defineEventHandler, getQuery, setHeader } from 'h3'
import prisma from '@/server/utils/prisma'
import {
  fundraiserFailure,
  fundraiserSelect,
  toPublicFundraiserView,
  usernamesFor,
} from '@/server/utils/fundraisers'
import { FUNDRAISER_CAUSES } from '@/utils/fundraiserContract'

export default defineEventHandler(async (event) => {
  try {
    setHeader(event, 'Cache-Control', 'public, max-age=30')
    const query = getQuery(event)
    const cause = FUNDRAISER_CAUSES.find((entry) => entry.key === query.cause)
    const rows = await prisma.fundraiser.findMany({
      where: { status: 'approved', ...(cause ? { cause: cause.key } : {}) },
      orderBy: { approvedAt: 'desc' },
      take: 60,
      select: fundraiserSelect,
    })
    const names = await usernamesFor(rows.map((row) => row.userId))
    return {
      success: true,
      statusCode: 200,
      fundraisers: rows.map((row) =>
        toPublicFundraiserView(row, names.get(row.userId) ?? null),
      ),
    }
  } catch (error) {
    return fundraiserFailure(event, error, 'Failed to load fundraisers.')
  }
})
