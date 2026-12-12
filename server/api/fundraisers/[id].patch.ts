// /server/api/fundraisers/[id].patch.ts
//
// The person who posted a fundraiser can edit it. Any edit sends it back to
// review, so a live fundraiser goes offline until an administrator approves
// the new version.
import { createError, defineEventHandler, readBody } from 'h3'
import prisma from '@/server/utils/prisma'
import { requireHumanOrDelegatedApiUser } from '@/server/utils/authGuard'
import {
  fundraiserFailure,
  fundraiserSelect,
  noStore,
  parseFundraiserId,
  toOwnerFundraiserView,
} from '@/server/utils/fundraisers'
import {
  cleanFundraiserInput,
  editableStatus,
} from '@/utils/fundraiserContract'

export default defineEventHandler(async (event) => {
  try {
    noStore(event)
    const { user } = await requireHumanOrDelegatedApiUser(event)
    const id = parseFundraiserId(event)
    const input = cleanFundraiserInput(await readBody(event))
    const existing = await prisma.fundraiser.findUnique({
      where: { id },
      select: { id: true, userId: true, status: true },
    })
    if (!existing || existing.userId !== user.id) {
      throw createError({ statusCode: 404, message: 'Fundraiser not found.' })
    }
    if (!editableStatus(existing.status)) {
      throw createError({
        statusCode: 409,
        message: 'This fundraiser can no longer be edited.',
      })
    }
    const duplicate = await prisma.fundraiser.findFirst({
      where: {
        id: { not: id },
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
    const row = await prisma.fundraiser.update({
      where: { id },
      data: {
        ...input,
        status: 'pending',
        submittedAt: new Date(),
        approvedAt: null,
      },
      select: fundraiserSelect,
    })
    return {
      success: true,
      statusCode: 200,
      message: 'Saved. Your changes are waiting for review.',
      fundraiser: toOwnerFundraiserView(row, user.username ?? null),
    }
  } catch (error) {
    return fundraiserFailure(event, error, 'Failed to save the fundraiser.')
  }
})
