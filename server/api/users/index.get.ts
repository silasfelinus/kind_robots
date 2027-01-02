// /server/api/users/index.get.ts
import { defineEventHandler } from 'h3'
import { errorHandler } from '../../utils/error'
import { fetchUsers } from '.'

export default defineEventHandler(async (event) => {
  try {
    const fetchResponse = await fetchUsers()

    if (!fetchResponse.success) {
      const statusCode = fetchResponse.statusCode || 500
      event.node.res.statusCode = statusCode
      return {
        success: false,
        message: fetchResponse.message || 'Failed to fetch users.',
        data: [],
        statusCode,
      }
    }

    const data = Array.isArray(fetchResponse.users) ? fetchResponse.users : []

    return {
      success: true,
      message: fetchResponse.message || 'Users fetched successfully.',
      data,
      statusCode: 200,
    }
  } catch (error) {
    const handledError = errorHandler(error)
    console.error('Failed to fetch users:', handledError.message)
    event.node.res.statusCode = handledError.statusCode || 500
    return {
      success: false,
      message: `Failed to fetch users. Reason: ${handledError.message}`,
      statusCode: handledError.statusCode || 500,
    }
  }
})
