// utils/chatFriendDock.ts
//
// Pure rules for the Chat Friend corner button (voice chat plan phase 2),
// shared by its store, the favorites route and the contract test: who sees
// the button, how the messages drawer is ordered (Serendipity first, pinned
// favorites next, then recent chats), how favorites move and cycle, and how
// often the badge checks for new texts.

export const CHAT_DOCK_HOST_NAME = 'Serendipity'
export const CHAT_DOCK_RECENT_LIMIT = 12
export const CHAT_DOCK_FAST_POLL_MS = 6000
export const CHAT_DOCK_SLOW_POLL_MS = 20000
export const CHAT_DOCK_HIDDEN_POLL_MS = 60000
export const CHAT_DOCK_LONG_PRESS_MS = 550
export const CHAT_DOCK_FULL_PAGE = '/admin/serendipity'

export type DockThreadLike = {
  id: number
  isFavorite: boolean
  favoriteOrder: number | null
  lastMessageAt: string | null
  partner: { key: string; name: string; isPreset: boolean }
}

export type DockPartnerLike = { key: string; name: string; isPreset: boolean }

export function dockButtonVisible(input: {
  allowed: boolean
  enabled: boolean
  showChatButton: boolean | null | undefined
  path: string
}): boolean {
  if (!input.allowed || !input.enabled) return false
  if (input.showChatButton === false) return false
  const clean = cleanDockPath(input.path)
  return (
    clean !== CHAT_DOCK_FULL_PAGE &&
    clean !== '/artjob' &&
    clean !== '/admin/artjob' &&
    !clean.startsWith('/play/')
  )
}

function cleanDockPath(path: string): string {
  return path.split(/[?#]/)[0]!.replace(/\/+$/, '')
}

export function isFullChatPage(path: string): boolean {
  return cleanDockPath(path) === CHAT_DOCK_FULL_PAGE
}

export function isHostPartner(partner: DockPartnerLike | null | undefined) {
  return (
    !!partner &&
    partner.isPreset &&
    partner.name.trim().toLowerCase() === CHAT_DOCK_HOST_NAME.toLowerCase()
  )
}

export function findHostPreset<T extends DockPartnerLike>(
  presets: readonly T[],
): T | null {
  return presets.find((card) => isHostPartner(card)) ?? null
}

function byFavoriteOrder(a: DockThreadLike, b: DockThreadLike) {
  return (a.favoriteOrder ?? 0) - (b.favoriteOrder ?? 0) || a.id - b.id
}

function byNewest(a: DockThreadLike, b: DockThreadLike) {
  return (
    new Date(b.lastMessageAt ?? 0).getTime() -
      new Date(a.lastMessageAt ?? 0).getTime() || b.id - a.id
  )
}

/** The messages drawer: the Serendipity thread pinned first, then the
 * pinned favorites in their order, then the newest other chats. */
export function dockSections<T extends DockThreadLike>(
  threads: readonly T[],
  limit = CHAT_DOCK_RECENT_LIMIT,
): { host: T | null; favorites: T[]; recent: T[] } {
  const host = threads.find((row) => isHostPartner(row.partner)) ?? null
  const rest = threads.filter((row) => row !== host)
  return {
    host,
    favorites: rest.filter((row) => row.isFavorite).sort(byFavoriteOrder),
    recent: rest
      .filter((row) => !row.isFavorite)
      .sort(byNewest)
      .slice(0, limit),
  }
}

export function olderDockThreads<T extends DockThreadLike>(
  threads: readonly T[],
): T[] {
  const sections = dockSections(threads)
  const visibleIds = new Set([
    sections.host?.id,
    ...sections.favorites.map((row) => row.id),
    ...sections.recent.map((row) => row.id),
  ])
  return threads.filter((row) => !visibleIds.has(row.id)).sort(byNewest)
}

/** Moves one favorite up or down, returning the new id order, or null when
 * it is already at that end or not a favorite. */
export function moveFavorite(
  order: readonly number[],
  id: number,
  step: -1 | 1,
): number[] | null {
  const index = order.indexOf(id)
  const target = index + step
  if (index < 0 || target < 0 || target >= order.length) return null
  const next = [...order]
  next[index] = order[target]!
  next[target] = id
  return next
}

/** The favorite a long press on the button switches to: the one after the
 * chat that is showing, wrapping round, or the first. */
export function nextFavoriteId(
  favorites: readonly number[],
  currentId: number | null,
): number | null {
  if (!favorites.length) return null
  const index = currentId === null ? -1 : favorites.indexOf(currentId)
  return favorites[(index + 1) % favorites.length] ?? null
}

export function parseFavoriteOrder(value: unknown): number[] | null {
  if (!value || typeof value !== 'object' || Array.isArray(value)) return null
  const order = (value as { order?: unknown }).order
  if (!Array.isArray(order) || order.length > 200) return null
  const ids = order.map((item) => Number(item))
  if (ids.some((id) => !Number.isSafeInteger(id) || id <= 0)) return null
  if (new Set(ids).size !== ids.length) return null
  return ids
}

export function dockPollDelay(waiting: boolean, hidden: boolean): number {
  if (hidden) return CHAT_DOCK_HIDDEN_POLL_MS
  return waiting ? CHAT_DOCK_FAST_POLL_MS : CHAT_DOCK_SLOW_POLL_MS
}

export function badgeText(count: number): string {
  if (count <= 0) return ''
  return count > 99 ? '99+' : String(count)
}

export function buttonCaption(
  partner: { name: string; label: string } | null,
): string {
  if (!partner) return 'Messages'
  return partner.label ? partner.name + ' · ' + partner.label : partner.name
}
