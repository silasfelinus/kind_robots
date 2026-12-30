import assert from 'node:assert/strict'
import test from 'node:test'
import {
  checkedWorkProject,
  namedWorkProject,
  parseWorkPlan,
  workProjectFromDependency,
  workProjectRepository,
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

test('project PR checks require an earlier project check and no model arguments', () => {
  const tools: WorkTool[] = ['project_status', 'github_pull_requests']
  const project = { tool: 'project_status', after: [] }
  const prs = { tool: 'github_pull_requests', after: [0] }
  assert.ok(parseWorkPlan({ steps: [project, prs] }, tools))
  assert.equal(parseWorkPlan({ steps: [prs] }, tools), null)
  assert.equal(
    parseWorkPlan({ steps: [project, { ...prs, after: [] }] }, tools),
    null,
  )
  assert.equal(
    parseWorkPlan({ steps: [project, { ...prs, arg: 'other/repo' }] }, tools),
    null,
  )
})

test('project selectors require one explicitly named active project', () => {
  const projects = [
    { slug: 'holodeck', name: 'Holodeck' },
    { slug: 'kind-robots', name: 'Kind Robots' },
  ]
  assert.equal(
    namedWorkProject('Check Holodeck and its PRs', projects),
    'holodeck',
  )
  assert.equal(namedWorkProject('Check kind_robots', projects), 'kind-robots')
  assert.equal(namedWorkProject('Check holodecks', projects), null)
  assert.equal(
    namedWorkProject('Check Holodeck and Kind Robots', projects),
    null,
  )
  assert.equal(namedWorkProject('Check another repo', projects), null)
  assert.equal(namedWorkProject('Check Holodeck', []), null)
})

test('dependent project scope uses only an exact verified receipt and approved unique repository', () => {
  const slug = 'kind-robots'
  assert.equal(
    checkedWorkProject(
      { links: [{ url: '/conductor?project=kind-robots' }] },
      slug,
    ),
    slug,
  )
  assert.equal(checkedWorkProject({ summary: 'kind-robots' }, slug), null)
  assert.equal(
    checkedWorkProject({ links: [{ url: '/conductor?project=other' }] }, slug),
    null,
  )
  const row = {
    position: 0,
    tool: 'project_status',
    status: 'DONE',
    result: JSON.stringify({
      projectSlug: slug,
      summary: 'Project checked',
      checkedAt: '2026-12-29T12:00:00.000Z',
    }),
  }
  assert.equal(workProjectFromDependency('[0]', 1, [row], slug), slug)
  assert.equal(workProjectFromDependency('[]', 1, [row], slug), null)
  assert.equal(workProjectFromDependency('[0]', 1, [row], 'holodeck'), null)
  assert.equal(
    workProjectFromDependency('[0]', 1, [{ ...row, status: 'FAILED' }], slug),
    null,
  )
  assert.equal(
    workProjectFromDependency('[0]', 1, [{ ...row, tool: 'art_queue' }], slug),
    null,
  )
  assert.equal(
    workProjectRepository(slug, ['owner/kind_robots']),
    'owner/kind_robots',
  )
  assert.equal(workProjectRepository(slug, ['owner/other']), null)
  assert.equal(
    workProjectRepository(slug, ['owner/kind_robots', 'other/kind-robots']),
    null,
  )
})
