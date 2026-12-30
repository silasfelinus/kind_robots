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
const mocks = {
  '@/stores/userStore':
    "import { reactive } from 'vue'; export const user = reactive({user:{id:7}, isLoggedIn:true, isAdmin:true, isFamily:false}); export const useUserStore = () => user",
  '@/stores/utils':
    'export async function performFetch(url,options){return (await fetch(url,options)).json()}',
}
const entry = `
  import { createApp, h } from 'vue'
  import { createPinia } from 'pinia'
  import Notebook from './components/serendipity/serendipity-notebook.vue'
  import { useUserStore } from '@/stores/userStore'
  const app = createApp({ setup() {
    window.fixture = { user: useUserStore(), opened: [] }
    return () => h(Notebook, { onOpenThread: id => window.fixture.opened.push(id) })
  } })
  app.use(createPinia())
  app.component('NuxtLink', { render: () => h('span') })
  app.mount('#app')
`
let style = ''
const script = (
  await build({
    stdin: {
      contents: entry,
      resolveDir: root,
      sourcefile: 'notebook-source-fixture.js',
    },
    write: false,
    bundle: true,
    format: 'esm',
    platform: 'browser',
    nodePaths: (process.env.NODE_PATH ?? '')
      .split(path.delimiter)
      .filter(Boolean),
    tsconfigRaw: '{}',
    define: { 'import.meta.client': 'true', 'process.env.NODE_ENV': '"test"' },
    plugins: [
      {
        name: 'notebook-source-fixtures',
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
            const id = 'serendipity-notebook-source-fixture'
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
const base = {
  id: 1,
  createdAt: '2026-12-29T00:00:00Z',
  body: 'Imported original voice note',
  status: 'SETTLED',
  allowDelegate: false,
  planError: null,
  actions: [],
}
try {
  for (const width of [390, 820]) {
    const page = await browser.newPage({ viewport: { width, height: 900 } })
    await page.route(fixtureOrigin + '/', (route) =>
      route.fulfill({
        contentType: 'text/html',
        body: '<main id="app"></main>',
      }),
    )
    await page.route(fixtureOrigin + '/api/serendipity/notes', (route) =>
      route.fulfill({
        json: {
          success: true,
          data: {
            userId: 7,
            notes: [
              { ...base, sourceThreadId: 23 },
              { ...base, id: 2, body: 'Ordinary note' },
            ],
            more: false,
            agentDispatch: false,
            problem: null,
          },
        },
      }),
    )
    await page.goto(fixtureOrigin)
    await page.addScriptTag({ content: script, type: 'module' })
    const notes = page.getByTestId('serendipity-note')
    await notes.first().waitFor()
    const closed = notes.first().locator('details:not([open]) summary')
    if (await closed.count()) await closed.click()
    await notes
      .first()
      .getByRole('button', { name: 'Open original conversation' })
      .click()
    assert.deepEqual(await page.evaluate(() => window.fixture.opened), [23])
    assert.equal(
      await notes
        .nth(1)
        .getByRole('button', { name: 'Open original conversation' })
        .count(),
      0,
    )
    await page.evaluate(() => {
      window.fixture.user.isFamily = true
      window.fixture.user.isAdmin = false
    })
    await notes
      .first()
      .getByRole('button', { name: 'Open original conversation' })
      .waitFor({ state: 'detached' })
    await page.evaluate(() => {
      window.fixture.user.user = { id: 9 }
    })
    await notes.first().waitFor({ state: 'detached' })
    await page.close()
  }
  console.log(
    'Notebook source link: actual notes component, open-thread event, revocation and account isolation at phone/tablet.',
  )
} finally {
  await browser.close()
}
