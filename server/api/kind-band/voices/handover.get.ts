import { createError, defineEventHandler, getQuery, setHeader } from 'h3'
import { errorHandler } from '~/server/utils/error'
import {
  assertTakeFile,
  assertVoiceLine,
  handoverIsValid,
  listTakes,
  readTake,
} from '~/server/utils/namVoiceTakes'

export default defineEventHandler(async (event) => {
  try {
    const { exp, sig, line, file } = getQuery(event)
    if (!handoverIsValid(exp, sig))
      throw createError({
        statusCode: 403,
        message: 'This link has run out. Make a new one on the voices page.',
      })
    setHeader(event, 'Cache-Control', 'private, no-store')
    setHeader(event, 'X-Content-Type-Options', 'nosniff')
    setHeader(event, 'X-Robots-Tag', 'noindex')
    if (line === undefined)
      return {
        success: true,
        statusCode: 200,
        message: 'Add line and file to this address for one recording.',
        data: { takes: await listTakes() },
      }
    const { bytes, type } = await readTake(
      assertVoiceLine(line),
      assertTakeFile(file),
    )
    setHeader(event, 'Content-Type', type)
    return bytes
  } catch (error) {
    const handled = errorHandler(error)
    event.node.res.statusCode = handled.statusCode || 500
    return handled
  }
})
