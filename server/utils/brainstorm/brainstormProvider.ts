import { createError } from 'h3'
import { safeFetch } from '../safeFetch'
import {
  readJsonWithSizeCap,
  readUpstreamErrorDetail,
} from '../textProviderService'
import {
  callSuggestProvider,
  resolveSuggestTimeoutMs,
  str,
} from '../suggest/suggestProviders'
import type {
  SuggestProvider,
  SuggestProviderOptions,
} from '../suggest/suggestTypes'
import { brainstormJsonSchema } from './brainstormPrompt'

export type BrainstormProviderOptions = SuggestProviderOptions & {
  count: number
}

function extractOpenAIResponseText(responseData: unknown): string {
  if (!responseData || typeof responseData !== 'object') return ''

  const record = responseData as {
    output_text?: string
    output?: Array<{
      content?: Array<{
        text?: string
      }>
    }>
  }

  if (record.output_text?.trim()) return record.output_text.trim()

  return (
    record.output
      ?.flatMap(
        (item) => item.content?.map((content) => content.text || '') || [],
      )
      .join('')
      .trim() || ''
  )
}

async function callOfficialOpenAI(
  systemPrompt: string,
  userPrompt: string,
  options: BrainstormProviderOptions,
): Promise<string> {
  if (!options.apiKey) {
    throw createError({
      statusCode: 500,
      message: 'OpenAI API key is not configured.',
    })
  }

  const timeoutMs = resolveSuggestTimeoutMs(options.timeoutMs)
  const abortController = new AbortController()
  const response = await safeFetch(
    'https://api.openai.com/v1/responses',
    {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${options.apiKey}`,
      },
      body: JSON.stringify({
        model: options.model,
        input: [
          { role: 'system', content: systemPrompt },
          { role: 'user', content: userPrompt },
        ],
        max_output_tokens: options.maxTokens ?? 1200,
        text: {
          format: {
            type: 'json_schema',
            name: 'brainstorm_candidates',
            strict: true,
            schema: brainstormJsonSchema(options.count),
          },
        },
      }),
    },
    {
      allowLoopback: false,
      httpsOnly: true,
      blockPrivateRanges: true,
      connectTimeoutMs: timeoutMs,
      signal: abortController.signal,
    },
  )

  if (!response.ok) {
    const details = await readUpstreamErrorDetail(response, {
      abortController,
      idleTimeoutMs: Math.min(timeoutMs, 10_000),
    })
    throw createError({
      statusCode: response.status,
      message: `OpenAI Brainstorm request failed: ${details || response.statusText}`,
    })
  }

  const responseData = await readJsonWithSizeCap(response, undefined, {
    abortController,
    idleTimeoutMs: timeoutMs,
  })
  return extractOpenAIResponseText(responseData)
}

export async function callBrainstormProvider(
  systemPrompt: string,
  userPrompt: string,
  options: BrainstormProviderOptions,
): Promise<string> {
  if (options.provider === 'openai') {
    return callOfficialOpenAI(systemPrompt, userPrompt, options)
  }

  return callSuggestProvider(systemPrompt, userPrompt, {
    provider: options.provider,
    model: options.model,
    maxTokens: options.maxTokens,
    apiKey: options.apiKey,
    baseUrl: options.baseUrl,
    endpointPath: options.endpointPath,
    timeoutMs: options.timeoutMs,
  })
}

export function brainstormProviderApiKey(
  provider: SuggestProvider,
  input: {
    serverApiKey?: unknown
    anthropicApiKey?: unknown
    openaiApiKey?: unknown
  },
): string | undefined {
  const serverApiKey = str(input.serverApiKey)

  if (provider === 'anthropic') {
    return serverApiKey || str(input.anthropicApiKey) || undefined
  }

  if (provider === 'openai') {
    return serverApiKey || str(input.openaiApiKey) || undefined
  }

  if (provider === 'openai_compatible') {
    // Only the canonical Server record may supply a secret for an arbitrary URL.
    return serverApiKey || undefined
  }

  return undefined
}
