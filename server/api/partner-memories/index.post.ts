// POST /api/partner-memories — add a memory by hand from the memory panel.
// Body: { threadId, content, kind?, importance? }.
import {
  createError,
  defineEventHandler,
  readBody,
  setResponseHeader,
} from 'h3'
import prisma from '@/server/utils/prisma'
import { errorHandler } from '@/server/utils/error'
import {
  findOwnThread,
  requireChatFriendUser,
} from '@/server/utils/chatFriendService'
import { publicMemory } from '@/server/utils/chatFriendMemoryService'
import {
  CHAT_MEMORY_MAX_ACTIVE,
  parseMemoryInput,
} from '@/utils/chatFriendMemory'

export default defineEventHandler(async (event) => {
  setResponseHeader(event, 'Cache-Control', 'private, no-store')
  try {
    const auth = await requireChatFriendUser(event)
    const body = (await readBody(event)) as Record<string, unknown> | null
    const thread = await findOwnThread(auth, Number(body?.threadId))
    if (!thread)
      throw createError({ statusCode: 404, message: 'Chat not found.' })
    const input = parseMemoryInput(body)
    if (!input)
      throw createError({
        statusCode: 400,
        message:
          'A memory needs a few words, under 240 characters, and no passwords or numbers.',
      })
    const count = await prisma.partnerMemory.count({
      where: {
        userId: auth.user.id,
        partnerKey: thread.partnerKey,
        isActive: true,
      },
    })
    if (count >= CHAT_MEMORY_MAX_ACTIVE)
      throw createError({
        statusCode: 409,
        message:
          'This partner already remembers a lot. Forget something first.',
      })
    const memory = await prisma.partnerMemory.create({
      data: {
        userId: auth.user.id,
        partnerKey: thread.partnerKey,
        botId: thread.botId,
        characterId: thread.characterId,
        kind: input.kind,
        content: input.content,
        importance: input.importance,
        sourceThreadId: thread.id,
      },
    })
    event.node.res.statusCode = 201
    return {
      success: true,
      data: { memory: publicMemory(memory) },
      statusCode: 201,
    }
  } catch (error) {
    const handled = errorHandler(error)
    event.node.res.statusCode = handled.statusCode || 500
    return {
      success: false,
      message: handled.message || 'Could not save the memory.',
      statusCode: event.node.res.statusCode,
    }
  }
})
