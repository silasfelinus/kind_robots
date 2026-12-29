import assert from 'node:assert/strict'
import { test } from 'node:test'
import { projectRoadmapReceipt } from '../utils/serendipityProjectStatus'

test('roadmap receipt prioritizes actual unresolved states, not invented release blockers', () => {
  const tasks = [
    { title: 'Ready work', status: 'ready' },
    { title: 'Already shipped', status: 'done' },
    { title: 'Needs approval', status: 'needs-human' },
    { title: 'Known issue', status: 'blocked' },
    { title: 'Dependency', status: 'waiting' },
  ]
  const receipt = projectRoadmapReceipt('Holodeck', tasks, 3)
  assert.deepEqual(receipt.lines, [
    'Known issue (blocked)',
    'Needs approval (needs-human)',
    'Dependency (waiting)',
  ])
  assert.match(
    receipt.summary,
    /1 blocked, 1 awaiting human input and 1 waiting/,
  )
  assert.match(receipt.summary, /not a live release check/)
  assert.equal(tasks[0]?.title, 'Ready work')
})

test('empty synced roadmap is not a release-readiness claim', () => {
  const receipt = projectRoadmapReceipt('Holodeck', [], 8)
  assert.deepEqual(receipt.lines, [])
  assert.match(receipt.summary, /0 blocked/)
  assert.match(receipt.summary, /not a live release check/)
})
