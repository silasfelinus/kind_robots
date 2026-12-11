import assert from 'node:assert/strict'
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { build } from 'esbuild'
import { compileScript, compileStyle, parse } from '@vue/compiler-sfc'
import postcss from 'postcss'
import tailwindcss from '@tailwindcss/postcss'
import { chromium } from 'playwright'
import sharp from 'sharp'

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..')
const entry = [
  "import { createApp, h } from 'vue'",
  "import { createPinia } from 'pinia'",
  "import Board from '~/components/game-of-captains/space-couch-expedition-board.vue'",
  "import Hand from '~/components/narrative/kr-choice-hand.vue'",
  "import { onlineMatchService } from '~/server/utils/onlineMatchService'",
  "import { SPACE_COUCH_RULES as rules } from '~/utils/gameOfCaptains/multiplayer/expeditionMatch'",
  "import { newLocalExpedition, serializeLocalExpedition } from '~/utils/gameOfCaptains/multiplayer/localExpedition'",
  "import { applyHumanCommand, applyNextCpuCommand } from '~/utils/multiplayer/match'",
  // A real local save where the human couch is outfitting and can add a seat:
  // the human drafts its richer captain and stays home until expand is legal.
  "window.__expandFixture = () => { for (let seed = 1; seed < 500; seed++) { let record = newLocalExpedition('expand-fixture', seed, 'cpu', 2); for (let i = 0; i < 120 && !rules.terminalResult(record.state); i++) { const cpu = applyNextCpuCommand(record, rules); if (cpu?.ok) { record = cpu.record; continue } const legal = rules.legalActions(record.state, 'couch-1'); if (legal.some(a => a.type === 'expand')) return serializeLocalExpedition(record); const command = legal[0].type === 'captain' ? legal[legal.length - 1] : legal.find(a => a.type === 'pass'); const next = applyHumanCommand(record, rules, 1, { matchId: record.config.id, game: record.config.game, expectedRevision: record.revision, requestId: 'x-' + record.revision, command }); if (!next.ok) break; record = next.record } } throw Error('No expand fixture') }",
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
                  ? "import { COUCH_PAINTED_ART_IDS } from '~/utils/gameOfCaptains/paintedArt'; import { COUCH_ALIEN_ART_IDS } from '~/utils/gameOfCaptains/alienPaintings'; const sources = ids => Object.fromEntries(Object.entries(ids).map(([key, id]) => [key, '/fixture-art/' + id + '.webp'])); export function useGameOfCaptainsStore() { return { preferences: { largeText: false, reducedMotion: true }, onboardingArt: sources(COUCH_PAINTED_ART_IDS), alienArtwork: sources(COUCH_ALIEN_ART_IDS), async loadOnboardingArt() {}, async loadAlienArtwork() {} } }"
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

// Real SFC and rules; database artwork uses explicit raster fixtures only.
// This checks runtime bindings, not production delivery (see audit script).
const fixtureRaster = readFileSync(
  path.join(root, 'public/game-of-captains/front/splash.webp'),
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
      if (/^fixture-art\/\d+\.webp$/.test(relative))
        return route.fulfill({
          contentType: 'image/webp',
          body: fixtureRaster,
        })
      return route.fulfill({ status: 404, body: '' })
    }
    return route.fulfill({ status: 404, body: '' })
  })
}
const tile = (page, name) =>
  page.locator('.tour-mode').filter({ hasText: name })
const draft = (page) =>
  page.locator('[data-testid^=space-couch-expedition-draft-]')
const saveKey = 'space-couch-local-expedition-v1'

/**
 * A destination card passes only if its painting decoded AND is what the
 * player sees: the topmost element in the art area is the <img>, and the
 * card's rendered pixels there are not a flat fill. A decoded image hidden
 * behind the card background (the 2026-12-08 blank-card report) fails here.
 */
async function assertDestinationArt(page) {
  await page.mouse.move(1, 1)
  const destinations = page.locator(
    '[data-testid=space-couch-expedition-destination]',
  )
  for (const card of await destinations.all()) {
    const label = (await card.locator('.tour-card-name').textContent()) || '?'
    const picture = card.locator('img')
    assert.equal(await picture.count(), 1, label + ': no painting bound')
    assert.ok(
      await picture.evaluate(async (img) => {
        try {
          await img.decode()
          return img.naturalWidth > 1 && img.naturalHeight > 1
        } catch {
          return false
        }
      }),
      label + ': painting did not decode',
    )
    await assertPaintingVisible(card, label)
  }
}

async function assertPaintingVisible(card, label) {
  await card.scrollIntoViewIfNeeded()
  assert.ok(
    await card.evaluate((el) => {
      const img = el.querySelector('img')
      const box = el.getBoundingClientRect()
      return [
        [0.5, 0.3],
        [0.7, 0.35],
      ].every(
        ([x, y]) =>
          document.elementFromPoint(
            box.left + box.width * x,
            box.top + box.height * y,
          ) === img,
      )
    }),
    label + ': painting is not the visible layer of the card',
  )
  const shot = sharp(await card.screenshot({ animations: 'disabled' }))
  const { width = 0, height = 0 } = await shot.metadata()
  const { channels } = await shot
    .extract({
      left: Math.round(width * 0.1),
      top: Math.round(height * 0.2),
      width: Math.max(1, Math.round(width * 0.8)),
      height: Math.max(1, Math.round(height * 0.25)),
    })
    .stats()
  const spread =
    channels.slice(0, 3).reduce((sum, channel) => sum + channel.stdev, 0) / 3
  assert.ok(
    spread > 8,
    label + ': card art area is a flat fill (' + spread + ')',
  )
}

/** Take one legal turn on the Grand Tour board, whatever the phase. */
async function takeTurn(page) {
  const results = page.locator('[data-testid=space-couch-expedition-results]')
  if (await results.count()) return 'finished'
  if (await draft(page).count()) {
    await draft(page).first().click()
    return 'draft'
  }
  const destination = page.locator(
    '[data-testid=space-couch-expedition-destination]:not([disabled])',
  )
  if (await destination.count()) {
    await assertDestinationArt(page)
    const seat = page.locator(
      '[data-testid=space-couch-expedition-seat]:not([disabled])',
    )
    if (await seat.count()) await seat.first().click()
    await destination.first().click()
    const approach = page.locator(
      '[data-testid=space-couch-expedition-approach]',
    )
    await approach.first().waitFor()
    await approach.first().click()
    return 'encounter'
  }
  const ship = page.locator('[data-testid=space-couch-expedition-ship]')
  if (await ship.count()) {
    // The last chip is "Done outfitting".
    await ship.last().click()
    return 'outfit'
  }
  return null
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
    async function inside(locator, label) {
      // A pointer left over a lifted hand card makes it bob; park it.
      await page.mouse.move(1, height - 1)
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
    const events = () =>
      page.evaluate(
        (key) =>
          JSON.parse(localStorage.getItem(key) ?? '{}').events?.length ?? 0,
        saveKey,
      )
    try {
      await page.goto('https://space-couch.test/')
      // expedition-4: adding a seat seats a free crew member in it.
      await page.evaluate(
        (key) => localStorage.setItem(key, window.__expandFixture()),
        saveKey,
      )
      await page.reload()
      const grow = page
        .locator('[data-testid=space-couch-expedition-ship]')
        .filter({ hasText: 'Add a seat + free' })
      await inside(grow, 'add a seat with free crew')
      const offer = (await grow.textContent()) ?? ''
      const joins = /\+ free (.+?) ·/.exec(offer)?.[1]
      assert.ok(joins, 'free crew member named on the chip: ' + offer)
      assert.ok(
        ((await grow.getAttribute('title')) ?? '').includes('for free'),
        'free crew tooltip',
      )
      const seats = page.locator('[data-testid=space-couch-expedition-seat]')
      const before = await seats.count()
      const seated = await seats.filter({ hasText: joins }).count()
      await page.screenshot({
        path: path.join(out, width + 'x' + height + '-expand-offer.png'),
      })
      await grow.click()
      await page.waitForFunction(
        ([n]) =>
          document.querySelectorAll('[data-testid=space-couch-expedition-seat]')
            .length > n,
        [before],
      )
      assert.equal(await seats.count(), before + 1)
      assert.equal(await seats.filter({ hasText: joins }).count(), seated + 1)
      const newSeat = seats.filter({ hasText: joins }).last()
      await inside(newSeat, 'free crew member in the new seat')
      assert.match(
        (await newSeat.getAttribute('aria-label')) ?? '',
        /fatigue 0 of 2/,
      )
      await page
        .getByText(/added a seat; .+ joined free and sat down/)
        .first()
        .waitFor({ state: 'attached' })
      await page.mouse.move(1, height - 1)
      await page.screenshot({
        path: path.join(out, width + 'x' + height + '-expand-seated.png'),
      })
      await page.evaluate((key) => localStorage.removeItem(key), saveKey)
      await page.reload()
      await inside(tile(page, 'Versus CPU'), 'CPU launcher')
      await inside(tile(page, 'Pass & play'), 'hotseat launcher')
      await inside(tile(page, 'Online'), 'online launcher')
      await page
        .locator('.tour-couch-count')
        .filter({ hasText: '4 couches' })
        .click()
      await tile(page, 'Versus CPU').click()
      // Each couch is dealt two captains to draft from.
      await inside(draft(page).first(), 'captain draft')
      assert.equal(await draft(page).count(), 2)
      for (const choice of await draft(page).all())
        await inside(choice, 'visible captain choice')
      await draft(page).first().click()
      await page.waitForFunction(
        (key) =>
          JSON.parse(localStorage.getItem(key) ?? '{}').events?.length > 0,
        saveKey,
      )
      // First destination: pick crew, a destination and an approach.
      const destination = page.locator(
        '[data-testid=space-couch-expedition-destination]',
      )
      await inside(destination.first(), 'destination card')
      await assertDestinationArt(page)
      await inside(
        page.locator('[data-testid=space-couch-expedition-seat]').first(),
        'couch seat',
      )
      await destination.first().click()
      const approach = page.locator(
        '[data-testid=space-couch-expedition-approach]',
      )
      for (const option of await approach.all())
        await inside(option, 'approach option')
      await page.screenshot({
        path: path.join(out, width + 'x' + height + '-approach.png'),
      })
      await approach.first().click()
      await page
        .locator('[data-testid^=space-couch-expedition-market-]')
        .first()
        .waitFor()
      await inside(
        page.locator('[data-testid^=space-couch-expedition-market-]').first(),
        'outfitting market',
      )
      await inside(
        page.locator('[data-testid=space-couch-expedition-ship]').last(),
        'done outfitting',
      )
      await page.screenshot({
        path: path.join(out, width + 'x' + height + '-cpu.png'),
      })
      const saved = await page.evaluate(
        (key) => localStorage.getItem(key),
        saveKey,
      )
      await page.reload()
      await inside(
        page.locator('[data-testid=space-couch-expedition-ship]').last(),
        'resumed outfitting',
      )
      assert.equal(
        await page.evaluate((key) => localStorage.getItem(key), saveKey),
        saved,
      )
      // Play the CPU match to the podium.
      for (let turn = 0; turn < 60; turn++) {
        const before = await events()
        const step = await takeTurn(page)
        if (step === 'finished') break
        assert.ok(step, 'no legal control on the board')
        await page.waitForFunction(
          ([key, n]) =>
            (JSON.parse(localStorage.getItem(key) ?? '{}').events?.length ??
              0) > n ||
            !!document.querySelector(
              '[data-testid=space-couch-expedition-results]',
            ),
          [saveKey, before],
        )
      }
      await inside(
        page.locator('[data-testid=space-couch-expedition-results]'),
        'podium',
      )
      await page.screenshot({
        path: path.join(out, width + 'x' + height + '-results.png'),
      })
      await button('New expedition').click()
      await page
        .locator('.tour-couch-count')
        .filter({ hasText: '2 couches' })
        .click()
      await tile(page, 'Pass & play').click()
      await inside(button('Reveal my couch'), 'private handoff')
      assert.equal(await draft(page).count(), 0)
      await button('Reveal my couch').click()
      await inside(draft(page).first(), 'hotseat draft')
      await draft(page).first().click()
      await button('Reveal my couch').waitFor()
      assert.equal(await draft(page).count(), 0)
      await page.screenshot({
        path: path.join(out, width + 'x' + height + '-handoff.png'),
      })

      await page.evaluate((key) => localStorage.removeItem(key), saveKey)
      await page.reload()
      await tile(page, 'Online').click()
      await inside(button('Create expedition'), 'create online')
      await button('Create expedition').click()
      await inside(button('Launch expedition'), 'start online')
      await button('Launch expedition').click()
      await inside(draft(page).first(), 'online draft')
      await draft(page).first().click()
      await page
        .locator('[data-testid=space-couch-expedition-destination]')
        .first()
        .waitFor()
      await page.locator('.tour-dispatch-item').last().waitFor()
      await page.screenshot({
        path: path.join(out, width + 'x' + height + '-online.png'),
      })
      await button('Galactic turn inbox').click()
      await page
        .locator('.tour-inbox-row')
        .filter({ hasText: '2 couches' })
        .first()
        .click()
      await inside(
        page
          .locator('[data-testid=space-couch-expedition-destination]')
          .first(),
        'online resumed',
      )
      await button('Resign').click()
      await inside(button('Confirm resignation'), 'resign confirm')
      await button('Confirm resignation').click()
      await page.getByText('This expedition ended by resignation.').waitFor()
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
      await tile(page, 'Online').click()
      await button('Create expedition').waitFor()
      return await action(page, button)
    } finally {
      await context.close()
    }
  }
  const open = (page) =>
    page
      .locator('.tour-inbox-row')
      .filter({ hasText: '3 couches' })
      .first()
      .click()
  try {
    const id = await player(1, async (page, button) => {
      await page
        .locator('.tour-seat-picker')
        .filter({ hasText: 'Couches' })
        .getByRole('button', { name: '3', exact: true })
        .click()
      await page
        .locator('.tour-seat-picker')
        .filter({ hasText: 'Rival 2' })
        .getByRole('button', { name: 'Fixture friend', exact: true })
        .click()
      await button('Create expedition').click()
      await page.getByText('2/3 seats ready').waitFor()
      const rows = await transport(1, endpoint)
      assert.equal(rows.length, 1)
      assert.equal(rows[0].status, 'lobby')
      return rows[0].id
    })
    await player(2, async (page, button) => {
      await open(page)
      await button('Accept invitation').click()
      await page.getByText('3/3 seats ready').waitFor()
    })
    await player(1, async (page, button) => {
      await open(page)
      await button('Launch expedition').click()
      await draft(page).first().waitFor()
    })
    let view = await get(1, id)
    let turns = 0
    let sawRecap = false
    let sawClue = false
    while (view.status === 'playing') {
      assert.ok(++turns <= 120, 'mixed match did not finish')
      const user = view.board.active === 'seat-0' ? 1 : 2
      assert.ok(['seat-0', 'seat-2'].includes(view.board.active))
      const before = view.revision
      await player(user, async (page) => {
        await open(page)
        await page.locator('.tour-stage').waitFor()
        const current = await get(user, id)
        assert.equal(current.turn, 'your-turn')
        assert.equal(current.board.viewer, current.seatId)
        if (current.board.alienHint) {
          const clue = await page.locator('.tour-clue').textContent()
          assert.ok(clue.includes(current.board.alienHint))
          sawClue = true
        }
        if (await page.locator('.tour-dispatch-item').count()) sawRecap = true
        assert.ok(await takeTurn(page), 'no legal control for ' + user)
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
    assert.equal(view.status, 'finished')
    assert.ok(sawRecap && sawClue && view.result.winners.length)
    for (const user of [1, 2]) {
      await player(user, async (page, button) => {
        await open(page)
        await page
          .locator('[data-testid=space-couch-expedition-results]')
          .waitFor()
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
      `Space Couch mixed-human browser: ${turns} isolated human turns, ${view.revision} total moves and rematch passed.`,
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
  'Space Couch Grand Tour viewport acceptance: local CPU to the podium, private hotseat and online lifecycle at four sizes.',
)
