import { createError, defineEventHandler, readBody } from 'h3'
import prisma from '~/server/utils/prisma'
import { requireHumanApiUser } from '~/server/utils/authGuard'
import { buildDeepheartDeckReview } from '~/utils/deepheart/deckReview'

export default defineEventHandler(async (event) => {
  const auth = await requireHumanApiUser(event)
  if (!auth.isAdmin || auth.user.isGuest)
    throw createError({
      statusCode: 403,
      statusMessage: 'Admin access required.',
    })
  const review = buildDeepheartDeckReview(await readBody(event))
  if (!review)
    throw createError({
      statusCode: 400,
      statusMessage: 'Choose a valid review target and enter a note.',
    })
  const owner = await prisma.user.findUnique({
    where: { id: 1 },
    select: { id: true, isActive: true },
  })
  if (!owner?.isActive)
    throw createError({
      statusCode: 503,
      statusMessage: 'Conductor account unavailable.',
    })
  const todo = await prisma.todo.create({
    data: {
      title: review.title,
      description:
        review.description + '\n\nSubmitted by admin #' + auth.user.id,
      userId: owner.id,
      category: 'AGENT',
      priority: 'NORMAL',
      status: 'OPEN',
    },
    select: { id: true },
  })
  event.node.res.statusCode = 201
  return { success: true, data: todo }
})
