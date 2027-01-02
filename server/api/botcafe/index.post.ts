// /server/api/botcafe/index.post.ts
import { createError, defineEventHandler } from 'h3'
import { dispatchBotCafeProxyRequest } from '~/server/utils/botCafeProxy'
import { errorHandler } from '~/server/utils/error'
import {
  attachPrematureCloseAbort,
  buildChatRefId,
  isPrematureDisconnect,
  readJsonWithSizeCap,
  readUpstreamErrorDetail,
} from '~/server/utils/textProviderService'

type OpenAIChatResponse = {
  error?: {
    message?: string
  }
  choices?: Array<{
    message?: {
      content?: string | null
    }
  }>
}

export default defineEventHandler(async (event) => {
  const abortController = new AbortController()
  const detachClose = attachPrematureCloseAbort(event, abortController)

  try {
    const { body, gate, response } = await dispatchBotCafeProxyRequest(event, {
      stream: false,
      abortController,
    })

    if (!response.ok) {
      const details = await readUpstreamErrorDetail(response, {
        abortController,
      })
      throw createError({
        statusCode: response.status,
        message:
          details ||
          `OpenAI-compatible request failed with status ${response.status}.`,
      })
    }

    const data = (await readJsonWithSizeCap(response, undefined, {
      abortController,
    })) as OpenAIChatResponse

    const { balance } = await gate.commit(
      buildChatRefId('botcafe', body.chatId),
    )

    return {
      success: true,
      data,
      mana: {
        balance,
        charged: gate.cost,
        free: gate.free,
      },
    }
  } catch (error) {
    if (isPrematureDisconnect(event, abortController)) {
      return
    }

    const handled = errorHandler(error)
    event.node.res.statusCode = handled.statusCode || 500

    return {
      success: false,
      message: handled.message || 'Failed to process BotCafe request.',
    }
  } finally {
    detachClose()
  }
})
