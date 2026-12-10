import assert from 'node:assert/strict'
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { build } from 'esbuild'
import { compileScript, compileStyle, parse } from '@vue/compiler-sfc'
import postcss from 'postcss'
import tailwindcss from '@tailwindcss/postcss'
import { chromium } from 'playwright'

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..')
const entry = [
  "import { createApp, h } from 'vue'",
  "import { createPinia } from 'pinia'",
  "import Story from '~/components/checkmate-chaos/checkmate-chaos-story-console.vue'",
  "import Hand from '~/components/narrative/kr-choice-hand.vue'",
  "import { useCheckmateChaosStoryStore } from '~/stores/checkmateChaosStory'",
  "import { CAMPAIGNS, PUZZLES } from '~/utils/checkmateChaos/campaigns'",
  "import { CARD_PUZZLES } from '~/utils/checkmateChaos/campaignExtras'",
  'const pinia = createPinia()',
  "const app = createApp({ render: () => h('main', { class: 'flex h-full min-h-0 flex-col overflow-hidden' }, [h(Story)]) })",
  'app.use(pinia)',
  "app.component('KrChoiceHand', Hand)",
  'const story = useCheckmateChaosStoryStore(pinia)',
  'window.__story = story',
  "window.__puzzles = [...PUZZLES.map(p => 'story:' + p.id), ...CARD_PUZZLES.map(p => 'card:' + p.id)]",
  'window.__worlds = CAMPAIGNS.map(w => ({ id: w.id, pacts: w.pacts.map(p => p.id) }))',
  "if (location.search.includes('puzzles')) story.open('puzzles')",
  "if (location.search.includes('resume-puzzle')) story.open('puzzles', true)",
  "if (location.search.includes('resume-story')) story.open('story', true)",
  "app.mount('#app')",
].join('\n')

const scopedStyles = []
const bundle = await build({
  stdin: { contents: entry, resolveDir: root, loader: 'ts' },
  bundle: true,
  write: false,
  format: 'iife',
  define: {
    'import.meta.client': 'true',
    'import.meta.server': 'false',
    'process.env.NODE_ENV': '"production"',
  },
  plugins: [
    {
      name: 'checkmate-story-browser',
      setup(builder) {
        builder.onLoad(
          { filter: /\.vue$/, namespace: 'file' },
          ({ path: filename }) => {
            const { descriptor, errors } = parse(
              readFileSync(filename, 'utf8'),
              { filename },
            )
            assert.deepEqual(errors, [])
            const id = 'data-v-' + scopedStyles.length
            const script = compileScript(descriptor, {
              id,
              inlineTemplate: true,
              genDefaultAs: '__sfc__',
            })
            for (const style of descriptor.styles) {
              const compiled = compileStyle({
                source: style.content,
                filename,
                id,
                scoped: style.scoped,
              })
              assert.deepEqual(compiled.errors, [])
              scopedStyles.push(compiled.code)
            }
            return {
              contents:
                script.content +
                '\n__sfc__.__scopeId = ' +
                JSON.stringify(id) +
                '\nexport default __sfc__',
              loader: 'ts',
              resolveDir: path.dirname(filename),
            }
          },
        )
        builder.onResolve(
          { filter: /^~\/stores\/(checkmateChaosArt)$/ },
          ({ path: name }) => ({ path: name, namespace: 'art-fixture' }),
        )
        builder.onLoad({ filter: /.*/, namespace: 'art-fixture' }, () => ({
          contents:
            "export function useCheckmateChaosArtStore() { const sources = Object.fromEntries(['licorice-king', 'glitter-rebel', 'iron-sentinel', 'ember-keeper', 'neon-overseer', 'house-mechanic'].map(key => { const path = '/images/checkmate-chaos/portraits/' + key + '.webp'; return [path, path] })); return { sources, source: path => path, async load() {} } }",
          loader: 'ts',
        }))
        builder.onResolve(
          { filter: /^~\/stores\/userStore$/ },
          ({ path: name }) => ({ path: name, namespace: 'guest-fixture' }),
        )
        builder.onLoad({ filter: /.*/, namespace: 'guest-fixture' }, () => ({
          contents:
            'export function useUserStore() { return { authenticatedUserId: null } }',
          loader: 'ts',
        }))
        builder.onResolve(
          { filter: /^[@~]\// },
          ({ path: name, kind, importer }) =>
            builder.resolve('./' + name.slice(2), {
              resolveDir: root,
              kind,
              importer,
            }),
        )
      },
    },
  ],
  logLevel: 'error',
})

const css = await postcss([tailwindcss()]).process(
  '@import "tailwindcss" source(none);\n' +
    '@source "./components/checkmate-chaos/checkmate-chaos-story-console.vue";\n' +
    '@source "./components/narrative/kr-choice-hand.vue";\n' +
    '@plugin "daisyui";\n',
  { from: path.join(root, 'checkmate-story-browser.css') },
)
const html =
  '<!doctype html><html><head><meta name="viewport" content="width=device-width, initial-scale=1"><style>' +
  css.css +
  scopedStyles.join('\n') +
  'html,body,#app{width:100%;height:100%;margin:0;overflow:hidden}.kr-scroll{overflow:auto}' +
  '</style></head><body><div id="app"></div><script>' +
  bundle.outputFiles[0].text.replaceAll('</script', '<\\/script') +
  '</script></body></html>'
const fixture = Buffer.from(
  'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+aI1sAAAAASUVORK5CYII=',
  'base64',
)
const out = 'test-results/checkmate-story'
mkdirSync(out, { recursive: true })
const browser = await chromium.launch({ args: ['--no-sandbox'] })
const results = []
try {
  for (const [width, height] of [
    [390, 844],
    [844, 390],
    [768, 1024],
    [1440, 900],
  ]) {
    const context = await browser.newContext({
      viewport: { width, height },
      reducedMotion: 'reduce',
    })
    const page = await context.newPage()
    const errors = []
    page.on('pageerror', (error) => errors.push(error.message))
    await page.route('https://checkmate.test/**', (route) =>
      route.fulfill(
        route.request().resourceType() === 'document'
          ? { contentType: 'text/html', body: html }
          : route.request().resourceType() === 'image'
            ? { contentType: 'image/png', body: fixture }
            : { status: 404, body: '' },
      ),
    )
    async function fitBoard() {
      const board = page
        .getByRole('generic', { name: 'Chess challenge board' })
        .or(page.locator('.story-board'))
        .first()
      await board.waitFor({ state: 'visible' })
      const box = await board.boundingBox()
      assert.ok(
        box && box.width >= 180 && Math.abs(box.width - box.height) <= 2,
        'playable square board',
      )
      assert.ok(
        box.x >= -1 &&
          box.y >= -1 &&
          box.x + box.width <= width + 1 &&
          box.y + box.height <= height + 1,
        'board fits viewport',
      )
      assert.equal(await board.locator('button').count(), 64)
      assert.ok(
        await page.evaluate(
          () => document.documentElement.scrollWidth <= innerWidth + 1,
        ),
      )
    }
    async function solve() {
      await page.getByRole('button', { name: 'Hint', exact: true }).click()
      const hint = await page
        .locator('[role="status"]')
        .filter({ hasText: /^Try / })
        .innerText()
      const [, from, to] = hint.match(/Try ([a-h][1-8]) → ([a-h][1-8])/) ?? []
      assert.ok(from && to, hint)
      await page
        .getByRole('button', { name: new RegExp('^' + to + ' ') })
        .click()
      const promotion = hint.match(/promote to ([QRBN])/)
      const promotionPiece = promotion?.[1]
      if (promotionPiece)
        await page
          .getByRole('button', { name: promotionPiece, exact: true })
          .click()
      const pawn = hint.match(/place pawn on ([a-h][1-8])/)
      const pawnSquare = pawn?.[1]
      if (pawnSquare)
        await page
          .getByRole('button', { name: new RegExp('^' + pawnSquare + ' ') })
          .click()
      await page.getByText('Solved!', { exact: true }).waitFor()
      assert.equal(
        await page.evaluate(() => window.__story.current.result.outcome),
        'success',
      )
    }
    try {
      await page.goto('https://checkmate.test/?puzzles')
      await page.getByText('Tactical puzzles').waitFor()
      const ids = await page.evaluate(() => window.__puzzles)
      assert.equal(ids.length, 12)
      for (const id of ids) {
        await page.getByTestId('chaos-puzzles-' + id).click()
        await fitBoard()
        await solve()
        if (id === ids[0]) {
          await page.screenshot({
            path: path.join(out, width + 'x' + height + '-solved.png'),
          })
          await page.goto('https://checkmate.test/?resume-puzzle')
          await page.getByText('Solved!', { exact: true }).waitFor()
          await fitBoard()
        }
        await page.getByRole('button', { name: 'More puzzles' }).click()
      }
      await page.goto('https://checkmate.test/')
      await page.getByText('Choose your world').waitFor()
      const worlds = await page.evaluate(() => window.__worlds)
      for (const world of worlds) {
        for (const pact of world.pacts) {
          await page.getByTestId('chaos-story-choice-' + world.id).click()
          const cast = page.getByLabel('Campaign characters')
          await cast.waitFor()
          assert.equal(await cast.locator('figure').count(), 2)
          await page.waitForFunction(() => {
            const portraits = document.querySelectorAll(
              '[aria-label="Campaign characters"] img',
            )
            return (
              portraits.length === 2 &&
              [...portraits].every((image) => image.naturalWidth > 0)
            )
          })
          await page.getByTestId('chaos-story-choice-' + pact).click()
          await fitBoard()
          for (let i = 0; i < 2; i++) {
            await solve()
            await page.getByRole('button', { name: 'Continue story' }).click()
          }
          await page.getByRole('button', { name: 'Suggest move' }).waitFor()
          await fitBoard()
          assert.equal(
            await page.evaluate(() => window.__story.story.chapter),
            2,
          )
          await page.goto('https://checkmate.test/?resume-story')
          await page.getByRole('button', { name: 'Suggest move' }).waitFor()
          assert.equal(
            await page.evaluate(() => window.__story.story.chapter),
            2,
          )
          await fitBoard()
          await page.screenshot({
            path: path.join(out, width + 'x' + height + '-' + pact + '.png'),
          })
          // Reset only between independent route cases; play itself used visible controls.
          await page.evaluate(() => window.__story.open('story'))
        }
      }
      assert.deepEqual(errors, [])
      results.push({ width, height, puzzles: 12, routeEntries: 6 })
      console.log(
        width +
          'x' +
          height +
          ': all puzzles and six campaign branches reached',
      )
    } finally {
      await context.close()
    }
  }
} finally {
  writeFileSync(
    path.join(out, 'results.json'),
    JSON.stringify(results, null, 2),
  )
  await browser.close()
}
