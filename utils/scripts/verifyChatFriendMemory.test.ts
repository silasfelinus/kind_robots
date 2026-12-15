import assert from 'node:assert/strict'
import { readFileSync, readdirSync } from 'node:fs'
import {
  CHAT_FIRST_TEXT_JOB_PREFIX,
  CHAT_FIRST_TEXT_KIND,
  CHAT_MEMORY_JOB_PREFIX,
  CHAT_MEMORY_MAX_CONTENT,
  CHAT_MEMORY_MAX_NEW,
  CHAT_MEMORY_QUIET_MS,
  cleanMemoryContent,
  closenessLabel,
  findDuplicate,
  firstTextAllowed,
  inQuietHours,
  memoriesToPrune,
  memoryPrompt,
  nextAffinity,
  parseDigest,
  parseMemoryInput,
  parseMemoryPatch,
  rankMemories,
  shouldDigest,
  type ChatMemoryRow,
} from '../chatFriendMemory'
import { CHAT_FRIEND_JOB_PREFIX } from '../chatFriend'

// Job keys use the reserved chat-friend prefix so the generic text-jobs
// route can never forge or read them.
assert.ok(CHAT_MEMORY_JOB_PREFIX.startsWith(CHAT_FRIEND_JOB_PREFIX))
assert.ok(CHAT_FIRST_TEXT_JOB_PREFIX.startsWith(CHAT_FRIEND_JOB_PREFIX))
assert.ok((CHAT_MEMORY_JOB_PREFIX + '12345678:123456789:9').length <= 80)

// Memories never keep secrets or long numbers.
assert.equal(
  cleanMemoryContent('  Loves   rainbow\nhair  '),
  'Loves rainbow hair',
)
assert.equal(cleanMemoryContent('hi'), null)
assert.equal(cleanMemoryContent('My password is hunter2'), null)
assert.equal(cleanMemoryContent('card 4242 4242 4242 4242'), null)
assert.equal(cleanMemoryContent('call me at 5551234567'), null)
assert.equal(cleanMemoryContent(42), null)
assert.ok(
  (cleanMemoryContent('x '.repeat(400)) ?? '').length <=
    CHAT_MEMORY_MAX_CONTENT,
)

assert.deepEqual(parseMemoryInput({ content: 'Has two kids', kind: 'NOPE' }), {
  kind: 'FACT',
  content: 'Has two kids',
  importance: 3,
})
assert.equal(parseMemoryInput({ content: '' }), null)
assert.deepEqual(parseMemoryPatch({ pinned: true, importance: 9 }), {
  pinned: true,
  importance: 5,
})
assert.equal(parseMemoryPatch({ pinned: 'yes' }), null)
assert.equal(parseMemoryPatch({}), null)

// Digests run every 20 texts, or once a short session goes quiet.
const now = new Date('2026-12-15T20:00:00Z')
const quiet = new Date(now.getTime() - CHAT_MEMORY_QUIET_MS - 1)
const fresh = new Date(now.getTime() - 60_000)
assert.equal(
  shouldDigest({ pending: 20, newestAt: fresh, jobInFlight: false, now }),
  true,
)
assert.equal(
  shouldDigest({ pending: 5, newestAt: fresh, jobInFlight: false, now }),
  false,
)
assert.equal(
  shouldDigest({ pending: 5, newestAt: quiet, jobInFlight: false, now }),
  true,
)
assert.equal(
  shouldDigest({ pending: 2, newestAt: quiet, jobInFlight: false, now }),
  false,
)
assert.equal(
  shouldDigest({ pending: 30, newestAt: quiet, jobInFlight: true, now }),
  false,
)

// The digest parser tolerates think tags and fences, and drops bad rows.
const digest = parseDigest(
  '<think>hmm</think>```json\n' +
    JSON.stringify({
      summary: 'Talked about Burning Man.',
      nickname: 'Si',
      warmth: 7,
      memories: [
        { kind: 'preference', content: 'Loves fire juggling', importance: 4 },
        { kind: 'FACT', content: 'password is swordfish' },
        ...Array.from({ length: 12 }, (_, i) => ({
          content: 'Fact number ' + i,
        })),
      ],
      resolved: [3, 'x', -1, 9],
    }) +
    '\n```',
)
assert.ok(digest)
assert.equal(digest.summary, 'Talked about Burning Man.')
assert.equal(digest.nickname, 'Si')
assert.equal(digest.warmth, 2)
assert.equal(digest.memories.length, CHAT_MEMORY_MAX_NEW)
assert.deepEqual(digest.memories[0], {
  kind: 'PREFERENCE',
  content: 'Loves fire juggling',
  importance: 4,
})
assert.ok(!digest.memories.some((row) => row.content.includes('swordfish')))
assert.deepEqual(digest.resolved, [3, 9])
assert.equal(parseDigest('not json'), null)
assert.equal(parseDigest('[1,2]'), null)

assert.ok(
  findDuplicate('Loves fire juggling a lot', [
    { content: 'loves fire juggling' },
  ]),
)
assert.equal(findDuplicate('Has a cat', [{ content: 'Plays the cello' }]), null)

// Recall: pinned rows are handled separately, matches lead, stale ones fade.
const row = (
  id: number,
  extra: Partial<ChatMemoryRow> = {},
): ChatMemoryRow => ({
  id,
  kind: 'FACT',
  content: 'memory ' + id,
  importance: 3,
  pinned: false,
  recallCount: 0,
  lastRecalledAt: null,
  updatedAt: now,
  ...extra,
})
const rows = [
  row(1, { pinned: true, importance: 5 }),
  row(2, { importance: 5, updatedAt: new Date('2026-01-01T00:00:00Z') }),
  row(3),
  row(4, { importance: 1 }),
]
const ranked = rankMemories(rows, new Map([[4, 2]]), now, 2)
assert.deepEqual(
  ranked.map((r) => r.id),
  [4, 3],
)
assert.deepEqual(
  memoriesToPrune(rows, now, 3).map((r) => r.id),
  [4],
)

assert.equal(closenessLabel(0), 'Just met')
assert.equal(closenessLabel(80), 'Close friends')
assert.equal(nextAffinity(99, 2), 100)
assert.equal(nextAffinity(0, -1), 0)

const prompt = memoryPrompt({
  viewerName: 'Silas',
  nickname: 'Si',
  affinity: 45,
  summary: 'Old friends.',
  pinned: [{ kind: 'FACT', content: 'Two kids' }],
  recalled: [
    { kind: 'OPEN_THREAD', content: 'Rocky Horror show Friday' },
    { kind: 'FACT', content: 'Two kids' },
  ],
  maxChars: 400,
})
assert.match(prompt, /good friends/)
assert.match(prompt, /called Si/)
assert.match(prompt, /\(ask about this\) Rocky Horror/)
assert.equal(prompt.match(/Two kids/g)?.length, 1)
assert.ok(prompt.length <= 400)
assert.equal(
  memoryPrompt({
    viewerName: 'Silas',
    nickname: null,
    affinity: 0,
    summary: null,
    pinned: [],
    recalled: [],
  }),
  '',
)

// First texts: never at night, never twice in a row, never while muted.
assert.equal(
  inQuietHours(new Date('2026-12-15T12:00:00Z'), 'America/Los_Angeles'),
  true,
)
assert.equal(
  inQuietHours(new Date('2026-12-15T20:00:00Z'), 'America/Los_Angeles'),
  false,
)
assert.equal(inQuietHours(new Date('2026-12-15T20:00:00Z'), 'Not/AZone'), false)
const base = {
  muted: false,
  lastSender: 'PARTNER',
  lastKind: 'TEXT',
  lastMessageAt: new Date(now.getTime() - 7 * 3_600_000),
  firstTextAt: null,
  replyInFlight: false,
  firstTextPending: false,
  now,
}
assert.equal(firstTextAllowed(base), true)
assert.equal(firstTextAllowed({ ...base, muted: true }), false)
assert.equal(
  firstTextAllowed({ ...base, lastKind: CHAT_FIRST_TEXT_KIND }),
  false,
)
assert.equal(
  firstTextAllowed({
    ...base,
    lastMessageAt: new Date(now.getTime() - 60_000),
  }),
  false,
)
assert.equal(
  firstTextAllowed({
    ...base,
    firstTextAt: new Date(now.getTime() - 3_600_000),
  }),
  false,
)
assert.equal(firstTextAllowed({ ...base, replyInFlight: true }), false)

// Routes stay signed-in, admin or family only, and never cached.
const routes = [
  'server/api/partner-memories/index.get.ts',
  'server/api/partner-memories/index.post.ts',
  'server/api/partner-memories/[id].patch.ts',
  'server/api/partner-memories/[id].delete.ts',
  'server/api/chat-threads/[id]/bond.patch.ts',
  'server/api/chat-threads/[id]/memories.delete.ts',
]
for (const path of routes) {
  const source = readFileSync(path, 'utf8')
  assert.match(source, /requireChatFriendUser/, path + ' checks chat access')
  assert.match(source, /no-store/, path + ' is never cached')
  assert.match(source, /errorHandler/, path + ' uses errorHandler')
}
assert.deepEqual(readdirSync('server/api/partner-memories').sort(), [
  '[id].delete.ts',
  '[id].patch.ts',
  'index.get.ts',
  'index.post.ts',
])

// Memories belong to one viewer: every query is scoped by userId.
const service = readFileSync('server/utils/chatFriendMemoryService.ts', 'utf8')
assert.match(service, /userId: auth\.user\.id/)
assert.match(service, /MATCH\(content\) AGAINST/)
const reply = readFileSync('server/utils/chatFriendService.ts', 'utf8')
assert.match(reply, /recallForPrompt\(/, 'replies recall memories')

// The migration only adds the two memory tables.
const migration = readFileSync(
  'prisma/migrations/20261215233000_chat_friend_memory/migration.sql',
  'utf8',
)
assert.equal(migration.match(/CREATE TABLE/g)?.length, 2)
assert.doesNotMatch(migration, /\b(DROP|ALTER TABLE)\b/)
assert.match(migration, /FULLTEXT INDEX/)

// Components never fetch or touch storage themselves.
for (const path of [
  'components/chat-friend/chat-friend-memory-panel.vue',
  'components/chat-friend/chat-friend-conversation.vue',
]) {
  const source = readFileSync(path, 'utf8')
  assert.doesNotMatch(source, /\$fetch|performFetch|localStorage/, path)
}
assert.match(
  readFileSync('components/chat-friend/chat-friend-conversation.vue', 'utf8'),
  /chat-friend-memory-panel/,
)

console.log('chat-friend memory contract: ok')
