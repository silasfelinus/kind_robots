// /server/api/botcafe/chat.ts
import { createError, defineEventHandler, readBody } from 'h3'
import type { Server } from '~/prisma/generated/prisma/client'
import { requireApiUser } from '@/server/utils/authGuard'
import { errorHandler } from '@/server/utils/error'
import { manaGate } from '@/server/utils/manaGate'
import { estimateTextCostUsd } from '@/server/utils/manaCost'
import { canSendSiteCloudApiKey } from '@/server/utils/siteProviderKeyPolicy'
import {
  createTextCompletion,
  type ChatMessage,
} from '@/server/utils/textServer'
import {
  assertProviderApiKey,
  attachPrematureCloseAbort,
  isPrematureDisconnect,
  normalizeChatMessages,
  readJsonWithSizeCap,
  resolveGatedProviderKey,
  resolveOptionalTextServer,
} from '@/server/utils/textProviderService'
import {
  ServerAccessMode,
  ServerAuthType,
  ServerStatus,
  ServerType,
} from '~/prisma/generated/prisma/client'

type BotCafeBody = {
  model?: string
  provider?: string
  serverType?: string | null
  messages?: ChatMessage[]
  temperature?: number
  maxTokens?: number
  max_tokens?: number
  stream?: boolean
  serverId?: number | null
  serverName?: string | null
  chatId?: number | null
  userApiKey?: string | null
  useOwnResource?: boolean
}

type TextResponsePayload = {
  choices?: Array<{
    message?: {
      content?: string | null
    }
  }>
  error?: {
    message?: string
  }
}

function assertProviderKeyMatchesServer(options: {
  server: Server
  apiKey: string
}) {
  const { server, apiKey } = options

  if (server.authType === 'NONE') return

  if (!apiKey) {
    throw createError({
      statusCode: 500,
      message: `No provider API key configured for ${server.label || server.title}.`,
    })
  }

  if (server.serverType === 'OPENAI') {
    assertProviderApiKey({
      apiKey,
      providerLabel: 'OpenAI',
      expectedPrefix: 'sk-',
    })
  } else if (server.serverType === 'ANTHROPIC') {
    assertProviderApiKey({
      apiKey,
      providerLabel: 'Anthropic',
      expectedPrefix: 'sk-ant-',
    })
  }
}

function buildDefaultOpenAiServer(): Server {
  const now = new Date()

  return {
    id: 0,
    createdAt: now,
    updatedAt: now,
    title: 'OpenAI',
    label: 'OpenAI',
    description: 'Default hosted OpenAI text generation.',
    category: 'text',
    serverType: ServerType.OPENAI,
    accessMode: ServerAccessMode.BACKEND,
    authType: ServerAuthType.BEARER,
    baseUrl: 'https://api.openai.com/v1',
    endpointPath: '/chat/completions',
    healthPath: null,
    apiLink: null,
    apiKey: process.env.OPENAI_API_KEY ?? null,
    apiKeyName: 'Authorization',
    model: process.env.OPENAI_TEXT_MODEL || 'gpt-4o-mini',
    notes: null,
    designer: 'system',
    version: null,
    sortOrder: 0,
    userId: null,
    isPublic: false,
    isOfficial: true,
    isDefault: true,
    isActive: true,
    isEditable: false,
    isMature: false,
    lastCheckedAt: null,
    lastStatus: ServerStatus.UNKNOWN,
    artPrompt: null,
  }
}

export default defineEventHandler(async (event) => {
  const abortController = new AbortController()
  const detachClose = attachPrematureCloseAbort(event, abortController)

  try {
    const auth = await requireApiUser(event)
    const body = await readBody<BotCafeBody>(event)
    const messages = normalizeChatMessages(body.messages)

    if (!messages.length) {
      throw createError({
        statusCode: 400,
        message: 'At least one chat message is required.',
      })
    }

    const model = body.model || process.env.OPENAI_TEXT_MODEL || 'gpt-4o-mini'
    const maxTokens = body.max_tokens ?? body.maxTokens ?? 2048
    const usesOwnResource = Boolean(body.useOwnResource || body.userApiKey)

    const selectedServer = await resolveOptionalTextServer({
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
      serverId: selectedServer?.id ?? body.serverId ?? null,
      useOwnResource: usesOwnResource,
    })

    const server = selectedServer ?? buildDefaultOpenAiServer()

    const apiKey = resolveGatedProviderKey({
      siteKeyAllowed: gate.siteKeyAllowed,
      targetAllowsSiteKey: canSendSiteCloudApiKey(server),
      userApiKey: body.userApiKey,
      serverApiKey: server.apiKey,
      // Only the true OpenAI cloud server may fall through to the site key.
      runtimeApiKey:
        server.serverType === 'OPENAI' ? process.env.OPENAI_API_KEY : null,
      providerLabel: 'OpenAI',
    })

    assertProviderKeyMatchesServer({
      server,
      apiKey,
    })

    console.info('[botcafe/chat] text server', {
      authUserId: gate.user.id,
      selectedServerId: selectedServer?.id ?? null,
      serverId: server.id,
      serverTitle: server.title,
      serverType: server.serverType,
      serverCategory: server.category,
      serverAccessMode: server.accessMode,
      serverAuthType: server.authType,
      providerKeyPrefix: apiKey.slice(0, 6),
      providerKeyLength: apiKey.length,
      bodyHasUserApiKey: Boolean(body.userApiKey),
      manaFree: gate.free,
      manaCost: gate.cost,
    })

    const response = await createTextCompletion({
      server,
      apiKey,
      model,
      messages,
      temperature: body.temperature ?? 0.7,
      max_tokens: maxTokens,
      stream: false,
      signal: abortController.signal,
      abortController,
    })

    const raw = (await readJsonWithSizeCap(response, undefined, {
      abortController,
    })) as TextResponsePayload

    if (!response.ok) {
      throw createError({
        statusCode: response.status,
        message:
          raw.error?.message ||
          `Text generation request failed with status ${response.status}.`,
      })
    }

    const content = raw.choices?.[0]?.message?.content?.trim()

    if (!content) {
      throw createError({
        statusCode: 502,
        message: 'Text generation returned no assistant content.',
      })
    }

    const { balance } = await gate.commit(`chat:${body.chatId ?? 'adhoc'}`)

    return {
      success: true,
      message: 'Bot response received.',
      data: {
        content,
        raw,
        serverId: server?.id ?? null,
        serverName: server?.title ?? 'OpenAI',
      },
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
      ...handled,
      statusCode: event.node.res.statusCode,
    }
  } finally {
    detachClose()
  }
})
