// /server/api/botcafe/stream.ts
import { createError, defineEventHandler, readBody } from 'h3'
import { requireApiUser } from '../../utils/authGuard'
import { errorHandler } from '../../utils/error'
import { manaGate } from '../../utils/manaGate'
import { estimateTextCostUsd } from '../../utils/manaCost'
import { safeFetch } from '../../utils/safeFetch'
import { canSendSiteCloudApiKey } from '../../utils/siteProviderKeyPolicy'
import { getOpenAiCompatibleEndpoint } from '~/server/utils/openAiCompatible'
import {
  attachPrematureCloseAbort,
  readUpstreamErrorDetail,
  resolveGatedProviderKey,
  resolveOptionalTextServer,
  sendMeteredStream,
  setStreamHeaders,
} from '~/server/utils/textProviderService'

type ChatRole = 'system' | 'user' | 'assistant'

type ChatMessage = {
  role: ChatRole
  content: string
}

type BotCafeStreamBody = {
  messages?: ChatMessage[]
  prompt?: string
  system?: string
  model?: string
  temperature?: number
  maxTokens?: number
  max_tokens?: number
  n?: number
  serverId?: number | null
  serverName?: string | null
  chatId?: number | string | null
  userApiKey?: string | null
}

export default defineEventHandler(async (event) => {
  const abortController = new AbortController()
  const detachClose = attachPrematureCloseAbort(event, abortController)

  try {
    const auth = await requireApiUser(event)
    const body = await readBody<BotCafeStreamBody>(event)
    const model = body.model || process.env.OPENAI_TEXT_MODEL || 'gpt-4o-mini'
    const maxTokens = clampInt(body.max_tokens ?? body.maxTokens, 500, 1, 8192)
    const n = clampInt(body.n, 1, 1, 8)
    const messages = normalizeMessages(body)

    if (!messages.length) {
      throw createError({
        statusCode: 400,
        message: 'At least one message or prompt is required.',
      })
    }

    const server = await resolveOptionalTextServer({
      userId: auth.user.id,
      serverId: body.serverId ?? null,
      serverName: body.serverName ?? null,
    })

    const gate = await manaGate(event, {
      kind: 'text',
      estCostUsd: estimateTextCostUsd({
        model,
        maxTokens,
        n,
      }),
      serverId: server?.id ?? body.serverId ?? null,
      useOwnResource: Boolean(body.userApiKey),
    })

    const endpoint = server
      ? getOpenAiCompatibleEndpoint(server)
      : 'https://api.openai.com/v1/chat/completions'

    const apiKey = resolveGatedProviderKey({
      siteKeyAllowed: gate.siteKeyAllowed,
      targetAllowsSiteKey: canSendSiteCloudApiKey(server),
      userApiKey: body.userApiKey,
      serverApiKey: server?.apiKey,
      runtimeApiKey: process.env.OPENAI_API_KEY,
      providerLabel: 'OpenAI',
    })

    if (!apiKey) {
      throw createError({
        statusCode: 500,
        message: 'No OpenAI-compatible API key is configured.',
      })
    }

    const upstream = await safeFetch(
      endpoint,
      {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: apiKey.startsWith('Bearer ')
            ? apiKey
            : `Bearer ${apiKey}`,
        },
        body: JSON.stringify({
          model,
          messages,
          temperature: body.temperature ?? 0.7,
          max_tokens: maxTokens,
          n,
          stream: true,
        }),
      },
      { signal: abortController.signal, connectTimeoutMs: 60_000 },
    )

    if (!upstream.ok || !upstream.body) {
      const details = await readUpstreamErrorDetail(upstream, {
        abortController,
      })

      throw createError({
        statusCode: upstream.ok ? 502 : upstream.status,
        message: `OpenAI-compatible stream failed: ${upstream.statusText}. ${details}`,
      })
    }

    setStreamHeaders(event, 'text/event-stream')

    return await sendMeteredStream(
      event,
      upstream.body,
      'botcafe',
      async () => {
        const { balance } = await gate.commit(
          body.chatId ? `chat:${body.chatId}` : `botcafe-stream:${Date.now()}`,
        )

        return {
          balance,
          charged: gate.cost,
          free: gate.free,
        }
      },
      { abortController },
    )
  } catch (error) {
    if (
      abortController.signal.aborted &&
      (event.node.res.destroyed || event.node.res.writableEnded)
    ) {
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

function clampInt(
  value: unknown,
  fallback: number,
  min: number,
  max: number,
): number {
  const parsed = Math.floor(Number(value))
  if (!Number.isFinite(parsed)) return fallback
  return Math.min(max, Math.max(min, parsed))
}

function normalizeMessages(body: BotCafeStreamBody): ChatMessage[] {
  if (Array.isArray(body.messages) && body.messages.length) {
    return body.messages.filter((message): message is ChatMessage => {
      return (
        Boolean(message) &&
        typeof message.content === 'string' &&
        ['system', 'user', 'assistant'].includes(message.role)
      )
    })
  }

  return [
    ...(body.system
      ? [{ role: 'system' as const, content: body.system }]
      : []),
    ...(body.prompt ? [{ role: 'user' as const, content: body.prompt }] : []),
  ]
}
