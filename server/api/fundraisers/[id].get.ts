// /server/api/fundraisers/[id].get.ts
//
// One fundraiser. Anyone can read an approved one; the person who posted it
// can also read it while it waits for review or after it is paused.
import { createError, defineEventHandler } from 'h3'
import prisma from '@/server/utils/prisma'
import { getOptionalApiUser } from '@/server/utils/authGuard'
import {
  fundraiserFailure,
  fundraiserSelect,
  noStore,
  parseFundraiserId,
  toOwnerFundraiserView,
  toPublicFundraiserView,
  usernamesFor,
} from '@/server/utils/fundraisers'

export default defineEventHandler(async (event) => {
  try {
    noStore(event)
    const id = parseFundraiserId(event)
    const row = await prisma.fundraiser.findUnique({
      where: { id },
      select: fundraiserSelect,
    })
    const auth = row ? await getOptionalApiUser(event).catch(() => null) : null
    const isOwner =
      !!row &&
      !!auth &&
      auth.kind !== 'agent-credential' &&
      auth.user.id === row.userId
    if (!row || (row.status !== 'approved' && !isOwner)) {
      throw createError({ statusCode: 404, message: 'Fundraiser not found.' })
    }
    const names = await usernamesFor([row.userId])
    const organizer = names.get(row.userId) ?? null
    return {
      success: true,
      statusCode: 200,
      fundraiser: isOwner
        ? toOwnerFundraiserView(row, organizer)
        : toPublicFundraiserView(row, organizer),
    }
  } catch (error) {
    return fundraiserFailure(event, error, 'Failed to load the fundraiser.')
  }
})
