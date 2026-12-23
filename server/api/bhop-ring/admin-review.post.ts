import { createError, defineEventHandler, readBody } from 'h3'
import prisma from '~/server/utils/prisma'
import { errorHandler } from '~/server/utils/error'
import { requireHumanApiUser } from '~/server/utils/authGuard'
import { userHasRole } from '~/server/utils/authUser'
import { buildBhopReview } from '~/utils/bhopRing/review'

export default defineEventHandler(async (event) => {
  try {
    const auth = await requireHumanApiUser(event)
    if (
      auth.user.isGuest ||
      (!auth.isAdmin && !userHasRole(auth.user, 'FAMILY'))
    )
      throw createError({
        statusCode: 403,
        message: 'The Bhop Ring workshop is for admins and family.',
      })
    const review = buildBhopReview(await readBody(event))
    if (!review)
      throw createError({
        statusCode: 400,
        message: 'Choose an enemy or the whole game, and write a note.',
      })

    // Conductor's fetch_todos.py reads the bootstrap account's Todos.
    const owner = await prisma.user.findUnique({
      where: { id: 1 },
      select: { id: true, isActive: true },
    })
    if (!owner?.isActive)
      throw createError({
        statusCode: 503,
        message: 'The Conductor Todo account is unavailable.',
      })

    const role = auth.isAdmin ? 'admin' : 'family member'
    const todo = await prisma.todo.create({
      data: {
        title: review.title,
        description: `${review.description}\n\nSubmitted by ${role} #${auth.user.id}`,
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
