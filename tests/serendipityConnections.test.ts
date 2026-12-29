import assert from 'node:assert/strict'
import { test } from 'node:test'
import {
  agoLabel,
  connectionsFrom,
  connectionsReport,
} from '../utils/serendipityConnections'
import {
  createToolHealthTracker,
  type ToolConnection,
} from '../utils/serendipityToolHealth'

function tool(
  name: string,
  label: string,
  state: ToolConnection['state'],
  more: Partial<ToolConnection> = {},
): ToolConnection {
  return {
    name,
    label,
    ask: `Ask ${label}?`,
    use: 'look.',
    input: null,
    requiredRole: 'ADMIN',
    readOnly: true,
    configured: null,
    requirements: null,
    checking: false,
    state,
    checkedAt: null,
    lastSuccessfulAt: null,
    stale: false,
    detail: null,
    explanation: '',
    ...more,
  }
}

test('one card per service, the worst first, with what is missing', () => {
  const cards = connectionsFrom([
    tool('plex_sessions', 'Plex', 'ok'),
    tool('github_pull_requests', 'GitHub', 'ok', {
      lastSuccessfulAt: '2026-12-28T01:00:00.000Z',
    }),
    tool('github_issues', 'GitHub', 'unavailable', {
      explanation: 'GitHub is set up but didn’t answer just now.',
    }),
    tool('radarr_queue', 'Radarr', 'unconfigured', {
      configured: false,
      requirements: [
        { name: 'SERENDIPITY_RADARR_URL', present: true },
        { name: 'SERENDIPITY_RADARR_API_KEY', present: false },
      ],
    }),
  ])
  assert.deepEqual(
    cards.map(({ label, state }) => [label, state]),
    [
      ['Radarr', 'missing'],
      ['GitHub', 'failing'],
      ['Plex', 'working'],
    ],
  )
  assert.deepEqual(cards[0]!.missing, ['SERENDIPITY_RADARR_API_KEY'])
  assert.ok(cards[0]!.steps.length)
  assert.deepEqual(cards[1]!.tools, ['github_pull_requests', 'github_issues'])
  assert.equal(cards[1]!.lastSuccessfulAt, '2026-12-28T01:00:00.000Z')
  assert.deepEqual(cards[2]!.steps, [])
  const report = connectionsReport(cards, 'today')
  assert.match(report, /Working: Plex/)
  assert.match(
    report,
    /Radarr: Not set up\. Missing SERENDIPITY_RADARR_API_KEY\./,
  )
  assert.match(report, /GitHub: Not answering\. GitHub is set up/)
})

test('apps nobody set up wait apart, and leave once they are', () => {
  const missing = {
    optional: true,
    configured: false,
    requirements: [{ name: 'SERENDIPITY_TANDOOR_API_KEY', present: false }],
  }
  const cards = connectionsFrom([
    tool('recipes', 'Tandoor', 'unconfigured', missing),
    tool('server_drives', 'Netdata', 'unauthorized', {
      optional: true,
      requirements: [{ name: 'SERENDIPITY_NETDATA_URL', present: true }],
    }),
  ])
  assert.deepEqual(
    cards.map(({ label, waiting }) => [label, waiting]),
    [
      ['Tandoor', true],
      ['Netdata', false],
    ],
  )
  assert.match(cards[0]!.steps[0]!, /new token/)
  const report = connectionsReport(cards, 'today')
  assert.match(report, /Not set up: Tandoor$/)
  assert.doesNotMatch(report, /Missing/)
})

test('a saved look survives a restart and a newer one wins', () => {
  const tracker = createToolHealthTracker()
  const saved = {
    state: 'unavailable' as const,
    checkedAt: 100,
    lastSuccessfulAt: 50,
    detail: 'Radarr may be stopped.',
  }
  tracker.restore('a', saved)
  assert.equal(tracker.read('a', 100, true).detail, 'Radarr may be stopped.')
  tracker.finish(tracker.begin('a'), 'ok', 200)
  tracker.restore('a', saved)
  const now = tracker.read('a', 200, true)
  assert.equal(now.state, 'ok')
  assert.equal(now.detail, null)
  tracker.finish(tracker.begin('b'), 'unavailable', 200, 'Down.')
  tracker.restore('b', saved)
  assert.equal(
    tracker.read('b', 200, true).lastSuccessfulAt,
    new Date(50).toISOString(),
  )
  assert.equal(tracker.read('b', 200, true).detail, 'Down.')
})

test('ages read in plain words', () => {
  const now = Date.parse('2026-12-28T12:00:00Z')
  assert.equal(agoLabel('2026-12-28T11:59:50Z', now), 'just now')
  assert.equal(agoLabel('2026-12-28T11:00:00Z', now), '1 hour ago')
  assert.equal(agoLabel('2026-12-24T12:00:00Z', now), '4 days ago')
  assert.equal(agoLabel(null, now), '')
})
