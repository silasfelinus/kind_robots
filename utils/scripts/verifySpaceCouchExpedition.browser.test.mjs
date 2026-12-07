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
  "const fixtureUser = Number(new URLSearchParams(location.search).get('user') || 1)",
  "window.__fixtureRequest = async (user, url, options = {}) => { const parsed = new URL(url, location.origin); const id = parsed.searchParams.get('id'); if (parsed.pathname.endsWith('/friends')) return [{ id: user === 1 ? 2 : 1, username: 'Fixture friend', avatarImage: null }]; if (!options.body) return id ? service.get(id, user, Number(parsed.searchParams.get('since') ?? 0)) : service.list(user); const body = JSON.parse(options.body); if (body.action === 'create') return service.create('browser-' + ++serial, body.game, user, body.opponents, 42); if (body.action === 'accept') return service.accept(body.id, user); if (body.action === 'start') return service.start(body.id, user); if (body.action === 'command') return service.command(body.id, user, body); if (body.action === 'resign') return service.resign(body.id, user); if (body.action === 'rematch') return service.rematch(body.id, user, 'browser-' + ++serial, 43); throw Error('Unexpected action: ' + body.action) }",
  'window.__matchRequest = (url, options = {}) => window.__sharedRequest ? window.__sharedRequest(fixtureUser, url, options) : window.__fixtureRequest(fixtureUser, url, options)',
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
              ? "export function useUserStore() { return { authenticatedUserId: Number(new URLSearchParams(location.search).get('user') || 1) } }"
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
async function routeFixture(page) {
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
}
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
    await routeFixture(page)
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
      const firstCaptain = await card().getAttribute('data-testid')
      await button('Next choices').click()
      await page.waitForFunction(
        (previous) =>
          document.querySelector('.krh-card')?.getAttribute('data-testid') !==
          previous,
        firstCaptain,
      )
      await inside(card(), 'next captain page')
      assert.notEqual(await card().getAttribute('data-testid'), firstCaptain)
      await button('Previous choices').click()
      await page.waitForFunction(
        (expected) =>
          document.querySelector('.krh-card')?.getAttribute('data-testid') ===
          expected,
        firstCaptain,
      )
      assert.equal(await card().getAttribute('data-testid'), firstCaptain)
      for (const choice of await page.locator('.krh-card').all())
        await inside(choice, 'visible captain choice')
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
  // One persistent fixture service, separate disposable human browser
  // contexts. Close each human context before opening the other.
  const serviceContext = await browser.newContext()
  const servicePage = await serviceContext.newPage()
  await routeFixture(servicePage)
  await servicePage.goto('https://space-couch.test/')
  await servicePage.waitForFunction(() => !!window.__fixtureRequest)
  const transport = (user, url, options = {}) =>
    servicePage.evaluate(
      ({ user, url, options }) => window.__fixtureRequest(user, url, options),
      { user, url, options },
    )
  const endpoint = '/api/online-matches'
  const get = (user, id) => transport(user, endpoint + '?id=' + id)
  const errors = []
  async function player(user, action) {
    const context = await browser.newContext({
      viewport: { width: 1024, height: 768 },
      reducedMotion: 'reduce',
    })
    try {
      const page = await context.newPage()
      page.on('pageerror', (error) => errors.push(error.message))
      await page.exposeFunction('__sharedRequest', transport)
      await routeFixture(page)
      await page.goto('https://space-couch.test/?user=' + user)
      const button = (name) => page.getByRole('button', { name, exact: true })
      await button('Online expedition').click()
      await button('Refresh matches and friends').waitFor()
      return await action(page, button)
    } finally {
      await context.close()
    }
  }
  try {
    const id = await player(1, async (page, button) => {
      await page.getByLabel('Couches').selectOption('3')
      await page.getByLabel('Rival 2').selectOption('2')
      await button('Create expedition').click()
      await page.getByText('2/3 seats ready').waitFor()
      const rows = await transport(1, endpoint)
      assert.equal(rows.length, 1)
      assert.equal(rows[0].status, 'lobby')
      return rows[0].id
    })
    const open = (page) =>
      page
        .getByRole('button', { name: /3 couches.*browser-/ })
        .first()
        .click()
    await player(2, async (page, button) => {
      await open(page)
      await button('Accept invitation').click()
      await page.getByText('3/3 seats ready').waitFor()
    })
    await player(1, async (page, button) => {
      await open(page)
      await button('Launch expedition').click()
      await page.locator('.krh-card').first().waitFor()
    })
    let view = await get(1, id)
    let turns = 0
    let sawRecap = false
    while (view.status === 'playing') {
      assert.ok(++turns <= 26)
      const user = view.board.active === 'seat-0' ? 1 : 2
      assert.ok(['seat-0', 'seat-2'].includes(view.board.active))
      const before = view.revision
      await player(user, async (page, button) => {
        await open(page)
        await page.locator('.expedition-table').waitFor()
        const current = await get(user, id)
        assert.equal(current.turn, 'your-turn')
        assert.equal(current.board.viewer, current.seatId)
        const clue = page.locator('.expedition-clue').filter({
          hasText: 'Secret alien clue:',
        })
        if (current.board.alienClue)
          assert.ok(
            (await clue.textContent()).includes(current.board.alienClue),
          )
        if (await page.locator('.expedition-recap').count()) sawRecap = true
        const cards = page.locator('.krh-card')
        if (current.board.phase === 'outfit') await button('Ship').click()
        await cards.first().click()
        // Wait for the committed revision before destroying the session.
        let after = await get(user, id)
        for (let retry = 0; retry < 100 && after.revision === before; retry++) {
          await new Promise((resolve) => setTimeout(resolve, 50))
          after = await get(user, id)
        }
        assert.ok(after.revision > before)
      })
      view = await get(1, id)
    }
    assert.equal(turns, 26)
    assert.equal(view.status, 'finished')
    assert.equal(view.revision, 39)
    assert.ok(sawRecap && view.result.winners.length)
    for (const user of [1, 2]) {
      await player(user, async (page, button) => {
        await open(page)
        await page.getByText('Expedition complete').waitFor()
        await button('Rematch').waitFor()
        await page.screenshot({
          path: path.join(out, 'mixed-result-' + user + '.png'),
        })
      })
    }
    await player(2, async (page, button) => {
      await open(page)
      await button('Rematch').click()
      await page.getByText('2/3 seats ready').waitFor()
    })
    assert.deepEqual(errors, [])
    results.push({ mixedHuman: true, turns, revision: view.revision })
    console.log(
      'Space Couch mixed-human browser: 26 isolated human turns, 39 total moves and rematch passed.',
    )
  } finally {
    await serviceContext.close()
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
