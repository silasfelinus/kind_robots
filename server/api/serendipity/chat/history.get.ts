import {
  createError,
  defineEventHandler,
  getQuery,
  setResponseHeader,
} from 'h3'
import prisma from '@/server/utils/prisma'
import { errorHandler } from '@/server/utils/error'
import { requireVoiceSettingUser } from '@/server/utils/characterVoiceSettings'
import { viewerShowsMature } from '@/server/utils/contentAccess'
import { parseStoredTextJobRequest } from '@/server/utils/textJobContract'
import { withoutReasoning } from '@/utils/replyReasoning'
import {
  SERENDIPITY_CHAT_PREFIX,
  SERENDIPITY_MATURE_CHAT_PREFIX,
} from '@/utils/serendipityChatPreset'

const PAGE = 20

export default defineEventHandler(async (event) => {
  setResponseHeader(event, 'Cache-Control', 'private, no-store')
  try {
    const auth = await requireVoiceSettingUser(event)
    const { before } = getQuery(event)
    if (
      before !== undefined &&
      (typeof before !== 'string' ||
        !/^[1-9][0-9]{0,9}$/.test(before) ||
        Number(before) > 2147483647)
    )
      throw createError({ statusCode: 400, message: 'Invalid history cursor.' })
    const rows = await prisma.textJob.findMany({
      where: {
        userId: auth.user.id,
        idempotencyKey: { startsWith: SERENDIPITY_CHAT_PREFIX },
        ...(viewerShowsMature(auth.user)
          ? {}
          : {
              NOT: {
                idempotencyKey: { startsWith: SERENDIPITY_MATURE_CHAT_PREFIX },
              },
            }),
        ...(before === undefined ? {} : { id: { lt: Number(before) } }),
        status: { in: ['DONE', 'FAILED', 'CANCELLED'] },
      },
      select: {
        id: true,
        idempotencyKey: true,
        createdAt: true,
        status: true,
        request: true,
        result: true,
      },
      orderBy: { id: 'desc' },
      take: PAGE + 1,
    })
    const page = rows.slice(0, PAGE)
    const turns = page.flatMap((row) => {
      let message: string | undefined
      try {
        message = parseStoredTextJobRequest(row.request).messages.findLast(
          (entry) => entry.role === 'user',
        )?.content
      } catch {
        return []
      }
      if (!message) return []
      let reply: string | null = null
      if (row.status === 'DONE' && row.result) {
        try {
          const result: unknown = JSON.parse(row.result)
          if (
            result &&
            typeof result === 'object' &&
            'text' in result &&
            typeof result.text === 'string'
          )
            reply = withoutReasoning(result.text).trim() || null
        } catch {
          // Invalid results are not shown; never expose a raw receipt.
        }
      }
      return [
        {
          id: row.id,
          mode: row.idempotencyKey?.startsWith(SERENDIPITY_MATURE_CHAT_PREFIX)
            ? 'mature'
            : 'standard',
          createdAt: row.createdAt,
          status: row.status,
          message,
          reply,
        },
      ]
    })
    return {
      success: true,
      data: {
        turns,
        nextBefore: rows.length > PAGE ? (page.at(-1)?.id ?? null) : null,
      },
    }
  } catch (error) {
    const handled = errorHandler(error)
    event.node.res.statusCode = handled.statusCode || 500
    return {
      success: false,
      message: handled.message || 'Could not load quick-chat history.',
      statusCode: event.node.res.statusCode,
    }
  }
})
