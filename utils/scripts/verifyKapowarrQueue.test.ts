import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import {
  kapowarrPage,
  parseKapowarrQueue,
  summarizeKapowarr,
} from '../kapowarrQueueSummary'
import { readKapowarrQueue } from '../../server/utils/serendipityKapowarr'

const row = (
  id: number,
  size = 100,
  progress = 50,
  status = 'downloading',
) => ({
  id,
  title: 'Fixture comic',
  size,
  progress,
  status,
  speed: 5,
  file: '/private/path',
  download_link: 'https://private.invalid/',
})
const envelope = (result: unknown) => ({ error: null, result })
const items = parseKapowarrQueue(
  envelope([row(1), row(2, -1, 400, 'importing'), row(3, 100, 2, 'mystery')]),
)!
assert.equal(items[0]?.progressPercent, 50)
assert.equal(items[1]?.progressPercent, null)
assert.equal(items[1]?.downloadedBytes, 400)
assert.equal(items[2]?.status, 'unknown')
assert.doesNotMatch(JSON.stringify(items), /private/)
assert.equal(parseKapowarrQueue(envelope([row(1), row(1)])), null)
assert.equal(parseKapowarrQueue({ error: 'ApiKeyInvalid', result: [] }), null)
assert.equal(parseKapowarrQueue(envelope([null])), null)
assert.equal(kapowarrPage(undefined), 1)
assert.equal(kapowarrPage('20'), 20)
assert.equal(kapowarrPage('21'), null)
assert.equal(kapowarrPage(['1']), null)

const large = parseKapowarrQueue(
  envelope(Array.from({ length: 51 }, (_, i) => row(i + 1))),
)!
const first = summarizeKapowarr(large, 1, 'now')
const second = summarizeKapowarr(large, 2, 'now')
assert.equal(first.items?.length, 50)
assert.equal(first.more, true)
assert.equal(first.counts?.downloading, 51)
assert.equal(second.items?.length, 1)
assert.equal(second.more, false)
assert.equal(second.totalRecords, 51)

async function main() {
  const mock: typeof fetch = async (input, init) => {
    const url = new URL(String(input))
    assert.equal(url.pathname, '/comics/api/activity/queue')
    assert.equal(url.searchParams.get('api_key'), 'fixture')
    assert.equal(init?.method, 'GET')
    assert.equal(init?.redirect, 'error')
    return Response.json(envelope([row(1)]))
  }
  const result = await readKapowarrQueue(
    'http://example.invalid/comics',
    'fixture',
    1,
    mock,
  )
  assert.equal(result.state, 'active')
  assert.doesNotMatch(JSON.stringify(result), /api_key|private/)
  const idle = await readKapowarrQueue(
    'http://example.invalid',
    'fixture',
    1,
    async () => Response.json(envelope([])),
  )
  assert.equal(idle.state, 'idle')
  assert.equal(idle.totalRecords, 0)
  const denied = await readKapowarrQueue(
    'http://example.invalid',
    'fixture',
    1,
    async () => new Response('', { status: 401 }),
  )
  assert.equal(denied.state, 'unauthorized')
  assert.equal(denied.totalRecords, null)
  const timeout = await readKapowarrQueue(
    'http://example.invalid',
    'fixture',
    1,
    async () => {
      throw new DOMException('timeout', 'TimeoutError')
    },
  )
  assert.equal(timeout.state, 'unavailable')
  assert.equal(timeout.totalRecords, null)
  assert.equal(
    (await readKapowarrQueue('', 'fixture', 1, mock)).state,
    'unconfigured',
  )
  const route = readFileSync(
    new URL('../../server/api/serendipity/kapowarr.get.ts', import.meta.url),
    'utf8',
  )
  assert.match(route, /await requireAdminApiUser\(event\)/)
  assert.match(route, /private, no-store/)
  console.log('Serendipity Kapowarr queue contract: ok')
}
void main().catch((error: unknown) => {
  console.error(error)
  process.exitCode = 1
})
