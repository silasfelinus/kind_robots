// POST /api/serendipity/host/poll — the folder reader on the home computer
// checks in (serendipity/t-067). It says which drives and shares it has and
// which choices it works from. It gets the owner's current choices and any
// waiting question. Admin or server-key credentials only, like the text
// worker; the reader decides on its own computer what it will open.
import {
  createError,
  defineEventHandler,
  readBody,
  setResponseHeader,
} from 'h3'
import { requireMachineUser } from '@/server/utils/authGuard'
import { errorHandler } from '@/server/utils/error'
import { pollHost } from '@/server/utils/serendipityHost'

export default defineEventHandler(async (event) => {
  setResponseHeader(event, 'Cache-Control', 'private, no-store')
  try {
    const auth = await requireMachineUser(event)
    if (!auth.isAdmin && !auth.isServerKey)
      throw createError({
        statusCode: 403,
        message: 'Trusted home computer access required.',
      })
    return {
      success: true,
      data: await pollHost(await readBody(event), auth.user.id),
    }
  } catch (error) {
    const handled = errorHandler(error)
    event.node.res.statusCode = handled.statusCode || 500
    return { success: false, message: 'The folder check-in was refused.' }
  }
})
