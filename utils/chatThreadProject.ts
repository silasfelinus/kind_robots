import type { ChatPartnerKind } from './chatFriend'

export const CHAT_THREAD_TITLE_LIMIT = 120
const NAMED_THREAD_NONCE = /^[a-f0-9]{24}$/

export function namedChatThreadKey(
  kind: ChatPartnerKind,
  id: number,
  nonce: string,
) {
  return `named:${kind === 'BOT' ? 'b' : 'c'}:${id.toString(36)}:${nonce}`
}

export function namedChatThreadMatches(
  key: string,
  kind: ChatPartnerKind,
  id: number,
) {
  const nonce = key.split(':')[3]
  return (
    !!nonce &&
    NAMED_THREAD_NONCE.test(nonce) &&
    id <= 0x7fffffff &&
    key === namedChatThreadKey(kind, id, nonce)
  )
}

function bodyRecord(input: unknown) {
  return input !== null && typeof input === 'object' && !Array.isArray(input)
    ? (input as Record<string, unknown>)
    : null
}

export function parseChatThreadTitle(value: unknown) {
  if (typeof value !== 'string') return null
  // eslint-disable-next-line no-control-regex
  if (/[\u0000-\u001f\u007f]/.test(value)) return null
  const title = value.trim()
  return title.length > 0 && title.length <= CHAT_THREAD_TITLE_LIMIT
    ? title
    : null
}

function parseProjectSlug(value: unknown): string | null | undefined {
  if (value === null) return null
  if (typeof value === 'string' && /^[a-z0-9][a-z0-9-]{0,254}$/.test(value))
    return value
}

export function parseNamedChatThread(input: unknown) {
  const row = bodyRecord(input)
  if (!row) return { kind: 'invalid' as const }
  if (!('title' in row || 'projectSlug' in row || 'requestId' in row))
    return { kind: 'legacy' as const }
  const title = parseChatThreadTitle(row.title)
  const projectSlug = parseProjectSlug(row.projectSlug)
  if (
    !title ||
    projectSlug === undefined ||
    typeof row.requestId !== 'string' ||
    !NAMED_THREAD_NONCE.test(row.requestId) ||
    Object.keys(row).some(
      (key) =>
        ![
          'title',
          'projectSlug',
          'requestId',
          'partnerKind',
          'partnerId',
        ].includes(key),
    )
  )
    return { kind: 'invalid' as const }
  return {
    kind: 'named' as const,
    title,
    projectSlug,
    nonce: row.requestId,
  }
}

export function parseChatThreadMetadata(input: unknown) {
  const row = bodyRecord(input)
  if (
    !row ||
    !Object.keys(row).length ||
    Object.keys(row).some((key) => key !== 'title' && key !== 'projectSlug')
  )
    return null
  const title = 'title' in row ? parseChatThreadTitle(row.title) : undefined
  const projectSlug =
    'projectSlug' in row ? parseProjectSlug(row.projectSlug) : undefined
  if (title === null || ('projectSlug' in row && projectSlug === undefined))
    return null
  return { title, projectSlug }
}

/** Choosing a visible partner is enough; let the owner rename the thread later. */
export function initialNamedChatTitle(
  input: string,
  partnerName: string,
): string | null {
  return input.trim()
    ? parseChatThreadTitle(input)
    : (parseChatThreadTitle(
        partnerName.trim().slice(0, CHAT_THREAD_TITLE_LIMIT),
      ) ?? 'New conversation')
}
