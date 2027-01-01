import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'
import path from 'node:path'

import { parse, compileScript } from '@vue/compiler-sfc'
import { build } from 'esbuild'
import { chromium } from 'playwright'

const root = process.cwd()
const shadow = {
  '@/stores/userStore':
    "import { reactive } from 'vue'; export const user = reactive({user:{id:7},isAdmin:true,showMature:false,initialize:async()=>{}}); export const useUserStore=()=>user",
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
  page.on('pageerror', (error) => errors.push(error.message))
  await page.route('http://animator.test/**', async (route) => {
    const uri = new URL(route.request().url())
    if (uri.pathname === '/admin/animator-studio')
      return route.fulfill({
        contentType: 'text/html',
        body: '<style>[data-testid=animator-stage]{width:560px;height:500px;display:block}</style><main id="app"></main>',
      })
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
  const open = page.getByRole('button', { name: 'Pose practice', exact: true })
  await open.click()
  const section = page.getByRole('region', { name: 'Pose practice' })
  const lesson = section.getByRole('button', {
    name: 'Push-up lesson',
    exact: true,
  })
  await lesson.click()
  await section.getByText(/wrists? and toe supports stay put/i).waitFor()
  const reel = page.locator('[data-testid=animator-stage] canvas')
  const clip = await reel.boundingBox()
  assert.ok(clip)
  await page.evaluate(
    () =>
      new Promise((resolve) =>
        requestAnimationFrame(() => requestAnimationFrame(resolve)),
      ),
  )
  const high = await page.screenshot({ clip })
  await section.getByRole('button', { name: 'Frame 5', exact: true }).click()
  await page.evaluate(
    () =>
      new Promise((resolve) =>
        requestAnimationFrame(() => requestAnimationFrame(resolve)),
      ),
  )
  const low = await page.screenshot({ clip })
  if (high.equals(low))
    throw new Error('Grounded lesson did not render different phase samples')
  await section
    .getByRole('button', { name: 'Preview loop', exact: true })
    .click()
  await section.getByRole('button', { name: 'Stop loop', exact: true }).click()
  assert.equal(
    await section
      .getByRole('button', { name: 'Save draft', exact: true })
      .count(),
    0,
  )
  await section
    .getByRole('button', { name: 'Back to my pose', exact: true })
    .click()
  const x = section.getByRole('slider').first()
  const canvas = page.locator('[data-testid=animator-stage] canvas')
  const before = await canvas.screenshot()
  await x.focus()
  await x.press('Home')
  const after = await canvas.screenshot()
  if (before.equals(after))
    throw new Error('Posing did not change the rendered rig')
  await section
    .getByRole('button', { name: 'Capture frame', exact: true })
    .click()
  await section.getByRole('button', { name: 'Frame 4', exact: true }).click()
  await x.focus()
  await x.press('End')
  await section
    .getByRole('button', { name: 'Capture frame', exact: true })
    .click()
  await section
    .getByRole('button', { name: 'Preview loop', exact: true })
    .click()
  await section.getByRole('button', { name: 'Stop loop', exact: true }).click()
  await section.getByRole('button', { name: 'Save draft', exact: true }).click()
  await section.getByText('Draft saved in this browser.').waitFor()
  await section
    .getByRole('button', { name: 'Back to clips', exact: true })
    .click()
  await open.click()
  await section
    .getByRole('button', { name: 'Reopen draft', exact: true })
    .click()
  await section
    .getByRole('button', { name: 'Frame 4, captured', exact: true })
    .waitFor()
  assert.equal(await x.inputValue(), '-90')
  await page.evaluate(() => {
    window.account.user = { id: 8 }
  })
  await open.click()
  await section
    .getByRole('button', { name: 'Reopen draft', exact: true })
    .click()
  await section
    .getByText('No valid saved draft for this account in this browser.')
    .waitFor()
  await section
    .getByRole('button', { name: 'Back to clips', exact: true })
    .click()
  await page.getByRole('button', { name: 'Wave', exact: true }).waitFor()
  assert.deepEqual(errors, [])
  console.log(
    'Actual Animator Studio route + Three: grounded lesson, changed visible Serendipity pose, captured keyframes, looped, saved/reopened, isolated account, restored clips.',
  )
} finally {
  await browser.close()
}
