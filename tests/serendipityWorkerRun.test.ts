import assert from 'node:assert/strict'
import { randomUUID } from 'node:crypto'
import { test } from 'node:test'
import {
  parseSerendipityRun,
  publicSerendipityRun,
} from '../server/utils/serendipityWorkerRun'

test('fence parser binds a strict private attempt to an exact requester', () => {
  const attempt = randomUUID()
  const start = { userId: 12, attempt, action: 'start' }
  const result = parseSerendipityRun(start)
  assert.equal(result?.userId, 12)
  assert.match(result?.attemptDigest ?? '', /^[a-f0-9]{64}$/)
  assert.notEqual(result?.attemptDigest, attempt)
  assert.equal(result?.attemptDigest, parseSerendipityRun(start)?.attemptDigest)
  assert.equal(parseSerendipityRun({ ...start, userId: '12' }), null)
  assert.equal(
    parseSerendipityRun({ ...start, failure: 'private prose' }),
    null,
  )
  assert.equal(
    parseSerendipityRun({ ...start, attempt: attempt.toUpperCase() }),
    null,
  )
  assert.equal(parseSerendipityRun({ ...start, action: 'retry' }), null)
})

test('public status cannot leak a fence or imply stale work is still active', () => {
  const startedAt = new Date('2026-12-22T00:00:00Z')
  const running = {
    startedAt,
    stoppedAt: null,
    outcome: null,
    workerId: 10,
    attemptDigest: 'fixture',
  }
  assert.equal(publicSerendipityRun(null, startedAt), null)
  assert.deepEqual(publicSerendipityRun(running, startedAt), {
    state: 'STARTED',
    startedAt,
    stoppedAt: null,
  })
  const limit = new Date('2026-12-22T01:30:00Z')
  assert.equal(publicSerendipityRun(running, limit)?.state, 'UNCONFIRMED')
  for (const outcome of ['DONE', 'FAILED']) {
    assert.deepEqual(
      publicSerendipityRun({ ...running, outcome, stoppedAt: limit }, limit),
      {
        state: outcome,
        startedAt,
        stoppedAt: limit,
      },
    )
  }
})
