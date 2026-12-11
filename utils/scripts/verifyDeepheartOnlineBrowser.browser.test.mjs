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
  "import Review from '~/pages/admin/deepheart/deck-review.vue'",
  "import Title from '~/components/deepheart/deepheart-title.vue'",
  "import Leaderboard from '~/components/deepheart/deepheart-leaderboard.vue'",
  "import { createPinia } from 'pinia'",
  "import Ledger from '~/components/deepheart/deepheart-quest-menu.vue'",
  "import QuestBoard from '~/components/quests/kr-quest-board.vue'",
  "import Board from '~/components/deepheart/deepheart-new-modes.vue'",
  "import Recap from '~/components/deepheart/deepheart-online-recap.vue'",
  "import { onlineMatchService } from '~/server/utils/onlineMatchService'",
  "import { DEEPHEART_COMPETITIVE_RULES, DEEPHEART_V6_COMPETITIVE_RULES } from '~/utils/deepheart/deckbuilding/competitiveDelve'",
  "import { dungeonRewardFixture } from '~/utils/scripts/deepheartDungeonFixture'",
  "import { v6Deck } from '~/utils/deepheart/deckbuilding/v6Crew'",
  "function merchantFixture(config) { const state = dungeonRewardFixture(config); const actor = DEEPHEART_V6_COMPETITIVE_RULES.activeSeats(state)[0]; const player = state.players.find(entry => entry.id === actor); state.stock[state.market[0]] = 1; player.deck = v6Deck.create(actor, config.seed, location.search.includes('full=1') ? Array(15).fill('v6-blade') : ['v6-blade', 'v6-purse', 'v6-ash-oracle', 'v6-rune-scribe', 'v6-old-buckler']); player.deck = v6Deck.grant(player.deck, [{ resource: 'gold', amount: 15 }, { resource: 'buys', amount: 1 }]); return state }",
  "const rules = location.search.includes('merchant=1') ? { ...DEEPHEART_V6_COMPETITIVE_RULES, create: merchantFixture } : location.search.includes('reward=1') ? { ...DEEPHEART_V6_COMPETITIVE_RULES, create: dungeonRewardFixture } : location.search.includes('v6=1') ? DEEPHEART_V6_COMPETITIVE_RULES : DEEPHEART_COMPETITIVE_RULES",
  'const rows = new Map()',
  'const store = { async create(match) { rows.set(match.id, { revision: 0, match: structuredClone(match) }) }, async get(id) { return structuredClone(rows.get(id) ?? null) }, async compareAndSwap(id, revision, match) { if (rows.get(id)?.revision !== revision) return false; rows.set(id, { revision: revision + 1, match: structuredClone(match) }); return true }, async list() { return [...rows.values()].map(row => structuredClone(row)) } }',
  'const service = onlineMatchService(store, () => rules)',
  "window.__matchRequest = async (url, options) => { const parsed = new URL(url, location.origin); const id = parsed.searchParams.get('id'); if (parsed.pathname.endsWith('/friends')) return []; if (!options.body) return id ? service.get(id, 1, Number(parsed.searchParams.get('since') ?? 0)) : service.list(1); const body = JSON.parse(options.body); if (body.action === 'create') return service.create('browser-match', body.game, 1, body.opponents, 42); if (body.action === 'start') return service.start(body.id, 1); if (body.action === 'command') return service.command(body.id, 1, body); throw Error('Unexpected action: ' + body.action) }",
  "if (location.search.includes('results=1')) { const request = window.__matchRequest; window.__matchRequest = async (url, options) => { const response = await request(url, options); if (!options.body || JSON.parse(options.body).action !== 'start') return response; let view = response; let count = 0; while (view.status !== 'finished') { if (++count > 1500) throw Error('Terminal fixture did not finish'); const command = rules.cpuChoice(view.board, view.legalActions); view = await service.command(view.id, 1, { expectedRevision: view.revision, requestId: 'finish-' + count, command }); } return view } }",
  "const ledgerMode = location.search.includes('ledger=1')",
  "if (ledgerMode) window.__matchRequest = async () => [1,2,3].map(n => ({ id: 'ledger-win-' + n, game: 'deepheart', status: 'finished', seatId: 'seat-0', completedOutcome: 'win' })).concat([{ id: 'ledger-resign', game: 'deepheart', status: 'resigned', seatId: 'seat-0', completedOutcome: 'win' }])",
  "const routeMode = new URLSearchParams(location.search).get('mode')",
  "if (routeMode === 'leaderboard') window.__matchRequest = async (url) => { const query = new URL(url, location.origin).searchParams; if (query.get('scope') === 'friends') return { data: [], meta: { total: 0 } }; const skip = Number(query.get('skip')); const take = Number(query.get('take')); return { data: Array.from({ length: Math.min(take, 12 - skip) }, (_, i) => ({ rank: skip + i + 1, username: skip + i === 0 ? (query.get('metric') === 'bestRenown' ? 'Treasure keeper' : 'Lantern bearer') : 'Delver ' + (skip + i + 1), wins: 3, losses: 1, ties: 0, winRate: 0.75, bestRenown: 18 })), meta: { total: 12 } } }",
  "if (routeMode === 'review') window.__matchRequest = async (url, options) => { if (!url.endsWith('/admin-review')) throw Error('Unexpected review request'); window.__reviewNote = JSON.parse(options.body); return { id: 12345 } }",
  "const app = createApp({ render: () => ledgerMode ? h(Ledger) : routeMode === 'review' || routeMode === 'nonadmin' ? h(Review) : routeMode === 'title' ? h(Title) : routeMode === 'leaderboard' ? h(Leaderboard) : h(Board, { mode: routeMode === 'versus' || routeMode === 'cpu' ? routeMode : 'online' }) })",
  "app.component('HeaderPageBar', { setup: (_, { slots }) => () => h('header', slots.default?.()) })",
  "app.component('NuxtLink', { props: ['to'], setup: (props, { slots }) => () => h('a', { href: props.to }, slots.default?.()) })",
  "app.component('PlaybookKitArt', () => h('div', { style: 'height:100%;width:100%;background:#292032' }))",
  "app.component('DeepheartQuestMenu', Ledger)",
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
          {
            filter:
              /^~\/stores\/(deepheartStore|userStore|playbookKitStore|utils)$/,
          },
          ({ path: name }) => ({ path: name, namespace: 'account-fixture' }),
        )
        builder.onLoad(
          { filter: /.*/, namespace: 'account-fixture' },
          ({ path: name }) => ({
            contents: name.endsWith('/userStore')
              ? "export function useUserStore() { return { authenticatedUserId: 1, isAdmin: !location.search.includes('nonadmin'), showMature: false, async initialize() {} } }"
              : name.endsWith('/playbookKitStore')
                ? 'export function usePlaybookKitStore() { return { openPane() {} } }'
                : name.endsWith('/deepheartStore')
                  ? "import { useQuestStore } from '~/stores/questStore'; import { deepheartOnlineQuestCredit } from '~/utils/deepheart/onlineQuestOutcome'; import { onlineMatchReceipt, mergeMatchReceipts } from '~/utils/deepheart/matchRecords'; import { reactive } from 'vue'; const chronicle = reactive({ delves: 0, endings: [], met: [], matchReceipts: [] }); export function useDeepheartStore() { return { canContinue: false, autosave: null, chronicle, recordOnlineMatch(row) { const receipt = onlineMatchReceipt(row, 1); if (receipt) chronicle.matchReceipts = mergeMatchReceipts(chronicle.matchReceipts, [receipt]) }, readModeSave(mode) { return localStorage.getItem('deepheart-new-mode-v1-' + mode) }, writeModeSave(mode, value) { localStorage.setItem('deepheart-new-mode-v1-' + mode, JSON.stringify(value)) }, recordOnlineQuestOutcomes(rows) { for (const row of rows) { const credit = deepheartOnlineQuestCredit(row); if (credit) useQuestStore().recordReceipt('deepheart', credit.receipt, credit.metrics) } } } }"
                  : 'export async function performFetch(url, options = {}) { try { const result = await window.__matchRequest(url, options); return { success: true, data: result?.data ?? result, meta: result?.meta } } catch (error) { return { success: false, message: error.message } } }',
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
    '@source "./components/deepheart/deepheart-title.vue";\n' +
    '@source "./pages/admin/deepheart/deck-review.vue";\n' +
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
      await inside(page.getByTestId('dh-turn-ribbon'), 'turn ribbon')
      await page.locator('.rival').first().click()
      const rivalDialog = page.getByRole('dialog', { name: 'Rival crew' })
      await inside(rivalDialog, 'rival crew dialog')
      await rivalDialog.getByRole('button', { name: 'Close' }).click()
      await rivalDialog.waitFor({ state: 'hidden' })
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
      // The legacy online fixture above intentionally exercises v1. Exercise
      // the opt-in v6 draft separately before switching new matches to v6.
      await page.goto('https://deepheart.test/?v6=1')
      await page.getByRole('button', { name: 'Create expedition' }).click()
      await page.getByRole('button', { name: 'Start match' }).click()
      const draft = page.getByTestId('dh-class-draft')
      await inside(draft, 'v6 crew draft')
      assert.equal(await draft.locator('.class-column').count(), 4)
      await page.screenshot({ path: path.join(out, width + '-v6-draft.png') })
      for (const crewClass of ['muscle', 'magic', 'support', 'wildcard']) {
        const column = draft.locator('.class-column').filter({
          has: page.getByRole('heading', { name: crewClass, exact: true }),
        })
        const offer = column.getByRole('button').first()
        await offer.scrollIntoViewIfNeeded()
        await inside(offer, 'v6 ' + crewClass + ' offer')
        await offer.click()
        if (crewClass !== 'wildcard') {
          await column.getByText('Selected', { exact: false }).waitFor()
        }
      }
      await draft.waitFor({ state: 'hidden' })
      assert.equal(await page.getByTestId('dh-mode-choices').count(), 0)
      await inside(page.getByTestId('dh-dungeon-piles'), 'three dungeon piles')
      await inside(page.getByTestId('dh-market-row'), 'permanent merchant')
      await inside(page.getByTestId('dh-hand-row'), 'unpaged hand')
      const standings = page.getByTestId('dh-rival-strip')
      await inside(standings, 'crew standings')
      const crewButtons = standings.getByRole('button')
      assert.equal(await crewButtons.count(), 2)
      for (const crewButton of await crewButtons.all()) {
        await inside(crewButton, 'crew score')
        assert.match(await crewButton.innerText(), /renown/)
        const portraits = crewButton.locator('img')
        assert.equal(await portraits.count(), 4)
        for (const portrait of await portraits.all())
          await inside(portrait, 'visible crew portrait')
      }
      assert.equal(await standings.locator('[aria-current="true"]').count(), 1)
      const boardBox = await page.getByTestId('dh-v6-table').boundingBox()
      const railBox = await standings.boundingBox()
      assert.ok(boardBox && railBox)
      if (width >= 660) {
        assert.ok(
          railBox.x >= boardBox.x + boardBox.width - 1,
          'crew rail must sit beside the table',
        )
      } else {
        assert.ok(
          railBox.y + railBox.height <= boardBox.y + 1,
          'compact crew strip must not overlap table',
        )
      }
      await crewButtons.last().click()
      const crewDialog = page.getByRole('dialog', { name: 'Rival crew' })
      await inside(crewDialog, 'rival crew details')
      await crewDialog.getByRole('button', { name: 'Close' }).click()
      await crewDialog.waitFor({ state: 'hidden' })
      assert.equal(
        await page.getByTestId('dh-dungeon-piles').getByRole('button').count(),
        3,
      )
      assert.equal(
        await page.getByTestId('dh-market-row').getByRole('button').count(),
        7,
      )
      const hand = page.getByTestId('dh-hand-row').getByRole('button')
      assert.equal(await hand.count(), 5)
      await hand.first().click()
      await inside(
        page.getByRole('button', { name: 'Card details' }),
        'selected card actions',
      )
      await inside(
        page.getByRole('button', { name: 'End turn', exact: true }),
        'end turn',
      )
      await page.screenshot({ path: path.join(out, width + '-v6-board.png') })
      await page.goto('https://deepheart.test/?v6=1&merchant=1')
      await page.getByRole('button', { name: 'Create expedition' }).click()
      await page.getByRole('button', { name: 'Start match' }).click()
      const market = page.getByTestId('dh-market-row')
      const marketCards = market.getByRole('button')
      const shopHand = page.getByTestId('dh-hand-row')
      const shopActions = page.getByTestId('dh-v6-actions')
      const shopMeters = page.getByTestId('dh-versus-meters')
      const deckCount = (count) =>
        page
          .getByTestId('dh-v6-table')
          .getByRole('heading', { name: 'Your hand · ' + count + '/15 cards' })
          .waitFor()
      const playCard = async (name, action) => {
        await shopHand
          .getByRole('button', { name, exact: true })
          .first()
          .click()
        const control = shopActions.getByRole('button', { name: action })
        await inside(control, name + ' ' + action)
        await control.click()
      }
      const gold = async () =>
        Number(
          (await shopMeters.innerText()).match(/Gold\s+(\d+)/)?.[1] ??
            Number.NaN,
        )

      await deckCount(5)
      assert.equal(await marketCards.count(), 7)
      for (const card of await marketCards.all()) {
        await inside(card, 'merchant card')
        assert.match(await card.innerText(), /\d+g/)
      }
      const finite = marketCards.first()
      const finiteLabel = await finite.getAttribute('aria-label')
      const basic = market.getByRole('button', {
        name: 'Buy Crew Blade · 2 gold',
        exact: true,
      })
      assert.ok(finiteLabel)
      assert.equal(await finite.isEnabled(), true)
      await page.screenshot({ path: path.join(out, width + '-merchant.png') })
      await finite.click()
      await deckCount(6)
      await market
        .getByRole('button', { name: finiteLabel, exact: true })
        .waitFor({ state: 'hidden' })
      assert.equal(await marketCards.count(), 7)
      await basic.click()
      await deckCount(7)
      assert.equal(await basic.isDisabled(), true)
      assert.match(await shopMeters.innerText(), /Buys 0/)

      await playCard('Ash Oracle', 'Play')
      await playCard('Rune Scribe', 'Play')
      const beforeBurn = await gold()
      await playCard('Old Buckler', 'Burn +1g')
      await deckCount(6)
      assert.equal(await gold(), beforeBurn + 1)
      const beforeTrash = await gold()
      await playCard('Crew Blade', 'Trash 1g')
      await deckCount(5)
      assert.equal(await gold(), beforeTrash - 1)
      await shopHand.getByRole('button', { name: 'Crew Purse' }).first().click()
      assert.equal(
        await shopActions.getByRole('button', { name: 'Trash 1g' }).count(),
        0,
      )
      const spellTrash = shopActions.getByRole('button', {
        name: 'Spell trash',
      })
      await inside(spellTrash, 'free spell trash')
      await spellTrash.click()
      await deckCount(4)
      assert.equal(await gold(), beforeTrash - 1)
      await inside(
        shopActions.getByRole('button', { name: 'End turn', exact: true }),
        'merchant end turn',
      )
      await page.screenshot({
        path: path.join(out, width + '-merchant-actions.png'),
      })
      await page.goto('https://deepheart.test/?v6=1&merchant=1&full=1')
      await page.getByRole('button', { name: 'Create expedition' }).click()
      await page.getByRole('button', { name: 'Start match' }).click()
      await deckCount(15)
      assert.equal(await basic.isDisabled(), true)
      const manage = page.getByTestId('dh-deck-manage')
      await inside(manage, 'full deck management')
      assert.equal(await manage.locator('option').count(), 16)
      await manage.selectOption({ index: 15 })
      const retire = shopActions.getByRole('button', {
        name: 'Free trash selected',
      })
      await inside(retire, 'full deck free retirement')
      await retire.click()
      await deckCount(14)
      assert.equal(await gold(), 15)
      await basic.click()
      await deckCount(15)
      assert.equal(await basic.isDisabled(), true)
      assert.equal(await retire.count(), 0)
      await page.screenshot({
        path: path.join(out, width + '-full-deck.png'),
      })
      await page.goto('https://deepheart.test/?v6=1&reward=1')
      await page.getByRole('button', { name: 'Create expedition' }).click()
      await page.getByRole('button', { name: 'Start match' }).click()
      const piles = page.getByTestId('dh-dungeon-piles')
      await inside(piles, 'boss pile')
      const boss = piles.getByRole('button').filter({ hasText: '1 left' })
      assert.equal(await boss.isEnabled(), true)
      await boss.click()
      const rewards = page.getByTestId('dh-magic-rewards')
      await inside(rewards, 'two boss magic rewards')
      assert.equal(await rewards.getByRole('button').count(), 2)
      assert.equal(
        await page
          .getByRole('button', { name: 'End turn', exact: true })
          .isDisabled(),
        true,
      )
      await page.screenshot({
        path: path.join(out, width + '-magic-rewards.png'),
      })
      await rewards.getByRole('button').first().click()
      await rewards.waitFor({ state: 'hidden' })
      await page
        .getByTestId('dh-turn-ribbon')
        .getByText(/Layer 2/)
        .waitFor()
      await page.goto('https://deepheart.test/?v6=1&results=1')
      await page.getByRole('button', { name: 'Create expedition' }).click()
      await page.getByRole('button', { name: 'Start match' }).click()
      const result = page.getByTestId('dh-results')
      await inside(result, 'v6 terminal results')
      assert.equal(await result.locator('.podium-seat').count(), 2)
      assert.equal(await result.getByTestId('dh-gear-renown').count(), 2)
      assert.equal(await result.getByTestId('dh-magic-renown').count(), 2)
      const record = result.getByTestId('dh-result-record')
      await inside(record, 'terminal match record')
      assert.match(
        await record.textContent(),
        /(?:1 W · 0 L · 0 T|0 W · 1 L · 0 T|0 W · 0 L · 1 T)/,
      )
      await inside(result.getByRole('button', { name: 'Rematch' }), 'rematch')
      await inside(result.getByRole('button', { name: 'Back' }), 'results back')
      await page.screenshot({ path: path.join(out, width + '-v6-results.png') })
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
      await page.goto('https://deepheart.test/?mode=leaderboard')
      await page.getByTestId('dh-col-leaderboard').click()
      const leaderboard = page.getByTestId('dh-leaderboard')
      await leaderboard.getByText('Lantern bearer').waitFor()
      await inside(leaderboard.getByLabel('Players'), 'leaderboard scope')
      await inside(leaderboard.getByLabel('Rank by'), 'leaderboard metric')
      await leaderboard.getByLabel('Rank by').selectOption('bestRenown')
      await leaderboard.getByText('Treasure keeper').waitFor()
      assert.match(await leaderboard.innerText(), /75.0%/)
      const nextRank = leaderboard.getByRole('button', { name: 'Next' })
      const previousRank = leaderboard.getByRole('button', { name: 'Previous' })
      await inside(nextRank, 'leaderboard next page')
      assert.equal(await previousRank.isDisabled(), true)
      await nextRank.click()
      await leaderboard.getByText('Delver 11', { exact: true }).waitFor()
      assert.equal(await leaderboard.getByTestId('dh-rank-row').count(), 2)
      assert.equal(await nextRank.isDisabled(), true)
      await previousRank.click()
      await leaderboard.getByText('Treasure keeper', { exact: true }).waitFor()
      assert.equal(await leaderboard.getByTestId('dh-rank-row').count(), 10)
      await page.screenshot({
        path: path.join(out, width + '-leaderboard.png'),
      })
      await leaderboard.getByLabel('Players').selectOption('friends')
      await leaderboard
        .getByText('No completed online matches in this view.')
        .waitFor()
      await leaderboard.getByRole('button', { name: 'Close' }).click()
      await leaderboard.waitFor({ state: 'hidden' })
      await page.goto('https://deepheart.test/?mode=title')
      for (const id of ['dh-versus', 'dh-collections', 'dh-admin'])
        await inside(page.getByTestId(id), 'title ' + id)
      for (const retired of [
        'dh-new',
        'dh-solo-delve',
        'dh-cpu-delve',
        'dh-online-delve',
      ])
        assert.equal(await page.getByTestId(retired).count(), 0, retired)
      await page.screenshot({ path: path.join(out, width + '-title.png') })

      // deepheart/t-037: Versus setup is a four-way split filling the stage.
      await page.goto('https://deepheart.test/?mode=versus')
      await inside(page.getByTestId('dh-mode-help'), 'mode help')
      await page.getByTestId('dh-mode-help').click()
      const guide = page.getByRole('dialog', { name: 'How to play Deepheart' })
      await inside(guide, 'mode guide')
      await guide.getByRole('button', { name: 'Close' }).click()
      await guide.waitFor({ state: 'hidden' })
      const split = page.getByTestId('dh-seat-split')
      for (const id of ['dh-seat-you', 'dh-seat-1', 'dh-seat-2', 'dh-seat-3'])
        await inside(page.getByTestId(id), 'seat ' + id)
      const splitBox = await split.boundingBox()
      assert.ok(
        splitBox.height >= height * 0.45 && splitBox.width >= width * 0.85,
        'seat split fills the stage: ' + JSON.stringify(splitBox),
      )
      await page.getByTestId('dh-seat-cpu-2').click()
      await inside(page.getByTestId('dh-versus-start'), 'versus start')
      await page
        .getByTestId('dh-versus-start')
        .getByText('3 seats', { exact: false })
        .waitFor()
      await page.screenshot({ path: path.join(out, width + '-setup.png') })
      await page.getByTestId('dh-seat-2').click()
      await page
        .getByTestId('dh-versus-start')
        .getByText('2 seats', { exact: false })
        .waitFor()
      // The last rival can't be emptied: someone always sits at the table.
      await page.getByTestId('dh-seat-1').click()
      await page
        .getByTestId('dh-versus-start')
        .getByText('2 seats', { exact: false })
        .waitFor()
      const localSave = (mode) =>
        page.evaluate(
          (mode) =>
            JSON.parse(localStorage.getItem('deepheart-new-mode-v1-' + mode)),
          mode,
        )

      await page.goto('https://deepheart.test/?mode=cpu')
      await page.getByTestId('dh-seat-cpu-2').click()
      await page.getByTestId('dh-seat-cpu-3').click()
      const rivals = page.getByTestId('dh-cpu-start')
      await inside(rivals, 'CPU seat count')
      await rivals.click()
      // New local CPU matches are the v6 four-class crew (deepheart m8): one
      // pick per class from the seat's private offer, CPU rivals between.
      const cpuDraft = page.getByTestId('dh-class-draft')
      await inside(cpuDraft, 'CPU v6 crew draft')
      assert.equal(await cpuDraft.locator('.class-column').count(), 4)
      for (const crewClass of ['muscle', 'magic', 'support', 'wildcard']) {
        const column = cpuDraft.locator('.class-column').filter({
          has: page.getByRole('heading', { name: crewClass, exact: true }),
        })
        const offer = column.getByRole('button').first()
        await offer.scrollIntoViewIfNeeded()
        await inside(offer, 'CPU v6 ' + crewClass + ' offer')
        await offer.click()
        if (crewClass !== 'wildcard')
          await column.getByText('Selected', { exact: false }).waitFor()
      }
      await cpuDraft.waitFor({ state: 'hidden' })
      await page.waitForFunction(
        () =>
          JSON.parse(localStorage.getItem('deepheart-new-mode-v1-cpu'))?.state
            .draft === false,
      )
      const cpuSaved = await localSave('cpu')
      assert.equal(cpuSaved.config.seats.length, 4)
      assert.equal(cpuSaved.config.contentVersion, 'delve-competitive-6')
      assert.ok(
        cpuSaved.state.players.every((player) => player.crew?.length === 4),
      )
      await inside(page.getByTestId('dh-dungeon-piles'), 'CPU dungeon piles')
      await inside(page.getByTestId('dh-market-row'), 'CPU merchant')
      await inside(page.getByTestId('dh-hand-row'), 'CPU hand')
      await page.screenshot({ path: path.join(out, width + '-cpu.png') })
      await page.reload()
      await inside(page.getByTestId('dh-hand-row'), 'resumed CPU hand')
      assert.deepEqual(await localSave('cpu'), cpuSaved)
      // deepheart/t-036: the board scores renown from trophies, with no XP.
      const cpuStandings = page.getByTestId('dh-rival-strip')
      await inside(cpuStandings, 'CPU crew standings')
      assert.equal(await cpuStandings.getByRole('button').count(), 4)
      assert.match(await cpuStandings.innerText(), /renown/)
      assert.doesNotMatch(
        await page.getByTestId('dh-v6-table').innerText(),
        /\bXP\b/,
      )
      await page.screenshot({ path: path.join(out, width + '-renown.png') })

      await page.goto('https://deepheart.test/?mode=nonadmin')
      await page.getByText('Administrator access required.').waitFor()
      assert.equal(
        await page.getByRole('button', { name: 'Send to Conductor' }).count(),
        0,
      )
      await page.goto('https://deepheart.test/?mode=review')
      const review = page.getByTestId('dh-deck-review')
      await inside(review, 'admin review')
      const cards = review.locator('article')
      await cards.first().waitFor()
      assert.equal(await cards.count(), 3)
      assert.equal(await cards.locator('img').count(), 3)
      for (const image of await cards.locator('img').all()) {
        const src = await image.getAttribute('src')
        assert.match(src, /^\/api\/deepheart\/art\/\d+$/)
        await image.scrollIntoViewIfNeeded()
        await inside(image, 'tier image')
      }
      await page.getByLabel('Card type').selectOption('defense')
      await page
        .getByRole('button', { name: 'Old Buckler', exact: true })
        .click()
      await page
        .getByLabel('Private note to Conductor')
        .fill('Browser fixture: inspect guard balance.')
      const submit = page.getByRole('button', { name: 'Send to Conductor' })
      await submit.scrollIntoViewIfNeeded()
      await inside(submit, 'admin feedback submit')
      await submit.click()
      await page.getByText('Queued · Todo #12345').waitFor()
      assert.deepEqual(await page.evaluate(() => window.__reviewNote), {
        family: 'ward',
        note: 'Browser fixture: inspect guard balance.',
      })
      await page
        .locator('label')
        .filter({ hasText: /^\s*Review\b/ })
        .locator('select')
        .selectOption('sent')
      await page
        .getByRole('button', { name: 'Old Buckler ✓', exact: true })
        .waitFor()
      await page.screenshot({ path: path.join(out, width + '-review.png') })
      assert.deepEqual(errors, [])
      results.push({
        width,
        height,
        passed: true,
        ledger: true,
        title: true,
        setup: true,
        cpu: true,
        admin: true,
      })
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
  'Deepheart viewport acceptance: online, ledger, title, Versus seat split, CPU resume and admin review passed at four sizes.',
)
