import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'
import path from 'node:path'

import { parse, compileScript } from '@vue/compiler-sfc'
import { build } from 'esbuild'
import { chromium } from 'playwright'

const root = process.cwd()
const shadow = {
  '@/stores/userStore':
    "import { reactive } from 'vue'; export const user = reactive({user:{id:7},token:7,isAdmin:true,showMature:false,initialize:async()=>{}}); export const useUserStore=()=>user",
  '@/stores/utils':
    'export async function performFetch(url,options){return (await fetch(url,options)).json()}',
}
const entry = [
  "import { createApp, h } from 'vue'; import { createPinia } from 'pinia';",
  "import Page from './pages/admin/animator-studio.vue';",
  "import PosePractice from './components/animator/pose-practice.vue';",
  "import { user } from '@/stores/userStore';",
  'window.account = user; window.useRoute = () => ({ query: {stage:"animate"} });',
  'const app = createApp(Page); app.use(createPinia()); app.component("PosePractice", PosePractice);',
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
  executablePath: process.env.FIXTURE_BROWSER_EXECUTABLE || undefined,
  args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'],
})
try {
  const page = await browser.newPage({ viewport: { width: 1440, height: 850 } })
  const errors = []
  let registered = true
  const modelRequests = []
  page.on('pageerror', (error) => errors.push(error.message))
  await page.route('http://animator.test/**', async (route) => {
    const uri = new URL(route.request().url())
    if (uri.pathname === '/admin/animator-studio')
      return route.fulfill({
        contentType: 'text/html',
        body: '<style>[data-testid=animator-stage]{width:560px;height:500px;display:block}</style><main id="app"></main>',
      })
    if (uri.pathname === '/api/art/meshes/studio-imports')
      return route.fulfill({
        json: {
          success: true,
          data: {
            items: registered
              ? [
                  {
                    id: 11,
                    title: 'Registered skinned fixture',
                    bytes: 3330320,
                    triangles: 100,
                  },
                  {
                    id: 12,
                    title: 'Registered static fixture',
                    bytes: 251596,
                    triangles: 100,
                  },
                ]
              : [],
            nextCursor: null,
          },
        },
      })
    const item = uri.pathname.match(
      /^\/api\/art\/meshes\/studio-imports\/(11|12)\/model$/,
    )?.[1]
    if (item) {
      modelRequests.push(item)
      assert.equal(route.request().headers().authorization, 'Bearer 7')
      return route.fulfill({
        path: path.join(
          root,
          'public/holodeck/sets/sister-studio',
          item === '11' ? 'serendipity.glb' : 'hair-curls.glb',
        ),
        contentType: 'model/gltf-binary',
        headers: { 'Cache-Control': 'private, no-store' },
      })
    }
    if (uri.pathname.startsWith('/holodeck/sets/sister-studio/'))
      return route.fulfill({
        path: path.join(root, 'public', uri.pathname),
        contentType: uri.pathname.endsWith('.webp')
          ? 'image/webp'
          : 'model/gltf-binary',
      })
    return route.fulfill({ status: 404, body: 'not requested' })
  })
  await page.goto('http://animator.test/admin/animator-studio')
  await page.addScriptTag({ content: bundle.outputFiles[0].text })
  await page
    .locator('[data-testid="animator-stage"][data-ready="true"] canvas')
    .waitFor()
  await page.getByRole('button', { name: 'Wave', exact: true }).click()
  assert.equal(
    await page
      .getByRole('button', { name: 'Wave', exact: true })
      .getAttribute('aria-pressed'),
    'true',
  )
  const open = page.getByRole('button', {
    name: 'Choose animation model',
    exact: true,
  })
  await open.click()
  const picker = page.getByRole('region', { name: 'Animation model picker' })
  await picker.getByText('Ready to animate', { exact: true }).waitFor()
  await picker
    .getByRole('button', { name: 'Registered skinned fixture', exact: true })
    .click()
  await picker.getByText('Needs mapping', { exact: true }).waitFor()
  await picker
    .getByText('10 skinned primitives · 24 bound joints · 3 embedded clips', {
      exact: true,
    })
    .waitFor()
  assert.equal(
    await page
      .getByRole('button', { name: 'Pose practice', exact: true })
      .count(),
    0,
  )
  assert.equal(
    await page
      .getByRole('button', { name: 'Download GLB with clips', exact: true })
      .count(),
    0,
  )
  assert.equal(
    await page.getByRole('button', { name: 'Wave', exact: true }).count(),
    0,
  )
  await picker
    .getByRole('button', { name: 'Registered static fixture', exact: true })
    .click()
  await picker.getByText('Preview only', { exact: true }).waitFor()
  await picker
    .getByText('0 skinned primitives · 0 bound joints · 0 embedded clips', {
      exact: true,
    })
    .waitFor()
  assert.deepEqual(modelRequests, ['11', '12'])
  registered = false
  await page.evaluate(() => {
    window.account.user = { id: 8 }
  })
  await open.click()
  await picker
    .getByText('No registered Unreal imports on this page.', { exact: true })
    .waitFor()
  assert.equal(
    await picker
      .getByText('Registered skinned fixture', { exact: true })
      .count(),
    0,
  )
  await page.getByRole('button', { name: 'Wave', exact: true }).waitFor()
  assert.deepEqual(errors, [])
  console.log(
    'Actual Animator Studio route + Three: same picker, authorized real skinned/static GLB evidence, no imported authoring/export, and account revocation.',
  )
} finally {
  await browser.close()
}
