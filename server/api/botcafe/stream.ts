// /server/api/botcafe/stream.ts
import { defineEventHandler } from 'h3'
import { dispatchBotCafeProxyRequest } from '~/server/utils/botCafeProxy'
import { errorHandler } from '~/server/utils/error'
import {
  attachPrematureCloseAbort,
  buildChatRefId,
  isPrematureDisconnect,
  relayUpstreamMeteredStream,
} from '~/server/utils/textProviderService'

export default defineEventHandler(async (event) => {
  const abortController = new AbortController()
  const detachClose = attachPrematureCloseAbort(event, abortController)

  try {
    const { body, gate, response } = await dispatchBotCafeProxyRequest(event, {
      stream: true,
      abortController,
    })

    return await relayUpstreamMeteredStream({
      event,
      upstream: response,
      contentType: 'text/event-stream',
      providerName: 'OpenAI-compatible',
      logLabel: 'botcafe',
      abortController,
      commit: async () => {
        const { balance } = await gate.commit(
          buildChatRefId('botcafe-stream', body.chatId),
        )

        return {
          balance,
          charged: gate.cost,
          free: gate.free,
        }
      },
    })
  } catch (error) {
    if (isPrematureDisconnect(event, abortController)) {
      return
    }

    const handled = errorHandler(error)
    event.node.res.statusCode = handled.statusCode || 500

    return {
      success: false,
      message: handled.message || 'Failed to stream BotCafe response.',
    }
  } finally {
    detachClose()
  }
})
