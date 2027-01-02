// /server/api/users/usernames.get.ts
import { defineEventHandler } from 'h3'
import { errorHandler } from '../../utils/error'
import prisma from '../../utils/prisma'
import { queryUsernameList } from '../../utils/publicUserVisibility'

export default defineEventHandler(async (event) => {
  try {
    const data = await queryUsernameList((args) => prisma.user.findMany(args))

    return {
      success: true,
      message: 'Usernames fetched successfully.',
      data,
    }
  } catch (error: unknown) {
    const handledError = errorHandler(error)
    console.error('Failed to fetch usernames:', handledError.message)
    event.node.res.statusCode = handledError.statusCode || 500

    return {
      success: false,
      message: `Failed to fetch usernames. Reason: ${handledError.message}`,
      statusCode: handledError.statusCode || 500,
      data: [],
    }
  }
})
