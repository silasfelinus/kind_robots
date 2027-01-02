import assert from 'node:assert/strict'
import { existsSync, readFileSync } from 'node:fs'
import { build } from 'esbuild'
import { compileScript, parse } from '@vue/compiler-sfc'
import { chromium } from 'playwright'

const root = process.cwd()
const retirement = readFileSync(
  'content/channels/admin/retired/command-center.md',
  'utf8',
)
assert.match(retirement, /\nparentTabKey: retired\n/)
assert.match(retirement, /\nrequiredRole: ADMIN\n/)
assert.match(retirement, /\nroute: \/admin\/command-center\n/)
assert.equal(existsSync('content/channels/admin/command-center.md'), false)
const nam = readFileSync('content/channels/admin/nam-edition.md', 'utf8')
assert.match(nam, /\nrequiredRole: ADMIN\n/)
assert.match(nam, /\nnavigation: false\n/)
assert.match(nam, /\ntutorial:\n/)
assert.match(nam, /Recording the voices/)
assert.equal(existsSync('pages/admin/nam-edition.vue'), true)

const navBundle = await build({
  stdin: {
    contents: [
      "export { resolveChannels, filterChannelsByRole } from './stores/helpers/channelContent'",
      "export { evaluateNavigationRouteAccess } from './stores/helpers/navigationRouteAccess'",
      "export { navigationTabs, navigationDestinations, navigationSubtabs } from './utils/channelTabGroups'",
    ].join('\n'),
    resolveDir: root,
  },
  bundle: true,
  write: false,
  format: 'cjs',
  platform: 'node',
  tsconfigRaw: '{}',
  alias: { '@': root },
})
const navModule = { exports: {} }
new Function('module', 'exports', navBundle.outputFiles[0].text)(
  navModule,
  navModule.exports,
)
const {
  resolveChannels,
  filterChannelsByRole,
  evaluateNavigationRouteAccess,
  navigationTabs,
  navigationDestinations,
  navigationSubtabs,
} = navModule.exports

function navigationRecord(body) {
  const fields = Object.fromEntries(
    [
      ...body.matchAll(
        /^(contentType|channelKey|tabKey|parentTabKey|label|requiredRole|route|navigation): (.+)$/gm,
      ),
    ].map(([, key, value]) => [
      key,
      key === 'navigation' ? value === 'true' : value,
    ]),
  )
  return fields
}
const adminDocs = [
  readFileSync('content/channels/admin/index.md', 'utf8'),
  readFileSync('content/channels/admin/retired.md', 'utf8'),
  retirement,
  nam,
].map(navigationRecord)
const channels = resolveChannels(adminDocs)
const adminChannels = filterChannelsByRole(channels, 'ADMIN')
const channel = adminChannels.find(({ channelKey }) => channelKey === 'admin')
assert.ok(channel)
assert.equal(
  channel.tabs.find(({ tabKey }) => tabKey === 'nam-edition').navigation,
  false,
)
assert.equal(
  navigationTabs(channel).some(({ tabKey }) => tabKey === 'nam-edition'),
  false,
)
assert.equal(
  navigationDestinations(channel).some(
    ({ tabKey }) => tabKey === 'nam-edition',
  ),
  false,
)
assert.equal(
  navigationTabs(channel).some(({ tabKey }) => tabKey === 'command-center'),
  false,
)
assert.equal(
  navigationSubtabs(channel, 'retired').some(
    ({ tabKey }) => tabKey === 'command-center',
  ),
  true,
)
for (const [roles, allowed] of [
  ['GUEST', false],
  ['USER', false],
  ['FAMILY', false],
  ['ADMIN', true],
  [['ADMIN', 'USER'], true],
]) {
  const access = evaluateNavigationRouteAccess(
    channels,
    filterChannelsByRole(channels, roles),
    { path: '/admin/nam-edition' },
  )
  assert.deepEqual(
    [access.matched, access.requiredRole, access.allowed],
    [true, 'ADMIN', allowed],
  )
}
assert.equal(existsSync('pages/admin/command-center.vue'), true)

const shadow = {
  '~/stores/userStore':
    "import {reactive} from 'vue'; export const viewer=reactive({initialized:false,isAdmin:false}); export const useUserStore=()=>viewer",
  '~/utils/kindBand/hero/instruments':
    'export const HERO_INSTRUMENTS={triangle:{ready:true}}',
}
const source = [
  "import { createApp, h, reactive } from 'vue';",
  "import Page from './pages/play/kind-band.vue';",
  "import { viewer } from '~/stores/userStore';",
  'const route=reactive({query:Object.fromEntries(new URLSearchParams(location.search))});',
  'window.viewer=viewer; window.routeFixture=route; window.useRoute=()=>route;',
  'window.useSeoMeta=()=>{}; window.useHead=()=>{}; window.gameLinkPreviewMeta=()=>null;',
  'window.useRuntimeConfig=()=>({public:{appBaseUrl:location.origin}});',
  'const app=createApp(Page);',
  'app.component("NuxtLink",{props:["to"],setup(p,{slots}){return ()=>h("a",{href:p.to},slots.default?.())}});',
  'app.component("HeaderPageBar",{setup(_,ctx){return ()=>h("div",ctx.slots.default?.())}});',
  'app.component("KindBandGame",{props:["show"],setup(p){return ()=>h("div",{"data-testid":"game"},p.show)}});',
  'app.component("Icon",{render(){return h("span")}}); app.mount("#app");',
].join('\n')
const bundle = await build({
  stdin: { contents: source, resolveDir: root },
  write: false,
  bundle: true,
  format: 'iife',
  platform: 'browser',
  tsconfigRaw: '{}',
  plugins: [
    {
      name: 'nam-voices-nav-fixture',
      setup(b) {
        b.onResolve({ filter: /^~\// }, ({ path }) =>
          shadow[path] ? { path, namespace: 'fixture' } : undefined,
        )
        b.onLoad({ filter: /.*/, namespace: 'fixture' }, ({ path }) => ({
          contents: shadow[path],
          resolveDir: root,
        }))
        b.onLoad({ filter: /\.vue$/ }, ({ path }) => {
          const { descriptor, errors } = parse(readFileSync(path, 'utf8'), {
            filename: path,
          })
          assert.deepEqual(errors, [])
          return {
            contents: compileScript(descriptor, {
              id: path,
              inlineTemplate: true,
            }).content,
            loader: 'ts',
            resolveDir: root,
          }
        })
      },
    },
  ],
})
const browser = await chromium.launch({
  channel: process.env.FIXTURE_BROWSER || undefined,
})
try {
  for (const width of [390, 768, 1440]) {
    const page = await browser.newPage({ viewport: { width, height: 800 } })
    await page.route('http://localhost:41084/**', (route) =>
      route.fulfill({
        contentType: 'text/html',
        body: '<main id="app"></main>',
      }),
    )
    await page.goto('http://localhost:41084/play/kind-band?show=nam')
    await page.addScriptTag({ content: bundle.outputFiles[0].text })
    await page.getByTestId('game').getByText('nam').waitFor()
    const link = page.getByRole('link', { name: 'NAM Edition Voices' })
    assert.equal(await link.count(), 0)
    await page.evaluate(() => {
      window.viewer.initialized = true
    })
    assert.equal(await link.count(), 0)
    await page.evaluate(() => {
      window.viewer.isAdmin = true
    })
    await link.waitFor()
    assert.equal(await link.getAttribute('href'), '/admin/nam-edition')
    await page.evaluate(() => {
      window.routeFixture.query = { hero: 'triangle' }
    })
    await link.waitFor({ state: 'detached' })
    await page.getByTestId('game').getByText('hero').waitFor()
    await page.evaluate(() => {
      window.routeFixture.query = { show: 'nam' }
    })
    await link.waitFor()
    await page.evaluate(() => {
      window.viewer.isAdmin = false
    })
    await link.waitFor({ state: 'detached' })
    await page.close()
    console.log(
      width +
        'px: NAM admin-only link, Triangle Hero and guest exclusion, role loss',
    )
  }
} finally {
  await browser.close()
}
