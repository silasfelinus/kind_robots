import assert from 'node:assert/strict'
import { readFile, readFileSync, existsSync } from 'node:fs'
import { promisify } from 'node:util'
import path from 'node:path'
import { parse, compileScript, compileStyle } from '@vue/compiler-sfc'
import { build } from 'esbuild'
import { chromium } from 'playwright'

const read = promisify(readFile)
const root = process.cwd()
const fixtureOrigin = 'http://localhost:41183'
const mediaOrigin = 'https://connections-media.test'
const mocks = {
  '@/stores/userStore':
    "import { reactive } from 'vue'; export const user = reactive({user:{id:7}, token:'synthetic.first.jwt', isLoggedIn:true, isAdmin:true, isFamily:false}); export const useUserStore = () => user",
  '@/stores/utils':
    'export async function performFetch(url,options){return (await fetch(url,options)).json()}',
  '@/stores/serendipityMediaPlayerStore':
    'export const useSerendipityMediaPlayerStore = () => ({})',
  '@/utils/holodeck/meshThumbnail':
    'export const MESH_THUMBNAIL_AUTO_BYTES=0; export const renderMeshThumbnail=async()=>null',
}
const entry = `
  import { createApp, h } from 'vue'
  import { createPinia } from 'pinia'
  import Connections from './components/serendipity/serendipity-connections.vue'
  import { useSerendipityConnectionsStore } from '@/stores/serendipityConnectionsStore'
  import { useSerendipityMediaStore } from '@/stores/serendipityMediaStore'
  import { useUserStore } from '@/stores/userStore'
  globalThis.useRuntimeConfig = () => ({ public: { holodeckMediaOrigin: '${mediaOrigin}' } })
  const app = createApp({ setup() {
    window.fixture = { user: useUserStore(), media: useSerendipityMediaStore(), con: useSerendipityConnectionsStore() }
    return () => h(Connections)
  } })
  app.use(createPinia())
  app.component('Icon', {render: () => h('span')})
  app.mount('#app')
`
let style = ''
const script = (
  await build({
    stdin: {
      contents: entry,
      resolveDir: root,
      sourcefile: 'connections-fixture.js',
    },
    write: false,
    bundle: true,
    format: 'esm',
    platform: 'browser',
    tsconfigRaw: '{}',
    define: { 'import.meta.client': 'true', 'process.env.NODE_ENV': '"test"' },
    plugins: [
      {
        name: 'connections-fixtures',
        setup(b) {
          b.onResolve({ filter: /^@\// }, (args) =>
            mocks[args.path]
              ? { path: args.path, namespace: 'fixture' }
              : b.resolve('./' + args.path.slice(2), {
                  resolveDir: root,
                  kind: args.kind,
                }),
          )
          b.onLoad({ filter: /.*/, namespace: 'fixture' }, (args) => ({
            contents: mocks[args.path],
            resolveDir: root,
          }))
          b.onLoad({ filter: /\.vue$/ }, async ({ path: file }) => {
            const { descriptor, errors } = parse(await read(file, 'utf8'), {
              filename: file,
            })
            assert.equal(errors.length, 0)
            const id = 'serendipity-connections-fixture'
            // This fixture imports only one SFC and therefore does not need scoped selectors.
            style = descriptor.styles
              .map(
                (x) =>
                  compileStyle({
                    source: x.content,
                    id,
                    filename: file,
                    scoped: false,
                  }).code,
              )
              .join('\n')
            const component = compileScript(descriptor, {
              id,
              inlineTemplate: true,
              fs: {
                fileExists: existsSync,
                readFile: (name) => readFileSync(name, 'utf8'),
              },
            })
            return {
              contents: component.content,
              loader: 'ts',
              resolveDir: path.dirname(file),
            }
          })
        },
      },
    ],
  })
).outputFiles[0].text

const bins = process.env.CHROMIUM_PATH
  ? { executablePath: process.env.CHROMIUM_PATH }
  : {}
const browser = await chromium.launch({ ...bins, args: ['--no-sandbox'] })
function tool(name, label) {
  const date = new Date().toISOString()
  return {
    name,
    label,
    ask: 'Ask ' + label,
    use: 'Check ' + label,
    input: null,
    requiredRole: 'ADMIN',
    readOnly: true,
    configured: true,
    requirements: null,
    checking: false,
    state: 'ok',
    checkedAt: date,
    lastSuccessfulAt: date,
    stale: false,
    detail: null,
    explanation: '',
  }
}
const tools = [
  tool('plex_sessions', 'Plex'),
  tool('github_pull_requests', 'GitHub'),
  tool('art_queue', 'Art Queue'),
]
const library = {
  id: 'movies',
  label: 'Movies',
  kinds: ['video'],
  layout: 'files',
  category: 'movies',
  posters: false,
}
const cORS = {
  'access-control-allow-origin': fixtureOrigin,
  'access-control-allow-headers': 'authorization,accept',
}
try {
  for (const [width, columns] of [
    [390, 1],
    [768, 2],
    [1440, 4],
  ]) {
    const page = await browser.newPage({ viewport: { width, height: 844 } })
    await page.addInitScript(() =>
      Object.defineProperty(navigator, 'clipboard', {
        value: {
          writeText: async () => {
            throw Error('Unavailable')
          },
        },
      }),
    )
    const errs = []
    page.on('pageerror', (e) => errs.push(e.message))
    await page.route('**/*', (route) => route.abort())
    await page.route(fixtureOrigin + '/', (route) =>
      route.fulfill({
        contentType: 'text/html',
        body: `<!doctype html><meta name="viewport" content="width=device-width"><style>*{box-sizing:border-box} body{font-family:sans-serif;padding:8px;margin:0} .break-all{overflow-wrap:anywhere} li{min-width:0} ${style}</style><div id="app"></div><script type="module" src="/fixture.js"></script>`,
      }),
    )
    await page.route(fixtureOrigin + '/fixture.js', (route) =>
      route.fulfill({ contentType: 'text/javascript', body: script }),
    )
    await page.route(fixtureOrigin + '/api/serendipity/tools', (route) =>
      route.fulfill({ json: { success: true, data: { userId: 7, tools } } }),
    )
    let reads = 0,
      status = 200,
      hold
    await page.route(mediaOrigin + '/media/libraries', async (route) => {
      if (route.request().method() === 'OPTIONS')
        return route.fulfill({ status: 204, headers: cORS })
      reads++
      assert.equal(
        route.request().headers().authorization,
        'Bearer synthetic.first.jwt',
      )
      if (hold) await hold()
      await route
        .fulfill({
          status,
          headers: cORS,
          json: { actorId: 7, libraries: [library] },
        })
        .catch(() => {})
    })
    await page.goto(fixtureOrigin)
    const card = page
      .locator('li')
      .filter({
        has: page.getByRole('heading', { name: 'Media library', exact: true }),
      })
    await page.waitForFunction(() =>
      document.body.textContent.includes('4 of 4 working'),
    )
    assert.equal(reads, 1)
    assert.equal(
      await page
        .locator('ul[aria-label=Services]')
        .evaluate(
          (e) => getComputedStyle(e).gridTemplateColumns.split(' ').length,
        ),
      columns,
    )
    assert.ok(
      await page.evaluate(() => document.body.scrollWidth <= window.innerWidth),
    )
    await page.evaluate(() => {
      window.fixture.media.loaded = true
      window.fixture.media.libraryId = 'movies'
      window.fixture.media.query = 'a saved search'
    })
    status = 503
    await card.getByRole('button', { name: 'Check Media library' }).click()
    await card.getByText('Not answering', { exact: true }).waitFor()
    assert.match(await card.innerText(), /Last worked/)
    assert.equal(reads, 2)
    assert.deepEqual(
      await page.evaluate(() => [
        window.fixture.media.loaded,
        window.fixture.media.libraryId,
        window.fixture.media.query,
      ]),
      [true, 'movies', 'a saved search'],
    )
    status = 200
    await card.getByRole('button', { name: 'Check Media library' }).click()
    await page.waitForFunction(() =>
      document.body.textContent.includes('4 of 4 working'),
    )
    assert.equal(reads, 3)
    await page.getByRole('button', { name: 'Copy results' }).click()
    await page.getByRole('textbox', { name: 'Results to copy' }).waitFor()
    let started, unpause
    const entered = new Promise((yes) => {
      started = yes
    })
    hold = () =>
      new Promise((yes) => {
        unpause = yes
        started()
      })
    await card.getByRole('button', { name: 'Check Media library' }).click()
    await entered
    await page.getByRole('button', { name: 'Checking…' }).first().waitFor()
    await page.evaluate(() => {
      window.fixture.user.isAdmin = false
    })
    await page.waitForFunction(
      () =>
        document.querySelector('ul[aria-label=Services]').children.length === 0,
    )
    unpause()
    assert.equal(await card.count(), 0)
    assert.equal(
      await page.getByRole('textbox', { name: 'Results to copy' }).count(),
      0,
    )
    assert.deepEqual(errs, [])
    await page.close()
    console.log(
      'Connections health, 503 recovery, role loss and responsive grid passed at ' +
        width,
    )
  }
} finally {
  await browser.close()
}
