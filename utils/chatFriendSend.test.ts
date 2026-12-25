import assert from 'node:assert/strict'
import test from 'node:test'
import { withPendingChatMessages } from './chatFriend'
import { initialNamedChatTitle } from './chatThreadProject'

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

test('picking Vox or a sister can create a named thread without any typing', () => {
  assert.equal(initialNamedChatTitle('', 'Barkeep Vox'), 'Barkeep Vox')
  assert.equal(initialNamedChatTitle(' ', 'Serendipity'), 'Serendipity')
  assert.equal(
    initialNamedChatTitle('Song ideas', 'Sabrina Casanova'),
    'Song ideas',
  )
})
