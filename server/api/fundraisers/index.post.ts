// /server/api/fundraisers/index.post.ts
//
// Post a new community fundraiser. It always starts as pending: nothing is
// public until an administrator approves it. Agent credentials cannot post.
import { createError, defineEventHandler, readBody } from 'h3'
import prisma from '@/server/utils/prisma'
import { requireHumanOrDelegatedApiUser } from '@/server/utils/authGuard'
import {
  fundraiserFailure,
  fundraiserSelect,
  noStore,
  toOwnerFundraiserView,
} from '@/server/utils/fundraisers'
import {
  FUNDRAISER_LIMITS,
  FUNDRAISER_OPEN_STATUSES,
  cleanFundraiserInput,
} from '@/utils/fundraiserContract'

export default defineEventHandler(async (event) => {
  try {
    noStore(event)
    const { user } = await requireHumanOrDelegatedApiUser(event)
    const input = cleanFundraiserInput(await readBody(event))
    const open = await prisma.fundraiser.count({
      where: { userId: user.id, status: { in: FUNDRAISER_OPEN_STATUSES } },
    })
    if (open >= FUNDRAISER_LIMITS.openPerUser) {
      throw createError({
        statusCode: 429,
        message: `You already have ${open} fundraisers waiting for review. Please wait for those first.`,
      })
    }
    const duplicate = await prisma.fundraiser.findFirst({
      where: {
        donationUrl: input.donationUrl,
        status: { in: ['pending', 'changes_requested', 'approved', 'hidden'] },
      },
      select: { id: true },
    })
    if (duplicate) {
      throw createError({
        statusCode: 409,
        message: 'Someone has already posted this fundraiser.',
      })
    }
    const row = await prisma.fundraiser.create({
      data: { ...input, userId: user.id, status: 'pending' },
      select: fundraiserSelect,
    })
    event.node.res.statusCode = 201
    return {
      success: true,
      statusCode: 201,
      message: 'Thanks! Your fundraiser is waiting for review.',
      fundraiser: toOwnerFundraiserView(row, user.username ?? null),
    }
  } catch (error) {
    return fundraiserFailure(event, error, 'Failed to post the fundraiser.')
  }
})
