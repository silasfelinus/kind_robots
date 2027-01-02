// /server/utils/botCafeProxy.ts
import { createError, readBody, type H3Event } from 'h3'
import { requireApiUser } from './authGuard'
import { manaGate } from './manaGate'
import { estimateTextCostUsd } from './manaCost'
import { clampInt } from './requestValues'
import { safeFetch } from './safeFetch'
import { getServerEndpoint } from './serverResolver'
import { canSendSiteCloudApiKey } from './siteProviderKeyPolicy'
import {
  buildGenerationEndpoint,
  type GenerationMessage,
} from './textGenerationDispatch'
import {
  buildCloudProviderAuthHeaders,
  normalizeBotCafeMessages,
  resolveGatedProviderKey,
  resolveOptionalTextServer,
} from './textProviderService'

export type BotCafeProxyBody = {
  messages?: GenerationMessage[]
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

export async function dispatchBotCafeProxyRequest(
  event: H3Event,
  options: {
    stream: boolean
    abortController: AbortController
  },
) {
  const auth = await requireApiUser(event)
  const body = (await readBody<BotCafeProxyBody>(event)) ?? {}
  const model = body.model || process.env.OPENAI_TEXT_MODEL || 'gpt-4o-mini'
  // Clamp caller-controlled cost drivers so a request can't run up unbilled
  // usage: max_tokens is bounded, and n (completions) is both bounded and
  // folded into the mana estimate below (audit P6 MEDIUM billing bypass).
  const maxTokens = clampInt(
    body.max_tokens ?? body.maxTokens ?? undefined,
    500,
    1,
    8192,
  )
  const n = clampInt(body.n ?? undefined, 1, 1, 8)
  const messages = normalizeBotCafeMessages(body)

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

  const endpoint = buildGenerationEndpoint(
    'openai',
    server ? getServerEndpoint(server).trim() || null : null,
  )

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

  const payload: Record<string, unknown> = {
    model,
    messages,
    temperature: body.temperature ?? 0.7,
    max_tokens: maxTokens,
    n,
  }

  if (options.stream) {
    payload.stream = true
  }

  const response = await safeFetch(
    endpoint,
    {
      method: 'POST',
      headers: buildCloudProviderAuthHeaders('openai', apiKey),
      body: JSON.stringify(payload),
    },
    { connectTimeoutMs: 60_000, signal: options.abortController.signal },
  )

  return { body, gate, response }
}
