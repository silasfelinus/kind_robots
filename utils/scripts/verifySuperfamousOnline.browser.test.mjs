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
// Actual lobby, board and Pinia store. HTTP responses are backed by the
// authoritative reducer in this fixture, not by the production database.
const entry = [
  "import { createApp, h } from 'vue'",
  "import { createPinia } from 'pinia'",
  "import Lobby from '~/components/superfamous/superfamous-online-lobby.vue'",
  "import OnlineBoard from '~/components/superfamous/superfamous-online-board.vue'",
  "import Board from '~/components/superfamous/superfamous-city-board.vue'",
  "import { SF_AUDIO_KEY } from '~/utils/superfamous/sound'",
  "const app = createApp({ render: () => h(Lobby, { initialMatch: '12345678-1234-1234-1234-123456789abc', reducedMotion: true }) })",
  'app.use(createPinia())',
  'window.sfCues = []; app.provide(SF_AUDIO_KEY, { play: (cue) => window.sfCues.push(cue), setMood: () => {} })',
  "app.component('superfamous-online-board', OnlineBoard)",
  "app.component('superfamous-city-board', Board)",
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
      name: 'superfamous-city-browser',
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
        builder.onResolve({ filter: /^\.\/achievementStore$/ }, () => ({
          path: 'achievement',
          namespace: 'online-fixture',
        }))
        builder.onResolve({ filter: /^\.\/userStore$/ }, () => ({
          path: 'user',
          namespace: 'online-fixture',
        }))
        builder.onResolve({ filter: /^\.\/utils$/ }, ({ importer }) =>
          importer.endsWith('/stores/superfamousOnlineStore.ts')
            ? { path: 'http', namespace: 'online-fixture' }
            : undefined,
        )
        builder.onLoad(
          { filter: /.*/, namespace: 'online-fixture' },
          ({ path }) => ({
            contents:
              path === 'achievement'
                ? 'export function useAchievementStore() { return { rewardAchievementByCode: async () => {} } }'
                : path === 'user'
                  ? "export function useUserStore() { return { authenticatedUserId: Number(new URLSearchParams(location.search).get('account')), token: 'fixture-only' } }"
                  : "export async function performFetch(url, options) { const response = await fetch(url, { ...options, headers: { 'Content-Type': 'application/json', 'X-Fixture-Account': new URLSearchParams(location.search).get('account') } }); return { status: response.status, success: response.ok, data: await response.json() } }; export function handleError() {}",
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

const shared = readFileSync(path.join(root, 'assets/css/tailwind.css'), 'utf8')
const primitive = (name) => {
  const start = shared.indexOf('.' + name + ' {')
  assert.ok(start >= 0, name)
  return shared.slice(start, shared.indexOf('}', start) + 1)
}
const css = await postcss([tailwindcss()]).process(
  '@import "tailwindcss" source(none);\n' +
    '@source "./components/superfamous/superfamous-online-*.vue";\n' +
    '@source "./components/superfamous/superfamous-city-board.vue";\n' +
    '@plugin "daisyui";\n' +
    ['kr-panes', 'kr-pane-scroll'].map(primitive).join('\n'),
  { from: path.join(root, 'superfamous-browser.css') },
)
const html =
  '<!doctype html><html><head><meta name="viewport" content="width=device-width, initial-scale=1"><style>' +
  css.css +
  readFileSync(path.join(root, 'assets/css/superfamous-table.css'), 'utf8') +
  scopedStyles.join('\n') +
  'html,body,#app{width:100%;height:100%;margin:0;overflow:hidden}' +
  '</style></head><body><div id="app" class="sf-table" data-still="true"></div><script>' +
  bundle.outputFiles[0].text.replaceAll('</script', '<\\/script') +
  '</script></body></html>'
const pixel = Buffer.from(
  'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+aI1sAAAAASUVORK5CYII=',
  'base64',
)
const serverBundle = await build({
  stdin: {
    contents: [
      "export { sfNewAsyncMatch, sfAsyncSubmit, sfAsyncView } from './server/utils/superfamousAsync'",
      "export { sfStarterDeal, sfHandCandidates } from './utils/superfamous/starter'",
    ].join('\n'),
    resolveDir: root,
    loader: 'ts',
  },
  platform: 'node',
  format: 'esm',
  bundle: true,
  write: false,
})
const {
  sfNewAsyncMatch,
  sfAsyncSubmit,
  sfAsyncView,
  sfStarterDeal,
  sfHandCandidates,
} = await import(
  'data:text/javascript;base64,' +
    Buffer.from(serverBundle.outputFiles[0].text).toString('base64')
)
const id = '12345678-1234-1234-1234-123456789abc'
const now = Date.now()
const hands = sfStarterDeal(432, 2).map(sfHandCandidates)
const first = hands[0][0]
const second = hands[1].find((candidate) => candidate !== first)
let match = sfNewAsyncMatch([7, 8], 432, [first, second], now)
assert.ok(match)
let loseFirstGet = true
let loseFirstPost = true
let posts = 0
const errors = []
const out = 'test-results/superfamous-city'
mkdirSync(out, { recursive: true })
const browser = await chromium.launch({ args: ['--no-sandbox'] })
const clients = []
function projection(account) {
  const game = sfAsyncView(match, account)
  assert.ok(game)
  return {
    id,
    revision: match.revision,
    seat: game.seat,
    owner: game.seat === 0,
    status: game.game.phase === 'done' ? 'finished' : 'playing',
    openSeats: null,
    openUntil: null,
    seats: [
      { accepted: true, picked: true, departed: false },
      { accepted: true, picked: true, departed: false },
    ],
    candidates: [],
    pick: null,
    resignedSeat: null,
    game,
  }
}
async function client(account, viewport) {
  const context = await browser.newContext({
    viewport,
    reducedMotion: 'reduce',
  })
  clients.push(context)
  const page = await context.newPage()
  page.on('pageerror', (error) => errors.push(error.message))
  await page.route('https://superfamous.test/**', async (route) => {
    const request = route.request()
    const url = new URL(request.url())
    if (request.resourceType() === 'document')
      return route.fulfill({ contentType: 'text/html', body: html })
    if (url.pathname === '/api/superfamous/online') {
      assert.equal(request.headers()['x-fixture-account'], String(account))
      const json = (data, status = 200) => route.fulfill({ json: data, status })
      if (request.method() === 'GET') {
        assert.equal(url.searchParams.get('id'), id)
        if (account === 7 && loseFirstGet) {
          loseFirstGet = false
          return json({}, 503)
        }
        return json(projection(account))
      }
      const body = request.postDataJSON()
      assert.equal(body.action, 'command')
      assert.equal(body.id, id)
      assert.equal(body.revision, match.revision)
      const next = sfAsyncSubmit(
        match,
        account,
        body.revision,
        body.command,
        now + 1,
      )
      assert.ok(next)
      match = next
      posts++
      // Server committed but transport failed: client must refresh, not retry.
      if (account === 7 && loseFirstPost) {
        loseFirstPost = false
        return json({}, 503)
      }
      return json(projection(account))
    }
    if (
      url.pathname.startsWith('/api/art/images/') ||
      request.resourceType() === 'image'
    )
      return route.fulfill({ contentType: 'image/png', body: pixel })
    return route.fulfill({ status: 404, body: '' })
  })
  await page.goto('https://superfamous.test/?account=' + account)
  return page
}
const btn = (page, name) => page.getByRole('button', { name, exact: true })
const board = (page) => page.getByTestId('superfamous-city-board')
async function bid(page, lane) {
  await page
    .getByTestId('superfamous-location-' + lane)
    .getByRole('button')
    .click()
  await btn(page, '+ token').click()
  await board(page).locator('.sf-city-bid').waitFor({ state: 'visible' })
}
try {
  const a = await client(7, { width: 390, height: 844 })
  await a
    .getByText('Match unavailable. Refresh or return to your inbox.')
    .waitFor()
  await btn(a, 'Refresh').click()
  await board(a).waitFor()
  const b = await client(8, { width: 1280, height: 800 })
  await board(b).waitFor()
  assert.equal(await board(a).locator('article').count(), 7)
  assert.equal(await board(b).locator('article').count(), 7)
  for (const page of [a, b]) {
    const scheme = board(page).getByTestId('superfamous-scheme-space')
    assert.match(await scheme.innerText(), /No bid/i)
    assert.equal(await scheme.getByRole('button').count(), 0)
  }
  await bid(a, 'training')
  await bid(b, 'villain')
  assert.deepEqual(await b.evaluate(() => window.sfCues), ['token-place'])
  await btn(a, 'Seal bid').click()
  await a
    .getByText('Action not confirmed. Refresh before trying again.')
    .waitFor()
  assert.equal(posts, 1)
  assert.deepEqual(await a.evaluate(() => window.sfCues), ['token-place'])
  assert.ok(projection(7).game.game.bids[0])
  assert.equal(projection(8).game.game.bids[0], null)
  await btn(a, 'Refresh').click()
  await a
    .getByText('Waiting for the other players.', { exact: false })
    .waitFor()
  assert.equal(posts, 1)
  await btn(b, 'Refresh').click()
  await b.getByText('Sealed', { exact: true }).waitFor()
  assert.deepEqual(await b.evaluate(() => window.sfCues), ['token-place'])
  assert.equal(await board(b).locator('.sf-city-bid').count(), 1)
  assert.equal(
    await b
      .getByTestId('superfamous-location-villain')
      .locator('.sf-city-bid')
      .count(),
    1,
  )
  assert.equal(
    await b
      .getByTestId('superfamous-location-training')
      .locator('.sf-city-bid')
      .count(),
    0,
  )
  await btn(b, 'Seal bid').click()
  await b.getByText('Round 1/8', { exact: false }).waitFor()
  // Wait for the accepted revision rather than treating the click as a receipt.
  await btn(b, 'Seal bid').waitFor({ state: 'hidden' })
  assert.equal(posts, 2)
  assert.equal(projection(8).game.game.phase, 'reward')
  const cues = await b.evaluate(() => window.sfCues)
  assert.equal(cues.filter((cue) => cue === 'bid-seal').length, 1)
  assert.equal(
    cues.filter((cue) => cue === 'reveal' || cue === 'doom').length,
    1,
  )
  await btn(b, 'Refresh').click()
  await btn(b, 'Refresh').waitFor({ state: 'visible' })
  assert.deepEqual(await b.evaluate(() => window.sfCues), cues)
  assert.ok(projection(8).game.game.bids[0])
  await a.reload()
  await board(a).waitFor()
  assert.deepEqual(await a.evaluate(() => window.sfCues), [])
  assert.equal(await btn(a, 'Seal bid').count(), 0)
  assert.equal(posts, 2)
  assert.deepEqual(errors, [])
  await a.screenshot({ path: out + '/online-phone.png' })
  await b.screenshot({ path: out + '/online-desktop.png' })
  writeFileSync(
    out + '/online-results.json',
    JSON.stringify({
      accounts: 2,
      posts,
      sealedPrivacy: true,
      uncertainWriteRecovered: true,
      draftPreserved: true,
      reloaded: true,
    }),
  )
  console.log(
    'Superfamous online browser: two accounts, sealed privacy, reconnect and draft preservation OK',
  )
} finally {
  for (const context of clients) await context.close()
  await browser.close()
}
