import assert from 'node:assert/strict'
import test from 'node:test'
import { withPendingChatMessages } from './chatFriend'

test('polling reconciles the temporary bubble with the actual send, not the text', () => {
  const first = { id: 1, content: 'hello', sendReceipt: 'receipt-a' }
  const temporary = { id: -1, content: 'hello', sendReceipt: 'receipt-a' }
  const distinct = { id: -2, content: 'hello', sendReceipt: 'receipt-b' }
  assert.deepEqual(withPendingChatMessages([], [temporary]), [temporary])
  assert.deepEqual(withPendingChatMessages([first], [temporary, distinct]), [first, distinct])
})
