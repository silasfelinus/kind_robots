import { createError, defineEventHandler, readBody } from 'h3'
import prisma from '~/server/utils/prisma'
import { errorHandler } from '~/server/utils/error'
import { requireHumanApiUser } from '~/server/utils/authGuard'
import { buildVtReview } from '~/utils/villainTactics/review'

export default defineEventHandler(async (event) => {
  try {
    const auth = await requireHumanApiUser(event)
    if (!auth.isAdmin || auth.user.isGuest)
      throw createError({
        statusCode: 403,
        message: 'The Villain Tactics cast bible is admin only.',
      })
    const review = buildVtReview(await readBody(event))
    if (!review) {
      throw createError({
        statusCode: 400,
        message: 'Choose a valid character or card and enter a review note.',
      })
    }

    // Same path as the Slime City card review: Conductor fetch_todos.py reads
    // Silas's bootstrap account (user 1), so notes stay account-private.
    const owner = await prisma.user.findUnique({
      where: { id: 1 },
      select: { id: true, isActive: true },
    })
    if (!owner?.isActive) {
      throw createError({
        statusCode: 503,
        message: 'The Conductor Todo account is unavailable.',
      })
    }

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
  } catch (error) {
    const handled = errorHandler(error)
    event.node.res.statusCode = handled.statusCode || 500
    return handled
  }
})
