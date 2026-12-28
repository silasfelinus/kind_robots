import assert from 'node:assert/strict'
import test from 'node:test'
import { publicTextJob } from '../../server/utils/textJobContract'

const pending = {
  id: 166,
  userId: 1,
  createdAt: new Date(0),
  updatedAt: null,
  status: 'PENDING',
  provider: 'ollama',
  model: 'qwen3:8b',
  priority: 100,
  deadlineAt: new Date(1),
  notBefore: null,
  attempts: 0,
  maxAttempts: 1,
  nextAttemptAt: null,
  leaseOwner: null,
  leaseExpiresAt: null,
  heartbeatAt: null,
  cancelRequestedAt: null,
  result: null,
  provenance: null,
  error: null,
  finishedAt: null,
}

test('expired unclaimed text is no longer runnable even before cleanup', () => {
  const stored = Object.freeze({ ...pending })
  const view = publicTextJob(stored)
  assert.equal(view.missedPendingDeadline, true)
  assert.equal(view.status, 'PENDING')
  assert.equal(view.finishedAt, null)
  assert.equal(view.error, null)
  assert.equal(view.result, null)
  assert.equal(stored.status, 'PENDING')
})

test('never casts an active or cancelled lease as an expired pending job', () => {
  for (const status of ['CLAIMED', 'DONE', 'FAILED', 'CANCELLED']) {
    const view = publicTextJob({ ...pending, status })
    assert.equal(view.missedPendingDeadline, false, status)
    assert.equal(view.status, status)
  }
  assert.equal(
    publicTextJob({ ...pending, cancelRequestedAt: new Date() })
      .missedPendingDeadline,
    false,
  )
})

test('a future or unspecified deadline is still waiting, not timed out', () => {
  for (const deadlineAt of [null, new Date(Date.now() + 60_000)]) {
    assert.equal(
      publicTextJob({ ...pending, deadlineAt }).missedPendingDeadline,
      false,
    )
  }
})
