import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'
import path from 'node:path'

import { parse, compileScript } from '@vue/compiler-sfc'
import { build } from 'esbuild'
import { chromium } from 'playwright'

import {
  combineStudioModelCatalogs,
  exactEidoverseOverlap,
} from '../../server/utils/combinedStudioModelCatalog.ts'
import { readEidoverseStudioModels } from '../../server/utils/eidoverseStudioCatalog.ts'
import { createEidoverseGeometryPreviews } from '../../server/utils/eidoverseGeometryPreviews.ts'
import { readEidoverseToolkitModels } from '../../server/utils/eidoverseToolkitStudioCatalog.ts'

const root = process.cwd()
const upstream = JSON.parse(
  await readFile(
    path.join(root, 'server/utils/eidoverseToolkitManifest.json'),
    'utf8',
  ),
)
const production = JSON.parse(
  await readFile(
    path.join(root, 'server/utils/eidoverseCostumeSources.json'),
    'utf8',
  ),
)
const generated = JSON.parse(
  await readFile(
    path.join(root, 'server/utils/eidoverseGeometryPreviews.json'),
    'utf8',
  ),
)
const geometry = createEidoverseGeometryPreviews(generated.items)
const toolkit = readEidoverseToolkitModels(upstream, geometry)
const worlds = readEidoverseStudioModels(production)
const duplicates = exactEidoverseOverlap(
  production.entries.filter(({ kind }) => kind === 'glb'),
  upstream.models,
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
  "import MotionCatalog from './components/animator/animator-motion-catalog.vue';",
  "import MotionPose from './components/animator/animator-motion-pose.vue';",
  "import { user } from '@/stores/userStore';",
  'window.account = user; window.useRoute = () => ({ query: {stage:"catalog"} });',
  'const app = createApp(Page); app.use(createPinia()); app.component("AnimatorModelCatalog", Catalog); app.component("LazyAnimatorMotionCatalog", MotionCatalog); app.component("AnimatorMotionPose", MotionPose);',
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
  let polyUnavailable = false
  await page.route(
    'https://kindrobots.org/holodeck/catalog/eidoverse-toolkit/**',
    (route) => {
      const file = new URL(route.request().url()).pathname.split('/').at(-1)
      if (!/^[A-Za-z0-9_-]+\.webp$/.test(file)) return route.abort()
      return route.fulfill({
        path: path.join(
          root,
          'public/holodeck/catalog/eidoverse-toolkit',
          file,
        ),
        contentType: 'image/webp',
      })
    },
  )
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
    if (fail && uri.pathname === '/api/animator-studio/model-catalog')
      return route.fulfill({ status: 503, json: { success: false } })
    if (
      uri.pathname === '/api/animator-studio/model-catalog' &&
      uri.searchParams.get('source') === 'all'
    )
      return route.fulfill({
        json: {
          success: true,
          data: combineStudioModelCatalogs(
            {
              'poly-haven': polyUnavailable ? [] : models,
              eidoverse: worlds,
              'eidoverse-toolkit': toolkit,
            },
            duplicates,
            polyUnavailable ? ['poly-haven'] : [],
          ),
        },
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
  const sources = panel.getByRole('combobox', { name: 'Catalog source' })
  assert.equal(await sources.inputValue(), 'all')
  await panel.getByText('190 models', { exact: true }).waitFor()
  assert.ok((await panel.locator('img').count()) <= 24)
  await panel
    .getByRole('button', { name: 'Eidoverse Toolkit: 139 (80 additional)' })
    .waitFor()
  await panel.getByRole('searchbox', { name: 'Search 3D models' }).fill('basil')
  await panel
    .getByRole('link', { name: 'Open Basil on Eidoverse Toolkit (new tab)' })
    .waitFor()
  await panel.getByRole('searchbox', { name: 'Search 3D models' }).fill('')
  await sources.selectOption('poly-haven')
  polyUnavailable = true
  await sources.selectOption('all')
  await panel.getByText('139 models', { exact: true }).waitFor()
  await panel
    .getByText('Poly Haven unavailable. Showing the other sources.', {
      exact: true,
    })
    .waitFor()
  polyUnavailable = false
  await panel
    .getByRole('button', { name: 'Retry missing sources', exact: true })
    .click()
  await panel.getByText('190 models', { exact: true }).waitFor()
  await sources.selectOption('poly-haven')
  await panel.getByText('51 models', { exact: true }).waitFor()
  const { descriptor: catalogFile } = parse(
    await readFile(
      path.join(root, 'components/animator/animator-model-catalog.vue'),
      'utf8',
    ),
  )
  const styleText = await readFile(
    path.join(root, 'assets/css/tailwind.css'),
    'utf8',
  )
  const sourceCss = (theme) => {
    const rule = styleText.match(
      new RegExp("name: '" + theme + "';([\\s\\S]+?)(?=\\n})"),
    )?.[1]
    assert.ok(rule, theme)
    const tokens = rule.match(/--color-base-(?:100|content):\s*[^;]+;/g)
    assert.equal(tokens.length, 2, theme)
    return tokens.join('\n')
  }
  await page.addStyleTag({
    content: [
      'body { background: repeating-linear-gradient(45deg, #1e28df, #f81df0 11px, #ff9300 22px); }',
      ':root[data-theme="storybook"] {' + sourceCss('storybook') + '}',
      ':root[data-theme="storybook-dark"] {' +
        sourceCss('storybook-dark') +
        '}',
      ...catalogFile.styles.map((style) => style.content),
    ].join('\n'),
  })
  const workbench = page.getByTestId('studio-catalog-workbench')
  const assertReadable = async () => {
    const proof = await workbench.evaluate((node) => {
      const ctx = document.createElement('canvas').getContext('2d')
      const rgba = (color) => {
        ctx.clearRect(0, 0, 1, 1)
        ctx.fillStyle = color
        ctx.fillRect(0, 0, 1, 1)
        return [...ctx.getImageData(0, 0, 1, 1).data]
      }
      const relativeLuminance = (rgb) =>
        rgb
          .slice(0, 3)
          .map((c) => {
            const s = c / 255
            return s <= 0.04045 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4
          })
          .reduce((l, c, i) => l + c * [0.2126, 0.7152, 0.0722][i], 0)
      const bg = rgba(getComputedStyle(node).backgroundColor)
      const contrast = (element) => {
        const values = [
          relativeLuminance(bg),
          relativeLuminance(rgba(getComputedStyle(element).color)),
        ]
        return (Math.max(...values) + 0.05) / (Math.min(...values) + 0.05)
      }
      return {
        alpha: bg[3],
        ratios: [
          ...node.querySelectorAll(
            'h2, p, .studio-catalog-source-link, [role="status"]',
          ),
        ]
          .filter((e) => e.getClientRects().length)
          .map(contrast),
      }
    })
    assert.equal(proof.alpha, 255)
    assert.ok(proof.ratios.length >= 3)
    assert.ok(
      proof.ratios.every((ratio) => ratio >= 4.5),
      proof.ratios.join(', '),
    )
  }
  for (const theme of ['storybook', 'storybook-dark']) {
    await page.evaluate((value) => {
      document.documentElement.dataset.theme = value
    }, theme)
    for (const width of [390, 820, 1024, 1440]) {
      await page.setViewportSize({ width, height: 844 })
      await assertReadable()
      await workbench
        .getByRole('button', { name: 'Animations', exact: true })
        .click()
      await workbench
        .getByRole('region', { name: 'Animation starter library' })
        .waitFor()
      await assertReadable()
      await workbench
        .getByRole('button', { name: '3D models', exact: true })
        .click()
      await panel.getByText('51 models', { exact: true }).waitFor()
    }
  }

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
  await basil.getByText('Rendered geometry preview', { exact: true }).waitFor()
  await basil.scrollIntoViewIfNeeded()
  await page.waitForFunction(() =>
    [...document.images].some(
      (img) =>
        img.src.endsWith('/houseplants--basil.webp') &&
        img.complete &&
        img.naturalWidth === 256,
    ),
  )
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
    .getByText('Could not load the model catalogs. Try again.', {
      exact: true,
    })
    .waitFor()
  fail = false
  await panel.getByRole('button', { name: 'Retry', exact: true }).click()
  await panel.getByText('190 models', { exact: true }).waitFor()
  await page.getByRole('button', { name: '3D model', exact: true }).click()
  assert.equal(await panel.count(), 0)
  await tab.click()
  await panel.getByText('190 models', { exact: true }).waitFor()
  console.log(
    'Animator Studio Catalog direct load, tab navigation, pagination, search, categories, source link, retry and role loss passed.',
  )
} finally {
  await browser.close()
}
