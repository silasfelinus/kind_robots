import assert from 'node:assert/strict'
import { test } from 'node:test'
import {
  activeCommandCenterProjects,
  personalTaskCategory,
  personalTaskQueueKind,
  sameCommandCenterVisit,
} from '../utils/serendipityCommandCenter'

test('the agent lane and human lane cannot be combined in one request', () => {
  assert.equal(personalTaskCategory('agent'), 'AGENT')
  assert.equal(personalTaskCategory('human'), 'HONEYDO')
  assert.equal(personalTaskQueueKind(undefined), 'agent')
  assert.equal(personalTaskQueueKind('human'), 'human')
  for (const invalid of ['HONEYDO', '', ['agent', 'human'], false, 'all'])
    assert.equal(personalTaskQueueKind(invalid), null)
})

test('discard an owned thread receipt after role loss, account change, or a later load', () => {
  assert.equal(sameCommandCenterVisit(42, 42, 1, 1, true), true)
  assert.equal(sameCommandCenterVisit(42, 43, 1, 1, true), false)
  assert.equal(sameCommandCenterVisit(42, 42, 1, 2, true), false)
  assert.equal(sameCommandCenterVisit(42, 42, 1, 1, false), false)
  assert.equal(sameCommandCenterVisit(42, null, 1, 1, true), false)
})

test('project cards preserve canonical work status and exclude members and retired projects', () => {
  const project = {
    slug: 'kind-band',
    name: 'Kind Band',
    conductorStatus: 'active',
    tasks: [
      {
        id: 't-001',
        title: 'Write a rhythm',
        status: 'claimed',
        note: 'private notes are not a card field',
      },
      { id: 't-002', title: 'Check the sound', status: 'review' },
      { id: 't-003', title: 'Future album', status: 'ready' },
    ],
  }
  assert.deepEqual(
    activeCommandCenterProjects([
      { ...project, slug: 'member', parentSlug: 'kind-band' },
      { ...project, slug: 'retired', conductorStatus: 'retired' },
      { ...project, slug: '../unknown' },
      project,
    ]),
    [
      {
        slug: 'kind-band',
        name: 'Kind Band',
        tasks: [
          { id: 't-001', title: 'Write a rhythm', status: 'claimed' },
          { id: 't-002', title: 'Check the sound', status: 'review' },
        ],
      },
    ],
  )
})
