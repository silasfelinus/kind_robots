// utils/chatFriend.ts
//
// Pure rules for Chat Friend texting (chat-friend phase 1), shared by the
// Nitro routes, the store and the contract test: partner keys, receipt
// statuses read from a reply's TextJob, the texting prompt, reply cleanup
// with its expression tag, and the in-character "busy" lines shown while art
// holds the GPU.
import { withoutReasoning } from './replyReasoning'
import { withoutServiceDetails } from './serendipityChatTools'

export const CHAT_FRIEND_JOB_PREFIX = 'chat-friend:'
export const CHAT_FRIEND_MAX_TEXT = 1200
export const CHAT_FRIEND_HISTORY = 16
export const CHAT_FRIEND_HISTORY_CHARS = 6000
export const CHAT_FRIEND_REPLY_TOKENS = 220
// High enough for the home computer to answer after the picture it is drawing.
// Below 80 a text waited about 20 minutes, then often ran out of time.
export const CHAT_FRIEND_REPLY_PRIORITY = 90
export const CHAT_FRIEND_REPLY_DEADLINE_MS = 45 * 60_000

export const CHAT_PARTNER_KINDS = ['BOT', 'CHARACTER', 'FORUM_BOT'] as const
/** FORUM_BOT is a writer, artist or director from Rainbow Butterflies. */
export type ChatPartnerKind = (typeof CHAT_PARTNER_KINDS)[number]

/** The three columns that say who a thread is with; one of them is set. */
export type ChatPartnerColumns = {
  botId: number | null
  characterId: number | null
  forumBotId: number | null
}

export function chatPartnerColumns(
  kind: ChatPartnerKind,
  id: number,
): ChatPartnerColumns {
  return {
    botId: kind === 'BOT' ? id : null,
    characterId: kind === 'CHARACTER' ? id : null,
    forumBotId: kind === 'FORUM_BOT' ? id : null,
  }
}

export const CHAT_SENDERS = ['USER', 'PARTNER', 'SYSTEM'] as const
export type ChatSender = (typeof CHAT_SENDERS)[number]

export const CHAT_MESSAGE_STATUSES = [
  'DELIVERED',
  'READ',
  'DONE',
  'FAILED',
] as const
export type ChatMessageStatus = (typeof CHAT_MESSAGE_STATUSES)[number]

export const CHAT_EXPRESSIONS = [
  'NEUTRAL',
  'JOYFUL',
  'SORROWFUL',
  'AFRAID',
  'SURPRISED',
  'ANXIOUS',
  'PROUD',
  'LOVING',
  'LAUGHING',
  'THINKING',
  'SHRUGGING',
  'WINKING',
  'FACEPALMING',
  'CHEERING',
  'WHISPERING',
  'SHOUTING',
] as const
export type ChatExpression = (typeof CHAT_EXPRESSIONS)[number]

export type PartnerActivity = 'idle' | 'delivered' | 'busy' | 'typing'

export type ChatPartnerCard = {
  kind: ChatPartnerKind
  id: number
  key: string
  name: string
  label: string
  imagePath: string | null
  isPreset: boolean
  isMature: boolean
  /** Set when the partner is one of the sisters (utils/voiceNote.ts). */
  companion?: 'serendipity' | 'sabrina'
  /** A Rainbow bot's own kind: TEXT, ART or DIRECTOR. */
  forumKind?: string
}

const PARTNER_KEY_PREFIX: Readonly<Record<ChatPartnerKind, string>> = {
  BOT: 'bot:',
  CHARACTER: 'character:',
  FORUM_BOT: 'forum:',
}

export function partnerKey(kind: ChatPartnerKind, id: number): string {
  return PARTNER_KEY_PREFIX[kind] + id
}

export function isChatPartnerKind(value: unknown): value is ChatPartnerKind {
  return (CHAT_PARTNER_KINDS as readonly unknown[]).includes(value)
}

export function parsePartnerRef(
  value: unknown,
): { kind: ChatPartnerKind; id: number } | null {
  if (!value || typeof value !== 'object' || Array.isArray(value)) return null
  const row = value as Record<string, unknown>
  const kind = row.partnerKind
  const id = Number(row.partnerId)
  if (!isChatPartnerKind(kind)) return null
  if (!Number.isSafeInteger(id) || id <= 0) return null
  return { kind, id }
}

export function parseChatText(
  value: unknown,
): { content: string; requestId: string } | null {
  if (!value || typeof value !== 'object' || Array.isArray(value)) return null
  const row = value as Record<string, unknown>
  if (typeof row.content !== 'string' || typeof row.requestId !== 'string')
    return null
  const content = row.content.replace(/\r\n?/g, '\n').trim()
  const requestId = row.requestId.trim().toLowerCase()
  if (!content || content.length > CHAT_FRIEND_MAX_TEXT) return null
  if (!/^[a-f0-9-]{8,64}$/.test(requestId)) return null
  return { content, requestId }
}

export function replyJobKey(threadId: number, messageId: number): string {
  return CHAT_FRIEND_JOB_PREFIX + threadId + ':' + messageId
}

/** A USER text's receipt, from the TextJob that answers it. */
export function receiptFromJob(jobStatus: string): ChatMessageStatus {
  if (jobStatus === 'PENDING') return 'DELIVERED'
  if (jobStatus === 'CLAIMED') return 'READ'
  if (jobStatus === 'DONE') return 'DONE'
  return 'FAILED'
}

export function partnerActivity(
  waiting: ChatMessageStatus | null,
  artBusy: boolean,
): PartnerActivity {
  if (waiting === 'READ') return 'typing'
  if (waiting === 'DELIVERED') return artBusy ? 'busy' : 'delivered'
  return 'idle'
}

const AWAY_LINES = [
  '{name} is busy, will text back soon',
  '{name} is in the middle of something, back in a bit',
  '{name} saw it pop up, will reply when free',
  '{name} is tied up right now, hang tight',
  '{name} says: give me a minute!',
]

export const CHAT_FRIEND_AWAY_LINE_MAX = 120
export const CHAT_FRIEND_AWAY_LINES_MAX = 8

/** Cleans a list of away lines: trimmed, one line each, deduped, capped. */
export function normalizeAwayLines(value: unknown): string[] | null {
  if (!Array.isArray(value)) return null
  const lines: string[] = []
  for (const item of value) {
    if (typeof item !== 'string') return null
    const line = item.replace(/\s+/g, ' ').trim()
    if (!line) continue
    if (line.length > CHAT_FRIEND_AWAY_LINE_MAX) return null
    if (!lines.includes(line)) lines.push(line)
  }
  if (lines.length > CHAT_FRIEND_AWAY_LINES_MAX) return null
  return lines
}

/** Reads the serialized awayLines column; bad data falls back to none. */
export function parseAwayLines(raw: string | null | undefined): string[] {
  if (!raw) return []
  try {
    return normalizeAwayLines(JSON.parse(raw)) ?? []
  } catch {
    return []
  }
}

export function serializeAwayLines(lines: readonly string[]): string | null {
  return lines.length ? JSON.stringify(lines) : null
}

export function awayLine(
  name: string,
  seed: number,
  custom: readonly string[] = [],
): string {
  const lines = custom.length ? custom : AWAY_LINES
  const index = Math.abs(Math.trunc(seed)) % lines.length
  return (lines[index] ?? AWAY_LINES[0]!).replaceAll('{name}', name)
}

export function textingInstruction(viewerName: string): string {
  return [
    `You are texting with ${viewerName} on their phone. Reply as a text message.`,
    'Write 1 to 3 short sentences in your own voice. Casual, warm, specific.',
    'No lists, no headings, no stage directions, no narration in asterisks.',
    'Ask a question back now and then, the way a friend would.',
    'Finish with exactly one mood tag on its own at the very end, chosen from: ' +
      CHAT_EXPRESSIONS.map((tag) => '[' + tag + ']').join(' '),
  ].join('\n')
}

export type HistoryLine = { sender: string; content: string }

/** Oldest-first chat turns for the model: double texts are merged into one
 * user turn, and the window is trimmed from the oldest end to fit. */
export function historyMessages(
  lines: readonly HistoryLine[],
  limit = CHAT_FRIEND_HISTORY,
  maxChars = CHAT_FRIEND_HISTORY_CHARS,
): { role: 'user' | 'assistant'; content: string }[] {
  const turns: { role: 'user' | 'assistant'; content: string }[] = []
  for (const line of lines.slice(-limit)) {
    if (line.sender !== 'USER' && line.sender !== 'PARTNER') continue
    const role = line.sender === 'USER' ? 'user' : 'assistant'
    const content = withoutServiceDetails(line.content)
    const last = turns[turns.length - 1]
    if (last && last.role === role) last.content += '\n' + content
    else turns.push({ role, content })
  }
  let total = turns.reduce((sum, turn) => sum + turn.content.length, 0)
  while (turns.length > 1 && total > maxChars) {
    total -= turns.shift()!.content.length
  }
  while (turns.length && turns[0]!.role !== 'user') turns.shift()
  return turns
}

/** Strips thinking text and the trailing mood tag from a model reply. */
export function cleanReply(raw: string): {
  content: string
  expression: ChatExpression | null
} {
  let text = withoutReasoning(raw).trim()
  let expression: ChatExpression | null = null
  const tags = [...text.matchAll(/\[([A-Za-z_]{3,16})\]/g)]
  for (const tag of tags) {
    const key = tag[1]!.toUpperCase()
    if ((CHAT_EXPRESSIONS as readonly string[]).includes(key))
      expression = key as ChatExpression
  }
  const bare = /\n\s*\**([A-Z]{5,11})\**\s*$/.exec(text)
  if (bare && (CHAT_EXPRESSIONS as readonly string[]).includes(bare[1]!)) {
    expression ??= bare[1] as ChatExpression
    text = text.slice(0, bare.index)
  }
  text = text
    .replace(/\[([A-Za-z_]{3,16})\]/g, (match, key: string) =>
      (CHAT_EXPRESSIONS as readonly string[]).includes(key.toUpperCase())
        ? ''
        : match,
    )
    .replace(/[ \t]+\n/g, '\n')
    .replace(/\n{3,}/g, '\n\n')
    .trim()
  if (text.length > CHAT_FRIEND_MAX_TEXT * 2)
    text = text.slice(0, CHAT_FRIEND_MAX_TEXT * 2).trim()
  return { content: text, expression }
}

/** A persisted message wins over its in-flight bubble, never over identical text from a different send. */
export function withPendingChatMessages<
  T extends { sendReceipt?: string | null },
>(saved: readonly T[], pending: readonly T[]): T[] {
  const received = new Set(
    saved.flatMap((message) =>
      message.sendReceipt ? [message.sendReceipt] : [],
    ),
  )
  return [
    ...saved,
    ...pending.filter(
      (message) => !message.sendReceipt || !received.has(message.sendReceipt),
    ),
  ]
}
