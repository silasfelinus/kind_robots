import { createError, type H3Event } from 'h3'
import { CHAT_FILE_MAX_BYTES } from '@/utils/chatFile'
import { CHAT_PICTURE_MAX_BYTES } from '@/utils/chatPicture'
import type { ChatFileUpload } from './chatFileFolder'

const MAX_CHAT_BODY = Math.ceil(CHAT_PICTURE_MAX_BYTES / 3) * 4 + 16_384
const MAX_FILE_BODY = CHAT_FILE_MAX_BYTES + 32_768

export type ChatMessageBody = Record<string, unknown> & {
  file?: ChatFileUpload | null
}

async function readBytes(event: H3Event, most: number, what: string) {
  const tooLarge = createError({
    statusCode: 413,
    message: `That ${what} is too large to send.`,
  })
  const request = event.node.req
  const declared = request.headers['content-length']
  if (declared && Number(declared) > most) {
    request.resume()
    throw tooLarge
  }
  const chunks: Buffer[] = []
  let length = 0
  for await (const chunk of request.iterator({ destroyOnReturn: false })) {
    const bytes = Buffer.isBuffer(chunk) ? chunk : Buffer.from(chunk)
    length += bytes.length
    if (length > most) {
      request.resume()
      throw tooLarge
    }
    chunks.push(bytes)
  }
  return Buffer.concat(chunks, length)
}

async function readForm(event: H3Event, type: string) {
  const bytes = await readBytes(event, MAX_FILE_BODY, 'file')
  const form = await new Response(new Uint8Array(bytes), {
    headers: { 'content-type': type },
  }).formData()
  const file = form.get('file')
  const text = (name: string) => {
    const value = form.get(name)
    return typeof value === 'string' ? value : undefined
  }
  if (!file || typeof file === 'string') return null
  return {
    content: text('content'),
    requestId: text('requestId'),
    file: {
      name: file.name,
      bytes: Buffer.from(await file.arrayBuffer()),
      isMature: text('isMature') !== 'false',
    },
  }
}

/** The JSON of a text, or the form of one that comes with a file. Only who may
 * send files gets to send a body of that size. */
export async function readChatMessageBody(
  event: H3Event,
  sender: { mayAttachFiles: boolean },
): Promise<ChatMessageBody | null> {
  const type = event.node.req.headers['content-type'] ?? ''
  const isForm = /^multipart\/form-data\b/i.test(type)
  if (isForm && !sender.mayAttachFiles)
    throw createError({
      statusCode: 403,
      message: 'Administrator access is required to send a file.',
    })
  const unreadable = createError({
    statusCode: 400,
    message: 'Could not read the message.',
  })
  if (isForm)
    try {
      return await readForm(event, type)
    } catch (error) {
      if ((error as { statusCode?: number }).statusCode === 413) throw error
      throw unreadable
    }
  const bytes = await readBytes(event, MAX_CHAT_BODY, 'picture')
  try {
    const value: unknown = JSON.parse(bytes.toString())
    if (!value || typeof value !== 'object' || Array.isArray(value)) return null
    return { ...value, file: null }
  } catch {
    throw unreadable
  }
}
