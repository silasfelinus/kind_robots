import assert from 'node:assert/strict'
import { test } from 'node:test'
import {
  NOTE_UNSORTED_QUESTION,
  namedInNote,
  noteLines,
  notePlanBatch,
  noteWorkOrder,
  parseNoteActionCommand,
  parseNotePlan,
  parseNoteRequest,
  parseNotebookVoiceImport,
} from '../utils/serendipityNotebook'

const offers = [
  { name: 'art_queue', use: 'check the art queue.' },
  { name: 'github_issues', use: 'list issues.', arg: 'the repository' },
]
const projects = ['deepheart', 'slime-city']
const plan = (actions: unknown, batch: string[]) =>
  parseNotePlan({ actions }, batch, offers, projects)

test('a note splits into written lines and sentences, without list marks', () => {
  assert.deepEqual(
    noteLines(
      '- Check ArtQueue. Also look at Radarr, and tidy up\n\n2) buy milk\n[ ] v2.5 is out',
    ),
    [
      'Check ArtQueue.',
      'Also look at Radarr, and tidy up',
      'buy milk',
      'v2.5 is out',
    ],
  )
})

test('a long note is planned in parts and always moves forward', () => {
  const lines = Array.from({ length: 11 }, (_, index) => `line ${index}`)
  assert.equal(notePlanBatch(lines, 0).length, 8)
  assert.deepEqual(notePlanBatch(lines, 8), lines.slice(8))
  assert.deepEqual(notePlanBatch(['x'.repeat(5000), 'y'], 0), [
    'x'.repeat(5000),
  ])
  assert.deepEqual(notePlanBatch(lines, 11), [])
})

test('one line can become two actions and keeps its own words', () => {
  const actions = plan(
    [
      { lines: [1], do: 'art_queue', title: 'Check ArtQueue' },
      { lines: [1], do: 'cannot', need: 'files', title: 'Organize assets' },
    ],
    ['Check ArtQueue and organize the assets'],
  )
  assert.deepEqual(
    actions?.map(({ kind, tool, sourceText }) => [kind, tool, sourceText]),
    [
      ['TOOL', 'art_queue', 'Check ArtQueue and organize the assets'],
      ['ACCESS', 'files', 'Check ArtQueue and organize the assets'],
    ],
  )
})

test('a line the planner skips becomes a question, never silence', () => {
  const actions = plan(
    [{ lines: [2], do: 'task', title: 'Buy milk' }],
    ['Fix the thing', 'buy milk'],
  )
  assert.deepEqual(
    actions?.map(({ kind, sourceText, question }) => [
      kind,
      sourceText,
      question,
    ]),
    [
      ['ASK', 'Fix the thing', NOTE_UNSORTED_QUESTION],
      ['TASK', 'buy milk', null],
    ],
  )
})

test('invented tools, lines and projects are dropped', () => {
  assert.equal(
    plan(
      [
        { lines: [1], do: 'merge_everything', title: 'x' },
        { lines: [9], do: 'art_queue', title: 'x' },
      ],
      ['Merge every pull request'],
    ),
    null,
  )
  assert.equal(
    plan(
      [{ lines: [1], do: 'agent', title: 'Fix it', project: 'secret-repo' }],
      ['Fix it'],
    )?.[0]?.arg,
    null,
  )
  assert.equal(parseNotePlan('nope', ['a'], offers, projects), null)
  assert.equal(
    plan([{ lines: [1], do: 'constructor', title: 'x' }], ['a']),
    null,
  )
})

test('a change is never passed off as a look', () => {
  const radarr = [
    {
      name: 'radarr_queue',
      use: 'see films.',
      change: 'media_control' as const,
    },
  ]
  const [action] = parseNotePlan(
    {
      actions: [
        { lines: [1], do: 'radarr_queue', title: 'Add The Princess Bride' },
      ],
    },
    ['put The Princess Bride on Radarr'],
    radarr,
    [],
  )!
  assert.equal(action?.kind, 'ACCESS')
  assert.equal(action?.tool, 'media_control')
})

test('copied words correct a wrong line number', () => {
  const actions = plan(
    [
      { lines: [2], words: 'Fix the shop', do: 'agent', title: 'Fix the shop' },
      { lines: [1], words: 'buy milk', do: 'task', title: 'Buy milk' },
    ],
    ['Fix the shop button', 'buy milk'],
  )
  assert.deepEqual(
    actions?.map(({ kind, sourceText }) => [kind, sourceText]),
    [
      ['AGENT', 'Fix the shop button'],
      ['TASK', 'buy milk'],
    ],
  )
})

test('a project named in the note is found when the planner leaves it out', () => {
  assert.equal(
    plan(
      [{ lines: [1], do: 'agent', title: 'Fix the shop' }],
      ['The Slime City shop is broken'],
    )?.[0]?.arg,
    'slime-city',
  )
  assert.equal(namedInNote('Deepheart and Slime City', projects), null)
  assert.equal(namedInNote('heart', projects), null)
})

test('a work order quotes the note and grants nothing', () => {
  const order = noteWorkOrder({
    title: 'Fix the shop button',
    sourceText: 'the shop button overlaps the health bar',
    project: 'deepheart',
  })
  assert.match(order.description, /the shop button overlaps the health bar/)
  assert.match(order.description, /approves nothing beyond them/)
})

test('requests carry only what the owner chose', () => {
  const requestId = '6f0c2f7e-0a35-4f0c-9d0e-1b6a5d6f7a10'
  assert.deepEqual(
    parseNoteRequest({ requestId, body: ' hi ', allowDelegate: false }),
    { requestId, body: 'hi', allowDelegate: false },
  )
  for (const bad of [
    { requestId, body: '   ', allowDelegate: false },
    { requestId, body: 'hi' },
    { requestId, body: 'hi', allowDelegate: true, userId: 2 },
    { requestId, body: 'a\n'.repeat(81), allowDelegate: false },
  ])
    assert.equal(parseNoteRequest(bad), null)
  assert.deepEqual(parseNoteActionCommand({ action: 'approve' }), {
    action: 'approve',
  })
  assert.equal(parseNoteActionCommand({ action: 'approve', status: 'x' }), null)
  assert.equal(parseNoteActionCommand({ action: 'answer', answer: ' ' }), null)
})

test('voice import accepts only an exact positive thread reference', () => {
  assert.equal(parseNotebookVoiceImport({ voiceThreadId: 123 }), 123)
  for (const input of [
    { voiceThreadId: 0 },
    { voiceThreadId: -1 },
    { voiceThreadId: 1.5 },
    { voiceThreadId: 0x80000000 },
    { voiceThreadId: '1' },
    { voiceThreadId: 1, allowDelegate: true },
    { voiceThreadId: 1, body: 'replace the original' },
    { voiceThreadId: 1, userId: 2 },
  ])
    assert.equal(parseNotebookVoiceImport(input), null)
  assert.equal(parseNoteRequest({ voiceThreadId: 123 }), null)
})
