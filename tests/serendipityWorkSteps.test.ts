import assert from 'node:assert/strict'
import test from 'node:test'
import {
  parseWorkPlan,
  parseWorkRequest,
  workDependencies,
  workThreadId,
  workThreadPrefix,
  WORK_LIMIT,
  type WorkTool,
} from '../utils/serendipityWorkSteps'
import { parseNoteRequest } from '../utils/serendipityNotebook'

const available: WorkTool[] = ['art_queue', 'home_computer', 'radarr_queue']
function plan(...steps: unknown[]) {
  return parseWorkPlan({ steps }, available)
}
test('only bounded read checks and explicit blocked dispositions can become steps', () => {
  assert.deepEqual(
    plan(
      { tool: 'art_queue', after: [] },
      { tool: 'home_computer', after: [0] },
      { tool: 'radarr_queue', after: [] },
      { tool: 'approval', after: [] },
    )?.map((step) => step.tool),
    ['art_queue', 'home_computer', 'radarr_queue', 'approval'],
  )
  for (const tool of [
    'github_merge',
    'shell',
    '__proto__',
    'plex_sessions',
    'agent',
    'write',
  ])
    assert.equal(plan({ tool, after: [] }), null)
  assert.equal(
    plan({ tool: 'art_queue', after: [], args: { command: 'anything' } }),
    null,
  )
  assert.equal(
    plan({ tool: 'art_queue', after: [], label: 'hidden text' }),
    null,
  )
  assert.equal(
    plan({ tool: 'art_queue', after: [] }, { tool: 'art_queue', after: [] }),
    null,
  )
  assert.equal(
    plan(
      ...Array.from({ length: WORK_LIMIT + 1 }, () => ({
        tool: 'approval',
        after: [],
      })),
    ),
    null,
  )
})
test('dependencies can only point backward and require persisted success', () => {
  assert.equal(plan({ tool: 'art_queue', after: [0] }), null)
  assert.equal(
    plan(
      { tool: 'art_queue', after: [] },
      { tool: 'home_computer', after: [0, 0] },
    ),
    null,
  )
  assert.equal(workDependencies('[0]', 1, new Map([[0, 'QUEUED']])), 'wait')
  assert.equal(workDependencies('[0]', 1, new Map([[0, 'RUNNING']])), 'wait')
  assert.equal(workDependencies('[0]', 1, new Map([[0, 'DONE']])), 'ready')
  assert.equal(workDependencies('[0]', 1, new Map([[0, 'FAILED']])), 'blocked')
  assert.equal(workDependencies('[0]', 1, new Map()), 'blocked')
  assert.equal(workDependencies('null', 1, new Map()), 'blocked')
})
test('thread keys are namespaced and ordinary notebook routes cannot create them', () => {
  const key = workThreadPrefix(0x7fffffff) + '0123456789abcdefab'
  assert.equal(workThreadId(key), 0x7fffffff)
  assert.ok(key.length <= 36)
  assert.equal(workThreadId(key + '1'), null)
  assert.equal(
    parseNoteRequest({ requestId: key, body: 'note', allowDelegate: false }),
    null,
  )
  const requestId = 'ffffffff-eeee-4ddd-8ccc-bbbbbbbbbbbb'
  assert.ok(parseWorkRequest({ requestId, content: 'Check the queues' }))
  assert.equal(parseWorkRequest({ requestId, content: 'x'.repeat(1201) }), null)
  assert.equal(
    parseWorkRequest({ requestId, content: 'checks', allowDelegate: true }),
    null,
  )
  assert.equal(parseWorkRequest({ requestId, content: '' }), null)
})
