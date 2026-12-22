import assert from 'node:assert/strict'
import { test } from 'node:test'
import { ownedPartnerMemoryScope } from '../utils/chatFriendMemory'
import {
  CHAT_THREAD_TITLE_LIMIT,
  namedChatThreadKey,
  parseChatThreadMetadata,
  parseNamedChatThread,
} from '../utils/chatThreadProject'

const direct = { partnerKind: 'BOT', partnerId: 12 }
const requestId = 'e367dfe7bd2680d39905123a'

test('ordinary partner requests keep their original direct chat behavior', () => {
  assert.deepEqual(parseNamedChatThread(direct), { kind: 'legacy' })
  assert.deepEqual(
    parseNamedChatThread({
      ...direct,
      title: '  Song demos ',
      projectSlug: 'kind-band',
      requestId,
    }),
    {
      kind: 'named',
      title: 'Song demos',
      projectSlug: 'kind-band',
      nonce: requestId,
    },
  )
  assert.equal(
    parseNamedChatThread({
      ...direct,
      title: 'Ideas',
      projectSlug: null,
      requestId,
    }).kind,
    'named',
  )
  for (const change of [
    { projectSlug: '../secret' },
    { projectSlug: 'INVALID' },
    { projectSlug: 9 },
    { requestId: 'bot:12' },
    { title: '' },
    { title: 'Line\nbreak' },
    { title: 'x'.repeat(CHAT_THREAD_TITLE_LIMIT + 1) },
    { userId: 999 },
  ]) {
    assert.deepEqual(
      parseNamedChatThread({
        ...direct,
        title: 'Draft',
        projectSlug: null,
        requestId,
        ...change,
      }),
      { kind: 'invalid' },
    )
  }
  assert.deepEqual(
    parseNamedChatThread({ ...direct, projectSlug: 'kind-band' }),
    { kind: 'invalid' },
  )
})

test('moving a conversation changes only optional project metadata', () => {
  assert.deepEqual(parseChatThreadMetadata({ projectSlug: null }), {
    title: undefined,
    projectSlug: null,
  })
  assert.deepEqual(parseChatThreadMetadata({ title: '  Follow-up ' }), {
    title: 'Follow-up',
    projectSlug: undefined,
  })
  for (const value of [
    {},
    { projectSlug: 5 },
    { projectSlug: 'https://kindrobots.org/kind-band' },
    { title: null },
    { projectSlug: 'kind-band', partnerKey: 'bot:5' },
    { projectSlug: 'kind-band', userId: 9 },
  ])
    assert.equal(parseChatThreadMetadata(value), null)
})

test('same-persona conversations isolate their memories and cannot alias another owner or persona', () => {
  const a = namedChatThreadKey('BOT', 12, requestId)
  const b = namedChatThreadKey('BOT', 12, '0'.repeat(24))
  const c = namedChatThreadKey('CHARACTER', 12, requestId)
  assert.equal(new Set([a, b, c, 'bot:12']).size, 4)
  assert.ok(namedChatThreadKey('CHARACTER', 0x7fffffff, requestId).length <= 40)
  const first = {
    id: 1,
    userId: 42,
    partnerKey: a,
    botId: 12,
    characterId: null,
  }
  assert.deepEqual(ownedPartnerMemoryScope(42, first), {
    userId: 42,
    partnerKey: a,
  })
  assert.deepEqual(
    ownedPartnerMemoryScope(42, { ...first, id: 2, partnerKey: b }),
    {
      userId: 42,
      partnerKey: b,
    },
  )
  assert.equal(ownedPartnerMemoryScope(43, first), null)
  assert.equal(ownedPartnerMemoryScope(42, { ...first, botId: 13 }), null)
  assert.equal(ownedPartnerMemoryScope(42, { ...first, partnerKey: c }), null)
  assert.equal(
    ownedPartnerMemoryScope(42, { ...first, partnerKey: a + ':extra' }),
    null,
  )
})
