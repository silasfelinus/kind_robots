import {
  createError,
  defineEventHandler,
  getRouterParam,
  readBody,
  setResponseHeader,
} from 'h3'
import prisma from '@/server/utils/prisma'
import { errorHandler } from '@/server/utils/error'
import {
  findOwnThread,
  loadChatPartner,
  requireChatFriendUser,
  threadPartnerRef,
} from '@/server/utils/chatFriendService'
import { projectForChatThread } from '@/server/utils/chatThreadProject'
import { parseChatThreadMetadata } from '@/utils/chatThreadProject'

export default defineEventHandler(async (event) => {
  setResponseHeader(event, 'Cache-Control', 'private, no-store')
  try {
    const auth = await requireChatFriendUser(event)
    const thread = await findOwnThread(
      auth,
      Number(getRouterParam(event, 'id')),
    )
    const ref = thread ? threadPartnerRef(thread) : null
    if (!thread || !ref || !(await loadChatPartner(auth, ref.kind, ref.id)))
      throw createError({ statusCode: 404, message: 'Chat not found.' })
    const updates = parseChatThreadMetadata(await readBody(event))
    if (!updates)
      throw createError({
        statusCode: 400,
        message: 'Choose a valid name or project.',
      })
    const projectId =
      updates.projectSlug === undefined
        ? undefined
        : await projectForChatThread(auth, updates.projectSlug)
    const changes = {
      ...(updates.title !== undefined && updates.title !== thread.title
        ? { title: updates.title, titleJobId: null }
        : {}),
      ...(projectId !== undefined && projectId !== thread.projectId
        ? { projectId }
        : {}),
    }
    if (Object.keys(changes).length === 0)
      return { success: true, data: { id: thread.id }, statusCode: 200 }
    const { count } = await prisma.chatThread.updateMany({
      where: { id: thread.id, userId: auth.user.id },
      data: changes,
    })
    if (count !== 1)
      throw createError({ statusCode: 404, message: 'Chat not found.' })
    return { success: true, data: { id: thread.id }, statusCode: 200 }
  } catch (error) {
    const handled = errorHandler(error)
    event.node.res.statusCode = handled.statusCode || 500
    return {
      success: false,
      message: handled.message || 'Could not update the chat.',
      statusCode: event.node.res.statusCode,
    }
  }
})
