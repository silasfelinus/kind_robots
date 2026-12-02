// Static art caching contract (MONSTRIQUE PLAYTHROUGH-REPORT-2026-12-02,
// suggestion 3; Silas, 2026-12-02: "Fix or offer caching").
//
// public/ art, audio and video get a week of browser and proxy caching with a
// day of stale-while-revalidate, never `immutable`: these filenames are not
// content-hashed and retouches replace them in place. Hashed /_nuxt/ build
// output keeps Nitro's own year-long immutable header. HTML, /api, the
// access-checked /images/ ArtImage route and every route that picks its own
// Cache-Control (the MONSTRIQUE mature splash and cutscene routes pin
// `private, no-store`) are untouched, and a missing file is never cached.
//
// This runs the real Nitro plugin inside an h3 app shaped like Nitro's: a
// static-file middleware ahead of the router, and the plugin's beforeResponse
// hook on every response.
import assert from 'node:assert/strict'
import { existsSync, readFileSync } from 'node:fs'
import { createServer } from 'node:http'
import type { AddressInfo } from 'node:net'
import {
  createApp,
  createRouter,
  eventHandler,
  setResponseHeader,
  setResponseStatus,
  toNodeListener,
  type H3Event,
} from 'h3'
import {
  STATIC_MEDIA_CACHE_CONTROL,
  staticMediaCacheControl,
} from '../../server/utils/staticAssetCache'

const root = new URL('../../', import.meta.url)
const read = (path: string) => readFileSync(new URL(path, root), 'utf8')

assert.equal(
  STATIC_MEDIA_CACHE_CONTROL,
  'public, max-age=604800, stale-while-revalidate=86400',
)
assert.doesNotMatch(STATIC_MEDIA_CACHE_CONTROL, /immutable/)

const decide = (
  path: string,
  extra: Partial<Parameters<typeof staticMediaCacheControl>[0]> = {},
) =>
  staticMediaCacheControl({
    method: 'GET',
    path,
    status: 200,
    matchedRoute: false,
    existingCacheControl: undefined,
    ...extra,
  })
for (const path of [
  '/monstress-convention/rooms/ice-alcove.webp',
  '/monstress-convention/ui/items/fish-stick-box.webp?v=2',
  '/monstrique/front/hero.webp',
  '/slime-city/cards/x.PNG',
  '/audio/theme.mp3',
  '/rainbow-princess-video/intro.mp4',
  '/favicon.ico',
])
  assert.equal(decide(path), STATIC_MEDIA_CACHE_CONTROL, path)
assert.equal(
  decide('/monstress-convention/rooms/ice-alcove.webp', { status: 304 }),
  STATIC_MEDIA_CACHE_CONTROL,
  'a revalidation keeps the policy',
)
assert.equal(
  decide('/monstress-convention/rooms/ice-alcove.webp', { method: 'HEAD' }),
  STATIC_MEDIA_CACHE_CONTROL,
)
for (const [path, extra, why] of [
  ['/play/monstrique', {}, 'HTML'],
  ['/data/zuzu.json', {}, 'data files change without a rename'],
  ['/game-header-pin-frame.js', {}, 'unhashed scripts'],
  ['/api/monstrique/splash', {}, '/api'],
  ['/api/art/image/5.webp', {}, '/api even with an image name'],
  ['/images/artimage-5-x.webp', {}, 'the access-checked ArtImage route'],
  ['/_nuxt/entry.abc123.js', {}, 'Nitro already marks build output immutable'],
  ['/_ipx/w_200/x.webp', {}, 'Nuxt internals'],
  ['/monstress-convention/rooms/x.webp', { status: 404 }, 'a missing file'],
  ['/monstress-convention/rooms/x.webp', { matchedRoute: true }, 'a route'],
  [
    '/monstress-convention/rooms/x.webp',
    { existingCacheControl: 'private, no-store' },
    'a response that chose its own policy',
  ],
  ['/monstress-convention/rooms/x.webp', { method: 'POST' }, 'a POST'],
] as const)
  assert.equal(decide(path, extra), null, why + ': ' + path)

// The real plugin, behind a Nitro-shaped h3 app.
type BeforeResponse = (event: H3Event) => void
const hooks: Record<string, BeforeResponse> = {}
;(globalThis as Record<string, unknown>).defineNitroPlugin = (
  plugin: unknown,
) => plugin
const plugin = (await import('../../server/plugins/03-static-media-cache'))
  .default as unknown as (app: {
  hooks: { hook: (name: string, fn: BeforeResponse) => void }
}) => void
plugin({ hooks: { hook: (name, fn) => (hooks[name] = fn) } })
assert.ok(hooks.beforeResponse, 'the plugin hooks beforeResponse')

const app = createApp({
  onBeforeResponse: (event) => hooks.beforeResponse!(event),
})
app.use(
  eventHandler((event) => {
    if (event.method !== 'GET' && event.method !== 'HEAD') return
    const pathname = event.path.split('?')[0]!
    const file = new URL('public' + pathname, root)
    if (pathname.endsWith('/') || !existsSync(file)) return
    setResponseHeader(event, 'Content-Type', 'image/webp')
    return readFileSync(file)
  }),
)
const router = createRouter()
router.get(
  '/api/monstrique/splash',
  eventHandler((event) => {
    setResponseHeader(event, 'Cache-Control', 'private, no-store')
    setResponseHeader(event, 'Vary', 'Authorization')
    return { success: true }
  }),
)
router.get(
  '/api/plain',
  eventHandler(() => ({ success: true })),
)
router.get(
  '/images/**',
  eventHandler(() => Buffer.from('RIFF')),
)
router.get(
  '/generated/**',
  eventHandler(() => Buffer.from('RIFF')),
)
router.get(
  '/**',
  eventHandler((event) => {
    if (event.path.endsWith('.webp')) setResponseStatus(event, 404)
    return '<html></html>'
  }),
)
app.use(router)
const server = createServer(toNodeListener(app))
await new Promise<void>((resolve) => server.listen(0, '127.0.0.1', resolve))
const base = `http://127.0.0.1:${(server.address() as AddressInfo).port}`
const header = async (path: string, method = 'GET') => {
  const response = await fetch(base + path, { method })
  await response.arrayBuffer()
  return {
    status: response.status,
    cache: response.headers.get('cache-control'),
  }
}
try {
  assert.deepEqual(
    await header('/monstress-convention/rooms/ice-alcove.webp'),
    {
      status: 200,
      cache: STATIC_MEDIA_CACHE_CONTROL,
    },
  )
  assert.deepEqual(
    await header('/monstress-convention/rooms/ice-alcove.webp', 'HEAD'),
    { status: 200, cache: STATIC_MEDIA_CACHE_CONTROL },
  )
  assert.deepEqual(await header('/monstress-convention/rooms/missing.webp'), {
    status: 404,
    cache: null,
  })
  assert.deepEqual(await header('/images/artimage-5-x.webp'), {
    status: 200,
    cache: null,
  })
  assert.deepEqual(await header('/api/monstrique/splash'), {
    status: 200,
    cache: 'private, no-store',
  })
  assert.deepEqual(
    await header('/generated/cover.webp'),
    { status: 200, cache: null },
    'an image a route served is the route’s business',
  )
  assert.deepEqual(await header('/api/plain'), { status: 200, cache: null })
  assert.deepEqual(await header('/play/monstrique'), {
    status: 200,
    cache: null,
  })
} finally {
  server.close()
}

// The public MONSTRIQUE routes keep their own no-store and Vary, and no route
// rule hands HTML or /api a cache header.
for (const route of [
  'server/api/monstrique/audience.get.ts',
  'server/api/monstrique/splash.get.ts',
  'server/api/monstrique/cutscene-panels.get.ts',
]) {
  const source = read(route)
  assert.match(source, /'Cache-Control', 'private, no-store'/, route)
  assert.match(source, /'Vary', 'Authorization'/, route)
}
assert.doesNotMatch(
  read('nuxt.config.ts'),
  /cache-control|swr:|isr:|cache: \{/i,
  'nuxt.config keeps caching to the plugin',
)
assert.match(
  read('server/plugins/03-static-media-cache.ts'),
  /matchedRoute: Boolean\(event\.context\.matchedRoute\)/,
)

console.log(
  'Static asset caching: public art a week with stale-while-revalidate, never immutable; HTML, /api, /images and no-store routes untouched passed',
)
