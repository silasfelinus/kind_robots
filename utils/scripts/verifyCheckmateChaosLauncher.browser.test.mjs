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
  "import CardReview from '~/components/checkmate-chaos/checkmate-chaos-card-review.vue'",
  "import { useCheckmateChaosPreviewStore } from '~/stores/checkmateChaosPreview'",
  "import { useCheckmateChaosSoundStore } from '~/stores/checkmateChaosSound'",
  "import { STARTER_DECKS } from '~/utils/checkmateChaos/cards'",
  "import { useCheckmateChaosConstructedPreviewStore } from '~/stores/checkmateChaosConstructedPreview'",
  "import { constructedTurns } from '~/utils/checkmateChaos/constructedMatch'",
  "import { applySoloRunCommand } from '~/utils/checkmateChaos/roguelite'",
  "import { squareName } from '~/utils/chessweeper/chessEngine'",
  "const guestFixture = new URLSearchParams(location.search).has('guest-fixture')",
  'const user = reactive({ authenticatedUserId: guestFixture ? 10 : 21, isAdmin: !guestFixture, async initialize() {} })',
  'window.__user = user',
  'window.__guestRequests = []',
  "window.__request = async (url, options = {}) => { if (guestFixture) window.__guestRequests.push(url); if (url.endsWith('/preview-art')) return { '/images/checkmate-chaos/splash.webp': '/fixture-art/valid.png', '/images/checkmate-chaos/icon.webp': '/fixture-art/broken.png' }; if (url.endsWith('/collection')) { const response = await fetch('/fixture-collection', { ...options, headers: { 'content-type': 'application/json', 'x-fixture-user': String(user.authenticatedUserId) } }); const data = await response.json(); if (!response.ok) throw Object.assign(Error(data.message), { status: response.status }); return data }; if (url.endsWith('/admin-review')) { const response = await fetch('/fixture-review', { ...options, headers: { 'content-type': 'application/json', 'x-fixture-user': String(user.authenticatedUserId) } }); const data = await response.json(); if (!response.ok) throw Object.assign(Error(data.message), { status: response.status }); return data }; if (url.includes('/game-saves/')) { const response = await fetch('/fixture-save', { ...options, headers: { 'content-type': 'application/json', 'x-fixture-user': String(user.authenticatedUserId) } }); const data = await response.json(); if (!response.ok) throw Object.assign(Error(data.message), { status: response.status }); return data }; return [] }",
  'const pinia = createPinia()',
  "const app = createApp(guestFixture ? { render: () => h('main', { class: 'flex h-full min-h-0 flex-col overflow-hidden' }, [h(Constructed)]) } : Launcher)",
  'app.use(pinia)',
  "app.component('KrChoiceHand', Hand)",
  "app.component('CheckmateChaosConstructedPreview', Constructed)",
  "app.component('CheckmateChaosDraft', Draft)",
  "app.component('CheckmateChaosOnlineDraft', Online)",
  "app.component('CheckmateChaosCollection', Collection)",
  "app.component('CheckmateChaosDeckBuilder', Decks)",
  "app.component('CheckmateChaosStoryConsole', Story)",
  "app.component('CheckmateChaosCardReview', CardReview)",
  "app.component('HeaderPageBar', { setup: (_, { slots }) => () => h('header', { class: 'flex shrink-0 items-center p-2' }, slots.default?.()) })",
  "app.component('GameHeaderPin', { render: () => h('span', 'Header pin fixture') })",
  'const constructed = useCheckmateChaosConstructedPreviewStore(pinia)',
  'const classic = useCheckmateChaosPreviewStore(pinia)',
  'const sound = useCheckmateChaosSoundStore(pinia)',
  'window.__musicActive = () => sound.musicActive',
  'window.__musicStatus = () => sound.musicStatus()',
  "if (guestFixture) { constructed.restoreLocal(); classic.restoreLocal(); window.__guestMode = mode => constructed.openMode(mode); window.__guestStarter = () => { constructed.savedWhiteDeck = 'foreign'; constructed.savedBlackDeck = 'foreign'; constructed.useDraft = true }; window.__guestClassic = mode => { classic.start(mode); classic.select(100); classic.select(68); return classic.handoff }; window.__guestClassicState = () => ({ mode: classic.mode, handoff: classic.handoff, turn: classic.game?.position.t }); window.__guestDecks = () => STARTER_DECKS.map(deck => deck.cards) }",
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
              : 'export async function performFetch(url, options = {}) { try { return { success: true, data: await window.__request(url, options) } } catch (error) { return { success: false, status: error.status, message: error.message } } }',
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
// The browser uses the real shared account CAS implementation against an
// isolated in-memory table. The fixture supplies authentication only.
const serviceBundle = await build({
  stdin: {
    contents:
      "export { readAccountSave, writeAccountSave } from './server/utils/gameSaves'; export { parseGameSave } from './utils/gameSaves/envelope'; export { gameSaveBySlug, gameSaveAccountSlug } from './utils/gameSaves/registry'; export { listCardReviews, writeCardReview } from './server/utils/checkmateChaosReview'; export { loadCollection, collectionView, executeCollectionCommand, parseCollectionRequest } from './server/utils/checkmateChaosCollection'; export { COLLECTION_CARDS } from './utils/checkmateChaos/collection'",
    resolveDir: root,
    loader: 'ts',
  },
  bundle: true,
  platform: 'node',
  format: 'esm',
  banner: {
    js: "import { createRequire } from 'node:module'; const require = createRequire(process.cwd() + '/package.json');",
  },
  write: false,
})
const {
  readAccountSave,
  writeAccountSave,
  parseGameSave,
  gameSaveBySlug,
  gameSaveAccountSlug,
  listCardReviews,
  writeCardReview,
  loadCollection,
  collectionView,
  executeCollectionCommand,
  parseCollectionRequest,
  COLLECTION_CARDS,
} = await import(
  'data:text/javascript;base64,' +
    Buffer.from(serviceBundle.outputFiles[0].text).toString('base64')
)
const spec = gameSaveBySlug('checkmate-chaos')
const slug = gameSaveAccountSlug(spec.slug)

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
    const rows = new Map()
    const rowKey = (user, game) => user + ':' + game
    const table = {
      async findUnique({ where }) {
        const { userId, gameSlug } = where.userId_gameSlug
        return rows.get(rowKey(userId, gameSlug)) ?? null
      },
      async create({ data }) {
        const key = rowKey(data.userId, data.gameSlug)
        if (rows.has(key))
          throw Object.assign(Error('Duplicate'), { code: 'P2002' })
        rows.set(key, {
          payload: data.payload,
          revision: 0,
          updatedAt: new Date(),
        })
      },
      async updateMany({ where, data }) {
        const key = rowKey(where.userId, where.gameSlug)
        const row = rows.get(key)
        if (!row || row.revision !== where.revision) return { count: 0 }
        rows.set(key, {
          payload: data.payload,
          revision: row.revision + data.revision.increment,
          updatedAt: new Date(),
        })
        return { count: 1 }
      },
    }
    // Real production review service, isolated serializable table and
    // explicit fake identities. No production Todo or credentials are used.
    const reviewRows = [
      {
        id: 99,
        userId: 22,
        category: 'AGENT',
        title: '[Checkmate Chaos review] pawn-parade · unrelated account',
        status: 'OPEN',
      },
    ]
    let reviewConflict = true
    const reviewDb = {
      todo: {
        async findMany({ where }) {
          assert.equal(where.userId, 1)
          return reviewRows.filter(
            (row) =>
              row.userId === where.userId &&
              row.category === where.category &&
              row.title.startsWith(where.title.startsWith),
          )
        },
        async findFirst({ where }) {
          assert.equal(where.userId, 1)
          return (
            reviewRows.find(
              (row) =>
                row.userId === where.userId &&
                row.category === where.category &&
                row.title === where.title,
            ) ?? null
          )
        },
        async create({ data }) {
          assert.equal(data.userId, 1)
          assert.equal(data.category, 'AGENT')
          const row = { ...data, id: reviewRows.length + 100 }
          reviewRows.push(row)
          return { id: row.id, status: row.status }
        },
      },
      user: {
        async findUnique({ where }) {
          return where.id === 1 ? { id: 1, isActive: true } : null
        },
      },
      async $transaction(operation, options) {
        assert.equal(options.isolationLevel, 'Serializable')
        if (reviewConflict) {
          reviewConflict = false
          throw Object.assign(Error('Fixture conflict'), { code: 'P2034' })
        }
        return operation(reviewDb)
      },
    }
    let loseBoosterReply = true
    const economyRequests = []
    await page.route('https://checkmate.test/**', async (route) => {
      const request = route.request()
      const pathname = new URL(request.url()).pathname
      if (
        /^\/chessweeper\/music\/(sugar|ashen|jackpot)-(stage|finale)\.wav$/.test(
          pathname,
        )
      )
        return route.fulfill({
          contentType: 'audio/wav',
          body: readFileSync(path.join(root, 'public', pathname.slice(1))),
        })
      if (
        /^\/images\/chessweeper\/(ashen|sugarbomb|jackpot)-(board|piece-atlas)\.webp$/.test(
          pathname,
        )
      )
        return route.fulfill({
          contentType: 'image/svg+xml',
          body: '<svg xmlns="http://www.w3.org/2000/svg" width="900" height="600"><rect width="900" height="600" fill="#999"/></svg>',
        })
      if (pathname === '/fixture-art/broken.png')
        return route.fulfill({ contentType: 'image/png', body: 'not an image' })
      if (new URL(request.url()).pathname === '/fixture-review') {
        const id = Number(request.headers()['x-fixture-user'])
        const auth = {
          isAdmin: id === 21 || id === 22,
          user: { id, isGuest: id === 10 },
        }
        const respond = (status, data) =>
          route.fulfill({
            status,
            contentType: 'application/json',
            body: JSON.stringify(data),
          })
        try {
          const result =
            request.method() === 'POST'
              ? await writeCardReview(reviewDb, auth, request.postDataJSON())
              : await listCardReviews(reviewDb, auth)
          return respond(200, result)
        } catch (error) {
          return respond(error.statusCode ?? 500, {
            message: error.statusMessage ?? error.message,
          })
        }
      }
      if (pathname === '/fixture-collection') {
        const actor = Number(request.headers()['x-fixture-user'])
        const respond = (status, data) =>
          route.fulfill({
            status,
            contentType: 'application/json',
            body: JSON.stringify(data),
          })
        if (![21, 22].includes(actor))
          return respond(401, { message: 'Sign in first' })
        try {
          if (request.method() !== 'POST')
            return respond(
              200,
              collectionView(await loadCollection(table, actor)),
            )
          const input = parseCollectionRequest(request.postDataJSON())
          economyRequests.push({ actor, input })
          // Deterministic real service: five copies of the first common
          // expansion card. Lose only the first committed booster response.
          const data = await executeCollectionCommand(
            table,
            actor,
            input,
            () => 0,
          )
          if (input.command.kind === 'open' && loseBoosterReply) {
            loseBoosterReply = false
            return respond(503, { message: 'Committed response lost' })
          }
          return respond(200, data)
        } catch (error) {
          return respond(error.statusCode ?? 500, {
            message: error.statusMessage ?? error.message,
          })
        }
      }
      if (new URL(request.url()).pathname === '/fixture-save') {
        const actor = Number(request.headers()['x-fixture-user'])
        const respond = (status, data) =>
          route.fulfill({
            status,
            contentType: 'application/json',
            body: JSON.stringify(data),
          })
        if (![21, 22].includes(actor))
          return respond(401, { message: 'Sign in first' })
        if (request.method() === 'PUT') {
          const { save, expectedRevision } = request.postDataJSON()
          const payload = JSON.stringify(parseGameSave(spec, save))
          const written = await writeAccountSave(
            table,
            actor,
            slug,
            payload,
            expectedRevision,
          )
          return written.ok
            ? respond(200, { revision: written.revision })
            : respond(409, { message: 'Conflict' })
        }
        const row = await readAccountSave(table, actor, slug)
        return respond(200, {
          save: row ? JSON.parse(row.payload) : null,
          revision: row?.revision ?? null,
        })
      }
      return route.fulfill(
        request.resourceType() === 'document'
          ? { contentType: 'text/html', body: html }
          : request.resourceType() === 'image'
            ? { contentType: 'image/png', body: fixture }
            : { status: 404, body: '' },
      )
    })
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
      await page.reload()
      await button('Continue').click()
      await page.getByText('Pass to Black', { exact: true }).waitFor()
      assert.equal(await page.locator('.chaos-board').count(), 0)
      await button('Ready').click()
      await boardFits('.chaos-board')
      await back()
      await button('Continue').click()
      await page.getByText('Black to move', { exact: true }).waitFor()
      // Finish the resumed game through real local handoffs and board rotation.
      assert.match(
        await page
          .locator('.chaos-board button')
          .first()
          .getAttribute('aria-label'),
        /^h1 /,
      )
      for (const [from, to, next] of [
        ['e7', 'e5', 'White'],
        ['f1', 'c4', 'Black'],
        ['b8', 'c6', 'White'],
        ['d1', 'h5', 'Black'],
        ['g8', 'f6', 'White'],
      ]) {
        await move(from, to)
        await page.getByText('Pass to ' + next, { exact: true }).waitFor()
        assert.equal(await page.locator('.chaos-board').count(), 0)
        await button('Ready').click()
        await boardFits('.chaos-board')
        assert.match(
          await page
            .locator('.chaos-board button')
            .first()
            .getAttribute('aria-label'),
          next === 'Black' ? /^h1 / : /^a8 /,
        )
      }
      await move('h5', 'f7')
      await page.getByText('White wins', { exact: true }).waitFor()
      assert.equal(
        await page.locator('.chaos-board button:disabled').count(),
        64,
      )
      await page.reload()
      await button('Continue').click()
      await page.getByText('White wins', { exact: true }).waitFor()
      assert.equal(
        await page.locator('.chaos-board button:disabled').count(),
        64,
      )
      await page.screenshot({
        path: path.join(out, width + 'x' + height + '-local-checkmate.png'),
      })
      await back()
      await mode('960').click()
      await page.getByLabel('960 position').fill('514')
      await button('Start match').click()
      await boardFits('.chaos-board')
      // Position 514 is BRNQKBNR, not orthodox position 518.
      assert.equal(
        await page.getByRole('button', { name: 'a1 B', exact: true }).count(),
        1,
      )
      assert.equal(
        await page.getByRole('button', { name: 'b1 R', exact: true }).count(),
        1,
      )
      for (const [from, to, next] of [
        ['f2', 'f3', 'Black'],
        ['e7', 'e5', 'White'],
        ['g2', 'g4', 'Black'],
      ]) {
        await move(from, to)
        await page.getByText('Pass to ' + next, { exact: true }).waitFor()
        assert.equal(await page.locator('.chaos-board').count(), 0)
        await button('Ready').click()
        await boardFits('.chaos-board')
      }
      await move('d8', 'h4')
      await page.getByText('Black wins', { exact: true }).waitFor()
      assert.equal(
        await page.locator('.chaos-board button:disabled').count(),
        64,
      )
      await page.reload()
      await button('Continue').click()
      await page.getByText('Black wins', { exact: true }).waitFor()
      assert.equal(
        await page.locator('.chaos-board button:disabled').count(),
        64,
      )
      assert.equal(
        await page.getByRole('button', { name: 'a1 B', exact: true }).count(),
        1,
      )
      assert.equal(
        await page.getByRole('button', { name: 'h4 q', exact: true }).count(),
        1,
      )
      await page.screenshot({
        path: path.join(out, width + 'x' + height + '-960-checkmate.png'),
      })
      await back()
      for (const id of ['constructed', 'shared']) {
        await mode(id).click()
        await page.getByTestId('chaos-constructed-preview').waitFor()
        await button('Start match').click()
        await boardFits('.constructed-board')
        const lanes = page.getByTestId('chaos-effect-lanes')
        await lanes.getByRole('region', { name: 'White effects' }).waitFor()
        await lanes.getByRole('region', { name: 'Black effects' }).waitFor()
        assert.equal(await lanes.getByText('No active effects').count(), 2)
        const hand = page.getByLabel(
          id === 'shared' ? 'Public cards' : 'Private hand',
          { exact: true },
        )
        const card = hand.getByRole('button', { pressed: false }).first()
        await card.click()
        await page.getByLabel('Selected card details').waitFor()
        await button('Skip card / clear selection').click()
        await move('e2', 'e4')
        if (id === 'constructed') {
          await page.getByTestId('chaos-private-handoff').waitFor()
          assert.equal(await page.getByTestId('chaos-primary-hand').count(), 0)
          await page.reload()
          await button('Continue Constructed').click()
          await page.getByTestId('chaos-private-handoff').waitFor()
          assert.equal(await page.getByTestId('chaos-primary-hand').count(), 0)
          await button('Ready').click()
          await boardFits('.constructed-board')
        } else {
          await page.reload()
          await button('Continue Shared').click()
          await boardFits('.constructed-board')
          await page.getByTestId('chaos-primary-hand').waitFor()
        }
        page.once('dialog', (dialog) => dialog.accept())
        await button('Resign').click()
        await page
          .getByText('White wins · resignation', { exact: true })
          .waitFor()
        await page.reload()
        await button(
          id === 'shared' ? 'Continue Shared' : 'Continue Constructed',
        ).click()
        await page
          .getByText('White wins · resignation', { exact: true })
          .waitFor()
        await button('Rematch').click()
        await page.getByText('White to move', { exact: true }).waitFor()
        await boardFits('.constructed-board')
        page.once('dialog', (dialog) => dialog.dismiss())
        await button('New match setup').click()
        await boardFits('.constructed-board')
        page.once('dialog', (dialog) => dialog.accept())
        await button('New match setup').click()
        await button('Start match').waitFor()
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
      await page.getByText('100 coins', { exact: true }).waitFor()
      await page.getByText('65%', { exact: true }).waitFor()
      await page.getByText('25%', { exact: true }).waitFor()
      await page.getByText('9%', { exact: true }).waitFor()
      await page.getByText('1%', { exact: true }).waitFor()
      await button('Open booster · 100 coins').click()
      await page
        .getByText('Result uncertain. Retry the same request to recover it.')
        .waitFor()
      const committed = await loadCollection(table, 21)
      assert.equal(committed.state.coins, 0)
      assert.equal(committed.state.revision, 1)
      assert.equal(committed.receipts.length, 1)
      const bought = committed.receipts[0].cards[0]
      assert.deepEqual(committed.receipts[0].cards, Array(5).fill(bought))
      assert.deepEqual(committed.receipts[0].newCards, [
        true,
        false,
        false,
        false,
        false,
      ])
      await page.reload()
      await button('Collection & packs').click()
      await button('Recover transaction').click()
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
      assert.equal(economyRequests.length, 2)
      assert.deepEqual(economyRequests[0], economyRequests[1])
      assert.deepEqual(await loadCollection(table, 21), committed)
      assert.equal(await button('Open booster · 100 coins').isDisabled(), true)
      await button('Collection').click()
      await page.getByLabel('Filter ownership').selectOption('duplicates')
      const saleCard = page.getByTestId('chaos-collection').locator('article')
      await saleCard.getByText('5 owned', { exact: true }).waitFor()
      assert.equal(await saleCard.count(), 1)
      const card = COLLECTION_CARDS.find((entry) => entry.id === bought)
      await saleCard
        .getByRole('button', { name: 'Sell 1 · +' + card.sellValue + ' coins' })
        .click()
      await saleCard.getByText('4 owned', { exact: true }).waitFor()
      const sold = await loadCollection(table, 21)
      assert.equal(sold.state.coins, card.sellValue)
      assert.equal(sold.state.owned[bought], 4)
      assert.equal(sold.state.revision, 2)
      await button('Achievements').click()
      const award = page.getByTestId('chaos-award-booster-beginner')
      await award.getByRole('button', { name: '+25 coins' }).click()
      await award.getByRole('button', { name: 'Claimed' }).waitFor()
      assert.equal(
        await award.getByRole('button', { name: 'Claimed' }).isDisabled(),
        true,
      )
      const awarded = await loadCollection(table, 21)
      assert.equal(awarded.state.coins, card.sellValue + 25)
      assert.equal(awarded.state.revision, 3)
      assert.deepEqual(awarded.claimedAwards, ['booster-beginner'])
      await button('Quests').click()
      const quest = page.getByTestId('chaos-quest-daily-booster')
      const reward = collectionView(awarded).quests.find(
        (entry) => entry.quest.id === 'daily-booster',
      ).coins
      await quest.getByRole('button', { name: '+' + reward + ' coins' }).click()
      await quest.getByRole('button', { name: 'Claimed' }).waitFor()
      assert.equal(
        await quest.getByRole('button', { name: 'Claimed' }).isDisabled(),
        true,
      )
      const finalCollection = await loadCollection(table, 21)
      assert.equal(finalCollection.state.coins, card.sellValue + 25 + reward)
      assert.equal(finalCollection.state.revision, 4)
      assert.equal(finalCollection.receipts.length, 4)
      assert.equal((await loadCollection(table, 22)).state.coins, 100)
      await page.screenshot({
        path: path.join(out, width + 'x' + height + '-collection-recovery.png'),
      })
      await back()
      await button('Decks').click()
      await page.getByTestId('chaos-deck-builder').waitFor()
      await back()
      await button('Card review').click()
      const review = page.getByTestId('chaos-card-review')
      await review.waitFor()
      await review.getByText('0/160 reviewed').waitFor()
      await review.getByLabel('Search').fill('Pawn Parade')
      await review
        .getByRole('button', { name: 'Pawn Parade', exact: true })
        .click()
      await review.getByText(/Owned:.*Starter:/).waitFor()
      await review
        .getByLabel('Private note to Conductor')
        .fill('Fixture card balance note')
      await button('Submit and continue').click()
      await review.getByText('Review queued · Todo #101').waitFor()
      assert.equal(reviewRows.length, 2)
      assert.match(reviewRows[1].description, /Card ID: pawn-parade/)
      // Same note retry returns the original receipt, not a second Todo.
      await review
        .getByRole('button', { name: 'Pawn Parade ✓', exact: true })
        .click()
      await review
        .getByLabel('Private note to Conductor')
        .fill('Fixture card balance note')
      await button('Submit and continue').click()
      await review.getByText('Review queued · Todo #101').waitFor()
      assert.equal(reviewRows.length, 2)
      await review.getByLabel('Review', { exact: true }).selectOption('pending')
      assert.equal(
        await review
          .getByRole('button', { name: 'Pawn Parade ✓', exact: true })
          .count(),
        0,
      )
      await review
        .getByLabel('Review', { exact: true })
        .selectOption('reviewed')
      await review
        .getByRole('button', { name: 'Pawn Parade ✓', exact: true })
        .waitFor()
      await review.getByRole('button', { name: 'General feedback' }).click()
      await review
        .getByLabel('Private note to Conductor')
        .fill('Fixture general feedback')
      await button('Submit and continue').click()
      await review.getByText('Review queued · Todo #102').waitFor()
      assert.equal(reviewRows.length, 3)
      reviewRows[1].status = 'DONE'
      await back()
      await button('Card review').click()
      await review.getByText('1/160 reviewed').waitFor()
      await review.getByLabel('Search').fill('Pawn Parade')
      await review
        .getByRole('button', { name: 'Pawn Parade ✓', exact: true })
        .click()
      await review.getByText('Todo #101 · DONE').waitFor()
      // Check actual service authorization without touching production.
      const denied = await page.evaluate(async () => {
        const headers = {
          'content-type': 'application/json',
          'x-fixture-user': '23',
        }
        const read = await fetch('/fixture-review', { headers })
        const write = await fetch('/fixture-review', {
          method: 'POST',
          headers,
          body: JSON.stringify({ cardId: null, note: 'Forbidden' }),
        })
        return [read.status, write.status]
      })
      assert.deepEqual(denied, [403, 403])
      assert.equal(reviewRows.length, 3)
      await page.screenshot({
        path: path.join(out, width + 'x' + height + '-card-review.png'),
      })
      await back()
      await button('Settings').click()
      await page.getByText('Local play settings').waitFor()
      await page.getByText('2 / 215 required artwork links available').waitFor()
      await button('Verify artwork files').click()
      const audit = page.getByTestId('chaos-media-audit')
      await audit
        .getByText(/10 decoded · 213 missing links · 1 failed to decode/)
        .waitFor()
      await audit.getByText('Broken artwork files').click()
      await audit
        .getByText('/images/checkmate-chaos/icon.webp', { exact: true })
        .waitFor()
      await page.getByLabel('Board skin').selectOption('contrast')
      await page.getByLabel('Piece style').selectOption('letters')
      await page.getByLabel('Show square coordinates').uncheck()
      await page.getByLabel('Larger pieces').check()
      await page.getByLabel('Music', { exact: true }).uncheck()
      await page.getByLabel('Sound effects').uncheck()
      assert.equal(await page.evaluate(() => window.__musicActive()), false)
      await page.reload()
      await button('Settings').click()
      assert.equal(await page.getByLabel('Board skin').inputValue(), 'contrast')
      assert.equal(await page.getByLabel('Piece style').inputValue(), 'letters')
      assert.equal(
        await page.getByLabel('Show square coordinates').isChecked(),
        false,
      )
      assert.equal(await page.getByLabel('Larger pieces').isChecked(), true)
      assert.equal(
        await page.getByLabel('Music', { exact: true }).isChecked(),
        false,
      )
      assert.equal(await page.getByLabel('Sound effects').isChecked(), false)
      await page.getByLabel('Music', { exact: true }).check()
      await page.getByLabel('Sound effects').check()
      await back()
      assert.equal(await page.evaluate(() => window.__musicActive()), true)
      await button('Continue').click()
      await boardFits('.chaos-board')
      const styledBoard = page.locator('.chaos-board')
      assert.equal(
        await styledBoard.evaluate((el) =>
          el.style.getPropertyValue('--chaos-light'),
        ),
        '#ffffff',
      )
      assert.equal(await styledBoard.locator('small').count(), 0)
      await back()
      await button('Settings').click()
      await page.getByLabel('Board skin').selectOption('ashen')
      await page.getByLabel('Piece style').selectOption('painted')
      await back()
      await button('Continue').click()
      await boardFits('.chaos-board')
      await page.waitForFunction(() => {
        const board = document.querySelector('.chaos-board')
        return (
          board?.style.backgroundImage.includes('ashen-board.webp') &&
          [...board.querySelectorAll('button span')].some((piece) =>
            piece.style.backgroundImage.includes('ashen-piece-atlas.webp'),
          )
        )
      })
      const rook = page
        .locator('.chaos-board button[aria-label$=" r"] span')
        .first()
      await rook.waitFor()
      assert.equal(
        await rook.evaluate(async (el) => {
          const source = el.style.backgroundImage.match(
            /^url\(["']?(data:image\/webp;base64,[A-Za-z0-9+/=]+)["']?\)$/,
          )?.[1]
          if (!source || el.style.backgroundSize !== '100% 100%') return false
          const image = new Image()
          image.src = source
          await image.decode()
          return image.naturalWidth === 256 && image.naturalHeight === 512
        }),
        true,
      )
      await page.screenshot({
        path: path.join(out, width + 'x' + height + '-ashen-rook.png'),
      })
      await back()
      await button('Settings').click()
      await page.getByLabel('Piece style').selectOption('classic')
      await page.getByLabel('Show square coordinates').check()
      await page.getByLabel('Larger pieces').uncheck()
      await back()
      await button('Scrapbook').click()
      const scrapbook = page.getByTestId('chaos-scrapbook')
      await scrapbook.waitFor()
      await scrapbook.getByText('25 / 160 cards owned').waitFor()
      await scrapbook.getByRole('button', { name: /^skins$/i }).click()
      assert.equal(await scrapbook.locator('article').count(), 4)
      await scrapbook.getByRole('button', { name: /^story$/i }).click()
      assert.equal(await scrapbook.locator('article').count(), 27)
      await scrapbook.getByRole('button', { name: /^runs$/i }).click()
      await scrapbook
        .getByText('Finish a solo run to add its memento here.')
        .waitFor()
      await back()
      await button('Tutorial').click()
      await page.getByTestId('chaos-tutorial').waitFor()
      await page.getByTestId('tutorial-answer-0').click()
      assert.equal(await button('Next lesson').isDisabled(), true)
      for (const index of [1, 0, 2, 0, 1, 2, 0]) {
        await page.getByTestId('tutorial-answer-' + index).click()
        await button('Next lesson').click()
      }
      await page
        .getByRole('heading', { name: 'Try a real card turn' })
        .waitFor()
      await page.getByTestId('tutorial-answer-0').click()
      assert.equal(await button('Finish tutorial').isDisabled(), true)
      await page.getByTestId('tutorial-answer-1').click()
      await button('Finish tutorial').click()
      await page.getByText('Ready for chaos!').waitFor()
      await button('Return to launcher').click()
      await button('Adventures').click()
      for (const id of ['story', 'puzzles']) {
        await mode(id).click()
        await page.getByTestId('chaos-story-console').waitFor()
        await back()
      }
      await mode('roguelite').click()
      await button('Begin run').click()
      await boardFits('.constructed-board')
      await page.waitForFunction(() => {
        const status = window.__musicStatus()
        return status.scene.endsWith(':stage') && status.source === 'recorded'
      })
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
      assert.deepEqual(await page.evaluate(() => window.__musicStatus()), {
        scene: 'menu',
        source: 'oscillator',
      })
      await button('Continue solo run').click()
      await page.getByText('Choose your route', { exact: true }).waitFor()
      assert.equal(await page.evaluate(() => window.__stage()), 'route')
      await page.screenshot({
        path: path.join(out, width + 'x' + height + '-run-route.png'),
      })
      // Commit through the real store and shared CAS, reload from the
      // account-scoped local checkpoint, then simulate a fresh device.
      await button('Save run to account').click()
      await page
        .getByText('Run saved to your account.', { exact: true })
        .waitFor()
      const saved = await readAccountSave(table, 21, slug)
      assert.ok(saved)
      assert.equal(saved.revision, 0)
      const savedEnvelope = JSON.parse(saved.payload)
      const savedText = savedEnvelope.data['kr-checkmate-chaos-run-v1']
      assert.ok(savedText)
      await page.reload()
      await button('Adventures').click()
      await mode('roguelite').click()
      await page.getByText('Choose your route', { exact: true }).waitFor()
      assert.equal(
        await page.evaluate(() =>
          localStorage.getItem('kr-checkmate-chaos-run-v1:21'),
        ),
        savedText,
      )
      // Another device wins the CAS race; a stale replace must be refused.
      await button('Replace account run').waitFor()
      assert.deepEqual(
        await writeAccountSave(table, 21, slug, saved.payload, 0),
        { ok: true, revision: 1 },
      )
      await button('Replace account run').click()
      await page
        .getByText(
          'Another device saved first. Check the account copy before replacing it.',
          { exact: true },
        )
        .waitFor()
      assert.equal((await readAccountSave(table, 21, slug)).revision, 1)
      // No local checkpoint: the authenticated account copy restores the route.
      await page.evaluate(() =>
        localStorage.removeItem('kr-checkmate-chaos-run-v1:21'),
      )
      await page.reload()
      await button('Adventures').click()
      await mode('roguelite').click()
      await page.getByText('Account run restored.', { exact: true }).waitFor()
      await page.getByText('Choose your route', { exact: true }).waitFor()
      assert.equal(
        await page.evaluate(() =>
          localStorage.getItem('kr-checkmate-chaos-run-v1:21'),
        ),
        savedText,
      )
      // Shared account row: save the local subset without replacing the solo run.
      await back()
      await button('Settings').click()
      await page.getByLabel('Board skin').selectOption('jackpot')
      await page.getByLabel('Music', { exact: true }).uncheck()
      await page.getByLabel('Sound effects').uncheck()
      await button('Check account progress').click()
      await page
        .getByText('Local matches and settings saved to account.', {
          exact: true,
        })
        .waitFor()
      const combined = JSON.parse(
        (await readAccountSave(table, 21, slug)).payload,
      )
      assert.equal(combined.data['kr-checkmate-chaos-run-v1'], savedText)
      assert.equal(
        JSON.parse(combined.data['kr-checkmate-settings-v1']).board,
        'jackpot',
      )
      assert.ok(combined.data['kr-checkmate-local-chess-v1'])
      assert.ok(!Object.keys(combined.data).some((key) => key.endsWith(':21')))
      await page.evaluate(() => {
        localStorage.removeItem('kr-checkmate-local-v1:21:chess')
        localStorage.removeItem('kr-checkmate-local-v1:21:cards')
        localStorage.removeItem('kr-checkmate-settings-v1:21')
        localStorage.removeItem('kr-checkmate-progress-mark-v1:21')
      })
      await page.reload()
      await button('Settings').click()
      await button('Check account progress').click()
      await page
        .getByText('Different account progress. Choose which copy to keep.')
        .waitFor()
      page.once('dialog', (dialog) => dialog.accept())
      await button('Use account matches and settings').click()
      await button('Continue').waitFor()
      await button('Settings').click()
      assert.equal(await page.getByLabel('Board skin').inputValue(), 'jackpot')
      assert.equal(
        await page.getByLabel('Music', { exact: true }).isChecked(),
        false,
      )
      assert.equal(await page.getByLabel('Sound effects').isChecked(), false)
      await back()
      await button('Adventures').click()
      await mode('roguelite').click()
      await page.getByText('Choose your route', { exact: true }).waitFor()
      // A different administrator must never see the first player's run.
      await page.evaluate(() => {
        window.__user.authenticatedUserId = 22
      })
      await button('Begin run').waitFor()
      await button('Check account run').click()
      await page.getByText('No account run yet.', { exact: true }).waitFor()
      assert.equal(await readAccountSave(table, 22, slug), null)
      assert.equal(await page.evaluate(() => window.__stage()), undefined)
      await page.evaluate(() => {
        window.__user.isAdmin = false
        window.__user.authenticatedUserId = 23
      })
      await page.getByText('Administrator access required.').waitFor()
      assert.equal(await mode('roguelite').count(), 0)
      // Mount the actual local component as a guest in the fixture, without
      // exposing the private production launcher or bypassing its admin gate.
      await page.evaluate(() =>
        localStorage.setItem(
          'kr-checkmate-local-v1:21:cards',
          'account-only sentinel',
        ),
      )
      await page.goto('https://checkmate.test/?guest-fixture=1')
      await page
        .getByText('Guest practice · starter decks only; no account rewards.')
        .waitFor()
      assert.equal(await page.getByLabel('White saved deck').count(), 0)
      assert.equal(await page.getByLabel('Black saved deck').count(), 0)
      assert.equal(
        await page.getByLabel('Draft from identical private pools').count(),
        0,
      )
      assert.equal(await button('Play a friend online').count(), 0)
      await page.evaluate(() => window.__guestStarter())
      await button('Start match').click()
      await boardFits('.constructed-board')
      await move('e2', 'e4')
      const handoff = page.getByTestId('chaos-private-handoff')
      await handoff.waitFor()
      assert.equal(await page.getByTestId('chaos-primary-hand').count(), 0)
      assert.equal(
        await handoff
          .getByRole('button', { name: 'Ready' })
          .evaluate((el) => document.activeElement === el),
        true,
      )
      const guestSave = await page.evaluate(() =>
        JSON.parse(localStorage.getItem('kr-checkmate-local-v1:guest:cards')),
      )
      assert.deepEqual(
        Object.values(guestSave.journal.config.decks),
        await page.evaluate(() => window.__guestDecks()),
      )
      await page.reload()
      await handoff.waitFor()
      assert.equal(await page.getByTestId('chaos-primary-hand').count(), 0)
      await button('Ready').click()
      await boardFits('.constructed-board')
      await page.evaluate(() => window.__guestMode('shared'))
      await button('Start match').click()
      await move('e2', 'e4')
      await page.reload()
      await boardFits('.constructed-board')
      assert.equal(
        await page.getByLabel('Public cards', { exact: true }).count(),
        1,
      )
      assert.equal(
        await page.evaluate(() =>
          localStorage.getItem('kr-checkmate-local-v1:21:cards'),
        ),
        'account-only sentinel',
      )
      assert.ok(
        await page.evaluate(() =>
          window.__guestRequests.every(
            (url) =>
              !url.includes('/collection') &&
              !url.includes('/game-saves/') &&
              !url.includes('/online-matches'),
          ),
        ),
      )
      for (const format of ['classic', '960']) {
        assert.equal(
          await page.evaluate((mode) => window.__guestClassic(mode), format),
          true,
        )
        await page.reload()
        assert.deepEqual(
          await page.evaluate(() => window.__guestClassicState()),
          { mode: format, handoff: true, turn: -1 },
        )
      }
      console.log(
        width +
          'x' +
          height +
          ': guest starter isolation, focused concealed handoff, four-format resume, no account mutation',
      )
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
        accountSaveRestoreAndConflict: true,
        adminGuard: true,
        cardReviewAcceptance: true,
        economyRecoveryAcceptance: true,
        guestLocalAcceptance: true,
      })
      console.log(
        width +
          'x' +
          height +
          ': eight launcher modes, classic resume, solo reward route resume, account CAS conflict/restore/isolation, card review service/receipt/dedup/authorization, admin guard',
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
