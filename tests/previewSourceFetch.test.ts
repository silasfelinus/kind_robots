import assert from 'node:assert/strict'
import { test } from 'node:test'
import { validateUrlSyntax } from '../server/utils/networkSafety'
import {
  readResponseBytesWithSizeCap,
  safeFetch,
} from '../server/utils/safeFetch'

function getStatusCode(error: unknown): number | undefined {
  return typeof error === 'object' &&
    error !== null &&
    'statusCode' in error &&
    typeof (error as { statusCode: unknown }).statusCode === 'number'
    ? (error as { statusCode: number }).statusCode
    : undefined
}

test(
  'networkSafety opt-in httpsOnly and blockPrivateRanges preserve LAN default',
  () => {
  assert.equal(validateUrlSyntax('http://192.168.1.10:11434').ok, true)
  assert.equal(validateUrlSyntax('http://100.64.0.5:8188').ok, true)

  assert.equal(
    validateUrlSyntax('http://198.51.100.2/image.png', { httpsOnly: true }).ok,
    false,
  )
  assert.equal(
    validateUrlSyntax('https://198.51.100.2/image.png', { httpsOnly: true }).ok,
    true,
  )

  for (const url of [
    'https://10.0.0.1/secret',
    'https://172.16.0.1/secret',
    'https://192.168.1.1/secret',
    'https://100.64.0.1/secret',
    'https://[fd00::1]/secret',
    'https://[::ffff:192.168.1.1]/secret',
  ]) {
    assert.equal(
      validateUrlSyntax(url, { httpsOnly: true, blockPrivateRanges: true }).ok,
      false,
      `expected ${url} to be blocked`,
    )
  }
})

test(
  'safeFetch blocks redirects to loopback, link-local, metadata, private, and http targets with 400',
  async () => {
  const blockedTargets = [
    'http://127.0.0.1:3000/admin',
    'https://127.0.0.1/secret',
    'http://localhost:3000/admin',
    'http://169.254.169.254/latest/meta-data/',
    'https://169.254.169.254/latest/meta-data/',
    'https://[::1]/secret',
    'https://[::ffff:127.0.0.1]/secret',
    'https://metadata.google.internal/computeMetadata/v1/',
    'https://100.100.100.200/latest/meta-data/',
    'https://192.168.1.1/internal.png',
    'http://198.51.100.2/downgrade.png',
  ]

  const originalFetch = globalThis.fetch

  try {
    for (const target of blockedTargets) {
      let callCount = 0
      globalThis.fetch = (async () => {
        callCount += 1
        return new Response(null, {
          status: 302,
          headers: { location: target },
        })
      }) as typeof fetch

      await assert.rejects(
        () =>
          safeFetch(
            'https://198.51.100.1/sample.png',
            { headers: { accept: 'image/*' } },
            { httpsOnly: true, blockPrivateRanges: true },
          ),
        (error: unknown) =>
          getStatusCode(error) === 400 &&
          /blocked redirect destination/i.test(
            String((error as Error).message),
          ),
        `expected redirect to ${target} to fail with 400`,
      )
      assert.equal(
        callCount,
        1,
        `expected blocked redirect target ${target} not to be dialed`,
      )
    }
  } finally {
    globalThis.fetch = originalFetch
  }
})

test('safeFetch follows valid public HTTPS redirects', async () => {
  const originalFetch = globalThis.fetch
  const dialed: string[] = []

  try {
    globalThis.fetch = (async (input: RequestInfo | URL) => {
      const href = input instanceof URL ? input.href : String(input)
      dialed.push(href)
      if (dialed.length === 1) {
        return new Response(null, {
          status: 302,
          headers: { location: 'https://198.51.100.2/final.png' },
        })
      }
      return new Response(Uint8Array.from([1, 2, 3, 4]), {
        status: 200,
        headers: { 'content-type': 'image/png' },
      })
    }) as typeof fetch

    const response = await safeFetch(
      'https://198.51.100.1/sample.png',
      { headers: { accept: 'image/*' } },
      { httpsOnly: true, blockPrivateRanges: true },
    )

    assert.equal(response.status, 200)
    assert.deepEqual(dialed, [
      'https://198.51.100.1/sample.png',
      'https://198.51.100.2/final.png',
    ])
    const bytes = await readResponseBytesWithSizeCap(response, 1024)
    assert.deepEqual([...bytes], [1, 2, 3, 4])
  } finally {
    globalThis.fetch = originalFetch
  }
})

test(
  'readResponseBytesWithSizeCap aborts mid-stream once maxBytes is exceeded',
  async () => {
  const maxBytes = 1024
  const chunkSize = 512
  const totalChunks = 20
  let chunksPulled = 0
  let streamCancelled = false
  const abortController = new AbortController()

  const stream = new ReadableStream<Uint8Array>({
    pull(controller) {
      if (chunksPulled >= totalChunks) {
        controller.close()
        return
      }
      chunksPulled += 1
      controller.enqueue(new Uint8Array(chunkSize).fill(chunksPulled))
    },
    cancel() {
      streamCancelled = true
    },
  })

  const response = new Response(stream, {
    status: 200,
    headers: {
      'content-type': 'image/png',
      'content-length': '100',
    },
  })

  await assert.rejects(
    () =>
      readResponseBytesWithSizeCap(response, maxBytes, {
        tooLargeStatusCode: 413,
        tooLargeMessage:
          'That preview is too large to use as a generation source.',
        abortController,
      }),
    (error: unknown) =>
      getStatusCode(error) === 413 &&
      /too large/i.test(String((error as Error).message)),
  )

  assert.equal(streamCancelled, true)
  assert.equal(abortController.signal.aborted, true)
  assert.ok(
    chunksPulled <= 4,
    `expected stream to abort early, pulled ${chunksPulled} of ${totalChunks} chunks`,
  )
})

test(
  'readResponseBytesWithSizeCap rejects oversized Content-Length before reading body',
  async () => {
  let pullCalled = false
  let streamCancelled = false
  const abortController = new AbortController()

  const stream = new ReadableStream<Uint8Array>({
    pull(controller) {
      pullCalled = true
      controller.enqueue(new Uint8Array(16))
    },
    cancel() {
      streamCancelled = true
    },
  })

  const response = new Response(stream, {
    status: 200,
    headers: {
      'content-type': 'image/png',
      'content-length': String(12 * 1024 * 1024 + 1),
    },
  })

  await assert.rejects(
    () =>
      readResponseBytesWithSizeCap(response, 12 * 1024 * 1024, {
        tooLargeStatusCode: 413,
        abortController,
      }),
    (error: unknown) => getStatusCode(error) === 413,
  )

  assert.equal(pullCalled, false)
  assert.equal(streamCancelled, true)
  assert.equal(abortController.signal.aborted, true)
})

test(
  'readResponseBytesWithSizeCap accepts payloads at exact maxBytes and times out stalled streams',
  async () => {
  const exact = new Uint8Array(1024).fill(7)
  const exactResponse = new Response(exact, {
    status: 200,
    headers: { 'content-type': 'image/png' },
  })
  const result = await readResponseBytesWithSizeCap(exactResponse, 1024)
  assert.equal(result.byteLength, 1024)
  assert.equal(result[0], 7)
  assert.equal(result[1023], 7)

  const abortController = new AbortController()
  let streamCancelled = false
  const stalledStream = new ReadableStream<Uint8Array>({
    pull() {
      return new Promise(() => {})
    },
    cancel() {
      streamCancelled = true
    },
  })
  const stalledResponse = new Response(stalledStream, {
    status: 200,
    headers: { 'content-type': 'image/png' },
  })

  await assert.rejects(
    () =>
      readResponseBytesWithSizeCap(stalledResponse, 1024, {
        abortController,
        timeoutMs: 30,
      }),
    (error: unknown) => getStatusCode(error) === 504,
  )

  assert.equal(streamCancelled, true)
  assert.equal(abortController.signal.aborted, true)
})
