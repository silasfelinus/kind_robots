import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'
import path from 'node:path'
import { parse, compileScript } from '@vue/compiler-sfc'
import { build } from 'esbuild'
import { chromium } from 'playwright'

const root = process.cwd()
const fixtures = {
  '@/stores/userStore':
    'export const useUserStore = () => ({ isAdmin: true, user: { id: 7 } })',
  '@/stores/studioModelCatalogStore':
    "export const useStudioModelCatalogStore = () => ({ loading: false, error: '', models: [], load(){}, reset(){} })",
}
const bundle = await build({
  stdin: {
    contents: [
      "import { createApp } from 'vue';",
      "import Catalog from './components/animator/animator-model-catalog.vue';",
      "import MotionCatalog from './components/animator/animator-motion-catalog.vue';",
      "import MotionPose from './components/animator/animator-motion-pose.vue';",
      'const app = createApp(Catalog);',
      "app.component('LazyAnimatorMotionCatalog', MotionCatalog);",
      "app.component('AnimatorMotionPose', MotionPose); app.mount('#app');",
    ].join('\n'),
    resolveDir: root,
  },
  write: false,
  bundle: true,
  format: 'iife',
  platform: 'browser',
  tsconfigRaw: '{}',
  plugins: [
    {
      name: 'studio-motion-fixture',
      setup(b) {
        b.onResolve({ filter: /^[@~]\// }, (args) =>
          fixtures[args.path]
            ? { path: args.path, namespace: 'fixture' }
            : b.resolve('./' + args.path.slice(2), {
                resolveDir: root,
                kind: args.kind,
              }),
        )
        b.onLoad({ filter: /.*/, namespace: 'fixture' }, (args) => ({
          contents: fixtures[args.path],
          resolveDir: root,
        }))
        b.onLoad({ filter: /\.vue$/ }, async (args) => {
          const { descriptor, errors } = parse(
            await readFile(args.path, 'utf8'),
            { filename: args.path },
          )
          assert.deepEqual(errors, [])
          return {
            contents: compileScript(descriptor, {
              id: args.path,
              inlineTemplate: true,
            }).content,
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
  const errors = []
  page.on('pageerror', (error) => errors.push(error.message))
  await page.setContent('<main id="app"></main>')
  await page.addScriptTag({ content: bundle.outputFiles[0].text })
  const animations = page.getByRole('button', {
    name: 'Animations',
    exact: true,
  })
  const models = page.getByRole('button', { name: '3D models', exact: true })
  const motions = page.getByRole('region', {
    name: 'Animation starter library',
  })
  for (const width of [390, 768, 1440]) {
    await page.setViewportSize({ width, height: 844 })
    await animations.click()
    await motions.getByText('43 clips', { exact: true }).waitFor()
    assert.match(
      await motions
        .getByRole('link', { name: 'Open the free source pack' })
        .getAttribute('href'),
      /opengameart\.org\/content\/universal-animation-library-2$/,
    )
    await motions.getByRole('searchbox').fill('slide loop')
    await motions.getByText('1 clip', { exact: true }).waitFor()
    await motions
      .getByRole('button', { name: 'Slide Loop', exact: true })
      .click()
    const preview = motions.getByRole('img', {
      name: 'Slide Loop, skeletal motion preview',
    })
    const before = await preview.locator('svg').innerHTML()
    await motions.getByRole('button', { name: 'Play preview' }).click()
    await motions
      .locator('[data-preview-frame]:not([data-preview-frame="0"])')
      .waitFor()
    await motions.getByRole('button', { name: 'Pause preview' }).click()
    const paused = await preview.getAttribute('data-preview-frame')
    assert.notEqual(await preview.locator('svg').innerHTML(), before)
    await page.waitForTimeout(100)
    assert.equal(await preview.getAttribute('data-preview-frame'), paused)
    await motions
      .getByRole('combobox', { name: 'Animation source' })
      .selectOption('quaternius-ual1-standard')
    await motions.getByText('46 clips', { exact: true }).waitFor()
    assert.match(
      await motions
        .getByRole('link', { name: 'Open the free source pack' })
        .getAttribute('href'),
      /opengameart\.org\/content\/universal-animation-library$/,
    )
    await motions.getByRole('searchbox').fill('crouch fwd')
    await motions.getByText('1 clip', { exact: true }).waitFor()
    await motions
      .getByRole('button', { name: 'Crouch Fwd Loop', exact: true })
      .click()
    const v1Preview = motions.getByRole('img', {
      name: 'Crouch Fwd Loop, skeletal motion preview',
    })
    const v1Before = await v1Preview.locator('svg').innerHTML()
    await motions.getByRole('button', { name: 'Play preview' }).click()
    await motions
      .locator('[data-preview-frame]:not([data-preview-frame="0"])')
      .waitFor()
    await motions.getByRole('button', { name: 'Pause preview' }).click()
    assert.notEqual(await v1Preview.locator('svg').innerHTML(), v1Before)
    await motions.getByRole('searchbox').fill('pistol aim down')
    await motions
      .getByRole('button', { name: 'Pistol Aim Down', exact: true })
      .click()
    await motions.getByText('Still pose', { exact: true }).waitFor()
    assert.equal(
      await motions
        .getByRole('button', { name: 'Play preview', exact: true })
        .isEnabled(),
      false,
    )
    await models.click()
    assert.equal(await motions.count(), 0)
  }
  assert.deepEqual(errors, [])
  console.log(
    'Studio Animations tab, real sampled movement, search, selection, pause and cleanup passed.',
  )
} finally {
  await browser.close()
}
