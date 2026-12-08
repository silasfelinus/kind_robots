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
  "import { createApp, h, reactive } from 'vue'",
  "import { createPinia } from 'pinia'",
  "import Launcher from '~/pages/admin/checkmate-chaos.vue'",
  "import Hand from '~/components/narrative/kr-choice-hand.vue'",
  "import Constructed from '~/components/checkmate-chaos/checkmate-chaos-constructed-preview.vue'",
  "import Draft from '~/components/checkmate-chaos/checkmate-chaos-draft.vue'",
  "import Online from '~/components/checkmate-chaos/checkmate-chaos-online-draft.vue'",
  "import Collection from '~/components/checkmate-chaos/checkmate-chaos-collection.vue'",
  "import Decks from '~/components/checkmate-chaos/checkmate-chaos-deck-builder.vue'",
  "import Story from '~/components/checkmate-chaos/checkmate-chaos-story-console.vue'",
  "import { createCollection } from '~/utils/checkmateChaos/collection'",
  "import { useCheckmateChaosConstructedPreviewStore } from '~/stores/checkmateChaosConstructedPreview'",
  "import { constructedTurns } from '~/utils/checkmateChaos/constructedMatch'",
  "import { applySoloRunCommand } from '~/utils/checkmateChaos/roguelite'",
  "import { squareName } from '~/utils/chessweeper/chessEngine'",
  'const user = reactive({ authenticatedUserId: 21, isAdmin: true, async initialize() {} })',
  'window.__user = user',
  "window.__request = async url => { if (url.endsWith('/preview-art')) return {}; if (url.endsWith('/collection')) return { state: createCollection(), decks: {}, claimedAwards: [] }; if (url.includes('/game-saves/')) return { save: null, revision: null }; return [] }",
  'const pinia = createPinia()',
  'const app = createApp(Launcher)',
  'app.use(pinia)',
  "app.component('KrChoiceHand', Hand)",
  "app.component('CheckmateChaosConstructedPreview', Constructed)",
  "app.component('CheckmateChaosDraft', Draft)",
  "app.component('CheckmateChaosOnlineDraft', Online)",
  "app.component('CheckmateChaosCollection', Collection)",
  "app.component('CheckmateChaosDeckBuilder', Decks)",
  "app.component('CheckmateChaosStoryConsole', Story)",
  "app.component('HeaderPageBar', { setup: (_, { slots }) => () => h('header', { class: 'flex shrink-0 items-center p-2' }, slots.default?.()) })",
  "app.component('GameHeaderPin', { render: () => h('span', 'Header pin fixture') })",
  'const constructed = useCheckmateChaosConstructedPreviewStore(pinia)',
  "window.__mate = () => { const run = constructed.run; const turn = [...constructedTurns(run.match)].find(turn => !turn.card && !turn.discardIds?.length && applySoloRunCommand(run, { kind: 'turn', turn }).stage === 'reward'); if (!turn) throw Error('No opening mate that awards a reward'); return { from: squareName(turn.move.from), to: squareName(turn.move.to), pawn: turn.pawnSquare == null ? null : squareName(turn.pawnSquare) } }",
  'window.__runStatus = () => ({ stage: constructed.run?.stage, ply: constructed.match?.board.ply, result: constructed.match?.result, message: constructed.message })',
  'window.__stage = () => constructed.run?.stage',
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
      name: 'checkmate-launcher-browser',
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
          { filter: /^~\/stores\/(userStore|utils)$/ },
          ({ path: name }) => ({ path: name, namespace: 'account-fixture' }),
        )
        builder.onLoad(
          { filter: /.*/, namespace: 'account-fixture' },
          ({ path: name }) => ({
            contents: name.endsWith('/userStore')
              ? 'export function useUserStore() { return window.__user }'
              : 'export async function performFetch(url, options = {}) { try { return { success: true, data: await window.__request(url, options) } } catch (error) { return { success: false, message: error.message } } }',
            loader: 'ts',
          }),
        )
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
    '@source "./components/checkmate-chaos";\n' +
    '@source "./components/narrative/kr-choice-hand.vue";\n' +
    '@source "./pages/admin/checkmate-chaos.vue";\n' +
    '@plugin "daisyui";\n',
  { from: path.join(root, 'checkmate-launcher-browser.css') },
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
const out = 'test-results/checkmate-launcher'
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
    const button = (name) => page.getByRole('button', { name, exact: true })
    const mode = (id) => page.getByTestId('chaos-mode-' + id)
    const back = () => button('Back').click()
    async function boardFits(selector) {
      const board = page.locator(selector)
      await board.waitFor()
      const box = await board.boundingBox()
      assert.ok(
        box && box.width >= 180 && Math.abs(box.width - box.height) <= 2,
      )
      assert.ok(
        box.x >= -1 &&
          box.y >= -1 &&
          box.x + box.width <= width + 1 &&
          box.y + box.height <= height + 1,
      )
      assert.equal(await board.locator('button').count(), 64)
    }
    async function move(from, to) {
      await page
        .getByRole('button', { name: new RegExp('^' + from + ' ') })
        .click()
      await page
        .getByRole('button', { name: new RegExp('^' + to + ' ') })
        .click()
    }
    try {
      await page.goto('https://checkmate.test/')
      await mode('classic').waitFor()
      for (const id of [
        'classic',
        '960',
        'constructed',
        'shared',
        'online-draft',
      ])
        assert.equal(await mode(id).count(), 1)
      await page.locator('.chaos-hero-art').waitFor()
      await page.screenshot({
        path: path.join(out, width + 'x' + height + '-launcher.png'),
      })
      await mode('classic').click()
      await page.getByTestId('chaos-classic-setup').waitFor()
      assert.equal(await page.getByLabel('960 position').count(), 0)
      await button('Start match').click()
      await boardFits('.chaos-board')
      await move('e2', 'e4')
      await button('Ready').click()
      await boardFits('.chaos-board')
      await back()
      await button('Continue').click()
      await page.getByText('Black to move', { exact: true }).waitFor()
      await back()
      await mode('960').click()
      await page.getByLabel('960 position').fill('518')
      await button('Replace match').click()
      await boardFits('.chaos-board')
      await back()
      for (const id of ['constructed', 'shared']) {
        await mode(id).click()
        await page.getByTestId('chaos-constructed-preview').waitFor()
        await button('Start match').click()
        await boardFits('.constructed-board')
        await back()
      }
      await mode('online-draft').click()
      await page.getByTestId('chaos-online-draft').waitFor()
      for (const name of [
        'Standard',
        'Compact',
        'Saved deck',
        'Classic',
        'Chess960',
        'Shared',
      ]) {
        await button(name).click()
        assert.equal(await button(name).getAttribute('aria-pressed'), 'true')
      }
      await back()
      await button('Collection & packs').click()
      await page.getByTestId('chaos-collection').waitFor()
      await button('Packs').click()
      await page.getByText('5 collectible cards').waitFor()
      await back()
      await button('Decks').click()
      await page.getByTestId('chaos-deck-builder').waitFor()
      await back()
      await button('Settings').click()
      await page.getByText('Local play settings').waitFor()
      await back()
      await button('Adventures').click()
      for (const id of ['story', 'puzzles']) {
        await mode(id).click()
        await page.getByTestId('chaos-story-console').waitFor()
        await back()
      }
      await mode('roguelite').click()
      await button('Begin run').click()
      await boardFits('.constructed-board')
      const { from, to, pawn } = await page.evaluate(() => window.__mate())
      const board = page.locator('.constructed-board')
      const square = (name) =>
        board.getByRole('button', { name: new RegExp('^' + name + ' ') })
      await square(from).click()
      assert.match(await square(to).getAttribute('class'), /target-square/)
      await square(to).click()
      if (pawn) await square(pawn).click()
      const runStatus = await page.evaluate(() => window.__runStatus())
      assert.equal(runStatus.stage, 'reward', JSON.stringify(runStatus))
      await page.getByText('Battle won · choose one reward').waitFor()
      await button('Skip reward').click()
      await page.getByText('Choose your route', { exact: true }).waitFor()
      await back()
      await button('Continue solo run').click()
      await page.getByText('Choose your route', { exact: true }).waitFor()
      assert.equal(await page.evaluate(() => window.__stage()), 'route')
      await page.screenshot({
        path: path.join(out, width + 'x' + height + '-run-route.png'),
      })
      await page.evaluate(() => {
        window.__user.isAdmin = false
        window.__user.authenticatedUserId = 23
      })
      await page.getByText('Administrator access required.').waitFor()
      assert.equal(await mode('roguelite').count(), 0)
      assert.deepEqual(errors, [])
      assert.ok(
        await page.evaluate(
          () => document.documentElement.scrollWidth <= innerWidth + 1,
        ),
      )
      results.push({
        width,
        height,
        launchModes: 8,
        classicResume: true,
        rogueliteRewardResume: true,
        adminGuard: true,
      })
      console.log(
        width +
          'x' +
          height +
          ': eight launcher modes, classic resume, solo reward route resume, admin guard',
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
