import { defineEventHandler, createError, readBody } from 'h3'
import prisma from '../../utils/prisma'
import { errorHandler } from '../../utils/error'
import { toSessionUser } from '../../utils/sessionUser'
import { buildSelfServiceUserPatch } from '../../utils/userSelfPatch'
import { validateApiKey } from '../../utils/validateKey'

export default defineEventHandler(async (event) => {
  try {
    const userId = Number(event.context.params?.id)
    if (!Number.isInteger(userId) || userId <= 0) {
      throw createError({ statusCode: 400, message: 'Invalid User ID' })
    }

    const { isValid, user } = await validateApiKey(event)
    if (!isValid || user?.id !== userId) {
      throw createError({
        statusCode: 403,
        message: 'You do not have permission to update this user.',
      })
    }

    const body = await readBody<Record<string, unknown>>(event)
    if (!body || Object.keys(body).length === 0) {
      throw createError({ statusCode: 400, message: 'No data provided.' })
    }

    const updateData = buildSelfServiceUserPatch(body)

    const row = await prisma.user.update({
      where: { id: userId },
      data: updateData,
      include: { UserRoles: { select: { role: true } } },
    })

    const data = toSessionUser(row)

    event.node.res.statusCode = 200
    return { success: true, message: 'User updated.', data }
  } catch (err) {
    const handled = errorHandler(err)
    event.node.res.statusCode = handled.statusCode || 500
    return {
      success: false,
      message: handled.message || 'Update failed.',
      statusCode: handled.statusCode || 500,
    }
  }
})
