// /utils/scripts/verifyGameHeaderPinHydration.test.ts
/*
 * The dashboard pin sits in every game's settings, including the Arcade
 * cabinet a shared link cold-opens. On the server the cabinet can render
 * before the channel content resolves, while the client hydrates with it
 * loaded. A pin that rendered from the channel list on the server broke
 * hydration on every shared cabinet link (arcade-share-live-check cold-open,
 * 2026-12-01 to 2026-12-11). Its server HTML must not depend on whether the
 * channel list or the saved pins have loaded yet.
 *
 *   npx tsx utils/scripts/verifyGameHeaderPinHydration.test.ts
 */
import assert from 'node:assert/strict'
import { resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import { createServer, type Plugin } from 'vite'
import vue from '@vitejs/plugin-vue'

const ROOT = resolve(fileURLToPath(import.meta.url), '../../..')
const CHANNELS_ID = '\0game-header-pin-channels'
const PVP_ID = '\0game-header-pin-pvp'

const fixtures: Plugin = {
  name: 'game-header-pin-fixtures',
  enforce: 'pre',
  resolveId(id) {
    if (id.endsWith('stores/channelContentStore')) return CHANNELS_ID
    if (id.endsWith('stores/slimeCityPvp')) return PVP_ID
    return null
  },
  load(id) {
    if (id === CHANNELS_ID)
      return `export function useChannelContentStore() {
        return { visibleChannels: globalThis.__pinChannels }
      }`
    if (id === PVP_ID)
      return `export function useSlimeCityPvpStore() { return { pendingTurns: 0 } }`
    return null
  },
}

const server = await createServer({
  root: ROOT,
  configFile: false,
  logLevel: 'error',
  appType: 'custom',
  server: { middlewareMode: true, hmr: false, ws: false, watch: null },
  optimizeDeps: { noDiscovery: true, include: [] },
  resolve: { alias: [{ find: /^[@~]\//, replacement: `${ROOT}/` }] },
  plugins: [fixtures, vue()],
})

try {
  const { createSSRApp, h } = await import('vue')
  const { createPinia } = await import('pinia')
  const { renderToString } = await import('vue/server-renderer')
  const { createMemoryHistory, createRouter } = await import('vue-router')
  const GameHeaderPin = (
    await server.ssrLoadModule('/components/navigation/game-header-pin.vue')
  ).default

  async function render(channels: unknown[]): Promise<string> {
    ;(globalThis as Record<string, unknown>).__pinChannels = channels
    const app = createSSRApp({ render: () => h('div', [h(GameHeaderPin)]) })
    const router = createRouter({
      history: createMemoryHistory(),
      routes: [{ path: '/play/arcade', component: { render: () => null } }],
    })
    app.use(createPinia())
    app.use(router)
    await router.push('/play/arcade')
    await router.isReady()
    return renderToString(app)
  }

  const beforeChannels = await render([])
  const afterChannels = await render([
    {
      channelKey: 'arcade',
      tabs: [{ channelKey: 'arcade', route: '/play/arcade', navigation: true }],
    },
  ])

  assert.equal(
    afterChannels,
    beforeChannels,
    'the pin renders the same server HTML before and after the channel list loads',
  )
  assert.doesNotMatch(
    afterChannels,
    /game-header-pin/,
    'the pin waits for the client to mount before it renders its button',
  )
} finally {
  await server.close()
}

console.log(
  'Game header pin: server HTML is independent of channel and saved-pin loading, so cabinet cold opens hydrate cleanly.',
)
