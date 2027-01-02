import assert from 'node:assert/strict'
import { mkdtemp, mkdir, rm, writeFile } from 'node:fs/promises'
import os from 'node:os'
import path from 'node:path'
import { test } from 'node:test'
import {
  DEFAULT_MEDIA_ORIGIN,
  loadSiteImage,
  resolveSiteImageFallbackUrl,
} from '../server/utils/musicVideoSiteImage'

type MockFetch = (
  input: string | URL | Request,
  init?: RequestInit,
) => Promise<Response>

async function withEnv(
  overrides: Record<string, string | undefined>,
  fn: () => Promise<void>,
): Promise<void> {
  const previous = new Map<string, string | undefined>()
  for (const [key, value] of Object.entries(overrides)) {
    previous.set(key, process.env[key])
    if (value === undefined) delete process.env[key]
    else process.env[key] = value
  }
  try {
    await fn()
  } finally {
    for (const [key, value] of previous.entries()) {
      if (value === undefined) delete process.env[key]
      else process.env[key] = value
    }
  }
}

async function withMockFetch(
  impl: MockFetch,
  fn: () => Promise<void>,
): Promise<void> {
  const original = globalThis.fetch
  globalThis.fetch = impl as unknown as typeof fetch
  try {
    await fn()
  } finally {
    globalThis.fetch = original
  }
}

test('resolveSiteImageFallbackUrl pins to MEDIA_ORIGIN with default', () => {
  assert.equal(
    resolveSiteImageFallbackUrl('/images/logo.png', undefined),
    `${DEFAULT_MEDIA_ORIGIN}/images/logo.png`,
  )
  assert.equal(
    resolveSiteImageFallbackUrl('/images/bots/hero.webp', '  '),
    `${DEFAULT_MEDIA_ORIGIN}/images/bots/hero.webp`,
  )
  assert.equal(
    resolveSiteImageFallbackUrl(
      '/images/logo.png',
      'https://media.example.com:8443/ignored?x=1#y',
    ),
    'https://media.example.com:8443/images/logo.png',
  )
  assert.equal(
    resolveSiteImageFallbackUrl('/images/logo.png', 'file:///etc/passwd'),
    null,
  )
  assert.equal(
    resolveSiteImageFallbackUrl('/images/../secret.png', DEFAULT_MEDIA_ORIGIN),
    null,
  )
  assert.equal(
    resolveSiteImageFallbackUrl('/other/logo.png', DEFAULT_MEDIA_ORIGIN),
    null,
  )
})

test('loadSiteImage prefers local storage over network', async () => {
  const tempRoot = await mkdtemp(path.join(os.tmpdir(), 'kr-site-img-'))
  try {
    await mkdir(path.join(tempRoot, 'brand'), { recursive: true })
    const expected = Buffer.from('local-png-bytes')
    await writeFile(path.join(tempRoot, 'brand', 'logo.png'), expected)

    let fetchCalls = 0
    await withEnv(
      { IMAGES_PATH: tempRoot, MEDIA_ORIGIN: 'https://203.0.113.10' },
      async () => {
        await withMockFetch(
          async () => {
            fetchCalls += 1
            return new Response('remote-bytes', { status: 200 })
          },
          async () => {
            const bytes = await loadSiteImage('/images/brand/logo.png')
            assert.deepEqual(bytes, expected)
            assert.equal(fetchCalls, 0)
          },
        )
      },
    )
  } finally {
    await rm(tempRoot, { recursive: true, force: true })
  }
})

test('loadSiteImage uses MEDIA_ORIGIN via safeFetch', async () => {
  const emptyRoot = await mkdtemp(path.join(os.tmpdir(), 'kr-site-img-empty-'))
  try {
    const seenRequests: Array<{
      url: string
      redirect: RequestRedirect | undefined
    }> = []

    await withEnv(
      { IMAGES_PATH: emptyRoot, MEDIA_ORIGIN: 'https://203.0.113.10/' },
      async () => {
        await withMockFetch(
          async (input, init) => {
            seenRequests.push({
              url: String(input),
              redirect: init?.redirect,
            })
            if (seenRequests.length === 1) {
              return new Response(null, {
                status: 302,
                headers: {
                  location: 'https://203.0.113.11/images/logo.webp',
                },
              })
            }
            return new Response('remote-webp-bytes', { status: 200 })
          },
          async () => {
            const bytes = await loadSiteImage('/images/logo.webp')
            assert.deepEqual(bytes, Buffer.from('remote-webp-bytes'))
            assert.deepEqual(seenRequests, [
              {
                url: 'https://203.0.113.10/images/logo.webp',
                redirect: 'manual',
              },
              {
                url: 'https://203.0.113.11/images/logo.webp',
                redirect: 'manual',
              },
            ])
          },
        )
      },
    )
  } finally {
    await rm(emptyRoot, { recursive: true, force: true })
  }
})

test('loadSiteImage blocks loopback, metadata, bad hops', async () => {
  const emptyRoot = await mkdtemp(path.join(os.tmpdir(), 'kr-site-img-ssrf-'))
  try {
    for (const blockedOrigin of [
      'http://127.0.0.1:8080',
      'http://localhost:3000',
      'http://169.254.169.254',
    ]) {
      let fetchCalls = 0
      await withEnv(
        { IMAGES_PATH: emptyRoot, MEDIA_ORIGIN: blockedOrigin },
        async () => {
          await withMockFetch(
            async () => {
              fetchCalls += 1
              return new Response('should-not-dial', { status: 200 })
            },
            async () => {
              const bytes = await loadSiteImage('/images/logo.png')
              assert.equal(bytes, null)
              assert.equal(fetchCalls, 0)
            },
          )
        },
      )
    }

    const dialedUrls: string[] = []
    await withEnv(
      { IMAGES_PATH: emptyRoot, MEDIA_ORIGIN: 'https://203.0.113.10' },
      async () => {
        await withMockFetch(
          async (input) => {
            dialedUrls.push(String(input))
            return new Response(null, {
              status: 302,
              headers: {
                location: 'http://169.254.169.254/latest/meta-data/',
              },
            })
          },
          async () => {
            const bytes = await loadSiteImage('/images/logo.png')
            assert.equal(bytes, null)
            assert.deepEqual(dialedUrls, [
              'https://203.0.113.10/images/logo.png',
            ])
          },
        )
      },
    )
  } finally {
    await rm(emptyRoot, { recursive: true, force: true })
  }
})

test('loadSiteImage rejects non-ok and oversized bodies', async () => {
  const emptyRoot = await mkdtemp(path.join(os.tmpdir(), 'kr-site-img-cap-'))
  try {
    await withEnv(
      { IMAGES_PATH: emptyRoot, MEDIA_ORIGIN: 'https://203.0.113.10' },
      async () => {
        await withMockFetch(
          async () => new Response('missing', { status: 404 }),
          async () => {
            assert.equal(await loadSiteImage('/images/logo.png'), null)
          },
        )

        await withMockFetch(
          async () =>
            new Response('tiny', {
              status: 200,
              headers: { 'content-length': String(16 * 1024 * 1024) },
            }),
          async () => {
            assert.equal(await loadSiteImage('/images/logo.png'), null)
          },
        )
      },
    )
  } finally {
    await rm(emptyRoot, { recursive: true, force: true })
  }
})
