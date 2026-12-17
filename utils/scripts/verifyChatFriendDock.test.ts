import assert from 'node:assert/strict'
import { existsSync, readFileSync } from 'node:fs'
import {
  CHAT_DOCK_FAST_POLL_MS,
  CHAT_DOCK_FULL_PAGE,
  CHAT_DOCK_HIDDEN_POLL_MS,
  CHAT_DOCK_SLOW_POLL_MS,
  badgeText,
  buttonCaption,
  dockButtonVisible,
  dockPollDelay,
  dockSections,
  findHostPreset,
  isFullChatPage,
  moveFavorite,
  nextFavoriteId,
  parseFavoriteOrder,
} from '../chatFriendDock'

const on = { allowed: true, enabled: true, showChatButton: true, path: '/' }
assert.equal(dockButtonVisible(on), true)
assert.equal(dockButtonVisible({ ...on, showChatButton: null }), true)
assert.equal(dockButtonVisible({ ...on, allowed: false }), false)
assert.equal(dockButtonVisible({ ...on, enabled: false }), false)
assert.equal(dockButtonVisible({ ...on, showChatButton: false }), false)
assert.equal(dockButtonVisible({ ...on, path: CHAT_DOCK_FULL_PAGE }), false)
assert.equal(isFullChatPage('/serendipity/?chat=3'), true)
assert.equal(isFullChatPage('/serendipity-notes'), false)
assert.equal(isFullChatPage('/admin/chat-friend'), false)

const card = (name: string, isPreset = true) => ({
  key: name.toLowerCase(),
  name,
  isPreset,
})
assert.equal(
  findHostPreset([card('Zuzu'), card('serendipity ')])?.name,
  'serendipity ',
)
assert.equal(findHostPreset([card('Serendipity', false)]), null)

const thread = (
  id: number,
  name: string,
  at: string | null,
  favoriteOrder: number | null = null,
  isPreset = false,
) => ({
  id,
  isFavorite: favoriteOrder !== null,
  favoriteOrder,
  lastMessageAt: at,
  partner: card(name, isPreset),
})
const sections = dockSections(
  [
    thread(1, 'Old', '2026-12-01T00:00:00Z'),
    thread(2, 'Fav B', '2026-12-10T00:00:00Z', 2),
    thread(3, 'Serendipity', '2026-11-01T00:00:00Z', null, true),
    thread(4, 'New', '2026-12-14T00:00:00Z'),
    thread(5, 'Fav A', null, 1),
    thread(6, 'Never', null),
  ],
  2,
)
assert.equal(sections.host?.id, 3, 'Serendipity is pinned first')
assert.deepEqual(
  sections.favorites.map((row) => row.id),
  [5, 2],
)
assert.deepEqual(
  sections.recent.map((row) => row.id),
  [4, 1],
  'recent chats are newest first and capped',
)

assert.deepEqual(moveFavorite([5, 2, 7], 2, -1), [2, 5, 7])
assert.deepEqual(moveFavorite([5, 2, 7], 2, 1), [5, 7, 2])
assert.equal(moveFavorite([5, 2, 7], 5, -1), null)
assert.equal(moveFavorite([5, 2, 7], 7, 1), null)
assert.equal(moveFavorite([5, 2, 7], 9, 1), null)

assert.equal(nextFavoriteId([], 3), null)
assert.equal(nextFavoriteId([5, 2, 7], null), 5)
assert.equal(nextFavoriteId([5, 2, 7], 2), 7)
assert.equal(nextFavoriteId([5, 2, 7], 7), 5)
assert.equal(nextFavoriteId([5, 2, 7], 99), 5)

assert.deepEqual(parseFavoriteOrder({ order: [3, '4'] }), [3, 4])
assert.deepEqual(parseFavoriteOrder({ order: [] }), [])
assert.equal(parseFavoriteOrder({ order: [3, 3] }), null)
assert.equal(parseFavoriteOrder({ order: [0] }), null)
assert.equal(parseFavoriteOrder({ order: [1.5] }), null)
assert.equal(parseFavoriteOrder({ order: 'nope' }), null)
assert.equal(parseFavoriteOrder([1, 2]), null)

assert.equal(dockPollDelay(true, false), CHAT_DOCK_FAST_POLL_MS)
assert.equal(dockPollDelay(false, false), CHAT_DOCK_SLOW_POLL_MS)
assert.equal(dockPollDelay(true, true), CHAT_DOCK_HIDDEN_POLL_MS)

assert.equal(badgeText(0), '')
assert.equal(badgeText(7), '7')
assert.equal(badgeText(140), '99+')
assert.equal(buttonCaption(null), 'Messages')
assert.equal(
  buttonCaption({ name: 'Zuzu', label: 'Ghost Trail' }),
  'Zuzu · Ghost Trail',
)
assert.equal(buttonCaption({ name: 'Zuzu', label: '' }), 'Zuzu')

const read = (path: string) => {
  assert.ok(existsSync(path), path + ' exists')
  return readFileSync(path, 'utf8')
}

const schema = read('prisma/schema.prisma')
assert.match(schema, /showChatButton\s+Boolean\s+@default\(true\)/)
const migration = read(
  'prisma/migrations/20261215223000_user_show_chat_button/migration.sql',
)
assert.match(
  migration,
  /ALTER TABLE `User` ADD COLUMN `showChatButton` BOOLEAN NOT NULL DEFAULT true;/,
)
assert.doesNotMatch(
  migration,
  /DROP|RENAME|MODIFY/i,
  'the migration is additive',
)

const consent = read('server/api/users/me/consent.patch.ts')
assert.match(consent, /'showChatButton'/)

const app = read('app.vue')
assert.match(app, /<LazyChatFriendDock v-if="chatDockEligible" \/>/)
assert.match(app, /userStore\.isAdmin \|\| userStore\.isFamily/)

const settings = read('components/user/account-settings.vue')
assert.match(settings, /updateConsent\(\{ showChatButton: checked \}\)/)

const unread = read('server/api/chat-threads/unread.get.ts')
assert.match(unread, /requireChatFriendUser/)
assert.match(unread, /userId: auth\.user\.id/)
const favorites = read('server/api/chat-threads/favorites.patch.ts')
assert.match(favorites, /requireChatFriendUser/)
assert.match(favorites, /isFavorite: true/)

for (const file of [
  'components/chat-friend/chat-friend-dock.vue',
  'components/chat-friend/chat-friend-dock-list.vue',
  'components/chat-friend/chat-friend-dock-row.vue',
  'components/chat-friend/chat-friend-dock-picker.vue',
]) {
  const source = read(file)
  assert.doesNotMatch(
    source,
    /\$fetch|performFetch|localStorage/,
    file + ' leaves fetching to stores',
  )
}

console.log('verifyChatFriendDock: ok')
