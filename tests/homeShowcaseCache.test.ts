import assert from 'node:assert/strict'
import { EventEmitter } from 'node:events'
import { test } from 'node:test'
import { createEvent, type H3Event } from 'h3'
import {
  createHomeShowcaseHandler,
  createSingleFlightTtlCache,
  HOME_SHOWCASE_CACHE_CONTROL,
  HOME_SHOWCASE_CACHE_TTL_MS,
  HOME_SHOWCASE_ERROR_MESSAGE,
} from '../server/utils/homeShowcaseCache'
import { emptyShowcase, type HomeShowcase } from '../utils/homeShowcase'

type MockResponse = {
  statusCode: number
  headers: Record<string, string | string[]>
  setHeader: (name: string, value: string | string[] | number) => void
  getHeader: (name: string) => string | string[] | undefined
  getHeaders: () => Record<string, string | string[]>
  removeHeader: (name: string) => void
}

function createShowcaseEvent(url = '/api/showcase/home'): {
  event: H3Event
  res: MockResponse
} {
  const req = Object.assign(new EventEmitter(), {
    url,
    method: 'GET',
    headers: {},
    socket: { remoteAddress: '127.0.0.1' },
  })
  const headers: Record<string, string | string[]> = {}
  const res: MockResponse = {
    statusCode: 200,
    headers,
    setHeader(name: string, value: string | string[] | number) {
      headers[name.toLowerCase()] = Array.isArray(value)
        ? value.map(String)
        : String(value)
    },
    getHeader(name: string) {
      return headers[name.toLowerCase()]
    },
    getHeaders() {
      return { ...headers }
    },
    removeHeader(name: string) {
      Reflect.deleteProperty(headers, name.toLowerCase())
    },
  }
  return { event: createEvent(req as never, res as never), res }
}

function makeSnapshot(generatedAt: string): HomeShowcase {
  return {
    ...emptyShowcase(),
    generatedAt,
  }
}

test('concurrent and repeated requests within 60s share a single DB fan-out', async () => {
  let clock = 1_000_000
  let loadCount = 0
  let resolveLoad!: (value: HomeShowcase) => void

  const handler = createHomeShowcaseHandler(
    () => {
      loadCount += 1
      return new Promise<HomeShowcase>((resolve) => {
        resolveLoad = resolve
      })
    },
    {
      onError: () => ({ statusCode: 500 }),
      now: () => clock,
    },
  )

  const first = createShowcaseEvent('/api/showcase/home')
  const second = createShowcaseEvent('/api/showcase/home?utm_source=burst')
  const third = createShowcaseEvent('/api/showcase/home')

  const pending = Promise.all([
    handler(first.event),
    handler(second.event),
    handler(third.event),
  ])

  assert.equal(loadCount, 1)

  const snapshot = makeSnapshot('2027-01-02T00:00:00.000Z')
  resolveLoad(snapshot)

  const responses = await pending
  for (const response of responses) {
    assert.deepEqual(response, {
      success: true,
      message: 'Home showcase loaded successfully.',
      data: snapshot,
    })
  }
  for (const res of [first.res, second.res, third.res]) {
    assert.equal(res.statusCode, 200)
    assert.equal(res.getHeader('cache-control'), HOME_SHOWCASE_CACHE_CONTROL)
    assert.equal(res.getHeader('age'), '0')
  }

  clock += 35_000
  const midWarm = createShowcaseEvent('/api/showcase/home?ref=mid')
  await handler(midWarm.event)
  assert.equal(midWarm.res.getHeader('age'), '35')

  clock += HOME_SHOWCASE_CACHE_TTL_MS - 35_001
  const warm = createShowcaseEvent('/api/showcase/home?ref=repeat')
  const warmResponse = await handler(warm.event)

  assert.equal(loadCount, 1)
  assert.equal(warm.res.statusCode, 200)
  assert.equal(warm.res.getHeader('cache-control'), HOME_SHOWCASE_CACHE_CONTROL)
  assert.equal(warm.res.getHeader('age'), '59')
  assert.deepEqual(warmResponse, {
    success: true,
    message: 'Home showcase loaded successfully.',
    data: snapshot,
  })
})

test('requests after 60s expiry coalesce onto one fresh snapshot load', async () => {
  let clock = 2_000_000
  let loadCount = 0
  let resolveRefresh!: (value: HomeShowcase) => void

  const firstSnapshot = makeSnapshot('2027-01-02T00:00:00.000Z')
  const refreshedSnapshot = makeSnapshot('2027-01-02T00:01:00.000Z')

  const handler = createHomeShowcaseHandler(
    () => {
      loadCount += 1
      if (loadCount === 1) {
        return Promise.resolve(firstSnapshot)
      }
      return new Promise<HomeShowcase>((resolve) => {
        resolveRefresh = resolve
      })
    },
    {
      onError: () => ({ statusCode: 500 }),
      now: () => clock,
    },
  )

  const initial = createShowcaseEvent()
  const initialBody = await handler(initial.event)
  assert.equal(loadCount, 1)
  assert.deepEqual(initialBody.data, firstSnapshot)

  clock += HOME_SHOWCASE_CACHE_TTL_MS
  const a = createShowcaseEvent()
  const b = createShowcaseEvent()
  const pendingRefresh = Promise.all([handler(a.event), handler(b.event)])

  assert.equal(loadCount, 2)
  resolveRefresh(refreshedSnapshot)

  const [bodyA, bodyB] = await pendingRefresh
  assert.deepEqual(bodyA.data, refreshedSnapshot)
  assert.deepEqual(bodyB.data, refreshedSnapshot)
  assert.equal(a.res.getHeader('cache-control'), HOME_SHOWCASE_CACHE_CONTROL)
  assert.equal(b.res.getHeader('cache-control'), HOME_SHOWCASE_CACHE_CONTROL)
  assert.equal(a.res.getHeader('age'), '0')
  assert.equal(b.res.getHeader('age'), '0')
})

test('failed loads return the fixed public error message and are never cached', async () => {
  let clock = 3_000_000
  let loadCount = 0
  let rejectLoad!: (error: Error) => void

  const recoveredSnapshot = makeSnapshot('2027-01-02T00:02:00.000Z')

  const handler = createHomeShowcaseHandler(
    () => {
      loadCount += 1
      if (loadCount === 1) {
        return new Promise<HomeShowcase>((_resolve, reject) => {
          rejectLoad = reject
        })
      }
      return Promise.resolve(recoveredSnapshot)
    },
    {
      onError: () => ({ statusCode: 503 }),
      now: () => clock,
    },
  )

  const first = createShowcaseEvent()
  const second = createShowcaseEvent()
  const pendingFailure = Promise.all([
    handler(first.event),
    handler(second.event),
  ])

  assert.equal(loadCount, 1)
  rejectLoad(new Error('Prisma pool timeout on secret_table'))

  const [failA, failB] = await pendingFailure
  for (const response of [failA, failB]) {
    assert.deepEqual(response, {
      success: false,
      message: HOME_SHOWCASE_ERROR_MESSAGE,
      data: null,
    })
  }
  for (const res of [first.res, second.res]) {
    assert.equal(res.statusCode, 503)
    assert.equal(res.getHeader('cache-control'), 'no-store')
    assert.equal(res.getHeader('age'), undefined)
  }

  clock += 10
  const retry = createShowcaseEvent()
  const retryBody = await handler(retry.event)

  assert.equal(loadCount, 2)
  assert.equal(retry.res.statusCode, 200)
  assert.equal(
    retry.res.getHeader('cache-control'),
    HOME_SHOWCASE_CACHE_CONTROL,
  )
  assert.equal(retry.res.getHeader('age'), '0')
  assert.deepEqual(retryBody, {
    success: true,
    message: 'Home showcase loaded successfully.',
    data: recoveredSnapshot,
  })
})

test('heuristically cacheable error statuses still send Cache-Control: no-store', async () => {
  let loadCount = 0
  const handler = createHomeShowcaseHandler(
    () => {
      loadCount += 1
      return Promise.reject(new Error('not found'))
    },
    {
      onError: () => ({ statusCode: 404 }),
    },
  )

  const first = createShowcaseEvent()
  const firstBody = await handler(first.event)
  assert.equal(first.res.statusCode, 404)
  assert.equal(first.res.getHeader('cache-control'), 'no-store')
  assert.equal(first.res.getHeader('age'), undefined)
  assert.deepEqual(firstBody, {
    success: false,
    message: HOME_SHOWCASE_ERROR_MESSAGE,
    data: null,
  })

  const second = createShowcaseEvent()
  await handler(second.event)
  assert.equal(loadCount, 2)
  assert.equal(second.res.getHeader('cache-control'), 'no-store')
})

test('non-default and disabled TTLs derive matching Cache-Control headers', async () => {
  let clock = 5_000_000
  let shortLoads = 0
  const snapshot = makeSnapshot('2027-01-02T00:05:00.000Z')

  const shortHandler = createHomeShowcaseHandler(
    () => {
      shortLoads += 1
      return Promise.resolve(snapshot)
    },
    {
      onError: () => ({ statusCode: 500 }),
      ttlMs: 15_000,
      now: () => clock,
    },
  )

  const first = createShowcaseEvent()
  await shortHandler(first.event)
  assert.equal(
    first.res.getHeader('cache-control'),
    'public, max-age=15, s-maxage=15',
  )
  assert.equal(first.res.getHeader('age'), '0')

  clock += 10_000
  const warm = createShowcaseEvent()
  await shortHandler(warm.event)
  assert.equal(shortLoads, 1)
  assert.equal(
    warm.res.getHeader('cache-control'),
    'public, max-age=15, s-maxage=15',
  )
  assert.equal(warm.res.getHeader('age'), '10')

  clock += 5_000
  const refreshed = createShowcaseEvent()
  await shortHandler(refreshed.event)
  assert.equal(shortLoads, 2)
  assert.equal(refreshed.res.getHeader('age'), '0')

  let uncachedLoads = 0
  const uncachedHandler = createHomeShowcaseHandler(
    () => {
      uncachedLoads += 1
      return Promise.resolve(snapshot)
    },
    {
      onError: () => ({ statusCode: 500 }),
      ttlMs: 0,
      now: () => clock,
    },
  )

  const reqA = createShowcaseEvent()
  const reqB = createShowcaseEvent()
  await uncachedHandler(reqA.event)
  await uncachedHandler(reqB.event)
  assert.equal(uncachedLoads, 2)
  assert.equal(reqA.res.getHeader('cache-control'), 'no-store')
  assert.equal(reqA.res.getHeader('age'), undefined)
  assert.equal(reqB.res.getHeader('cache-control'), 'no-store')
})

test('clear invalidates cached values and ignores stale in-flight completions', async () => {
  let clock = 4_000_000
  let resolveFirst!: (value: string) => void
  let calls = 0

  const cache = createSingleFlightTtlCache<string>(
    () => {
      calls += 1
      if (calls === 1) {
        return new Promise<string>((resolve) => {
          resolveFirst = resolve
        })
      }
      return Promise.resolve(`fresh-${calls}`)
    },
    { ttlMs: 60_000, now: () => clock },
  )

  const stalePromise = cache.get()
  cache.clear()

  const freshValue = await cache.get()
  assert.equal(freshValue, 'fresh-2')

  resolveFirst('stale-1')
  assert.equal(await stalePromise, 'stale-1')

  clock += 1_000
  assert.equal(await cache.get(), 'fresh-2')
  assert.equal(calls, 2)
})
