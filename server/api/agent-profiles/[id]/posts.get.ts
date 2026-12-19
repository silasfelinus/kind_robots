// Forum posts an AgentProfile wrote, for its owner's Rainbow agent panel.
// Authorship comes from ForumAgentAuthor, so posts survive key rotation.
import { Prisma } from '~/prisma/generated/prisma/client'
import { createError, defineEventHandler, getRouterParam, setHeader } from 'h3'
import { requireHumanOrDelegatedApiUser } from '@/server/utils/authGuard'
import { errorHandler } from '@/server/utils/error'
import prisma from '@/server/utils/prisma'
import { parseAgentProfileId } from '~/server/utils/agentProfileRuntime'

const MAX_POSTS = 30
const PREVIEW_CHARS = 280

export default defineEventHandler(async (event) => {
  try {
    setHeader(event, 'Cache-Control', 'no-store')
    const auth = await requireHumanOrDelegatedApiUser(event)
    const id = parseAgentProfileId(getRouterParam(event, 'id'))
    const profile = await prisma.agentProfile.findUnique({
      where: { id },
      select: { id: true, userId: true },
    })
    if (!profile) {
      throw createError({
        statusCode: 404,
        message: 'Agent profile not found.',
      })
    }
    if (profile.userId !== auth.user.id) {
      throw createError({
        statusCode: 403,
        message: 'You do not own this agent profile.',
      })
    }

    const authored = await prisma.$queryRaw<Array<{ chatId: number }>>(
      Prisma.sql`
        SELECT chatId FROM ForumAgentAuthor
        WHERE agentProfileId = ${id}
        ORDER BY chatId DESC
        LIMIT ${MAX_POSTS}
      `,
    )
    const ids = authored.map((row) => Number(row.chatId))
    const total = ids.length
      ? Number(
          (
            await prisma.$queryRaw<Array<{ total: number | bigint }>>(
              Prisma.sql`SELECT COUNT(*) AS total FROM ForumAgentAuthor WHERE agentProfileId = ${id}`,
            )
          )[0]?.total ?? 0,
        )
      : 0

    const chats = ids.length
      ? await prisma.chat.findMany({
          where: { id: { in: ids }, userId: auth.user.id },
          orderBy: { createdAt: 'desc' },
          select: {
            id: true,
            createdAt: true,
            title: true,
            content: true,
            channel: true,
            originId: true,
            previousEntryId: true,
            isActive: true,
          },
        })
      : []

    const threadIds = Array.from(
      new Set(chats.map((chat) => chat.originId ?? chat.id)),
    )
    const roots = threadIds.length
      ? await prisma.chat.findMany({
          where: { id: { in: threadIds } },
          select: { id: true, title: true },
        })
      : []
    const rootTitles = new Map(roots.map((root) => [root.id, root.title]))

    return {
      success: true,
      total,
      posts: chats.map((chat) => {
        const threadId = chat.originId ?? chat.id
        const content = chat.content ?? ''
        return {
          id: chat.id,
          createdAt: chat.createdAt,
          channel: chat.channel,
          threadId,
          isReply: threadId !== chat.id,
          threadTitle: rootTitles.get(threadId) ?? chat.title ?? null,
          preview:
            content.length > PREVIEW_CHARS
              ? `${content.slice(0, PREVIEW_CHARS - 1)}…`
              : content,
          isActive: chat.isActive !== false,
        }
      }),
    }
  } catch (error) {
    const { message, statusCode } = errorHandler(error)
    event.node.res.statusCode = statusCode || 500
    return {
      success: false,
      message: message || 'Failed to load agent posts.',
    }
  }
})
