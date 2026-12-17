import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import {
  combineArrPages,
  parseArrQueuePage,
  type ArrService,
} from '../arrQueueSummary'
import { readArrQueue } from '../../server/utils/serendipityArr'

const row = (id: number) => ({
  id,
  title: 'Example',
  size: 100,
  sizeleft: 25,
  timeleft: '00:01:15',
  status: 'downloading',
  trackedDownloadStatus: 'warning',
  outputPath: '/private',
})
const payload = (page: number, totalRecords: number, records: unknown[]) => ({
  page,
  pageSize: 1,
  totalRecords,
  records,
})

const first = parseArrQueuePage(payload(1, 2, [row(1)]), 1)!
assert.equal(first.records[0]?.progress, 75)
assert.equal(first.records[0]?.remainingSeconds, 75)
assert.equal(first.records[0]?.needsAttention, true)
assert.doesNotMatch(JSON.stringify(first), /private/)
assert.equal(parseArrQueuePage(payload(2, 2, [row(1)]), 1), null)
assert.equal(parseArrQueuePage(payload(1, 1, [null]), 1), null)
const second = parseArrQueuePage(payload(2, 2, [row(2)]), 2)!
assert.equal(combineArrPages('sonarr', [first, second], 'now').state, 'active')
const repeated = parseArrQueuePage(payload(2, 2, [row(1)]), 2)!
const partial = combineArrPages('radarr', [first, repeated], 'now')
assert.equal(partial.state, 'partial')
assert.equal(partial.items?.length, 1)
assert.equal(combineArrPages('sonarr', [first], 'now').state, 'partial')
const unknown = parseArrQueuePage(
  payload(1, 1, [{ id: 7, status: 'mystery' }]),
  1,
)!
assert.equal(unknown.records[0]?.status, 'unknown')
assert.equal(unknown.records[0]?.remainingBytes, null)
assert.equal(unknown.records[0]?.progress, null)

async function verifyService(service: ArrService) {
  let calls = 0
  const mock: typeof fetch = async (input, init) => {
    const url = new URL(String(input))
    assert.equal(url.pathname, '/private-base/api/v3/queue')
    assert.equal(url.searchParams.get('pageSize'), '50')
    assert.equal(init?.method, 'GET')
    assert.equal(init?.redirect, 'error')
    assert.equal(new Headers(init?.headers).get('X-Api-Key'), 'fixture')
    assert.equal(url.searchParams.has('apikey'), false)
    calls++
    return Response.json(payload(calls, 2, [row(calls)]))
  }
  const active = await readArrQueue(
    service,
    'http://example.invalid/private-base',
    'fixture',
    mock,
  )
  assert.equal(active.state, 'active')
  assert.equal(active.items?.length, 2)
  assert.equal(calls, 2)
  assert.equal(
    (await readArrQueue(service, '', 'fixture', mock)).state,
    'unconfigured',
  )
  const idle = await readArrQueue(
    service,
    'http://example.invalid',
    'fixture',
    async () => Response.json(payload(1, 0, [])),
  )
  assert.equal(idle.state, 'idle')
  assert.equal(idle.totalRecords, 0)
  const denied = await readArrQueue(
    service,
    'http://example.invalid',
    'fixture',
    async () => new Response('', { status: 403 }),
  )
  assert.equal(denied.state, 'unauthorized')
  assert.equal(denied.items, null)
  const timeout = await readArrQueue(
    service,
    'http://example.invalid',
    'fixture',
    async () => {
      throw new DOMException('timeout', 'TimeoutError')
    },
  )
  assert.equal(timeout.state, 'unavailable')
  assert.equal(timeout.totalRecords, null)
  const error = await readArrQueue(
    service,
    'http://example.invalid',
    'fixture',
    async () => new Response('', { status: 502 }),
  )
  assert.equal(error.state, 'unavailable')
}

async function main() {
  await Promise.all([verifyService('sonarr'), verifyService('radarr')])
  const route = readFileSync(
    new URL('../../server/api/serendipity/arr-queues.get.ts', import.meta.url),
    'utf8',
  )
  assert.match(route, /await requireAdminApiUser\(event\)/)
  assert.match(route, /private, no-store/)
  assert.doesNotMatch(route, /getQuery|readBody/)
  console.log('Serendipity read-only Sonarr and Radarr queue contracts: ok')
}
void main().catch((error: unknown) => {
  console.error(error)
  process.exitCode = 1
})
