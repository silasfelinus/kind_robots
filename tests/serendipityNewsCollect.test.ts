import assert from 'node:assert/strict'
import test from 'node:test'
import {
  collectNewsSources,
  readCachedNewsResearchSources,
} from '../server/utils/newsfeed'
import { FEED_SOURCES } from '../stores/helpers/newsfeed'

const verified = FEED_SOURCES.filter((source) => source.verified)
const rss = (link: string) =>
  `<rss><channel><item><title>Story</title><link>${link}</link></item></channel></rss>`

test('an empty server collects its own news, once, from the fixed list', async (t) => {
  let now = Date.parse('2026-12-28T12:00:00Z')
  t.mock.method(Date, 'now', () => now)
  t.mock.method(console, 'warn', () => {})
  const asked: string[] = []
  let down = verified[0]!.url
  t.mock.method(globalThis, 'fetch', async (url: string) => {
    asked.push(url)
    if (url === down) throw new Error('down')
    return new Response(rss(new URL('/story', url).href))
  })

  assert.equal(readCachedNewsResearchSources().length, 0)
  await Promise.all([collectNewsSources(), collectNewsSources()])
  assert.deepEqual(
    [...asked].sort(),
    verified.map(({ url }) => url).sort(),
    'two questions at once share one run, and unverified sources are skipped',
  )
  assert.equal(readCachedNewsResearchSources().length, verified.length - 1)

  asked.length = 0
  await collectNewsSources()
  assert.deepEqual(asked, [], 'a silent source is left alone for a while')

  now += 6 * 60_000
  down = ''
  await collectNewsSources()
  assert.deepEqual(asked, [verified[0]!.url], 'then only that one is retried')

  asked.length = 0
  now += 61 * 60_000
  await collectNewsSources()
  assert.equal(asked.length, verified.length, 'an hour later it looks again')
})

test('a source that never answers does not hold the question', async (t) => {
  const source = { ...verified[0]!, id: 'stuck', url: 'https://stuck.example/' }
  let release = (_: Response) => {}
  t.mock.method(
    globalThis,
    'fetch',
    () => new Promise<Response>((resolve) => (release = resolve)),
  )
  const started = performance.now()
  await collectNewsSources([source], 30)
  assert.ok(performance.now() - started < 2000)
  release(new Response(rss(source.url)))
})
