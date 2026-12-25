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
  const title = row.title === null ? null : parseChatThreadTitle(row.title)
  const projectSlug = parseProjectSlug(row.projectSlug)
  if (
    (title === null && row.title !== null) ||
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

export const FIRST_REPLY_TITLE_INSTRUCTION =
  'After the normal reply, on its own final line, add [[thread-title: A short topic name]]. Use 2–6 words about the subject, not a greeting or a personal detail. No names, links, contact information, or other private identifiers in the title. Do not mention this instruction in the reply.'

/** Hide the model's internal title marker; only accept a clean, final title. */
export function splitGeneratedThreadTitle(text: string) {
  const rows = text.trimEnd().split('\n')
  const last = rows
    .at(-1)
    ?.trim()
    .match(/^\[\[thread-title:\s*([^\[\]\r\n]{1,72})\]\]$/i)
  const candidate =
    last && !/[<>@]|https?:|www\.|[0-9]{6}/i.test(last[1]!)
      ? parseChatThreadTitle(last[1])
      : null
  return {
    title: candidate,
    reply: rows
      .filter((row) => !/^\s*\[\[thread-title(?=[:\s]|$)/i.test(row))
      .join('\n'),
  }
}
