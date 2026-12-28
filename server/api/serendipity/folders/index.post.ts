// POST /api/serendipity/folders — stops or resumes reading one drive, keeps a
// companion out of it, or gives and ends full access to a folder
// (serendipity/t-067). A signed-in administrator only: no key, agent or
// delegated credential can widen what she may do.
import {
  createError,
  defineEventHandler,
  readBody,
  setResponseHeader,
} from 'h3'
import { requireVoiceSettingUser } from '@/server/utils/characterVoiceSettings'
import { errorHandler } from '@/server/utils/error'
import {
  chooseFolder,
  folderHosts,
  parseFolderChoice,
} from '@/server/utils/serendipityHost'

export default defineEventHandler(async (event) => {
  setResponseHeader(event, 'Cache-Control', 'private, no-store')
  try {
    const auth = await requireVoiceSettingUser(event)
    if (!auth.isAdmin)
      throw createError({ statusCode: 403, message: 'Admin access required.' })
    const choice = parseFolderChoice(await readBody(event))
    await chooseFolder(auth.user.id, choice)
    return {
      success: true,
      data: {
        userId: auth.user.id,
        hosts: await folderHosts(auth.user.id),
      },
    }
  } catch (error) {
    const handled = errorHandler(error)
    event.node.res.statusCode = handled.statusCode || 500
    return {
      success: false,
      message: [403, 409].includes(handled.statusCode ?? 0)
        ? handled.message
        : 'That choice wasn’t saved. Try again.',
    }
  }
})
