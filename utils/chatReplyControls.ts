import { CHAT_FRIEND_REPLY_TOKENS } from './chatFriend'
import { parseResponder } from './chatResponder'
import { VOICE_NOTE_ORIGIN, VOICE_NOTE_REPLY_TOKENS } from './voiceNote'

export const CHAT_REPLY_MIN_TOKENS = 32
export const CHAT_REPLY_MAX_TOKENS = 2048

export type ChatReplyControlsPatch = {
  responder?: string | null
  replyTokens?: number | null
}

export function parseChatReplyControls(
  value: unknown,
): ChatReplyControlsPatch | null {
  if (!value || typeof value !== 'object' || Array.isArray(value)) return null
  const row = value as Record<string, unknown>
  const keys = Object.keys(row)
  if (
    keys.length === 0 ||
    keys.some((key) => key !== 'responder' && key !== 'replyTokens')
  )
    return null
  const parsed: ChatReplyControlsPatch = {}
  if ('responder' in row) {
    const responder = parseResponder(row.responder)
    if (responder === undefined || responder?.includes('://')) return null
    parsed.responder = responder
  }
  if ('replyTokens' in row) {
    const { replyTokens: tokens } = row
    if (
      tokens !== null &&
      (typeof tokens !== 'number' ||
        !Number.isSafeInteger(tokens) ||
        tokens < CHAT_REPLY_MIN_TOKENS ||
        tokens > CHAT_REPLY_MAX_TOKENS)
    )
      return null
    parsed.replyTokens = tokens
  }
  return parsed
}

export function chatReplyTokens(
  tokens: number | null | undefined,
  origin?: string,
) {
  if (
    tokens != null &&
    Number.isSafeInteger(tokens) &&
    tokens >= CHAT_REPLY_MIN_TOKENS &&
    tokens <= CHAT_REPLY_MAX_TOKENS
  )
    return tokens
  return origin === VOICE_NOTE_ORIGIN
    ? VOICE_NOTE_REPLY_TOKENS
    : CHAT_FRIEND_REPLY_TOKENS
}
