import assert from 'node:assert/strict'
import test from 'node:test'
import {
  firstInteractiveQueueWaitMs,
  TEXT_JOB_INTERACTIVE_PRIORITY,
  TEXT_JOB_MAX_SCHEDULE_AHEAD_MS,
} from '../../server/utils/textJobContract'

const createdAt = new Date('2026-12-28T10:00:00.000Z')
const claimedAt = new Date('2026-12-28T10:08:10.000Z')
const interactive = {
  attempts: 0,
  priority: TEXT_JOB_INTERACTIVE_PRIORITY,
  createdAt,
  notBefore: null,
  idempotencyKey: null,
}

test('reports only server-measured waiting time for an immediate first claim', () => {
  assert.equal(firstInteractiveQueueWaitMs(interactive, claimedAt), 490_000)
  assert.equal(firstInteractiveQueueWaitMs(interactive, createdAt), 0)
  assert.equal(
    firstInteractiveQueueWaitMs(
      { ...interactive, notBefore: createdAt },
      claimedAt,
    ),
    490_000,
  )
})

test('does not mix scheduled jobs, background work, and retried turns into chat timing', () => {
  for (const overrides of [
    { priority: TEXT_JOB_INTERACTIVE_PRIORITY - 1 },
    { attempts: 1 },
    { idempotencyKey: 'forumbot:123' },
    { idempotencyKey: 'film-script:4:1' },
    { notBefore: new Date(createdAt.getTime() + 1) },
  ]) {
    assert.equal(
      firstInteractiveQueueWaitMs({ ...interactive, ...overrides }, claimedAt),
      null,
    )
  }
})

test('omits an invalid, negative, or implausible server waiting duration', () => {
  for (const end of [
    new Date(NaN),
    new Date(createdAt.getTime() - 1),
    new Date(createdAt.getTime() + TEXT_JOB_MAX_SCHEDULE_AHEAD_MS + 1),
  ]) {
    assert.equal(firstInteractiveQueueWaitMs(interactive, end), null)
  }
  assert.equal(
    firstInteractiveQueueWaitMs(
      { ...interactive, notBefore: new Date(NaN) },
      claimedAt,
    ),
    null,
  )
})
