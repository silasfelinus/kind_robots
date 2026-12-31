import assert from 'node:assert/strict'
import { test } from 'node:test'
import {
  REVIEW_PREFIX,
  reviewAllowed,
  reviewInput,
  reviewReceipts,
  reviewTitlePrefix,
} from '../utils/alchemyLab/adminReview'

test('review input keeps stable globe ids and rejects unknown ones', () => {
  const ok = reviewInput({
    elementId: 'steam',
    note: '  Make the plume taller.  ',
  })
  assert.equal(ok?.key, 'steam')
  assert.equal(ok?.title, REVIEW_PREFIX + 'steam · Steam')
  assert.match(ok?.description ?? '', /Element ID: steam/)
  assert.match(ok?.description ?? '', /Make the plume taller/)
  assert.equal(reviewInput({ elementId: 'not-a-globe', note: 'No' }), null)
  assert.equal(reviewInput({ elementId: 'steam', note: '   ' }), null)
  assert.equal(
    reviewInput({ elementId: null, note: 'Room lighting' })?.key,
    'general',
  )
})

test('receipts keep the newest matching todo for each globe', () => {
  const receipts = reviewReceipts([
    { id: 9, title: REVIEW_PREFIX + 'steam · Steam', status: 'OPEN' },
    { id: 4, title: REVIEW_PREFIX + 'steam · Steam', status: 'DONE' },
    {
      id: 7,
      title: REVIEW_PREFIX + 'general · General feedback',
      status: 'OPEN',
    },
    { id: 8, title: '[Other] steam · Steam', status: 'OPEN' },
  ])
  assert.deepEqual(receipts.steam, { id: 9, status: 'OPEN' })
  assert.deepEqual(receipts.general, { id: 7, status: 'OPEN' })
  assert.equal(reviewTitlePrefix('steam'), REVIEW_PREFIX + 'steam · ')
})

test('only a signed-in administrator may review', () => {
  assert.equal(
    reviewAllowed({ isAdmin: true, user: { id: 1, isGuest: false } }),
    true,
  )
  assert.equal(
    reviewAllowed({ isAdmin: false, user: { id: 2, isGuest: false } }),
    false,
  )
  assert.equal(
    reviewAllowed({ isAdmin: true, user: { id: 10, isGuest: false } }),
    false,
  )
  assert.equal(
    reviewAllowed({ isAdmin: true, user: { id: 3, isGuest: true } }),
    false,
  )
})
