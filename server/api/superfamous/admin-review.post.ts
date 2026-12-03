import { createError, defineEventHandler, readBody } from 'h3'
import prisma from '~/server/utils/prisma'
import { errorHandler } from '~/server/utils/error'
import { requireHumanApiUser } from '~/server/utils/authGuard'
import { buildSfReview } from '~/utils/superfamous/review'

export default defineEventHandler(async (event) => {
  try {
    const auth = await requireHumanApiUser(event)
    if (!auth.isAdmin || auth.user.isGuest)
      throw createError({
        statusCode: 403,
        message: 'The Superfamous deck console is admin only.',
      })
    const review = buildSfReview(await readBody(event))
    if (!review) {
      throw createError({
        statusCode: 400,
        message: 'Choose a character and role, then enter a note.',
      })
    }

    // Same path as the Slime City and Villain Tactics reviews: Conductor
    // fetch_todos.py reads the bootstrap account, so notes stay private.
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
