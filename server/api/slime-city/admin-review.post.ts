import { createError, defineEventHandler, readBody } from 'h3'
import prisma from '~/server/utils/prisma'
import { errorHandler } from '~/server/utils/error'
import { requireSlimeCityPreviewUser } from '~/server/utils/slimeCityProgress'
import { buildSlimeReview } from '~/utils/slimeCity/adminReview'

export default defineEventHandler(async (event) => {
  try {
    const auth = await requireSlimeCityPreviewUser(event)
    const review = buildSlimeReview(await readBody(event))
    if (!review) {
      throw createError({
        statusCode: 400,
        message: 'Select a valid card and evolution and enter a review note.',
      })
    }

    // Conductor fetch_todos.py reads Silas's bootstrap account (user 1).
    // Keep the note account-private rather than posting it to public GitHub
    // or associating it with a potentially shared Project workspace.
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
