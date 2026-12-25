import assert from 'node:assert/strict'
import test from 'node:test'
import { withPendingChatMessages } from './chatFriend'
import {
  parseNamedChatThread,
  splitGeneratedThreadTitle,
} from './chatThreadProject'

test('polling reconciles the temporary bubble with the actual send, not the text', () => {
  const first = { id: 1, content: 'hello', sendReceipt: 'receipt-a' }
  const temporary = { id: -1, content: 'hello', sendReceipt: 'receipt-a' }
  const distinct = { id: -2, content: 'hello', sendReceipt: 'receipt-b' }
  assert.deepEqual(withPendingChatMessages([], [temporary]), [temporary])
  assert.deepEqual(withPendingChatMessages([first], [temporary, distinct]), [
    first,
    distinct,
  ])
})

test('a blank title queues an unnamed thread; a supplied name is preserved', () => {
  const base = { projectSlug: null, requestId: 'abc123'.repeat(4) }
  assert.deepEqual(parseNamedChatThread({ ...base, title: null }), {
    kind: 'named',
    title: null,
    projectSlug: null,
    nonce: base.requestId,
  })
  const titled = parseNamedChatThread({ ...base, title: 'Song ideas' })
  assert.equal(titled.kind === 'named' && titled.title, 'Song ideas')
  assert.equal(parseNamedChatThread({ ...base, title: '' }).kind, 'invalid')
})

test('suggested topic is split from the reply and invalid titles are not displayed or accepted', () => {
  assert.deepEqual(
    splitGeneratedThreadTitle('Of course.\n[[thread-title: Song ideas]]'),
    {
      reply: 'Of course.',
      title: 'Song ideas',
    },
  )
  assert.deepEqual(
    splitGeneratedThreadTitle('Of course.\n[[thread-title: mail@example.org]]'),
    {
      reply: 'Of course.',
      title: null,
    },
  )
  assert.deepEqual(splitGeneratedThreadTitle('Hello'), {
    title: null,
    reply: 'Hello',
  })
})
