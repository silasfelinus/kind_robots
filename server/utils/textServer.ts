// /server/api/utils/textServer.ts
import { createError } from 'h3'
import type { Server } from '~/prisma/generated/prisma/client'
import { safeFetch } from './safeFetch'
import { getServerEndpoint } from './serverResolver'
import { buildServerAuthHeaders } from './serverApi'
import { readUpstreamErrorDetail } from './textProviderService'

export interface ChatMessage {
  role: 'system' | 'user' | 'assistant'
  content: string
}

export interface TextCompletionInput {
  server: Server
  apiKey?: string
  model: string
  messages: ChatMessage[]
  temperature?: number
  max_tokens?: number
  stream?: boolean
  signal?: AbortSignal
  abortController?: AbortController
}

export async function createTextCompletion({
  server,
  apiKey,
  model,
  messages,
  temperature,
  max_tokens,
  stream = false,
  signal,
  abortController,
}: TextCompletionInput): Promise<Response> {
  const endpoint = getServerEndpoint(server)

  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
    ...(buildServerAuthHeaders({
      ...server,
      apiKey: apiKey || server.apiKey,
    }) as Record<string, string>),
  }

  const response = await safeFetch(
    endpoint,
    {
      method: 'POST',
      headers,
      body: JSON.stringify({
        model,
        messages,
        temperature,
        max_tokens,
        stream,
      }),
    },
    { connectTimeoutMs: 60_000, signal: signal ?? abortController?.signal },
  )

  if (!response.ok) {
    const details =
      (await readUpstreamErrorDetail(response, { abortController })) ||
      response.statusText

    throw createError({
      statusCode: response.status,
      message: `Text server error: ${details}`,
    })
  }

  return response
}
