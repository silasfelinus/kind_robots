import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'
import path from 'node:path'
import { parse, compileScript } from '@vue/compiler-sfc'
import { build } from 'esbuild'
import { chromium } from 'playwright'

const root = process.cwd()
const shadow = {
  '@/stores/userStore':
    "import { reactive } from 'vue'; export const user = reactive({user:{id:7},isAdmin:true,showMature:true,initialize:async()=>{}}); export const useUserStore=()=>user",
  '@/stores/utils':
    'export async function performFetch(url,options){return (await fetch(url,options)).json()}',
  '@/components/animator/animator-stage.vue': 'export default {}',
}
const entry = [
  "import { createApp, h } from 'vue'; import { createPinia } from 'pinia';",
  "import Page from './pages/admin/animator-studio.vue';",
  "import { user } from '@/stores/userStore';",
  'window.account = user; window.useRoute = () => ({ query: {source:"library"} });',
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
    const page = await browser.newPage({
      viewport: { width, height: 850 },
      hasTouch: width < 500,
    })
    const calls = []
    let foreignReceipt = false
    await page.route('http://localhost:41077/**', async (route) => {
      const request = route.request()
      const pathname = new URL(request.url()).pathname
      const json = (data) => route.fulfill({ json: { success: true, data } })
      if (pathname === '/')
        return route.fulfill({
          contentType: 'text/html',
          body: '<main id="app"></main>',
        })
      if (pathname === '/api/art/image/feed')
        return json({ items: [], nextCursor: null })
      if (pathname === '/api/art/queue/mesh-showcase') return json([])
      if (pathname === '/api/art/upload') {
        const body = request.postData()
        assert.match(body, /name="isPublic"\r\n\r\nfalse/)
        assert.match(body, /name="isMature"\r\n\r\nfalse/)
        assert.match(body, /filename="original.png"/)
        calls.push('private-upload')
        return json({
          id: 42,
          userId: foreignReceipt ? 8 : 7,
          isPublic: false,
          isMature: false,
        })
      }
      if (pathname === '/api/art/queue/mesh-enqueue') {
        const job = request.postDataJSON()
        assert.equal(job.payload.mesh3d.referenceArtImageId, 42)
        assert.equal(job.payload.media, 'mesh-3d')
        calls.push('mesh')
        return json({ jobId: 99 })
      }
      throw new Error('Unexpected request: ' + pathname)
    })
    await page.goto('http://localhost:41077')
    await page.addScriptTag({ content: bundle.outputFiles[0].text })
    const upload = page.getByLabel('Upload original character art')
    await upload.waitFor()
    await page.getByRole('button', { name: 'Generate views' }).click()
    await page.getByLabel('Reference type').selectOption('anatomy')
    assert.equal(
      await page.getByLabel('Reference pictures (optional)').count(),
      0,
    )
    await page
      .getByText('choose Existing art above.', { exact: false })
      .waitFor()
    await page
      .getByRole('button', { name: 'Existing art', exact: true })
      .click()
    const png = Buffer.from(
      'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+l9k0AAAAASUVORK5CYII=',
      'base64',
    )
    await upload.setInputFiles({
      name: 'original.png',
      mimeType: 'image/png',
      buffer: png,
    })
    assert.deepEqual(calls, [])
    foreignReceipt = true
    await page.getByRole('button', { name: 'Use this image' }).click()
    await page.getByText('Could not save a private reference.').waitFor()
    assert.deepEqual(calls, ['private-upload'])
    foreignReceipt = false
    await page.getByRole('button', { name: 'Use this image' }).click()
    await page.getByText('Selected reference: #42').waitFor()
    assert.deepEqual(calls, ['private-upload', 'private-upload'])
    await page.getByRole('button', { name: 'Make 3D', exact: true }).click()
    await page.getByText('3D model is in the queue.').waitFor()
    assert.deepEqual(calls, ['private-upload', 'private-upload', 'mesh'])
    await page.close()
    console.log(
      width +
        'px: separate anatomy mode, private upload, owner check, explicit mesh handoff',
    )
  }
} finally {
  await browser.close()
}
