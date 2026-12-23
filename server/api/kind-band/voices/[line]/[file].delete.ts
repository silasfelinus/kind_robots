import { defineEventHandler, getRouterParam } from 'h3'
import { requireAdminApiUser } from '~/server/utils/authGuard'
import { errorHandler } from '~/server/utils/error'
import {
  assertTakeFile,
  assertVoiceLine,
  removeTake,
} from '~/server/utils/namVoiceTakes'

export default defineEventHandler(async (event) => {
  try {
    await requireAdminApiUser(event)
    const line = assertVoiceLine(getRouterParam(event, 'line'))
    const file = assertTakeFile(getRouterParam(event, 'file'))
    return {
      success: true,
      statusCode: 200,
      message: 'Recording deleted.',
      data: { line, takes: await removeTake(line, file) },
    }
  } catch (error) {
    const handled = errorHandler(error)
    event.node.res.statusCode = handled.statusCode || 500
    return handled
  }
})
