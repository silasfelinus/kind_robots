import {
  createError,
  defineEventHandler,
  readBody,
  setResponseHeader,
} from 'h3'
import { requireVoiceSettingUser } from '@/server/utils/characterVoiceSettings'
import { viewerShowsMature } from '@/server/utils/contentAccess'
import { errorHandler } from '@/server/utils/error'
import { privateVideoInput } from '@/utils/serendipityVideo'

type VideoGenerateResponse = {
  success: boolean
  message: string
  statusCode: number
  data?: { jobId: number; status: string }
}

export default defineEventHandler(async (event) => {
  setResponseHeader(event, 'Cache-Control', 'private, no-store')
  try {
    const auth = await requireVoiceSettingUser(event)
    let input: ReturnType<typeof privateVideoInput>
    try {
      input = privateVideoInput(await readBody(event))
    } catch {
      throw createError({
        statusCode: 400,
        message: 'Invalid private video request.',
      })
    }
    if (input.isMature && !viewerShowsMature(auth.user))
      throw createError({
        statusCode: 403,
        message: 'Mature generation unavailable.',
      })
    return await event.$fetch<VideoGenerateResponse, string>(
      '/api/video/generate',
      {
        method: 'POST',
        body: input,
      },
    )
  } catch (error: unknown) {
    const handled = errorHandler(error)
    event.node.res.statusCode = handled.statusCode || 500
    return {
      success: false,
      statusCode: event.node.res.statusCode,
      message: 'Private video request could not be confirmed.',
    }
  }
})
