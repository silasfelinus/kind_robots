import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'
import path from 'node:path'
import { parse, compileScript } from '@vue/compiler-sfc'
import { build } from 'esbuild'
import { chromium } from 'playwright'

const root = process.cwd()
const shadow = {
  '@/stores/userStore':
    "import { reactive } from 'vue'; export const user = reactive({user:{id:7},token:7,isLoggedIn:true,isAdmin:true,showMature:true,initialize:async()=>{}}); export const useUserStore=()=>user",
  '@/stores/utils': `import {user} from '@/stores/userStore'; export async function performFetch(url,options){const response=await fetch(url,{...options,headers:{Authorization:"Bearer "+user.token}});return {...await response.json(), status: response.status}}`,
  '@/components/animator/animator-stage.vue':
    "import { h } from 'vue'; export default { props: ['src','previewOnly'], emits:['loaded'], setup(p,{emit}) { return () => h('div', { 'data-testid': 'stage', 'data-src': p.src, 'data-private': String(p.previewOnly), onClick:()=>emit('loaded') }) } }",
}
const entry = [
  "import { createApp, h } from 'vue'; import { createPinia } from 'pinia';",
  "import Page from './pages/admin/animator-studio.vue'; import Shelf from './components/animator/animator-restricted-shelf.vue';",
  "import { user } from '@/stores/userStore';",
  'window.account = user; window.useRoute = () => ({ query: {stage:"catalog"} });',
  'const app = createApp(Page); app.use(createPinia()); app.component("AnimatorRestrictedShelf",Shelf); app.component("AnimatorStage",{props:["src","label"], render(){ return h("div",{"data-testid":"restricted-stage","data-src":this.src},this.label)} });',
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
  for (const width of [390, 768, 1440]) {
    const page = await browser.newPage({ viewport: { width, height: 850 } })
    page.on('pageerror', (error) => console.error(error.message))
    const requests = []
    const externalRequests = []
    page.on('request', (request) => {
      if (new URL(request.url()).hostname.endsWith('renderosity.com'))
        externalRequests.push(request.url())
    })
    await page.route('http://localhost:41079/**', async (route) => {
      const url = new URL(route.request().url())
      const bearer = route.request().headers().authorization
      if (url.pathname === '/admin/animator-studio')
        return route.fulfill({
          contentType: 'text/html',
          body: '<main id="app"></main>',
        })
      requests.push([url.pathname, bearer])
      const id = bearer === 'Bearer 7' ? 71 : bearer === 'Bearer 8' ? 81 : null
      if (url.pathname === '/api/art/queue/studio-restricted-models') {
        if (!id) return route.fulfill({ status: 403, json: { success: false } })
        return route.fulfill({
          json: {
            success: true,
            data: {
              items: [
                {
                  jobId: id,
                  title: 'Owned placeholder ' + id,
                  profile: 'trellis2',
                  rigRecorded: true,
                },
              ],
              nextCursor: null,
            },
          },
        })
      }
      if (url.pathname === '/api/art/queue/' + id + '/mesh')
        return route.fulfill({
          contentType: 'model/gltf-binary',
          body: 'synthetic',
        })
      return route.fulfill({ status: 404, json: { success: false } })
    })
    await page.goto('http://localhost:41079/admin/animator-studio')
    await page.addScriptTag({ content: bundle.outputFiles[0].text })
    const open = page.getByRole('button', {
      name: 'Open private mature models',
    })
    const marketplace = page.getByRole('link', {
      name: 'Open Renderosity (new tab)',
    })
    await open.waitFor()
    assert.equal(requests.length, 0)
    assert.equal(await marketplace.count(), 0)
    await open.click()
    await page
      .getByRole('button', { name: 'Preview Owned placeholder 71' })
      .click()
    await page.getByTestId('restricted-stage').waitFor()
    await marketplace.waitFor()
    assert.equal(
      await marketplace.getAttribute('href'),
      'https://www.renderosity.com/marketplace',
    )
    assert.equal(await marketplace.getAttribute('target'), '_blank')
    assert.equal(await marketplace.getAttribute('rel'), 'noopener noreferrer')
    assert.equal(
      await marketplace.getAttribute('referrerpolicy'),
      'no-referrer',
    )
    assert.equal(
      await page.getByRole('heading', { name: 'My mature models' }).count(),
      1,
    )
    assert.equal(
      await page.getByRole('region', { name: 'External marketplaces' }).count(),
      1,
    )
    assert.equal(
      await page
        .getByRole('button', { name: /add to scene|publish|buy/i })
        .count(),
      0,
    )
    await page.evaluate(() => {
      window.account.showMature = false
    })
    await page.getByTestId('restricted-stage').waitFor({ state: 'detached' })
    assert.equal(await open.count(), 0)
    assert.equal(await marketplace.count(), 0)
    assert.equal(await page.getByText('Owned placeholder 71').count(), 0)
    await page.evaluate(() => {
      window.account.showMature = true
    })
    await open.click()
    await marketplace.waitFor()
    await page.evaluate(() => {
      window.account.user = { id: 8 }
      window.account.token = 8
    })
    await marketplace.waitFor({ state: 'detached' })
    await open.click()
    await page
      .getByRole('button', { name: 'Preview Owned placeholder 81' })
      .waitFor()
    assert.equal(await page.getByText('Owned placeholder 71').count(), 0)
    await marketplace.waitFor()
    await page.evaluate(() => {
      window.account.isMaturityRestricted = true
    })
    await marketplace.waitFor({ state: 'detached' })
    assert.equal(await open.count(), 0)
    await page.evaluate(() => {
      window.account.isMaturityRestricted = false
    })
    await open.click()
    await marketplace.waitFor()
    await page.evaluate(() => {
      window.account.isLoggedIn = false
    })
    await marketplace.waitFor({ state: 'detached' })
    assert.equal(await open.count(), 0)
    await page.evaluate(() => {
      window.account.isLoggedIn = true
    })
    await open.click()
    await marketplace.waitFor()
    await page.evaluate(() => {
      window.account.isAdmin = false
    })
    await page
      .getByRole('button', { name: 'Preview Owned placeholder 81' })
      .waitFor({ state: 'detached' })
    assert.equal(await open.count(), 0)
    assert.equal(await marketplace.count(), 0)
    await page.evaluate(() => {
      window.account.isAdmin = true
      window.account.user = { id: 9 }
      window.account.token = 9
    })
    await open.click()
    await page.getByText('Private models are unavailable.').waitFor()
    assert.equal(await marketplace.count(), 0)
    assert.deepEqual(externalRequests, [])
    assert.deepEqual(requests, [
      ['/api/art/queue/studio-restricted-models', 'Bearer 7'],
      ['/api/art/queue/71/mesh', 'Bearer 7'],
      ['/api/art/queue/studio-restricted-models', 'Bearer 7'],
      ['/api/art/queue/studio-restricted-models', 'Bearer 8'],
      ['/api/art/queue/studio-restricted-models', 'Bearer 8'],
      ['/api/art/queue/studio-restricted-models', 'Bearer 8'],
      ['/api/art/queue/studio-restricted-models', 'Bearer 9'],
    ])
    await page.close()
    console.log(
      width +
        'px: explicit private opt-in, preview, Mature opt-out, second-admin isolation and non-admin denial',
    )
  }
} finally {
  await browser.close()
}
