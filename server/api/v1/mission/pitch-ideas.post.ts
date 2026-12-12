import { defineEventHandler, readBody } from 'h3'
import { errorHandler } from '@/server/utils/error'
import {
  assertPitchIdeaRateLimit,
  hasVaultKey,
  parsePitchIdeaBody,
  recordPitchIdea,
} from '@/server/utils/missionPitchIdeas'

export default defineEventHandler(async (event) => {
  try {
    assertPitchIdeaRateLimit(event)
    const input = parsePitchIdeaBody(await readBody<unknown>(event))
    const data = await recordPitchIdea(input, hasVaultKey(event))

    event.node.res.statusCode = 201
    return {
      success: true,
      data,
      message: 'Pitch idea received.',
      statusCode: 201,
    }
  } catch (error) {
    const handled = errorHandler(error)
    event.node.res.statusCode = handled.statusCode || 500
    return {
      success: false,
      data: null,
      message: handled.message,
      statusCode: event.node.res.statusCode,
    }
  }
})
