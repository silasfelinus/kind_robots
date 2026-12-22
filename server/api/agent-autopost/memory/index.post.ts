// POST /api/agent-autopost/memory — give one cast member something to
// remember. Notes are pinned, so the character always has them in mind.
import {
  createError,
  defineEventHandler,
  readBody,
  setResponseHeader,
} from 'h3'
import prisma from '../../../utils/prisma'
import { errorHandler } from '../../../utils/error'
import { requireAdminApiUser } from '../../../utils/authGuard'
import { requireAgentAutoPostConfig } from '../../../utils/agentAutoPostCast'
import { cleanAgentAutoPostMemory } from '~/utils/agentAutoPostCast'

export default defineEventHandler(async (event) => {
  try {
    const auth = await requireAdminApiUser(event)
    setResponseHeader(event, 'Cache-Control', 'private, no-store')
    const body = await readBody<Record<string, unknown> | null>(event)
    const content = cleanAgentAutoPostMemory(body?.content)
    const characterId = Number(body?.characterId)
    const config = await requireAgentAutoPostConfig(auth.user.id)
    const member = Number.isSafeInteger(characterId)
      ? await prisma.agentAutoPostCast.findFirst({
          where: { autoPostId: config.id, characterId },
          select: { id: true },
        })
      : null
    if (!content || !member) {
      throw createError({
        statusCode: 400,
        message: 'Write what this character should remember.',
      })
    }
    const saved = await prisma.agentAutoPostMemory.create({
      data: {
        autoPostId: config.id,
        characterId,
        kind: 'NOTE',
        content,
        pinned: true,
      },
      select: { id: true },
    })
    event.node.res.statusCode = 201
    return { success: true, data: saved, statusCode: 201 }
  } catch (error) {
    const handled = errorHandler(error)
    const statusCode = handled.statusCode || 500
    event.node.res.statusCode = statusCode
    return {
      success: false,
      message: handled.message || 'Failed to save the memory.',
      statusCode,
    }
  }
})
