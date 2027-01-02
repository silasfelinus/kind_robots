// /server/api/botcafe/titleStorm.ts
import { createError, defineEventHandler, readBody } from 'h3'
import { errorHandler } from '../../utils/error'
import { manaGate } from '../../utils/manaGate'
import { estimateTextCostUsd } from '../../utils/manaCost'
import { safeFetch } from '../../utils/safeFetch'
import { clampInt } from '../../utils/requestValues'
import {
  attachPrematureCloseAbort,
  buildChatRefId,
  buildCloudProviderAuthHeaders,
  isPrematureDisconnect,
  readJsonWithSizeCap,
  readUpstreamErrorDetail,
} from '../../utils/textProviderService'

type TitleStormBody = {
  content?: string
  model?: string
  temperature?: number
  maxTokens?: number
  max_tokens?: number
  n?: number
  stream?: boolean
  serverId?: number | null
  chatId?: number | string | null
}

type OpenAIChatResponse = {
  choices?: Array<{
    message?: {
      content?: string | null
    }
  }>
  error?: {
    message?: string
  }
}

export default defineEventHandler(async (event) => {
  const abortController = new AbortController()
  const detachClose = attachPrematureCloseAbort(event, abortController)

  try {
    const body = await readBody<TitleStormBody>(event)
    const apiKey = process.env.OPENAI_API_KEY

    if (!apiKey) {
      throw createError({
        statusCode: 500,
        message: 'OPENAI_API_KEY is not configured.',
      })
    }

    const content = body.content?.trim()

    if (!content) {
      throw createError({
        statusCode: 400,
        message: 'Content is required.',
      })
    }

    const model = body.model || process.env.OPENAI_TEXT_MODEL || 'gpt-4o-mini'
    const maxTokens = clampInt(
      body.max_tokens ?? body.maxTokens ?? undefined,
      150,
      1,
      8192,
    )
    // Only choices[0] is returned to the caller, so always request and bill a
    // single completion regardless of caller-supplied n.
    const n = 1

    const gate = await manaGate(event, {
      kind: 'text',
      estCostUsd: estimateTextCostUsd({
        model,
        maxTokens,
        n,
      }),
      serverId: body.serverId ?? null,
    })

    const titleRequest = {
      model,
      messages: [{ role: 'user', content }],
      temperature:
        typeof body.temperature === 'number' ? body.temperature : 0.7,
      max_tokens: maxTokens,
      n,
      stream: false,
    }

    const response = await safeFetch(
      'https://api.openai.com/v1/chat/completions',
      {
        method: 'POST',
        headers: buildCloudProviderAuthHeaders('openai', apiKey),
        body: JSON.stringify(titleRequest),
      },
      { connectTimeoutMs: 60_000, signal: abortController.signal },
    )

    if (!response.ok) {
      const details = await readUpstreamErrorDetail(response, {
        abortController,
      })

      throw createError({
        statusCode: response.status,
        message: details || `OpenAI request failed: ${response.statusText}.`,
      })
    }

    const responseData = (await readJsonWithSizeCap(response, undefined, {
      abortController,
    })) as OpenAIChatResponse

    const rawContent = responseData.choices?.[0]?.message?.content?.trim() || ''
    const data = rawContent.match(/\|\|(.*?)\|\|/s)?.[1]

    const { balance } = await gate.commit(
      buildChatRefId('title-storm', body.chatId),
    )

    if (data) {
      return {
        success: true,
        message: 'Examples generated successfully.',
        data,
        mana: {
          balance,
          charged: gate.cost,
          free: gate.free,
        },
      }
    }

    return {
      success: false,
      message: 'Unexpected response format. Please check the response content.',
      data: rawContent,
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

    const { message, statusCode } = errorHandler(error)
    event.node.res.statusCode = statusCode || 500

    return {
      success: false,
      message: message || 'Failed to generate title ideas.',
      data: null,
    }
  } finally {
    detachClose()
  }
})
