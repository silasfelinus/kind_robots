import {
  kapowarrFailure,
  parseKapowarrQueue,
  summarizeKapowarr,
  type KapowarrSummary,
} from '../../utils/kapowarrQueueSummary'

const MAX_RESPONSE_BYTES = 2 * 1024 * 1024

async function boundedJson(response: Response): Promise<unknown> {
  const reader = response.body?.getReader()
  if (!reader) throw new Error('Missing queue response')
  const decoder = new TextDecoder()
  let total = 0
  let text = ''
  try {
    while (true) {
      const chunk = await reader.read()
      if (chunk.done) break
      total += chunk.value.byteLength
      if (total > MAX_RESPONSE_BYTES) {
        await reader.cancel()
        throw new Error('Oversized queue response')
      }
      text += decoder.decode(chunk.value, { stream: true })
    }
    return JSON.parse(text + decoder.decode()) as unknown
  } finally {
    reader.releaseLock()
  }
}

export async function readKapowarrQueue(
  endpoint: string,
  token: string,
  page: number,
  request: typeof fetch = fetch,
): Promise<KapowarrSummary> {
  if (!endpoint || !token) return kapowarrFailure('unconfigured', page)
  let url: URL
  try {
    url = new URL(endpoint)
    if (
      !['http:', 'https:'].includes(url.protocol) ||
      url.username ||
      url.password ||
      url.search ||
      url.hash
    )
      return kapowarrFailure('unconfigured', page)
    url.pathname = url.pathname.replace(/\/+$/, '') + '/api/activity/queue'
    // Current fork authenticates request.values['api_key'], not a header.
    // Never expose this server-only URL to clients, redirects or logs.
    url.searchParams.set('api_key', token)
  } catch {
    return kapowarrFailure('unconfigured', page)
  }
  try {
    const response = await request(url, {
      method: 'GET',
      redirect: 'error',
      signal: AbortSignal.timeout(8000),
      headers: { Accept: 'application/json' },
    })
    if (response.status === 401 || response.status === 403)
      return kapowarrFailure('unauthorized', page)
    if (!response.ok) return kapowarrFailure('unavailable', page)
    const items = parseKapowarrQueue(await boundedJson(response))
    return items === null
      ? kapowarrFailure('unavailable', page)
      : summarizeKapowarr(items, page, new Date().toISOString())
  } catch {
    // Do not pass upstream exceptions to logging: URLs contain the API key.
    return kapowarrFailure('unavailable', page)
  }
}
