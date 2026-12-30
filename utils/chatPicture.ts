// utils/chatPicture.ts
//
// A screenshot sent along with a text or a voice note. The sender took it with
// one press and saw it first. It is a small JPEG, private to the thread's
// owner, and only a local model that reads pictures ever gets it.

/** The JPEG itself, before base64. Holodeck makes them well under this. */
export const CHAT_PICTURE_MAX_BYTES = 700_000
export const CHAT_PICTURE_ONLY_TEXT = 'Please look at this picture.'
/** A picture stays part of the talk for this many of the newest messages. */
export const CHAT_PICTURE_TURNS = 8

export type ChatPictureInput = { jpeg: string; isMature: boolean }

const BASE64 = /^\/9j\/[A-Za-z0-9+/]+={0,2}$/

/** The picture in a request body, null when there is none, undefined when it is not one. */
export function parseChatPicture(
  value: unknown,
): ChatPictureInput | null | undefined {
  if (value === undefined || value === null) return null
  if (typeof value !== 'object' || Array.isArray(value)) return undefined
  const row = value as Record<string, unknown>
  if (
    Object.keys(row).some((key) => !['jpeg', 'isMature'].includes(key)) ||
    typeof row.jpeg !== 'string' ||
    typeof row.isMature !== 'boolean' ||
    row.jpeg.length % 4 !== 0 ||
    row.jpeg.length > Math.ceil(CHAT_PICTURE_MAX_BYTES / 3) * 4 ||
    !BASE64.test(row.jpeg)
  )
    return undefined
  return { jpeg: row.jpeg, isMature: row.isMature }
}

/** Puts the picture on the last thing the viewer said, the way Ollama reads one. */
export function withPicture<T extends { role: string }>(
  messages: readonly T[],
  jpeg: string,
): (T & { images?: string[] })[] {
  const at = messages.findLastIndex((message) => message.role === 'user')
  return messages.map((message, index) =>
    index === at ? { ...message, images: [jpeg] } : message,
  )
}

export function pictureInstruction(viewerName: string): string {
  return `${viewerName} sent a picture with their last words or shortly before; it is attached. Answer from what you can see in it, name what you are unsure of, and never invent what is not there.`
}
