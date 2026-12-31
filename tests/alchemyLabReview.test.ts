import assert from 'node:assert/strict'
import { test } from 'node:test'
import {
  REVIEW_PREFIX,
  appendReviewFollowUp,
  reviewAllowed,
  reviewInput,
  reviewReceipts,
  reviewTitlePrefix,
} from '../utils/alchemyLab/adminReview'
import { writeLabReview } from '../server/utils/alchemyLabReview'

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

test('a later distinct note stays on the same open todo', () => {
  const first = reviewInput({
    elementId: 'steam',
    note: 'Make the plume taller.',
  })!
  const stored = first.description + '\n\nSubmitted by admin #1'
  const again = appendReviewFollowUp(stored, first.note, 1)
  assert.equal(again, stored)
  const follow = appendReviewFollowUp(stored, 'The plaque is hard to read.', 1)
  assert.match(follow, /Make the plume taller/)
  assert.match(follow, /The plaque is hard to read/)
  assert.match(follow, /Follow-up:/)
})

test('repeat globe submissions keep one todo and both notes', async () => {
  const todos: {
    id: number
    title: string
    description: string
    status: string
    userId: number
    category: string
  }[] = []
  type ReviewDb = {
    $transaction: (fn: (tx: ReviewDb) => Promise<unknown>) => Promise<unknown>
    user: {
      findUnique: () => Promise<{ id: number; isActive: boolean }>
    }
    todo: {
      findFirst: (args: {
        where: { title: { startsWith: string }; status: string }
      }) => Promise<{
        id: number
        status: string
        description: string
      } | null>
      create: (args: {
        data: {
          title: string
          description: string
          userId: number
          category: string
          status: string
        }
      }) => Promise<{ id: number; status: string }>
      update: (args: {
        where: { id: number }
        data: { description: string }
      }) => Promise<unknown>
    }
  }
  const db: ReviewDb = {
    async $transaction(fn) {
      return fn(db)
    },
    user: {
      async findUnique() {
        return { id: 1, isActive: true }
      },
    },
    todo: {
      async findFirst({
        where,
      }: {
        where: { title: { startsWith: string }; status: string }
      }) {
        return (
          todos.find(
            (row) =>
              row.title.startsWith(where.title.startsWith) &&
              row.status === where.status,
          ) ?? null
        )
      },
      async create({
        data,
      }: {
        data: {
          title: string
          description: string
          userId: number
          category: string
          status: string
        }
      }) {
        const row = { id: todos.length + 1, ...data }
        todos.push(row)
        return { id: row.id, status: row.status }
      },
      async update({
        where,
        data,
      }: {
        where: { id: number }
        data: { description: string }
      }) {
        const row = todos.find((entry) => entry.id === where.id)!
        row.description = data.description
        return row
      },
    },
  }
  const admin = { isAdmin: true, user: { id: 1, isGuest: false } }
  const first = await writeLabReview(db as never, admin, {
    elementId: 'steam',
    note: 'Make the plume taller.',
  })
  const second = await writeLabReview(db as never, admin, {
    elementId: 'steam',
    note: 'The plaque is hard to read.',
  })
  assert.equal(first.id, second.id)
  assert.equal(todos.length, 1)
  assert.match(todos[0]!.description, /Make the plume taller/)
  assert.match(todos[0]!.description, /The plaque is hard to read/)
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
