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
  "import Ledger from '~/components/deepheart/deepheart-quest-menu.vue'",
  "import QuestBoard from '~/components/quests/kr-quest-board.vue'",
  "import Board from '~/components/deepheart/deepheart-new-modes.vue'",
  "import Recap from '~/components/deepheart/deepheart-online-recap.vue'",
  "import { onlineMatchService } from '~/server/utils/onlineMatchService'",
  "import { DEEPHEART_COMPETITIVE_RULES as rules } from '~/utils/deepheart/deckbuilding/competitiveDelve'",
  'const rows = new Map()',
  'const store = { async create(match) { rows.set(match.id, { revision: 0, match: structuredClone(match) }) }, async get(id) { return structuredClone(rows.get(id) ?? null) }, async compareAndSwap(id, revision, match) { if (rows.get(id)?.revision !== revision) return false; rows.set(id, { revision: revision + 1, match: structuredClone(match) }); return true }, async list() { return [...rows.values()].map(row => structuredClone(row)) } }',
  'const service = onlineMatchService(store, () => rules)',
  "window.__matchRequest = async (url, options) => { const parsed = new URL(url, location.origin); const id = parsed.searchParams.get('id'); if (parsed.pathname.endsWith('/friends')) return []; if (!options.body) return id ? service.get(id, 1, Number(parsed.searchParams.get('since') ?? 0)) : service.list(1); const body = JSON.parse(options.body); if (body.action === 'create') return service.create('browser-match', body.game, 1, body.opponents, 42); if (body.action === 'start') return service.start(body.id, 1); if (body.action === 'command') return service.command(body.id, 1, body); throw Error('Unexpected action: ' + body.action) }",
  "const ledgerMode = location.search.includes('ledger=1')",
  "if (ledgerMode) window.__matchRequest = async () => [1,2,3].map(n => ({ id: 'ledger-win-' + n, game: 'deepheart', status: 'finished', seatId: 'seat-0', completedOutcome: 'win' })).concat([{ id: 'ledger-resign', game: 'deepheart', status: 'resigned', seatId: 'seat-0', completedOutcome: 'win' }])",
  "const app = createApp({ render: () => ledgerMode ? h(Ledger) : h(Board, { mode: 'online' }) })",
  'app.use(createPinia())',
  "app.component('KrQuestBoard', QuestBoard)",
  "app.component('Icon', () => null)",
  "app.component('DeepheartOnlineRecap', Recap)",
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
      name: 'deepheart-online-browser',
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
          { filter: /^~\/stores\/(deepheartStore|userStore|utils)$/ },
          ({ path: name }) => ({ path: name, namespace: 'account-fixture' }),
        )
        builder.onLoad(
          { filter: /.*/, namespace: 'account-fixture' },
          ({ path: name }) => ({
            contents: name.endsWith('/userStore')
              ? 'export function useUserStore() { return { authenticatedUserId: 1, async initialize() {} } }'
              : name.endsWith('/deepheartStore')
                ? "import { useQuestStore } from '~/stores/questStore'; import { deepheartOnlineQuestCredit } from '~/utils/deepheart/onlineQuestOutcome'; export function useDeepheartStore() { return { readModeSave() { return null }, writeModeSave() {}, recordOnlineQuestOutcomes(rows) { for (const row of rows) { const credit = deepheartOnlineQuestCredit(row); if (credit) useQuestStore().recordReceipt('deepheart', credit.receipt, credit.metrics) } } } }"
                : 'export async function performFetch(url, options = {}) { try { return { success: true, data: await window.__matchRequest(url, options) } } catch (error) { return { success: false, message: error.message } } }',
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
    '@source "./components/deepheart/deepheart-new-modes.vue";\n' +
    '@source "./components/deepheart/deepheart-online-recap.vue";\n' +
    '@source "./components/deepheart/deepheart-quest-menu.vue";\n' +
    '@source "./components/quests/kr-quest-board.vue";\n' +
    '@plugin "daisyui";\n',
  { from: path.join(root, 'deepheart-browser.css') },
)
const html =
  '<!doctype html><html><head><meta name="viewport" content="width=device-width, initial-scale=1"><style>' +
  css.css +
  scopedStyles.join('\n') +
  'html,body,#app{width:100%;height:100%;margin:0;overflow:hidden}.kr-scroll{overflow:auto}' +
  '</style></head><body><div id="app"></div><script>' +
  bundle.outputFiles[0].text.replaceAll('</script', '<\\/script') +
  '</script></body></html>'

// Render the real board and recap with the real shared engine and client.
// The auth identity, persistence and image bytes are isolated fixtures, not
// production credentials, database mutations or proof of delivered art quality.
const fixture = Buffer.from(
  'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+aI1sAAAAASUVORK5CYII=',
  'base64',
)
const out = process.env.DEEPHEART_SHOTS || 'test-results/deepheart-online'
mkdirSync(out, { recursive: true })
const browser = await chromium.launch({ args: ['--no-sandbox'] })
const results = []
try {
  for (const [width, height] of [
    [390, 844],
    [768, 1024],
    [1440, 900],
    [1920, 1080],
  ]) {
    const context = await browser.newContext({
      viewport: { width, height },
      reducedMotion: 'reduce',
    })
    const page = await context.newPage()
    const errors = []
    page.on('pageerror', (error) => errors.push(error.message))
    await page.route('https://deepheart.test/**', (route) => {
      const kind = route.request().resourceType()
      return route.fulfill(
        kind === 'document'
          ? { contentType: 'text/html', body: html }
          : kind === 'image'
            ? { contentType: 'image/png', body: fixture }
            : { status: 404, body: '' },
      )
    })
    async function inside(locator, label) {
      await locator.waitFor({ state: 'visible' })
      const box = await locator.boundingBox()
      assert.ok(
        box && box.width > 0 && box.height > 0,
        label + ' has no geometry',
      )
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
      await page.goto('https://deepheart.test/')
      const create = page.getByRole('button', { name: 'Create expedition' })
      await inside(create, 'create expedition')
      await create.click()
      const start = page.getByRole('button', { name: 'Start match' })
      await inside(start, 'start match')
      await start.click()
      const choices = page.getByTestId('dh-mode-choices').getByRole('button')
      await inside(choices.first(), 'hero draft card')
      await choices.first().click()
      const catchup = page.getByTestId('dh-online-recap')
      await inside(catchup, 'catch-up button')
      await catchup.click()
      const modal = page.getByRole('dialog', { name: 'Expedition recap' })
      await inside(modal, 'recap dialog')
      await modal.getByText('While you were away').waitFor()
      await page.screenshot({ path: path.join(out, width + '-recap.png') })
      await modal.getByRole('button', { name: 'Close' }).click()
      await modal.waitFor({ state: 'hidden' })
      await inside(
        page.getByRole('button', { name: 'Deck / tiers' }),
        'deck inspection',
      )
      await page.getByRole('button', { name: 'Deck / tiers' }).click()
      await inside(
        page.locator('.deck-gallery .game-card').first(),
        'collection card',
      )
      await page.locator('.deck-gallery .game-card').first().click()
      const tiers = page.getByRole('dialog', { name: 'Card evolutions' })
      await inside(tiers, 'three-tier overlay')
      assert.equal(await tiers.locator('.tier-card').count(), 3)
      await page.screenshot({ path: path.join(out, width + '-tiers.png') })
      await tiers.getByRole('button', { name: 'Close' }).click()
      await tiers.waitFor({ state: 'hidden' })
      await page.goto('https://deepheart.test/?ledger=1')
      const openLedger = page.getByTestId('dh-quests')
      const ledger = page.getByTestId('dh-quest-dialog')
      const victory = page.getByTestId('quest-ever-online-victory')
      const claim = page.getByTestId('quest-claim-ever-online-victory')
      await inside(openLedger, 'quest launcher')
      await openLedger.click()
      await inside(ledger, 'Lantern Ledger')
      await page.waitForFunction(
        () =>
          document
            .querySelector(
              '[data-testid="quest-ever-online-victory"] [role="progressbar"]',
            )
            ?.getAttribute('aria-valuenow') === '3',
      )
      await victory.scrollIntoViewIfNeeded()
      await inside(claim, 'online quest claim')
      await page.screenshot({ path: path.join(out, width + '-ledger.png') })
      await claim.click()
      await page.waitForFunction(
        () =>
          document.querySelector('[data-testid="quest-stars"] strong')
            ?.textContent === '6',
      )
      assert.equal(await claim.isDisabled(), true)
      await page.keyboard.press('Escape')
      await ledger.waitFor({ state: 'hidden' })
      await openLedger.click()
      await ledger.waitFor({ state: 'visible' })
      await page.waitForFunction(
        () =>
          !document
            .querySelector('[data-testid="dh-quest-dialog"]')
            ?.textContent.includes('Checking completed online matches'),
      )
      const snapshot = () =>
        page.evaluate(() =>
          JSON.parse(localStorage.getItem('kr-quests:deepheart')),
        )
      let saved = await snapshot()
      assert.equal(saved.receipts.length, 3)
      assert.equal(saved.evergreen.counts['online-delve-victory'], 3)
      assert.equal(saved.evergreen.counts['online-delve-finished'], 3)
      assert.equal(saved.daily.counts['online-delve-victory'], undefined)
      assert.equal(saved.stars, 6)
      await page.reload()
      await openLedger.click()
      await ledger.waitFor({ state: 'visible' })
      await page.waitForFunction(
        () =>
          !document
            .querySelector('[data-testid="dh-quest-dialog"]')
            ?.textContent.includes('Checking completed online matches'),
      )
      saved = await snapshot()
      assert.equal(saved.receipts.length, 3)
      assert.equal(saved.stars, 6)
      assert.equal(await claim.isDisabled(), true)
      await page.getByTestId('dh-quest-close').click()
      await ledger.waitFor({ state: 'hidden' })
      assert.deepEqual(errors, [])
      results.push({ width, height, passed: true, ledger: true })
    } finally {
      await page.screenshot({ path: path.join(out, width + '-last.png') })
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
  'Deepheart real online board and Lantern Ledger: viewport geometry, draft, recap, tier inspection, receipt deduplication and claim/reload passed at four sizes.',
)
