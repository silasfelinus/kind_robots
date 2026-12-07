import assert from 'node:assert/strict'
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs'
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
  "import Board from '~/components/game-of-captains/space-couch-expedition-board.vue'",
  "import Hand from '~/components/narrative/kr-choice-hand.vue'",
  "import { onlineMatchService } from '~/server/utils/onlineMatchService'",
  "import { SPACE_COUCH_RULES as rules } from '~/utils/gameOfCaptains/multiplayer/expeditionMatch'",
  'const rows = new Map()',
  'const store = { async create(match) { rows.set(match.id, { revision: 0, match: structuredClone(match) }) }, async get(id) { return structuredClone(rows.get(id) ?? null) }, async compareAndSwap(id, revision, match) { if (rows.get(id)?.revision !== revision) return false; rows.set(id, { revision: revision + 1, match: structuredClone(match) }); return true }, async list() { return [...rows.values()].map(row => structuredClone(row)) } }',
  'const service = onlineMatchService(store, () => rules)',
  'let serial = 0',
  "window.__matchRequest = async (url, options = {}) => { const parsed = new URL(url, location.origin); const id = parsed.searchParams.get('id'); if (parsed.pathname.endsWith('/friends')) return [{ id: 2, username: 'Fixture friend', avatarImage: null }]; if (!options.body) return id ? service.get(id, 1, Number(parsed.searchParams.get('since') ?? 0)) : service.list(1); const body = JSON.parse(options.body); if (body.action === 'create') return service.create('browser-' + ++serial, body.game, 1, body.opponents, 42); if (body.action === 'accept') return service.accept(body.id, 1); if (body.action === 'start') return service.start(body.id, 1); if (body.action === 'command') return service.command(body.id, 1, body); if (body.action === 'resign') return service.resign(body.id, 1); if (body.action === 'rematch') return service.rematch(body.id, 1, 'browser-' + ++serial, 43); throw Error('Unexpected action: ' + body.action) }",
  'window.__fixtureAccept = id => service.accept(id, 2)',
  'const app = createApp({ render: () => h(Board) })',
  'app.use(createPinia())',
  "app.component('KrChoiceHand', Hand)",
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
      name: 'space-couch-expedition-browser',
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
          {
            filter:
              /^~\/stores\/(gameOfCaptainsStore|userStore|achievementStore|utils)$/,
          },
          ({ path: name }) => ({ path: name, namespace: 'account-fixture' }),
        )
        builder.onLoad(
          { filter: /.*/, namespace: 'account-fixture' },
          ({ path: name }) => ({
            contents: name.endsWith('/userStore')
              ? 'export function useUserStore() { return { authenticatedUserId: 1 } }'
              : name.endsWith('/achievementStore')
                ? 'export function useAchievementStore() { return { async rewardAchievementByCode() {} } }'
                : name.endsWith('/gameOfCaptainsStore')
                  ? 'export function useGameOfCaptainsStore() { return { preferences: { largeText: false, reducedMotion: true }, onboardingArt: {}, alienArtwork: {}, async loadOnboardingArt() {}, async loadAlienArtwork() {} } }'
                  : 'export async function performFetch(url, options = {}) { try { return { success: true, data: await window.__matchRequest(url, options) } } catch (error) { return { success: false, status: 409, message: error.message } } }',
            loader: 'ts',
            resolveDir: root,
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
    '@source "./components/game-of-captains/space-couch-expedition-board.vue";\n' +
    '@source "./components/narrative/kr-choice-hand.vue";\n' +
    '@plugin "daisyui";\n',
  { from: path.join(root, 'space-couch-browser.css') },
)
const html =
  '<!doctype html><html><head><meta name="viewport" content="width=device-width, initial-scale=1"><style>' +
  css.css +
  scopedStyles.join('\n') +
  'html,body,#app{width:100%;height:100%;margin:0;overflow:hidden}.kr-scroll{overflow:auto}' +
  '</style></head><body><div id="app"></div><script>' +
  bundle.outputFiles[0].text.replaceAll('</script', '<\\/script') +
  '</script></body></html>'

// Real SFC, shared choice hand, Pinia stores, rules and server service.
// Account identity and server rows are isolated browser fixtures. Shipped
// local images use repository bytes; unavailable remote images use a fixture.
const pixel = Buffer.from(
  'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+aI1sAAAAASUVORK5CYII=',
  'base64',
)
const out = 'test-results/space-couch-expedition'
mkdirSync(out, { recursive: true })
const browser = await chromium.launch({ args: ['--no-sandbox'] })
const results = []
try {
  for (const [width, height] of [
    [390, 844],
    [768, 1024],
    [1024, 768],
    [1440, 900],
  ]) {
    const context = await browser.newContext({
      viewport: { width, height },
      reducedMotion: 'reduce',
    })
    const page = await context.newPage()
    const errors = []
    page.on('pageerror', (error) => errors.push(error.message))
    await page.route('https://space-couch.test/**', (route) => {
      const request = route.request()
      if (request.resourceType() === 'document')
        return route.fulfill({ contentType: 'text/html', body: html })
      if (request.resourceType() === 'image') {
        const relative = new URL(request.url()).pathname.replace(/^\/+/, '')
        const image = path.resolve(root, 'public', relative)
        if (
          image.startsWith(path.join(root, 'public') + path.sep) &&
          image.endsWith('.webp') &&
          existsSync(image)
        )
          return route.fulfill({
            contentType: 'image/webp',
            body: readFileSync(image),
          })
        return route.fulfill({ contentType: 'image/png', body: pixel })
      }
      return route.fulfill({ status: 404, body: '' })
    })
    const button = (name) => page.getByRole('button', { name, exact: true })
    const card = () => page.locator('.krh-card').first()
    async function inside(locator, label) {
      await locator.waitFor({ state: 'visible' })
      await locator.scrollIntoViewIfNeeded()
      const box = await locator.boundingBox()
      assert.ok(box && box.width > 0 && box.height > 0, label)
      assert.ok(
        box.x >= -1 &&
          box.y >= -1 &&
          box.x + box.width <= width + 1 &&
          box.y + box.height <= height + 1,
        label +
          ' clipped at ' +
          width +
          'x' +
          height +
          ': ' +
          JSON.stringify(box),
      )
    }
    try {
      await page.goto('https://space-couch.test/')
      await inside(button('Versus CPU'), 'CPU launcher')
      await inside(button('Pass & play'), 'hotseat launcher')
      await inside(button('Online expedition'), 'online launcher')
      await button('4 couches').click()
      await button('Versus CPU').click()
      await inside(card(), 'local captain card')
      await card().click()
      await page.waitForFunction(() => {
        const raw = localStorage.getItem('space-couch-local-expedition-v1')
        // The save stores config + events; revision is replayed from events.
        return raw && JSON.parse(raw).events?.length > 0
      })
      await inside(card(), 'local legal choice')
      await page.screenshot({
        path: path.join(out, width + 'x' + height + '-cpu.png'),
      })
      const saved = await page.evaluate(() =>
        localStorage.getItem('space-couch-local-expedition-v1'),
      )
      await page.reload()
      await inside(card(), 'local resumed choice')
      assert.equal(
        await page.evaluate(() =>
          localStorage.getItem('space-couch-local-expedition-v1'),
        ),
        saved,
      )
      await button('New match').click()
      await button('2 couches').click()
      await button('Pass & play').click()
      await inside(button('Reveal my board'), 'private handoff')
      assert.equal(await page.locator('.krh-card').count(), 0)
      await button('Reveal my board').click()
      await inside(card(), 'hotseat draft')
      await card().click()
      await button('Reveal my board').waitFor()
      assert.equal(await page.locator('.krh-card').count(), 0)
      await page.screenshot({
        path: path.join(out, width + 'x' + height + '-handoff.png'),
      })

      // New page with no device-local expedition, so online launcher is visible.
      await page.evaluate(() =>
        localStorage.removeItem('space-couch-local-expedition-v1'),
      )
      await page.reload()
      await button('Online expedition').click()
      await inside(button('Create expedition'), 'create online')
      await button('Create expedition').click()
      await inside(button('Launch expedition'), 'start online')
      await button('Launch expedition').click()
      await inside(card(), 'online draft')
      await card().click()
      await page.locator('.expedition-recap').waitFor()
      await inside(button('Refresh turn'), 'refresh online')
      await inside(card(), 'online legal choice')
      await page.screenshot({
        path: path.join(out, width + 'x' + height + '-online.png'),
      })
      await button('Turn inbox').click()
      await page
        .getByRole('button', { name: /2 couches.*browser-/ })
        .first()
        .click()
      await inside(card(), 'online resumed choice')
      await button('Resign').click()
      await inside(button('Confirm resignation'), 'resign confirm')
      await button('Confirm resignation').click()
      await page
        .getByText('This expedition has ended by resignation.')
        .waitFor()
      await button('Rematch').click()
      await inside(button('Launch expedition'), 'rematch lobby')
      assert.deepEqual(errors, [])
      results.push({ width, height, cpu: true, hotseat: true, online: true })
    } finally {
      await page.screenshot({
        path: path.join(out, width + 'x' + height + '-last.png'),
      })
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
console.log(
  'Space Couch viewport acceptance: local CPU, private hotseat and online lifecycle at four sizes.',
)
