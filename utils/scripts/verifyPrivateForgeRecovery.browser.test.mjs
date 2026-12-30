import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'
import { existsSync, readFileSync } from 'node:fs'
import { createServer } from 'node:http'
import { createRequire } from 'node:module'
import path from 'node:path'
import { build } from 'esbuild'
import { parse, compileScript } from '@vue/compiler-sfc'
import { createApp, createRouter, toNodeListener } from 'h3'
import { chromium } from 'playwright'

const root = process.cwd()
const bundle = async (entry, fixtures, browser = false) => {
  const [file] = (
    await build({
      stdin: {
        contents: entry,
        resolveDir: root,
        sourcefile: 'review-fixture.js',
      },
      bundle: true,
      write: false,
      format: browser ? 'esm' : 'cjs',
      platform: browser ? 'browser' : 'node',
      packages: browser ? 'bundle' : 'external',
      tsconfigRaw: '{}',
      define: { 'import.meta.client': 'true' },
      plugins: [
        {
          name: 'private-mesh-review-fixture',
          setup(builder) {
            builder.onResolve({ filter: /.*/ }, (args) => {
              if (fixtures[args.path])
                return { path: args.path, namespace: 'review-fixture' }
              if (/^[~@]\//.test(args.path)) {
                const relative = './' + args.path.slice(2)
                return builder.resolve(relative, {
                  kind: args.kind,
                  resolveDir: root,
                })
              }
              return undefined
            })
            builder.onLoad(
              { filter: /.*/, namespace: 'review-fixture' },
              (args) => ({
                contents: fixtures[args.path],
                resolveDir: root,
              }),
            )
            builder.onLoad({ filter: /\.vue$/ }, async (args) => {
              const { descriptor, errors } = parse(
                await readFile(args.path, 'utf8'),
                {
                  filename: args.path,
                },
              )
              assert.deepEqual(errors, [])
              return {
                contents: compileScript(descriptor, {
                  id: path.basename(args.path),
                  inlineTemplate: true,
                  fs: {
                    fileExists: existsSync,
                    readFile: (name) => readFileSync(name, 'utf8'),
                  },
                }).content,
                loader: 'ts',
                resolveDir: path.dirname(args.path),
              }
            })
          },
        },
      ],
    })
  ).outputFiles
  return file.text
}

const auth = [
  "import { createError, getHeader } from 'h3'",
  'export function verify(event) {',
  "  const token = getHeader(event, 'authorization')",
  "  if (!token) throw createError({ statusCode: 401, message: 'Sign in' })",
  "  if (token === 'Bearer member') throw createError({ statusCode: 403, message: 'Not admin' })",
  "  return { user: { id: token === 'Bearer other' ? 8 : 7, showMature: token === 'Bearer mature' } }",
  '}',
].join('\n')
const ledger = [
  "const sha = 'b'.repeat(64)",
  "const make = (id, owner, mature) => ({id, userId: owner, projectSlug: 'holodeck', status: 'DONE', attempts: 1, artImageId: null, attemptFingerprint: 'mesh3d:fixture', updatedAt: new Date(0), payload: { media: 'mesh-3d', mesh3d: { schemaVersion: 1, profile: 'trellis2', referenceArtImageId: 101, seed: 3 }, meshRequestKey: 'chat-mesh:fixture', save: { isMature: mature }, meshDelivery: { deliveryReceiptSha256: sha, receipt: { jobId: id, attempt: 1, referenceArtImageId: 101, artifact: { sha256: sha, bytes: 12 } } } } })",
  'const old = make(11, 7, false), mature = make(12, 7, true)',
  'const deleted = make(13, 7, false), unfinished = make(14, 7, false)',
  'deleted.payload.meshDeleted = true; unfinished.status = "RUNNING"',
  'const recent = Array.from({ length: 48 }, (_, i) => make(90 - i, 8, false))',
  'export default { artJob: { findMany: async () => recent, findUnique: async ({ where }) => [...recent, old, mature, deleted, unfinished].find(row => Object.entries(where).every(([key, value]) => row[key] === value)) } }',
].join('\n')
const serverFixture = await bundle(
  [
    "export { default as list } from '~/server/api/art/queue/mesh-showcase.get.ts'",
    "export { default as model } from '~/server/api/art/queue/[id]/mesh.get.ts'",
    "export { default as runtime } from '~/server/api/art/queue/[id]/mesh-runtime.get.ts'",
  ].join('\n'),
  {
    '~/server/utils/prisma': ledger,
    '~/server/utils/authGuard':
      "export { verify as requireAdminApiUser } from 'mock-auth'",
    './chatMeshAvailability':
      "export { verify as requireChatMeshAdmin } from 'mock-auth'",
    'mock-auth': auth,
    './contentAccess':
      'export const effectiveShowMature = (user) => user.showMature === true',
    '~/server/utils/artJobPayload':
      'export const parseArtJobPayload = (value) => value',
    '~/server/utils/meshDeliveryReceipt':
      "export const meshDigest = (v) => typeof v === 'string' && /^[a-f0-9]{64}$/.test(v); export const readVerifiedMeshDelivery = async () => ({ receipt: { artifact: { sha256: 'b'.repeat(64) } }, bytes: Buffer.alloc(12) })",
    '~/server/utils/meshRuntime':
      "export const meshRuntimeEntry = () => null; export const readMeshRuntimeCandidate = async () => { throw new Error('No headset copy') }",
    '~/server/utils/error':
      'export const errorHandler = (error) => ({ success: false, message: error.message, statusCode: error.statusCode || 500 })',
  },
)
const backend = { exports: {} }
new Function('require', 'module', 'exports', serverFixture)(
  createRequire(import.meta.url),
  backend,
  backend.exports,
)
const handlers = backend.exports

const clientFixture = await bundle(
  [
    "import { createApp, h, onMounted } from 'vue'",
    "import { createPinia } from 'pinia'",
    "import Panel from '@/components/animator/figure-forge-panel.vue'",
    "import Review from '@/pages/admin/holodeck.vue'",
    'globalThis.useRoute = () => ({ query: Object.fromEntries(new URLSearchParams(location.search)) })',
    "const app = createApp(location.pathname === '/admin/holodeck' ? Review : { render: () => h(Panel, { phase: 'model' }) })",
    'app.use(createPinia())',
    "app.component('NuxtLink', { props: ['to'], setup(props, { slots }) { return () => h('a', { href: typeof props.to === 'string' ? props.to : props.to.path + '?' + new URLSearchParams(props.to.query) }, slots.default?.()) } })",
    "app.component('HolodeckMeshStage', { props: ['src', 'label'], emits: ['rendered'], setup(props, { emit }) { onMounted(() => emit('rendered', true)); return () => h('div', {'data-testid': 'model-preview'}, props.label) } })",
    "for (const key of ['header-page-bar', 'icon']) app.component(key, { setup(_, { slots }) { return () => h('div', slots.default?.()) } })",
    "app.mount('#app')",
  ].join('\n'),
  {
    '@/stores/userStore':
      "import { reactive } from 'vue'; const user = reactive({user: {id: 7, token: 'owner'}, userId: 7, isAdmin: true, showMature: false, async initialize() {}}); export const useUserStore = () => user",
    '@/stores/utils':
      'export const performFetch = async (url, options) => (await fetch(url, options)).json()',
    '@/stores/figureForgeStore':
      "export const useFigureForgeStore = () => ({ spec: { variant: 'clothed', markMature: false }, setReferenceFiles() {}, imageId: 101, meshJobId: 11, meshUrl: 'data:model/gltf-binary;base64,QUJD', busy: false, profile: 'trellis2' })",
    '@/utils/artImageSrc':
      "export const renderableArtPath = () => ''; export const resolveArtImageSrc = () => ''",
  },
  true,
)

const app = createApp()
const router = createRouter()
const calls = []
router.get('/api/art/queue/mesh-showcase', (event) => {
  calls.push(event.node.req.url)
  return handlers.list(event)
})
router.get('/api/art/queue/:id/mesh-runtime', (event) => {
  calls.push(event.node.req.url)
  return handlers.runtime(event)
})
router.get('/api/art/queue/:id/mesh', (event) => {
  calls.push(event.node.req.url)
  return handlers.model(event)
})
for (const url of [
  '/api/dreams',
  '/api/projects/holodeck',
  '/api/art/image/:id',
])
  router.get(url, () => ({ success: false, data: null }))
router.get('/fixture.js', (event) => {
  event.node.res.setHeader('Content-Type', 'text/javascript')
  return clientFixture
})
for (const path of ['/admin/holodeck', '/admin/animator-studio'])
  router.get(path, (event) => {
    event.node.res.setHeader('Content-Type', 'text/html')
    return '<div id="app"></div><script type="module" src="/fixture.js"></script>'
  })
app.use(router)
const server = createServer(toNodeListener(app))
await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve))
const base = 'http://127.0.0.1:' + server.address().port
const show = '/api/art/queue/mesh-showcase'
process.env.KR_MESH_PRIVATE_DELIVERY_ROOT = 'synthetic-only'
const get = (url, token = 'owner') =>
  fetch(base + url, {
    headers: token ? { Authorization: 'Bearer ' + token } : {},
  })

try {
  const recent = await (await get(show)).json()
  assert.equal(recent.data.length, 48)
  assert.ok(!recent.data.some((row) => row.jobId === 11))
  const older = await get(show + '?jobId=11')
  assert.equal(older.status, 200)
  assert.equal(older.headers.get('cache-control'), 'private, no-store')
  assert.deepEqual(
    (await older.json()).data.map((row) => row.jobId),
    [11],
  )
  for (const id of [12, 13, 14, 99])
    assert.equal((await get(show + '?jobId=' + id)).status, 404)
  assert.equal((await get(show + '?jobId=11', 'other')).status, 404)
  assert.equal((await get(show + '?jobId=11', 'member')).status, 403)
  assert.equal((await get(show + '?jobId=11', '')).status, 401)
  assert.equal((await get(show + '?jobId=12', 'mature')).status, 200)
  assert.equal((await get(show + '?jobId=11&jobId=12')).status, 400)
  const privateFile = '/api/art/queue/11/mesh?review=owned'
  const own = await get(privateFile)
  assert.equal(own.status, 200)
  assert.equal(own.headers.get('cache-control'), 'private, no-store')
  assert.equal((await get(privateFile, 'other')).status, 404)
  assert.equal(
    (await get('/api/art/queue/12/mesh-runtime?receipt=1&review=owned')).status,
    404,
  )

  const browser = await chromium.launch({
    executablePath: process.env.CHROMIUM_PATH || undefined,
    args: ['--no-sandbox'],
  })
  try {
    for (const width of [390, 768, 1440]) {
      const page = await browser.newPage({ viewport: { width, height: 900 } })
      try {
        calls.length = 0
        await page.goto(base + '/admin/animator-studio')
        const review = page.getByRole('link', { name: 'Review this model' })
        assert.equal(
          await review.getAttribute('href'),
          '/admin/holodeck?mesh=11',
        )
        await review.click()
        await page.getByTestId('model-preview').waitFor()
        assert.match(
          await page.getByTestId('holodeck-mesh-receipt').innerText(),
          /job 11/,
        )
        assert.deepEqual(
          calls.filter((url) => /\/mesh\?review=owned$/.test(url)),
          [privateFile],
        )
        calls.length = 0
        await page.goto(base + '/admin/holodeck?mesh=99')
        await page
          .getByText('This model is unavailable', { exact: false })
          .waitFor()
        assert.equal(await page.getByTestId('model-preview').count(), 0)
        assert.deepEqual(calls, [show + '?jobId=99'])
        await page.getByRole('link', { name: 'All models' }).click()
        await page.getByTestId('model-preview').waitFor()
        assert.match(
          await page.getByTestId('holodeck-mesh-receipt').innerText(),
          /job 90/,
        )
      } finally {
        await page.close()
      }
    }
  } finally {
    await browser.close()
  }
  console.log(
    'Private mesh review passed auth, exact receipt and 390/768/1440 browser checks.',
  )
} finally {
  server.close()
}
