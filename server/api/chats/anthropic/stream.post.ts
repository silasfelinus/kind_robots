// /server/api/chats/anthropic/stream.post.ts
import { createError, defineEventHandler, readBody } from 'h3'
import { getServerEndpoint } from '../../../utils/serverResolver'
import { manaGate } from '../../../utils/manaGate'
import { requireApiUser } from '../../../utils/authGuard'
import { estimateTextCostUsd } from '../../../utils/manaCost'
import { safeFetch } from '../../../utils/safeFetch'
import { canSendSiteCloudApiKey } from '../../../utils/siteProviderKeyPolicy'
import {
  assertProviderApiKey,
  attachPrematureCloseAbort,
  buildChatRefId,
  buildCloudProviderAuthHeaders,
  getErrorStatusCode,
  getRuntimeAnthropicKey,
  isPrematureDisconnect,
  relayUpstreamMeteredStream,
  resolveGatedProviderKey,
  resolveOptionalTextServer,
} from '../../../utils/textProviderService'
import {
  buildGenerationEndpoint,
  normalizeGenerationMessages,
} from '../../../utils/textGenerationDispatch'

type AnthropicStreamBody = {
  prompt?: string
  system?: string
  messages?: Array<{
    role: 'user' | 'assistant'
    content: string
  }>
  model?: string
  temperature?: number
  maxTokens?: number
  serverId?: number | null
  serverName?: string | null
  chatId?: number | string | null
  userApiKey?: string | null
  useOwnResource?: boolean
}

export default defineEventHandler(async (event) => {
  const abortController = new AbortController()
  const detachClose = attachPrematureCloseAbort(event, abortController)

  try {
    const body = await readBody<AnthropicStreamBody>(event)
    const config = useRuntimeConfig()
    const auth = await requireApiUser(event)

    const model = body.model || 'claude-sonnet-5'
    const maxTokens = body.maxTokens ?? 4096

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
      }),
      serverId: server?.id ?? body.serverId ?? null,
      useOwnResource: Boolean(body.useOwnResource || body.userApiKey),
    })

    const messages = normalizeGenerationMessages(body, 'anthropic')
    const endpoint = buildGenerationEndpoint(
      'anthropic',
      server ? getServerEndpoint(server).trim() || null : null,
    )
    const apiKey = resolveGatedProviderKey({
      siteKeyAllowed: gate.siteKeyAllowed,
      targetAllowsSiteKey: canSendSiteCloudApiKey(server),
      userApiKey: body.userApiKey,
      serverApiKey: server?.apiKey,
      runtimeApiKey: getRuntimeAnthropicKey(config),
      providerLabel: 'Anthropic',
    })

    assertProviderApiKey({
      apiKey,
      providerLabel: 'Anthropic',
      expectedPrefix: 'sk-ant-',
    })

    const payload: Record<string, unknown> = {
      model,
      messages,
      max_tokens: maxTokens,
      temperature: body.temperature ?? 0.7,
      stream: true,
    }

    if (body.system) {
      payload.system = body.system
    }

    console.log('[anthropic/stream] →', {
      endpoint,
      model: payload.model,
      messages: messages.length,
      authUserId: auth.user.id,
      serverId: server?.id ?? null,
      serverTitle: server?.title ?? 'System Anthropic',
      serverType: server?.serverType ?? 'ANTHROPIC',
      chargedMana: gate.cost,
      free: gate.free,
      providerKeyPrefix: apiKey.slice(0, 8),
      providerKeyLength: apiKey.length,
      bodyHasUserApiKey: Boolean(body.userApiKey),
    })

    const upstream = await safeFetch(
      endpoint,
      {
        method: 'POST',
        headers: buildCloudProviderAuthHeaders('anthropic', apiKey),
        body: JSON.stringify(payload),
      },
      { signal: abortController.signal },
    )

    return await relayUpstreamMeteredStream({
      event,
      upstream,
      contentType: 'text/event-stream',
      providerName: 'Anthropic',
      logLabel: 'anthropic',
      abortController,
      commit: async () => {
        const { balance } = await gate.commit(
          buildChatRefId('anthropic', body.chatId),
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

    const statusCode = getErrorStatusCode(error)
    const message = error instanceof Error ? error.message : 'Unknown error'

    console.error('[anthropic/stream] error:', message)

    throw createError({
      statusCode,
      message: `Anthropic stream error: ${message}`,
    })
  } finally {
    detachClose()
  }
})
