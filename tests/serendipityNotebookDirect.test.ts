import assert from 'node:assert/strict'
import { test } from 'node:test'
import { directNotebookReadPlan } from '../utils/serendipityNotebookDirect'

const projects = ['holodeck', 'kind-robots']
const offers = [
  'radarr_queue',
  'sonarr_queue',
  'project_status',
  'folder_files',
  'audiobooks',
  'my_tasks',
].map((name) => ({ name, use: name }))
const plan = (lines: string[]) =>
  directNotebookReadPlan(lines, offers, projects)

test('independent service questions become tracked reads without a model', () => {
  const lines = [
    'Check Radarr',
    'Any shows downloading?',
    'What’s blocking Holodeck release?',
    'Do we have Dune on audiobook?',
  ]
  const result = plan(lines)
  assert.deepEqual(
    result?.map(({ kind, tool, arg, sourceText }) => [
      kind,
      tool,
      arg,
      sourceText,
    ]),
    [
      ['TOOL', 'radarr_queue', null, lines[0]],
      ['TOOL', 'sonarr_queue', null, lines[1]],
      ['TOOL', 'project_status', 'holodeck', lines[2]],
      ['TOOL', 'audiobooks', 'dune', lines[3]],
    ],
  )
})

test('different file searches keep their own original search words', () => {
  const lines = ['Find my build notes', 'Find my release notes']
  const result = plan(lines)
  assert.deepEqual(
    result?.map(({ tool, sourceText }) => [tool, sourceText]),
    lines.map((line) => ['folder_files', line]),
  )
})

test('never short-circuit a mixed, compound, ambiguous, or mutable note', () => {
  for (const lines of [
    ['Check Radarr', 'Write a short poem'],
    ['Check Radarr and restart Sonarr'],
    ['Check Radarr then summarize it'],
    ['Check Radarr, restart it'],
    ['Check Sonarr. Delete the files'],
    ['Find my notes and write a summary'],
    ['Can you check Radarr before changing it?'],
    ['What do you think of Radarr?'],
    ['Check my calendar'],
    ['Restart Sonarr'],
    ['Check Radarr', 'Then do the other one'],
    ['Check Radarr', 'Find what is blocking an unknown project'],
    ['What is downloading now?'],
  ])
    assert.equal(plan(lines), null, JSON.stringify(lines))
})

test('current offers constrain routing, including restricted accounts', () => {
  assert.equal(directNotebookReadPlan(['Check Radarr'], [], projects), null)
  assert.equal(
    directNotebookReadPlan(['What’s blocking Holodeck release?'], offers, []),
    null,
  )
  assert.equal(
    directNotebookReadPlan(
      ['Check Radarr', 'Any shows downloading?'],
      offers.filter(({ name }) => name === 'radarr_queue'),
      projects,
    ),
    null,
  )
})

test('a plan is bounded and never silently drops a line', () => {
  assert.equal(plan([]), null)
  assert.equal(plan(Array(17).fill('Check Radarr')), null)
  assert.equal(plan(['Check Radarr', '']), null)
})
