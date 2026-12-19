// Endpoint and key resolution for OpenAI-compatible text servers.
import type { Server } from '~/prisma/generated/prisma/client'
import { getServerEndpoint } from '~/server/utils/serverResolver'

export function getOpenAiCompatibleEndpoint(server: Server): string {
  const endpoint = getServerEndpoint(server).trim()

  if (!endpoint) return 'https://api.openai.com/v1/chat/completions'

  if (endpoint.endsWith('/chat/completions')) return endpoint
  if (endpoint.endsWith('/v1')) return `${endpoint}/chat/completions`

  return endpoint
}

export function getOpenAiCompatibleApiKey(options: {
  userApiKey?: string | null
  serverApiKey?: string | null
  runtimeApiKey?: string | null
}): string {
  return (
    options.userApiKey?.trim() ||
    options.serverApiKey?.trim() ||
    options.runtimeApiKey?.trim() ||
    ''
  )
}
