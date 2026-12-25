import assert from 'node:assert/strict'
import test from 'node:test'
import { newestSerendipityThread } from './serendipityPortal.ts'
test('the latest owned thread wins over favorite list order', () => {
  const older = {
    id: 1,
    isFavorite: true,
    lastMessageAt: '2026-12-01T00:00:00Z',
  }
  const latest = {
    id: 2,
    isFavorite: false,
    lastMessageAt: '2026-12-24T00:00:00Z',
  }
  const rows = [older, latest]
  assert.equal(newestSerendipityThread(rows), latest)
  assert.deepEqual(rows, [older, latest])
})
test('a new account does not fabricate a conversation', () =>
  assert.equal(newestSerendipityThread([]), undefined))
test('creation time covers empty threads and a malformed date does not win', () => {
  const rows = [
    { id: 1, createdAt: 'not a date' },
    { id: 2, lastMessageAt: null, createdAt: new Date('2026-12-24T00:00:00Z') },
  ]
  assert.equal(newestSerendipityThread(rows)?.id, 2)
})
