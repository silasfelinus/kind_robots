import {
  createError,
  defineEventHandler,
  getHeader,
  readMultipartFormData,
} from 'h3'
import { requireAdminApiUser } from '~/server/utils/authGuard'
import { errorHandler } from '~/server/utils/error'
import { assertVoiceLine, saveTake } from '~/server/utils/namVoiceTakes'
import { TAKE_LIMIT_BYTES } from '~/utils/kindBand/nam/takes'

export default defineEventHandler(async (event) => {
  try {
    await requireAdminApiUser(event)
    if (
      Number(getHeader(event, 'content-length') || 0) >
      TAKE_LIMIT_BYTES + 64 * 1024
    )
      throw createError({
        statusCode: 413,
        message: 'That recording is too long.',
      })
    const form = await readMultipartFormData(event)
    const field = (name: string) => form?.find((part) => part.name === name)
    const line = assertVoiceLine(field('line')?.data.toString('utf8'))
    const audio = field('audio')
    if (!audio)
      throw createError({ statusCode: 400, message: 'No recording was sent.' })
    return {
      success: true,
      statusCode: 201,
      message: 'Recording kept.',
      data: { line, takes: await saveTake(line, audio.type, audio.data) },
    }
  } catch (error) {
    const handled = errorHandler(error)
    event.node.res.statusCode = handled.statusCode || 500
    return handled
  }
})
