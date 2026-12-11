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
  "import Collection from '~/components/checkmate-chaos/checkmate-chaos-collection.vue'",
  "const user = reactive({ authenticatedUserId: Number(sessionStorage.getItem('fixture-user') || 21), isAdmin: true, async initialize() {} })",
  'window.__user = user',
  "window.__switch = id => { sessionStorage.setItem('fixture-user', String(id)); user.authenticatedUserId = id; user.isAdmin = id !== 10 }",
  "window.__request = async (url, options = {}) => { const response = await fetch(url, { ...options, headers: { 'content-type': 'application/json', 'x-fixture-user': String(user.authenticatedUserId) } }); return response.json() }",
  "createApp({ render: () => h('main', { class: 'flex h-full min-h-0 flex-col overflow-hidden' }, [h(Collection)]) }).use(createPinia()).mount('#app')",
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
      name: 'checkmate-collection-browser',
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
              : 'export async function performFetch(url, options = {}) { try { return await window.__request(url, options) } catch (error) { return { success: false, message: error.message } } }',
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
    '@source "./components/checkmate-chaos/checkmate-chaos-collection.vue";\n' +
    '@plugin "daisyui";\n',
  { from: path.join(root, 'checkmate-collection-browser.css') },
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
const out = 'test-results/checkmate-collection'
mkdirSync(out, { recursive: true })
// Compile the actual server collection transaction service for Node, not
// the browser. Only the authenticated identity and account table are fixtures.
const serverFile = path.resolve(out, 'collection-service.mjs')
await build({
  stdin: {
    contents:
      "export { executeCollectionCommand, loadCollection, collectionView, parseCollectionRequest } from './server/utils/checkmateChaosCollection'; export { COLLECTION_CARDS } from './utils/checkmateChaos/collection'",
    resolveDir: root,
    loader: 'ts',
  },
  bundle: true,
  platform: 'node',
  format: 'esm',
  packages: 'external',
  // Nuxt's generated tsconfig maps h3 to a path, which bypasses
  // packages: 'external' and inlines CJS h3 into this ESM bundle.
  external: ['h3'],
  outfile: serverFile,
})
const {
  executeCollectionCommand,
  loadCollection,
  collectionView,
  parseCollectionRequest,
  COLLECTION_CARDS,
} = await import(new URL('file://' + serverFile).href)
const browser = await chromium.launch({ args: ['--no-sandbox'] })
const results = []
try {
  for (const [width, height] of [
    [390, 844],
    [844, 390],
    [768, 1024],
    [1440, 900],
  ]) {
    const rows = new Map()
    const key = (user, slug) => user + ':' + slug
    const table = {
      async findUnique({ where }) {
        const { userId, gameSlug } = where.userId_gameSlug
        return rows.get(key(userId, gameSlug)) ?? null
      },
      async create({ data }) {
        const id = key(data.userId, data.gameSlug)
        if (rows.has(id))
          throw Object.assign(new Error('Duplicate'), { code: 'P2002' })
        rows.set(id, {
          payload: data.payload,
          revision: 0,
          updatedAt: new Date(),
        })
      },
      async updateMany({ where, data }) {
        const id = key(where.userId, where.gameSlug)
        const row = rows.get(id)
        if (!row || row.revision !== where.revision) return { count: 0 }
        rows.set(id, {
          payload: data.payload,
          revision: row.revision + 1,
          updatedAt: new Date(),
        })
        return { count: 1 }
      },
    }
    const context = await browser.newContext({
      viewport: { width, height },
      reducedMotion: 'reduce',
    })
    const page = await context.newPage()
    const errors = []
    page.on('pageerror', (error) => errors.push(error.message))
    let loseReceipt = true
    const requests = []
    await page.route('https://checkmate.test/**', async (route) => {
      const request = route.request()
      const url = new URL(request.url())
      if (request.resourceType() === 'document')
        return route.fulfill({ contentType: 'text/html', body: html })
      if (request.resourceType() === 'image')
        return route.fulfill({ contentType: 'image/png', body: fixture })
      const user = Number(request.headers()['x-fixture-user'])
      const reply = (payload) =>
        route.fulfill({
          contentType: 'application/json',
          body: JSON.stringify(payload),
        })
      if (url.pathname.endsWith('/preview-art'))
        return reply({
          success: true,
          data: Object.fromEntries(
            COLLECTION_CARDS.map((card) => [
              card.artPath,
              '/fixture-art/' + user + '/' + card.id + '.png',
            ]),
          ),
        })
      if (!url.pathname.endsWith('/collection'))
        return route.fulfill({ status: 404, body: '' })
      try {
        if (request.method() !== 'POST')
          return reply({
            success: true,
            data: collectionView(await loadCollection(table, user)),
          })
        const input = parseCollectionRequest(request.postDataJSON())
        requests.push({ user, input })
        const data = await executeCollectionCommand(table, user, input, () => 0)
        // Commit once, then drop the response. The real store must recover the
        // original request ID after a reload without charging another pack.
        if (input.command.kind === 'open' && loseReceipt) {
          loseReceipt = false
          return route.abort('failed')
        }
        return reply({ success: true, data })
      } catch (error) {
        return reply({
          success: false,
          status: error.statusCode ?? 500,
          message: error.message,
        })
      }
    })
    try {
      await page.goto('https://checkmate.test/')
      await page.getByText('100 coins', { exact: true }).waitFor()
      await page.getByRole('button', { name: 'Packs', exact: true }).click()
      await page.getByRole('button', { name: /Open booster/ }).click()
      await page.getByRole('button', { name: 'Recover transaction' }).waitFor()
      await page
        .getByText('Result uncertain. Retry the same request to recover it.')
        .waitFor()
      const committed = await loadCollection(table, 21)
      assert.equal(committed.state.coins, 0)
      assert.equal(committed.state.revision, 1)
      await page.reload()
      await page.getByRole('button', { name: 'Recover transaction' }).click()
      const reveal = page.getByTestId('chaos-booster-reveal')
      await reveal.waitFor()
      assert.equal(await reveal.locator('article').count(), 5)
      assert.equal(
        await reveal.getByText('New card', { exact: true }).count(),
        1,
      )
      assert.equal(
        await reveal.getByText('Duplicate', { exact: true }).count(),
        4,
      )
      assert.equal(requests[0].input.requestId, requests[1].input.requestId)
      assert.deepEqual(await loadCollection(table, 21), committed)
      await page.screenshot({
        path: path.join(out, width + 'x' + height + '-recovered.png'),
      })
      await page
        .getByRole('button', { name: 'Collection', exact: true })
        .click()
      await page.getByLabel('Filter ownership').selectOption('duplicates')
      const sell = page.getByRole('button', { name: /Sell 1/ }).first()
      await sell.click()
      await page.getByText(/Sold for/).waitFor()
      assert.equal((await loadCollection(table, 21)).state.revision, 2)
      await page
        .getByRole('button', { name: 'Achievements', exact: true })
        .click()
      const achievements = page.getByTestId('chaos-achievements')
      await achievements.waitFor()
      assert.equal(await achievements.locator('article').count(), 21)
      const firstAward = page.getByTestId('chaos-award-booster-beginner')
      await firstAward
        .getByRole('button', { name: '+25 coins', exact: true })
        .click()
      await firstAward
        .getByRole('button', { name: 'Claimed', exact: true })
        .waitFor()
      assert.equal((await loadCollection(table, 21)).state.revision, 3)
      assert.deepEqual((await loadCollection(table, 21)).claimedAwards, [
        'booster-beginner',
      ])
      assert.equal(await firstAward.getByRole('button').isDisabled(), true)
      await page.getByRole('button', { name: 'Quests', exact: true }).click()
      const quests = page.getByTestId('chaos-quests')
      await quests.waitFor()
      assert.equal(await quests.locator('article').count(), 7)
      // Pin the claimable quest by index: a has-enabled-button filter would
      // re-resolve to a different article once the claim disables it.
      const questArticles = quests.locator('article')
      let dailyIndex = -1
      for (let i = 0; i < (await questArticles.count()); i++) {
        if (
          (await questArticles
            .nth(i)
            .locator('button:not([disabled])')
            .count()) > 0
        ) {
          dailyIndex = i
          break
        }
      }
      assert.notEqual(dailyIndex, -1, 'expected a claimable daily quest')
      const daily = questArticles.nth(dailyIndex)
      const rewardButton = daily.getByRole('button', { name: /\+\d+ coins/ })
      const rewardMatch = (await rewardButton.innerText()).match(/\d+/)
      assert.ok(rewardMatch, 'quest reward button should show a coin amount')
      const reward = Number(rewardMatch?.[0] ?? Number.NaN)
      const beforeQuest = await loadCollection(table, 21)
      await rewardButton.click()
      await daily
        .getByRole('button', { name: 'Claimed', exact: true })
        .waitFor()
      assert.equal(
        (await loadCollection(table, 21)).state.coins,
        beforeQuest.state.coins + reward,
      )
      await quests.getByRole('button', { name: /^weekly$/i }).click()
      assert.equal(await quests.locator('article').count(), 6)
      await quests.getByRole('button', { name: /^evergreen$/i }).click()
      assert.equal(await quests.locator('article').count(), 11)
      await page.getByRole('button', { name: 'Packs', exact: true }).click()
      assert.equal(await reveal.locator('article').count(), 5)
      await page.evaluate(() => window.__switch(22))
      await page.getByText('100 coins', { exact: true }).waitFor()
      assert.equal(await reveal.count(), 0)
      assert.equal((await loadCollection(table, 22)).state.revision, 0)
      await page.evaluate(() => window.__switch(10))
      await page.getByText('Sign in to collect cards.').waitFor()
      assert.equal(
        await page.getByRole('button', { name: /Open booster/ }).isDisabled(),
        true,
      )
      assert.equal(await reveal.count(), 0)
      assert.equal(
        await page.evaluate(
          () => document.documentElement.scrollWidth <= innerWidth + 1,
        ),
        true,
      )
      assert.deepEqual(errors, [])
      results.push({ width, height, recovered: true, accountIsolation: true })
      console.log(
        width +
          'x' +
          height +
          ': real collection service, lost receipt recovery, duplicate sale and account isolation',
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
