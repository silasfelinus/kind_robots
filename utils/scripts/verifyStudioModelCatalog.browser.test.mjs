import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'
import path from 'node:path'

import { parse, compileScript } from '@vue/compiler-sfc'
import { build } from 'esbuild'
import { chromium } from 'playwright'

import { readEidoverseToolkitModels } from '../../server/utils/eidoverseToolkitStudioCatalog.ts'

const root = process.cwd()
const toolkit = readEidoverseToolkitModels(
  JSON.parse(
    await readFile(
      path.join(root, 'server/utils/eidoverseToolkitManifest.json'),
      'utf8',
    ),
  ),
)
const shadow = {
  '@/stores/userStore':
    "import { reactive } from 'vue'; export const user = reactive({user:{id:7},token:7,isAdmin:true,showMature:false,initialize:async()=>{}}); export const useUserStore=()=>user",
  '@/stores/utils':
    'export async function performFetch(url,options){return (await fetch(url,options)).json()}',
}
const entry = [
  "import { createApp, h } from 'vue'; import { createPinia } from 'pinia';",
  "import Page from './pages/admin/animator-studio.vue';",
  "import Catalog from './components/animator/animator-model-catalog.vue';",
  "import { user } from '@/stores/userStore';",
  'window.account = user; window.useRoute = () => ({ query: {stage:"catalog"} });',
  'const app = createApp(Page); app.use(createPinia()); app.component("AnimatorModelCatalog", Catalog);',
  "for (const name of ['HeaderPageBar','NuxtLink']) app.component(name,{setup(_,ctx){return ()=>h('div',ctx.slots.default?.())}});",
  "app.mount('#app');",
].join('\n')
const bundle = await build({
  stdin: { contents: entry, resolveDir: root },
  write: false,
  bundle: true,
  format: 'iife',
  platform: 'browser',
  tsconfigRaw: '{}',
  define: { 'import.meta.client': 'true', 'process.env.NODE_ENV': '"test"' },
  plugins: [
    {
      name: 'studio-model-catalog-test',
      setup(b) {
        b.onResolve({ filter: /^[@~]\// }, (args) =>
          shadow[args.path]
            ? { path: args.path, namespace: 'fixture' }
            : b.resolve('./' + args.path.slice(2), {
                resolveDir: root,
                kind: args.kind,
              }),
        )
        b.onLoad({ filter: /.*/, namespace: 'fixture' }, (args) => ({
          contents: shadow[args.path],
          resolveDir: root,
        }))
        b.onLoad({ filter: /\.vue$/ }, async (args) => {
          const { descriptor, errors } = parse(
            await readFile(args.path, 'utf8'),
            { filename: args.path },
          )
          assert.deepEqual(errors, [])
          const script = compileScript(descriptor, {
            id: args.path,
            inlineTemplate: true,
          })
          return {
            contents: script.content,
            loader: 'ts',
            resolveDir: path.dirname(args.path),
          }
        })
      },
    },
  ],
})

const browser = await chromium.launch({
  executablePath: process.env.FIXTURE_BROWSER_EXECUTABLE || undefined,
})
try {
  const page = await browser.newPage()
  const models = Array.from({ length: 51 }, (_, index) => ({
    id: 'sample_' + index,
    title: 'Model ' + String(index).padStart(2, '0'),
    categories: [index === 50 ? 'plants' : 'furniture'],
    tags: index === 50 ? ['fern'] : [],
    thumbnail: `https://cdn.polyhaven.com/asset_img/thumbs/sample_${index}.png`,
    sourceUrl: `https://polyhaven.com/a/sample_${index}`,
  }))
  const eidoverseFixtures = [
    {
      ...models[0],
      title: 'Eidoverse sculpture',
      categories: [],
      thumbnail: null,
      sourceUrl:
        'https://github.com/anima-research/eidoverse-video/blob/test/sculpture.glb',
    },
  ]
  let fail = false
  await page.route('https://cdn.polyhaven.com/**', (route) =>
    route.fulfill({ status: 404 }),
  )
  await page.route('http://animator.test/**', (route) => {
    const uri = new URL(route.request().url())
    if (uri.pathname === '/admin/animator-studio')
      return route.fulfill({
        contentType: 'text/html',
        body: '<main id="app"></main>',
      })
    if (uri.pathname === '/api/animator-studio/model-catalog')
      return route.fulfill(
        fail
          ? { status: 503, json: { success: false } }
          : {
              json: {
                success: true,
                data: {
                  models:
                    uri.searchParams.get('source') === 'eidoverse'
                      ? eidoverseFixtures
                      : uri.searchParams.get('source') === 'eidoverse-toolkit'
                        ? toolkit
                        : models,
                },
              },
            },
      )
    return route.fulfill({ status: 404 })
  })
  await page.setViewportSize({ width: 390, height: 844 })
  await page.goto('http://animator.test/admin/animator-studio?stage=catalog')
  await page.addScriptTag({ content: bundle.outputFiles[0].text })
  const tab = page.getByRole('button', { name: 'Catalog', exact: true })
  const panel = page.getByRole('region', { name: 'Studio catalog' })
  await panel.getByText('51 models', { exact: true }).waitFor()
  assert.equal(await tab.getAttribute('aria-pressed'), 'true')
  for (const width of [390, 768, 1440]) {
    await page.setViewportSize({ width, height: 844 })
    await panel.getByRole('button', { name: 'Next', exact: true }).click()
    await panel.getByRole('button', { name: 'Next', exact: true }).click()
    const lastCard = panel.getByRole('link', { name: /open model 50/i })
    await lastCard.waitFor()
    assert.equal(
      await lastCard.getAttribute('href'),
      'https://polyhaven.com/a/sample_50',
    )
    assert.equal(await lastCard.getAttribute('target'), '_blank')
    const query = panel.getByRole('searchbox', { name: 'Search 3D models' })
    await query.focus()
    await query.pressSequentially('fern')
    await panel.getByText('1 model', { exact: true }).waitFor()
    assert.equal(
      await panel.getByRole('button', { name: 'Previous' }).count(),
      0,
    )
    await query.fill('')
    await panel
      .getByRole('combobox', { name: 'Model category' })
      .selectOption('plants')
    await panel.getByText('1 model', { exact: true }).waitFor()
    await lastCard.waitFor()
    await panel
      .getByRole('combobox', { name: 'Model category' })
      .selectOption('')
  }
  const sourceSelect = panel.getByRole('combobox', { name: 'Catalog source' })
  await sourceSelect.selectOption('eidoverse')
  await panel
    .getByRole('link', {
      name: 'Open Eidoverse sculpture on Eidoverse Worlds (new tab)',
    })
    .waitFor()
  await panel.getByText('No preview available', { exact: true }).waitFor()
  await panel.getByText('1 model', { exact: true }).waitFor()
  assert.equal(
    await panel.getByRole('combobox', { name: 'Model category' }).count(),
    0,
  )
  await sourceSelect.selectOption('eidoverse-toolkit')
  await panel.getByText('139 models', { exact: true }).waitFor()
  await panel
    .getByRole('combobox', { name: 'Model category' })
    .selectOption('houseplants')
  await panel.getByText('5 models', { exact: true }).waitFor()
  const basil = panel.getByRole('link', {
    name: 'Open Basil on Eidoverse Toolkit (new tab)',
  })
  assert.match(
    await basil.getAttribute('href'),
    /SkyeShark\/eidoverse-video\/blob\/[0-9a-f]{40}\/eidoverse\/assets\/models\/houseplants\/basil\.glb$/,
  )
  await basil.getByText('No preview available', { exact: true }).waitFor()
  await sourceSelect.selectOption('poly-haven')
  await panel.getByText('51 models', { exact: true }).waitFor()
  await page.evaluate(() => {
    window.account.isAdmin = false
  })
  await page
    .getByText('Administrator access required.', { exact: true })
    .waitFor()
  assert.equal(await panel.count(), 0)
  fail = true
  await page.evaluate(() => {
    window.account.isAdmin = true
  })
  await panel
    .getByText('Could not load the Poly Haven catalog. Try again.', {
      exact: true,
    })
    .waitFor()
  fail = false
  await panel.getByRole('button', { name: 'Retry', exact: true }).click()
  await panel.getByText('51 models', { exact: true }).waitFor()
  await page.getByRole('button', { name: '3D model', exact: true }).click()
  assert.equal(await panel.count(), 0)
  await tab.click()
  await panel.getByText('51 models', { exact: true }).waitFor()
  console.log(
    'Animator Studio Catalog direct load, tab navigation, pagination, search, categories, source link, retry and role loss passed.',
  )
} finally {
  await browser.close()
}
