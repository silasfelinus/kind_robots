import assert from 'node:assert/strict'
import { existsSync, readFileSync, readdirSync } from 'node:fs'
import {
  CHAT_CALL_IDLE_MS,
  CHAT_CALL_JOB_PREFIX,
  CHAT_CALL_MAX_TURN,
  CHAT_CALL_RING_MS,
  CHAT_CALL_STALE_MS,
  CHAT_CALL_SUMMARY_KIND,
  CHAT_CALL_TURN_KIND,
  CHAT_CALL_VOICES,
  PROTECT_ART_CONTROL_ID,
  callEndLine,
  callExpiry,
  callJobKey,
  callSummaryLine,
  callVoiceFor,
  conversationHint,
  isLiveCallStatus,
  parseCallTurn,
  parseEndReason,
  speakableText,
  splitSentences,
} from '../chatFriendCall'
import { CHAT_FRIEND_JOB_PREFIX } from '../chatFriend'

const read = (path: string) => readFileSync(path, 'utf8')

assert.ok(CHAT_CALL_JOB_PREFIX.startsWith(CHAT_FRIEND_JOB_PREFIX))
assert.equal(callJobKey(12, 40), 'chat-friend:call:12:40')
assert.notEqual(CHAT_CALL_TURN_KIND, 'TEXT')
assert.notEqual(CHAT_CALL_SUMMARY_KIND, CHAT_CALL_TURN_KIND)
assert.ok(![1, 2, 3].includes(PROTECT_ART_CONTROL_ID))

assert.equal(isLiveCallStatus('RINGING'), true)
assert.equal(isLiveCallStatus('CONNECTED'), true)
assert.equal(isLiveCallStatus('ENDED'), false)
assert.equal(parseEndReason('ART_UNPAUSED'), 'ART_UNPAUSED')
assert.equal(parseEndReason('nonsense'), 'HUNG_UP')

const start = new Date('2026-12-16T00:00:00Z')
const later = (ms: number) => new Date(start.getTime() + ms)
const ringing = {
  status: 'RINGING',
  createdAt: start,
  connectedAt: null,
  heartbeatAt: start,
  lastTurnAt: null,
}
assert.equal(callExpiry(ringing, later(1000)), null)
assert.equal(callExpiry(ringing, later(CHAT_CALL_STALE_MS + 1)), 'DROPPED')
assert.equal(
  callExpiry(
    { ...ringing, heartbeatAt: later(CHAT_CALL_RING_MS) },
    later(CHAT_CALL_RING_MS + 1),
  ),
  'ART_BUSY',
)
const connected = {
  status: 'CONNECTED',
  createdAt: start,
  connectedAt: start,
  heartbeatAt: later(CHAT_CALL_IDLE_MS),
  lastTurnAt: null,
}
assert.equal(callExpiry(connected, later(CHAT_CALL_IDLE_MS + 1)), 'IDLE')
assert.equal(
  callExpiry(
    { ...connected, lastTurnAt: later(CHAT_CALL_IDLE_MS - 1000) },
    later(CHAT_CALL_IDLE_MS + 1),
  ),
  null,
)
assert.equal(
  callExpiry({ ...connected, status: 'ENDED' }, later(CHAT_CALL_IDLE_MS * 9)),
  null,
)

assert.deepEqual(
  parseCallTurn({ content: '  hey   there \n friend ', requestId: 'ABCDEF12' }),
  { content: 'hey there friend', requestId: 'abcdef12' },
)
assert.equal(parseCallTurn({ content: '   ', requestId: 'abcdef12' }), null)
assert.equal(
  parseCallTurn({
    content: 'x'.repeat(CHAT_CALL_MAX_TURN + 1),
    requestId: 'abcdef12',
  }),
  null,
)
assert.equal(parseCallTurn({ content: 'hi', requestId: 'no spaces!' }), null)
assert.equal(parseCallTurn(['hi']), null)

assert.equal(speakableText('**Hi** there 🎉 see https://x.y/z'), 'Hi there see')
assert.deepEqual(splitSentences('Oh! That is wonderful news. Tell me more?'), [
  'Oh! That is wonderful news.',
  'Tell me more?',
])
assert.deepEqual(splitSentences('   '), [])

const voiceIds = new Set(CHAT_CALL_VOICES.map((voice) => voice.id))
assert.equal(voiceIds.size, CHAT_CALL_VOICES.length)
assert.equal(callVoiceFor('juniper', null), callVoiceFor('juniper', null))
assert.ok(voiceIds.has(callVoiceFor('juniper', null)))
assert.equal(callVoiceFor('juniper', 'bm_fable'), 'bm_fable')
assert.equal(callVoiceFor('juniper', 'zz_fake'), callVoiceFor('juniper', null))

assert.equal(
  callSummaryLine({
    connected: true,
    lengthMs: 4 * 60_000,
    turnCount: 1,
    reason: 'HUNG_UP',
  }),
  'Voice call · 4 min · 1 turn',
)
assert.equal(
  callSummaryLine({
    connected: false,
    lengthMs: 0,
    turnCount: 0,
    reason: 'ART_BUSY',
  }),
  'Missed voice call. ' + callEndLine('ART_BUSY'),
)
assert.ok(callEndLine('ART_UNPAUSED').length > 0)

assert.equal(conversationHint(null, start), null)
assert.deepEqual(conversationHint('qwen3:8b', start), {
  model: 'qwen3:8b',
  expiresAt: later(CHAT_CALL_STALE_MS).toISOString(),
})

const migrations = readdirSync('prisma/migrations').filter((name) =>
  name.endsWith('_chat_friend_calls'),
)
assert.equal(migrations.length, 1)
const migration = read(`prisma/migrations/${migrations[0]}/migration.sql`)
assert.match(migration, /CREATE TABLE `ChatCall`/)
assert.match(migration, /ADD COLUMN `callVoice`/)
assert.doesNotMatch(migration, /DROP |RENAME /)

const claim = read('server/api/art/queue/claim.post.ts')
assert.ok(claim.includes('artHeldForCall'))
assert.ok(claim.indexOf('artHeldForCall()') < claim.indexOf('isQueuePaused()'))

const callService = read('server/utils/chatFriendCallService.ts')
assert.doesNotMatch(callService, /ART_QUEUE_CONTROL_ID|setQueuePaused|id: 1\b/)
assert.match(callService, /PROTECT_ART_CONTROL_ID/)

const textService = read('server/utils/chatFriendService.ts')
assert.match(textService, /kind: \{ not: CALL_KIND \}/)
assert.ok(
  read('server/api/text-jobs/worker.post.ts').includes('callConversationHint'),
)

for (const route of [
  'server/api/chat-calls/index.post.ts',
  'server/api/chat-calls/[id].get.ts',
  'server/api/chat-calls/[id]/turn.post.ts',
  'server/api/chat-calls/[id]/end.post.ts',
  'server/api/chat-calls/hold.get.ts',
  'server/api/chat-calls/hold.delete.ts',
  'server/api/chat-calls/protect-art.post.ts',
  'server/api/chat-threads/[id]/call-voice.patch.ts',
]) {
  assert.ok(existsSync(route), route)
  assert.match(read(route), /errorHandler/, route)
}
for (const adminRoute of [
  'server/api/chat-calls/hold.delete.ts',
  'server/api/chat-calls/protect-art.post.ts',
]) {
  assert.match(read(adminRoute), /isAdmin|requireAdmin/, adminRoute)
}

for (const component of [
  'components/chat-friend/chat-friend-call.vue',
  'components/chat-friend/chat-friend-conversation.vue',
]) {
  assert.doesNotMatch(read(component), /\$fetch|performFetch|localStorage/)
}

assert.match(
  read('stores/helpers/chatCallVoiceTypes.ts'),
  /kokoro-js@\d+\.\d+\.\d+\/dist\/kokoro\.web\.js/,
)
assert.match(read('stores/chatFriendCallStore.ts'), /startCall\(/)
assert.match(
  read('components/art/artjob-queue-browser.vue'),
  /data-testid="artjob-protect-art"/,
)

console.log('Chat Friend voice calls contract passed')
