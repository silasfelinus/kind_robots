import { parsePartnerRef, type ChatPartnerKind } from './chatFriend'

export const CHAT_PARTNER_HISTORY_PAGE = 25

const PARTNER_COLUMN = {
  BOT: 'botId',
  CHARACTER: 'characterId',
  FORUM_BOT: 'forumBotId',
} as const satisfies Record<ChatPartnerKind, string>

export type PartnerThreadHistoryRow = {
  id: number
  title: string | null
  createdAt: string
  lastMessageAt: string | null
  unreadCount: number
}

function positiveId(value: unknown) {
  if (typeof value !== 'string' || !/^[1-9][0-9]{0,9}$/.test(value)) return null
  const id = Number(value)
  return id <= 0x7fffffff ? id : null
}

export function parsePartnerHistoryQuery(query: Record<string, unknown>) {
  const id = positiveId(query.partnerId)
  const before =
    query.before === undefined ? undefined : positiveId(query.before)
  if (!id || before === null) return null
  const partner = parsePartnerRef({
    partnerKind: query.partnerKind,
    partnerId: id,
  })
  return partner ? { partner, before } : null
}

export function partnerHistoryWhere(
  userId: number,
  { partner, before }: NonNullable<ReturnType<typeof parsePartnerHistoryQuery>>,
) {
  return {
    userId,
    passedAt: null,
    partnerKind: partner.kind,
    [PARTNER_COLUMN[partner.kind]]: partner.id,
    ...(before ? { id: { lt: before } } : {}),
  }
}

export function historyWindow<T extends { id: number }>(rows: T[]) {
  const items = rows.slice(0, CHAT_PARTNER_HISTORY_PAGE)
  return {
    items,
    nextBefore: rows.length > items.length ? (items.at(-1)?.id ?? null) : null,
  }
}

export const defaultThreadTitle = (id: number) => 'Conversation ' + id
