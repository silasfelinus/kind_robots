// /server/utils/comfyClient.ts
//
// The one direct ComfyUI client for the synchronous relay routes under
// server/api/comfy and the smoke test: server checks, base URL, proxy headers,
// POST /prompt, poll /history, GET /view and POST /upload/image.
import { createError } from 'h3'
import type { Server } from '~/prisma/generated/prisma/client'
import { safeFetch } from './safeFetch'
import { getServerEndpoint } from './serverResolver'

export type ComfyPromptResponse = {
  prompt_id?: string
  number?: number
  node_errors?: unknown
}

export type ComfyFileOutput = {
  filename?: string
  subfolder?: string
  type?: string
}

export type ComfyOutputNode = Record<string, unknown> & {
  images?: ComfyFileOutput[]
  gifs?: ComfyFileOutput[]
}

export type ComfyHistoryEntry = {
  outputs?: Record<string, ComfyOutputNode>
  status?: {
    status_str?: string
    completed?: boolean
    messages?: unknown[]
  }
}

export type UploadedComfyImage = {
  name?: string
  subfolder?: string
  type?: string
}

export type ComfyClientOptions = {
  /** Media type advertised in the Accept header, e.g. `image/*`. */
  accept?: string
  pollIntervalMs?: number
  /** Names the job in the timeout message. */
  timeoutLabel?: string
}

export function assertComfyServer(server: Server): void {
  if (!server.isActive) {
    throw createError({
      statusCode: 400,
      message: `Server "${server.title}" is not active.`,
    })
  }

  if (server.serverType !== 'COMFY') {
    throw createError({
      statusCode: 400,
      message: `Server "${server.title}" is ${server.serverType}. This route only supports Comfy servers.`,
    })
  }
}

export function cleanComfyBaseUrl(url: string): string {
  const trimmed = url.replace(/\/+$/, '')

  if (trimmed.endsWith('/prompt')) {
    return trimmed.replace(/\/prompt$/, '')
  }

  if (trimmed.endsWith('/api/prompt')) {
    return trimmed.replace(/\/api\/prompt$/, '')
  }

  return trimmed
}

export function getComfyBaseUrl(server: Server): string {
  return cleanComfyBaseUrl(getServerEndpoint(server))
}

export async function readResponseDetails(response: Response): Promise<string> {
  try {
    const contentType = response.headers.get('content-type') || ''

    if (contentType.includes('application/json')) {
      return stringifyServerError(await response.json())
    }

    return await response.text()
  } catch {
    return response.statusText
  }
}

export function resolveSeed(seed?: number | null): number {
  if (typeof seed === 'number' && Number.isFinite(seed) && seed >= 0) {
    return Math.floor(seed)
  }

  return Math.floor(Math.random() * 2_147_483_647)
}

export function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms))
}

export function stringifyServerError(errorData: unknown): string {
  if (!errorData) return ''

  if (typeof errorData === 'string') return errorData

  if (typeof errorData === 'object') {
    const data = errorData as Record<string, unknown>

    const message = data.message
    const error = data.error
    const detail = data.detail

    if (typeof error === 'string') return error
    if (typeof message === 'string') return message
    if (typeof detail === 'string') return detail

    return JSON.stringify(data)
  }

  return String(errorData)
}

export function getFirstComfyImage(
  historyEntry: ComfyHistoryEntry,
): ComfyFileOutput | null {
  const outputs = Object.values(historyEntry.outputs || {})

  for (const output of outputs) {
    const image = output.images?.find((entry) => entry.filename)
    if (image) return image
  }

  for (const output of outputs) {
    const gif = output.gifs?.find((entry) => entry.filename)
    if (gif) return gif
  }

  return null
}

export function decodeImageData(imageData: string): {
  buffer: Buffer
  mimeType: string
  extension: string
} {
  const trimmed = imageData.trim()
  const match = trimmed.match(/^data:([^;]+);base64,(.+)$/)

  if (match) {
    const mimeType = match[1] || 'image/png'
    const base64 = match[2] || ''

    return {
      buffer: Buffer.from(base64, 'base64'),
      mimeType,
      extension: getImageExtension(mimeType),
    }
  }

  return {
    buffer: Buffer.from(trimmed, 'base64'),
    mimeType: 'image/png',
    extension: 'png',
  }
}

export function getImageExtension(mimeType: string): string {
  const normalized = mimeType.toLowerCase()

  if (normalized.includes('jpeg') || normalized.includes('jpg')) return 'jpg'
  if (normalized.includes('webp')) return 'webp'
  if (normalized.includes('gif')) return 'gif'
  if (normalized.includes('bmp')) return 'bmp'

  return 'png'
}

function failed(what: string, response: Response, details: string): Error {
  return createError({
    statusCode: 502,
    message: `Comfy ${what} failed: ${response.status} ${response.statusText}${
      details ? ` - ${details}` : ''
    }`,
  })
}

export function createComfyClient(options: ComfyClientOptions = {}) {
  const accept = options.accept ?? 'image/*'
  const pollIntervalMs = options.pollIntervalMs ?? 1_500
  const timeoutLabel = options.timeoutLabel ?? 'Comfy generation'

  function getComfyHeaders(
    includeJson = true,
    includeAccept = true,
    sendProxyToken = false,
  ): HeadersInit {
    const headers: Record<string, string> = {}

    if (includeAccept) {
      headers.Accept = `application/json, ${accept}, */*`
    }

    const token = sendProxyToken
      ? process.env.ART_SERVER_PROXY_TOKEN || ''
      : ''

    if (token) {
      headers['X-Kindrobots-Server-Token'] = token
    }

    if (includeJson) {
      headers['Content-Type'] = 'application/json'
    }

    return headers
  }

  async function postComfyPrompt(
    baseUrl: string,
    workflow: Record<string, unknown>,
    sendProxyToken = false,
  ): Promise<ComfyPromptResponse> {
    const clientId = crypto.randomUUID()

    const response = await safeFetch(
      `${baseUrl}/prompt`,
      {
        method: 'POST',
        headers: getComfyHeaders(true, true, sendProxyToken),
        body: JSON.stringify({
          prompt: workflow,
          client_id: clientId,
        }),
      },
      { connectTimeoutMs: 30_000 },
    )

    if (!response.ok) {
      throw failed('prompt', response, await readResponseDetails(response))
    }

    return (await response.json()) as ComfyPromptResponse
  }

  async function waitForComfyHistory(input: {
    baseUrl: string
    promptId: string
    timeoutMs: number
    sendProxyToken?: boolean
  }): Promise<ComfyHistoryEntry> {
    const startedAt = Date.now()
    const sendProxyToken = input.sendProxyToken === true
    const encodedPromptId = encodeURIComponent(input.promptId)

    while (Date.now() - startedAt < input.timeoutMs) {
      const response = await safeFetch(
        `${input.baseUrl}/history/${encodedPromptId}`,
        {
          method: 'GET',
          headers: getComfyHeaders(true, true, sendProxyToken),
        },
        { connectTimeoutMs: 30_000 },
      )

      if (!response.ok) {
        throw failed('history', response, await readResponseDetails(response))
      }

      const history = (await response.json()) as Record<
        string,
        ComfyHistoryEntry
      >
      const entry = history[input.promptId]

      if (entry?.outputs && Object.keys(entry.outputs).length > 0) {
        return entry
      }

      if (entry?.status?.status_str === 'error') {
        throw createError({
          statusCode: 502,
          message: `Comfy workflow failed: ${stringifyServerError(entry)}`,
        })
      }

      await sleep(pollIntervalMs)
    }

    throw createError({
      statusCode: 504,
      message: `${timeoutLabel} timed out after ${input.timeoutMs}ms.`,
    })
  }

  async function fetchComfyFile(
    baseUrl: string,
    file: ComfyFileOutput,
    what: string,
    sendProxyToken = false,
  ): Promise<{ contentType: string | null; base64: string }> {
    const params = new URLSearchParams({
      filename: file.filename || '',
      subfolder: file.subfolder || '',
      type: file.type || 'output',
    })

    const response = await safeFetch(
      `${baseUrl}/view?${params.toString()}`,
      {
        method: 'GET',
        headers: getComfyHeaders(false, true, sendProxyToken),
      },
      { connectTimeoutMs: 60_000 },
    )

    if (!response.ok) {
      throw failed(
        `${what} fetch`,
        response,
        await readResponseDetails(response),
      )
    }

    const contentType = response.headers.get('content-type')
    const arrayBuffer = await response.arrayBuffer()

    return { contentType, base64: Buffer.from(arrayBuffer).toString('base64') }
  }

  async function fetchComfyImageAsDataUrl(
    baseUrl: string,
    image: ComfyFileOutput,
    sendProxyToken = false,
  ): Promise<string> {
    const { contentType, base64 } = await fetchComfyFile(
      baseUrl,
      image,
      'image',
      sendProxyToken,
    )

    return `data:${contentType || 'image/png'};base64,${base64}`
  }

  /** Data URL whose MIME type comes from the filename, not the response. */
  async function fetchComfyFileAsDataUrl(
    baseUrl: string,
    file: ComfyFileOutput,
    what: string,
    mimeType: string,
    sendProxyToken = false,
  ): Promise<string> {
    const { base64 } = await fetchComfyFile(
      baseUrl,
      file,
      what,
      sendProxyToken,
    )

    return `data:${mimeType};base64,${base64}`
  }

  async function uploadImageToComfy(input: {
    baseUrl: string
    imageData: string
    /** Filename stem, e.g. `kindrobots_kontext`. */
    prefix: string
    sendProxyToken?: boolean
  }): Promise<UploadedComfyImage> {
    const decoded = decodeImageData(input.imageData)
    const filename = `${input.prefix}_${Date.now()}_${crypto.randomUUID()}.${decoded.extension}`
    const arrayBuffer = decoded.buffer.buffer.slice(
      decoded.buffer.byteOffset,
      decoded.buffer.byteOffset + decoded.buffer.byteLength,
    ) as ArrayBuffer

    const blob = new Blob([arrayBuffer], {
      type: decoded.mimeType,
    })

    const formData = new FormData()
    formData.append('image', blob, filename)
    formData.append('type', 'input')
    formData.append('overwrite', 'true')

    const response = await safeFetch(
      `${input.baseUrl}/upload/image`,
      {
        method: 'POST',
        headers: getComfyHeaders(false, false, input.sendProxyToken === true),
        body: formData,
      },
      { connectTimeoutMs: 60_000 },
    )

    if (!response.ok) {
      throw failed(
        'image upload',
        response,
        await readResponseDetails(response),
      )
    }

    const uploaded = (await response.json()) as UploadedComfyImage

    if (!uploaded?.name) {
      throw createError({
        statusCode: 502,
        message: `Comfy image upload did not return a filename: ${stringifyServerError(
          uploaded,
        )}`,
      })
    }

    return uploaded
  }

  return {
    getComfyHeaders,
    postComfyPrompt,
    waitForComfyHistory,
    fetchComfyImageAsDataUrl,
    fetchComfyFileAsDataUrl,
    uploadImageToComfy,
  }
}
