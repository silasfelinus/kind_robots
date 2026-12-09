import assert from 'node:assert/strict'
import { COLLECTION_CARDS } from '../checkmateChaos/collection'
import {
  reviewInput,
  reviewReceipts,
  REVIEW_LIMIT,
} from '../checkmateChaos/adminReview'
import {
  reviewAllowed,
  reviewRecord,
  submitReview,
} from '../../server/utils/checkmateChaosReview'

async function main() {
  assert.equal(reviewAllowed({ isAdmin: true, user: { id: 1 } }), true)
  assert.equal(reviewAllowed({ isAdmin: false, user: { id: 22 } }), false)
  assert.equal(reviewAllowed({ isAdmin: true, user: { id: 10 } }), false)
  assert.equal(
    reviewAllowed({ isAdmin: true, user: { id: 22, isGuest: true } }),
    false,
  )
  for (const card of COLLECTION_CARDS) {
    const input = reviewInput({ cardId: card.id, note: 'Balance note' })
    assert.equal(input?.key, card.id)
    assert.ok(input?.description.includes('Card ID: ' + card.id))
  }
  assert.equal(reviewInput({ cardId: 'fake', note: 'x' }), null)
  assert.equal(reviewInput({ cardId: null, note: ' ' }), null)
  assert.equal(
    reviewInput({ cardId: null, note: 'x'.repeat(REVIEW_LIMIT + 1) }),
    null,
  )
  const first = reviewRecord({ cardId: 'pawn-parade', note: 'Fix art' }, 1)!
  assert.deepEqual(
    first,
    reviewRecord({ cardId: 'pawn-parade', note: ' Fix art ' }, 1),
  )
  assert.notEqual(
    first.title,
    reviewRecord({ cardId: 'pawn-parade', note: 'Fix rules' }, 1)?.title,
  )
  assert.notEqual(
    first.title,
    reviewRecord({ cardId: 'pawn-parade', note: 'Fix art' }, 21)?.title,
  )
  let calls = 0
  const rows = new Map<string, { id: number; status: string }>()
  const transaction = async (record: typeof first) => {
    if (++calls === 1) throw Object.assign(Error('Conflict'), { code: 'P2034' })
    const existing = rows.get(record.title)
    if (existing) return existing
    const row = { id: rows.size + 1, status: 'OPEN' }
    rows.set(record.title, row)
    return row
  }
  assert.deepEqual(
    await submitReview(first, transaction),
    await submitReview(first, transaction),
  )
  assert.equal(rows.size, 1)
  assert.deepEqual(
    reviewReceipts([
      { title: first.title, id: 1, status: 'OPEN' },
      { title: first.title, id: 2, status: 'DONE' },
      { title: 'Other project', id: 3, status: 'OPEN' },
    ]),
    { 'pawn-parade': { id: 2, status: 'DONE' } },
  )
  console.log(
    'Checkmate Chaos review: catalog, authorization, private Todo identity, retry and durable receipt projection passed.',
  )
}
void main()
