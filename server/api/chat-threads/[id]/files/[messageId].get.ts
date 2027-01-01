// GET /api/chat-threads/:id/files/:messageId — downloads the file sent with one
// of the viewer's own texts. Always a download, never a page the browser opens.
// A mature one is hidden while mature content is off.
import {
  createError,
  defineEventHandler,
  getRouterParam,
  setResponseHeader,
  setResponseHeaders,
} from 'h3'
import prisma from '@/server/utils/prisma'
import { errorHandler } from '@/server/utils/error'
import { readChatFile } from '@/server/utils/chatFileFolder'
import {
  findOwnThread,
  requireChatFriendUser,
} from '@/server/utils/chatFriendService'
import { viewerShowsMature } from '@/server/utils/contentAccess'

export default defineEventHandler(async (event) => {
  setResponseHeader(event, 'Cache-Control', 'private, no-store')
  try {
    const auth = await requireChatFriendUser(event)
    const thread = await findOwnThread(
      auth,
      Number(getRouterParam(event, 'id')),
    )
    const messageId = Number(getRouterParam(event, 'messageId'))
    const file =
      thread && Number.isSafeInteger(messageId)
        ? await prisma.chatMessageAttachment.findFirst({
            where: { messageId, message: { threadId: thread.id } },
            select: { fileName: true, isMature: true, storageKey: true },
          })
        : null
    if (!file || (file.isMature && !viewerShowsMature(auth.user)))
      throw createError({ statusCode: 404, message: 'File not found.' })
    const bytes = await readChatFile(file.storageKey)
    setResponseHeaders(event, {
      'Content-Type': 'application/octet-stream',
      'Content-Disposition': `attachment; filename*=UTF-8''${encodeURIComponent(
        file.fileName,
      ).replace(/['()*]/g, (mark) => `%${mark.charCodeAt(0).toString(16)}`)}`,
      'X-Content-Type-Options': 'nosniff',
      'Content-Security-Policy': "default-src 'none'; sandbox",
    })
    return bytes
  } catch (error) {
    const handled = errorHandler(error)
    event.node.res.statusCode = handled.statusCode || 500
    return {
      success: false,
      message: handled.message || 'Could not download the file.',
      statusCode: event.node.res.statusCode,
    }
  }
})
