// server/utils/serviceRead.ts
//
// One bounded, read-only way to ask a service on the home network for JSON
// (serendipity/t-049). The address and key come only from the server's own
// settings. Redirects are never followed, answers are cut off at a size and a
// time, and no error passed on from here holds an address or a key.
const MAX_BYTES = 4 * 1024 * 1024
const DEADLINE_MS = 9_000

export class ServiceRefused extends Error {}
export class ServiceSilent extends Error {}

export type ServiceParams = Record<string, string | number>

export type ServiceReader = {
  get: (path: string, params?: ServiceParams) => Promise<unknown>
  /** The first message of one kind from a service that streams its state. */
  event: (path: string, name: string) => Promise<unknown>
  send: (
    path: string,
    init: {
      method: 'GET' | 'POST'
      params?: ServiceParams
      body?: string
      headers?: Record<string, string>
      /** Refusals the caller wants to word itself, such as 409. */
      expected?: readonly number[]
    },
  ) => Promise<Response>
}

export type ServiceAccess = {
  endpoint: string
  headers?: Record<string, string>
  /** Sent with every request, for services that take their key this way. */
  params?: ServiceParams
  request?: typeof fetch
}

const part = (value: string | number) =>
  encodeURIComponent(String(value)).replace(
    /[!'()*]/g,
    (mark) => '%' + mark.charCodeAt(0).toString(16).toUpperCase(),
  )

export function serviceUrl(
  endpoint: string,
  path: string,
  params: ServiceParams = {},
): string | null {
  let url: URL
  try {
    url = new URL(endpoint)
  } catch {
    return null
  }
  if (
    !['http:', 'https:'].includes(url.protocol) ||
    url.username ||
    url.password ||
    url.search ||
    url.hash
  )
    return null
  const query = Object.entries(params)
    .map(([name, value]) => `${part(name)}=${part(value)}`)
    .join('&')
  return `${url.origin}${url.pathname.replace(/\/+$/, '')}${path}${query ? `?${query}` : ''}`
}

/** Reads a body up to the limit, or until `enough` finds what it wants. */
async function boundedText(
  response: Response,
  enough?: (text: string) => string | null,
): Promise<string> {
  const reader = response.body?.getReader()
  if (!reader) throw new ServiceSilent()
  const decoder = new TextDecoder()
  let size = 0
  let text = ''
  try {
    while (true) {
      const chunk = await reader.read()
      if (chunk.done) break
      size += chunk.value.byteLength
      if (size > MAX_BYTES) throw new ServiceSilent()
      text += decoder.decode(chunk.value, { stream: true })
      const found = enough?.(text)
      if (found != null) return found
    }
    if (enough) throw new ServiceSilent()
    return text + decoder.decode()
  } finally {
    await reader.cancel().catch(() => {})
  }
}

export function serviceReader(access: ServiceAccess): ServiceReader {
  const signal = AbortSignal.timeout(DEADLINE_MS)
  const request = access.request ?? fetch

  const send: ServiceReader['send'] = async (path, init) => {
    const url = serviceUrl(access.endpoint, path, {
      ...access.params,
      ...init.params,
    })
    if (!url) throw new ServiceSilent()
    let response: Response
    try {
      response = await request(url, {
        method: init.method,
        redirect: 'manual',
        signal,
        headers: {
          Accept: 'application/json',
          ...access.headers,
          ...init.headers,
        },
        ...(init.body === undefined ? {} : { body: init.body }),
      })
    } catch {
      throw new ServiceSilent()
    }
    if (init.expected?.includes(response.status)) return response
    // A service that sends its visitors to a sign-in page wants a sign-in.
    if (
      response.status === 401 ||
      response.status === 403 ||
      (response.status >= 300 && response.status < 400)
    ) {
      await response.body?.cancel().catch(() => {})
      throw new ServiceRefused()
    }
    if (!response.ok) {
      await response.body?.cancel().catch(() => {})
      throw new ServiceSilent()
    }
    return response
  }

  return {
    send,
    get: async (path, params) => {
      const response = await send(path, { method: 'GET', params })
      try {
        return JSON.parse(await boundedText(response)) as unknown
      } catch {
        throw new ServiceSilent()
      }
    },
    event: async (path, name) => {
      const response = await send(path, {
        method: 'GET',
        headers: { Accept: 'text/event-stream', 'Accept-Encoding': 'identity' },
      })
      const wanted = new RegExp(
        `(?:^|\\n)event: ?${name}\\r?\\ndata: ?([^\\n]*)\\r?\\n`,
      )
      try {
        return JSON.parse(
          await boundedText(response, (text) => wanted.exec(text)?.[1] ?? null),
        ) as unknown
      } catch {
        throw new ServiceSilent()
      }
    },
  }
}
