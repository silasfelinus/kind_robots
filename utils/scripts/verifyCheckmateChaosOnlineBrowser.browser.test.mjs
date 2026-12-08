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
  "import { createApp, h, reactive, ref } from 'vue'",
  "import { createPinia } from 'pinia'",
  "import Online from '~/components/checkmate-chaos/checkmate-chaos-online-draft.vue'",
  "import Invite from '~/pages/checkmate-chaos-invite/[id].vue'",
  "import Hand from '~/components/narrative/kr-choice-hand.vue'",
  "import { onlineMatchService } from '~/server/utils/onlineMatchService'",
  "import { ONLINE_CONSTRUCTED_RULES as rules } from '~/utils/checkmateChaos/onlineDraft'",
  "import { CARDS, STARTER_DECKS } from '~/utils/checkmateChaos/cards'",
  "import { createCollection } from '~/utils/checkmateChaos/collection'",
  "import { savedDeckCards } from '~/utils/checkmateChaos/deckBuilder'",
  "import { parseMatchRequest } from '~/server/utils/onlineMatchRequest'",
  'const user = reactive({ authenticatedUserId: 21, isAdmin: true, async initialize() {} })',
  'window.__user = user',
  "const route = reactive({ params: { id: 'browser-match' }, fullPath: '/checkmate-chaos-invite/browser-match' })",
  'window.definePageMeta = () => {}; window.useHead = () => {}; window.useRoute = () => route',
  'const invited = ref(false)',
  'window.__switch = (id, invite) => { user.authenticatedUserId = id; user.isAdmin = id === 21; invited.value = invite }',
  'const rows = new Map()',
  "const store = { async create(match) { rows.set(match.id, { revision: 0, match: structuredClone(match) }) }, async get(id) { return structuredClone(rows.get(id) ?? null) }, async compareAndSwap(id, revision, match) { if (rows.get(id)?.revision !== revision) return false; rows.set(id, { revision: revision + 1, match: structuredClone(match) }); return true }, async list(userId) { return [...rows.values()].filter(row => row.match.config.seats.some(seat => seat.kind === 'human' && seat.userId === userId)).map(row => structuredClone(row)) } }",
  'const snapshots = { 21: { state: createCollection(), decks: { owner_preset: [...STARTER_DECKS[0].cards] }, claimedAwards: [] }, 22: { state: createCollection(), decks: { friend_preset: [...STARTER_DECKS[1].cards] }, claimedAwards: [] } }',
  "const service = onlineMatchService(store, game => game === rules.game ? rules : null, async (id, selection) => { const snapshot = snapshots[id]; const cards = selection.kind === 'saved' && snapshot ? savedDeckCards(snapshot.state, snapshot.decks, selection.id) : selection.kind === 'starter' ? STARTER_DECKS.find(deck => deck.id === selection.id)?.cards : null; if (!cards) throw Error('Deck unavailable'); return [...cards] })",
  "window.__readMatch = id => service.get('browser-match', id)",
  "window.__request = async (url, options = {}) => { const actor = user.authenticatedUserId; const parsed = new URL(url, location.origin); const id = parsed.searchParams.get('id'); if (parsed.pathname.endsWith('/friends')) return actor === 21 ? [{ id: 22, username: 'Friend' }] : []; if (parsed.pathname.endsWith('/collection')) return snapshots[actor]; if (parsed.pathname.endsWith('/preview-art')) { if (actor !== 21) throw Error('Forbidden'); return {} } if (parsed.pathname.endsWith('/match-art')) { await service.get(id, actor); return Object.fromEntries(CARDS.map(card => [card.artPath, '/fixture-art/' + actor + '/' + card.id + '.png'])) } if (!options.body) return id ? service.get(id, actor, Number(parsed.searchParams.get('since') ?? 0)) : service.list(actor); const body = parseMatchRequest(JSON.parse(options.body)); if (!body) throw Error('Bad request'); if (body.action === 'create') { if (actor !== 21) throw Error('Forbidden'); return service.create('browser-match', body.game, actor, body.opponents, 42) } if (body.action === 'select-deck') return service.selectDeck(body.id, actor, body.selection); if (body.action === 'accept') return service.accept(body.id, actor); if (body.action === 'start') return service.start(body.id, actor); if (body.action === 'command') return service.command(body.id, actor, body); throw Error('Unexpected action: ' + body.action) }",
  "const app = createApp({ render: () => h('main', { class: 'flex h-full min-h-0 flex-col overflow-hidden' }, [invited.value ? h(Invite) : h(Online, { key: user.authenticatedUserId, constructed: true })]) })",
  'app.use(createPinia())',
  "app.component('KrChoiceHand', Hand)",
  "app.component('CheckmateChaosOnlineDraft', Online)",
  "app.component('HeaderPageBar', { setup: (_, { slots }) => () => h('header', slots.default?.()) })",
  "app.component('NuxtLink', { setup: (_, { slots }) => () => h('a', slots.default?.()) })",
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
      name: 'checkmate-online-browser',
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
    '@source "./components/checkmate-chaos/checkmate-chaos-online-draft.vue";\n' +
    '@source "./components/narrative/kr-choice-hand.vue";\n' +
    '@source "./pages/checkmate-chaos-invite";\n' +
    '@plugin "daisyui";\n',
  { from: path.join(root, 'checkmate-online-browser.css') },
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
const out = 'test-results/checkmate-online'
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
      const board = page.locator('.board')
      await board.waitFor({ state: 'visible' })
      const box = await board.boundingBox()
      assert.ok(
        box && box.width >= 180 && Math.abs(box.width - box.height) <= 2,
        'playable square online board',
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
    const switchAccount = (id, invite) =>
      page.evaluate(({ id, invite }) => window.__switch(id, invite), {
        id,
        invite,
      })
    async function selectDeck(id) {
      await page.getByLabel('Your deck').selectOption('saved:' + id)
      await page.getByRole('button', { name: 'Confirm deck' }).click()
      await page.getByText('Selected: ' + id, { exact: false }).waitFor()
    }
    async function move(from, to) {
      await page
        .getByRole('button', { name: new RegExp('^' + from + ' ') })
        .click()
      await page
        .getByRole('button', { name: new RegExp('^' + to + ' ') })
        .click()
      await page
        .getByRole('button', { name: 'Confirm ' + from + ' → ' + to })
        .click()
    }
    async function verifyArt(actor) {
      const cards = page.locator('aside img')
      await page.waitForFunction((actor) => {
        const cards = [...document.querySelectorAll('aside img')]
        return (
          cards.length === 3 &&
          cards.every(
            (img) =>
              img
                .getAttribute('src')
                ?.startsWith('/fixture-art/' + actor + '/') &&
              img.complete &&
              img.naturalWidth > 0,
          )
        )
      }, actor)
      assert.equal(await cards.count(), 3)
    }
    try {
      await page.goto('https://checkmate.test/')
      await page.getByLabel('Opponent').selectOption('22')
      await page.getByRole('button', { name: 'Create private match' }).click()
      await page.getByText('Private invitation', { exact: true }).waitFor()
      assert.ok(
        (
          await page
            .getByLabel('Invitation link', { exact: false })
            .inputValue()
        ).endsWith('/checkmate-chaos-invite/browser-match'),
      )
      await selectDeck('owner_preset')
      assert.equal(
        await page.getByRole('button', { name: 'Start battle' }).isDisabled(),
        true,
      )
      await switchAccount(10, true)
      await page
        .getByText('Sign in with the account that received this invitation.')
        .waitFor()
      await switchAccount(23, true)
      await page
        .getByText('No invitation available for this account.')
        .waitFor()
      await switchAccount(22, true)
      await page.getByRole('button', { name: 'Accept', exact: true }).click()
      await selectDeck('friend_preset')
      assert.equal(
        await page
          .getByText('Selected: owner_preset', { exact: false })
          .count(),
        0,
      )
      await page.getByText('Both decks ready', { exact: false }).waitFor()
      await page.screenshot({
        path: path.join(out, width + 'x' + height + '-friend-lobby.png'),
      })
      await switchAccount(21, true)
      await page.getByRole('button', { name: 'Start battle' }).click()
      await fitBoard()
      await verifyArt(21)
      await move('e2', 'e4')
      await page
        .getByText('White · Waiting for opponent', { exact: true })
        .waitFor()
      await page.screenshot({
        path: path.join(out, width + 'x' + height + '-white.png'),
      })
      await switchAccount(22, true)
      await fitBoard()
      await verifyArt(22)
      await page.getByText('Black · Your turn', { exact: true }).waitFor()
      await move('e7', 'e5')
      await page
        .getByText('Black · Waiting for opponent', { exact: true })
        .waitFor()
      const view = await page.evaluate(() => window.__readMatch(22))
      assert.equal(view.revision, 2)
      assert.equal(view.board.phase, 'battle')
      assert.equal(view.board.match.hand.length, 3)
      await page.screenshot({
        path: path.join(out, width + 'x' + height + '-black.png'),
      })
      await switchAccount(23, true)
      await page
        .getByText('No invitation available for this account.')
        .waitFor()
      assert.equal(await page.locator('aside img').count(), 0)
      assert.deepEqual(errors, [])
      results.push({
        width,
        height,
        accepted: true,
        moves: 2,
        accountIsolation: true,
      })
      console.log(
        width +
          'x' +
          height +
          ': constructed invite, saved decks, both seats, art and account isolation',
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
