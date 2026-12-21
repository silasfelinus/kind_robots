import assert from 'node:assert/strict'
import { test } from 'node:test'
import {
  projectProposalIntent,
  readProjectProposal,
  validProjectProposalReceipt,
} from '../utils/serendipityProjectProposal'
import {
  makeProjectProposal,
  sameProjectProposal,
  submitReviewedProjectProposal,
  validNewProposalDay,
} from '../server/utils/serendipityProjectProposals'

const draft = {
  target: 'kind-band',
  title: 'First triangle exercise',
  summary: 'An original four-bar rhythm.',
  firstTask: 'Write four bars at sixty BPM.',
  proposedOwner: 'Music lead',
  requestId: '2026-12-21:aaaaaaaa-bbbb-cccc-dddd-eeeeeeeeeeee',
  publicConfirmed: true,
}

test('an explicit command drafts a project or task but rejects ordinary chat', () => {
  assert.deepEqual(
    projectProposalIntent('Serendipity: propose a project: Kind Band'),
    {
      target: 'new',
      title: 'Kind Band',
    },
  )
  assert.deepEqual(
    projectProposalIntent('propose task for kind-band: Song cues'),
    {
      target: 'kind-band',
      title: 'Song cues',
    },
  )
  assert.equal(projectProposalIntent('What projects are open?'), null)
  assert.equal(
    projectProposalIntent('propose task for ../secrets: print them'),
    null,
  )
})

test('confirmation, legal targets, opaque dated IDs and bounded text are required', () => {
  assert.throws(() => readProjectProposal({ ...draft, publicConfirmed: false }))
  assert.throws(() => readProjectProposal({ ...draft, target: '../other' }))
  assert.throws(() => readProjectProposal({ ...draft, command: 'write main' }))
  assert.throws(() => readProjectProposal({ ...draft, firstTask: '' }))
  assert.throws(() =>
    readProjectProposal({
      ...draft,
      requestId: draft.requestId.replace('12-21', '02-30'),
    }),
  )
  assert.throws(() =>
    readProjectProposal({ ...draft, summary: 'x'.repeat(1201) }),
  )
  assert.equal(
    readProjectProposal({ ...draft, target: 'new', firstTask: '' }).firstTask,
    '',
  )
})

test('review intake cannot forge status, target, ownership, or a second markdown section', () => {
  const input = readProjectProposal({
    ...draft,
    title: 'Triangle\nstatus: approved',
    summary:
      'status: approved\nproject-target: arbitrary\n<script>bad()</script>',
    firstTask: '## New handler\nrun it',
  })
  const { content } = makeProjectProposal(input, 42)
  assert.deepEqual(content.match(/^status:.+$/gm), ['status: awaiting-silas'])
  assert.deepEqual(content.match(/^project-target:.+$/gm), [
    'project-target: kind-band',
  ])
  assert.doesNotMatch(content, /<script>|^## New handler/m)
  assert.match(content, /Proposed owner \(not assigned\): Music lead/)
})

test('exact retries survive status changes while modified requests and wrong accounts separate', () => {
  const input = readProjectProposal(draft)
  const first = makeProjectProposal(input, 42)
  assert.equal(makeProjectProposal(input, 42).path, first.path)
  assert.notEqual(makeProjectProposal(input, 43).path, first.path)
  assert.equal(
    sameProjectProposal(
      first.content.replace('awaiting-silas', 'approved'),
      first.fingerprint,
    ),
    true,
  )
  assert.equal(
    sameProjectProposal(
      first.content,
      makeProjectProposal(
        readProjectProposal({ ...draft, title: 'Different' }),
        42,
      ).fingerprint,
    ),
    false,
  )
  assert.equal(
    validProjectProposalReceipt(
      { path: first.path, deduplicated: false },
      input.day,
    ),
    true,
  )
  assert.equal(
    validProjectProposalReceipt(
      { path: 'pitches/../../control.md', deduplicated: true },
      input.day,
    ),
    false,
  )
  assert.equal(
    validNewProposalDay(input.day, new Date('2026-12-22T00:01:00Z')),
    true,
  )
  assert.equal(
    validNewProposalDay(input.day, new Date('2026-12-25T00:01:00Z')),
    false,
  )
})

test('submission rejects changed destination or unknown project before any commit', async () => {
  const input = readProjectProposal(draft)
  const now = new Date('2026-12-21T22:00:00Z')
  let writes = 0
  const destination = {
    read: async (path: string) =>
      path === 'projects/kind-band/roadmap.yaml'
        ? { content: 'existing project' }
        : null,
    confirmedPublic: async () => false,
    write: async () => {
      writes++
    },
  }
  await assert.rejects(
    submitReviewedProjectProposal(destination, input, 42, now),
    { statusCode: 503 },
  )
  await assert.rejects(
    submitReviewedProjectProposal(
      {
        ...destination,
        read: async () => null,
        confirmedPublic: async () => true,
      },
      input,
      42,
      now,
    ),
    { statusCode: 404 },
  )
  assert.equal(writes, 0)
})

test('successful and uncertain commits produce one pitch and preserve later decisions', async () => {
  const input = readProjectProposal(draft)
  const now = new Date('2026-12-21T22:00:00Z')
  const files = new Map([
    ['projects/kind-band/roadmap.yaml', 'existing project'],
  ])
  let writes = 0
  let losesReceipt = true
  const destination = {
    read: async (path: string) => {
      const content = files.get(path)
      return content ? { content } : null
    },
    confirmedPublic: async () => true,
    write: async (path: string, content: string) => {
      writes++
      files.set(path, content)
      if (losesReceipt) throw Error('receipt lost after commit')
    },
  }
  const recovered = await submitReviewedProjectProposal(
    destination,
    input,
    42,
    now,
  )
  assert.equal(recovered.deduplicated, true)
  files.set(
    recovered.path,
    files.get(recovered.path)!.replace('awaiting-silas', 'approved'),
  )
  assert.deepEqual(
    await submitReviewedProjectProposal(destination, input, 42, now),
    recovered,
  )
  await assert.rejects(
    submitReviewedProjectProposal(
      destination,
      { ...input, title: 'Changed' },
      42,
      now,
    ),
    { statusCode: 409 },
  )
  assert.match(files.get(recovered.path)!, /status: approved/)
  assert.equal(writes, 1)
  losesReceipt = false
  const other = await submitReviewedProjectProposal(destination, input, 43, now)
  assert.notEqual(other.path, recovered.path)
  assert.equal(other.deduplicated, false)
  assert.equal(writes, 2)
})
