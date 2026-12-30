import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'
import path from 'node:path'
import { parse, compileScript } from '@vue/compiler-sfc'
import { build } from 'esbuild'
import { chromium } from 'playwright'

const root = process.cwd()
const shadow = {
  '@/stores/userStore':
    "import { reactive } from 'vue'; export const user = reactive({user:{id:7},token:7,isAdmin:true,showMature:true,initialize:async()=>{}}); export const useUserStore=()=>user",
  '@/stores/utils':
    'export async function performFetch(url,options){return (await fetch(url,options)).json()}',
  '@/components/animator/animator-stage.vue':
    "import { h } from 'vue'; export default { props: ['src','previewOnly'], setup(p) { return () => h('div', { 'data-testid': 'stage', 'data-src': p.src, 'data-private': String(p.previewOnly) }) } }",
}
const entry = [
  "import { createApp, h } from 'vue'; import { createPinia } from 'pinia';",
  "import Page from './pages/admin/animator-studio.vue';",
  "import { user } from '@/stores/userStore';",
  'window.account = user; window.useRoute = () => ({ query: {stage:"owned"} });',
  'const app = createApp(Page); app.use(createPinia());',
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
      name: 'animator-original-art-test',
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
  channel: process.env.FIXTURE_BROWSER || undefined,
})
try {
  for (const width of [390, 1440]) {
    const page = await browser.newPage({ viewport: { width, height: 850 } })
    const hits = []
    await page.route('http://localhost:41077/**', async (route) => {
      const u = new URL(route.request().url())
      const send = (data) => route.fulfill({ json: { success: true, data } })
      if (u.pathname === '/')
        return route.fulfill({
          contentType: 'text/html',
          body: '<main id="app"></main>',
        })
      if (u.pathname === '/api/art/image/feed')
        return send({ items: [], nextCursor: null })
      if (u.pathname === '/api/art/queue/studio-models') {
        const other = await page.evaluate(() => window.account.user.id === 8)
        if (other) return send({ items: [], nextCursor: null })
        if (u.searchParams.get('before') === '42')
          return send({
            items: [
              {
                jobId: 41,
                title: 'Older private model',
                profile: 'mv-turbo',
                isMature: false,
                isPublic: false,
              },
            ],
            nextCursor: null,
          })
        return send({
          items: [
            {
              jobId: 42,
              title: 'My private model',
              profile: 'mv-turbo',
              isMature: false,
              isPublic: false,
            },
          ],
          nextCursor: 42,
        })
      }
      if (u.pathname === '/api/art/meshes/studio-imports') {
        return send({
          items: [
            { id: 81, title: 'Private imported prop', bytes: 40, triangles: 1 },
          ],
          nextCursor: null,
        })
      }
      if (u.pathname === '/api/art/queue/42/mesh') {
        assert.equal(u.searchParams.get('review'), 'owned')
        hits.push(u.searchParams.has('variant') ? 'optimized' : 'original')
        return route.fulfill({
          contentType: 'model/gltf-binary',
          body: 'simulated GLB',
        })
      }
      if (u.pathname === '/api/art/meshes/studio-imports/81/model') {
        hits.push('unreal')
        return route.fulfill({
          contentType: 'model/gltf-binary',
          body: 'simulated GLB',
        })
      }
      throw new Error('Unexpected request: ' + u.pathname)
    })
    await page.goto('http://localhost:41077')
    await page.addScriptTag({ content: bundle.outputFiles[0].text })
    const shelf = page.getByRole('button', { name: 'My models', exact: true })
    await shelf.click()
    await page.getByRole('button', { name: 'Load more models' }).click()
    await page
      .getByText('Older private model', { exact: true })
      .waitFor({ state: 'attached' })
    const stage = page.getByTestId('stage')
    await page
      .getByRole('button', { name: 'Preview original: My private model' })
      .click()
    await stage
      .locator(
        'xpath=self::*[starts-with(@data-src,"blob:") and @data-private="true"]',
      )
      .waitFor({ state: 'attached' })
    await page
      .getByRole('button', { name: 'Preview optimized: My private model' })
      .click()
    await page.waitForFunction(
      () => !document.body.textContent.includes('Loading private preview'),
    )
    assert.deepEqual(hits, ['original', 'optimized'])
    await page
      .getByRole('button', { name: 'Unreal imports', exact: true })
      .click()
    await page
      .getByRole('button', {
        name: 'Preview Unreal import: Private imported prop',
      })
      .click()
    await stage
      .locator(
        'xpath=self::*[starts-with(@data-src,"blob:") and @data-private="true"]',
      )
      .waitFor({ state: 'attached' })
    assert.deepEqual(hits, ['original', 'optimized', 'unreal'])
    await page.getByRole('button', { name: 'Generated', exact: true }).click()
    await page
      .getByRole('button', { name: 'Preview original: My private model' })
      .click()
    await stage
      .locator(
        'xpath=self::*[starts-with(@data-src,"blob:") and @data-private="true"]',
      )
      .waitFor({ state: 'attached' })
    await page.evaluate(() => {
      window.account.user = { id: 8 }
    })
    await page
      .getByText('No delivered models on this page.')
      .waitFor({ state: 'attached' })
    assert.doesNotMatch(await stage.getAttribute('data-src'), /^blob:/)
    assert.equal(
      await page.getByText('My private model', { exact: true }).count(),
      0,
    )
    await page.close()
    console.log(
      width +
        'px: own model paging, original/optimized/Unreal preview, account revocation, no rig',
    )
  }
} finally {
  await browser.close()
}
