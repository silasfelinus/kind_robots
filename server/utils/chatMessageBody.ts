import { createError, type H3Event } from 'h3'
import { CHAT_PICTURE_MAX_BYTES } from '@/utils/chatPicture'

const MAX_CHAT_BODY = Math.ceil(CHAT_PICTURE_MAX_BYTES / 3) * 4 + 16_384

function tooLarge() {
  return createError({
    statusCode: 413,
    message: 'That picture is too large to send.',
  })
}

export async function readChatMessageBody(event: H3Event) {
  const request = event.node.req
  const declared = request.headers['content-length']
  if (declared && Number(declared) > MAX_CHAT_BODY) throw tooLarge()
  const chunks: Buffer[] = []
  let length = 0
  for await (const chunk of request.iterator({ destroyOnReturn: false })) {
    const bytes = Buffer.isBuffer(chunk) ? chunk : Buffer.from(chunk)
    length += bytes.length
    if (length > MAX_CHAT_BODY) {
      request.resume()
      throw tooLarge()
    }
    chunks.push(bytes)
  }
  try {
    const value: unknown = JSON.parse(Buffer.concat(chunks, length).toString())
    return value && typeof value === 'object' && !Array.isArray(value)
      ? (value as Record<string, unknown>)
      : null
  } catch {
    throw createError({
      statusCode: 400,
      message: 'Could not read the message.',
    })
  }
}
