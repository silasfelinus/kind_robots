// /server/api/botcafe/index.post.ts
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
  readJsonWithSizeCap,
  readUpstreamErrorDetail,
  resolveGatedProviderKey,
  resolveOptionalTextServer,
} from '~/server/utils/textProviderService'

type ChatRole = 'system' | 'user' | 'assistant'

type ChatMessage = {
  role: ChatRole
  content: string
}

type BotCafeProxyBody = {
  messages?: ChatMessage[]
  prompt?: string
  system?: string
  model?: string
  temperature?: number
  n?: number
  max_tokens?: number
  maxTokens?: number
  serverId?: number | null
  serverName?: string | null
  chatId?: number | string | null
  userApiKey?: string | null
}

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
    const auth = await requireApiUser(event)
    const body = await readBody<BotCafeProxyBody>(event)
    const model = body.model || process.env.OPENAI_TEXT_MODEL || 'gpt-4o-mini'
    // Clamp caller-controlled cost drivers so a request can't run up unbilled
    // usage: max_tokens is bounded, and n (completions) both bounded AND folded
    // into the mana estimate below (audit P6 MEDIUM billing bypass).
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

    const response = await safeFetch(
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
          n,
          max_tokens: maxTokens,
        }),
      },
      { connectTimeoutMs: 60_000, signal: abortController.signal },
    )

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
      body.chatId ? `chat:${body.chatId}` : `botcafe:${Date.now()}`,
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
      message: handled.message || 'Failed to process BotCafe request.',
    }
  } finally {
    detachClose()
  }
})

// Coerce a caller value to an integer within [min, max], falling back to
// `fallback` for missing/invalid input. Used to bound billable request params.
function clampInt(
  value: unknown,
  fallback: number,
  min: number,
  max: number,
): number {
  const n = Math.floor(Number(value))
  if (!Number.isFinite(n)) return fallback
  return Math.min(max, Math.max(min, n))
}

function normalizeMessages(body: BotCafeProxyBody): ChatMessage[] {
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
