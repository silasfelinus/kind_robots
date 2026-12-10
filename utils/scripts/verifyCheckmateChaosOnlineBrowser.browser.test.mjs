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
  "import { ONLINE_PUBLIC_RULES } from '~/utils/checkmateChaos/onlinePublic'",
  "import { squareName } from '~/utils/chessweeper/chessEngine'",
  "import { CARDS, STARTER_DECKS } from '~/utils/checkmateChaos/cards'",
  "import { createCollection } from '~/utils/checkmateChaos/collection'",
  "import { savedDeckCards } from '~/utils/checkmateChaos/deckBuilder'",
  "import { parseMatchRequest } from '~/server/utils/onlineMatchRequest'",
  "const peer = new URLSearchParams(location.search).has('peer')",
  'const user = reactive({ authenticatedUserId: peer ? 22 : 21, isAdmin: !peer, async initialize() {} })',
  'window.__user = user',
  "const route = reactive({ params: { id: 'browser-match' }, fullPath: '/checkmate-chaos-invite/browser-match' })",
  'window.definePageMeta = () => {}; window.useHead = () => {}; window.useRoute = () => route',
  'const invited = ref(peer)',
  "const mode = new URLSearchParams(location.search).get('mode') || 'constructed'",
  'const notices = []',
  'let presenceClock = Date.now()',
  'window.__advancePresence = ms => { presenceClock += ms }',
  'window.__notices = notices',
  'window.__switch = (id, invite) => { user.authenticatedUserId = id; user.isAdmin = id === 21; invited.value = invite }',
  'const rows = new Map()',
  "const store = { async create(match) { rows.set(match.id, { revision: 0, match: structuredClone(match) }) }, async get(id) { return structuredClone(rows.get(id) ?? null) }, async compareAndSwap(id, revision, match) { if (rows.get(id)?.revision !== revision) return false; rows.set(id, { revision: revision + 1, match: structuredClone(match) }); return true }, async list(userId) { return [...rows.values()].filter(row => row.match.config.seats.some(seat => seat.kind === 'human' && seat.userId === userId)).map(row => structuredClone(row)) } }",
  'const snapshots = { 21: { state: createCollection(), decks: { owner_preset: [...STARTER_DECKS[0].cards] }, claimedAwards: [] }, 22: { state: createCollection(), decks: { friend_preset: [...STARTER_DECKS[1].cards] }, claimedAwards: [] } }',
  "const service = onlineMatchService(store, game => [rules, ...ONLINE_PUBLIC_RULES].find(entry => entry.game === game) ?? null, async (id, selection) => { const snapshot = snapshots[id]; const cards = selection.kind === 'saved' && snapshot ? savedDeckCards(snapshot.state, snapshot.decks, selection.id) : selection.kind === 'starter' ? STARTER_DECKS.find(deck => deck.id === selection.id)?.cards : null; if (!cards) throw Error('Deck unavailable'); return [...cards] }, async notice => { notices.push(notice) }, () => presenceClock)",
  "window.__readMatch = id => service.get('browser-match', id)",
  "window.__nextMove = async id => { const view = await service.get('browser-match', id); const action = view.legalActions.find(a => a.kind === 'turn' && !a.turn.card && !a.turn.discardIds?.length && !a.turn.move.castle && !a.turn.move.promotion); if (!action) throw Error('No ordinary legal move'); return [squareName(action.turn.move.from), squareName(action.turn.move.to)] }",
  "window.__requestAs = async (actor, url, options = {}) => { const parsed = new URL(url, location.origin); const id = parsed.searchParams.get('id'); if (parsed.pathname.endsWith('/friends')) return actor === 21 ? [{ id: 22, username: 'Friend' }] : []; if (parsed.pathname.endsWith('/collection')) return snapshots[actor]; if (parsed.pathname.endsWith('/preview-art')) { if (actor !== 21) throw Error('Forbidden'); return {} } if (parsed.pathname.endsWith('/match-art')) { await service.get(id, actor); return Object.fromEntries(CARDS.map(card => [card.artPath, '/fixture-art/' + actor + '/' + card.id + '.png'])) } if (!options.body) return id ? service.get(id, actor, Number(parsed.searchParams.get('since') ?? 0), parsed.searchParams.get('live') === '1') : service.list(actor); const body = parseMatchRequest(JSON.parse(options.body)); if (!body) throw Error('Bad request'); if (body.action === 'create') { if (actor !== 21) throw Error('Forbidden'); return service.create('browser-match', body.game, actor, body.opponents, 42) } if (body.action === 'select-deck') return service.selectDeck(body.id, actor, body.selection); if (body.action === 'accept') return service.accept(body.id, actor); if (body.action === 'start') return service.start(body.id, actor); if (body.action === 'command') return service.command(body.id, actor, body); if (['offer-draw', 'accept-draw', 'decline-draw'].includes(body.action)) return service.draw(body.id, actor, body.action, body.expectedStorageRevision); if (body.action === 'rematch') return service.rematch(body.id, actor, 'browser-rematch', 43); throw Error('Unexpected action: ' + body.action) }",
  "window.__request = async (url, options = {}) => { if (!peer) return window.__requestAs(user.authenticatedUserId, url, options); const response = await fetch('/peer-relay', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ actor: user.authenticatedUserId, url, options }) }); const body = await response.json(); if (!response.ok) throw Error(body.message); return body }",
  "const app = createApp({ render: () => h('main', { class: 'flex h-full min-h-0 flex-col overflow-hidden' }, [invited.value ? h(Invite) : h(Online, { key: user.authenticatedUserId, constructed: mode === 'constructed', publicMode: mode === 'constructed' ? undefined : mode })]) })",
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
      const confirm = page.getByRole('button', {
        name: 'Confirm ' + from + ' → ' + to,
      })
      await confirm.waitFor()
      assert.ok(
        await confirm.evaluate((el) => {
          const rect = el.getBoundingClientRect()
          const parent = el
            .closest('[data-testid="chaos-confirm-actions"]')
            .getBoundingClientRect()
          return (
            rect.top >= parent.top - 1 &&
            rect.bottom <= parent.bottom + 1 &&
            rect.bottom <= innerHeight + 1
          )
        }),
        'turn confirmation is visible without scrolling',
      )
      await confirm.click()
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
      const hand = page.getByTestId('chaos-primary-hand')
      assert.ok(
        await hand.evaluate((el) => {
          const rect = el.getBoundingClientRect()
          const parent = el.parentElement.getBoundingClientRect()
          return (
            rect.top >= parent.top - 1 &&
            rect.bottom <= parent.bottom + 1 &&
            rect.bottom <= innerHeight + 1
          )
        }),
        'all three cards visible without scrolling',
      )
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
      await page.getByLabel('Battle seats').getByText('White · You').waitFor()
      await page
        .getByTestId('chaos-effect-lanes')
        .getByRole('region', { name: 'White effects' })
        .waitFor()
      await page
        .getByTestId('chaos-effect-lanes')
        .getByRole('region', { name: 'Black effects' })
        .waitFor()
      await move('e2', 'e4')
      await page
        .getByTestId('chaos-move-history')
        .getByText('Move history · 1')
        .waitFor()
      await page.getByTestId('chaos-move-history').locator('summary').click()
      await page
        .getByTestId('chaos-move-history')
        .getByText('e2 → e4', { exact: false })
        .waitFor()
      await page.getByTestId('chaos-move-history').locator('summary').click()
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
      await page
        .getByTestId('chaos-move-history')
        .getByText('Move history · 1')
        .waitFor()
      await move('e7', 'e5')
      await page
        .getByTestId('chaos-move-history')
        .getByText('Move history · 2')
        .waitFor()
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
      const modes = ['classic', '960', 'shared']
      for (const mode of modes) {
        await page.goto('https://checkmate.test/?mode=' + mode)
        await page.getByLabel('Opponent').selectOption('22')
        await page.getByRole('button', { name: 'Create private match' }).click()
        await page.getByText('Private invitation', { exact: true }).waitFor()
        assert.equal(
          await page.getByRole('button', { name: 'Start battle' }).isDisabled(),
          true,
        )
        await switchAccount(22, true)
        await page.getByRole('button', { name: 'Accept', exact: true }).click()
        await page.getByText('Black · Accepted', { exact: true }).waitFor()
        await switchAccount(21, true)
        await page.getByRole('button', { name: 'Start battle' }).click()
        await fitBoard()
        if (mode === 'shared') await verifyArt(21)
        else assert.equal(await page.locator('aside img').count(), 0)
        const white = await page.evaluate(() => window.__readMatch(21))
        const black = await page.evaluate(() => window.__readMatch(22))
        assert.deepEqual(white.board, black.board)
        assert.equal(white.board.mode, mode)
        assert.equal(white.board.match.hand.length, mode === 'shared' ? 3 : 0)
        const [from, to] = await page.evaluate(() => window.__nextMove(21))
        await move(from, to)
        await page
          .getByText('White · Waiting for opponent', { exact: true })
          .waitFor()
        await page.screenshot({
          path: path.join(
            out,
            width + 'x' + height + '-' + mode + '-white.png',
          ),
        })
        await switchAccount(22, true)
        await fitBoard()
        if (mode === 'shared') await verifyArt(22)
        await page.getByText('Black · Your turn', { exact: true }).waitFor()
        const [blackFrom, blackTo] = await page.evaluate(() =>
          window.__nextMove(22),
        )
        await move(blackFrom, blackTo)
        await page
          .getByText('Black · Waiting for opponent', { exact: true })
          .waitFor()
        await page.getByRole('button', { name: 'Offer draw' }).click()
        await page.getByText('Draw offered. Waiting for opponent.').waitFor()
        await switchAccount(21, true)
        await page.getByRole('button', { name: 'Decline draw' }).click()
        await page.getByRole('button', { name: 'Offer draw' }).click()
        await page.getByText('Draw offered. Waiting for opponent.').waitFor()
        await switchAccount(22, true)
        await page.getByRole('button', { name: 'Accept draw' }).click()
        await page.getByText('Draw · agreement', { exact: true }).waitFor()
        const final = await page.evaluate(() => window.__readMatch(22))
        assert.equal(final.revision, 2)
        assert.deepEqual(final.result, { kind: 'draw', reason: 'agreement' })
        assert.equal(final.legalActions.length, 0)
        assert.deepEqual(
          await page.evaluate(() =>
            window.__notices.map((n) => [n.userId, n.kind]),
          ),
          [
            [22, 'invite'],
            [21, 'accepted'],
            [22, 'turn'],
            [21, 'turn'],
            [21, 'draw-offer'],
            [22, 'draw-offer'],
            [21, 'finished'],
          ],
        )
        await page.screenshot({
          path: path.join(out, width + 'x' + height + '-' + mode + '-draw.png'),
        })
        await page.getByRole('button', { name: 'Rematch' }).click()
        await page.getByText('Private invitation', { exact: true }).waitFor()
        await switchAccount(23, true)
        await page
          .getByText('No invitation available for this account.')
          .waitFor()
        assert.equal(await page.locator('aside img').count(), 0)
        console.log(
          width +
            'x' +
            height +
            ': ' +
            mode +
            ' friend battle, draw, notifications and rematch',
        )
      }
      // Independent browser context, same real authoritative match service.
      // No manual Refresh: invitation acceptance, moves and reconnect must
      // arrive through the live polling loop.
      for (const liveMode of ['classic', '960', 'constructed', 'shared']) {
        await page.goto('https://checkmate.test/?mode=' + liveMode)
        await page.getByLabel('Opponent').selectOption('22')
        await page.getByRole('button', { name: 'Create private match' }).click()
        await page.getByText('Private invitation', { exact: true }).waitFor()
        if (liveMode === 'constructed') await selectDeck('owner_preset')
        const peerContext = await browser.newContext({
          viewport: { width, height },
          reducedMotion: 'reduce',
        })
        const peer = await peerContext.newPage()
        let disconnected = false
        let loseCommandReply = false
        let lostCommandReply = false
        try {
          await peer.route('https://checkmate.test/**', async (route) => {
            const req = route.request()
            if (new URL(req.url()).pathname === '/peer-relay') {
              if (disconnected)
                return route.fulfill({
                  status: 503,
                  contentType: 'application/json',
                  body: JSON.stringify({ message: 'Fixture disconnected' }),
                })
              const input = req.postDataJSON()
              const result = await page.evaluate(
                async ({ actor, url, options }) => {
                  try {
                    return {
                      ok: true,
                      data: await window.__requestAs(actor, url, options),
                    }
                  } catch (error) {
                    return { ok: false, data: { message: error.message } }
                  }
                },
                input,
              )
              if (
                loseCommandReply &&
                result.ok &&
                input.options.body &&
                JSON.parse(input.options.body).action === 'command'
              ) {
                loseCommandReply = false
                lostCommandReply = true
                disconnected = true
                return route.fulfill({
                  status: 503,
                  contentType: 'application/json',
                  body: JSON.stringify({ message: 'Committed reply lost' }),
                })
              }
              return route.fulfill({
                status: result.ok ? 200 : 403,
                contentType: 'application/json',
                body: JSON.stringify(result.data),
              })
            }
            return route.fulfill(
              req.resourceType() === 'document'
                ? { contentType: 'text/html', body: html }
                : req.resourceType() === 'image'
                  ? { contentType: 'image/png', body: fixture }
                  : { status: 404, body: '' },
            )
          })
          await peer.goto(
            'https://checkmate.test/?mode=' + liveMode + '&peer=1',
          )
          await peer
            .getByRole('button', { name: 'Accept', exact: true })
            .click()
          if (liveMode === 'constructed') {
            await peer
              .getByLabel('Your deck')
              .selectOption('saved:friend_preset')
            await peer.getByRole('button', { name: 'Confirm deck' }).click()
            await peer
              .getByText('Selected: friend_preset', { exact: false })
              .waitFor()
          }
          await page
            .getByText('Black · Accepted', { exact: true })
            .waitFor({ timeout: 10000 })
          await page.getByRole('button', { name: 'Start battle' }).click()
          await peer
            .getByText('Black · Waiting for opponent', { exact: true })
            .waitFor({ timeout: 10000 })
          assert.match(
            await page
              .locator('.board button')
              .first()
              .getAttribute('aria-label'),
            /^a8 /,
          )
          assert.match(
            await peer
              .locator('.board button')
              .first()
              .getAttribute('aria-label'),
            /^h1 /,
          )
          const beforeWhite = await page.evaluate(() => window.__readMatch(21))
          const beforeBlack = await page.evaluate(() => window.__readMatch(22))
          assert.deepEqual(
            beforeWhite.board.match.board,
            beforeBlack.board.match.board,
          )
          if (liveMode === 'constructed' || liveMode === 'shared') {
            const whiteHand = beforeWhite.board.match.hand
            const blackHand = beforeBlack.board.match.hand
            assert.equal(whiteHand.length, 3)
            assert.equal(blackHand.length, 3)
            if (liveMode === 'shared') assert.deepEqual(whiteHand, blackHand)
            else {
              assert.notDeepEqual(whiteHand, blackHand)
              assert.ok(
                blackHand.every(
                  (card) =>
                    !JSON.stringify(beforeWhite.board.match.hand).includes(
                      card.instanceId,
                    ),
                ),
              )
              assert.ok(
                whiteHand.every(
                  (card) =>
                    !JSON.stringify(beforeBlack.board.match.hand).includes(
                      card.instanceId,
                    ),
                ),
              )
            }
            assert.equal(beforeBlack.legalActions.length, 0)
            for (const [browserPage, hand] of [
              [page, whiteHand],
              [peer, blackHand],
            ]) {
              await browserPage.waitForFunction(
                (ids) =>
                  [
                    ...document.querySelectorAll(
                      '[data-testid="chaos-primary-hand"] img',
                    ),
                  ]
                    .map((img) => img.getAttribute('src'))
                    .every((src, i) => src?.endsWith('/' + ids[i] + '.png')) &&
                  document.querySelectorAll(
                    '[data-testid="chaos-primary-hand"] img',
                  ).length === ids.length,
                hand.map((card) => card.cardId),
              )
            }
          }
          await page
            .getByTestId('chaos-peer-presence')
            .getByText('Opponent active recently')
            .waitFor({ timeout: 10000 })
          await peer
            .getByTestId('chaos-peer-presence')
            .getByText('Opponent active recently')
            .waitFor({ timeout: 10000 })
          disconnected = true
          await peer
            .getByTestId('chaos-live-connection')
            .getByText('Reconnecting to server…')
            .waitFor({ timeout: 10000 })
          await peer
            .getByTestId('chaos-peer-presence')
            .getByText('Opponent presence unknown')
            .waitFor()
          await page.evaluate(() => window.__advancePresence(16000))
          await page
            .getByTestId('chaos-peer-presence')
            .getByText('Opponent not seen recently')
            .waitFor({ timeout: 10000 })
          if (liveMode === 'classic') await move('f2', 'f3')
          else if (liveMode === '960') await move('e2', 'e4')
          else {
            // Submit a legal played-card command through the real service while
            // the other browser is disconnected. Race an exact retry against
            // another request at the same revision; at most one ply may commit.
            const race = await page.evaluate(async () => {
              const view = await window.__readMatch(21)
              const action = view.legalActions.find(
                (a) => a.kind === 'turn' && a.turn.card,
              )
              if (!action)
                throw Error('Expected at least one opening card turn')
              const body = {
                action: 'command',
                id: view.id,
                expectedRevision: view.revision,
                requestId: crypto.randomUUID(),
                command: action,
              }
              const competing = { ...body, requestId: crypto.randomUUID() }
              const submit = (body) =>
                window.__requestAs(21, '/api/online-matches', {
                  body: JSON.stringify(body),
                })
              const outcomes = await Promise.allSettled([
                submit(body),
                submit(body),
                submit(competing),
              ])
              return {
                outcomes: outcomes.map((o) => o.status),
                card: action.turn.card,
                view: await window.__readMatch(21),
              }
            })
            assert.ok(race.outcomes.includes('fulfilled'))
            assert.ok(race.outcomes.includes('rejected'))
            assert.equal(race.view.revision, 1)
            assert.equal(race.view.board.match.publicMoves.length, 1)
            assert.ok(
              !race.view.board.match.hand.some(
                (card) => card.instanceId === race.card.instanceId,
              ),
            )
            await page
              .getByText('White · Waiting for opponent', { exact: true })
              .waitFor({ timeout: 10000 })
          }
          disconnected = false
          await page
            .getByTestId('chaos-peer-presence')
            .getByText('Opponent active recently')
            .waitFor({ timeout: 10000 })
          await peer
            .getByText('Black · Your turn', { exact: true })
            .waitFor({ timeout: 10000 })
          await peer
            .getByTestId('chaos-live-connection')
            .getByText('Server connected')
            .waitFor()
          const afterWhite = await page.evaluate(() => window.__readMatch(21))
          const afterBlack = await page.evaluate(() => window.__readMatch(22))
          assert.deepEqual(
            afterWhite.board.match.board,
            afterBlack.board.match.board,
          )
          if (liveMode === 'shared')
            assert.deepEqual(
              afterWhite.board.match.hand,
              afterBlack.board.match.hand,
            )
          const [from, to] =
            liveMode === 'classic'
              ? ['e7', 'e5']
              : await page.evaluate(() => window.__nextMove(22))
          await peer
            .getByRole('button', { name: new RegExp('^' + from + ' ') })
            .click()
          await peer
            .getByRole('button', { name: new RegExp('^' + to + ' ') })
            .click()
          loseCommandReply = true
          await peer
            .getByRole('button', { name: 'Confirm ' + from + ' → ' + to })
            .click()
          await peer
            .getByTestId('chaos-live-connection')
            .getByText('Reconnecting to server…')
            .waitFor({ timeout: 10000 })
          assert.equal(lostCommandReply, true)
          disconnected = false
          await peer
            .getByText('Black · Waiting for opponent', { exact: true })
            .waitFor({ timeout: 10000 })
          await page
            .getByText('White · Your turn', { exact: true })
            .waitFor({ timeout: 10000 })
          assert.equal(
            (await page.evaluate(() => window.__readMatch(21))).revision,
            2,
          )
          if (liveMode === 'classic') {
            // Complete Fool's Mate after the lost-reply/reconnect sequence.
            await move('g2', 'g4')
            await peer
              .getByText('Black · Your turn', { exact: true })
              .waitFor({ timeout: 10000 })
            const terminalBefore = await page.evaluate(
              () =>
                window.__notices.filter((notice) => notice.kind === 'finished')
                  .length,
            )
            await peer.getByRole('button', { name: /^d8 / }).click()
            await peer.getByRole('button', { name: /^h4 / }).click()
            await peer.getByRole('button', { name: 'Confirm d8 → h4' }).click()
            await peer.getByText('Victory!', { exact: true }).waitFor()
            await page
              .getByText('Defeat', { exact: true })
              .waitFor({ timeout: 10000 })
            for (const actor of [21, 22]) {
              const final = await page.evaluate(
                (id) => window.__readMatch(id),
                actor,
              )
              assert.equal(final.status, 'finished')
              assert.equal(final.revision, 4)
              assert.deepEqual(final.result, { kind: 'checkmate', winner: -1 })
              assert.equal(final.legalActions.length, 0)
            }
            assert.equal(await peer.locator('.board button').count(), 0)
            assert.equal(await page.locator('.board button').count(), 0)
            await peer.reload()
            await peer.getByText('Victory!', { exact: true }).waitFor()
            await peer.getByRole('button', { name: 'Rematch' }).waitFor()
            const terminalNotices = await page.evaluate(() =>
              window.__notices.filter((notice) => notice.kind === 'finished'),
            )
            assert.equal(terminalNotices.length, terminalBefore + 1)
            assert.equal(terminalNotices.at(-1).userId, 21)
            await page.screenshot({
              path: path.join(
                out,
                width + 'x' + height + '-classic-checkmate.png',
              ),
            })
            console.log(
              width +
                'x' +
                height +
                ': independent live checkmate, terminal reload and notification passed',
            )
          } else {
            await peer.getByRole('button', { name: 'Offer draw' }).click()
            await page.getByRole('button', { name: 'Accept draw' }).click()
            await peer
              .getByText('Draw · agreement', { exact: true })
              .waitFor({ timeout: 10000 })
            await page.getByText('Draw · agreement', { exact: true }).waitFor()
          }
          console.log(
            width +
              'x' +
              height +
              ': independent live ' +
              liveMode +
              ' browsers, mirrored board, reconnect, terminal outcome and card-race acceptance where applicable',
          )
        } finally {
          await peerContext.close()
        }
      }
      assert.deepEqual(errors, [])
      results.push({
        width,
        height,
        accepted: true,
        moves: 2,
        accountIsolation: true,
        publicFormats: modes,
        drawAgreement: true,
        notificationRecipients: true,
        independentLiveBrowsers: true,
        liveCheckmate: true,
        lostCommittedReplyRecovery: true,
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
