import { createError, defineEventHandler, setHeader } from 'h3'
import prisma from '~/server/utils/prisma'
import { requireHumanApiUser } from '~/server/utils/authGuard'
import { reviewAllowed } from '~/server/utils/checkmateChaosReview'
import {
  REVIEW_PREFIX,
  reviewReceipts,
} from '~/utils/checkmateChaos/adminReview'

export default defineEventHandler(async (event) => {
  setHeader(event, 'Cache-Control', 'private, no-store')
  const auth = await requireHumanApiUser(event)
  if (!reviewAllowed(auth))
    throw createError({
      statusCode: 403,
      statusMessage: 'Admin access required.',
    })
  const rows = await prisma.todo.findMany({
    where: {
      userId: 1,
      category: 'AGENT',
      title: { startsWith: REVIEW_PREFIX },
    },
    select: { id: true, title: true, status: true },
  })
  return { success: true, data: reviewReceipts(rows) }
})
