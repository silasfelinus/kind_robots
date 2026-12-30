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
  '@/components/animator/animator-stage.vue': 'export default {}',
}
const entry = [
  "import { createApp, h } from 'vue'; import { createPinia } from 'pinia';",
  "import Page from './pages/admin/animator-studio.vue';",
  "import { user } from '@/stores/userStore';",
  'window.account = user; window.useRoute = () => ({ query: {} });',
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
    const renders = []
    const expressions = []
    let failExpression = true
    let png = Buffer.from(
      'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+l9k0AAAAASUVORK5CYII=',
      'base64',
    )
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
      if (pathname === '/api/art/enqueue') {
        const { figureForge: draft, figureExpression } = request.postDataJSON()
        if (figureExpression) {
          const id = 250 + expressions.length
          expressions.push({ ...figureExpression, id })
          return json({ jobId: id })
        }
        const id = 100 + renders.length
        renders.push({ ...draft, id })
        return json({ jobId: id })
      }
      const meta = pathname.match(/^\/api\/art\/image\/(\d+)$/)
      if (meta)
        return json({
          id: Number(meta[1]),
          userId: 7,
          isPublic: false,
          isMature: false,
        })
      const job = pathname.match(/^\/api\/art\/queue\/(\d+)$/)
      if (job) {
        const expression = expressions.find(
          (entry) => entry.id === Number(job[1]),
        )
        if (expression) {
          const failed = failExpression
          failExpression = false
          return json({
            job: {
              id: expression.id,
              userId: 7,
              artImageId: expression.id + 1000,
              status: failed ? 'FAILED' : 'DONE',
              payload: {
                requestKey: expression.requestKey,
                figureExpression: {
                  kind: 'expression-sheet',
                  version: 1,
                  classification: 'clothed',
                },
                save: { isPublic: false, isMature: false },
              },
            },
          })
        }
        const render = renders.find((entry) => entry.id === Number(job[1]))
        assert.ok(render)
        return json({
          job: {
            id: render.id,
            userId: 7,
            artImageId: render.id + 1000,
            status: 'DONE',
            payload: {
              requestKey: render.requestKey,
              figureForge: { view: render.view, classification: 'clothed' },
              save: { isPublic: false, isMature: false },
            },
          },
        })
      }
      if (/^\/api\/art\/images\/(\d+)\/file$/.test(pathname))
        return route.fulfill({ contentType: 'image/png', body: png })
      throw new Error('Unexpected request: ' + pathname)
    })
    page.on('pageerror', (e) => console.error('Fixture page:', e.message))
    await page.goto('http://localhost:41077')
    await page.addScriptTag({ content: bundle.outputFiles[0].text })
    const saved = page.getByLabel('Saved sheets on this browser')
    await saved.waitFor()
    const newSheet = async (title) => {
      await page.getByLabel('New sheet name').fill(title)
      await page.getByRole('button', { name: 'New sheet', exact: true }).click()
      await saved
        .getByRole('option', { name: title, exact: true })
        .waitFor({ state: 'attached' })
    }
    await newSheet('Cirque')
    const drawing = await page.evaluate(() => {
      const canvas = document.createElement('canvas')
      canvas.width = canvas.height = 64
      const ctx = canvas.getContext('2d')
      ctx.fillStyle = '#2457a0'
      ctx.fillRect(0, 0, 64, 64)
      return canvas.toDataURL('image/png').split(',')[1]
    })
    png = Buffer.from(drawing, 'base64')
    await page.getByLabel('Reference pictures (optional)').setInputFiles({
      name: 'character.png',
      mimeType: 'image/png',
      buffer: Buffer.from(drawing, 'base64'),
    })
    await page
      .locator('label')
      .filter({ hasText: /^Pose/ })
      .locator('select')
      .selectOption('t')
    await page
      .locator('label')
      .filter({ hasText: /^Hair/ })
      .locator('select')
      .selectOption('none')
    await page.getByLabel('Clothing finish').selectOption('sheer-layer')
    await page.getByRole('button', { name: 'Generate all four views' }).click()
    console.log('Queued the mock four-view pass at ' + width)
    await page.getByText('4 of 4 views ready', { exact: true }).waitFor()
    assert.deepEqual(
      renders.map(({ view }) => view),
      ['front', 'left', 'back', 'right'],
    )
    assert.ok(
      renders.every(
        (row) =>
          row.spec.pose === 't' &&
          row.spec.hair === 'none' &&
          row.spec.clothingFinish === 'sheer-layer' &&
          row.sourceImageBase64 === renders[0].sourceImageBase64,
      ),
    )
    assert.equal(new Set(renders.map(({ seed }) => seed)).size, 1)
    assert.equal(new Set(renders.map(({ requestKey }) => requestKey)).size, 4)
    const [download] = await Promise.all([
      page.waitForEvent('download'),
      page.getByRole('button', { name: /Download 360/ }).click(),
    ])
    assert.equal(download.suggestedFilename(), 'Cirque-clothed.png')
    const generateExpression = page.getByRole('button', {
      name: 'Generate expression sheet',
      exact: true,
    })
    await generateExpression.click()
    await page
      .getByText(/The expression sheet could not be generated/)
      .waitFor()
    await generateExpression.click()
    const expressionImage = page.getByAltText(/Saved expression sheet/)
    await expressionImage.waitFor()
    assert.equal(expressions.length, 2)
    assert.equal(expressions[1].sourceImageBase64, renders[0].sourceImageBase64)
    assert.equal(renders.length, 4)
    const [expressionDownload] = await Promise.all([
      page.waitForEvent('download'),
      page.getByRole('link', { name: 'Download expression sheet' }).click(),
    ])
    assert.equal(
      expressionDownload.suggestedFilename(),
      'character-expressions.png',
    )
    await newSheet('Second character')
    assert.equal(await expressionImage.count(), 0)
    await page.getByText('0 of 4 views ready', { exact: true }).waitFor()
    await page.getByRole('button', { name: 'Render selected view' }).click()
    await page.getByText('1 of 4 views ready', { exact: true }).waitFor()
    assert.equal(renders.length, 5)
    assert.equal(renders[4].view, 'front')
    assert.equal(renders[4].spec.pose, 'a')
    await saved.selectOption({ label: 'Cirque' })
    await page.getByText('4 of 4 views ready', { exact: true }).waitFor()
    await expressionImage.waitFor()
    await page.reload()
    await page.addScriptTag({ content: bundle.outputFiles[0].text })
    await page.getByText('4 of 4 views ready', { exact: true }).waitFor()
    await expressionImage.waitFor()
    assert.equal(
      await page
        .locator('label')
        .filter({ hasText: /^Pose/ })
        .locator('select')
        .inputValue(),
      't',
    )
    await page.evaluate(() => {
      window.account.user = { id: 8 }
    })
    await expressionImage.waitFor({ state: 'detached' })
    await page.getByText('0 of 4 views ready', { exact: true }).waitFor()
    assert.equal(
      await saved.getByRole('option', { name: 'Cirque', exact: true }).count(),
      0,
    )
    await page.close()
    console.log(
      width +
        'px: batch and manual rendering, saved names and pose, PNG and account isolation',
    )
  }
} finally {
  await browser.close()
}
