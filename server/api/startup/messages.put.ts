// /server/api/startup/messages.put.ts
import { createError, defineEventHandler, readBody } from 'h3'
import prisma from '@/server/utils/prisma'
import { requireAdminApiUser } from '@/server/utils/authGuard'
import {
  invalidateStartupBootConfig,
  isDeckKey,
  startupFailure,
} from '@/server/utils/startupManager'
import { LOADING_MESSAGE_MAX } from '@/utils/startupManager'

const DECK_MAX = 400

type DeckBody = {
  gameKey?: unknown
  messages?: Array<{ text?: unknown; enabled?: unknown }> | null
}

export default defineEventHandler(async (event) => {
  try {
    await requireAdminApiUser(event)
    const body = ((await readBody(event)) ?? {}) as DeckBody
    if (!isDeckKey(body.gameKey)) {
      throw createError({ statusCode: 400, message: 'Unknown deck.' })
    }
    const gameKey = body.gameKey

    if (body.messages === null) {
      await prisma.loadingMessage.deleteMany({ where: { gameKey } })
      invalidateStartupBootConfig()
      return { success: true, data: { gameKey, messages: [] } }
    }

    if (!Array.isArray(body.messages) || body.messages.length > DECK_MAX) {
      throw createError({
        statusCode: 400,
        message: `A deck holds 1 to ${DECK_MAX} messages.`,
      })
    }

    const rows = body.messages
      .map((message, index) => ({
        gameKey,
        text: typeof message?.text === 'string' ? message.text.trim() : '',
        enabled: message?.enabled !== false,
        sortOrder: index,
      }))
      .filter((row) => row.text)

    if (!rows.length) {
      throw createError({
        statusCode: 400,
        message: 'Keep at least one message, or reset the deck to its default.',
      })
    }
    if (rows.some((row) => row.text.length > LOADING_MESSAGE_MAX)) {
      throw createError({
        statusCode: 400,
        message: `Each message is at most ${LOADING_MESSAGE_MAX} characters.`,
      })
    }

    const saved = await prisma.$transaction(async (tx) => {
      await tx.loadingMessage.deleteMany({ where: { gameKey } })
      await tx.loadingMessage.createMany({ data: rows })
      return tx.loadingMessage.findMany({
        where: { gameKey },
        orderBy: [{ sortOrder: 'asc' }, { id: 'asc' }],
      })
    })

    invalidateStartupBootConfig()
    return {
      success: true,
      data: {
        gameKey,
        messages: saved.map((message) => ({
          id: message.id,
          gameKey: message.gameKey,
          text: message.text,
          enabled: message.enabled,
          sortOrder: message.sortOrder,
        })),
      },
    }
  } catch (error) {
    return startupFailure(event, error, 'Failed to save the deck.')
  }
})
