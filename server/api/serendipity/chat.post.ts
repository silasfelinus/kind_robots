import {
  createError,
  defineEventHandler,
  readBody,
  setResponseHeader,
} from 'h3'
import prisma from '@/server/utils/prisma'
import { errorHandler } from '@/server/utils/error'
import { requireVoiceSettingUser } from '@/server/utils/characterVoiceSettings'
import { viewerShowsMature } from '@/server/utils/contentAccess'
import { serendipityChatModels } from '@/server/utils/serendipityChatModels'
import { answerQuickToolQuestion } from '@/server/utils/serendipityChatTools'
import { publicChatTurn } from '@/server/utils/serendipityChatTurn'
import { SERENDIPITY_CHAT_WAIT_MS } from '@/utils/serendipityChatReceipt'
import {
  parseTextJobEnqueue,
  textJobDefaultsFromEnv,
} from '@/server/utils/textJobContract'
import {
  chatPresetRequest,
  replyTokenBudget,
  SERENDIPITY_CHAT_PREFIX,
  SERENDIPITY_CHAT_PRESETS,
} from '@/utils/serendipityChatPreset'

export default defineEventHandler(async (event) => {
  setResponseHeader(event, 'Cache-Control', 'private, no-store')
  try {
    const auth = await requireVoiceSettingUser(event)
    const eligible = viewerShowsMature(auth.user)
    let input: ReturnType<typeof chatPresetRequest>
    try {
      input = chatPresetRequest(await readBody(event))
    } catch {
      throw createError({ statusCode: 400, message: 'Invalid chat request.' })
    }
    if (input.mode === 'mature' && !eligible)
      throw createError({ statusCode: 403, message: 'Chat mode unavailable.' })
    const models = await serendipityChatModels(eligible)
    const model = models[input.mode]
    if (!model)
      throw createError({
        statusCode: 503,
        message: 'No verified local model configured for this chat mode.',
      })
    const key = SERENDIPITY_CHAT_PREFIX + input.mode + ':' + input.requestId
    const now = new Date()
    const parsed = parseTextJobEnqueue(
      {
        provider: 'ollama',
        model,
        messages: [
          {
            role: 'system',
            content: SERENDIPITY_CHAT_PRESETS[input.mode].system,
          },
          { role: 'user', content: input.message },
        ],
        format: 'text',
        maxTokens: replyTokenBudget(model, 256),
        maxAttempts: 3,
        priority: 100,
        deadlineAt: new Date(
          now.getTime() + SERENDIPITY_CHAT_WAIT_MS,
        ).toISOString(),
        idempotencyKey: key,
      },
      textJobDefaultsFromEnv(process.env),
      now,
    )
    const serialized = JSON.stringify(parsed.request)
    const userId = auth.user.id
    const known = await prisma.textJob.count({
      where: { userId, idempotencyKey: key },
    })
    const looked = known
      ? null
      : await answerQuickToolQuestion(auth, input.message, input.mode)
    const { job, created } = await prisma.$transaction(
      async (tx) => {
        const previous = await tx.textJob.findFirst({
          where: { userId, idempotencyKey: key },
        })
        if (previous) {
          if (previous.request !== serialized || previous.model !== model)
            throw createError({
              statusCode: 409,
              message: 'Chat receipt already belongs to a different request.',
            })
          return { job: previous, created: false }
        }
        const recent = await tx.textJob.count({
          where: {
            userId,
            idempotencyKey: { startsWith: SERENDIPITY_CHAT_PREFIX },
            OR: [
              {
                status: { in: ['PENDING', 'CLAIMED'] },
                deadlineAt: { gt: now },
                cancelRequestedAt: null,
              },
              { createdAt: { gt: new Date(now.getTime() - 5000) } },
            ],
          },
        })
        if (recent > 0)
          throw createError({
            statusCode: 429,
            message: 'Wait for your current chat turn to finish.',
          })
        const job = await tx.textJob.create({
          data: {
            userId,
            provider: parsed.provider,
            model: parsed.model,
            priority: parsed.priority,
            deadlineAt: parsed.deadlineAt,
            notBefore: parsed.notBefore,
            maxAttempts: parsed.maxAttempts,
            idempotencyKey: key,
            request: serialized,
            // Answered from the tools, so no model has anything left to do.
            ...(looked
              ? {
                  status: 'DONE',
                  result: JSON.stringify({ text: looked }),
                  finishedAt: now,
                }
              : {}),
          },
        })
        return { job, created: true }
      },
      { isolationLevel: 'Serializable' },
    )
    event.node.res.statusCode = created ? 201 : 200
    return { success: true, data: { job: publicChatTurn(job), created } }
  } catch (error) {
    const handled = errorHandler(error)
    event.node.res.statusCode = handled.statusCode || 500
    return {
      success: false,
      message: handled.message || 'Chat unavailable.',
      statusCode: event.node.res.statusCode,
    }
  }
})
